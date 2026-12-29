
require("dotenv").config();

const { Pool } = require("pg");

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,

    ssl: {
        rejectUnauthorized: false
    },

    // Connection pool settings
    max: 5,
    min: 0,

    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 20000,

    // Keep connection alive
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000
});

// Database connection error monitoring
pool.on("error", (error) => {
    console.error("Database pool error:", error.message);
});

module.exports = pool;
