const express = require("express");
const db = require("../database/db");
const { validateContactBody } = require("../middleware/validators");

const router = express.Router();

/**
 * POST /api/contact
 * Stores a validated contact inquiry in PostgreSQL.
 */
router.post("/", validateContactBody, async (req, res, next) => {
    try {
        const { name, email, subject, message } = req.validatedContact;

        const result = await db.query(
            `INSERT INTO contact_messages (name, email, subject, message)
             VALUES ($1, $2, $3, $4)
             RETURNING id, name, email, subject, message, created_at`,
            [name, email, subject, message]
        );

        res.status(201).json({
            success: true,
            message: "Your inquiry has been submitted successfully.",
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
