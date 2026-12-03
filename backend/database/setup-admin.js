const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env"), quiet: true });

const bcrypt = require("bcryptjs");
const { getPool, testConnection, closePool } = require("./db");

/**
 * Safely creates or updates the initial administrator account from environment variables
 * (ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME).
 * Never exposes public HTTP admin registration.
 */
async function setupInitialAdmin({ closeAfter = true } = {}) {
    const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || "";
    const fullName = (process.env.ADMIN_NAME || "InternSpace Administrator").trim();

    if (!email || !password) {
        throw new Error(
            "ADMIN_EMAIL and ADMIN_PASSWORD must be set in backend/.env or environment variables before running setup-admin."
        );
    }

    if (password.length < 8) {
        throw new Error("ADMIN_PASSWORD must be at least 8 characters long.");
    }

    await testConnection();
    const pool = getPool();
    const client = await pool.connect();

    try {
        const passwordHash = await bcrypt.hash(password, 12);

        const existing = await client.query(
            "SELECT id, role FROM users WHERE LOWER(email) = LOWER($1)",
            [email]
        );

        if (existing.rows.length > 0) {
            const updated = await client.query(
                `UPDATE users
                 SET full_name = $1,
                     password_hash = $2,
                     role = 'admin',
                     updated_at = NOW()
                 WHERE id = $3
                 RETURNING id, full_name, email, role`,
                [fullName, passwordHash, existing.rows[0].id]
            );
            console.log("Updated existing administrator account:", updated.rows[0]);
            return updated.rows[0];
        }

        const inserted = await client.query(
            `INSERT INTO users (
                full_name, email, phone, password_hash, role,
                college_name, department, study_year, interested_domains
            ) VALUES ($1, $2, $3, $4, 'admin', $5, $6, $7, $8)
            RETURNING id, full_name, email, role`,
            [
                fullName,
                email,
                "+910000000000",
                passwordHash,
                "InternSpace Administration",
                "Program Management",
                "Administrator",
                ["All Domains"]
            ]
        );

        console.log("Created initial administrator account:", inserted.rows[0]);
        return inserted.rows[0];
    } finally {
        client.release();
        if (closeAfter) {
            await closePool();
        }
    }
}

if (require.main === module) {
    setupInitialAdmin({ closeAfter: true }).catch((error) => {
        console.error("Admin setup failed:", error.message);
        process.exit(1);
    });
}

module.exports = { setupInitialAdmin };
