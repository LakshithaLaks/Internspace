
const path = require("path");

// Load environment variables first
require("dotenv").config({
    path: path.join(__dirname, ".env")
});

// Import other packages and database files
const express = require("express");

const { testConnection, closePool } = require("./database/db");

const internshipsRouter = require("./routes/internships");

const {
    jsonSyntaxErrorHandler,
    notFoundHandler,
    globalErrorHandler
} = require("./middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_DIR = path.join(__dirname, "../frontend");

// CORS configuration
const allowedOrigins = [
    "http://127.0.0.1:3001",
    "http://localhost:3001",
    process.env.CLIENT_URL
].filter(Boolean);

app.use((req, res, next) => {
    const origin = req.headers.origin;

    if (origin && allowedOrigins.includes(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
    }

    res.setHeader(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, PATCH, DELETE, OPTIONS"
    );

    res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization"
    );

    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }

    next();
});

app.use(express.json({ limit: "1mb" }));
app.use(jsonSyntaxErrorHandler);

// Serve static multi-page frontend files without exposing backend/DB files
app.use(express.static(FRONTEND_DIR));

// REST API routes
app.use("/api/internships", internshipsRouter);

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
