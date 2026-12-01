const fs = require("fs");
const path = require("path");
const { getPool, testConnection, closePool } = require("./db");

const SCHEMA_PATH = path.join(__dirname, "schema.sql");
const SQLITE_DB_PATH = path.join(__dirname, "internspace.db");
const BACKUP_JSON_PATH = path.join(__dirname, "sqlite-backup.json");

/**
 * Reads existing internship records safely without modifying the SQLite backup.
 * Prefers reading directly from internspace.db via Node's built-in node:sqlite
 * when available, and falls back to sqlite-backup.json.
 */
function loadExistingRecords() {
    if (fs.existsSync(SQLITE_DB_PATH)) {
        try {
            const { DatabaseSync } = require("node:sqlite");
            const sqliteDb = new DatabaseSync(SQLITE_DB_PATH, { readOnly: true });
            try {
                const rows = sqliteDb.prepare("SELECT * FROM internships ORDER BY id ASC").all();
                return rows;
            } finally {
                sqliteDb.close();
            }
        } catch (err) {
            console.warn(
                "Could not read internspace.db via node:sqlite (" +
                    err.message +
                    "). Falling back to sqlite-backup.json."
            );
        }
    }

    if (fs.existsSync(BACKUP_JSON_PATH)) {
        const raw = fs.readFileSync(BACKUP_JSON_PATH, "utf8");
        return JSON.parse(raw);
    }

    return [];
}

/**
 * Creates the PostgreSQL schema if needed and safely migrates existing SQLite
 * internship records into Supabase PostgreSQL without overwriting or duplicating rows.
 */
async function migrate() {
    await testConnection();
    const pool = getPool();
    const client = await pool.connect();

    try {
        const schemaSql = fs.readFileSync(SCHEMA_PATH, "utf8");
        await client.query(schemaSql);

        const records = loadExistingRecords();
        let insertedCount = 0;
        let skippedCount = 0;

        await client.query("BEGIN");

        const insertQuery = `
            INSERT INTO internships (id, company, title, domain, duration, stipend, location, description, created_at, updated_at)
            SELECT $1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9::timestamptz, NOW()), COALESCE($10::timestamptz, NOW())
            WHERE NOT EXISTS (
                SELECT 1
                FROM internships existing
                WHERE existing.id = $1
                   OR (existing.company = $2 AND existing.title = $3)
            )
            RETURNING id
        `;

        for (const row of records) {
            const createdAt = row.created_at ? `${row.created_at.replace(" ", "T")}Z` : null;
            const updatedAt = row.updated_at ? `${row.updated_at.replace(" ", "T")}Z` : null;

            const result = await client.query(insertQuery, [
                row.id,
                row.company,
                row.title,
                row.domain,
                row.duration,
                Number(row.stipend) || 0,
                row.location ?? null,
                row.description ?? null,
                createdAt,
                updatedAt
            ]);

            if (result.rowCount > 0) {
                insertedCount += 1;
            } else {
                skippedCount += 1;
            }
        }

        await client.query(`
            SELECT setval(
                pg_get_serial_sequence('internships', 'id'),
                COALESCE((SELECT MAX(id) FROM internships), 1),
                EXISTS (SELECT 1 FROM internships)
            )
        `);

        await client.query("COMMIT");

        console.log(
            `Migration complete. Total source records: ${records.length}, inserted: ${insertedCount}, skipped (already present): ${skippedCount}.`
        );
    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
    } finally {
        client.release();
        await closePool();
    }
}

if (require.main === module) {
    migrate().catch((error) => {
        console.error("Migration failed:", error.message);
        process.exit(1);
    });
}

module.exports = { migrate, loadExistingRecords };
