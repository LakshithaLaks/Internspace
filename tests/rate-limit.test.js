const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

// Spawn isolated rate limiter instance with low threshold to verify HTTP 429
const express = require("express");
const { createRateLimiters } = require("../backend/middleware/rateLimiters");

test("Auth rate limiter returns HTTP 429 when threshold is exceeded", async () => {
    const prevMax = process.env.AUTH_RATE_LIMIT_MAX;
    process.env.AUTH_RATE_LIMIT_MAX = "3";
    const { authLimiter } = createRateLimiters();
    process.env.AUTH_RATE_LIMIT_MAX = prevMax || "100";

    const miniApp = express();
    miniApp.set("trust proxy", 1);
    miniApp.post("/api/auth/login", authLimiter, (req, res) => {
        res.status(401).json({ success: false, message: "Invalid email or password." });
    });

    const srv = await new Promise((resolve) => {
        const s = miniApp.listen(0, () => resolve(s));
    });
    const url = `http://127.0.0.1:${srv.address().port}/api/auth/login`;

    function postLogin() {
        return new Promise((resolve, reject) => {
            const req = http.request(url, { method: "POST" }, (res) => {
                let d = "";
                res.on("data", (c) => (d += c));
                res.on("end", () => resolve({ status: res.statusCode, body: JSON.parse(d) }));
            });
            req.on("error", reject);
            req.end();
        });
    }

    try {
        for (let i = 0; i < 3; i++) {
            const r = await postLogin();
            assert.equal(r.status, 401);
        }
        const blocked = await postLogin();
        assert.equal(blocked.status, 429);
        assert.equal(blocked.body.success, false);
        assert.match(blocked.body.message, /Too many authentication attempts/);
    } finally {
        await new Promise((r) => srv.close(r));
    }
});
