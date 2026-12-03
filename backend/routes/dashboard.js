const express = require("express");
const db = require("../database/db");
const { authenticate, sanitizeUser } = require("../middleware/auth");
const { calculateRemainingDays } = require("../utils/dateUtils");

const router = express.Router();

/**
 * GET /api/dashboard/summary
 * Returns dynamic user-specific statistics, applications, offer letters,
 * sequential tasks, submission history, attendance, and certificates.
 */
router.get("/summary", authenticate, async (req, res, next) => {
    try {
        const userId = req.user.id;

        const [appsRes, tasksRes, historyRes, attendanceRes] = await Promise.all([
            db.query(
                `SELECT a.*,
                        i.company, i.stipend, i.location, i.office_address, i.visiting_instructions,
                        ol.reference_number AS offer_reference, ol.issue_date AS offer_issue_date,
                        c.certificate_code, c.issue_date AS certificate_issue_date, c.completion_date AS certificate_completion_date
                 FROM applications a
                 JOIN internships i ON i.id = a.internship_id
                 LEFT JOIN offer_letters ol ON ol.application_id = a.id
                 LEFT JOIN certificates c ON c.application_id = a.id
                 WHERE a.user_id = $1 AND a.status <> 'Withdrawn'
                 ORDER BY a.created_at DESC`,
                [userId]
            ),
            db.query(
                `SELECT ts.id AS submission_id, ts.application_id, ts.task_id, ts.task_number,
                        ts.github_url, ts.deployed_url, ts.status, ts.admin_feedback,
                        ts.submitted_at, ts.reviewed_at, ts.attempt_count,
                        it.title, it.description, it.expected_outcome, it.submission_instructions, it.deadline
                 FROM task_submissions ts
                 JOIN internship_tasks it ON it.id = ts.task_id
                 JOIN applications a ON a.id = ts.application_id
                 WHERE ts.user_id = $1 AND a.status <> 'Withdrawn'
                 ORDER BY ts.application_id DESC, ts.task_number ASC`,
                [userId]
            ),
            db.query(
                `SELECT h.id, h.application_id, h.task_number, h.github_url, h.deployed_url,
                        h.status, h.admin_feedback, h.submitted_at, h.reviewed_at
                 FROM task_submission_history h
                 JOIN applications a ON a.id = h.application_id
                 WHERE h.user_id = $1 AND a.status <> 'Withdrawn'
                 ORDER BY h.submitted_at DESC, h.id DESC`,
                [userId]
            ),
            db.query(
                `SELECT oa.id, oa.application_id, oa.attendance_date, oa.status, oa.remarks
                 FROM offline_attendance oa
                 JOIN applications a ON a.id = oa.application_id
                 WHERE oa.user_id = $1 AND a.status <> 'Withdrawn'
                 ORDER BY oa.attendance_date DESC`,
                [userId]
            )
        ]);

        const tasksByApp = new Map();
        for (const t of tasksRes.rows) {
            if (!tasksByApp.has(t.application_id)) {
                tasksByApp.set(t.application_id, []);
            }
            tasksByApp.get(t.application_id).push(t);
        }

        const historyByApp = new Map();
        for (const h of historyRes.rows) {
            if (!historyByApp.has(h.application_id)) {
                historyByApp.set(h.application_id, []);
            }
            historyByApp.get(h.application_id).push(h);
        }

        const attendanceByApp = new Map();
        for (const att of attendanceRes.rows) {
            if (!attendanceByApp.has(att.application_id)) {
                attendanceByApp.set(att.application_id, []);
            }
            attendanceByApp.get(att.application_id).push(att);
        }

        let activeInternships = 0;
        let completedInternships = 0;
        let pendingTasks = 0;
        let tasksUnderReview = 0;
        let approvedTasks = 0;
        let remainingInternshipDays = 0;
        let availableCertificates = 0;

        const enrichedApplications = appsRes.rows.map((app) => {
            if (app.status === "Active") {
                activeInternships += 1;
                remainingInternshipDays += calculateRemainingDays(app.calculated_end_date, app.status);
            } else if (app.status === "Completed") {
                completedInternships += 1;
            }

            if (app.certificate_code) {
                availableCertificates += 1;
            }

            const rawTasks = tasksByApp.get(app.id) || [];
            const tasks = rawTasks.map((t, index, arr) => {
                if (t.status === "Approved") {
                    approvedTasks += 1;
                } else if (t.status === "Under Review") {
                    if (app.status === "Active") tasksUnderReview += 1;
                } else if (app.status === "Active") {
                    pendingTasks += 1;
                }

                return {
                    ...t,
                    is_unlocked:
                        app.status === "Active" &&
                        (t.task_number === 1 || (index > 0 && arr[index - 1].status === "Approved"))
                };
            });

            return {
                ...app,
                remaining_days: calculateRemainingDays(app.calculated_end_date, app.status),
                tasks,
                submission_history: historyByApp.get(app.id) || [],
                attendance: attendanceByApp.get(app.id) || []
            };
        });

        res.status(200).json({
            success: true,
            message: "Dashboard summary retrieved successfully",
            data: {
                profile: sanitizeUser(req.user),
                stats: {
                    totalApplications: enrichedApplications.length,
                    activeInternships,
                    pendingTasks,
                    tasksUnderReview,
                    approvedTasks,
                    remainingInternshipDays,
                    completedInternships,
                    availableCertificates
                },
                applications: enrichedApplications
            }
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
