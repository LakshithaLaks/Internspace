const rateLimit = require("express-rate-limit");

function buildLimitHandler(message) {
    return (req, res) => {
        res.status(429).json({
            success: false,
            message
        });
    };
}

function createRateLimiters() {
    const generalMax = Number(process.env.RATE_LIMIT_MAX || 300);
    const authMax = Number(process.env.AUTH_RATE_LIMIT_MAX || 25);
    const applicationMax = Number(process.env.APP_RATE_LIMIT_MAX || 30);

    const generalApiLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        max: Number.isFinite(generalMax) && generalMax > 0 ? generalMax : 300,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        handler: buildLimitHandler("Too many API requests. Please wait a few minutes and try again.")
    });

    const authLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        max: Number.isFinite(authMax) && authMax > 0 ? authMax : 25,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        handler: buildLimitHandler("Too many authentication attempts. Please wait and try again.")
    });

    const applicationLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        max: Number.isFinite(applicationMax) && applicationMax > 0 ? applicationMax : 30,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        handler: buildLimitHandler("Too many submission requests. Please slow down and try again.")
    });

    return {
        generalApiLimiter,
        authLimiter,
        applicationLimiter
    };
}

module.exports = { createRateLimiters };
