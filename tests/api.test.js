const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const bcrypt = require("bcryptjs");

// Configure deterministic test JWT secret before loading server
process.env.JWT_SECRET = process.env.JWT_SECRET || "internspace-test-jwt-secret-key-32-chars-min";
process.env.AUTH_RATE_LIMIT_MAX = "100";

const app = require("../backend/server");
const db = require("../backend/database/db");

let server;
let baseUrl;
let dbAvailable = false;
let dbSkipReason = "";

const createdUserIds = [];
const createdInternshipIds = [];
const createdContactIds = [];

function request(method, reqPath, { body = null, rawBody = null, token = null, headers = {} } = {}) {
    return new Promise((resolve, reject) => {
        const url = new URL(reqPath, baseUrl);
        const reqHeaders = Object.assign({}, headers);
        let payload = null;

        if (token) {
            reqHeaders.Authorization = `Bearer ${token}`;
        }

        if (rawBody !== null) {
            payload = rawBody;
            reqHeaders["Content-Type"] = "application/json";
            reqHeaders["Content-Length"] = Buffer.byteLength(payload);
        } else if (body !== null) {
            payload = JSON.stringify(body);
            reqHeaders["Content-Type"] = "application/json";
            reqHeaders["Content-Length"] = Buffer.byteLength(payload);
        }

        const req = http.request(url, { method, headers: reqHeaders }, (res) => {
            const chunks = [];
            res.on("data", (chunk) => chunks.push(chunk));
            res.on("end", () => {
                const buffer = Buffer.concat(chunks);
                const contentType = res.headers["content-type"] || "";
                let parsed = buffer;
                if (contentType.includes("application/json")) {
                    try {
                        parsed = JSON.parse(buffer.toString("utf8"));
                    } catch {
                        parsed = buffer.toString("utf8");
                    }
                } else if (!contentType.includes("application/pdf")) {
                    parsed = buffer.toString("utf8");
                }
                resolve({ status: res.statusCode, headers: res.headers, body: parsed });
            });
        });

        req.on("error", reject);
        if (payload !== null) req.write(payload);
        req.end();
    });
}

test.before(async () => {
    await new Promise((resolve) => {
        server = app.listen(0, () => {
            baseUrl = `http://127.0.0.1:${server.address().port}`;
            resolve();
        });
    });

    if (!db.hasDatabaseConfig()) {
        dbAvailable = false;
        dbSkipReason = "DATABASE_URL is not configured in backend/.env";
        return;
    }

    try {
        await db.testConnection();
        dbAvailable = true;
    } catch (error) {
        dbAvailable = false;
        dbSkipReason = `Supabase PostgreSQL unavailable: ${error.message}`;
    }
});

test.after(async () => {
    if (dbAvailable) {
        try {
            if (createdUserIds.length > 0) {
                await db.query("DELETE FROM users WHERE id = ANY($1::int[])", [createdUserIds]);
            }
            if (createdInternshipIds.length > 0) {
                await db.query("DELETE FROM internships WHERE id = ANY($1::int[])", [createdInternshipIds]);
            }
            if (createdContactIds.length > 0) {
                await db.query("DELETE FROM contact_messages WHERE id = ANY($1::int[])", [createdContactIds]);
            }
        } catch (cleanupErr) {
            console.error("Test cleanup warning:", cleanupErr.message);
        }
    }

    if (server) {
        await new Promise((resolve) => server.close(resolve));
    }
    await db.closePool();
});

test("Multi-page frontend files & security headers are served; backend/DB files are blocked", async () => {
    for (const route of [
        "/",
        "/index.html",
        "/internships.html",
        "/internship-details.html",
        "/apply.html",
        "/signup.html",
        "/signin.html",
        "/dashboard.html",
        "/profile.html",
        "/admin.html",
        "/about.html",
        "/contact.html",
        "/css/style.css",
        "/js/script.js",
        "/js/admin.js"
    ]) {
        const res = await request("GET", route);
        assert.equal(res.status, 200, `Expected 200 for ${route}`);
        assert.equal(res.headers["x-content-type-options"], "nosniff");
    }

    const dbRes = await request("GET", "/backend/database/internspace.db");
    assert.equal(dbRes.status, 404);
    const serverRes = await request("GET", "/backend/server.js");
    assert.equal(serverRes.status, 404);
});

test("Input validation & SQL injection guards work on public endpoints", async () => {
    const badPage = await request("GET", "/api/internships?page=0&limit=10");
    assert.equal(badPage.status, 400);

    const sqliId = await request("GET", "/api/internships/1;DROP%20TABLE%20internships;--");
    assert.equal(sqliId.status, 400);

    const unauthAdmin = await request("GET", "/api/admin/overview");
    assert.equal(unauthAdmin.status, 401);

    const unauthDash = await request("GET", "/api/dashboard/summary");
    assert.equal(unauthDash.status, 401);

    const unauthCreate = await request("POST", "/api/internships", {
        company: "Test",
        title: "Test",
        domain: "Backend",
        duration: "3 Months",
        stipend: 5000
    });
    assert.equal(unauthCreate.status, 401);
});

test("Full Task 4 End-to-End Workflow: Auth, Search, Remote Tasks, Admin Review, Offline Completion & PDFs", async (t) => {
    if (!dbAvailable) {
        return t.skip(dbSkipReason);
    }

    const uniqueTag = Date.now();
    const studentEmail = `student.${uniqueTag}@internspace.test`;
    const otherEmail = `other.${uniqueTag}@internspace.test`;
    const adminEmail = `admin.${uniqueTag}@internspace.test`;
    const password = "TestPassword123";

    // 1. Register student
    const regRes = await request("POST", "/api/auth/register", {
        body: {
            full_name: "Aarav Sharma",
            email: studentEmail,
            phone: "+919876543210",
            password,
            confirm_password: password,
            college_name: "RV College of Engineering",
            department: "Computer Science",
            study_year: "3rd Year",
            interested_domains: ["Backend Development"],
            preferred_duration_days: 30
        }
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.body.success, true);
    assert.equal(regRes.body.data.user.role, "student");
    assert.ok(regRes.body.data.token);
    const studentId = regRes.body.data.user.id;
    createdUserIds.push(studentId);
    let studentToken = regRes.body.data.token;

    // 2. Duplicate registration prevention
    const dupReg = await request("POST", "/api/auth/register", {
        body: {
            full_name: "Duplicate User",
            email: studentEmail,
            phone: "+919876543210",
            password,
            confirm_password: password,
            college_name: "RVCE",
            department: "CSE",
            study_year: "3rd Year"
        }
    });
    assert.equal(dupReg.status, 409);

    // 3. Invalid login & valid login
    const badLogin = await request("POST", "/api/auth/login", {
        body: { email: studentEmail, password: "WrongPassword1" }
    });
    assert.equal(badLogin.status, 401);

    const goodLogin = await request("POST", "/api/auth/login", {
        body: { email: studentEmail, password }
    });
    assert.equal(goodLogin.status, 200);
    studentToken = goodLogin.body.data.token;

    // 4. Empty dashboard for new user
    const emptyDash = await request("GET", "/api/dashboard/summary", { token: studentToken });
    assert.equal(emptyDash.status, 200);
    assert.deepEqual(emptyDash.body.data.stats, {
        totalApplications: 0,
        activeInternships: 0,
        pendingTasks: 0,
        tasksUnderReview: 0,
        approvedTasks: 0,
        remainingInternshipDays: 0,
        completedInternships: 0,
        availableCertificates: 0
    });

    // 5. Register second user for ownership / IDOR protection test
    const otherReg = await request("POST", "/api/auth/register", {
        body: {
            full_name: "Other Student",
            email: otherEmail,
            phone: "+919811112222",
            password,
            confirm_password: password,
            college_name: "PES University",
            department: "ECE",
            study_year: "2nd Year"
        }
    });
    assert.equal(otherReg.status, 201);
    createdUserIds.push(otherReg.body.data.user.id);
    const otherToken = otherReg.body.data.token;

    // 6. Create administrator account directly in DB (never via public register)
    const adminHash = await bcrypt.hash(password, 10);
    const adminInsert = await db.query(
        `INSERT INTO users (full_name, email, phone, password_hash, role, college_name, department, study_year)
         VALUES ($1, $2, $3, $4, 'admin', 'InternSpace Admin', 'Operations', 'Admin')
         RETURNING id`,
        ["Test Admin", adminEmail, "+919900001111", adminHash]
    );
    createdUserIds.push(adminInsert.rows[0].id);

    const adminLogin = await request("POST", "/api/auth/login", {
        body: { email: adminEmail, password }
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.body.data.token;

    // Ordinary student cannot access admin endpoints
    const forbiddenAdmin = await request("GET", "/api/admin/overview", { token: studentToken });
    assert.equal(forbiddenAdmin.status, 403);

    // 7. Admin creates Remote & Offline internships (provisions 5 tasks each)
    const remoteCreate = await request("POST", "/api/internships", {
        token: adminToken,
        body: {
            company: "InternSpace Remote Lab",
            title: "Task4 Backend Intern",
            domain: "Backend Development",
            duration: "1 Month",
            duration_days: 30,
            stipend: 12000,
            location: "Remote",
            internship_type: "Remote",
            description: "Build secure APIs."
        }
    });
    assert.equal(remoteCreate.status, 201);
    const remoteId = remoteCreate.body.data.id;
    createdInternshipIds.push(remoteId);

    const offlineCreate = await request("POST", "/api/internships", {
        token: adminToken,
        body: {
            company: "InternSpace Bengaluru Office",
            title: "Task4 Offline Cloud Intern",
            domain: "Cloud Computing",
            duration: "45 Days",
            duration_days: 45,
            stipend: 15000,
            location: "Bengaluru",
            internship_type: "Offline",
            office_address: "MG Road Tech Hub, Bengaluru",
            visiting_instructions: "Report at 10 AM with printed offer letter.",
            description: "On-site cloud engineering."
        }
    });
    assert.equal(offlineCreate.status, 201);
    const offlineId = offlineCreate.body.data.id;
    createdInternshipIds.push(offlineId);

    // 8. Search & Filter API check (including SQLi string safety)
    const searchRes = await request("GET", "/api/internships?search=Task4%20Backend&type=Remote");
    assert.equal(searchRes.status, 200);
    assert.ok(searchRes.body.data.internships.some((i) => i.id === remoteId));

    const sqliSearch = await request("GET", "/api/internships?search=' OR 1=1 --");
    assert.equal(sqliSearch.status, 200);
    assert.equal(sqliSearch.body.data.internships.length, 0);

    // 9. Empty / invalid application rejection
    const badApp = await request("POST", "/api/applications", {
        token: studentToken,
        body: {
            internship_id: remoteId,
            full_name: "",
            email: "not-an-email",
            phone: "123",
            college_name: "RVCE",
            department: "CSE",
            study_year: "3rd Year",
            preferred_start_date: "2026-12-10",
            resume_url: "ftp://invalid",
            motivation: ""
        }
    });
    assert.equal(badApp.status, 400);

    // 10. Valid Remote application submission + automatic Offer Letter + date math
    const remoteAppRes = await request("POST", "/api/applications", {
        token: studentToken,
        body: {
            internship_id: remoteId,
            full_name: "Aarav Sharma",
            email: studentEmail,
            phone: "+919876543210",
            college_name: "RV College of Engineering",
            department: "Computer Science",
            study_year: "3rd Year",
            preferred_start_date: "2026-12-01",
            resume_url: "https://example.com/resume.pdf",
            motivation: "Excited to build secure backend systems."
        }
    });
    assert.equal(remoteAppRes.status, 201);
    const remoteAppId = remoteAppRes.body.data.application.id;
    assert.equal(remoteAppRes.body.data.application.calculated_end_date.slice(0, 10), "2026-12-31");
    assert.match(remoteAppRes.body.data.offer_letter.reference_number, /^IS-OL-/);

    // 11. Duplicate application prevention
    const dupApp = await request("POST", "/api/applications", {
        token: studentToken,
        body: {
            internship_id: remoteId,
            full_name: "Aarav Sharma",
            email: studentEmail,
            phone: "+919876543210",
            college_name: "RV College of Engineering",
            department: "Computer Science",
            study_year: "3rd Year",
            preferred_start_date: "2026-12-01",
            resume_url: "https://example.com/resume.pdf",
            motivation: "Duplicate test"
        }
    });
    assert.equal(dupApp.status, 409);

    // 12. Offer Letter PDF Download + Unauthorized IDOR check
    const offerPdf = await request("GET", `/api/applications/${remoteAppId}/offer-letter/pdf`, {
        token: studentToken
    });
    assert.equal(offerPdf.status, 200);
    assert.match(offerPdf.headers["content-type"], /application\/pdf/);
    assert.equal(offerPdf.body.slice(0, 5).toString("utf8"), "%PDF-");

    const idorOffer = await request("GET", `/api/applications/${remoteAppId}/offer-letter/pdf`, {
        token: otherToken
    });
    assert.equal(idorOffer.status, 403);

    // Certificate must NOT be available before completion
    const prematureCert = await request("GET", `/api/applications/${remoteAppId}/certificate/pdf`, {
        token: studentToken
    });
    assert.equal(prematureCert.status, 403);

    // 13. Sequential Task Unlocking, Rejection & Resubmission, Approval 1..5 -> Certificate
    const lockedTask2 = await request("POST", `/api/applications/${remoteAppId}/tasks/2/submit`, {
        token: studentToken,
        body: { github_url: "https://github.com/example/task2" }
    });
    assert.equal(lockedTask2.status, 403);

    // Submit Task 1 with GitHub URL
    const sub1 = await request("POST", `/api/applications/${remoteAppId}/tasks/1/submit`, {
        token: studentToken,
        body: { github_url: "https://github.com/example/task1" }
    });
    assert.equal(sub1.status, 200);
    assert.equal(sub1.body.data.status, "Under Review");
    const sub1Id = sub1.body.data.id;

    // Task 2 must STILL be locked while Task 1 is Under Review
    const stillLockedTask2 = await request("POST", `/api/applications/${remoteAppId}/tasks/2/submit`, {
        token: studentToken,
        body: { deployed_url: "https://example.vercel.app" }
    });
    assert.equal(stillLockedTask2.status, 403);

    // Admin rejects Task 1 with feedback
    const reject1 = await request("POST", `/api/admin/submissions/${sub1Id}/review`, {
        token: adminToken,
        body: { decision: "Rejected", feedback: "Please add error handling middleware." }
    });
    assert.equal(reject1.status, 200);
    assert.equal(reject1.body.data.submission.status, "Rejected");

    // Student resubmits Task 1 with Deployed URL
    const resub1 = await request("POST", `/api/applications/${remoteAppId}/tasks/1/submit`, {
        token: studentToken,
        body: { deployed_url: "https://task1-fixed.onrender.com" }
    });
    assert.equal(resub1.status, 200);
    assert.equal(resub1.body.data.attempt_count, 2);

    // Admin approves Task 1 -> unlocks Task 2
    const approve1 = await request("POST", `/api/admin/submissions/${sub1Id}/review`, {
        token: adminToken,
        body: { decision: "Approved", feedback: "Looks good!" }
    });
    assert.equal(approve1.status, 200);
    assert.equal(approve1.body.data.unlockedNextTask, 2);

    // Complete Tasks 2..5 sequentially
    for (let taskNum = 2; taskNum <= 5; taskNum++) {
        const subRes = await request("POST", `/api/applications/${remoteAppId}/tasks/${taskNum}/submit`, {
            token: studentToken,
            body: { github_url: `https://github.com/example/task${taskNum}` }
        });
        assert.equal(subRes.status, 200);

        const revRes = await request("POST", `/api/admin/submissions/${subRes.body.data.id}/review`, {
            token: adminToken,
            body: { decision: "Approved", feedback: `Task ${taskNum} approved` }
        });
        assert.equal(revRes.status, 200);

        if (taskNum === 5) {
            assert.ok(revRes.body.data.certificate, "Certificate should auto-generate after Task 5 approval");
            assert.match(revRes.body.data.certificate.certificate_code, /^IS-CERT-/);
        }
    }

    // Download Remote Certificate PDF
    const remoteCertPdf = await request("GET", `/api/applications/${remoteAppId}/certificate/pdf`, {
        token: studentToken
    });
    assert.equal(remoteCertPdf.status, 200);
    assert.match(remoteCertPdf.headers["content-type"], /application\/pdf/);
    assert.equal(remoteCertPdf.body.slice(0, 5).toString("utf8"), "%PDF-");

    // 14. Offline Internship Workflow (Apply -> Attendance -> Admin Completion -> Certificate PDF)
    const offlineAppRes = await request("POST", "/api/applications", {
        token: studentToken,
        body: {
            internship_id: offlineId,
            full_name: "Aarav Sharma",
            email: studentEmail,
            phone: "+919876543210",
            college_name: "RV College of Engineering",
            department: "Computer Science",
            study_year: "3rd Year",
            preferred_start_date: "2026-12-01",
            resume_url: "https://example.com/resume.pdf",
            motivation: "Want offline cloud training."
        }
    });
    assert.equal(offlineAppRes.status, 201);
    const offlineAppId = offlineAppRes.body.data.application.id;

    const attRes = await request("POST", `/api/admin/applications/${offlineAppId}/attendance`, {
        token: adminToken,
        body: { attendance_date: "2026-12-02", status: "Present", remarks: "Reported with offer letter" }
    });
    assert.equal(attRes.status, 200);

    const completeOfflineRes = await request("POST", `/api/admin/applications/${offlineAppId}/complete-offline`, {
        token: adminToken
    });
    assert.equal(completeOfflineRes.status, 200);
    assert.match(completeOfflineRes.body.data.certificate_code, /^IS-CERT-/);

    const offlineCertPdf = await request("GET", `/api/applications/${offlineAppId}/certificate/pdf`, {
        token: studentToken
    });
    assert.equal(offlineCertPdf.status, 200);
    assert.equal(offlineCertPdf.body.slice(0, 5).toString("utf8"), "%PDF-");

    // 15. Dynamic Dashboard stats reflect actual database records
    const populatedDash = await request("GET", "/api/dashboard/summary", { token: studentToken });
    assert.equal(populatedDash.status, 200);
    assert.equal(populatedDash.body.data.stats.totalApplications, 2);
    assert.equal(populatedDash.body.data.stats.completedInternships, 2);
    assert.equal(populatedDash.body.data.stats.approvedTasks, 5);
    assert.equal(populatedDash.body.data.stats.availableCertificates, 2);

    // 16. Contact form endpoint
    const contactRes = await request("POST", "/api/contact", {
        body: {
            name: "Aarav Sharma",
            email: studentEmail,
            subject: "Certificate Query",
            message: "Testing real contact endpoint."
        }
    });
    assert.equal(contactRes.status, 201);
    createdContactIds.push(contactRes.body.data.id);

    // 17. Logout invalidates token server-side
    const logoutRes = await request("POST", "/api/auth/logout", { token: studentToken });
    assert.equal(logoutRes.status, 200);

    const afterLogout = await request("GET", "/api/auth/me", { token: studentToken });
    assert.equal(afterLogout.status, 401);
});

test("Registration never auto-assigns internships; explicit Apply Now creates only the selected internship", async () => {
    const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const uiuxEmail = `uiux_student_${suffix}@example.com`;
    const backendEmail = `backend_student_${suffix}@example.com`;

    // 1. Register UI/UX Design student (15 Days)
    const uiuxReg = await request("POST", "/api/auth/register", {
        body: {
            full_name: "Anu UIUX",
            email: uiuxEmail,
            phone: "9876543211",
            password: "StudentPass123",
            confirm_password: "StudentPass123",
            college_name: "Test Design Institute",
            department: "Design",
            study_year: "2nd Year",
            interested_domains: ["UI/UX Design"],
            preferred_duration_days: 15
        }
    });
    assert.equal(uiuxReg.status, 201);
    const uiuxUserId = uiuxReg.body.data.user.id;
    createdUserIds.push(uiuxUserId);

    // 2. Verify NO application, offer letter, or task submission was created
    const uiuxAppsBefore = await db.query("SELECT id FROM applications WHERE user_id = $1", [uiuxUserId]);
    assert.equal(uiuxAppsBefore.rows.length, 0);
    const uiuxOffersBefore = await db.query("SELECT id FROM offer_letters WHERE user_id = $1", [uiuxUserId]);
    assert.equal(uiuxOffersBefore.rows.length, 0);

    // 3. Log in as UI/UX student & verify dashboard has 0 applications and 0 stats
    const uiuxLogin = await request("POST", "/api/auth/login", {
        body: { email: uiuxEmail, password: "StudentPass123" }
    });
    assert.equal(uiuxLogin.status, 200);
    const uiuxToken = uiuxLogin.body.data.token;

    const uiuxDash = await request("GET", "/api/dashboard/summary", { token: uiuxToken });
    assert.equal(uiuxDash.status, 200);
    assert.equal(uiuxDash.body.data.stats.totalApplications, 0);
    assert.equal(uiuxDash.body.data.stats.activeInternships, 0);
    assert.equal(uiuxDash.body.data.stats.pendingTasks, 0);
    assert.equal(uiuxDash.body.data.applications.length, 0);

    // 4. Register Backend Development student & verify NO automatic Backend internship assignment
    const backendReg = await request("POST", "/api/auth/register", {
        body: {
            full_name: "Ravi Backend",
            email: backendEmail,
            phone: "9876543212",
            password: "StudentPass123",
            confirm_password: "StudentPass123",
            college_name: "Test Tech College",
            department: "CSE",
            study_year: "3rd Year",
            interested_domains: ["Backend Development"],
            preferred_duration_days: 30
        }
    });
    assert.equal(backendReg.status, 201);
    const backendUserId = backendReg.body.data.user.id;
    createdUserIds.push(backendUserId);

    const backendApps = await db.query("SELECT id FROM applications WHERE user_id = $1", [backendUserId]);
    assert.equal(backendApps.rows.length, 0);

    // 5. Find a UI/UX internship and explicitly apply
    const uiuxList = await request("GET", "/api/internships?domain=UI/UX");
    assert.equal(uiuxList.status, 200);
    assert.ok(uiuxList.body.data.internships.length >= 1);
    const chosenUiUx = uiuxList.body.data.internships[0];

    const applyRes = await request("POST", "/api/applications", {
        token: uiuxToken,
        body: {
            internship_id: chosenUiUx.id,
            full_name: "Anu UIUX",
            email: uiuxEmail,
            phone: "9876543211",
            college_name: "Test Design Institute",
            department: "Design",
            study_year: "2nd Year",
            preferred_start_date: "2026-12-10",
            resume_url: "https://example.com/anu-resume.pdf",
            motivation: "Excited to design user-centered interfaces."
        }
    });
    assert.equal(applyRes.status, 201);
    assert.equal(applyRes.body.data.application.internship_id, chosenUiUx.id);
    assert.equal(applyRes.body.data.offer_letter.internship_id, chosenUiUx.id);

    const uiuxDashAfter = await request("GET", "/api/dashboard/summary", { token: uiuxToken });
    assert.equal(uiuxDashAfter.status, 200);
    assert.equal(uiuxDashAfter.body.data.stats.totalApplications, 1);
    assert.equal(uiuxDashAfter.body.data.applications[0].internship_id, chosenUiUx.id);
    assert.equal(uiuxDashAfter.body.data.applications[0].tasks.length, 5);
});
