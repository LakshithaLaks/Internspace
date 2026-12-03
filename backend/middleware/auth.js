const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const db = require("../database/db");

let ephemeralSecret = null;

function getJwtSecret() {
    if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16) {
        return process.env.JWT_SECRET.trim();
    }

    if (process.env.NODE_ENV === "production") {
        throw new Error("JWT_SECRET environment variable must be configured with at least 16 characters in production.");
    }

    if (!ephemeralSecret) {
        ephemeralSecret = crypto.randomBytes(32).toString("hex");
        console.warn(
            "Warning: JWT_SECRET is not set in backend/.env. Using an ephemeral runtime secret for development."
        );
    }
    return ephemeralSecret;
}

function signAccessToken(user) {
    return jwt.sign(
        {
            sub: user.id,
            role: user.role,
            tv: user.token_version
        },
        getJwtSecret(),
        {
            expiresIn: "7d",
            issuer: "internspace-api"
        }
    );
}

function sanitizeUser(userRow) {
    if (!userRow) return null;
    return {
        id: userRow.id,
        full_name: userRow.full_name,
        email: userRow.email,
        phone: userRow.phone,
        role: userRow.role,
        college_name: userRow.college_name,
        department: userRow.department,
        study_year: userRow.study_year,
        interested_domains: userRow.interested_domains || [],
        preferred_duration_days: userRow.preferred_duration_days,
        created_at: userRow.created_at,
        updated_at: userRow.updated_at
    };
}

async function resolveAuthenticatedUser(req) {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
        return { error: "Authentication required. Please sign in.", status: 401 };
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        return { error: "Authentication required. Please sign in.", status: 401 };
    }

    let decoded;
    try {
        decoded = jwt.verify(token, getJwtSecret(), { issuer: "internspace-api" });
    } catch {
        return { error: "Invalid or expired session. Please sign in again.", status: 401 };
    }

    const userId = Number(decoded.sub);
    if (!Number.isInteger(userId) || userId < 1) {
        return { error: "Invalid session token.", status: 401 };
    }

    const result = await db.query(
        `SELECT id, full_name, email, phone, role, college_name, department, study_year,
                interested_domains, preferred_duration_days, token_version, created_at, updated_at
         FROM users
         WHERE id = $1`,
        [userId]
    );

    if (result.rows.length === 0) {
        return { error: "User account not found.", status: 401 };
    }

    const user = result.rows[0];
    if (user.token_version !== decoded.tv) {
        return { error: "Session has been logged out. Please sign in again.", status: 401 };
    }

    return { user };
}

async function authenticate(req, res, next) {
    try {
        const resolved = await resolveAuthenticatedUser(req);
        if (resolved.error) {
            return res.status(resolved.status).json({
                success: false,
                message: resolved.error
            });
        }
        req.user = resolved.user;
        next();
    } catch (error) {
        next(error);
    }
}

async function optionalAuth(req, res, next) {
    try {
        const authHeader = req.headers.authorization || "";
        if (!authHeader.startsWith("Bearer ")) {
            req.user = null;
            return next();
        }
        const resolved = await resolveAuthenticatedUser(req);
        req.user = resolved.user || null;
        next();
    } catch {
        req.user = null;
        next();
    }
}

function requireAdmin(req, res, next) {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: "Authentication required."
        });
    }
    if (req.user.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Forbidden. Administrator privileges required."
        });
    }
    next();
}

module.exports = {
    signAccessToken,
    sanitizeUser,
    authenticate,
    optionalAuth,
    requireAdmin
};
