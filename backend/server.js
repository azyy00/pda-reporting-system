import express from 'express';
import mysql from 'mysql2/promise';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import os from 'os';
import crypto from 'crypto';
import sharp from 'sharp';
import { poolConfig } from './dbConfig.js';

const app = express();
const PORT = process.env.PORT || 5000;
const SESSION_COOKIE_NAME = 'pda_session';
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7;
const SESSION_COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DURATION_MS
};
const SESSION_COOKIE_CLEAR_OPTIONS = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/'
};
const LOCAL_ORIGIN_PATTERN = /^http:\/\/localhost:\d+$/i;
const LOCAL_IP_ORIGIN_PATTERN = /^http:\/\/127\.0\.0\.1:\d+$/i;
const configuredOrigins = String(
    process.env.ALLOWED_ORIGINS || process.env.FRONTEND_URL || ''
)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const isAllowedOrigin = (origin, req) => {
    if (!origin || LOCAL_ORIGIN_PATTERN.test(origin) || LOCAL_IP_ORIGIN_PATTERN.test(origin)) {
        return true;
    }

    if (configuredOrigins.includes(origin)) {
        return true;
    }

    try {
        const originUrl = new URL(origin);
        const forwardedHost = req.header('x-forwarded-host') || req.header('host');
        const forwardedProtocol = req.header('x-forwarded-proto')
            || (forwardedHost?.includes('localhost') ? 'http' : 'https');

        return Boolean(forwardedHost)
            && originUrl.host === forwardedHost
            && originUrl.protocol === `${forwardedProtocol}:`;
    } catch (error) {
        return false;
    }
};

// Enable CORS
app.use(
    cors((req, callback) => {
        const origin = req.header('Origin');

        callback(
            null,
            isAllowedOrigin(origin, req)
                ? {
                      origin: true,
                      credentials: true
                  }
                : {
                      origin: false
                  }
        );
    })
);

// Create a connection pool to the MySQL database
const pool = mysql.createPool(poolConfig);

const parseCookies = (cookieHeader = '') =>
    cookieHeader.split(';').reduce((accumulator, part) => {
        const [rawKey, ...rawValue] = part.split('=');
        const key = rawKey?.trim();

        if (!key) {
            return accumulator;
        }

        accumulator[key] = decodeURIComponent(rawValue.join('=').trim());
        return accumulator;
    }, {});

const getSessionTokenFromRequest = (req) => {
    const cookies = parseCookies(req.headers.cookie || '');
    return cookies[SESSION_COOKIE_NAME] || null;
};

const createSessionToken = () => crypto.randomBytes(48).toString('hex');

const mapUserRecord = (userRecord) => ({
    id: userRecord.id,
    username: userRecord.username,
    role: userRecord.role,
    contact_no: userRecord.contact_no || '',
    assigned_area: userRecord.assigned_area || '',
    account_status: userRecord.account_status || 'Active',
    last_active: userRecord.last_active || null
});

const ensureColumnExists = async (tableName, columnName, columnDefinition) => {
    const [rows] = await pool.query(`SHOW COLUMNS FROM \`${tableName}\` LIKE ?`, [columnName]);

    if (rows.length === 0) {
        await pool.query(`ALTER TABLE \`${tableName}\` ADD COLUMN \`${columnName}\` ${columnDefinition}`);
    }
};

const ensureDatabaseSchema = async () => {
    await ensureColumnExists('pda', 'contact_no', 'VARCHAR(50) DEFAULT NULL');
    await ensureColumnExists('pda', 'assigned_area', 'VARCHAR(150) DEFAULT NULL');
    await ensureColumnExists('pda', 'account_status', 'VARCHAR(30) NOT NULL DEFAULT "Active"');
    await ensureColumnExists('pda', 'last_active', 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP');

    await pool.query(`
        CREATE TABLE IF NOT EXISTS app_sessions (
            id INT(11) NOT NULL AUTO_INCREMENT,
            session_token VARCHAR(128) NOT NULL,
            user_id INT(11) NOT NULL,
            expires_at DATETIME NOT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            last_seen_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY unique_session_token (session_token),
            KEY idx_session_user_id (user_id),
            CONSTRAINT fk_app_sessions_user
                FOREIGN KEY (user_id) REFERENCES pda (id)
                ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    `);

    await pool.query('DELETE FROM app_sessions WHERE expires_at <= NOW()');
};

const getAuthenticatedUser = async (req) => {
    const sessionToken = getSessionTokenFromRequest(req);

    if (!sessionToken) {
        return null;
    }

    const [rows] = await pool.query(
        `
            SELECT
                p.id,
                p.username,
                p.role,
                p.contact_no,
                p.assigned_area,
                p.account_status,
                p.last_active
            FROM app_sessions s
            JOIN pda p ON p.id = s.user_id
            WHERE s.session_token = ?
              AND s.expires_at > NOW()
            LIMIT 1
        `,
        [sessionToken]
    );

    if (rows.length === 0) {
        return null;
    }

    await pool.query('UPDATE app_sessions SET last_seen_at = CURRENT_TIMESTAMP WHERE session_token = ?', [
        sessionToken
    ]);

    return mapUserRecord(rows[0]);
};

const cleanEnvValue = (value, fallback = '') =>
    typeof value === 'string' ? value.trim() : value ?? fallback;

const CLOUDINARY_CONFIG = {
    cloudName: cleanEnvValue(process.env.CLOUDINARY_CLOUD_NAME),
    apiKey: cleanEnvValue(process.env.CLOUDINARY_API_KEY),
    apiSecret: cleanEnvValue(process.env.CLOUDINARY_API_SECRET),
    folder: cleanEnvValue(process.env.CLOUDINARY_FOLDER, 'pda-reporting-system') || 'pda-reporting-system'
};

const isCloudinaryConfigured = Object.values(CLOUDINARY_CONFIG).every(Boolean);

const isRemoteAsset = (value) => /^https?:\/\//i.test(String(value ?? '').trim());

const isDataUri = (value) => String(value ?? '').trim().startsWith('data:');

const extractDataUriParts = (value) => {
    const matches = String(value ?? '').match(/^data:(.+?);base64,(.+)$/);

    if (!matches) {
        return null;
    }

    return {
        mimeType: matches[1],
        buffer: Buffer.from(matches[2], 'base64')
    };
};

const formatStoredAsset = (value, mimeType = 'image/jpeg') => {
    if (!value) {
        return null;
    }

    if (isRemoteAsset(value) || isDataUri(value)) {
        return value;
    }

    return `data:${mimeType};base64,${value}`;
};

const buildCloudinarySignature = (params) => {
    const sortedParams = Object.entries(params)
        .filter(([, value]) => value !== undefined && value !== null && value !== '')
        .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey))
        .map(([key, value]) => `${key}=${value}`)
        .join('&');

    return crypto
        .createHash('sha1')
        .update(`${sortedParams}${CLOUDINARY_CONFIG.apiSecret}`)
        .digest('hex');
};

const uploadBufferToCloudinary = async (buffer, { folder, fileName, mimeType = 'image/jpeg' } = {}) => {
    const timestamp = Math.floor(Date.now() / 1000);
    const uploadFolder = folder || CLOUDINARY_CONFIG.folder;
    const signature = buildCloudinarySignature({ folder: uploadFolder, timestamp });
    const formData = new FormData();

    formData.append('file', new Blob([buffer], { type: mimeType }), fileName || `report-${Date.now()}.jpg`);
    formData.append('api_key', CLOUDINARY_CONFIG.apiKey);
    formData.append('timestamp', String(timestamp));
    formData.append('signature', signature);
    formData.append('folder', uploadFolder);

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUDINARY_CONFIG.cloudName}/image/upload`,
        {
            method: 'POST',
            body: formData
        }
    );

    const payload = await response.json();

    if (!response.ok) {
        throw new Error(payload?.error?.message || 'Cloudinary upload failed');
    }

    return payload;
};

const storeReportAsset = async (buffer, mimeType, fileName) => {
    if (!buffer) {
        return { value: null, mimeType: null };
    }

    if (!isCloudinaryConfigured) {
        return {
            value: buffer.toString('base64'),
            mimeType
        };
    }

    const uploadedAsset = await uploadBufferToCloudinary(buffer, {
        folder: `${CLOUDINARY_CONFIG.folder}/reports`,
        fileName,
        mimeType
    });

    return {
        value: uploadedAsset.secure_url,
        mimeType: null
    };
};

const storeAccomplishmentAsset = async (value) => {
    if (!value) {
        return null;
    }

    if (isRemoteAsset(value) || !isCloudinaryConfigured) {
        return value;
    }

    if (isDataUri(value)) {
        const parsedAsset = extractDataUriParts(value);

        if (!parsedAsset) {
            return value;
        }

        const uploadedAsset = await uploadBufferToCloudinary(parsedAsset.buffer, {
            folder: `${CLOUDINARY_CONFIG.folder}/accomplishments`,
            fileName: `accomplishment-${Date.now()}.jpg`,
            mimeType: parsedAsset.mimeType
        });

        return uploadedAsset.secure_url;
    }

    return value;
};

const compressStoredAsset = async (value, mimeType = 'image/jpeg') => {
    if (!value || isRemoteAsset(value)) {
        return value;
    }

    try {
        if (isDataUri(value)) {
            const parsedAsset = extractDataUriParts(value);

            if (!parsedAsset || parsedAsset.buffer.length <= 500000) {
                return value;
            }

            const compressedBuffer = await sharp(parsedAsset.buffer)
                .resize(800, 600, { fit: 'inside', withoutEnlargement: true })
                .jpeg({ quality: 60 })
                .toBuffer();

            return `data:image/jpeg;base64,${compressedBuffer.toString('base64')}`;
        }

        if (String(value).length <= 500000) {
            return value;
        }

        const compressedBuffer = await sharp(Buffer.from(value, 'base64'))
            .resize(800, 600, { fit: 'inside', withoutEnlargement: true })
            .jpeg({ quality: 60 })
            .toBuffer();

        return mimeType ? compressedBuffer.toString('base64') : `data:image/jpeg;base64,${compressedBuffer.toString('base64')}`;
    } catch (error) {
        console.error('Error compressing stored asset:', error);
        return value;
    }
};

// Middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDirectory = process.env.TEMP_UPLOAD_DIR || path.join(os.tmpdir(), 'pda-reporting-uploads');
const frontendBuildDirectory = [
    path.join(__dirname, '../frontend/build'),
    path.join(process.cwd(), 'frontend/build'),
    path.join(process.cwd(), 'build')
].find((candidatePath) => fs.existsSync(path.join(candidatePath, 'index.html'))) || null;
const hasBundledFrontend = Boolean(frontendBuildDirectory);

// Make the uploads directory static and accessible
app.use('/uploads', express.static(uploadDirectory));

if (hasBundledFrontend) {
    app.use(express.static(frontendBuildDirectory));
}

// Ensure uploads directory exists
if (!fs.existsSync(uploadDirectory)) {
    fs.mkdirSync(uploadDirectory, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: (req, file, cb) => {
        // Accept images only
        if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
            return cb(new Error('Only image files are allowed!'), false);
        }
        cb(null, true);
    }
}).single('file');

// Sample route
app.get('/', (req, res) => {
    res.send('API is running...');
});

// POST route for form submissions
app.post('/api/report', (req, res) => {
    upload(req, res, async function(err) {
        if (err instanceof multer.MulterError) {
            console.error('Multer error:', err);
            return res.status(400).json({ message: `Upload error: ${err.message}` });
        } else if (err) {
            console.error('Unknown error:', err);
            return res.status(400).json({ message: `Unknown error: ${err.message}` });
        }

        const { clientName, date, address, mobileNumber, description, service, location } = req.body;
        
        try {
            let fileData = null;
            let mimeType = null;

            if (req.file) {
                const buffer = await sharp(req.file.path)
                    .resize(800, 600, {
                        fit: 'inside',
                        withoutEnlargement: true
                    })
                    .jpeg({ quality: 85 })
                    .toBuffer();

                const storedAsset = await storeReportAsset(
                    buffer,
                    req.file.mimetype || 'image/jpeg',
                    req.file.originalname || `report-${Date.now()}.jpg`
                );

                fileData = storedAsset.value;
                mimeType = storedAsset.mimeType;

                console.log('File processed:', {
                    originalSize: req.file.size,
                    newSize: buffer.length,
                    type: req.file.mimetype,
                    storage: isCloudinaryConfigured ? 'cloudinary' : 'database'
                });
            }

            const [result] = await pool.query(
                'INSERT INTO list_report (client_name, address, `contact no.`, date, service_description, proof, proof_type, `nature of service`, location) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [clientName, address, mobileNumber, date, description, fileData, mimeType, service, location]
            );

            res.status(201).json({ 
                message: 'Form data saved successfully', 
                insertId: result.insertId 
            });
        } catch (error) {
            console.error('Database error:', error);
            res.status(400).json({ message: `Database error: ${error.message}` });
        } finally {
            if (req.file?.path) {
                await fs.promises.unlink(req.file.path).catch(() => {});
            }
        }
    });
});

// Update the GET reports endpoint to use plumber_id
app.get('/api/reports', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT r.*, p.username as plumber_username,
                   CASE 
                       WHEN ar.report_id IS NOT NULL THEN 'completed'
                       WHEN r.status = 'working' AND ar.report_id IS NULL THEN 'working'
                       ELSE 'pending'
                   END as status
            FROM list_report r 
            LEFT JOIN PDA p ON r.plumber_id = p.id
            LEFT JOIN \`accomplish-report\` ar ON r.id = ar.report_id
        `);
        res.status(200).json(rows);
    } catch (error) {
        console.error('Error fetching reports:', error);
        res.status(400).json({ message: 'Error fetching reports', error: error.message });
    }
});

// GET route to fetch report details by ID
app.get('/api/reports/:id', async (req, res) => {
    const reportId = parseInt(req.params.id, 10);
    try {
        const [rows] = await pool.query('SELECT * FROM list_report WHERE id = ?', [reportId]);
        
        if (rows.length > 0) {
            const report = rows[0];
            
            if (report.proof && report.proof_type) {
                try {
                    report.proof = formatStoredAsset(report.proof, report.proof_type);
                    console.log('Image data prepared:', {
                        mimeType: report.proof_type,
                        dataLength: report.proof.length,
                        preview: report.proof.substring(0, 50) + '...'
                    });
                } catch (error) {
                    console.error('Error processing image:', error);
                    report.proof = null;
                }
            } else if (report.proof) {
                report.proof = formatStoredAsset(report.proof);
            }

            res.status(200).json(report);
        } else {
            res.status(404).json({ message: 'Report not found' });
        }
    } catch (error) {
        console.error('Error fetching report details:', error);
        res.status(400).json({ message: 'Error fetching report details', error: error.message });
    }
});

// Update the approval endpoint to properly get plumber username
app.post('/api/report/:id/approve', async (req, res) => {
    const { id } = req.params;
    let connection;
    
    try {
        // Get a connection from the pool
        connection = await pool.getConnection();
        
        // Start transaction
        await connection.beginTransaction();

        // Get the report data with plumber username
        const [reportData] = await connection.query(`
            SELECT r.*, 
                   p.username as plumber_username,
                   p.id as plumber_id
            FROM list_report r
            LEFT JOIN PDA p ON r.plumber_id = p.id
            WHERE r.id = ?`, [id]);

        if (!reportData || reportData.length === 0) {
            throw new Error('Report not found');
        }

        const [accomplishedData] = await connection.query(
            'SELECT * FROM `accomplish-report` WHERE report_id = ?', 
            [id]
        );

        if (!accomplishedData || accomplishedData.length === 0) {
            throw new Error('Accomplished report data not found');
        }

        // Verify plumber data
        if (!reportData[0]?.plumber_id) {
            throw new Error('No plumber assigned to this report');
        }

        // Get plumber username directly from PDA table
        const [plumberData] = await connection.query(
            'SELECT username FROM PDA WHERE id = ? AND role = "plumber"',
            [reportData[0].plumber_id]
        );

        if (!plumberData[0]?.username) {
            throw new Error('Invalid plumber assignment');
        }

        const plumberUsername = plumberData[0].username;

        let proof = reportData[0].proof;
        let accomplishProof = accomplishedData[0].accomplish_proof;

        proof = await compressStoredAsset(proof, reportData[0].proof_type);
        accomplishProof = await compressStoredAsset(accomplishProof);

        await connection.query(`
            INSERT INTO approved_reports (
                client_name, date, address, contact_no, 
                service_description, nature_of_service, location,
                proof, departure_time, arrival_time, 
                accomplish_date, accomplish_proof, plumber_username
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            reportData[0].client_name,
            reportData[0].date,
            reportData[0].address,
            reportData[0]['contact no.'],
            reportData[0].service_description,
            reportData[0]['nature of service'],
            reportData[0].location,
            proof,
            accomplishedData[0].departure_time,
            accomplishedData[0].arrival_time,
            accomplishedData[0].accomplish_date,
            accomplishProof,
            plumberUsername
        ]);

        // Delete from list_report and accomplish-report
        await connection.query('DELETE FROM `accomplish-report` WHERE report_id = ?', [id]);
        await connection.query('DELETE FROM list_report WHERE id = ?', [id]);

        // Commit the transaction
        await connection.commit();
        
        res.json({ 
            message: 'Report approved and archived successfully',
            plumberUsername: plumberUsername
        });
    } catch (error) {
        console.error('Error in approval process:', error);
        
        // Rollback if we have a connection
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error('Error rolling back:', rollbackError);
            }
        }

        res.status(500).json({ 
            message: 'Error approving report', 
            error: error.message 
        });
    } finally {
        // Release the connection back to the pool
        if (connection) {
            connection.release();
        }
    }
});

// POST route for user login
app.post('/api/login', async (req, res) => {
    const { username, password, role } = req.body;

    if (!username || !password || !role) {
        return res.status(400).json({ message: 'Username, password, and role are required' });
    }

    try {
        const [rows] = await pool.query(
            `
                SELECT
                    id,
                    username,
                    role,
                    contact_no,
                    assigned_area,
                    account_status,
                    last_active
                FROM PDA
                WHERE username = ? AND password = ? AND role = ?
                LIMIT 1
            `,
            [username, password, role]
        );

        if (rows.length > 0) {
            const sessionToken = createSessionToken();
            const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

            await pool.query('DELETE FROM app_sessions WHERE user_id = ?', [rows[0].id]);
            await pool.query(
                'INSERT INTO app_sessions (session_token, user_id, expires_at) VALUES (?, ?, ?)',
                [sessionToken, rows[0].id, expiresAt]
            );
            await pool.query('UPDATE PDA SET last_active = CURRENT_TIMESTAMP WHERE id = ?', [rows[0].id]);

            const responseUser = mapUserRecord({
                ...rows[0],
                last_active: new Date().toISOString()
            });

            res.cookie(SESSION_COOKIE_NAME, sessionToken, SESSION_COOKIE_OPTIONS);
            res.status(200).json({ message: 'Login successful', user: responseUser });
        } else {
            res.status(401).json({ message: 'Invalid username, password, or role' });
        }
    } catch (error) {
        console.error('Error during login:', error);
        res.status(400).json({ message: 'Error during login', error: error.message });
    }
});

app.get('/api/session', async (req, res) => {
    try {
        const authenticatedUser = await getAuthenticatedUser(req);

        if (!authenticatedUser) {
            return res.status(401).json({ authenticated: false });
        }

        res.status(200).json({ authenticated: true, user: authenticatedUser });
    } catch (error) {
        console.error('Error fetching session:', error);
        res.status(500).json({ message: 'Failed to fetch session' });
    }
});

app.post('/api/logout', async (req, res) => {
    const sessionToken = getSessionTokenFromRequest(req);

    try {
        if (sessionToken) {
            await pool.query('DELETE FROM app_sessions WHERE session_token = ?', [sessionToken]);
        }

        res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_CLEAR_OPTIONS);
        res.status(200).json({ message: 'Logged out successfully' });
    } catch (error) {
        console.error('Error during logout:', error);
        res.status(500).json({ message: 'Failed to logout' });
    }
});

app.get('/api/me', async (req, res) => {
    try {
        const authenticatedUser = await getAuthenticatedUser(req);

        if (!authenticatedUser) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        res.status(200).json({ user: authenticatedUser });
    } catch (error) {
        console.error('Error fetching profile:', error);
        res.status(500).json({ message: 'Failed to fetch profile' });
    }
});

app.put('/api/me/profile', async (req, res) => {
    const { username, password, contactNo, assignedArea } = req.body;

    try {
        const authenticatedUser = await getAuthenticatedUser(req);

        if (!authenticatedUser) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        if (!username?.trim()) {
            return res.status(400).json({ message: 'Username is required' });
        }

        const updateClauses = [
            'username = ?',
            'contact_no = ?',
            'assigned_area = ?',
            'last_active = CURRENT_TIMESTAMP'
        ];
        const parameters = [
            username.trim(),
            contactNo?.trim() || null,
            assignedArea?.trim() || null
        ];

        if (password?.trim()) {
            updateClauses.push('password = ?');
            parameters.push(password.trim());
        }

        parameters.push(authenticatedUser.id);

        await pool.query(
            `UPDATE PDA SET ${updateClauses.join(', ')} WHERE id = ?`,
            parameters
        );

        const [rows] = await pool.query(
            `
                SELECT
                    id,
                    username,
                    role,
                    contact_no,
                    assigned_area,
                    account_status,
                    last_active
                FROM PDA
                WHERE id = ?
                LIMIT 1
            `,
            [authenticatedUser.id]
        );

        res.status(200).json({
            message: 'Profile updated successfully',
            user: mapUserRecord(rows[0])
        });
    } catch (error) {
        console.error('Error updating profile:', error);
        res.status(500).json({ message: 'Failed to update profile' });
    }
});

// Add this new endpoint to get report by location
app.get('/api/reports/location/:lat/:lng', async (req, res) => {
    const { lat, lng } = req.params;
    try {
        const [rows] = await pool.query(
            'SELECT * FROM list_report WHERE location = ?', 
            [`${lat}, ${lng}`]
        );
        if (rows.length > 0) {
            res.status(200).json(rows[0]);
        } else {
            res.status(404).json({ message: 'Report not found at this location' });
        }
    } catch (error) {
        console.error('Error fetching report by location:', error);
        res.status(400).json({ message: 'Error fetching report', error: error.message });
    }
});

// Update approved reports endpoint
app.get('/api/approved-reports', async (req, res) => {
    try {
        // First get all completed reports with their plumber info
        const [completedReports] = await pool.query(`
            SELECT lr.client_name, 
                   p.username as plumber_username
            FROM list_report lr
            JOIN PDA p ON lr.plumber_id = p.id
            WHERE p.role = 'plumber'
            AND lr.status = 'completed'
        `);

        // Create a map of client names to plumber usernames
        const plumberMap = {};
        completedReports.forEach(report => {
            plumberMap[report.client_name] = report.plumber_username;
        });

        // Get approved reports and add plumber info
        const [rows] = await pool.query(`
            SELECT * FROM approved_reports 
            ORDER BY date DESC
        `);
        
        // Process and add plumber username
        const processedRows = rows.map(row => ({
            ...row,
            plumber_username: plumberMap[row.client_name] || row.plumber_username,
            proof: formatStoredAsset(row.proof, row.proof_type),
            accomplish_proof: formatStoredAsset(row.accomplish_proof)
        }));

        console.log('Processed Reports:', processedRows.map(row => ({
            id: row.id,
            client_name: row.client_name,
            plumber_username: row.plumber_username
        })));
        
        res.json(processedRows);
    } catch (error) {
        console.error('Error fetching approved reports:', error);
        res.status(500).json({ message: 'Failed to fetch approved reports' });
    }
});

// Add this near the start of your server.js, after creating the pool

// GET Username by User ID
app.get('/api/plumbers/:id/username', async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await pool.query(
            `
                SELECT
                    username,
                    contact_no,
                    assigned_area,
                    account_status,
                    last_active
                FROM PDA
                WHERE id = ?
            `,
            [id]
        );
        if (rows.length > 0) {
            res.status(200).json({
                username: rows[0].username,
                contact_no: rows[0].contact_no || '',
                assigned_area: rows[0].assigned_area || '',
                account_status: rows[0].account_status || 'Active',
                last_active: rows[0].last_active || null
            });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        console.error('Error fetching username:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// PUT Update Username and Password by User ID
app.put('/api/plumbers/:id', async (req, res) => {
    const { id } = req.params;
    const { username, password, contactNo, assignedArea } = req.body;

    try {
        const updateClauses = [
            'username = ?',
            'contact_no = ?',
            'assigned_area = ?',
            'last_active = CURRENT_TIMESTAMP'
        ];
        const parameters = [
            username?.trim() || '',
            contactNo?.trim() || null,
            assignedArea?.trim() || null
        ];

        if (password?.trim()) {
            updateClauses.push('password = ?');
            parameters.push(password.trim());
        }

        parameters.push(id);

        const [result] = await pool.query(
            `UPDATE PDA SET ${updateClauses.join(', ')} WHERE id = ?`,
            parameters
        );

        if (result.affectedRows > 0) {
            res.status(200).json({ message: 'Profile updated successfully' });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        console.error('Error updating profile:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Update the job acceptance endpoint to use plumber_id
app.post('/api/reports/:id/accept', async (req, res) => {
    const { id } = req.params;
    const { plumberId } = req.body;
    
    try {
        // Start transaction
        await pool.query('START TRANSACTION');

        // Check if report exists and isn't already assigned
        const [report] = await pool.query(
            'SELECT * FROM list_report WHERE id = ?',
            [id]
        );

        if (report.length === 0) {
            await pool.query('ROLLBACK');
            return res.status(404).json({ message: 'Report not found' });
        }

        if (report[0].status === 'working') {
            await pool.query('ROLLBACK');
            return res.status(400).json({ message: 'Report already assigned' });
        }

        // Update the report status and assign plumber
        const [result] = await pool.query(
            'UPDATE list_report SET status = ?, plumber_id = ? WHERE id = ?',
            ['working', plumberId, id]
        );

        if (result.affectedRows === 0) {
            await pool.query('ROLLBACK');
            throw new Error('Failed to update report');
        }

        // Commit the transaction
        await pool.query('COMMIT');
        
        res.status(200).json({ message: 'Job accepted successfully' });
    } catch (error) {
        await pool.query('ROLLBACK');
        console.error('Error accepting job:', error);
        res.status(500).json({ 
            message: 'Failed to accept job',
            error: error.message
        });
    }
});

// Add this temporary route to check table structure

app.post('/api/reports/:id/accomplish', async (req, res) => {
    const { id } = req.params;
    const { 
        departureTime, 
        arrivalTime, 
        accomplishedDate, 
        proof
    } = req.body;

    try {
        await pool.query('START TRANSACTION');

        // Check if report exists and hasn't been completed yet
        const [reportCheck] = await pool.query(
            'SELECT * FROM list_report WHERE id = ? AND status != "completed"',
            [id]
        );

        if (reportCheck.length === 0) {
            await pool.query('ROLLBACK');
            return res.status(404).json({ 
                message: 'Report not found or already completed',
                reportId: id
            });
        }

        const storedProof = await storeAccomplishmentAsset(proof);

        const [accomplishResult] = await pool.query(
            'INSERT INTO `accomplish-report` (report_id, departure_time, arrival_time, accomplish_date, accomplish_proof) VALUES (?, ?, ?, ?, ?)',
            [id, departureTime, arrivalTime, accomplishedDate, storedProof]
        );

        // Update report status to completed
        await pool.query(
            'UPDATE list_report SET status = "completed" WHERE id = ?',
            [id]
        );

        await pool.query('COMMIT');
        
        res.json({ 
            message: 'Report accomplished successfully',
            reportId: id,
            accomplishmentId: accomplishResult.insertId
        });

    } catch (error) {
        await pool.query('ROLLBACK');
        console.error('Server error:', error);
        res.status(500).json({ 
            message: 'Database error while submitting report',
            error: error.message
        });
    }
});

// Add this new endpoint to get accomplished report details
app.get('/api/reports/:id/accomplished', async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await pool.query(
            'SELECT * FROM `accomplish-report` WHERE report_id = ?',
            [id]
        );
        
        if (rows.length > 0) {
            const accomplishedReport = rows[0];
            accomplishedReport.accomplish_proof = formatStoredAsset(accomplishedReport.accomplish_proof);
            res.status(200).json(accomplishedReport);
        } else {
            res.status(404).json({ message: 'Accomplished report not found' });
        }
    } catch (error) {
        console.error('Error fetching accomplished report:', error);
        res.status(500).json({ 
            message: 'Failed to fetch accomplished report',
            error: error.message 
        });
    }
});

// Add new establishment location endpoint
app.post('/api/locations', async (req, res) => {
    const { location, location_name, type } = req.body;
    
    try {
        // Check if establishment with same name already exists
        const [existing] = await pool.query(
            'SELECT * FROM location WHERE location_name = ?',
            [location_name]
        );

        if (existing.length > 0) {
            return res.status(400).json({
                message: 'An establishment with this name already exists'
            });
        }

        // Insert new establishment
        const [result] = await pool.query(
            'INSERT INTO location (location, location_name, type) VALUES (?, ?, ?)',
            [location, location_name, type]
        );

        res.status(201).json({ 
            message: 'Establishment added successfully',
            establishment: {
                id: result.insertId,
                name: location_name,
                location: location,
                type: type
            }
        });
    } catch (error) {
        console.error('Error adding establishment:', error);
        res.status(500).json({ 
            message: 'Failed to add establishment',
            error: error.message 
        });
    }
});

// Also add a GET endpoint to fetch all establishments
app.get('/api/locations', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM location');
        
        // Transform the data into the format needed by the frontend
        const locationMap = {};
        rows.forEach(loc => {
            const [lat, lng] = loc.location.split(',').map(coord => parseFloat(coord.trim()));
            locationMap[loc.location_name] = { 
                lat, 
                lng,
                type: loc.type
            };
        });

        res.status(200).json(locationMap);
    } catch (error) {
        console.error('Error fetching locations:', error);
        res.status(500).json({ 
            message: 'Failed to fetch locations',
            error: error.message 
        });
    }
});

// Update the PUT endpoint for locations
app.put('/api/locations/:name', async (req, res) => {
    const { name } = req.params;
    const { location, location_name, type } = req.body;

    try {
        // First check if the establishment exists
        const [checkResult] = await pool.query(
            'SELECT * FROM location WHERE location_name = ?',
            [name]
        );

        if (checkResult.length === 0) {
            return res.status(404).json({ 
                message: 'Establishment not found'
            });
        }

        // Update the establishment
        const [result] = await pool.query(
            'UPDATE location SET location = ?, location_name = ?, type = ? WHERE location_name = ?',
            [location, location_name, type, name]
        );

        if (result.affectedRows === 0) {
            throw new Error('Failed to update establishment');
        }

        res.status(200).json({ 
            message: 'Establishment updated successfully',
            establishment: {
                name: location_name,
                location: location,
                type: type
            }
        });
    } catch (error) {
        console.error('Error updating establishment:', error);
        res.status(500).json({ 
            message: 'Failed to update establishment',
            error: error.message 
        });
    }
});

// Add DELETE endpoint for locations
app.delete('/api/locations/:name', async (req, res) => {
    const { name } = req.params;

    try {
        // First check if the establishment exists
        const [checkResult] = await pool.query(
            'SELECT * FROM location WHERE location_name = ?',
            [name]
        );

        if (checkResult.length === 0) {
            return res.status(404).json({ 
                message: 'Establishment not found'
            });
        }

        // Delete the establishment
        const [result] = await pool.query(
            'DELETE FROM location WHERE location_name = ?',
            [name]
        );

        if (result.affectedRows === 0) {
            throw new Error('Failed to delete establishment');
        }

        res.status(200).json({ 
            message: 'Establishment deleted successfully',
            name: name
        });
    } catch (error) {
        console.error('Error deleting establishment:', error);
        res.status(500).json({ 
            message: 'Failed to delete establishment',
            error: error.message 
        });
    }
});

// Add endpoint to fetch all coordinates
app.get('/api/coordinates', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM coordinates');
        
        // Transform into the format needed by the frontend
        const coordinatesMap = {};
        rows.forEach(coord => {
            coordinatesMap[coord.node_id] = [
                parseFloat(coord.latitude),
                parseFloat(coord.longitude)
            ];
        });

        res.status(200).json(coordinatesMap);
    } catch (error) {
        console.error('Error fetching coordinates:', error);
        res.status(500).json({ 
            message: 'Failed to fetch coordinates',
            error: error.message 
        });
    }
});

// Add endpoint to fetch graph structure
app.get('/api/graph', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM coordinates');
        
        // Helper function to calculate distance using Haversine formula
        const calculateDistance = (lat1, lng1, lat2, lng2) => {
            const R = 6371; // Earth's radius in km
            const dLat = (lat2 - lat1) * Math.PI / 180;
            const dLng = (lng2 - lng1) * Math.PI / 180;
            const a = 
                Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
                Math.sin(dLng/2) * Math.sin(dLng/2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
            return R * c;
        };

        // Create a map of node coordinates
        const nodeCoords = {};
        rows.forEach(node => {
            nodeCoords[node.node_id] = [
                parseFloat(node.latitude),
                parseFloat(node.longitude)
            ];
        });
        
        // Define graph connections structure
        const graphConnections = {
            // Main nodes (A1-A10)
            'A1': ['A2', 'A3', 'GCC'],
            'A2': ['B1', 'A1', 'A4'],
            'A3': ['A1', 'Paborito', 'A7', 'B10'],
            'A4': ['A2', 'A5', 'B6'],
            'A5': ['A4', 'A6', '7/11', 'LCC'],
            'A6': ['A5', 'A7'],
            'A7': ['A3', 'A8', 'A6', 'C4'],
            'A8': ['A7', 'A9', 'jolibee', 'Grace'],
            'A9': ['A8', 'Prime 1', 'Solid Metal', 'C9'],
            'A10': ['Prime 1', 'B6', 'LCC', 'D4'],

            // B nodes (B1-B10)
            'B1': ['Isang Cusina', 'B3', 'A2', 'B2'],
            'B2': ['B1', 'Paborito', 'C2'],
            'B3': ['B5', 'St Paul', 'B1'],
            'B4': ['St Paul', 'E2', 'B6', 'B7'],
            'B5': ['F10', 'B3'],
            'B6': ['B4', 'A4', 'A10', 'B8'],
            'B7': ['B9', 'B4', 'Central'],
            'B8': ['Central', 'B6', 'D4', 'D7'],
            'B9': ['G1', 'B7'],
            'B10': ['A3', 'C4', 'C1'],

            // C nodes (C1-C10)
            'C1': ['C2', 'C3', 'B10'],
            'C2': ['B2', 'C1'],
            'C3': ['C1'],
            'C4': ['A7', 'B10', 'C6', 'C5'],
            'C5': ['C4', 'Doña', 'C7', 'C9'],
            'C6': ['C4', 'C7'],
            'C7': ['C5', 'C6', 'C8'],
            'C8': ['C7', 'H1'],
            'C9': ['C5', 'C10', 'A9'],
            'C10': ['C9', '101', 'D3'],

            // D nodes (D1-D10)
            'D1': ['101', 'Solid Metal', 'D2', 'D4'],
            'D2': ['D5', 'D1', 'D3'],
            'D3': ['C10', 'D2', 'G10'],
            'D4': ['A10', 'B8', 'Motortrade', 'D1'],
            'D5': ['Motortrade', 'D6', 'D2'],
            'D6': ['D5', 'D7'],
            'D7': ['D6', 'D8', 'B8'],
            'D8': ['D7', 'D9', 'G4'],
            'D9': ['D8', 'D10', 'G3'],
            'D10': ['D9', 'E1'],

            // E nodes (E1-E10)
            'E1': ['D10', 'E2', 'G1', 'PSU', 'p1'],
            'E2': ['F9', 'E1', 'B4'],
            'E3': ['F5', 'F10', 'F9'],
            'E4': ['E5', 'F5', 'E7'],
            'E5': ['E4', 'E6'],
            'E6': ['E5', 'E7', 'E8'],
            'E7': ['E4', 'E6', 'E9'],
            'E8': ['E6', 'E9', 'E10'],
            'E9': ['E7', 'E8', 'F1'],
            'E10': ['E8', 'F1', 'F2'],

            // F nodes (F1-F10)
            'F1': ['E10', 'E9', 'F3'],
            'F2': ['E10', 'F3'],
            'F3': ['F2', 'F1', '7-Eleven'],
            'F5': ['E4', 'E3'],
            'F9': ['E2', 'E3'],
            'F10': ['E3', 'B5'],

            // G nodes (G1-G10)
            'G1': ['E1', 'B9', 'G2'],
            'G2': ['G1'],
            'G3': ['D9'],
            'G4': ['D8', 'G5'],
            'G5': ['G4', 'G6'],
            'G6': ['G5', 'G7'],
            'G7': ['G6', 'G8'],
            'G8': ['G7', 'G9'],
            'G9': ['G8', 'G10'],
            'G10': ['D3', 'G9'],

            // H node
            'H1': ['C8'],
            'p1': ['E1', 'PSU'],

            // Landmarks and establishments
            'GCC': ['A1', 'Paborito'],
            'LCC': ['A5', 'A10'],
            'Paborito': ['B2', 'A3', 'GCC'],
            'Grace': ['A8', 'Doña'],
            'Doña': ['Grace', 'C5'],
            'Prime 1': ['A9', 'A10'],
            'Isang Cusina': ['B1'],
            'jolibee': ['A8', '7/11'],
            '7/11': ['jolibee', 'A5'],
            'St Paul': ['B3', 'B4'],
            'Central': ['B8', 'B7'],
            'Solid Metal': ['D1', 'A9'],
            '101': ['D1', 'C10'],
            'Motortrade': ['D5', 'D4'],
            'PSU': ['p1', 'E1', '7-Eleven'],
            '7-Eleven': ['PSU', 'F3']
        };
        
        // Create graph structure with actual distances
        const graph = {};
            
            // Helper function to add connection with distance
        const addConnection = (from, to, connections) => {
                if (nodeCoords[from] && nodeCoords[to]) {
                    connections[to] = calculateDistance(...nodeCoords[from], ...nodeCoords[to]);
                }
            };

        // Build the graph with distances
        Object.entries(graphConnections).forEach(([node, connections]) => {
            graph[node] = {};
            connections.forEach(connectedNode => {
                addConnection(node, connectedNode, graph[node]);
            });
        });

        // Make connections bidirectional
        Object.entries(graph).forEach(([from, connections]) => {
            Object.entries(connections).forEach(([to, distance]) => {
                if (!graph[to]) {
                    graph[to] = {};
                }
                graph[to][from] = distance;
            });
        });

        res.status(200).json(graph);
    } catch (error) {
        console.error('Error fetching graph:', error);
        res.status(500).json({ 
            message: 'Failed to fetch graph',
            error: error.message 
        });
    }
});

// Add test endpoint to verify coordinates data
app.get('/api/test-coordinates', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM coordinates');
        console.log('Raw coordinates data:', rows);
        res.status(200).json(rows);
    } catch (error) {
        console.error('Error testing coordinates:', error);
        res.status(500).json({ 
            message: 'Failed to test coordinates',
            error: error.message 
        });
    }
});

if (hasBundledFrontend) {
    app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
            return next();
        }

        return res.sendFile(path.join(frontendBuildDirectory, 'index.html'));
    });
}

const getDatabaseProviderLabel = () =>
    String(poolConfig.host || '').includes('tidbcloud.com')
        ? 'TiDB Cloud'
        : 'MySQL-compatible database';

const getStorageProviderLabel = () =>
    isCloudinaryConfigured ? 'Cloudinary' : 'database/base64';

let initializationPromise = null;

export const initializeApp = async () => {
    if (!initializationPromise) {
        initializationPromise = (async () => {
            await ensureDatabaseSchema();

            const connection = await pool.getConnection();
            await connection.ping();
            connection.release();

            return app;
        })().catch((error) => {
            initializationPromise = null;
            throw error;
        });
    }

    return initializationPromise;
};

export const startServer = async () => {
    try {
        await initializeApp();

        app.listen(PORT, () => {
            console.log(`Server is running on http://localhost:${PORT}`);
            console.log(
                `Connected to ${getDatabaseProviderLabel()} (${poolConfig.host}:${poolConfig.port}/${poolConfig.database})`
            );
            console.log(`Asset storage provider: ${getStorageProviderLabel()}`);
        });
    } catch (error) {
        console.error('Failed to initialize database connection:', error.message);
        process.exit(1);
    }
};

const isDirectExecution = process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectExecution) {
    startServer();
}

export default app;
