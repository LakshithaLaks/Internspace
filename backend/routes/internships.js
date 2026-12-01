const express = require("express");
const db = require("../database/db");
const {
    validateInternshipId,
    validatePagination,
    validateInternshipBody
} = require("../middleware/validateInternship");

const router = express.Router();

const INTERNSHIP_COLUMNS =
    "id, company, title, domain, duration, stipend, location, description, created_at, updated_at";

/**
 * GET /api/internships
 * Retrieve paginated internship records from PostgreSQL.
 */
router.get("/", validatePagination, async (req, res, next) => {
    try {
        const { page, limit } = req.pagination;
        const offset = (page - 1) * limit;

        const [countResult, rowsResult] = await Promise.all([
            db.query("SELECT COUNT(*)::int AS total FROM internships"),
            db.query(
                `SELECT ${INTERNSHIP_COLUMNS}
                 FROM internships
                 ORDER BY id DESC
                 LIMIT $1 OFFSET $2`,
                [limit, offset]
            )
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
 * Retrieve a single internship record by ID.
 */
router.get("/:id", validateInternshipId, async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT ${INTERNSHIP_COLUMNS}
             FROM internships
             WHERE id = $1`,
            [req.internshipId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Internship not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Internship retrieved successfully",
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/internships
 * Create a new internship record.
 */
router.post("/", validateInternshipBody, async (req, res, next) => {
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

        const result = await db.query(
            `INSERT INTO internships (company, title, domain, duration, stipend, location, description)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING ${INTERNSHIP_COLUMNS}`,
            [
                company,
                title,
                domain,
                duration,
                stipend !== undefined ? stipend : 0,
                location !== undefined ? location : null,
                description !== undefined ? description : null
            ]
        );

        res.status(201).json({
            success: true,
            message: "Internship created successfully",
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
});

/**
 * PUT /api/internships/:id
 * Update an existing internship record.
 */
router.put("/:id", validateInternshipId, validateInternshipBody, async (req, res, next) => {
    try {
        const existingResult = await db.query(
            `SELECT ${INTERNSHIP_COLUMNS}
             FROM internships
             WHERE id = $1`,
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

        const updateResult = await db.query(
            `UPDATE internships
             SET company = $1,
                 title = $2,
                 domain = $3,
                 duration = $4,
                 stipend = $5,
                 location = $6,
                 description = $7,
                 updated_at = NOW()
             WHERE id = $8
             RETURNING ${INTERNSHIP_COLUMNS}`,
            [
                company,
                title,
                domain,
                duration,
                stipend !== undefined ? stipend : existing.stipend,
                location !== undefined ? location : existing.location,
                description !== undefined ? description : existing.description,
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
 * DELETE /api/internships/:id
 * Delete an internship record by ID.
 */
router.delete("/:id", validateInternshipId, async (req, res, next) => {
    try {
        const deleteResult = await db.query(
            `DELETE FROM internships
             WHERE id = $1
             RETURNING ${INTERNSHIP_COLUMNS}`,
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
