const path = require("path");

// Load environment variables first
require("dotenv").config({
    path: path.join(__dirname, ".env"),
    quiet: true
});

const express = require("express");
const helmet = require("helmet");

const { testConnection, closePool } = require("./database/db");
const { createRateLimiters } = require("./middleware/rateLimiters");
const {
    jsonSyntaxErrorHandler,
    notFoundHandler,
    globalErrorHandler
} = require("./middleware/errorHandler");

const internshipsRouter = require("./routes/internships");
const authRouter = require("./routes/auth");
const { createApplicationsRouter } = require("./routes/applications");
const dashboardRouter = require("./routes/dashboard");
const adminRouter = require("./routes/admin");
const contactRouter = require("./routes/contact");

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_DIR = path.join(__dirname, "../frontend");

// Required behind Render / reverse proxies so rate-limit uses real client IP
app.set("trust proxy", 1);

// Secure HTTP headers via Helmet
app.use(
    helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" },
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
                fontSrc: ["'self'", "https://fonts.gstatic.com"],
                imgSrc: ["'self'", "data:", "https:"],
                scriptSrc: ["'self'"],
                connectSrc: [
                    "'self'",
                    "https://internspace-pf2l.onrender.com",
                    "http://localhost:*",
                    "http://127.0.0.1:*"
                ]
            }
        }
    })
);

// Strict CORS configuration for Vercel frontend & local dev origins
const envOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

const allowedOrigins = new Set([
    "http://127.0.0.1:3000",
    "http://localhost:3000",
    "http://127.0.0.1:3001",
    "http://localhost:3001",
    ...envOrigins
]);

app.use((req, res, next) => {
    const origin = req.headers.origin;

    if (origin) {
        const isAllowed =
            allowedOrigins.has(origin) ||
            (process.env.ALLOW_VERCEL_PREVIEWS === "true" && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin));

        if (isAllowed) {
            res.setHeader("Access-Control-Allow-Origin", origin);
            res.setHeader("Vary", "Origin");
            res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
            res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
            res.setHeader("Access-Control-Expose-Headers", "Content-Disposition");
        }
    }

    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }

    next();
});

app.use(express.json({ limit: "1mb" }));
app.use(jsonSyntaxErrorHandler);

// Rate limiting middleware
const { generalApiLimiter, authLimiter, applicationLimiter } = createRateLimiters();
app.use("/api", generalApiLimiter);
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);

// Serve static multi-page frontend files without exposing backend/DB files
app.use(express.static(FRONTEND_DIR));

// Health check endpoint
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "InternSpace API is healthy"
    });
});

// REST API routes
app.use("/api/auth", authRouter);
app.use("/api/internships", internshipsRouter);
app.use("/api/applications", createApplicationsRouter(applicationLimiter));
app.use("/api/dashboard", dashboardRouter);
app.use("/api/admin", adminRouter);
app.use("/api/contact", applicationLimiter, contactRouter);

// Handle unknown API routes and global errors
app.use("/api", notFoundHandler);
app.use(globalErrorHandler);

async function startServer() {
    try {
        await testConnection();
        console.log("Connected to Supabase PostgreSQL successfully.");
    } catch (error) {
        console.error(
            "Failed to connect to Supabase PostgreSQL:",
            error && error.message ? error.message : "Unknown connection error"
        );
        process.exit(1);
    }

    const server = app.listen(PORT, () => {
        console.log(`InternSpace server is running at http://localhost:${PORT}`);
    });

    const shutdown = async () => {
        server.close(async () => {
            await closePool();
            process.exit(0);
        });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
}

if (require.main === module) {
    startServer();
}

module.exports = app;
