const express = require("express");
const db = require("../database/db");
const { authenticate, requireAdmin } = require("../middleware/auth");
const { ensureTasksForInternship } = require("../database/migrate-task4");
const { normalizeDomainName } = require("../database/domainTasks");
const { parseDurationDays, parseIsoDate } = require("../utils/dateUtils");
const {
    validateInternshipId,
    validatePagination,
    validateInternshipBody
} = require("../middleware/validateInternship");

const router = express.Router();

const INTERNSHIP_COLUMNS = `
    id, company, title, domain, duration, duration_days, stipend, location,
    description, internship_type, is_available, start_date, end_date,
    office_address, visiting_instructions, created_at, updated_at
`;

/**
 * GET /api/internships
 * Retrieve paginated, searchable, and filterable internship records from PostgreSQL.
 */
router.get("/", validatePagination, async (req, res, next) => {
    try {
        const { page, limit } = req.pagination;
        const offset = (page - 1) * limit;

        const conditions = [];
        const params = [];

        if (typeof req.query.search === "string" && req.query.search.trim().length > 0) {
            params.push(`%${req.query.search.trim()}%`);
            const idx = params.length;
            conditions.push(
                `(title ILIKE $${idx} OR company ILIKE $${idx} OR domain ILIKE $${idx} OR COALESCE(location, '') ILIKE $${idx} OR COALESCE(description, '') ILIKE $${idx})`
            );
        }

        if (typeof req.query.domain === "string" && req.query.domain.trim() && req.query.domain !== "all") {
            const rawDom = req.query.domain.trim();
            const normalizedDom = normalizeDomainName(rawDom);
            params.push(rawDom, normalizedDom);
            const i1 = params.length - 1;
            const i2 = params.length;
            conditions.push(`(LOWER(domain) = LOWER($${i1}) OR LOWER(domain) = LOWER($${i2}))`);
        }

        if (typeof req.query.duration === "string" && req.query.duration.trim() && req.query.duration !== "all") {
            params.push(req.query.duration.trim());
            conditions.push(`LOWER(duration) = LOWER($${params.length})`);
        }

        if (typeof req.query.type === "string" && (req.query.type === "Remote" || req.query.type === "Offline")) {
            params.push(req.query.type);
            conditions.push(`internship_type = $${params.length}`);
        }

        if (req.query.available === "true" || req.query.available === "false") {
            params.push(req.query.available === "true");
            conditions.push(`is_available = $${params.length}`);
        }

        if (req.query.minStipend !== undefined && req.query.minStipend !== "") {
            const minS = Number(req.query.minStipend);
            if (Number.isFinite(minS) && minS >= 0) {
                params.push(minS);
                conditions.push(`stipend >= $${params.length}`);
            }
        }

        if (req.query.maxStipend !== undefined && req.query.maxStipend !== "") {
            const maxS = Number(req.query.maxStipend);
            if (Number.isFinite(maxS) && maxS >= 0) {
                params.push(maxS);
                conditions.push(`stipend <= $${params.length}`);
            }
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

        const sortMap = {
            newest: "id DESC",
            stipend_desc: "stipend DESC, id DESC",
            stipend_asc: "stipend ASC, id DESC",
            duration_asc: "duration_days ASC, id DESC",
            duration_desc: "duration_days DESC, id DESC"
        };
        const orderBy = sortMap[req.query.sort] || "id DESC";

        const countQuery = `SELECT COUNT(*)::int AS total FROM internships ${whereClause}`;
        const rowsQuery = `
            SELECT ${INTERNSHIP_COLUMNS}
            FROM internships
            ${whereClause}
            ORDER BY ${orderBy}
            LIMIT $${params.length + 1} OFFSET $${params.length + 2}
        `;

        const [countResult, rowsResult] = await Promise.all([
            db.query(countQuery, params),
            db.query(rowsQuery, [...params, limit, offset])
        ]);

        const total = countResult.rows[0].total;
        const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

        res.status(200).json({
            success: true,
            message: "Internships retrieved successfully",
            data: {
                internships: rowsResult.rows,
                totalRecords: total,
                currentPage: page,
                limit,
                totalPages
            }
        });
    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/internships/:id
 * Retrieve a single internship record by ID along with its 5 domain tasks.
 */
router.get("/:id", validateInternshipId, async (req, res, next) => {
    try {
        const [internshipRes, tasksRes] = await Promise.all([
            db.query(`SELECT ${INTERNSHIP_COLUMNS} FROM internships WHERE id = $1`, [req.internshipId]),
            db.query(
                `SELECT id, internship_id, task_number, domain, title, description,
                        expected_outcome, submission_instructions, deadline
                 FROM internship_tasks
                 WHERE internship_id = $1
                 ORDER BY task_number ASC`,
                [req.internshipId]
            )
        ]);

        if (internshipRes.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Internship not found"
            });
        }

        const item = internshipRes.rows[0];
        item.tasks = tasksRes.rows;

        res.status(200).json({
            success: true,
            message: "Internship retrieved successfully",
            data: item
        });
    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/internships/:id/tasks
 * Retrieve the 5 domain-based tasks for an internship.
 */
router.get("/:id/tasks", validateInternshipId, async (req, res, next) => {
    try {
        const exists = await db.query("SELECT id FROM internships WHERE id = $1", [req.internshipId]);
        if (exists.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Internship not found"
            });
        }

        const tasksRes = await db.query(
            `SELECT id, internship_id, task_number, domain, title, description,
                    expected_outcome, submission_instructions, deadline
             FROM internship_tasks
             WHERE internship_id = $1
             ORDER BY task_number ASC`,
            [req.internshipId]
        );

        res.status(200).json({
            success: true,
            message: "Internship tasks retrieved successfully",
            data: tasksRes.rows
        });
    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/internships (Admin Only)
 * Create a new internship record and automatically provision its 5 domain tasks.
 */
router.post("/", authenticate, requireAdmin, validateInternshipBody, async (req, res, next) => {
    const client = await db.getPool().connect();
    try {
        const {
            company,
            title,
            domain,
            duration,
            stipend,
            location,
            description
        } = req.validatedInternship;

        const b = req.body || {};
        const internshipType = b.internship_type === "Offline" ? "Offline" : "Remote";
        const durationDays =
            Number.isInteger(Number(b.duration_days)) && Number(b.duration_days) > 0
                ? Number(b.duration_days)
                : parseDurationDays(duration);
        const isAvailable = b.is_available === false ? false : true;
        const startDate = parseIsoDate(b.start_date) ? b.start_date.trim() : null;
        const endDate = parseIsoDate(b.end_date) ? b.end_date.trim() : null;
        const officeAddress = typeof b.office_address === "string" && b.office_address.trim() ? b.office_address.trim() : null;
        const visitingInstructions =
            typeof b.visiting_instructions === "string" && b.visiting_instructions.trim()
                ? b.visiting_instructions.trim()
                : null;

        await client.query("BEGIN");

        const result = await client.query(
            `INSERT INTO internships (
                company, title, domain, duration, duration_days, stipend, location, description,
                internship_type, is_available, start_date, end_date, office_address, visiting_instructions
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
            RETURNING ${INTERNSHIP_COLUMNS}`,
            [
                company,
                title,
                domain,
                duration,
                durationDays,
                stipend !== undefined ? stipend : 0,
                location !== undefined ? location : null,
                description !== undefined ? description : null,
                internshipType,
                isAvailable,
                startDate,
                endDate,
                officeAddress,
                visitingInstructions
            ]
        );

        const created = result.rows[0];
        await ensureTasksForInternship(client, created);

        await client.query(
            `INSERT INTO admin_audit_logs (admin_user_id, action, target_type, target_id, details)
             VALUES ($1, 'CREATE_INTERNSHIP', 'internship', $2, $3)`,
            [req.user.id, created.id, JSON.stringify({ title: created.title, domain: created.domain })]
        );

        await client.query("COMMIT");

        res.status(201).json({
            success: true,
            message: "Internship created successfully",
            data: created
        });
    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        next(error);
    } finally {
        client.release();
    }
});

/**
 * PUT /api/internships/:id (Admin Only)
 * Update an existing internship record.
 */
router.put("/:id", authenticate, requireAdmin, validateInternshipId, validateInternshipBody, async (req, res, next) => {
    try {
        const existingResult = await db.query(
            `SELECT ${INTERNSHIP_COLUMNS} FROM internships WHERE id = $1`,
            [req.internshipId]
        );

        if (existingResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Internship not found"
            });
        }

        const existing = existingResult.rows[0];
        const {
            company,
            title,
            domain,
            duration,
            stipend,
            location,
            description
        } = req.validatedInternship;

        const b = req.body || {};
        const internshipType =
            b.internship_type === "Remote" || b.internship_type === "Offline"
                ? b.internship_type
                : existing.internship_type;
        const durationDays =
            b.duration_days !== undefined && Number.isInteger(Number(b.duration_days)) && Number(b.duration_days) > 0
                ? Number(b.duration_days)
                : parseDurationDays(duration);
        const isAvailable = typeof b.is_available === "boolean" ? b.is_available : existing.is_available;
        const officeAddress =
            b.office_address !== undefined
                ? (typeof b.office_address === "string" && b.office_address.trim() ? b.office_address.trim() : null)
                : existing.office_address;
        const visitingInstructions =
            b.visiting_instructions !== undefined
                ? (typeof b.visiting_instructions === "string" && b.visiting_instructions.trim() ? b.visiting_instructions.trim() : null)
                : existing.visiting_instructions;

        const updateResult = await db.query(
            `UPDATE internships
             SET company = $1,
                 title = $2,
                 domain = $3,
                 duration = $4,
                 duration_days = $5,
                 stipend = $6,
                 location = $7,
                 description = $8,
                 internship_type = $9,
                 is_available = $10,
                 office_address = $11,
                 visiting_instructions = $12,
                 updated_at = NOW()
             WHERE id = $13
             RETURNING ${INTERNSHIP_COLUMNS}`,
            [
                company,
                title,
                domain,
                duration,
                durationDays,
                stipend !== undefined ? stipend : existing.stipend,
                location !== undefined ? location : existing.location,
                description !== undefined ? description : existing.description,
                internshipType,
                isAvailable,
                officeAddress,
                visitingInstructions,
                req.internshipId
            ]
        );

        res.status(200).json({
            success: true,
            message: "Internship updated successfully",
            data: updateResult.rows[0]
        });
    } catch (error) {
        next(error);
    }
});

/**
 * DELETE /api/internships/:id (Admin Only)
 * Delete an internship record if it has no applications.
 */
router.delete("/:id", authenticate, requireAdmin, validateInternshipId, async (req, res, next) => {
    try {
        const refCheck = await db.query(
            "SELECT COUNT(*)::int AS cnt FROM applications WHERE internship_id = $1",
            [req.internshipId]
        );

        if (refCheck.rows[0].cnt > 0) {
            return res.status(409).json({
                success: false,
                message: "Cannot delete this internship because student applications reference it. Mark it as unavailable instead."
            });
        }

        const deleteResult = await db.query(
            `DELETE FROM internships WHERE id = $1 RETURNING ${INTERNSHIP_COLUMNS}`,
            [req.internshipId]
        );

        if (deleteResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Internship not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Internship deleted successfully",
            data: deleteResult.rows[0]
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
