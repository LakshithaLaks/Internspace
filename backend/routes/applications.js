const express = require("express");
const db = require("../database/db");
const { authenticate } = require("../middleware/auth");
const { ensureTasksForInternship } = require("../database/migrate-task4");
const { calculateEndDate, parseDurationDays } = require("../utils/dateUtils");
const {
    validateParamId,
    parsePositiveInt,
    validateApplicationBody,
    validateTaskSubmissionBody
} = require("../middleware/validators");
const { streamOfferLetterPdf, streamCertificatePdf } = require("../services/pdfService");

function createApplicationsRouter(applicationLimiter) {
    const router = express.Router();

    /**
     * POST /api/applications
     * Submit an internship application, automatically generate an Offer Letter,
     * and initialize sequential tasks for Remote internships.
     */
    router.post("/", authenticate, applicationLimiter, validateApplicationBody, async (req, res, next) => {
        const client = await db.getPool().connect();
        try {
            const payload = req.validatedApplication;

            await client.query("BEGIN");

            const internshipRes = await client.query(
                `SELECT id, company, title, domain, duration, duration_days, stipend, location,
                        description, internship_type, is_available, office_address, visiting_instructions
                 FROM internships
                 WHERE id = $1`,
                [payload.internship_id]
            );

            if (internshipRes.rows.length === 0) {
                await client.query("ROLLBACK");
                return res.status(404).json({
                    success: false,
                    message: "Selected internship was not found."
                });
            }

            const internship = internshipRes.rows[0];
            if (!internship.is_available) {
                await client.query("ROLLBACK");
                return res.status(400).json({
                    success: false,
                    message: "This internship is currently unavailable for new applications."
                });
            }

            const dupCheck = await client.query(
                `SELECT id FROM applications
                 WHERE user_id = $1 AND internship_id = $2 AND status <> 'Withdrawn'`,
                [req.user.id, internship.id]
            );

            if (dupCheck.rows.length > 0) {
                await client.query("ROLLBACK");
                return res.status(409).json({
                    success: false,
                    message: "You have already applied for this internship."
                });
            }

            const totalDays = internship.duration_days || parseDurationDays(internship.duration);
            const endDate = calculateEndDate(payload.preferred_start_date, totalDays);

            const appInsert = await client.query(
                `INSERT INTO applications (
                    user_id, internship_id, applicant_name, applicant_email, applicant_phone,
                    college_name, department, study_year, internship_title, internship_domain,
                    internship_type, preferred_start_date, calculated_end_date, total_duration_days,
                    resume_url, motivation, status, office_visit_status
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 'Active', 'Pending Visit')
                RETURNING *`,
                [
                    req.user.id,
                    internship.id,
                    payload.full_name,
                    payload.email,
                    payload.phone,
                    payload.college_name,
                    payload.department,
                    payload.study_year,
                    internship.title,
                    internship.domain,
                    internship.internship_type,
                    payload.preferred_start_date,
                    endDate,
                    totalDays,
                    payload.resume_url,
                    payload.motivation
                ]
            );

            const application = appInsert.rows[0];
            const year = new Date().getUTCFullYear();
            const referenceNumber = `IS-OL-${year}-${String(application.id).padStart(5, "0")}`;

            const offerInsert = await client.query(
                `INSERT INTO offer_letters (
                    application_id, user_id, internship_id, reference_number,
                    start_date, end_date, total_duration_days
                ) VALUES ($1, $2, $3, $4, $5, $6, $7)
                RETURNING *`,
                [
                    application.id,
                    req.user.id,
                    internship.id,
                    referenceNumber,
                    payload.preferred_start_date,
                    endDate,
                    totalDays
                ]
            );

            if (internship.internship_type === "Remote") {
                await ensureTasksForInternship(client, internship);

                const tasksRes = await client.query(
                    `SELECT id, task_number
                     FROM internship_tasks
                     WHERE internship_id = $1
                     ORDER BY task_number ASC`,
                    [internship.id]
                );

                for (const t of tasksRes.rows) {
                    const initialStatus = t.task_number === 1 ? "Pending" : "Not Started";
                    await client.query(
                        `INSERT INTO task_submissions (application_id, user_id, task_id, task_number, status)
                         VALUES ($1, $2, $3, $4, $5)`,
                        [application.id, req.user.id, t.id, t.task_number, initialStatus]
                    );
                }
            }

            await client.query("COMMIT");

            res.status(201).json({
                success: true,
                message: "Application submitted and offer letter generated successfully.",
                data: {
                    application,
                    offer_letter: offerInsert.rows[0]
                }
            });
        } catch (error) {
            await client.query("ROLLBACK").catch(() => {});
            if (error && error.code === "23505") {
                return res.status(409).json({
                    success: false,
                    message: "You have already applied for this internship."
                });
            }
            next(error);
        } finally {
            client.release();
        }
    });

    /**
     * GET /api/applications/my
     * Lists all applications owned by the authenticated user.
     */
    router.get("/my", authenticate, async (req, res, next) => {
        try {
            const appsRes = await db.query(
                `SELECT a.*,
                        i.company, i.stipend, i.location, i.office_address, i.visiting_instructions,
                        ol.reference_number AS offer_reference, ol.issue_date AS offer_issue_date,
                        c.certificate_code, c.issue_date AS certificate_issue_date
                 FROM applications a
                 JOIN internships i ON i.id = a.internship_id
                 LEFT JOIN offer_letters ol ON ol.application_id = a.id
                 LEFT JOIN certificates c ON c.application_id = a.id
                 WHERE a.user_id = $1
                 ORDER BY a.created_at DESC`,
                [req.user.id]
            );

            res.status(200).json({
                success: true,
                message: "Applications retrieved successfully",
                data: appsRes.rows
            });
        } catch (error) {
            next(error);
        }
    });

    /**
     * GET /api/applications/:id
     * Retrieves full details for a single application owned by the user (or admin).
     */
    router.get("/:id", authenticate, validateParamId("id", "application ID"), async (req, res, next) => {
        try {
            const appId = req.parsedParams.id;

            const appRes = await db.query(
                `SELECT a.*,
                        i.company, i.stipend, i.location, i.description AS internship_description,
                        i.office_address, i.visiting_instructions,
                        ol.reference_number AS offer_reference, ol.issue_date AS offer_issue_date,
                        c.certificate_code, c.issue_date AS certificate_issue_date, c.completion_date AS certificate_completion_date
                 FROM applications a
                 JOIN internships i ON i.id = a.internship_id
                 LEFT JOIN offer_letters ol ON ol.application_id = a.id
                 LEFT JOIN certificates c ON c.application_id = a.id
                 WHERE a.id = $1`,
                [appId]
            );

            if (appRes.rows.length === 0) {
                return res.status(404).json({ success: false, message: "Application not found." });
            }

            const application = appRes.rows[0];
            if (application.user_id !== req.user.id && req.user.role !== "admin") {
                return res.status(403).json({ success: false, message: "Forbidden. You do not own this application." });
            }

            const [tasksRes, historyRes, attendanceRes] = await Promise.all([
                db.query(
                    `SELECT ts.id AS submission_id, ts.task_id, ts.task_number, ts.github_url, ts.deployed_url,
                            ts.status, ts.admin_feedback, ts.submitted_at, ts.reviewed_at, ts.attempt_count,
                            it.title, it.description, it.expected_outcome, it.submission_instructions, it.deadline
                     FROM task_submissions ts
                     JOIN internship_tasks it ON it.id = ts.task_id
                     WHERE ts.application_id = $1
                     ORDER BY ts.task_number ASC`,
                    [appId]
                ),
                db.query(
                    `SELECT id, task_number, github_url, deployed_url, status, admin_feedback, submitted_at, reviewed_at
                     FROM task_submission_history
                     WHERE application_id = $1
                     ORDER BY submitted_at DESC, id DESC`,
                    [appId]
                ),
                db.query(
                    `SELECT id, attendance_date, status, remarks, created_at
                     FROM offline_attendance
                     WHERE application_id = $1
                     ORDER BY attendance_date DESC`,
                    [appId]
                )
            ]);

            const tasks = tasksRes.rows.map((t, index, arr) => ({
                ...t,
                is_unlocked: t.task_number === 1 || (index > 0 && arr[index - 1].status === "Approved")
            }));

            res.status(200).json({
                success: true,
                message: "Application details retrieved successfully",
                data: {
                    application,
                    tasks,
                    submission_history: historyRes.rows,
                    attendance: attendanceRes.rows
                }
            });
        } catch (error) {
            next(error);
        }
    });

    /**
     * DELETE /api/applications/:id
     * Soft-withdraws an eligible active application owned by the authenticated user.
     */
    router.delete("/:id", authenticate, validateParamId("id", "application ID"), async (req, res, next) => {
        try {
            const appId = req.parsedParams.id;
            const existing = await db.query("SELECT id, user_id, status FROM applications WHERE id = $1", [appId]);

            if (existing.rows.length === 0) {
                return res.status(404).json({ success: false, message: "Application not found." });
            }

            const app = existing.rows[0];
            if (app.user_id !== req.user.id && req.user.role !== "admin") {
                return res.status(403).json({ success: false, message: "Forbidden. You cannot withdraw this application." });
            }
            if (app.status === "Completed") {
                return res.status(400).json({ success: false, message: "Completed internships cannot be withdrawn." });
            }
            if (app.status === "Withdrawn") {
                return res.status(400).json({ success: false, message: "This application is already withdrawn." });
            }

            const updated = await db.query(
                `UPDATE applications
                 SET status = 'Withdrawn', withdrawn_at = NOW(), updated_at = NOW()
                 WHERE id = $1
                 RETURNING *`,
                [appId]
            );

            res.status(200).json({
                success: true,
                message: "Application withdrawn successfully.",
                data: updated.rows[0]
            });
        } catch (error) {
            next(error);
        }
    });

    /**
     * POST /api/applications/:id/tasks/:taskNumber/submit
     * Submits a GitHub and/or deployed URL for an unlocked Remote internship task.
     */
    router.post(
        "/:id/tasks/:taskNumber/submit",
        authenticate,
        applicationLimiter,
        validateParamId("id", "application ID"),
        validateTaskSubmissionBody,
        async (req, res, next) => {
            const client = await db.getPool().connect();
            try {
                const appId = req.parsedParams.id;
                const taskNumber = parsePositiveInt(req.params.taskNumber);
                if (taskNumber === null || taskNumber > 5) {
                    return res.status(400).json({
                        success: false,
                        message: "Task number must be an integer between 1 and 5."
                    });
                }

                await client.query("BEGIN");

                const appRes = await client.query(
                    "SELECT id, user_id, internship_type, status FROM applications WHERE id = $1",
                    [appId]
                );

                if (appRes.rows.length === 0) {
                    await client.query("ROLLBACK");
                    return res.status(404).json({ success: false, message: "Application not found." });
                }

                const application = appRes.rows[0];
                if (application.user_id !== req.user.id) {
                    await client.query("ROLLBACK");
                    return res.status(403).json({ success: false, message: "Forbidden. You do not own this application." });
                }
                if (application.status !== "Active") {
                    await client.query("ROLLBACK");
                    return res.status(400).json({
                        success: false,
                        message: "Tasks can only be submitted for active internships."
                    });
                }
                if (application.internship_type !== "Remote") {
                    await client.query("ROLLBACK");
                    return res.status(400).json({
                        success: false,
                        message: "Remote project submissions are not required for Offline internships."
                    });
                }

                const allTasksRes = await client.query(
                    `SELECT id, task_number, status
                     FROM task_submissions
                     WHERE application_id = $1
                     ORDER BY task_number ASC`,
                    [appId]
                );

                const targetTask = allTasksRes.rows.find((t) => t.task_number === taskNumber);
                if (!targetTask) {
                    await client.query("ROLLBACK");
                    return res.status(404).json({ success: false, message: "Task record not found." });
                }

                if (taskNumber > 1) {
                    const prevTask = allTasksRes.rows.find((t) => t.task_number === taskNumber - 1);
                    if (!prevTask || prevTask.status !== "Approved") {
                        await client.query("ROLLBACK");
                        return res.status(403).json({
                            success: false,
                            message: `Task ${taskNumber} is locked until Task ${taskNumber - 1} is approved by an administrator.`
                        });
                    }
                }

                if (targetTask.status === "Approved") {
                    await client.query("ROLLBACK");
                    return res.status(400).json({
                        success: false,
                        message: `Task ${taskNumber} is already approved.`
                    });
                }

                if (targetTask.status === "Under Review") {
                    await client.query("ROLLBACK");
                    return res.status(400).json({
                        success: false,
                        message: `Task ${taskNumber} is already under administrator review.`
                    });
                }

                const { github_url, deployed_url } = req.validatedTaskSubmission;

                const updatedSub = await client.query(
                    `UPDATE task_submissions
                     SET github_url = $1,
                         deployed_url = $2,
                         status = 'Under Review',
                         submitted_at = NOW(),
                         attempt_count = attempt_count + 1,
                         updated_at = NOW()
                     WHERE id = $3
                     RETURNING *`,
                    [github_url, deployed_url, targetTask.id]
                );

                await client.query(
                    `INSERT INTO task_submission_history (
                        submission_id, application_id, user_id, task_number,
                        github_url, deployed_url, status, submitted_at
                    ) VALUES ($1, $2, $3, $4, $5, $6, 'Under Review', NOW())`,
                    [targetTask.id, appId, req.user.id, taskNumber, github_url, deployed_url]
                );

                await client.query("COMMIT");

                res.status(200).json({
                    success: true,
                    message: `Task ${taskNumber} submitted for administrator review.`,
                    data: updatedSub.rows[0]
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
     * GET /api/applications/:id/offer-letter/pdf
     * Downloads or previews the generated Offer Letter PDF for the owner or admin.
     */
    router.get("/:id/offer-letter/pdf", authenticate, validateParamId("id", "application ID"), async (req, res, next) => {
        try {
            const appId = req.parsedParams.id;

            const result = await db.query(
                `SELECT ol.reference_number, ol.issue_date, ol.start_date, ol.end_date,
                        ol.total_duration_days, ol.authorized_designation,
                        a.user_id, a.internship_id, a.applicant_name, a.applicant_email,
                        a.applicant_phone, a.college_name, a.department,
                        a.internship_title, a.internship_domain, a.internship_type,
                        i.company, i.description, i.office_address
                 FROM offer_letters ol
                 JOIN applications a ON a.id = ol.application_id
                 JOIN internships i ON i.id = a.internship_id
                 WHERE ol.application_id = $1`,
                [appId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({ success: false, message: "Offer letter not found." });
            }

            const offerData = result.rows[0];
            if (offerData.user_id !== req.user.id && req.user.role !== "admin") {
                return res.status(403).json({ success: false, message: "Forbidden. Access denied." });
            }

            streamOfferLetterPdf(res, offerData, { inline: req.query.view === "1" });
        } catch (error) {
            next(error);
        }
    });

    /**
     * GET /api/applications/:id/certificate/pdf
     * Downloads or previews the Completion Certificate PDF ONLY when earned.
     */
    router.get("/:id/certificate/pdf", authenticate, validateParamId("id", "application ID"), async (req, res, next) => {
        try {
            const appId = req.parsedParams.id;

            const appCheck = await db.query("SELECT id, user_id FROM applications WHERE id = $1", [appId]);
            if (appCheck.rows.length === 0) {
                return res.status(404).json({ success: false, message: "Application not found." });
            }
            if (appCheck.rows[0].user_id !== req.user.id && req.user.role !== "admin") {
                return res.status(403).json({ success: false, message: "Forbidden. Access denied." });
            }

            const certRes = await db.query(
                `SELECT certificate_code, applicant_name, internship_title, internship_domain,
                        start_date, completion_date, total_duration_days, issue_date, authorized_designation
                 FROM certificates
                 WHERE application_id = $1`,
                [appId]
            );

            if (certRes.rows.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: "Completion certificate is not available until internship completion requirements are approved."
                });
            }

            streamCertificatePdf(res, certRes.rows[0], { inline: req.query.view === "1" });
        } catch (error) {
            next(error);
        }
    });

    return router;
}

module.exports = { createApplicationsRouter };
