import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
    queueLimit: 0
});

async function testConnection() {
    try {
        const connection = await pool.getConnection();
        console.log('\x1b[32m%s\x1b[0m', '✓ Database connection successful');
        connection.release();
        return true;
    } catch (error) {
        console.error('\x1b[31m%s\x1b[0m', '✗ Database connection failed:', error.message);
        return false;
    }
}

async function initDatabase() {
    try {
        // Test connection first
        const isConnected = await testConnection();
        if (!isConnected) {
            throw new Error('Unable to establish database connection');
        }

        // Read and execute schema file
        const sqlScript = fs.readFileSync(path.join(__dirname, 'railway-schema.sql'), 'utf8');
        const statements = sqlScript
            .split(';')
            .filter(statement => statement.trim())
            .map(statement => statement.trim());

        console.log('\x1b[36m%s\x1b[0m', '\nExecuting schema statements...');
        
        for (const statement of statements) {
            try {
                await pool.query(statement);
                console.log('\x1b[32m%s\x1b[0m', `✓ Successfully executed: ${statement.substring(0, 50)}...`);
            } catch (queryError) {
                console.error('\x1b[31m%s\x1b[0m', `✗ Error executing statement:`);
                console.error(statement);
                console.error('Error details:', queryError.message);
            }
        }

        console.log('\x1b[32m%s\x1b[0m', '\n✓ Database initialization completed');
    } catch (error) {
        console.error('\x1b[31m%s\x1b[0m', '\n✗ Database initialization failed:');
        console.error({
            message: error.message,
            code: error.code,
            errno: error.errno,
            sqlState: error.sqlState,
            sqlMessage: error.sqlMessage
        });
        process.exit(1);
    } finally {
        await pool.end();
    }
}

// Run the initialization
initDatabase().catch(error => {
    console.error('\x1b[31m%s\x1b[0m', 'Fatal error:', error);
    process.exit(1);
});