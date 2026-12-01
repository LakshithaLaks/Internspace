const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { spawn } = require("node:child_process");
const path = require("node:path");
const app = require("../backend/server");
const {
    hasDatabaseConfig,
    testConnection,
    closePool
} = require("../backend/database/db");

let server;
let baseUrl;
let createdId;
let dbAvailable = false;
let dbSkipReason = "";

function request(method, reqPath, body = null, rawBody = null, customBaseUrl = baseUrl) {
    return new Promise((resolve, reject) => {
        const url = new URL(reqPath, customBaseUrl);
        const headers = {};
        let payload = null;

        if (rawBody !== null) {
            payload = rawBody;
            headers["Content-Type"] = "application/json";
            headers["Content-Length"] = Buffer.byteLength(payload);
        } else if (body !== null) {
            payload = JSON.stringify(body);
            headers["Content-Type"] = "application/json";
            headers["Content-Length"] = Buffer.byteLength(payload);
        }

        const req = http.request(
            url,
            { method, headers },
            (res) => {
                let data = "";
                res.on("data", (chunk) => {
                    data += chunk;
                });
                res.on("end", () => {
                    let parsed = null;
                    try {
                        parsed = JSON.parse(data);
                    } catch {
                        parsed = data;
                    }
                    resolve({ status: res.statusCode, body: parsed });
                });
            }
        );

        req.on("error", reject);
        if (payload !== null) {
            req.write(payload);
        }
        req.end();
    });
}

function startServerProcess(port) {
    return new Promise((resolve, reject) => {
        const serverScript = path.join(__dirname, "../backend/server.js");
        const child = spawn(process.execPath, [serverScript], {
            env: { ...process.env, PORT: String(port) },
            stdio: ["ignore", "pipe", "pipe"]
        });

        let stderr = "";
        child.stdout.on("data", (chunk) => {
            if (chunk.toString().includes("InternSpace server is running")) {
                resolve(child);
            }
        });
        child.stderr.on("data", (chunk) => {
            stderr += chunk.toString();
        });
        child.on("exit", (code) => {
            if (code !== null && code !== 0) {
                reject(new Error(`Server process exited with code ${code}: ${stderr}`));
            }
        });
    });
}

function stopServerProcess(child) {
    return new Promise((resolve) => {
        if (!child || child.killed) {
            return resolve();
        }
        child.once("exit", () => resolve());
        child.kill();
    });
}

test.before(async () => {
    await new Promise((resolve) => {
        server = app.listen(0, () => {
            const { port } = server.address();
            baseUrl = `http://127.0.0.1:${port}`;
            resolve();
        });
    });

    if (!hasDatabaseConfig()) {
        dbAvailable = false;
        dbSkipReason = "DATABASE_URL is not configured in .env";
        return;
    }

    try {
        await testConnection();
        dbAvailable = true;
    } catch (error) {
        dbAvailable = false;
        dbSkipReason = `Supabase PostgreSQL connection unavailable: ${error.message}`;
    }
});

test.after(async () => {
    if (server) {
        await new Promise((resolve) => server.close(resolve));
    }
    await closePool();
});

test("Multi-page frontend files are served and backend/DB files are not exposed", async () => {
    for (const route of [
        "/",
        "/index.html",
        "/internships.html",
        "/about.html",
        "/contact.html",
        "/css/style.css",
        "/js/script.js",
        "/assets/favicon.svg",
        "/assets/internship-placeholder.svg"
    ]) {
        const res = await request("GET", route);
        assert.equal(res.status, 200, `Expected 200 for ${route}`);
    }

    const dbRes = await request("GET", "/backend/database/internspace.db");
    assert.equal(dbRes.status, 404);

    const serverRes = await request("GET", "/backend/server.js");
    assert.equal(serverRes.status, 404);
});

test("PostgreSQL database connection succeeds", async (t) => {
    if (!dbAvailable) {
        return t.skip(dbSkipReason);
    }
    await testConnection();
});

test("GET /api/internships rejects invalid page and limit parameters", async () => {
    const badPageZero = await request("GET", "/api/internships?page=0&limit=10");
    assert.equal(badPageZero.status, 400);
    assert.equal(badPageZero.body.success, false);

    const badPageText = await request("GET", "/api/internships?page=abc&limit=10");
    assert.equal(badPageText.status, 400);
    assert.equal(badPageText.body.success, false);

    const badLimitZero = await request("GET", "/api/internships?page=1&limit=0");
    assert.equal(badLimitZero.status, 400);
    assert.equal(badLimitZero.body.success, false);

    const badLimitOverMax = await request("GET", "/api/internships?page=1&limit=101");
    assert.equal(badLimitOverMax.status, 400);
    assert.equal(badLimitOverMax.body.success, false);
});

test("GET /api/internships/:id rejects invalid IDs", async () => {
    const invalidRes = await request("GET", "/api/internships/abc");
    assert.equal(invalidRes.status, 400);
    assert.equal(invalidRes.body.success, false);

    const zeroRes = await request("GET", "/api/internships/0");
    assert.equal(zeroRes.status, 400);
    assert.equal(zeroRes.body.success, false);

    const overflowRes = await request("GET", "/api/internships/999999999999");
    assert.equal(overflowRes.status, 400);
    assert.equal(overflowRes.body.success, false);
});

test("POST /api/internships rejects missing required fields, invalid input, and malformed JSON", async () => {
    const missingCompany = await request("POST", "/api/internships", {
        company: "   ",
        title: "Dev Intern",
        domain: "Backend",
        duration: "3 Months",
        stipend: 5000
    });
    assert.equal(missingCompany.status, 400);
    assert.equal(missingCompany.body.success, false);

    const missingTitle = await request("POST", "/api/internships", {
        company: "Acme",
        domain: "Backend",
        duration: "3 Months"
    });
    assert.equal(missingTitle.status, 400);
    assert.equal(missingTitle.body.success, false);

    const missingDomain = await request("POST", "/api/internships", {
        company: "Acme",
        title: "Dev Intern",
        domain: "",
        duration: "3 Months"
    });
    assert.equal(missingDomain.status, 400);
    assert.equal(missingDomain.body.success, false);

    const missingDuration = await request("POST", "/api/internships", {
        company: "Acme",
        title: "Dev Intern",
        domain: "Backend",
        duration: ""
    });
    assert.equal(missingDuration.status, 400);
    assert.equal(missingDuration.body.success, false);

    const negativeStipend = await request("POST", "/api/internships", {
        company: "Acme",
        title: "Dev Intern",
        domain: "Backend",
        duration: "3 Months",
        stipend: -100
    });
    assert.equal(negativeStipend.status, 400);
    assert.equal(negativeStipend.body.success, false);

    const stringStipend = await request("POST", "/api/internships", {
        company: "Acme",
        title: "Dev Intern",
        domain: "Backend",
        duration: "3 Months",
        stipend: "5000"
    });
    assert.equal(stringStipend.status, 400);
    assert.equal(stringStipend.body.success, false);

    const malformedJson = await request("POST", "/api/internships", null, "{ invalid json");
    assert.equal(malformedJson.status, 400);
    assert.equal(malformedJson.body.success, false);
});

test("GET /api/internships returns paginated internships from PostgreSQL", async (t) => {
    if (!dbAvailable) {
        return t.skip(dbSkipReason);
    }

    const res = await request("GET", "/api/internships?page=1&limit=10");
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(Array.isArray(res.body.data.internships), true);
    assert.equal(res.body.data.currentPage, 1);
    assert.equal(res.body.data.limit, 10);
    assert.equal(typeof res.body.data.totalRecords, "number");
    assert.equal(typeof res.body.data.totalPages, "number");
});

test("GET /api/internships supports page 2 pagination", async (t) => {
    if (!dbAvailable) {
        return t.skip(dbSkipReason);
    }

    const res = await request("GET", "/api/internships?page=2&limit=5");
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.currentPage, 2);
    assert.equal(res.body.data.limit, 5);
    assert.ok(Array.isArray(res.body.data.internships));
});

test("GET /api/internships/:id returns a single internship and 404 for missing IDs", async (t) => {
    if (!dbAvailable) {
        return t.skip(dbSkipReason);
    }

    const listRes = await request("GET", "/api/internships?page=1&limit=1");
    assert.equal(listRes.status, 200);

    if (listRes.body.data.internships.length > 0) {
        const existingId = listRes.body.data.internships[0].id;
        const res = await request("GET", `/api/internships/${existingId}`);
        assert.equal(res.status, 200);
        assert.equal(res.body.success, true);
        assert.equal(res.body.data.id, existingId);
        assert.ok(res.body.data.company);
        assert.ok(res.body.data.title);
    }

    const missingRes = await request("GET", "/api/internships/99999999");
    assert.equal(missingRes.status, 404);
    assert.equal(missingRes.body.success, false);
    assert.equal(missingRes.body.message, "Internship not found");
});

test("POST /api/internships creates a new internship in PostgreSQL", async (t) => {
    if (!dbAvailable) {
        return t.skip(dbSkipReason);
    }

    const payload = {
        company: "VeriTest Systems",
        title: "API Backend Intern",
        domain: "Backend",
        duration: "3 Months",
        stipend: 15000,
        location: "Remote",
        description: "Automated PostgreSQL API test internship"
    };

    const res = await request("POST", "/api/internships", payload);
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.message, "Internship created successfully");
    assert.equal(res.body.data.company, "VeriTest Systems");
    assert.equal(res.body.data.stipend, 15000);
    assert.equal(typeof res.body.data.id, "number");
    assert.ok(res.body.data.created_at);
    assert.ok(res.body.data.updated_at);

    createdId = res.body.data.id;
});

test("PUT /api/internships/:id updates an existing internship and handles invalid/missing IDs", async (t) => {
    if (!dbAvailable) {
        return t.skip(dbSkipReason);
    }
    assert.ok(createdId, "createdId should exist from POST test");

    const updateRes = await request("PUT", `/api/internships/${createdId}`, {
        company: "VeriTest Systems",
        title: "Senior API Backend Intern",
        domain: "Backend",
        duration: "6 Months",
        stipend: 20000,
        location: "Bengaluru",
        description: "Updated internship description"
    });

    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.success, true);
    assert.equal(updateRes.body.data.title, "Senior API Backend Intern");
    assert.equal(updateRes.body.data.stipend, 20000);

    const invalidIdRes = await request("PUT", "/api/internships/xyz", {
        company: "Acme",
        title: "Intern",
        domain: "Backend",
        duration: "3 Months",
        stipend: 5000
    });
    assert.equal(invalidIdRes.status, 400);
    assert.equal(invalidIdRes.body.success, false);

    const notFoundRes = await request("PUT", "/api/internships/99999999", {
        company: "Acme",
        title: "Intern",
        domain: "Backend",
        duration: "3 Months",
        stipend: 5000
    });
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundRes.body.success, false);
});

test("DELETE /api/internships/:id deletes an internship and handles invalid/missing IDs", async (t) => {
    if (!dbAvailable) {
        return t.skip(dbSkipReason);
    }
    assert.ok(createdId, "createdId should exist from POST test");

    const invalidIdRes = await request("DELETE", "/api/internships/-1");
    assert.equal(invalidIdRes.status, 400);
    assert.equal(invalidIdRes.body.success, false);

    const deleteRes = await request("DELETE", `/api/internships/${createdId}`);
    assert.equal(deleteRes.status, 200);
    assert.equal(deleteRes.body.success, true);
    assert.equal(deleteRes.body.data.id, createdId);

    const verifyDeleted = await request("GET", `/api/internships/${createdId}`);
    assert.equal(verifyDeleted.status, 404);
    assert.equal(verifyDeleted.body.success, false);

    const deleteMissing = await request("DELETE", "/api/internships/99999999");
    assert.equal(deleteMissing.status, 404);
    assert.equal(deleteMissing.body.success, false);
});

test("Data persists in Supabase PostgreSQL across backend server restarts", async (t) => {
    if (!dbAvailable) {
        return t.skip(dbSkipReason);
    }

    const testPort = 3456;
    const restartBaseUrl = `http://127.0.0.1:${testPort}`;

    let proc1 = await startServerProcess(testPort);
    let persistedId;
    try {
        const createRes = await request(
            "POST",
            "/api/internships",
            {
                company: "Persistence Check Co",
                title: "PostgreSQL Persistence Intern",
                domain: "Backend",
                duration: "3 Months",
                stipend: 11000,
                location: "Remote",
                description: "Verifies PostgreSQL persistence across restarts"
            },
            null,
            restartBaseUrl
        );
        assert.equal(createRes.status, 201);
        persistedId = createRes.body.data.id;
    } finally {
        await stopServerProcess(proc1);
    }

    let proc2 = await startServerProcess(testPort);
    try {
        const getRes = await request("GET", `/api/internships/${persistedId}`, null, null, restartBaseUrl);
        assert.equal(getRes.status, 200);
        assert.equal(getRes.body.data.company, "Persistence Check Co");

        const cleanupRes = await request("DELETE", `/api/internships/${persistedId}`, null, null, restartBaseUrl);
        assert.equal(cleanupRes.status, 200);
    } finally {
        await stopServerProcess(proc2);
    }
});
