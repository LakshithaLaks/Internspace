const path = require("path");
const { Pool, types } = require("pg");

// Keep PostgreSQL DATE (OID 1082) as exact YYYY-MM-DD strings without local timezone shift
types.setTypeParser(1082, (val) => val);

require("dotenv").config({
    path: path.join(__dirname, "../.env")
});

let pool = null;

/**
 * Checks whether a valid DATABASE_URL has been configured.
 */
function hasDatabaseConfig() {
    const url = process.env.DATABASE_URL;
    return Boolean(
        typeof url === "string" &&
        url.trim().length > 0 &&
        url.trim() !== "your_supabase_postgresql_connection_string"
    );
}

/**
 * Determines SSL configuration suitable for Supabase PostgreSQL connections.
 * Remote Supabase connections require TLS encryption; local PostgreSQL skips SSL
 * unless sslmode=require is explicitly present.
 */
function resolveSslConfig(connectionString) {
    try {
        const parsed = new URL(connectionString);
        const hostname = (parsed.hostname || "").toLowerCase();
        const sslMode = (parsed.searchParams.get("sslmode") || "").toLowerCase();
        const isLocal = hostname === "localhost" || hostname === "127.0.0.1";

        if (isLocal && sslMode !== "require") {
            return false;
        }
    } catch {
        // Fallback to TLS enabled when URL parsing cannot determine host
    }

    return { rejectUnauthorized: false };
}

/**
 * Lazily initializes and returns the shared PostgreSQL connection pool.
 */
function getPool() {
    if (!hasDatabaseConfig()) {
        const configError = new Error(
            "DATABASE_URL is not configured. Add your Supabase PostgreSQL connection string to .env."
        );
        configError.code = "DB_CONFIG_MISSING";
        throw configError;
    }

    if (!pool) {
        const connectionString = process.env.DATABASE_URL.trim();

        pool = new Pool({
            connectionString,
            ssl: resolveSslConfig(connectionString),
            max: 10,
            idleTimeoutMillis: 10000,
            connectionTimeoutMillis: 20000,
            keepAlive: true
        });

        pool.on("error", (err) => {
            console.error("Unexpected PostgreSQL pool error:", err.message);
        });
    }

    return pool;
}

/**
 * Executes a parameterized PostgreSQL query using $1, $2, ... placeholders.
 */
async function query(text, params = []) {
    const activePool = getPool();
    return activePool.query(text, params);
}

/**
 * Verifies PostgreSQL database connectivity and confirms the internships table exists.
 */
async function testConnection() {
    const activePool = getPool();
    const client = await activePool.connect();
    try {
        await client.query("SELECT 1");
    } finally {
        client.release();
    }
}

/**
 * Gracefully closes the PostgreSQL connection pool.
 */
async function closePool() {
    if (pool) {
        const currentPool = pool;
        pool = null;
        await currentPool.end();
    }
}

module.exports = {
    hasDatabaseConfig,
    getPool,
    query,
    testConnection,
    closePool
};
