(function (global) {
    "use strict";

    var Data = global.InternSpaceData;
    var UI = global.InternSpaceUI;

    function esc(text) {
        return String(text == null ? "" : text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    async function initAdminPanel() {
        var root = document.getElementById("adminPageRoot");
        if (!root) return;

        var accessBanner = document.getElementById("adminAccessBanner");
        var workspace = document.getElementById("adminWorkspace");
        var refreshBtn = document.getElementById("adminRefreshBtn");

        if (!Data.getToken()) {
            UI.showBannerMessage(
                accessBanner,
                "danger",
                "Authentication required. Please sign in with an administrator account to access the Admin Panel."
            );
            return;
        }

        var me;
        try {
            var meRes = await Data.apiRequest("/api/auth/me");
            me = meRes.data;
        } catch (err) {
            UI.showBannerMessage(accessBanner, "danger", err.message || "Session invalid. Please sign in again.");
            return;
        }

        if (!me || me.role !== "admin") {
            UI.showBannerMessage(
                accessBanner,
                "danger",
                "Access Forbidden: Administrator privileges are required to view this panel."
            );
            return;
        }

        workspace.classList.remove("hidden");
        setupTabs();
        setupCreateInternshipForm();

        var subFilter = document.getElementById("adminSubmissionFilter");
        if (subFilter) {
            subFilter.addEventListener("change", loadSubmissions);
        }
        if (refreshBtn) {
            refreshBtn.addEventListener("click", loadAllAdminData);
        }

        await loadAllAdminData();
    }

    function setupTabs() {
        var tabBtns = document.querySelectorAll("[data-admin-tab]");
        var panels = document.querySelectorAll(".admin-tab-panel");

        tabBtns.forEach(function (btn) {
            btn.addEventListener("click", function () {
                var target = btn.getAttribute("data-admin-tab");
                tabBtns.forEach(function (b) {
                    var active = b === btn;
                    b.classList.toggle("btn-primary", active);
                    b.classList.toggle("btn-outline", !active);
                });
                panels.forEach(function (p) {
                    p.classList.toggle("hidden", p.id !== `tab-${target}`);
                });
            });
        });
    }

    async function loadAllAdminData() {
        await Promise.all([
            loadOverview(),
            loadSubmissions(),
            loadApplications(),
            loadInternships(),
            loadUsers(),
            loadDocuments()
        ]);
    }

    async function loadOverview() {
        try {
            var res = await Data.apiRequest("/api/admin/overview");
            var d = res.data;
            document.getElementById("admTotalStudents").textContent = String(d.totalStudents);
            document.getElementById("admTotalInternships").textContent = String(d.totalInternships);
            document.getElementById("admTotalApps").textContent = String(d.totalApplications);
            document.getElementById("admPendingReviews").textContent = String(d.pendingTaskReviews);
        } catch (e) {
            // Ignore transient overview errors
        }
    }

    async function loadSubmissions() {
        var list = document.getElementById("adminSubmissionsList");
        var filter = document.getElementById("adminSubmissionFilter").value;
        UI.renderLoadingSkeletons(list, 2);

        try {
            var res = await Data.apiRequest(`/api/admin/submissions?status=${encodeURIComponent(filter)}`);
            var rows = res.data || [];
            list.replaceChildren();

            if (rows.length === 0) {
                UI.renderStateBox(list, {
                    title: "No task submissions in this view",
                    message: "Submissions awaiting review or matching your selected filter will appear here."
                });
                return;
            }

            rows.forEach(function (sub) {
                var card = document.createElement("div");
                card.className = "card";
                card.style.background = "var(--bg-surface-alt)";

                var statusClass =
                    sub.status === "Approved"
                        ? "status-accepted"
                        : sub.status === "Rejected"
                            ? "status-rejected"
                            : sub.status === "Under Review"
                                ? "status-review"
                                : "status-submitted";

                card.innerHTML = `
                    <div class="internship-card-top" style="margin-bottom: 8px;">
                        <span class="domain-pill">Task ${sub.task_number} • ${esc(sub.task_domain)}</span>
                        <span class="status-badge ${statusClass}">${esc(sub.status)}</span>
                    </div>
                    <h3 style="font-size: 1.05rem; margin-bottom: 4px;">${esc(sub.task_title)}</h3>
                    <p style="font-size: 0.86rem; color: var(--text-muted); margin-bottom: 10px;">
                        Intern: <strong>${esc(sub.applicant_name)}</strong> (${esc(sub.applicant_email)}) • ${esc(sub.internship_title)}
                    </p>
                    <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 12px;">
                        ${sub.github_url ? `<a href="${esc(sub.github_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">GitHub Repo ↗</a>` : ""}
                        ${sub.deployed_url ? `<a href="${esc(sub.deployed_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Deployed URL ↗</a>` : ""}
                    </div>
                `;

                if (sub.status === "Under Review") {
                    var controls = document.createElement("div");
                    controls.className = "form-stack";
                    controls.innerHTML = `
                        <div class="form-field">
                            <label>Administrator Feedback (required if rejecting)</label>
                            <input type="text" class="form-control" data-feedback placeholder="Provide constructive review feedback...">
                        </div>
                        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                            <button type="button" class="btn btn-primary btn-sm" data-approve>Approve &amp; Unlock Next</button>
                            <button type="button" class="btn btn-outline btn-sm" data-reject>Reject Submission</button>
                        </div>
                        <div class="hidden" data-msg></div>
                    `;

                    var fbInput = controls.querySelector("[data-feedback]");
                    var msgBox = controls.querySelector("[data-msg]");

                    controls.querySelector("[data-approve]").addEventListener("click", async function () {
                        try {
                            await Data.apiRequest(`/api/admin/submissions/${sub.id}/review`, {
                                method: "POST",
                                body: { decision: "Approved", feedback: fbInput.value.trim() }
                            });
                            await loadAllAdminData();
                        } catch (err) {
                            UI.showBannerMessage(msgBox, "danger", err.message);
                        }
                    });

                    controls.querySelector("[data-reject]").addEventListener("click", async function () {
                        try {
                            await Data.apiRequest(`/api/admin/submissions/${sub.id}/review`, {
                                method: "POST",
                                body: { decision: "Rejected", feedback: fbInput.value.trim() }
                            });
                            await loadAllAdminData();
                        } catch (err) {
                            UI.showBannerMessage(msgBox, "danger", err.message);
                        }
                    });

                    card.appendChild(controls);
                } else if (sub.admin_feedback) {
                    var fb = document.createElement("p");
                    fb.style.fontSize = "0.85rem";
                    fb.style.color = "var(--text-secondary)";
                    fb.textContent = `Feedback: ${sub.admin_feedback}`;
                    card.appendChild(fb);
                }

                list.appendChild(card);
            });
        } catch (err) {
            UI.renderStateBox(list, { title: "Error loading submissions", message: err.message });
        }
    }

    async function loadApplications() {
        var list = document.getElementById("adminApplicationsList");
        UI.renderLoadingSkeletons(list, 2);

        try {
            var res = await Data.apiRequest("/api/admin/applications");
            var apps = res.data || [];
            list.replaceChildren();

            if (apps.length === 0) {
                UI.renderStateBox(list, {
                    title: "No internship applications yet",
                    message: "Student applications will appear here once submitted."
                });
                return;
            }

            apps.forEach(function (app) {
                var card = document.createElement("div");
                card.className = "card";
                card.style.background = "var(--bg-surface-alt)";

                var isOffline = app.internship_type === "Offline";
                card.innerHTML = `
                    <div class="internship-card-top" style="margin-bottom: 8px;">
                        <span class="domain-pill">${esc(app.internship_type)} • ${esc(app.internship_domain)}</span>
                        <span class="status-badge ${app.status === "Completed" ? "status-completed" : app.status === "Withdrawn" ? "status-rejected" : "status-accepted"}">${esc(app.status)}</span>
                    </div>
                    <h3 style="font-size: 1.05rem;">${esc(app.applicant_name)} — ${esc(app.internship_title)}</h3>
                    <p style="font-size: 0.85rem; color: var(--text-muted); margin: 4px 0 10px;">
                        ${esc(app.applicant_email)} • ${esc(app.college_name)} (${esc(app.department)}) • Start: ${esc(Data.formatDate(app.preferred_start_date))} • ${app.total_duration_days} Days
                    </p>
                    <p style="font-size: 0.85rem; margin-bottom: 12px;">
                        ${isOffline ? `Office Visit: <strong>${esc(app.office_visit_status)}</strong> (${app.present_days || 0} present days)` : `Remote Tasks Approved: <strong>${app.approved_tasks || 0} / 5</strong>`}
                        ${app.offer_reference ? ` • Offer: <strong>${esc(app.offer_reference)}</strong>` : ""}
                        ${app.certificate_code ? ` • Cert: <strong>${esc(app.certificate_code)}</strong>` : ""}
                    </p>
                    <div style="display: flex; flex-wrap: wrap; gap: 8px;" data-doc-actions></div>
                `;

                var docActions = card.querySelector("[data-doc-actions]");
                if (app.offer_reference) {
                    var offerBtn = document.createElement("button");
                    offerBtn.type = "button";
                    offerBtn.className = "btn btn-outline btn-sm";
                    offerBtn.textContent = "Offer Letter PDF";
                    offerBtn.addEventListener("click", function () {
                        Data.downloadProtectedPdf(
                            `/api/applications/${app.id}/offer-letter/pdf`,
                            `Offer-${app.offer_reference}.pdf`
                        );
                    });
                    docActions.appendChild(offerBtn);
                }
                if (app.certificate_code) {
                    var certBtn = document.createElement("button");
                    certBtn.type = "button";
                    certBtn.className = "btn btn-secondary btn-sm";
                    certBtn.textContent = "Certificate PDF";
                    certBtn.addEventListener("click", function () {
                        Data.downloadProtectedPdf(
                            `/api/applications/${app.id}/certificate/pdf`,
                            `Certificate-${app.certificate_code}.pdf`
                        );
                    });
                    docActions.appendChild(certBtn);
                }

                if (isOffline && app.status === "Active") {
                    var offlinePanel = document.createElement("div");
                    offlinePanel.style.marginTop = "14px";
                    offlinePanel.style.paddingTop = "12px";
                    offlinePanel.style.borderTop = "1px solid var(--border-color)";
                    offlinePanel.innerHTML = `
                        <div class="form-grid-2" style="margin-bottom: 10px;">
                            <div class="form-field">
                                <label>Attendance Date</label>
                                <input type="date" class="form-control" data-att-date value="${new Date().toISOString().slice(0, 10)}">
                            </div>
                            <div class="form-field">
                                <label>Attendance Status</label>
                                <select class="form-control" data-att-status>
                                    <option value="Present">Present</option>
                                    <option value="Absent">Absent</option>
                                    <option value="Excused">Excused</option>
                                </select>
                            </div>
                        </div>
                        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                            <button type="button" class="btn btn-outline btn-sm" data-mark-att>Save Attendance</button>
                            <button type="button" class="btn btn-primary btn-sm" data-complete-offline>Confirm Offline Completion &amp; Issue Certificate</button>
                        </div>
                        <div class="hidden" style="margin-top: 8px;" data-att-msg></div>
                    `;

                    var attMsg = offlinePanel.querySelector("[data-att-msg]");
                    offlinePanel.querySelector("[data-mark-att]").addEventListener("click", async function () {
                        try {
                            await Data.apiRequest(`/api/admin/applications/${app.id}/attendance`, {
                                method: "POST",
                                body: {
                                    attendance_date: offlinePanel.querySelector("[data-att-date]").value,
                                    status: offlinePanel.querySelector("[data-att-status]").value
                                }
                            });
                            await loadAllAdminData();
                        } catch (err) {
                            UI.showBannerMessage(attMsg, "danger", err.message);
                        }
                    });

                    offlinePanel.querySelector("[data-complete-offline]").addEventListener("click", async function () {
                        var ok = await UI.confirmDialog(
                            "Confirm Offline Completion",
                            `Mark ${app.applicant_name}'s Offline internship as completed and issue the Completion Certificate?`,
                            "Confirm Completion"
                        );
                        if (!ok) return;
                        try {
                            await Data.apiRequest(`/api/admin/applications/${app.id}/complete-offline`, {
                                method: "POST"
                            });
                            await loadAllAdminData();
                        } catch (err) {
                            UI.showBannerMessage(attMsg, "danger", err.message);
                        }
                    });

                    card.appendChild(offlinePanel);
                }

                list.appendChild(card);
            });
        } catch (err) {
            UI.renderStateBox(list, { title: "Error loading applications", message: err.message });
        }
    }

    function setupCreateInternshipForm() {
        var form = document.getElementById("adminCreateInternshipForm");
        var feedback = document.getElementById("adminCreateFeedback");
        if (!form) return;

        form.addEventListener("submit", async function (e) {
            e.preventDefault();
            try {
                await Data.apiRequest("/api/internships", {
                    method: "POST",
                    body: {
                        company: document.getElementById("admCompany").value.trim(),
                        title: document.getElementById("admTitle").value.trim(),
                        domain: document.getElementById("admDomain").value,
                        internship_type: document.getElementById("admType").value,
                        duration: document.getElementById("admDuration").value.trim(),
                        duration_days: Number(document.getElementById("admDurationDays").value),
                        stipend: Number(document.getElementById("admStipend").value),
                        location: document.getElementById("admLocation").value.trim(),
                        office_address: document.getElementById("admOfficeAddress").value.trim(),
                        visiting_instructions: document.getElementById("admVisitingInstructions").value.trim(),
                        description: document.getElementById("admDescription").value.trim()
                    }
                });
                form.reset();
                UI.showBannerMessage(feedback, "success", "Internship created and 5 domain tasks provisioned.");
                await loadAllAdminData();
            } catch (err) {
                UI.showBannerMessage(feedback, "danger", err.message);
            }
        });
    }

    async function loadInternships() {
        var list = document.getElementById("adminInternshipsList");
        UI.renderLoadingSkeletons(list, 2);

        try {
            var data = await Data.fetchAllInternships(1, 100);
            var items = data.internships || [];
            list.replaceChildren();

            items.forEach(function (item) {
                var card = document.createElement("div");
                card.className = "card";
                card.style.background = "var(--bg-surface-alt)";
                card.innerHTML = `
                    <div class="internship-card-top" style="margin-bottom: 8px;">
                        <span class="domain-pill">${esc(item.domain)} • ${esc(item.internship_type)}</span>
                        <span class="status-badge ${item.is_available ? "status-accepted" : "status-rejected"}">${item.is_available ? "Available" : "Unavailable"}</span>
                    </div>
                    <h3 style="font-size: 1.05rem;">#${item.id} ${esc(item.title)} — ${esc(item.company)}</h3>
                    <div class="form-grid-2" style="margin-top: 12px;">
                        <div class="form-field">
                            <label>Type (Remote / Offline)</label>
                            <select class="form-control" data-type>
                                <option value="Remote" ${item.internship_type === "Remote" ? "selected" : ""}>Remote</option>
                                <option value="Offline" ${item.internship_type === "Offline" ? "selected" : ""}>Offline</option>
                            </select>
                        </div>
                        <div class="form-field">
                            <label>Availability</label>
                            <select class="form-control" data-avail>
                                <option value="true" ${item.is_available ? "selected" : ""}>Available</option>
                                <option value="false" ${!item.is_available ? "selected" : ""}>Unavailable</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-grid-2" style="margin-top: 10px;">
                        <div class="form-field">
                            <label>Duration Days</label>
                            <input type="number" class="form-control" data-days value="${item.duration_days || 30}" min="1">
                        </div>
                        <div class="form-field">
                            <label>Office Address (Offline)</label>
                            <input type="text" class="form-control" data-office value="${esc(item.office_address || "")}" placeholder="Configured office address">
                        </div>
                    </div>
                    <div class="form-field" style="margin-top: 10px;">
                        <label>Visiting Instructions (Offline)</label>
                        <input type="text" class="form-control" data-visit value="${esc(item.visiting_instructions || "")}" placeholder="Reporting instructions for offline interns">
                    </div>
                    <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px;">
                        <button type="button" class="btn btn-primary btn-sm" data-save-cfg>Save Configuration</button>
                        <button type="button" class="btn btn-outline btn-sm" data-del-intern>Remove Listing</button>
                    </div>
                    <div class="hidden" style="margin-top: 8px;" data-cfg-msg></div>
                `;

                var msgBox = card.querySelector("[data-cfg-msg]");
                card.querySelector("[data-save-cfg]").addEventListener("click", async function () {
                    try {
                        await Data.apiRequest(`/api/admin/internships/${item.id}/config`, {
                            method: "PUT",
                            body: {
                                internship_type: card.querySelector("[data-type]").value,
                                is_available: card.querySelector("[data-avail]").value === "true",
                                duration_days: Number(card.querySelector("[data-days]").value),
                                office_address: card.querySelector("[data-office]").value.trim(),
                                visiting_instructions: card.querySelector("[data-visit]").value.trim()
                            }
                        });
                        UI.showBannerMessage(msgBox, "success", "Internship configuration updated.");
                        await loadAllAdminData();
                    } catch (err) {
                        UI.showBannerMessage(msgBox, "danger", err.message);
                    }
                });

                card.querySelector("[data-del-intern]").addEventListener("click", async function () {
                    var ok = await UI.confirmDialog(
                        "Remove Internship Listing",
                        `Delete "${item.title}"? (Internships with existing applications cannot be deleted; mark unavailable instead.)`,
                        "Delete"
                    );
                    if (!ok) return;
                    try {
                        await Data.apiRequest(`/api/internships/${item.id}`, { method: "DELETE" });
                        await loadAllAdminData();
                    } catch (err) {
                        UI.showBannerMessage(msgBox, "danger", err.message);
                    }
                });

                list.appendChild(card);
            });
        } catch (err) {
            UI.renderStateBox(list, { title: "Error loading internships", message: err.message });
        }
    }

    async function loadUsers() {
        var list = document.getElementById("adminUsersList");
        try {
            var res = await Data.apiRequest("/api/admin/users");
            var users = res.data || [];
            list.replaceChildren();
            users.forEach(function (u) {
                var row = document.createElement("div");
                row.className = "card";
                row.style.background = "var(--bg-surface-alt)";
                row.innerHTML = `
                    <div class="internship-card-top">
                        <strong>${esc(u.full_name)} (${esc(u.role)})</strong>
                        <span class="meta-tag">${u.application_count} Applications</span>
                    </div>
                    <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 4px;">
                        ${esc(u.email)} • ${esc(u.phone)} • ${esc(u.college_name)} (${esc(u.department)}, ${esc(u.study_year)})
                    </p>
                `;
                list.appendChild(row);
            });
        } catch (err) {
            UI.renderStateBox(list, { title: "Error loading users", message: err.message });
        }
    }

    async function loadDocuments() {
        var offersList = document.getElementById("adminOffersList");
        var certsList = document.getElementById("adminCertsList");

        try {
            var [offersRes, certsRes] = await Promise.all([
                Data.apiRequest("/api/admin/offer-letters"),
                Data.apiRequest("/api/admin/certificates")
            ]);

            offersList.replaceChildren();
            if ((offersRes.data || []).length === 0) {
                offersList.innerHTML = '<p style="color: var(--text-muted);">No offer letters generated yet.</p>';
            } else {
                offersRes.data.forEach(function (ol) {
                    var el = document.createElement("div");
                    el.className = "card";
                    el.style.background = "var(--bg-surface-alt)";
                    el.innerHTML = `
                        <strong>${esc(ol.reference_number)}</strong>
                        <p style="font-size: 0.84rem; color: var(--text-muted); margin: 4px 0 8px;">${esc(ol.applicant_name)} • ${esc(ol.internship_title)} (${esc(ol.internship_type)})</p>
                        <button type="button" class="btn btn-outline btn-sm">Download PDF</button>
                    `;
                    el.querySelector("button").addEventListener("click", function () {
                        Data.downloadProtectedPdf(`/api/applications/${ol.application_id}/offer-letter/pdf`, `Offer-${ol.reference_number}.pdf`);
                    });
                    offersList.appendChild(el);
                });
            }

            certsList.replaceChildren();
            if ((certsRes.data || []).length === 0) {
                certsList.innerHTML = '<p style="color: var(--text-muted);">No certificates issued yet.</p>';
            } else {
                certsRes.data.forEach(function (cert) {
                    var el = document.createElement("div");
                    el.className = "card";
                    el.style.background = "var(--bg-surface-alt)";
                    el.innerHTML = `
                        <strong>${esc(cert.certificate_code)}</strong>
                        <p style="font-size: 0.84rem; color: var(--text-muted); margin: 4px 0 8px;">${esc(cert.applicant_name)} • ${esc(cert.internship_title)} (${esc(cert.internship_domain)})</p>
                        <button type="button" class="btn btn-secondary btn-sm">Download PDF</button>
                    `;
                    el.querySelector("button").addEventListener("click", function () {
                        Data.downloadProtectedPdf(`/api/applications/${cert.application_id}/certificate/pdf`, `Certificate-${cert.certificate_code}.pdf`);
                    });
                    certsList.appendChild(el);
                });
            }
        } catch (err) {
            offersList.textContent = err.message;
        }
    }

    document.addEventListener("DOMContentLoaded", initAdminPanel);
})(window);
