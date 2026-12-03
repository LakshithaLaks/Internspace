const fs = require("fs");
const path = require("path");
const { getPool, testConnection, closePool } = require("./db");
const { getTasksForDomain, normalizeDomainName } = require("./domainTasks");
const { parseDurationDays } = require("../utils/dateUtils");

const SCHEMA_PATH = path.join(__dirname, "schema.sql");

/**
 * Safely provisions 5 domain-based tasks for a single internship inside an active DB client.
 */
async function ensureTasksForInternship(client, internship) {
    const tasks = getTasksForDomain(internship.domain);
    const normalizedDomain = normalizeDomainName(internship.domain);

    const insertTaskSql = `
        INSERT INTO internship_tasks (internship_id, task_number, domain, title, description, expected_outcome, submission_instructions)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (internship_id, task_number) DO NOTHING
    `;

    for (const task of tasks) {
        await client.query(insertTaskSql, [
            internship.id,
            task.task_number,
            normalizedDomain,
            task.title,
            task.description,
            task.expected_outcome,
            task.submission_instructions
        ]);
    }
}

/**
 * Runs non-destructive Task 4 schema migration, updates existing internship metadata
 * (duration_days, inferred Remote/Offline type), and provisions 5 domain tasks per internship.
 */
async function migrateTask4({ closeAfter = true } = {}) {
    await testConnection();
    const pool = getPool();
    const client = await pool.connect();

    try {
        const schemaSql = fs.readFileSync(SCHEMA_PATH, "utf8");
        await client.query(schemaSql);

        await client.query("BEGIN");

        const existingResult = await client.query(
            "SELECT id, domain, duration, duration_days, location, internship_type FROM internships ORDER BY id ASC"
        );

        for (const row of existingResult.rows) {
            const parsedDays = parseDurationDays(row.duration);
            const locLower = (row.location || "").toLowerCase();
            const inferredType =
                locLower.includes("on-site") || locLower.includes("onsite") || locLower.includes("offline")
                    ? "Offline"
                    : row.internship_type || "Remote";

            await client.query(
                `UPDATE internships
                 SET duration_days = $1,
                     internship_type = $2
                 WHERE id = $3`,
                [parsedDays, inferredType, row.id]
            );

            await ensureTasksForInternship(client, row);
        }

        await client.query("COMMIT");
        console.log(
            `Task 4 migration complete. Verified ${existingResult.rows.length} internships and provisioned 5 domain tasks each.`
        );
    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
    } finally {
        client.release();
        if (closeAfter) {
            await closePool();
        }
    }
}

if (require.main === module) {
    migrateTask4({ closeAfter: true }).catch((error) => {
        console.error("Task 4 migration failed:", error.message);
        process.exit(1);
    });
}

module.exports = {
    migrateTask4,
    ensureTasksForInternship
};
