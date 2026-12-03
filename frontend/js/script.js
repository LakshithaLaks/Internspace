(function (global) {
    "use strict";

    var Data = global.InternSpaceData;
    var UI = global.InternSpaceUI;

    function getQueryParam(name) {
        return new URLSearchParams(global.location.search).get(name);
    }

    function appendPreservedInternshipParam(baseHref, internshipId) {
        if (!internshipId) return baseHref;
        return `${baseHref}?internshipId=${encodeURIComponent(internshipId)}`;
    }

    function applyDurationConstraint(selectEl, maxDays, hintEl) {
        if (!selectEl) return;
        var firstAllowed = "";
        Array.from(selectEl.options).forEach(function (opt) {
            if (!opt.value) return;
            var optDays = Number(opt.value);
            var isTooLong = typeof maxDays === "number" && maxDays > 0 && optDays > maxDays;
            opt.disabled = isTooLong;
            if (!isTooLong && !firstAllowed) firstAllowed = opt.value;
        });

        if (selectEl.value && selectEl.options[selectEl.selectedIndex] && selectEl.options[selectEl.selectedIndex].disabled) {
            selectEl.value = firstAllowed || "";
        }

        if (hintEl) {
            if (typeof maxDays === "number" && maxDays > 0) {
                hintEl.textContent = `Maximum allowed for this internship: ${maxDays} Days.`;
            } else {
                hintEl.textContent = "Choose a duration between 15 and 60 days (capped by each internship's duration).";
            }
        }
    }

    function setupPasswordToggles() {
        document.querySelectorAll("[data-toggle-password]").forEach(function (btn) {
            btn.addEventListener("click", function () {
                var targetId = btn.getAttribute("data-toggle-password");
                var input = document.getElementById(targetId);
                if (!input) return;
                var show = input.type === "password";
                input.type = show ? "text" : "password";
                btn.textContent = show ? "Hide" : "Show";
                btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
            });
        });
    }

    function evaluatePasswordStrength(password) {
        var score = 0;
        if (password.length >= 8) score += 1;
        if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
        if (/\d/.test(password)) score += 1;
        if (/[^A-Za-z0-9]/.test(password)) score += 1;

        var levels = [
            { width: "0%", color: "transparent", label: "Enter at least 8 characters (uppercase, lowercase, number)" },
            { width: "25%", color: "#EF4444", label: "Weak password" },
            { width: "50%", color: "#F59E0B", label: "Fair password" },
            { width: "75%", color: "#0EA5E9", label: "Good password" },
            { width: "100%", color: "#10B981", label: "Strong password" }
        ];
        return password.length === 0 ? levels[0] : levels[Math.max(1, score)];
    }

    function escapeHtml(text) {
        return String(text == null ? "" : text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    /* ==================== 1. HOME PAGE ==================== */
    async function initHomePage() {
        var featuredGrid = document.getElementById("featuredInternshipsGrid");
        var domainsGrid = document.getElementById("popularDomainsGrid");
        var totalCounter = document.getElementById("liveInternshipCount");
        var domainCounter = document.getElementById("liveDomainCount");

        if (!featuredGrid && !domainsGrid) return;

        if (domainCounter) UI.animateCounter(domainCounter, Data.ALL_DOMAINS.length);

        if (domainsGrid) {
            domainsGrid.replaceChildren();
            Data.ALL_DOMAINS.forEach(function (domainName) {
                var profile = Data.getDomainProfile(domainName);
                var link = document.createElement("a");
                link.className = "domain-card";
                link.href = `internships.html?domain=${encodeURIComponent(domainName)}`;
                link.innerHTML =
                    `<div class="domain-icon">${UI.getIconSvg(profile.icon)}</div>` +
                    `<h3></h3><p></p><span class="domain-link-hint">Explore domain →</span>`;
                link.querySelector("h3").textContent = domainName;
                link.querySelector("p").textContent = profile.summary;
                domainsGrid.appendChild(link);
            });
        }

        if (featuredGrid) {
            UI.renderLoadingSkeletons(featuredGrid, 3);
            try {
                var data = await Data.fetchAllInternships(1, 6);
                if (totalCounter) UI.animateCounter(totalCounter, Number(data.totalRecords) || 0);
                featuredGrid.replaceChildren();

                var items = (data.internships || []).slice(0, 6);
                if (items.length === 0) {
                    UI.renderStateBox(featuredGrid, {
                        title: "No internships available yet",
                        message: "Check back later or verify the database seed records."
                    });
                    return;
                }

                items.forEach(function (item) {
                    featuredGrid.appendChild(UI.createInternshipCard(item));
                });
            } catch (error) {
                if (totalCounter) totalCounter.textContent = "—";
                UI.renderStateBox(featuredGrid, {
                    title: "Unable to load featured internships",
                    message: error.message || "Could not connect to the internship API.",
                    actionLabel: "Retry",
                    onAction: initHomePage
                });
            }
        }
    }

    /* ==================== 2. EXPLORE INTERNSHIPS PAGE ==================== */
    async function initExplorePage() {
        var grid = document.getElementById("exploreInternshipsGrid");
        if (!grid) return;

        var searchInput = document.getElementById("searchInput");
        var domainFilter = document.getElementById("domainFilter");
        var durationFilter = document.getElementById("durationFilter");
        var stipendFilter = document.getElementById("stipendFilter");
        var modeFilter = document.getElementById("modeFilter");
        var availabilityFilter = document.getElementById("availabilityFilter");
        var sortFilter = document.getElementById("sortFilter");
        var clearBtn = document.getElementById("clearFiltersBtn");
        var resultSummary = document.getElementById("resultsSummary");

        var allInternships = [];

        var urlDomain = getQueryParam("domain");
        var preferredDomainNote = "";
        if (urlDomain && domainFilter) {
            var normalizedUrlDomain = Data.normalizeDomain(urlDomain);
            Array.from(domainFilter.options).forEach(function (opt) {
                if (Data.normalizeDomain(opt.value) === normalizedUrlDomain) {
                    domainFilter.value = opt.value;
                }
            });
        } else if (domainFilter && Data.getToken()) {
            var storedUser = Data.getStoredUser();
            var userDomain =
                storedUser &&
                Array.isArray(storedUser.interested_domains) &&
                storedUser.interested_domains[0];
            if (userDomain) {
                var normalizedUserDomain = Data.normalizeDomain(userDomain);
                Array.from(domainFilter.options).forEach(function (opt) {
                    if (opt.value !== "all" && Data.normalizeDomain(opt.value) === normalizedUserDomain) {
                        domainFilter.value = opt.value;
                        preferredDomainNote = ` (filtered by your preferred domain: ${opt.value})`;
                    }
                });
            }
        }

        function applyFilters() {
            var keyword = (searchInput.value || "").trim().toLowerCase();
            var selectedDomain = domainFilter.value;
            var selectedDuration = durationFilter.value;
            var selectedStipend = stipendFilter.value;
            var selectedType = modeFilter.value;
            var selectedAvailability = availabilityFilter ? availabilityFilter.value : "all";
            var sortBy = sortFilter.value;

            var filtered = allInternships.filter(function (item) {
                var haystack = [
                    item.title,
                    item.company,
                    item.domain,
                    item.location,
                    item.description
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();

                if (keyword && !haystack.includes(keyword)) return false;

                if (selectedDomain !== "all") {
                    if (Data.normalizeDomain(item.domain) !== Data.normalizeDomain(selectedDomain)) return false;
                }

                if (selectedDuration !== "all") {
                    if ((item.duration || "").toLowerCase() !== selectedDuration.toLowerCase()) return false;
                }

                if (selectedStipend !== "all") {
                    var stipend = Number(item.stipend) || 0;
                    if (selectedStipend === "0-8000" && stipend > 8000) return false;
                    if (selectedStipend === "8001-12000" && (stipend < 8001 || stipend > 12000)) return false;
                    if (selectedStipend === "12001+" && stipend <= 12000) return false;
                }

                if (selectedType !== "all") {
                    var iType = item.internship_type || "Remote";
                    if (iType !== selectedType) return false;
                }

                if (selectedAvailability !== "all") {
                    var wantAvail = selectedAvailability === "true";
                    if (Boolean(item.is_available) !== wantAvail) return false;
                }

                return true;
            });

            filtered.sort(function (a, b) {
                if (sortBy === "stipend-desc") return (Number(b.stipend) || 0) - (Number(a.stipend) || 0);
                if (sortBy === "stipend-asc") return (Number(a.stipend) || 0) - (Number(b.stipend) || 0);
                if (sortBy === "duration-asc") {
                    return (Data.parseDurationDays(a.duration) || 999) - (Data.parseDurationDays(b.duration) || 999);
                }
                if (sortBy === "duration-desc") {
                    return (Data.parseDurationDays(b.duration) || 0) - (Data.parseDurationDays(a.duration) || 0);
                }
                return (Number(b.id) || 0) - (Number(a.id) || 0);
            });

            var activePrefNote =
                preferredDomainNote &&
                domainFilter &&
                Data.normalizeDomain(domainFilter.value) === Data.normalizeDomain(preferredDomainNote.replace(/^.*:\s*|\)$/g, ""))
                    ? preferredDomainNote
                    : "";
            resultSummary.textContent = `Showing ${filtered.length} of ${allInternships.length} internships${activePrefNote}`;
            grid.replaceChildren();

            if (filtered.length === 0) {
                UI.renderStateBox(grid, {
                    title: "No internships match your filters",
                    message: "Try adjusting your search keywords, domain, duration, stipend range, or type.",
                    actionLabel: "Reset All Filters",
                    onAction: resetFilters
                });
                return;
            }

            filtered.forEach(function (item) {
                grid.appendChild(UI.createInternshipCard(item));
            });
        }

        function resetFilters() {
            preferredDomainNote = "";
            searchInput.value = "";
            domainFilter.value = "all";
            durationFilter.value = "all";
            stipendFilter.value = "all";
            modeFilter.value = "all";
            if (availabilityFilter) availabilityFilter.value = "all";
            sortFilter.value = "newest";
            applyFilters();
        }

        async function loadInternships() {
            UI.renderLoadingSkeletons(grid, 6);
            resultSummary.textContent = "Loading internships...";
            try {
                var data = await Data.fetchAllInternships(1, 100);
                allInternships = data.internships || [];

                var existingDurations = Array.from(
                    new Set(allInternships.map((i) => i.duration).filter(Boolean))
                );
                durationFilter.innerHTML = '<option value="all">All Durations</option>';
                existingDurations.forEach(function (dur) {
                    var opt = document.createElement("option");
                    opt.value = dur;
                    opt.textContent = dur;
                    durationFilter.appendChild(opt);
                });

                applyFilters();
            } catch (error) {
                resultSummary.textContent = "Failed to load internships";
                UI.renderStateBox(grid, {
                    title: "Could not load internships",
                    message: error.message || "Please ensure the backend server is running.",
                    actionLabel: "Try Again",
                    onAction: loadInternships
                });
            }
        }

        [searchInput, domainFilter, durationFilter, stipendFilter, modeFilter, availabilityFilter, sortFilter]
            .filter(Boolean)
            .forEach(function (el) {
                el.addEventListener("input", applyFilters);
                el.addEventListener("change", applyFilters);
            });
        clearBtn.addEventListener("click", resetFilters);

        loadInternships();
    }

    /* ==================== 3. INTERNSHIP DETAILS PAGE ==================== */
    async function initDetailsPage() {
        var root = document.getElementById("internshipDetailsRoot");
        if (!root) return;

        var id = getQueryParam("id");
        if (!id || !/^[1-9]\d*$/.test(id)) {
            UI.renderStateBox(root, {
                title: "Invalid internship selection",
                message: "No valid internship ID was provided in the URL.",
                actionLabel: "Browse Internships",
                onAction: function () { global.location.href = "internships.html"; }
            });
            return;
        }

        UI.renderLoadingSkeletons(root, 2);

        try {
            var item = await Data.fetchInternshipById(id);

            var domainProfile = Data.getDomainProfile(item.domain);
            document.title = `InternSpace | ${item.title}`;

            var renderChips = (arr) => arr.map((val) => `<span class="tech-chip">${escapeHtml(val)}</span>`).join("");
            var renderList = (arr) => arr.map((val) => `<li>${escapeHtml(val)}</li>`).join("");

            var dbTasks = Array.isArray(item.tasks) ? item.tasks : [];
            var tasksHtml = dbTasks.length
                ? dbTasks
                      .map(
                          (t) =>
                              `<li><strong>Task ${t.task_number}: ${escapeHtml(t.title)}</strong> — ${escapeHtml(t.description)}</li>`
                      )
                      .join("")
                : `<li>No tasks configured yet.</li>`;

            var offlineNoteHtml =
                item.internship_type === "Offline"
                    ? `
                        <div class="card">
                            <h2 style="font-size: 1.05rem; margin-bottom: 8px;">Offline Internship Reporting</h2>
                            <p style="color: var(--text-secondary); font-size: 0.9rem;">
                                ${escapeHtml(item.visiting_instructions || "Offline interns must visit the designated office carrying their generated Offer Letter PDF.")}
                            </p>
                            ${item.office_address ? `<p style="margin-top: 8px; font-size: 0.9rem;"><strong>Office Address:</strong> ${escapeHtml(item.office_address)}</p>` : ""}
                        </div>
                    `
                    : "";

            root.innerHTML = `
                <div class="details-layout">
                    <div class="details-main">
                        <div class="card">
                            <div class="internship-card-top" style="margin-bottom: 12px;">
                                <span class="domain-pill">${escapeHtml(item.domain)}</span>
                                <span class="mode-pill">${escapeHtml(item.internship_type || "Remote")}</span>
                            </div>
                            <h1 style="font-size: clamp(1.6rem, 2.6vw, 2.15rem); margin-bottom: 8px;">${escapeHtml(item.title)}</h1>
                            <p class="company-line" style="font-size: 0.95rem; margin-bottom: 16px;">
                                ${UI.getIconSvg("building")}
                                <span>${escapeHtml(item.company || "Organization not provided")}</span>
                            </p>
                            <h2 style="font-size: 1.1rem; margin-bottom: 8px;">Internship Overview</h2>
                            <p style="color: var(--text-secondary);">
                                ${escapeHtml(item.description || "Detailed listing description has not been provided.")}
                            </p>
                        </div>

                        ${offlineNoteHtml}

                        <div class="card">
                            <h2 style="font-size: 1.1rem; margin-bottom: 12px;">Skills Required</h2>
                            <div class="chip-group">${renderChips(domainProfile.skills)}</div>
                        </div>

                        <div class="grid-2">
                            <div class="card">
                                <h2 style="font-size: 1.05rem; margin-bottom: 12px;">Programming Languages</h2>
                                <div class="chip-group">${renderChips(domainProfile.languages)}</div>
                            </div>
                            <div class="card">
                                <h2 style="font-size: 1.05rem; margin-bottom: 12px;">Tools &amp; Technologies</h2>
                                <div class="chip-group">${renderChips(domainProfile.tools)}</div>
                            </div>
                        </div>

                        <div class="card">
                            <h2 style="font-size: 1.1rem; margin-bottom: 12px;">Five Domain-Based Internship Tasks</h2>
                            <ul class="detail-list">${tasksHtml}</ul>
                        </div>

                        <div class="grid-2">
                            <div class="card">
                                <h2 style="font-size: 1.05rem; margin-bottom: 12px;">Learning Outcomes</h2>
                                <ul class="detail-list">${renderList(domainProfile.learningOutcomes)}</ul>
                            </div>
                            <div class="card">
                                <h2 style="font-size: 1.05rem; margin-bottom: 12px;">Eligibility &amp; Expected Outcomes</h2>
                                <ul class="detail-list">${renderList([...domainProfile.eligibility, ...domainProfile.expectedOutcomes])}</ul>
                            </div>
                        </div>
                    </div>

                    <aside class="details-sidebar">
                        <div class="card">
                            <h2 style="font-size: 1.1rem; margin-bottom: 12px;">Internship Summary</h2>
                            <div class="summary-row"><span>Monthly Stipend</span><strong>${escapeHtml(Data.formatStipend(item.stipend))} / month</strong></div>
                            <div class="summary-row"><span>Duration</span><strong>${escapeHtml(item.duration)} (${item.duration_days || 30} Days)</strong></div>
                            <div class="summary-row"><span>Internship Type</span><strong>${escapeHtml(item.internship_type || "Remote")}</strong></div>
                            <div class="summary-row"><span>Location</span><strong>${escapeHtml(item.location || "Not specified")}</strong></div>
                            <div class="summary-row"><span>Status</span><strong>${item.is_available ? "Open for Applications" : "Unavailable"}</strong></div>
                            <div class="summary-row"><span>Posted On</span><strong>${escapeHtml(Data.formatDate(item.created_at))}</strong></div>

                            <div style="display: flex; flex-direction: column; gap: 10px; margin-top: 18px;">
                                <button type="button" id="detailsApplyBtn" class="btn btn-primary" ${item.is_available ? "" : "disabled"}>
                                    ${item.is_available ? "Apply Now →" : "Applications Closed"}
                                </button>
                                <a href="internships.html" class="btn btn-outline">← Back to Internships</a>
                            </div>
                        </div>
                    </aside>
                </div>
            `;

            var applyBtn = document.getElementById("detailsApplyBtn");
            if (applyBtn && item.is_available) {
                applyBtn.addEventListener("click", function () {
                    UI.navigateToApply(item.id);
                });
            }
        } catch (error) {
            UI.renderStateBox(root, {
                title: error.status === 404 ? "Internship not found" : "Unable to load internship",
                message: error.message || "The requested internship could not be retrieved.",
                actionLabel: "Explore Internships",
                onAction: function () { global.location.href = "internships.html"; }
            });
        }
    }

    /* ==================== 4. APPLY FOR INTERNSHIP PAGE ==================== */
    async function initApplyPage() {
        var root = document.getElementById("applyPageRoot");
        if (!root) return;

        var listGrid = document.getElementById("applyCatalogGrid");
        var searchInput = document.getElementById("applySearchInput");
        var selectedCardBox = document.getElementById("selectedInternshipCard");
        var applyForm = document.getElementById("internshipApplicationForm");
        var applyFeedback = document.getElementById("applyFormFeedback");
        var authPromptLinks = document.getElementById("applyAuthLinks");
        var confirmBox = document.getElementById("applyConfirmationBox");
        var confirmText = document.getElementById("applyConfirmationText");
        var downloadOfferBtn = document.getElementById("downloadOfferPdfBtn");
        var reviewSummary = document.getElementById("applyReviewSummary");
        var submitBtn = document.getElementById("applySubmitBtn");

        var startDateInput = document.getElementById("applyStartDate");
        if (startDateInput && !startDateInput.value) {
            startDateInput.value = new Date().toISOString().slice(0, 10);
        }

        var allInternships = [];
        var selectedInternship = null;
        var currentUser = null;
        var latestApplicationId = null;
        var latestOfferRef = null;

        // Check authentication state
        if (Data.getToken()) {
            try {
                var meRes = await Data.apiRequest("/api/auth/me");
                currentUser = meRes.data;
                Data.setSession(Data.getToken(), currentUser);
            } catch {
                currentUser = null;
            }
        }

        if (!currentUser) {
            if (authPromptLinks) authPromptLinks.classList.remove("hidden");
            if (submitBtn) submitBtn.textContent = "Sign In Required to Apply";
        } else {
            // Auto-populate user profile fields
            document.getElementById("applyFullName").value = currentUser.full_name || "";
            document.getElementById("applyEmail").value = currentUser.email || "";
            document.getElementById("applyPhone").value = currentUser.phone || "";
            document.getElementById("applyCollege").value = currentUser.college_name || "";
            document.getElementById("applyDepartment").value = currentUser.department || "";
            document.getElementById("applyYear").value = currentUser.study_year || "";
        }

        function updateReviewSummary() {
            if (!reviewSummary) return;
            if (!selectedInternship) {
                reviewSummary.innerHTML =
                    "<strong>Application Review Summary:</strong><br>Select an internship from the catalog below to review role, mode, and duration.";
                return;
            }
            var name = document.getElementById("applyFullName").value.trim() || "—";
            var startDate = startDateInput.value || "—";
            reviewSummary.innerHTML = `
                <strong>Application Review Summary:</strong><br>
                Applicant: ${escapeHtml(name)} • Role: ${escapeHtml(selectedInternship.title)} (${escapeHtml(selectedInternship.internship_type || "Remote")}) •
                Duration: ${escapeHtml(selectedInternship.duration)} (${selectedInternship.duration_days || 30} Days) • Start Date: ${escapeHtml(startDate)}
            `;
        }

        function renderSelectedInternship(item) {
            selectedInternship = item;
            var signInLink = document.getElementById("applySignInLink");
            var signUpLink = document.getElementById("applySignUpLink");

            if (!item) {
                document.getElementById("applyInternshipTitle").value = "";
                document.getElementById("applyInternshipDomain").value = "";
                document.getElementById("applyInternshipType").value = "";
                updateReviewSummary();
                selectedCardBox.innerHTML =
                    '<p style="color: var(--text-muted); margin: 0;">No internship selected yet. Choose an internship from the catalog below or <a href="internships.html">explore internships</a> to begin.</p>';
                if (signInLink) signInLink.href = "signin.html";
                if (signUpLink) signUpLink.href = "signup.html";
                return;
            }

            Data.saveSelectedInternshipId(item.id);
            document.getElementById("applyInternshipTitle").value = item.title || "";
            document.getElementById("applyInternshipDomain").value = item.domain || "";
            document.getElementById("applyInternshipType").value = item.internship_type || "Remote";
            updateReviewSummary();

            selectedCardBox.innerHTML = `
                <div class="internship-card-top" style="margin-bottom: 10px;">
                    <span class="domain-pill">${escapeHtml(item.domain)}</span>
                    <span class="meta-tag stipend">${escapeHtml(Data.formatStipend(item.stipend))} / month</span>
                </div>
                <h2 style="font-size: 1.25rem; margin-bottom: 4px;">${escapeHtml(item.title)}</h2>
                <p class="company-line" style="margin-bottom: 10px;">
                    ${UI.getIconSvg("building")}
                    <span>${escapeHtml(item.company)} • ${escapeHtml(item.internship_type || "Remote")} • ${escapeHtml(item.duration)}</span>
                </p>
                <a href="internship-details.html?id=${encodeURIComponent(item.id)}" class="btn btn-outline btn-sm">View Full Details</a>
            `;

            if (signInLink) signInLink.href = appendPreservedInternshipParam("signin.html", item.id);
            if (signUpLink) signUpLink.href = appendPreservedInternshipParam("signup.html", item.id);
        }

        function renderApplyCatalog() {
            var q = (searchInput.value || "").trim().toLowerCase();
            var filtered = allInternships.filter(function (item) {
                return [item.title, item.company, item.domain, item.location]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase()
                    .includes(q);
            });

            var preferredDomain =
                currentUser &&
                Array.isArray(currentUser.interested_domains) &&
                currentUser.interested_domains[0]
                    ? Data.normalizeDomain(currentUser.interested_domains[0])
                    : "";

            if (preferredDomain) {
                filtered.sort(function (a, b) {
                    var aMatch = Data.normalizeDomain(a.domain) === preferredDomain ? 0 : 1;
                    var bMatch = Data.normalizeDomain(b.domain) === preferredDomain ? 0 : 1;
                    return aMatch - bMatch;
                });
            }

            listGrid.replaceChildren();
            if (filtered.length === 0) {
                UI.renderStateBox(listGrid, { title: "No matching internships", message: "Try a different keyword." });
                return;
            }

            filtered.forEach(function (item) {
                var card = UI.createInternshipCard(item, {
                    applyLabel:
                        selectedInternship && Number(selectedInternship.id) === Number(item.id)
                            ? "Selected ✓"
                            : "Select",
                    onSelectApply: function (chosen) {
                        renderSelectedInternship(chosen);
                        renderApplyCatalog();
                        selectedCardBox.scrollIntoView({ behavior: "smooth", block: "center" });
                    }
                });
                listGrid.appendChild(card);
            });
        }

        UI.renderLoadingSkeletons(listGrid, 3);
        try {
            var data = await Data.fetchAllInternships(1, 100);
            allInternships = data.internships || [];

            var targetId = Data.getSelectedInternshipId();
            var matched = targetId ? allInternships.find((i) => Number(i.id) === Number(targetId)) : null;
            renderSelectedInternship(matched || null);
            renderApplyCatalog();
        } catch (error) {
            UI.renderStateBox(listGrid, { title: "Unable to load internships", message: error.message });
        }

        searchInput.addEventListener("input", renderApplyCatalog);
        applyForm.addEventListener("input", updateReviewSummary);

        if (downloadOfferBtn) {
            downloadOfferBtn.addEventListener("click", async function () {
                if (!latestApplicationId) return;
                try {
                    await Data.downloadProtectedPdf(
                        `/api/applications/${latestApplicationId}/offer-letter/pdf`,
                        `InternSpace-Offer-Letter-${latestOfferRef || latestApplicationId}.pdf`
                    );
                } catch (err) {
                    UI.showBannerMessage(applyFeedback, "danger", err.message);
                }
            });
        }

        applyForm.addEventListener("submit", async function (event) {
            event.preventDefault();
            if (!selectedInternship) {
                UI.showBannerMessage(applyFeedback, "danger", "Please select an internship first.");
                return;
            }

            if (!currentUser || !Data.getToken()) {
                Data.saveSelectedInternshipId(selectedInternship.id);
                global.location.href = appendPreservedInternshipParam("signin.html", selectedInternship.id);
                return;
            }

            var payload = {
                internship_id: selectedInternship.id,
                full_name: document.getElementById("applyFullName").value.trim(),
                email: document.getElementById("applyEmail").value.trim(),
                phone: document.getElementById("applyPhone").value.trim(),
                college_name: document.getElementById("applyCollege").value.trim(),
                department: document.getElementById("applyDepartment").value.trim(),
                study_year: document.getElementById("applyYear").value,
                preferred_start_date: startDateInput.value,
                resume_url: document.getElementById("applyResumeUrl").value.trim(),
                motivation: document.getElementById("applyStatement").value.trim()
            };

            if (!payload.full_name || !payload.email || !payload.phone || !payload.college_name || !payload.department || !payload.study_year || !payload.preferred_start_date || !payload.resume_url || !payload.motivation) {
                UI.showBannerMessage(applyFeedback, "danger", "All mandatory application fields are required.");
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = "Submitting Application...";

            try {
                var res = await Data.apiRequest("/api/applications", {
                    method: "POST",
                    body: payload
                });

                latestApplicationId = res.data.application.id;
                latestOfferRef = res.data.offer_letter.reference_number;
                Data.clearSelectedInternshipId();

                applyFeedback.classList.add("hidden");
                confirmText.textContent = `Reference: ${latestOfferRef} • Start: ${Data.formatDate(res.data.application.preferred_start_date)} • End: ${Data.formatDate(res.data.application.calculated_end_date)} (${res.data.application.total_duration_days} Days)`;
                confirmBox.classList.remove("hidden");
                submitBtn.textContent = "Submitted ✓";
            } catch (err) {
                UI.showBannerMessage(applyFeedback, "danger", err.message);
                submitBtn.disabled = false;
                submitBtn.textContent = "Review & Submit Application →";
            }
        });
    }

    /* ==================== 5. SIGN UP PAGE ==================== */
    async function initSignUpPage() {
        var form = document.getElementById("signupForm");
        if (!form) return;

        setupPasswordToggles();

        var domainSelect = document.getElementById("signupDomain");
        var durationSelect = document.getElementById("signupDuration");
        var durationHint = document.getElementById("signupDurationHint");
        var passwordInput = document.getElementById("signupPassword");
        var confirmInput = document.getElementById("signupConfirmPassword");
        var strengthBar = document.getElementById("passwordStrengthBar");
        var strengthLabel = document.getElementById("passwordStrengthText");
        var feedback = document.getElementById("signupFeedback");
        var selectedBanner = document.getElementById("signupInternshipBanner");
        var signInLink = document.getElementById("signupToSigninLink");
        var submitBtn = form.querySelector('button[type="submit"]');

        var internshipId = getQueryParam("internshipId");
        var maxAllowedDays = null;

        if (signInLink) signInLink.href = appendPreservedInternshipParam("signin.html", internshipId);

        passwordInput.addEventListener("input", function () {
            var info = evaluatePasswordStrength(passwordInput.value);
            strengthBar.style.width = info.width;
            strengthBar.style.backgroundColor = info.color;
            strengthLabel.textContent = info.label;
        });

        form.addEventListener("submit", async function (event) {
            event.preventDefault();

            var fullName = document.getElementById("signupName").value.trim();
            var email = document.getElementById("signupEmail").value.trim();
            var phone = document.getElementById("signupPhone").value.trim();
            var college = document.getElementById("signupCollege").value.trim();
            var department = document.getElementById("signupDepartment").value.trim();
            var year = document.getElementById("signupYear").value;
            var domain = domainSelect.value;
            var durationVal = durationSelect.value ? Number(durationSelect.value) : null;
            var password = passwordInput.value;
            var confirmPassword = confirmInput.value;

            if (!fullName || !college || !department || !year) {
                UI.showBannerMessage(feedback, "danger", "Please complete all required registration fields.");
                return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                UI.showBannerMessage(feedback, "danger", "Please enter a valid email address.");
                return;
            }
            if (!/^[+\d\s()-]{10,18}$/.test(phone)) {
                UI.showBannerMessage(feedback, "danger", "Please enter a valid 10–15 digit phone number.");
                return;
            }
            if (durationVal && maxAllowedDays && durationVal > maxAllowedDays) {
                UI.showBannerMessage(feedback, "danger", `Duration cannot exceed ${maxAllowedDays} Days.`);
                return;
            }
            if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
                UI.showBannerMessage(feedback, "danger", "Password must be at least 8 characters with uppercase, lowercase, and a number.");
                return;
            }
            if (password !== confirmPassword) {
                UI.showBannerMessage(feedback, "danger", "Password and Confirm Password do not match.");
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = "Creating Account...";

            try {
                var res = await Data.apiRequest("/api/auth/register", {
                    method: "POST",
                    body: {
                        full_name: fullName,
                        email: email,
                        phone: phone,
                        password: password,
                        confirm_password: confirmPassword,
                        college_name: college,
                        department: department,
                        study_year: year,
                        interested_domains: domain ? [domain] : [],
                        preferred_duration_days: durationVal
                    }
                });

                Data.setSession(res.data.token, res.data.user);
                UI.renderNavbarUser(res.data.user);
                UI.showBannerMessage(feedback, "success", "Account created! Redirecting...");

                setTimeout(function () {
                    global.location.href = internshipId
                        ? `apply.html?internshipId=${encodeURIComponent(internshipId)}`
                        : "dashboard.html";
                }, 400);
            } catch (err) {
                UI.showBannerMessage(feedback, "danger", err.message);
                submitBtn.disabled = false;
                submitBtn.textContent = "Create Account →";
            }
        });

        if (internshipId && /^[1-9]\d*$/.test(internshipId)) {
            Data.saveSelectedInternshipId(internshipId);
            try {
                var item = await Data.fetchInternshipById(internshipId);
                maxAllowedDays = item.duration_days || Data.parseDurationDays(item.duration);
                applyDurationConstraint(durationSelect, maxAllowedDays, durationHint);

                var normalized = Data.normalizeDomain(item.domain);
                if (Array.from(domainSelect.options).some((o) => o.value === normalized)) {
                    domainSelect.value = normalized;
                }
                if (selectedBanner) {
                    selectedBanner.classList.remove("hidden");
                    selectedBanner.textContent = `Selected internship: ${item.title} (${item.company}) — Register to continue applying.`;
                }
            } catch {
                // Keep defaults
            }
        }
    }

    /* ==================== 6. SIGN IN PAGE ==================== */
    async function initSignInPage() {
        var form = document.getElementById("signinForm");
        if (!form) return;

        setupPasswordToggles();

        var feedback = document.getElementById("signinFeedback");
        var submitBtn = document.getElementById("signinSubmitBtn");
        var contextBanner = document.getElementById("signinInternshipBanner");
        var signUpLink = document.getElementById("signinToSignupLink");
        var forgotBtn = document.getElementById("forgotPasswordBtn");
        var forgotModal = document.getElementById("forgotPasswordModal");
        var forgotClose = document.getElementById("forgotModalClose");
        var forgotForm = document.getElementById("forgotPasswordForm");
        var forgotFeedback = document.getElementById("forgotFeedback");

        var internshipId = getQueryParam("internshipId");
        if (signUpLink) signUpLink.href = appendPreservedInternshipParam("signup.html", internshipId);

        if (internshipId && /^[1-9]\d*$/.test(internshipId)) {
            Data.saveSelectedInternshipId(internshipId);
            try {
                var item = await Data.fetchInternshipById(internshipId);
                if (contextBanner) {
                    contextBanner.classList.remove("hidden");
                    contextBanner.textContent = `Sign in to continue applying for: ${item.title} at ${item.company}`;
                }
            } catch {
                // Ignore
            }
        }

        if (forgotBtn && forgotModal) {
            forgotBtn.addEventListener("click", function () {
                forgotModal.classList.remove("hidden");
                var emailField = document.getElementById("forgotEmail");
                if (emailField) emailField.focus();
            });
            if (forgotClose) forgotClose.addEventListener("click", function () { forgotModal.classList.add("hidden"); });
            forgotModal.addEventListener("click", function (e) {
                if (e.target === forgotModal) forgotModal.classList.add("hidden");
            });
            document.addEventListener("keydown", function (e) {
                if (e.key === "Escape" && !forgotModal.classList.contains("hidden")) forgotModal.classList.add("hidden");
            });
        }

        if (forgotForm) {
            forgotForm.addEventListener("submit", function (e) {
                e.preventDefault();
                UI.showBannerMessage(
                    forgotFeedback,
                    "info",
                    "Automated email reset is disabled on free-tier hosting. Contact support@internspace.in or your program administrator for account recovery."
                );
            });
        }

        form.addEventListener("submit", async function (event) {
            event.preventDefault();
            var email = document.getElementById("signinEmail").value.trim();
            var password = document.getElementById("signinPassword").value;

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
                UI.showBannerMessage(feedback, "danger", "Please enter a valid email address and password.");
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = "Signing In...";

            try {
                var res = await Data.apiRequest("/api/auth/login", {
                    method: "POST",
                    body: { email: email, password: password },
                    skipAuthClear: true
                });

                Data.setSession(res.data.token, res.data.user);
                UI.renderNavbarUser(res.data.user);
                UI.showBannerMessage(feedback, "success", "Signed in! Redirecting...");

                setTimeout(function () {
                    if (internshipId) {
                        global.location.href = `apply.html?internshipId=${encodeURIComponent(internshipId)}`;
                    } else if (res.data.user.role === "admin") {
                        global.location.href = "admin.html";
                    } else {
                        global.location.href = "dashboard.html";
                    }
                }, 300);
            } catch (err) {
                UI.showBannerMessage(feedback, "danger", err.message);
                submitBtn.disabled = false;
                submitBtn.textContent = "Sign In →";
            }
        });
    }

    /* ==================== 7. STUDENT DASHBOARD ==================== */
    async function initDashboardPage() {
        var root = document.getElementById("dashboardRoot");
        if (!root) return;

        var authNotice = document.getElementById("dashboardAuthNotice");
        var listContainer = document.getElementById("dashboardApplicationsList");
        var profileRows = document.getElementById("dashboardProfileRows");
        var roleBadge = document.getElementById("dashRoleBadge");

        if (!Data.getToken()) {
            UI.showBannerMessage(
                authNotice,
                "info",
                "Please sign in to view your personal dashboard, offer letters, tasks, and certificates."
            );
            UI.renderStateBox(listContainer, {
                title: "Sign in to view your applications",
                message: "Your applications, sequential domain tasks, and PDF downloads are protected and linked to your student account.",
                actionLabel: "Sign In →",
                onAction: function () { global.location.href = "signin.html"; }
            });
            return;
        }

        UI.renderLoadingSkeletons(listContainer, 2);

        try {
            var res = await Data.apiRequest("/api/dashboard/summary");
            var { profile, stats, applications } = res.data;

            // Update 8 real stats
            Object.entries(stats).forEach(function ([key, val]) {
                var el = document.querySelector(`[data-stat="${key}"]`);
                if (el) UI.animateCounter(el, Number(val) || 0);
            });

            // Update profile card
            if (roleBadge) {
                roleBadge.textContent = profile.role === "admin" ? "Administrator" : "Verified Student";
                roleBadge.className = "status-badge status-accepted";
            }

            if (profileRows) {
                profileRows.innerHTML = `
                    <div class="summary-row"><span>Full Name</span><strong>${escapeHtml(profile.full_name)}</strong></div>
                    <div class="summary-row"><span>Email Address</span><strong>${escapeHtml(profile.email)}</strong></div>
                    <div class="summary-row"><span>Phone Number</span><strong>${escapeHtml(profile.phone)}</strong></div>
                    <div class="summary-row"><span>College Name</span><strong>${escapeHtml(profile.college_name)}</strong></div>
                    <div class="summary-row"><span>Department</span><strong>${escapeHtml(profile.department)}</strong></div>
                    <div class="summary-row"><span>Current Year</span><strong>${escapeHtml(profile.study_year)}</strong></div>
                    <div class="summary-row"><span>Interested Domains</span><strong>${escapeHtml((profile.interested_domains || []).join(", ") || "Not set")}</strong></div>
                    <div class="summary-row"><span>Preferred Duration</span><strong>${profile.preferred_duration_days ? `${profile.preferred_duration_days} Days` : "Not set"}</strong></div>
                `;
            }

            // Update progress bars
            var totalTaskCount = stats.approvedTasks + stats.tasksUnderReview + stats.pendingTasks;
            var pct = (count) => (totalTaskCount > 0 ? Math.round((count / totalTaskCount) * 100) : 0);
            var apPct = pct(stats.approvedTasks);
            var revPct = pct(stats.tasksUnderReview);
            var penPct = pct(stats.pendingTasks);

            document.getElementById("progApprovedText").textContent = `${stats.approvedTasks} (${apPct}%)`;
            document.getElementById("progApprovedBar").style.width = `${apPct}%`;
            document.getElementById("progReviewText").textContent = `${stats.tasksUnderReview} (${revPct}%)`;
            document.getElementById("progReviewBar").style.width = `${revPct}%`;
            document.getElementById("progPendingText").textContent = `${stats.pendingTasks} (${penPct}%)`;
            document.getElementById("progPendingBar").style.width = `${penPct}%`;

            // Render applications
            listContainer.replaceChildren();
            if (!applications || applications.length === 0) {
                UI.renderStateBox(listContainer, {
                    title: "You haven't applied for any internship yet.",
                    message: "Explore available internships and click Apply Now to start your internship, receive an offer letter, and unlock your tasks.",
                    actionLabel: "Explore Internships →",
                    onAction: function () { global.location.href = "internships.html"; }
                });
                return;
            }

            applications.forEach(function (app) {
                listContainer.appendChild(buildApplicationDashboardCard(app));
            });
        } catch (err) {
            UI.showBannerMessage(authNotice, "danger", err.message);
            UI.renderStateBox(listContainer, {
                title: "Unable to load dashboard",
                message: err.message,
                actionLabel: "Sign In",
                onAction: function () { global.location.href = "signin.html"; }
            });
        }
    }

    function buildApplicationDashboardCard(app) {
        var card = document.createElement("article");
        card.className = "card";
        card.style.background = "var(--bg-surface-alt)";

        var isOffline = app.internship_type === "Offline";
        var statusBadgeClass = app.status === "Completed" ? "status-completed" : "status-accepted";

        card.innerHTML = `
            <div class="internship-card-top" style="margin-bottom: 10px;">
                <span class="domain-pill">${escapeHtml(app.internship_type)} • ${escapeHtml(app.internship_domain)}</span>
                <span class="status-badge ${statusBadgeClass}">${escapeHtml(app.status)}</span>
            </div>
            <h3 style="font-size: 1.2rem;">${escapeHtml(app.internship_title)} — ${escapeHtml(app.company)}</h3>
            <p style="font-size: 0.88rem; color: var(--text-muted); margin: 4px 0 12px;">
                Duration: ${app.total_duration_days} Days (${escapeHtml(Data.formatDate(app.preferred_start_date))} → ${escapeHtml(Data.formatDate(app.calculated_end_date))}) •
                Remaining: <strong>${app.remaining_days} Days</strong> • Stipend: ${escapeHtml(Data.formatStipend(app.stipend))}/mo
            </p>
            <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 16px;" data-app-actions>
                <button type="button" class="btn btn-primary btn-sm" data-dl-offer>Download Offer Letter (PDF)</button>
                ${app.certificate_code ? `<button type="button" class="btn btn-secondary btn-sm" data-dl-cert>Download Completion Certificate (PDF)</button>` : ""}
                ${app.status === "Active" ? `<button type="button" class="btn btn-outline btn-sm" data-withdraw>Withdraw Application</button>` : ""}
            </div>
        `;

        card.querySelector("[data-dl-offer]").addEventListener("click", async function () {
            try {
                await Data.downloadProtectedPdf(
                    `/api/applications/${app.id}/offer-letter/pdf`,
                    `InternSpace-Offer-${app.offer_reference || app.id}.pdf`
                );
            } catch (err) {
                alert(err.message);
            }
        });

        var certBtn = card.querySelector("[data-dl-cert]");
        if (certBtn) {
            certBtn.addEventListener("click", async function () {
                try {
                    await Data.downloadProtectedPdf(
                        `/api/applications/${app.id}/certificate/pdf`,
                        `InternSpace-Certificate-${app.certificate_code}.pdf`
                    );
                } catch (err) {
                    alert(err.message);
                }
            });
        }

        var withdrawBtn = card.querySelector("[data-withdraw]");
        if (withdrawBtn) {
            withdrawBtn.addEventListener("click", async function () {
                var confirmed = await UI.confirmDialog(
                    "Withdraw Application",
                    `Are you sure you want to withdraw your application for "${app.internship_title}"?`,
                    "Withdraw"
                );
                if (!confirmed) return;
                try {
                    await Data.apiRequest(`/api/applications/${app.id}`, { method: "DELETE" });
                    initDashboardPage();
                } catch (err) {
                    alert(err.message);
                }
            });
        }

        // Offline workflow panel
        if (isOffline) {
            var offlineBox = document.createElement("div");
            offlineBox.className = "card";
            offlineBox.innerHTML = `
                <h4 style="font-size: 1rem; margin-bottom: 8px;">Offline Internship Instructions &amp; Attendance</h4>
                <p style="font-size: 0.88rem; color: var(--text-secondary); margin-bottom: 8px;">
                    ${escapeHtml(app.visiting_instructions || "Please visit the designated office carrying your downloaded Offer Letter PDF. Attendance and completion are confirmed by the administrator.")}
                </p>
                ${app.office_address ? `<p style="font-size: 0.88rem; margin-bottom: 8px;"><strong>Office Address:</strong> ${escapeHtml(app.office_address)}</p>` : `<p style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 8px;">Office address has not been configured by the administrator yet.</p>`}
                <p style="font-size: 0.86rem;">Office Status: <strong>${escapeHtml(app.office_visit_status)}</strong></p>
                ${app.attendance && app.attendance.length > 0 ? `
                    <div style="margin-top: 10px;">
                        <strong style="font-size: 0.84rem;">Attendance History:</strong>
                        <ul class="detail-list" style="margin-top: 6px;">
                            ${app.attendance.map((a) => `<li>${escapeHtml(Data.formatDate(a.attendance_date))}: ${escapeHtml(a.status)}${a.remarks ? ` — ${escapeHtml(a.remarks)}` : ""}</li>`).join("")}
                        </ul>
                    </div>
                ` : `<p style="font-size: 0.84rem; color: var(--text-muted); margin-top: 6px;">No attendance entries recorded yet.</p>`}
            `;
            card.appendChild(offlineBox);
            return card;
        }

        // Remote workflow: 5 Sequential Tasks
        var tasksContainer = document.createElement("div");
        tasksContainer.className = "form-stack";

        (app.tasks || []).forEach(function (task) {
            var tCard = document.createElement("div");
            tCard.className = `card task-step-card ${task.is_unlocked || task.status === "Approved" ? "" : "task-locked"}`;

            var badgeClass =
                task.status === "Approved"
                    ? "status-accepted"
                    : task.status === "Rejected"
                        ? "status-rejected"
                        : task.status === "Under Review"
                            ? "status-review"
                            : "status-submitted";

            var lockText = !task.is_unlocked && task.status !== "Approved" ? " 🔒 Locked (Requires prior task approval)" : "";

            tCard.innerHTML = `
                <div class="internship-card-top" style="margin-bottom: 6px;">
                    <strong>Task ${task.task_number}: ${escapeHtml(task.title)}${lockText}</strong>
                    <span class="status-badge ${badgeClass}">${escapeHtml(task.status)}</span>
                </div>
                <p style="font-size: 0.87rem; color: var(--text-secondary); margin-bottom: 6px;">${escapeHtml(task.description)}</p>
                <p style="font-size: 0.82rem; color: var(--text-muted); margin-bottom: 8px;">
                    <strong>Expected Outcome:</strong> ${escapeHtml(task.expected_outcome)}<br>
                    <strong>Instructions:</strong> ${escapeHtml(task.submission_instructions)}
                    ${task.deadline ? `<br><strong>Deadline:</strong> ${escapeHtml(Data.formatDate(task.deadline))}` : ""}
                </p>
            `;

            if (task.admin_feedback) {
                var fbBanner = document.createElement("div");
                fbBanner.className = `alert ${task.status === "Rejected" ? "alert-danger" : "alert-info"}`;
                fbBanner.style.marginBottom = "10px";
                fbBanner.textContent = `Administrator Feedback: ${task.admin_feedback}`;
                tCard.appendChild(fbBanner);
            }

            if (task.github_url || task.deployed_url) {
                var linksRow = document.createElement("div");
                linksRow.style.display = "flex";
                linksRow.style.flexWrap = "wrap";
                linksRow.style.gap = "8px";
                linksRow.style.marginBottom = "10px";
                if (task.github_url) {
                    linksRow.innerHTML += `<a href="${escapeHtml(task.github_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Submitted GitHub ↗</a>`;
                }
                if (task.deployed_url) {
                    linksRow.innerHTML += `<a href="${escapeHtml(task.deployed_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Submitted Live URL ↗</a>`;
                }
                tCard.appendChild(linksRow);
            }

            if (task.is_unlocked && (task.status === "Pending" || task.status === "Not Started" || task.status === "Rejected")) {
                var subForm = document.createElement("form");
                subForm.className = "form-stack";
                subForm.noValidate = true;
                subForm.innerHTML = `
                    <div class="form-grid-2">
                        <div class="form-field">
                            <label>GitHub Repository URL (Optional if Live URL provided)</label>
                            <input type="url" class="form-control" data-gh value="${escapeHtml(task.github_url || "")}" placeholder="https://github.com/user/repo">
                        </div>
                        <div class="form-field">
                            <label>Deployed Project URL (Optional if GitHub URL provided)</label>
                            <input type="url" class="form-control" data-dep value="${escapeHtml(task.deployed_url || "")}" placeholder="https://your-project.vercel.app">
                        </div>
                    </div>
                    <div class="hidden" data-sub-msg></div>
                    <button type="submit" class="btn btn-primary btn-sm" style="align-self: flex-start;">
                        ${task.status === "Rejected" ? `Resubmit Task ${task.task_number}` : `Submit Task ${task.task_number}`}
                    </button>
                `;

                subForm.addEventListener("submit", async function (e) {
                    e.preventDefault();
                    var gh = subForm.querySelector("[data-gh]").value.trim();
                    var dep = subForm.querySelector("[data-dep]").value.trim();
                    var msgEl = subForm.querySelector("[data-sub-msg]");

                    if (!gh && !dep) {
                        UI.showBannerMessage(msgEl, "danger", "Provide at least one valid GitHub URL or deployed URL.");
                        return;
                    }

                    try {
                        await Data.apiRequest(`/api/applications/${app.id}/tasks/${task.task_number}/submit`, {
                            method: "POST",
                            body: { github_url: gh || null, deployed_url: dep || null }
                        });
                        await initDashboardPage();
                    } catch (err) {
                        UI.showBannerMessage(msgEl, "danger", err.message);
                    }
                });

                tCard.appendChild(subForm);
            }

            tasksContainer.appendChild(tCard);
        });

        card.appendChild(tasksContainer);

        if (app.submission_history && app.submission_history.length > 0) {
            var histDetails = document.createElement("details");
            histDetails.style.marginTop = "14px";
            histDetails.innerHTML = `
                <summary style="cursor: pointer; font-weight: 600; font-size: 0.88rem;">
                    View Task Submission &amp; Review History (${app.submission_history.length})
                </summary>
                <ul class="detail-list" style="margin-top: 10px;">
                    ${app.submission_history
                        .map(
                            (h) =>
                                `<li>Task ${h.task_number} • ${escapeHtml(h.status)} • ${escapeHtml(Data.formatDate(h.submitted_at))}${h.admin_feedback ? ` — Feedback: ${escapeHtml(h.admin_feedback)}` : ""}</li>`
                        )
                        .join("")}
                </ul>
            `;
            card.appendChild(histDetails);
        }

        return card;
    }

    /* ==================== 8. EDIT PROFILE & PREFERENCES ==================== */
    async function initProfilePage() {
        var form = document.getElementById("profileForm");
        if (!form) return;

        var domainsContainer = document.getElementById("profileDomainsGrid");
        var feedback = document.getElementById("profileFeedback");
        var cancelBtn = document.getElementById("profileCancelBtn");

        if (domainsContainer) {
            domainsContainer.replaceChildren();
            Data.ALL_DOMAINS.forEach(function (domain) {
                var label = document.createElement("label");
                label.className = "domain-check-item";
                var checkbox = document.createElement("input");
                checkbox.type = "checkbox";
                checkbox.name = "interestedDomains";
                checkbox.value = domain;
                var span = document.createElement("span");
                span.textContent = domain;
                label.append(checkbox, span);
                domainsContainer.appendChild(label);
            });
        }

        if (!Data.getToken()) {
            UI.showBannerMessage(feedback, "info", "Please sign in to load and update your student profile.");
            return;
        }

        async function loadProfileData() {
            try {
                var res = await Data.apiRequest("/api/auth/me");
                var u = res.data;
                document.getElementById("profileName").value = u.full_name || "";
                document.getElementById("profilePhone").value = u.phone || "";
                document.getElementById("profileCollege").value = u.college_name || "";
                document.getElementById("profileDepartment").value = u.department || "";
                document.getElementById("profileYear").value = u.study_year || "";
                document.getElementById("profileDuration").value = u.preferred_duration_days ? String(u.preferred_duration_days) : "";

                var selectedSet = new Set((u.interested_domains || []).map((d) => Data.normalizeDomain(d)));
                form.querySelectorAll('input[name="interestedDomains"]').forEach(function (cb) {
                    cb.checked = selectedSet.has(Data.normalizeDomain(cb.value));
                });
            } catch (err) {
                UI.showBannerMessage(feedback, "danger", err.message);
            }
        }

        await loadProfileData();

        form.addEventListener("submit", async function (event) {
            event.preventDefault();

            var fullName = document.getElementById("profileName").value.trim();
            var phone = document.getElementById("profilePhone").value.trim();
            var college = document.getElementById("profileCollege").value.trim();
            var department = document.getElementById("profileDepartment").value.trim();
            var year = document.getElementById("profileYear").value;
            var duration = document.getElementById("profileDuration").value;
            var selectedDomains = Array.from(form.querySelectorAll('input[name="interestedDomains"]:checked')).map((c) => c.value);

            if (!fullName || !college || !department || !year) {
                UI.showBannerMessage(feedback, "danger", "Please complete all required profile fields.");
                return;
            }
            if (!/^[+\d\s()-]{10,18}$/.test(phone)) {
                UI.showBannerMessage(feedback, "danger", "Please enter a valid 10–15 digit phone number.");
                return;
            }

            try {
                var res = await Data.apiRequest("/api/auth/profile", {
                    method: "PUT",
                    body: {
                        full_name: fullName,
                        phone: phone,
                        college_name: college,
                        department: department,
                        study_year: year,
                        interested_domains: selectedDomains,
                        preferred_duration_days: duration ? Number(duration) : null
                    }
                });

                Data.setSession(Data.getToken(), res.data);
                UI.renderNavbarUser(res.data);
                UI.showBannerMessage(feedback, "success", "Profile and preferences saved successfully.");
            } catch (err) {
                UI.showBannerMessage(feedback, "danger", err.message);
            }
        });

        if (cancelBtn) {
            cancelBtn.addEventListener("click", async function () {
                await loadProfileData();
                UI.showBannerMessage(feedback, "info", "Changes discarded.");
            });
        }
    }

    /* ==================== 9. CONTACT PAGE ==================== */
    function initContactPage() {
        var form = document.getElementById("contactForm");
        if (!form) return;

        var feedback = document.getElementById("contactFeedback");

        form.addEventListener("submit", async function (event) {
            event.preventDefault();
            var name = document.getElementById("contactName").value.trim();
            var email = document.getElementById("contactEmail").value.trim();
            var subject = document.getElementById("contactSubject").value.trim();
            var message = document.getElementById("contactMessage").value.trim();

            if (!name || !subject || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                UI.showBannerMessage(feedback, "danger", "Please provide a valid name, email, subject, and message.");
                return;
            }

            try {
                var res = await Data.apiRequest("/api/contact", {
                    method: "POST",
                    body: { name, email, subject, message },
                    skipAuthClear: true
                });
                form.reset();
                UI.showBannerMessage(feedback, "success", res.message || "Message submitted successfully.");
            } catch (err) {
                UI.showBannerMessage(feedback, "danger", err.message);
            }
        });
    }

    document.addEventListener("DOMContentLoaded", function () {
        initHomePage();
        initExplorePage();
        initDetailsPage();
        initApplyPage();
        initSignUpPage();
        initSignInPage();
        initDashboardPage();
        initProfilePage();
        initContactPage();
    });
})(window);
