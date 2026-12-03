const express = require("express");
const db = require("../database/db");
const { authenticate, requireAdmin } = require("../middleware/auth");
const { validateParamId, parsePositiveInt } = require("../middleware/validators");
const { parseIsoDate, parseDurationDays } = require("../utils/dateUtils");

const router = express.Router();

// Every route in /api/admin requires authenticated administrator privileges
router.use(authenticate, requireAdmin);

/**
 * GET /api/admin/overview
 * Returns live platform counts for the administrator overview.
 */
router.get("/overview", async (req, res, next) => {
    try {
        const [usersRes, internshipsRes, appsRes, reviewRes, certsRes] = await Promise.all([
            db.query("SELECT COUNT(*)::int AS total FROM users WHERE role = 'student'"),
            db.query("SELECT COUNT(*)::int AS total FROM internships"),
            db.query("SELECT COUNT(*)::int AS total FROM applications WHERE status <> 'Withdrawn'"),
            db.query("SELECT COUNT(*)::int AS total FROM task_submissions WHERE status = 'Under Review'"),
            db.query("SELECT COUNT(*)::int AS total FROM certificates")
        ]);

        res.status(200).json({
            success: true,
            message: "Administrator overview retrieved",
            data: {
                totalStudents: usersRes.rows[0].total,
                totalInternships: internshipsRes.rows[0].total,
                totalApplications: appsRes.rows[0].total,
                pendingTaskReviews: reviewRes.rows[0].total,
                totalCertificates: certsRes.rows[0].total
            }
        });
    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/admin/users
 * Lists all registered users without exposing password hashes.
 */
router.get("/users", async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.college_name, u.department,
                    u.study_year, u.interested_domains, u.preferred_duration_days, u.created_at,
                    COUNT(a.id) FILTER (WHERE a.status <> 'Withdrawn')::int AS application_count
             FROM users u
             LEFT JOIN applications a ON a.user_id = u.id
             GROUP BY u.id
             ORDER BY u.created_at DESC`
        );

        res.status(200).json({
            success: true,
            message: "Registered users retrieved",
            data: result.rows
        });
    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/admin/users/:id
 * Retrieves details and applications for a specific registered user.
 */
router.get("/users/:id", validateParamId("id", "user ID"), async (req, res, next) => {
    try {
        const userId = req.parsedParams.id;
        const [userRes, appsRes] = await Promise.all([
            db.query(
                `SELECT id, full_name, email, phone, role, college_name, department,
                        study_year, interested_domains, preferred_duration_days, created_at
                 FROM users
                 WHERE id = $1`,
                [userId]
            ),
            db.query(
                `SELECT a.*, ol.reference_number AS offer_reference, c.certificate_code
                 FROM applications a
                 LEFT JOIN offer_letters ol ON ol.application_id = a.id
                 LEFT JOIN certificates c ON c.application_id = a.id
                 WHERE a.user_id = $1
                 ORDER BY a.created_at DESC`,
                [userId]
            )
        ]);

        if (userRes.rows.length === 0) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        res.status(200).json({
            success: true,
            message: "User details retrieved",
            data: {
                user: userRes.rows[0],
                applications: appsRes.rows
            }
        });
    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/admin/applications
 * Lists all internship applications with applicant info, progress, offer letter, and certificate refs.
 */
router.get("/applications", async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT a.*,
                    i.company, i.stipend, i.location, i.office_address, i.visiting_instructions,
                    ol.reference_number AS offer_reference, ol.issue_date AS offer_issue_date,
                    c.certificate_code, c.issue_date AS certificate_issue_date,
                    COUNT(ts.id) FILTER (WHERE ts.status = 'Approved')::int AS approved_tasks,
                    COUNT(ts.id) FILTER (WHERE ts.status = 'Under Review')::int AS under_review_tasks,
                    COUNT(oa.id) FILTER (WHERE oa.status = 'Present')::int AS present_days
             FROM applications a
             JOIN internships i ON i.id = a.internship_id
             LEFT JOIN offer_letters ol ON ol.application_id = a.id
             LEFT JOIN certificates c ON c.application_id = a.id
             LEFT JOIN task_submissions ts ON ts.application_id = a.id
             LEFT JOIN offline_attendance oa ON oa.application_id = a.id
             GROUP BY a.id, i.company, i.stipend, i.location, i.office_address, i.visiting_instructions,
                      ol.reference_number, ol.issue_date, c.certificate_code, c.issue_date
             ORDER BY a.created_at DESC`
        );

        res.status(200).json({
            success: true,
            message: "All applications retrieved",
            data: result.rows
        });
    } catch (error) {
        next(error);
    }
});

/**
 * PUT /api/admin/internships/:id/config
 * Configures internship duration, dates, Remote/Offline type, availability, and office instructions.
 */
router.put("/internships/:id/config", validateParamId("id", "internship ID"), async (req, res, next) => {
    try {
        const internshipId = req.parsedParams.id;
        const existingRes = await db.query("SELECT * FROM internships WHERE id = $1", [internshipId]);
        if (existingRes.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Internship not found." });
        }

        const existing = existingRes.rows[0];
        const b = req.body || {};

        const duration =
            typeof b.duration === "string" && b.duration.trim() ? b.duration.trim() : existing.duration;
        const durationDays =
            b.duration_days !== undefined && Number.isInteger(Number(b.duration_days)) && Number(b.duration_days) > 0
                ? Number(b.duration_days)
                : b.duration !== undefined
                    ? parseDurationDays(duration)
                    : existing.duration_days;

        const internshipType =
            b.internship_type === "Remote" || b.internship_type === "Offline"
                ? b.internship_type
                : existing.internship_type;

        const isAvailable =
            typeof b.is_available === "boolean" ? b.is_available : existing.is_available;

        let startDate = existing.start_date;
        if (b.start_date !== undefined) {
            if (b.start_date === null || b.start_date === "") {
                startDate = null;
            } else if (parseIsoDate(b.start_date)) {
                startDate = b.start_date.trim();
            } else {
                return res.status(400).json({ success: false, message: "Invalid start_date (expected YYYY-MM-DD)." });
            }
        }

        let endDate = existing.end_date;
        if (b.end_date !== undefined) {
            if (b.end_date === null || b.end_date === "") {
                endDate = null;
            } else if (parseIsoDate(b.end_date)) {
                endDate = b.end_date.trim();
            } else {
                return res.status(400).json({ success: false, message: "Invalid end_date (expected YYYY-MM-DD)." });
            }
        }

        const officeAddress =
            b.office_address !== undefined
                ? (typeof b.office_address === "string" && b.office_address.trim() ? b.office_address.trim() : null)
                : existing.office_address;

        const visitingInstructions =
            b.visiting_instructions !== undefined
                ? (typeof b.visiting_instructions === "string" && b.visiting_instructions.trim()
                    ? b.visiting_instructions.trim()
                    : null)
                : existing.visiting_instructions;

        const updated = await db.query(
            `UPDATE internships
             SET duration = $1,
                 duration_days = $2,
                 internship_type = $3,
                 is_available = $4,
                 start_date = $5,
                 end_date = $6,
                 office_address = $7,
                 visiting_instructions = $8,
                 updated_at = NOW()
             WHERE id = $9
             RETURNING *`,
            [
                duration,
                durationDays,
                internshipType,
                isAvailable,
                startDate,
                endDate,
                officeAddress,
                visitingInstructions,
                internshipId
            ]
        );

        await db.query(
            `INSERT INTO admin_audit_logs (admin_user_id, action, target_type, target_id, details)
             VALUES ($1, 'CONFIG_INTERNSHIP', 'internship', $2, $3)`,
            [req.user.id, internshipId, JSON.stringify({ internshipType, durationDays, isAvailable })]
        );

        res.status(200).json({
            success: true,
            message: "Internship configuration updated",
            data: updated.rows[0]
        });
    } catch (error) {
        next(error);
    }
});

/**
 * PUT /api/admin/internships/:id/tasks/:taskNumber
 * Allows an administrator to configure a task deadline or customize task details.
 */
router.put("/internships/:id/tasks/:taskNumber", validateParamId("id", "internship ID"), async (req, res, next) => {
    try {
        const internshipId = req.parsedParams.id;
        const taskNumber = parsePositiveInt(req.params.taskNumber);
        if (taskNumber === null || taskNumber > 5) {
            return res.status(400).json({ success: false, message: "Task number must be between 1 and 5." });
        }

        const b = req.body || {};
        let deadline = null;
        if (b.deadline !== undefined && b.deadline !== null && b.deadline !== "") {
            if (!parseIsoDate(b.deadline)) {
                return res.status(400).json({ success: false, message: "Deadline must be YYYY-MM-DD." });
            }
            deadline = b.deadline.trim();
        }

        const updated = await db.query(
            `UPDATE internship_tasks
             SET deadline = $1,
                 updated_at = NOW()
             WHERE internship_id = $2 AND task_number = $3
             RETURNING *`,
            [deadline, internshipId, taskNumber]
        );

        if (updated.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Internship task not found." });
        }

        res.status(200).json({
            success: true,
            message: "Task deadline updated",
            data: updated.rows[0]
        });
    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/admin/submissions
 * Lists task submissions for administrator review.
 */
router.get("/submissions", async (req, res, next) => {
    try {
        const params = [];
        let whereClause = "";

        if (typeof req.query.status === "string" && req.query.status.trim() && req.query.status !== "all") {
            params.push(req.query.status.trim());
            whereClause = "WHERE ts.status = $1";
        }

        const result = await db.query(
            `SELECT ts.*,
                    it.title AS task_title, it.domain AS task_domain, it.deadline,
                    a.applicant_name, a.applicant_email, a.internship_title, a.status AS application_status
             FROM task_submissions ts
             JOIN internship_tasks it ON it.id = ts.task_id
             JOIN applications a ON a.id = ts.application_id
             ${whereClause}
             ORDER BY
                CASE ts.status WHEN 'Under Review' THEN 0 WHEN 'Rejected' THEN 1 ELSE 2 END,
                ts.submitted_at DESC NULLS LAST,
                ts.id DESC`,
            params
        );

        res.status(200).json({
            success: true,
            message: "Task submissions retrieved",
            data: result.rows
        });
    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/admin/submissions/:submissionId/review
 * Approves or rejects a task submission, unlocks the next sequential task on approval,
 * and generates the Completion Certificate automatically when Task 5 is approved.
 */
router.post(
    "/submissions/:submissionId/review",
    validateParamId("submissionId", "submission ID"),
    async (req, res, next) => {
        const client = await db.getPool().connect();
        try {
            const submissionId = req.parsedParams.submissionId;
            const b = req.body || {};
            const decision = b.decision;
            const feedback = typeof b.feedback === "string" ? b.feedback.trim() : "";

            if (decision !== "Approved" && decision !== "Rejected") {
                return res.status(400).json({
                    success: false,
                    message: "Decision must be 'Approved' or 'Rejected'."
                });
            }

            if (decision === "Rejected" && feedback.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Feedback is required when rejecting a task submission."
                });
            }

            await client.query("BEGIN");

            const subRes = await client.query(
                `SELECT ts.*, a.user_id AS owner_id, a.applicant_name, a.internship_id,
                        a.internship_title, a.internship_domain, a.preferred_start_date,
                        a.total_duration_days, a.status AS application_status
                 FROM task_submissions ts
                 JOIN applications a ON a.id = ts.application_id
                 WHERE ts.id = $1`,
                [submissionId]
            );

            if (subRes.rows.length === 0) {
                await client.query("ROLLBACK");
                return res.status(404).json({ success: false, message: "Task submission not found." });
            }

            const submission = subRes.rows[0];

            // Security check: prevent self-approval
            if (submission.owner_id === req.user.id) {
                await client.query("ROLLBACK");
                return res.status(403).json({
                    success: false,
                    message: "Administrators cannot review or approve their own submissions."
                });
            }

            if (submission.status !== "Under Review") {
                await client.query("ROLLBACK");
                return res.status(400).json({
                    success: false,
                    message: `Only submissions with status 'Under Review' can be reviewed (current: ${submission.status}).`
                });
            }

            const updatedSub = await client.query(
                `UPDATE task_submissions
                 SET status = $1,
                     admin_feedback = $2,
                     reviewed_by = $3,
                     reviewed_at = NOW(),
                     updated_at = NOW()
                 WHERE id = $4
                 RETURNING *`,
                [decision, feedback || null, req.user.id, submissionId]
            );

            await client.query(
                `INSERT INTO task_submission_history (
                    submission_id, application_id, user_id, task_number,
                    github_url, deployed_url, status, admin_feedback,
                    reviewed_by, submitted_at, reviewed_at
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, COALESCE($10, NOW()), NOW())`,
                [
                    submission.id,
                    submission.application_id,
                    submission.owner_id,
                    submission.task_number,
                    submission.github_url,
                    submission.deployed_url,
                    decision,
                    feedback || null,
                    req.user.id,
                    submission.submitted_at
                ]
            );

            let unlockedNextTask = null;
            let generatedCertificate = null;

            if (decision === "Approved") {
                if (submission.task_number < 5) {
                    const nextTaskRes = await client.query(
                        `UPDATE task_submissions
                         SET status = 'Pending', updated_at = NOW()
                         WHERE application_id = $1 AND task_number = $2 AND status = 'Not Started'
                         RETURNING task_number, status`,
                        [submission.application_id, submission.task_number + 1]
                    );
                    if (nextTaskRes.rows.length > 0) {
                        unlockedNextTask = nextTaskRes.rows[0].task_number;
                    }
                } else {
                    const approvedCountRes = await client.query(
                        `SELECT COUNT(*)::int AS cnt
                         FROM task_submissions
                         WHERE application_id = $1 AND status = 'Approved'`,
                        [submission.application_id]
                    );

                    if (approvedCountRes.rows[0].cnt === 5) {
                        await client.query(
                            `UPDATE applications
                             SET status = 'Completed', completed_at = NOW(), updated_at = NOW()
                             WHERE id = $1`,
                            [submission.application_id]
                        );

                        const year = new Date().getUTCFullYear();
                        const certCode = `IS-CERT-${year}-${String(submission.application_id).padStart(5, "0")}`;

                        const certInsert = await client.query(
                            `INSERT INTO certificates (
                                application_id, user_id, internship_id, certificate_code,
                                applicant_name, internship_title, internship_domain,
                                start_date, completion_date, total_duration_days
                            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_DATE, $9)
                            ON CONFLICT (application_id) DO NOTHING
                            RETURNING *`,
                            [
                                submission.application_id,
                                submission.owner_id,
                                submission.internship_id,
                                certCode,
                                submission.applicant_name,
                                submission.internship_title,
                                submission.internship_domain,
                                submission.preferred_start_date,
                                submission.total_duration_days
                            ]
                        );
                        generatedCertificate = certInsert.rows[0] || null;
                    }
                }
            }

            await client.query(
                `INSERT INTO admin_audit_logs (admin_user_id, action, target_type, target_id, details)
                 VALUES ($1, $2, 'task_submission', $3, $4)`,
                [
                    req.user.id,
                    decision === "Approved" ? "APPROVE_TASK" : "REJECT_TASK",
                    submissionId,
                    JSON.stringify({
                        application_id: submission.application_id,
                        task_number: submission.task_number,
                        unlockedNextTask
                    })
                ]
            );

            await client.query("COMMIT");

            res.status(200).json({
                success: true,
                message: `Task ${submission.task_number} ${decision.toLowerCase()} successfully.`,
                data: {
                    submission: updatedSub.rows[0],
                    unlockedNextTask,
                    certificate: generatedCertificate
                }
            });
        } catch (error) {
            await client.query("ROLLBACK").catch(() => {});
            next(error);
        } finally {
            client.release();
        }
    }
);

/**
 * GET /api/admin/applications/:id/attendance
 * Retrieves offline attendance records for an application.
 */
router.get("/applications/:id/attendance", validateParamId("id", "application ID"), async (req, res, next) => {
    try {
        const appId = req.parsedParams.id;
        const rows = await db.query(
            `SELECT * FROM offline_attendance WHERE application_id = $1 ORDER BY attendance_date DESC`,
            [appId]
        );
        res.status(200).json({
            success: true,
            message: "Attendance records retrieved",
            data: rows.rows
        });
    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/admin/applications/:id/attendance
 * Marks or updates offline attendance for an intern.
 */
router.post("/applications/:id/attendance", validateParamId("id", "application ID"), async (req, res, next) => {
    try {
        const appId = req.parsedParams.id;
        const b = req.body || {};

        if (!parseIsoDate(b.attendance_date)) {
            return res.status(400).json({ success: false, message: "Valid attendance_date (YYYY-MM-DD) is required." });
        }
        if (!["Present", "Absent", "Excused"].includes(b.status)) {
            return res.status(400).json({ success: false, message: "Status must be Present, Absent, or Excused." });
        }

        const appRes = await db.query(
            "SELECT id, user_id, internship_type, status FROM applications WHERE id = $1",
            [appId]
        );
        if (appRes.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Application not found." });
        }

        const appRow = appRes.rows[0];
        if (appRow.internship_type !== "Offline") {
            return res.status(400).json({ success: false, message: "Attendance applies only to Offline internships." });
        }

        const remarks = typeof b.remarks === "string" && b.remarks.trim() ? b.remarks.trim() : null;

        const upsertRes = await db.query(
            `INSERT INTO offline_attendance (application_id, user_id, attendance_date, status, remarks, marked_by)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (application_id, attendance_date)
             DO UPDATE SET status = EXCLUDED.status, remarks = EXCLUDED.remarks, marked_by = EXCLUDED.marked_by
             RETURNING *`,
            [appId, appRow.user_id, b.attendance_date.trim(), b.status, remarks, req.user.id]
        );

        if (b.status === "Present") {
            await db.query(
                `UPDATE applications
                 SET office_visit_status = CASE WHEN office_visit_status = 'Pending Visit' THEN 'Attended' ELSE office_visit_status END,
                     updated_at = NOW()
                 WHERE id = $1`,
                [appId]
            );
        }

        res.status(200).json({
            success: true,
            message: "Attendance recorded successfully",
            data: upsertRes.rows[0]
        });
    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/admin/applications/:id/complete-offline
 * Confirms Offline internship completion and automatically generates the Completion Certificate.
 */
router.post("/applications/:id/complete-offline", validateParamId("id", "application ID"), async (req, res, next) => {
    const client = await db.getPool().connect();
    try {
        const appId = req.parsedParams.id;
        await client.query("BEGIN");

        const appRes = await client.query("SELECT * FROM applications WHERE id = $1", [appId]);
        if (appRes.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ success: false, message: "Application not found." });
        }

        const application = appRes.rows[0];
        if (application.internship_type !== "Offline") {
            await client.query("ROLLBACK");
            return res.status(400).json({
                success: false,
                message: "Offline completion endpoint applies only to Offline internships."
            });
        }
        if (application.status === "Withdrawn") {
            await client.query("ROLLBACK");
            return res.status(400).json({ success: false, message: "Withdrawn applications cannot be completed." });
        }

        await client.query(
            `UPDATE applications
             SET status = 'Completed',
                 office_visit_status = 'Completed',
                 completed_at = COALESCE(completed_at, NOW()),
                 updated_at = NOW()
             WHERE id = $1`,
            [appId]
        );

        const year = new Date().getUTCFullYear();
        const certCode = `IS-CERT-${year}-${String(application.id).padStart(5, "0")}`;

        const certRes = await client.query(
            `INSERT INTO certificates (
                application_id, user_id, internship_id, certificate_code,
                applicant_name, internship_title, internship_domain,
                start_date, completion_date, total_duration_days
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_DATE, $9)
            ON CONFLICT (application_id) DO UPDATE SET certificate_code = certificates.certificate_code
            RETURNING *`,
            [
                application.id,
                application.user_id,
                application.internship_id,
                certCode,
                application.applicant_name,
                application.internship_title,
                application.internship_domain,
                application.preferred_start_date,
                application.total_duration_days
            ]
        );

        await client.query(
            `INSERT INTO admin_audit_logs (admin_user_id, action, target_type, target_id, details)
             VALUES ($1, 'COMPLETE_OFFLINE_INTERNSHIP', 'application', $2, $3)`,
            [req.user.id, appId, JSON.stringify({ certificate_code: certRes.rows[0].certificate_code })]
        );

        await client.query("COMMIT");

        res.status(200).json({
            success: true,
            message: "Offline internship marked as completed and certificate generated.",
            data: certRes.rows[0]
        });
    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        next(error);
    } finally {
        client.release();
    }
});

/**
 * GET /api/admin/offer-letters
 */
router.get("/offer-letters", async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT ol.*, a.applicant_name, a.applicant_email, a.internship_title, a.internship_domain, a.internship_type
             FROM offer_letters ol
             JOIN applications a ON a.id = ol.application_id
             ORDER BY ol.created_at DESC`
        );
        res.status(200).json({
            success: true,
            message: "Offer letters retrieved",
            data: result.rows
        });
    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/admin/certificates
 */
router.get("/certificates", async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT c.*, a.applicant_email, a.internship_type
             FROM certificates c
             JOIN applications a ON a.id = c.application_id
             ORDER BY c.created_at DESC`
        );
        res.status(200).json({
            success: true,
            message: "Certificates retrieved",
            data: result.rows
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
