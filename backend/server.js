import express from 'express';
import mysql from 'mysql2/promise';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

import fs from 'fs';
import sharp from 'sharp';
import dotenv from 'dotenv';
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Add these middleware configurations
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

import corsConfig from './config/cors.config.js';

// Apply CORS configuration before other middleware
app.use(cors(corsConfig));

// Handle preflight requests
app.options('*', cors(corsConfig));

// Add security headers middleware
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Credentials', 'true');
    res.header('Access-Control-Allow-Origin', req.headers.origin);
    res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS');
    res.header(
        'Access-Control-Allow-Headers',
        'Origin, X-Requested-With, Content-Type, Accept, Authorization'
    );
    next();
});

// Add request logging middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// Create a connection pool to the MySQL database
const pool = mysql.createPool({
    host: process.env.MYSQLHOST || 'mainline.proxy.rlwy.net',
    user: process.env.MYSQLUSER || 'root',
    password: process.env.MYSQLPASSWORD || 'wFSHdbhmjhObeJlmXmtGlgQZLDkDzruC',
    database: process.env.MYSQLDATABASE || 'railway',
    port: process.env.MYSQLPORT || 41412,
    ssl: {
        rejectUnauthorized: false
    },
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 60000
});

// Add error handling for the pool
pool.on('error', (err) => {
    console.error('MySQL Pool Error:', err);
    if (err.code === 'PROTOCOL_CONNECTION_LOST') {
        console.error('Database connection was closed.');
    }
    if (err.code === 'ER_CON_COUNT_ERROR') {
        console.error('Database has too many connections.');
    }
    if (err.code === 'ECONNREFUSED') {
        console.error('Database connection was refused.');
    }
});

// Initialize database tables
const initDatabase = async () => {
    try {
        // First, create PDA table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS PDA (
                id INT PRIMARY KEY AUTO_INCREMENT,
                username VARCHAR(50) NOT NULL UNIQUE,
                password VARCHAR(50) NOT NULL,
                role ENUM('admin', 'plumber') NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Then create list_report table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS list_report (
                id INT PRIMARY KEY AUTO_INCREMENT,
                client_name VARCHAR(100) NOT NULL,
                address TEXT NOT NULL,
                \`contact no.\` VARCHAR(20) NOT NULL,
                date DATE NOT NULL,
                service_description TEXT,
                proof LONGBLOB,
                proof_type VARCHAR(50),
                \`nature of service\` VARCHAR(100),
                location VARCHAR(100),
                status ENUM('pending', 'working', 'completed') DEFAULT 'pending',
                plumber_id INT,
                accomplish_proof LONGTEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (plumber_id) REFERENCES PDA(id)
            )
        `);

        // Create accomplish-report table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS \`accomplish-report\` (
                id INT PRIMARY KEY AUTO_INCREMENT,
                report_id INT,
                departure_time VARCHAR(10),
                arrival_time VARCHAR(10),
                accomplish_date DATE,
                accomplish_proof LONGTEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (report_id) REFERENCES list_report(id)
            )
        `);

        console.log('Database tables initialized successfully');
    } catch (error) {
        console.error('Error initializing database tables:', error);
        throw error;
    }
};

// Update the pool connection logging
pool.getConnection()
    .then(async connection => {
        console.log('\x1b[32m%s\x1b[0m', 'Database Connection Status: SUCCESS');
        console.log('Connection details:', {
            host: process.env.MYSQLHOST,
            user: process.env.MYSQLUSER,
            database: process.env.MYSQLDATABASE,
            port: process.env.MYSQLPORT,
            connectionId: connection.threadId
        });
        connection.release();
        
        // Initialize database tables
        await initDatabase();
    })
    .catch(err => {
        console.error('\x1b[31m%s\x1b[0m', 'Database Connection Status: FAILED');
        console.error('Error details:', err.message);
        process.exit(1); // Exit if database connection fails
    });

// Middleware
// Make the uploads directory static and accessible
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Ensure uploads directory exists
if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: function(req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function(req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    // Accept images only
    if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
        return cb(new Error('Only image files are allowed!'), false);
    }
    cb(null, true);
};

const uploadConfig = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: fileFilter
});

// Sample route
app.get('/', (req, res) => {
    res.send('API is running...');
});

// Update the route for submitting reports
app.post('/api/report', uploadConfig.single('file'), async (req, res) => {
    try {
        // Your existing report submission logic
        // ...
    } catch (error) {
        console.error('Error submitting report:', error);
        res.status(500).json({ message: error.message });
    }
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
            ORDER BY r.created_at DESC
        `);
        res.status(200).json(rows);
    } catch (error) {
        console.error('Error fetching reports:', error);
        res.status(500).json({ message: error.message });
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
                    // Data should already be in base64 format
                    report.proof = `data:${report.proof_type};base64,${report.proof}`;
                    console.log('Image data prepared:', {
                        mimeType: report.proof_type,
                        dataLength: report.proof.length,
                        preview: report.proof.substring(0, 50) + '...'
                    });
                } catch (error) {
                    console.error('Error processing image:', error);
                    report.proof = null;
                }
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
    
    try {
        await pool.query('START TRANSACTION');

        // Get the report data with plumber username
        const [reportData] = await pool.query(`
            SELECT r.*, 
                   p.username as plumber_username,
                   p.id as plumber_id
            FROM list_report r
            LEFT JOIN PDA p ON r.plumber_id = p.id
            WHERE r.id = ?`, [id]);
            
        const [accomplishedData] = await pool.query(
            'SELECT * FROM `accomplish-report` WHERE report_id = ?', 
            [id]
        );

        // Verify plumber data
        if (!reportData[0]?.plumber_id) {
            throw new Error('No plumber assigned to this report');
        }

        // Get plumber username directly from PDA table
        const [plumberData] = await pool.query(
            'SELECT username FROM PDA WHERE id = ? AND role = "plumber"',
            [reportData[0].plumber_id]
        );

        if (!plumberData[0]?.username) {
            throw new Error('Invalid plumber assignment');
        }

        const plumberUsername = plumberData[0].username;

        console.log('Approval Data:', {
            reportId: id,
            plumberId: reportData[0].plumber_id,
            plumberUsername: plumberUsername,
            clientName: reportData[0].client_name
        });

        // Insert into approved_reports
        const [insertResult] = await pool.query(`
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
            reportData[0].proof,
            accomplishedData[0].departure_time,
            accomplishedData[0].arrival_time,
            accomplishedData[0].accomplish_date,
            accomplishedData[0].accomplish_proof,
            plumberUsername // Use the verified plumber username
        ]);

        // Log the insert result
        console.log('Insert Result:', {
            insertId: insertResult.insertId,
            plumberUsername: plumberUsername
        });

        // Delete from list_report and accomplish-report
        await pool.query('DELETE FROM `accomplish-report` WHERE report_id = ?', [id]);
        await pool.query('DELETE FROM list_report WHERE id = ?', [id]);

        await pool.query('COMMIT');
        res.json({ 
            message: 'Report approved and archived successfully',
            plumberUsername: plumberUsername
        });
    } catch (error) {
        await pool.query('ROLLBACK');
        console.error('Error approving report:', error);
        res.status(500).json({ message: error.message });
    }
});

// POST route for user login
app.post('/api/login', async (req, res) => {
    const { username, password, role } = req.body;

    try {
        // Query the database for user with matching username AND role
        const [users] = await pool.query(
            'SELECT * FROM PDA WHERE username = ? AND role = ?',
            [username, role]
        );

        const user = users[0];

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid username or role'
            });
        }

        // Check password
        if (user.password !== password) { // Note: In production, use proper password hashing
            return res.status(401).json({
                success: false,
                message: 'Invalid password'
            });
        }

        // Create session or token
        const token = 'your-token-generation-logic'; // Implement proper token generation

        res.json({
            success: true,
            message: 'Login successful',
            username: user.username,
            role: user.role,
            token: token
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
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
            proof: row.proof ? row.proof.toString('base64') : null,
            accomplish_proof: row.accomplish_proof ? 
                (row.accomplish_proof.startsWith('data:') ? 
                    row.accomplish_proof : 
                    `data:image/jpeg;base64,${row.accomplish_proof.toString('base64')}`) 
                : null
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
        const [rows] = await pool.query('SELECT username FROM PDA WHERE id = ?', [id]);
        if (rows.length > 0) {
            res.status(200).json({ username: rows[0].username });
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
    const { username, password } = req.body;

    try {
        const [result] = await pool.query(
            'UPDATE PDA SET username = ?, password = ? WHERE id = ?',
            [username, password, id]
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

        // Insert accomplishment report
        const [accomplishResult] = await pool.query(
            'INSERT INTO `accomplish-report` (report_id, departure_time, arrival_time, accomplish_date, accomplish_proof) VALUES (?, ?, ?, ?, ?)',
            [id, departureTime, arrivalTime, accomplishedDate, proof]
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

// Add this test route near your other routes
app.get('/api/test-db', async (req, res) => {
    try {
        const [result] = await pool.query('SELECT 1');
        res.json({
            success: true,
            message: 'Database connection successful',
            connection: {
                host: process.env.MYSQLHOST,
                database: process.env.MYSQLDATABASE,
                port: process.env.MYSQLPORT
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Database connection failed',
            error: error.message
        });
    }
});

// Add this new route before startServer()
app.get('/api/debug/pda', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT id, username, role FROM PDA');
        res.json({
            success: true,
            count: rows.length,
            data: rows
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Add this new route before startServer()
app.get('/api/init/pda', async (req, res) => {
    try {
        const createTableSQL = `
            CREATE TABLE IF NOT EXISTS PDA (
                id INT PRIMARY KEY AUTO_INCREMENT,
                username VARCHAR(50) NOT NULL UNIQUE,
                password VARCHAR(50) NOT NULL,
                role ENUM('admin', 'plumber') NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `;
        
        await pool.query(createTableSQL);
        
        // Insert default admin user if none exists
        const insertDefaultSQL = `
            INSERT IGNORE INTO PDA (username, password, role) 
            VALUES ('admin', 'admin123', 'admin')
        `;
        
        await pool.query(insertDefaultSQL);

        res.json({
            success: true,
            message: 'PDA table created successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Add find-port function
const findAvailablePort = async (startPort) => {
    let port = startPort;
    while (port < startPort + 50) { // Try next 50 ports
        try {
            await new Promise((resolve, reject) => {
                const server = app.listen(port, () => {
                    server.close();
                    resolve();
                }).on('error', () => {
                    reject();
                });
            });
            return port;
        } catch {
            port++;
        }
    }
    throw new Error('No available ports found');
};

// Update the server start function
const startServer = async () => {
    try {
        const port = await findAvailablePort(PORT);
        const server = app.listen(port, '0.0.0.0', () => {
            console.log('\x1b[36m%s\x1b[0m', `Server Status: RUNNING`);
            console.log(`URL: http://localhost:${port}`);
            console.log(`Press CTRL + C to stop the server`);
        });

        // Add error handler for the server
        server.on('error', (error) => {
            console.error('\x1b[31m%s\x1b[0m', 'Server Error:', error.message);
            process.exit(1);
        });

        // Add graceful shutdown
        process.on('SIGTERM', () => {
            console.log('Received SIGTERM. Performing graceful shutdown...');
            server.close(() => {
                console.log('Server closed. Exiting process.');
                process.exit(0);
            });
        });
    } catch (error) {
        console.error('\x1b[31m%s\x1b[0m', 'Failed to start server:', error.message);
        process.exit(1);
    }
};

startServer();

// At the bottom of your server.js file
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
