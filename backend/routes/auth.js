const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../database/db");
const {
    signAccessToken,
    sanitizeUser,
    authenticate
} = require("../middleware/auth");
const {
    validateRegisterBody,
    validateLoginBody,
    validateProfileBody
} = require("../middleware/validators");

const router = express.Router();

/**
 * POST /api/auth/register
 * Registers a new student account (role is always enforced as 'student').
 */
router.post("/register", validateRegisterBody, async (req, res, next) => {
    try {
        const {
            full_name,
            email,
            phone,
            password,
            college_name,
            department,
            study_year,
            interested_domains,
            preferred_duration_days
        } = req.validatedRegister;

        const existing = await db.query(
            "SELECT id FROM users WHERE LOWER(email) = LOWER($1)",
            [email]
        );

        if (existing.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "An account with this email address already exists."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const result = await db.query(
            `INSERT INTO users (
                full_name, email, phone, password_hash, role,
                college_name, department, study_year, interested_domains, preferred_duration_days
            ) VALUES ($1, $2, $3, $4, 'student', $5, $6, $7, $8, $9)
            RETURNING id, full_name, email, phone, role, college_name, department, study_year,
                      interested_domains, preferred_duration_days, token_version, created_at, updated_at`,
            [
                full_name,
                email,
                phone,
                passwordHash,
                college_name,
                department,
                study_year,
                interested_domains,
                preferred_duration_days
            ]
        );

        const user = result.rows[0];
        const token = signAccessToken(user);

        res.status(201).json({
            success: true,
            message: "Registration successful",
            data: {
                token,
                user: sanitizeUser(user)
            }
        });
    } catch (error) {
        if (error && error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "An account with this email address already exists."
            });
        }
        next(error);
    }
});

/**
 * POST /api/auth/login
 * Authenticates an existing student or administrator using bcrypt and returns a signed JWT.
 */
router.post("/login", validateLoginBody, async (req, res, next) => {
    try {
        const { email, password } = req.validatedLogin;

        const result = await db.query(
            `SELECT id, full_name, email, phone, password_hash, role, college_name, department,
                    study_year, interested_domains, preferred_duration_days, token_version, created_at, updated_at
             FROM users
             WHERE LOWER(email) = LOWER($1)`,
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const user = result.rows[0];
        const matches = await bcrypt.compare(password, user.password_hash);
        if (!matches) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const token = signAccessToken(user);

        res.status(200).json({
            success: true,
            message: "Login successful",
            data: {
                token,
                user: sanitizeUser(user)
            }
        });
    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/auth/logout
 * Invalidates all currently issued JWTs for the authenticated user via token_version increment.
 */
router.post("/logout", authenticate, async (req, res, next) => {
    try {
        await db.query(
            "UPDATE users SET token_version = token_version + 1, updated_at = NOW() WHERE id = $1",
            [req.user.id]
        );

        res.status(200).json({
            success: true,
            message: "Logged out successfully"
        });
    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile.
 */
router.get("/me", authenticate, (req, res) => {
    res.status(200).json({
        success: true,
        message: "Authenticated user retrieved",
        data: sanitizeUser(req.user)
    });
});

/**
 * PUT /api/auth/profile
 * Updates permitted student profile and preference fields without modifying internships.
 */
router.put("/profile", authenticate, validateProfileBody, async (req, res, next) => {
    try {
        const {
            full_name,
            phone,
            college_name,
            department,
            study_year,
            interested_domains,
            preferred_duration_days
        } = req.validatedProfile;

        const result = await db.query(
            `UPDATE users
             SET full_name = $1,
                 phone = $2,
                 college_name = $3,
                 department = $4,
                 study_year = $5,
                 interested_domains = $6,
                 preferred_duration_days = $7,
                 updated_at = NOW()
             WHERE id = $8
             RETURNING id, full_name, email, phone, role, college_name, department, study_year,
                       interested_domains, preferred_duration_days, token_version, created_at, updated_at`,
            [
                full_name,
                phone,
                college_name,
                department,
                study_year,
                interested_domains,
                preferred_duration_days,
                req.user.id
            ]
        );

        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            data: sanitizeUser(result.rows[0])
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
