const path = require("path");
require("dotenv").config({
    path: path.join(__dirname, "../.env"),
    quiet: true
});

const db = require("./db");

function parseArgs(argv) {
    const mode = argv.includes("--delete-unreferenced")
        ? "delete-unreferenced"
        : argv.includes("--enable")
            ? "enable"
            : "disable";

    const idsArg = argv.find((a) => a.startsWith("--ids="));
    let targetIds = [11, 12];
    if (argv.includes("--all-samples")) {
        targetIds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    } else if (idsArg) {
        targetIds = idsArg
            .replace("--ids=", "")
            .split(",")
            .map((v) => Number(v.trim()))
            .filter((n) => Number.isInteger(n) && n > 0);
    }

    return { mode, targetIds };
}

async function manageSampleData({ mode = "disable", targetIds = [11, 12] } = {}) {
    if (!Array.isArray(targetIds) || targetIds.length === 0) {
        throw new Error("No valid sample internship IDs provided.");
    }

    const client = await db.getClient();
    try {
        await client.query("BEGIN");

        if (mode === "disable" || mode === "enable") {
            const available = mode === "enable";
            const res = await client.query(
                `UPDATE internships
                 SET is_available = $1, updated_at = NOW()
                 WHERE id = ANY($2::int[])
                 RETURNING id, company, title, is_available`,
                [available, targetIds]
            );
            await client.query("COMMIT");
            return { mode, updated: res.rows };
        }

        const refsRes = await client.query(
            `SELECT i.id, i.company, i.title,
                    (SELECT COUNT(*)::int FROM applications a WHERE a.internship_id = i.id) AS app_count,
                    (SELECT COUNT(*)::int FROM offer_letters o WHERE o.internship_id = i.id) AS offer_count,
                    (SELECT COUNT(*)::int FROM certificates c WHERE c.internship_id = i.id) AS cert_count
             FROM internships i
             WHERE i.id = ANY($1::int[])
             ORDER BY i.id ASC`,
            [targetIds]
        );

        const deletableIds = [];
        const skipped = [];

        for (const row of refsRes.rows) {
            if (row.app_count === 0 && row.offer_count === 0 && row.cert_count === 0) {
                deletableIds.push(row.id);
            } else {
                skipped.push(row);
            }
        }

        let deleted = [];
        if (deletableIds.length > 0) {
            const delRes = await client.query(
                `DELETE FROM internships
                 WHERE id = ANY($1::int[])
                 RETURNING id, company, title`,
                [deletableIds]
            );
            deleted = delRes.rows;
        }

        await client.query("COMMIT");
        return { mode, deleted, skipped };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

if (require.main === module) {
    const opts = parseArgs(process.argv.slice(2));
    manageSampleData(opts)
        .then((result) => {
            console.log("Sample data operation complete:", JSON.stringify(result, null, 2));
            return db.closePool();
        })
        .catch((err) => {
            console.error("Sample data operation failed:", err.message);
            process.exit(1);
        });
}

module.exports = { manageSampleData, parseArgs };
