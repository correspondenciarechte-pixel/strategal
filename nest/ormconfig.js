// ✅ Jarabesoft Standard: Environment-based database configuration
// This file is used for CLI operations and migrations
// For runtime, the configuration comes from the container environment

module.exports = {
    type: process.env.DB_TYPE,
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    entities: ['dist/**/*.entity.js'],
    synchronize: process.env.DB_SYNCHRONIZE === 'true',
    logging: process.env.DB_LOGGING === 'true',
    // ✅ Additional production configurations
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    extra: {
        connectionLimit: 10,
        typeCast: true,
    },
};