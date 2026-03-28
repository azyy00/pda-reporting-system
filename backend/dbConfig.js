import fs from 'fs';

const loadLocalEnvironment = () => {
    const envFileUrl = new URL('./.env', import.meta.url);

    if (!fs.existsSync(envFileUrl)) {
        return;
    }

    const fileContents = fs.readFileSync(envFileUrl, 'utf8');

    fileContents.split(/\r?\n/).forEach((line) => {
        const trimmedLine = line.trim();

        if (!trimmedLine || trimmedLine.startsWith('#')) {
            return;
        }

        const separatorIndex = trimmedLine.indexOf('=');

        if (separatorIndex === -1) {
            return;
        }

        const key = trimmedLine.slice(0, separatorIndex).trim();
        const rawValue = trimmedLine.slice(separatorIndex + 1).trim();
        const value = rawValue.replace(/^['"]|['"]$/g, '');

        if (key && process.env[key] === undefined) {
            process.env[key] = value;
        }
    });
};

loadLocalEnvironment();

const readEnvValue = (keys, { allowEmpty = false } = {}) => {
    for (const key of keys) {
        if (process.env[key] === undefined) {
            continue;
        }

        const value = typeof process.env[key] === 'string' ? process.env[key].trim() : process.env[key];

        if (allowEmpty || value !== '') {
            return value;
        }
    }

    return undefined;
};

const parsePort = (value, fallback) => {
    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) ? fallback : parsed;
};

const readSslCertificate = () => {
    const certificatePath = readEnvValue(['TIDB_SSL_CA_PATH', 'DB_SSL_CA_PATH']);
    const certificateValue = readEnvValue(['TIDB_SSL_CA', 'DB_SSL_CA']);

    if (certificateValue) {
        return certificateValue;
    }

    if (certificatePath && fs.existsSync(certificatePath)) {
        return fs.readFileSync(certificatePath, 'utf8');
    }

    return null;
};

const hasTiDBEnvironment =
    Boolean(readEnvValue(['TIDB_HOST'])) ||
    Boolean(readEnvValue(['TIDB_USER'])) ||
    Boolean(readEnvValue(['TIDB_DATABASE']));

const defaultPort = hasTiDBEnvironment ? 4000 : 3306;
const shouldUseSsl =
    String(readEnvValue(['TIDB_ENABLE_SSL', 'DB_SSL']) || (hasTiDBEnvironment ? 'true' : 'false'))
        .toLowerCase() === 'true';

const sslCertificate = readSslCertificate();

export const databaseConfig = {
    host: readEnvValue(['TIDB_HOST', 'DB_HOST']) || '127.0.0.1',
    port: parsePort(readEnvValue(['TIDB_PORT', 'DB_PORT']), defaultPort),
    user: readEnvValue(['TIDB_USER', 'DB_USER']) || 'root',
    password: readEnvValue(['TIDB_PASSWORD', 'DB_PASSWORD'], { allowEmpty: true }) || '',
    database: readEnvValue(['TIDB_DATABASE', 'DB_NAME']) || 'reporting_system',
    ...(shouldUseSsl
        ? {
              ssl: {
                  minVersion: 'TLSv1.2',
                  rejectUnauthorized: true,
                  ...(sslCertificate ? { ca: sslCertificate } : {})
              }
          }
        : {})
};

export const poolConfig = {
    ...databaseConfig,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

export const setupConfig = {
    host: databaseConfig.host,
    port: databaseConfig.port,
    user: databaseConfig.user,
    password: databaseConfig.password,
    multipleStatements: true,
    ...(databaseConfig.ssl ? { ssl: databaseConfig.ssl } : {})
};
