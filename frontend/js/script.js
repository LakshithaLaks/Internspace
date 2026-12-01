(function (global) {
    "use strict";

    var Data = global.InternSpaceData;
    var UI = global.InternSpaceUI;

    function getQueryParam(name) {
        return new URLSearchParams(global.location.search).get(name);
    }

    function appendPreservedInternshipParam(baseHref, internshipId) {
        if (!internshipId) {
            return baseHref;
        }
        return `${baseHref}?internshipId=${encodeURIComponent(internshipId)}`;
    }

    function applyDurationConstraint(selectEl, maxDays, hintEl) {
        if (!selectEl) {
            return;
        }
        var firstAllowed = "";
        Array.from(selectEl.options).forEach(function (opt) {
            if (!opt.value) {
                return;
            }
            var optDays = Number(opt.value);
            var isTooLong = typeof maxDays === "number" && maxDays > 0 && optDays > maxDays;
            opt.disabled = isTooLong;
            if (!isTooLong && !firstAllowed) {
                firstAllowed = opt.value;
            }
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
                if (!input) {
                    return;
                }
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
            { width: "0%", color: "transparent", label: "Enter at least 8 characters" },
            { width: "25%", color: "#EF4444", label: "Weak password" },
            { width: "50%", color: "#F59E0B", label: "Fair password" },
            { width: "75%", color: "#0EA5E9", label: "Good password" },
            { width: "100%", color: "#10B981", label: "Strong password" }
        ];
        return password.length === 0 ? levels[0] : levels[Math.max(1, score)];
    }

    /* ==================== 1. HOME PAGE ==================== */
    async function initHomePage() {
        var featuredGrid = document.getElementById("featuredInternshipsGrid");
        var domainsGrid = document.getElementById("popularDomainsGrid");
        var totalCounter = document.getElementById("liveInternshipCount");
        var domainCounter = document.getElementById("liveDomainCount");

        if (!featuredGrid && !domainsGrid) {
            return;
        }

        if (domainCounter) {
            UI.animateCounter(domainCounter, Data.ALL_DOMAINS.length);
        }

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
                if (totalCounter) {
                    UI.animateCounter(totalCounter, Number(data.totalRecords) || 0);
                }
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
                if (totalCounter) {
                    totalCounter.textContent = "—";
                }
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
        if (!grid) {
            return;
        }

        var searchInput = document.getElementById("searchInput");
        var domainFilter = document.getElementById("domainFilter");
        var durationFilter = document.getElementById("durationFilter");
        var stipendFilter = document.getElementById("stipendFilter");
        var modeFilter = document.getElementById("modeFilter");
        var sortFilter = document.getElementById("sortFilter");
        var clearBtn = document.getElementById("clearFiltersBtn");
        var resultSummary = document.getElementById("resultsSummary");

        var allInternships = [];

        var urlDomain = getQueryParam("domain");
        if (urlDomain && domainFilter) {
            var normalizedUrlDomain = Data.normalizeDomain(urlDomain);
            Array.from(domainFilter.options).forEach(function (opt) {
                if (Data.normalizeDomain(opt.value) === normalizedUrlDomain) {
                    domainFilter.value = opt.value;
                }
            });
        }

        function applyFilters() {
            var keyword = (searchInput.value || "").trim().toLowerCase();
            var selectedDomain = domainFilter.value;
            var selectedDuration = durationFilter.value;
            var selectedStipend = stipendFilter.value;
            var selectedMode = modeFilter.value;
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

                if (keyword && !haystack.includes(keyword)) {
                    return false;
                }

                if (selectedDomain !== "all") {
                    if (Data.normalizeDomain(item.domain) !== Data.normalizeDomain(selectedDomain)) {
                        return false;
                    }
                }

                if (selectedDuration !== "all") {
                    if ((item.duration || "").toLowerCase() !== selectedDuration.toLowerCase()) {
                        return false;
                    }
                }

                if (selectedStipend !== "all") {
                    var stipend = Number(item.stipend) || 0;
                    if (selectedStipend === "0-8000" && stipend > 8000) return false;
                    if (selectedStipend === "8001-12000" && (stipend < 8001 || stipend > 12000)) return false;
                    if (selectedStipend === "12001+" && stipend <= 12000) return false;
                }

                if (selectedMode !== "all") {
                    if (Data.extractWorkMode(item.location) !== selectedMode) {
                        return false;
                    }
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

            resultSummary.textContent = `Showing ${filtered.length} of ${allInternships.length} internships`;
            grid.replaceChildren();

            if (filtered.length === 0) {
                UI.renderStateBox(grid, {
                    title: "No internships match your filters",
                    message: "Try adjusting your search keywords, domain, duration, stipend range, or work mode.",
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
            searchInput.value = "";
            domainFilter.value = "all";
            durationFilter.value = "all";
            stipendFilter.value = "all";
            modeFilter.value = "all";
            sortFilter.value = "newest";
            applyFilters();
        }

        async function loadInternships() {
            UI.renderLoadingSkeletons(grid, 6);
            resultSummary.textContent = "Loading internships...";
            try {
                var data = await Data.fetchAllInternships(1, 100);
                allInternships = data.internships || [];

                // Populate duration filter dynamically from actual database durations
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

        [searchInput, domainFilter, durationFilter, stipendFilter, modeFilter, sortFilter].forEach(
            function (el) {
                el.addEventListener("input", applyFilters);
                el.addEventListener("change", applyFilters);
            }
        );
        clearBtn.addEventListener("click", resetFilters);

        loadInternships();
    }

    /* ==================== 3. INTERNSHIP DETAILS PAGE ==================== */
    async function initDetailsPage() {
        var root = document.getElementById("internshipDetailsRoot");
        if (!root) {
            return;
        }

        var id = getQueryParam("id");
        if (!id || !/^[1-9]\d*$/.test(id)) {
            UI.renderStateBox(root, {
                title: "Invalid internship selection",
                message: "No valid internship ID was provided in the URL.",
                actionLabel: "Browse Internships",
                onAction: function () {
                    global.location.href = "internships.html";
                }
            });
            return;
        }

        UI.renderLoadingSkeletons(root, 2);

        try {
            var item = await Data.fetchInternshipById(id);
            Data.saveSelectedInternshipId(item.id);

            var domainProfile = Data.getDomainProfile(item.domain);
            document.title = `InternSpace | ${item.title}`;

            var renderChips = function (arr) {
                return arr
                    .map((val) => `<span class="tech-chip">${escapeHtml(val)}</span>`)
                    .join("");
            };

            var renderList = function (arr) {
                return arr
                    .map((val) => `<li>${escapeHtml(val)}</li>`)
                    .join("");
            };

            root.innerHTML = `
                <div class="details-layout">
                    <div class="details-main">
                        <div class="card">
                            <div class="internship-card-top" style="margin-bottom: 12px;">
                                <span class="domain-pill">${escapeHtml(item.domain || "Domain not provided")}</span>
                                <span class="mode-pill">${escapeHtml(Data.extractWorkMode(item.location))}</span>
                            </div>
                            <h1 style="font-size: clamp(1.6rem, 2.6vw, 2.15rem); margin-bottom: 8px;">${escapeHtml(item.title)}</h1>
                            <p class="company-line" style="font-size: 0.95rem; margin-bottom: 16px;">
                                ${UI.getIconSvg("building")}
                                <span>${escapeHtml(item.company || "Organization name has not been provided")}</span>
                            </p>
                            <h2 style="font-size: 1.1rem; margin-bottom: 8px;">Internship Overview</h2>
                            <p style="color: var(--text-secondary);">
                                ${escapeHtml(item.description || "Detailed listing description has not been provided.")}
                            </p>
                        </div>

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
                            <h2 style="font-size: 1.1rem; margin-bottom: 12px;">Tasks Students Will Perform</h2>
                            <ul class="detail-list">${renderList(domainProfile.tasks)}</ul>
                        </div>

                        <div class="grid-2">
                            <div class="card">
                                <h2 style="font-size: 1.05rem; margin-bottom: 12px;">Projects You Will Build</h2>
                                <ul class="detail-list">${renderList(domainProfile.projects)}</ul>
                            </div>
                            <div class="card">
                                <h2 style="font-size: 1.05rem; margin-bottom: 12px;">Learning Outcomes</h2>
                                <ul class="detail-list">${renderList(domainProfile.learningOutcomes)}</ul>
                            </div>
                        </div>

                        <div class="grid-2">
                            <div class="card">
                                <h2 style="font-size: 1.05rem; margin-bottom: 12px;">Eligibility Requirements</h2>
                                <ul class="detail-list">${renderList(domainProfile.eligibility)}</ul>
                            </div>
                            <div class="card">
                                <h2 style="font-size: 1.05rem; margin-bottom: 12px;">Expected Outcomes</h2>
                                <ul class="detail-list">${renderList(domainProfile.expectedOutcomes)}</ul>
                            </div>
                        </div>

                        <div class="alert alert-info">
                            <span>Note: Core internship metadata (title, company, domain, duration, stipend, location, description) is loaded directly from the PostgreSQL database. Curriculum skills, tools, and tasks reflect the domain guide for ${escapeHtml(Data.normalizeDomain(item.domain))}.</span>
                        </div>
                    </div>

                    <aside class="details-sidebar">
                        <div class="card">
                            <h2 style="font-size: 1.1rem; margin-bottom: 12px;">Internship Summary</h2>
                            <div class="summary-row">
                                <span>Monthly Stipend</span>
                                <strong>${escapeHtml(Data.formatStipend(item.stipend))} / month</strong>
                            </div>
                            <div class="summary-row">
                                <span>Duration</span>
                                <strong>${escapeHtml(item.duration || "Not provided")}</strong>
                            </div>
                            <div class="summary-row">
                                <span>Location / Mode</span>
                                <strong>${escapeHtml(item.location || "Not provided")}</strong>
                            </div>
                            <div class="summary-row">
                                <span>Domain</span>
                                <strong>${escapeHtml(item.domain || "Not provided")}</strong>
                            </div>
                            <div class="summary-row">
                                <span>Posted On</span>
                                <strong>${escapeHtml(Data.formatDate(item.created_at))}</strong>
                            </div>

                            <div style="display: flex; flex-direction: column; gap: 10px; margin-top: 18px;">
                                <button type="button" id="detailsApplyBtn" class="btn btn-primary">
                                    Apply Now →
                                </button>
                                <a href="internships.html" class="btn btn-outline">
                                    ← Back to Internships
                                </a>
                            </div>
                        </div>
                    </aside>
                </div>
            `;

            document.getElementById("detailsApplyBtn").addEventListener("click", function () {
                UI.navigateToApply(item.id);
            });
        } catch (error) {
            UI.renderStateBox(root, {
                title: error.status === 404 ? "Internship not found" : "Unable to load internship",
                message: error.message || "The requested internship could not be retrieved.",
                actionLabel: "Explore Internships",
                onAction: function () {
                    global.location.href = "internships.html";
                }
            });
        }
    }

    /* ==================== 4. APPLY FOR INTERNSHIP PAGE ==================== */
    async function initApplyPage() {
        var root = document.getElementById("applyPageRoot");
        if (!root) {
            return;
        }

        var listGrid = document.getElementById("applyCatalogGrid");
        var searchInput = document.getElementById("applySearchInput");
        var selectedCardBox = document.getElementById("selectedInternshipCard");
        var applyForm = document.getElementById("internshipApplicationForm");
        var applyFeedback = document.getElementById("applyFormFeedback");
        var durationSelect = document.getElementById("applyDuration");
        var durationHint = document.getElementById("applyDurationHint");
        var authPromptLinks = document.getElementById("applyAuthLinks");

        var allInternships = [];
        var selectedInternship = null;

        function renderSelectedInternship(item) {
            selectedInternship = item;
            if (!item) {
                selectedCardBox.innerHTML =
                    '<p style="color: var(--text-muted);">Select any internship below to begin your application.</p>';
                applyDurationConstraint(durationSelect, null, durationHint);
                return;
            }

            Data.saveSelectedInternshipId(item.id);
            var maxDays = Data.parseDurationDays(item.duration);
            applyDurationConstraint(durationSelect, maxDays, durationHint);

            selectedCardBox.innerHTML = `
                <div class="internship-card-top" style="margin-bottom: 10px;">
                    <span class="domain-pill">${escapeHtml(item.domain)}</span>
                    <span class="meta-tag stipend">${escapeHtml(Data.formatStipend(item.stipend))} / month</span>
                </div>
                <h2 style="font-size: 1.25rem; margin-bottom: 4px;">${escapeHtml(item.title)}</h2>
                <p class="company-line" style="margin-bottom: 10px;">
                    ${UI.getIconSvg("building")}
                    <span>${escapeHtml(item.company)} • ${escapeHtml(item.duration)} • ${escapeHtml(item.location || "Location not specified")}</span>
                </p>
                <a href="internship-details.html?id=${encodeURIComponent(item.id)}" class="btn btn-outline btn-sm">
                    View Full Internship Details
                </a>
            `;

            if (authPromptLinks) {
                var signInLink = document.getElementById("applySignInLink");
                var signUpLink = document.getElementById("applySignUpLink");
                if (signInLink) signInLink.href = appendPreservedInternshipParam("signin.html", item.id);
                if (signUpLink) signUpLink.href = appendPreservedInternshipParam("signup.html", item.id);
            }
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

            listGrid.replaceChildren();
            if (filtered.length === 0) {
                UI.renderStateBox(listGrid, {
                    title: "No matching internships",
                    message: "Try a different keyword to find an internship."
                });
                return;
            }

            filtered.forEach(function (item) {
                var card = UI.createInternshipCard(item, {
                    applyLabel:
                        selectedInternship && Number(selectedInternship.id) === Number(item.id)
                            ? "Selected ✓"
                            : "Apply Now",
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
            var matched = targetId
                ? allInternships.find((i) => Number(i.id) === Number(targetId))
                : null;
            renderSelectedInternship(matched || allInternships[0] || null);
            renderApplyCatalog();
        } catch (error) {
            UI.renderStateBox(listGrid, {
                title: "Unable to load internships",
                message: error.message || "Could not fetch internships from API."
            });
        }

        searchInput.addEventListener("input", renderApplyCatalog);

        applyForm.addEventListener("submit", function (event) {
            event.preventDefault();
            if (!selectedInternship) {
                UI.showBannerMessage(applyFeedback, "danger", "Please select an internship first.");
                return;
            }

            var name = document.getElementById("applyFullName").value.trim();
            var email = document.getElementById("applyEmail").value.trim();
            var selectedDays = Number(durationSelect.value);
            var statement = document.getElementById("applyStatement").value.trim();

            if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !statement) {
                UI.showBannerMessage(
                    applyFeedback,
                    "danger",
                    "Please enter your full name, a valid email address, and a brief statement."
                );
                return;
            }

            var maxDays = Data.parseDurationDays(selectedInternship.duration);
            if (!selectedDays || (maxDays && selectedDays > maxDays)) {
                UI.showBannerMessage(
                    applyFeedback,
                    "danger",
                    `Preferred duration cannot exceed the internship's available duration (${selectedInternship.duration}).`
                );
                return;
            }

            // Honest notice: backend authentication and POST /api/applications do not exist yet
            UI.showBannerMessage(
                applyFeedback,
                "warning",
                "Application not submitted: Backend authentication and application submission endpoints (POST /api/applications) are not yet available. Your form was validated without saving fake data."
            );
        });
    }

    /* ==================== 5. SIGN UP PAGE ==================== */
    async function initSignUpPage() {
        var form = document.getElementById("signupForm");
        if (!form) {
            return;
        }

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

        var internshipId = getQueryParam("internshipId");
        var maxAllowedDays = null;

        if (signInLink) {
            signInLink.href = appendPreservedInternshipParam("signin.html", internshipId);
        }

        if (internshipId && /^[1-9]\d*$/.test(internshipId)) {
            Data.saveSelectedInternshipId(internshipId);
            try {
                var item = await Data.fetchInternshipById(internshipId);
                maxAllowedDays = Data.parseDurationDays(item.duration);
                applyDurationConstraint(durationSelect, maxAllowedDays, durationHint);

                var normalized = Data.normalizeDomain(item.domain);
                if (Array.from(domainSelect.options).some((o) => o.value === normalized)) {
                    domainSelect.value = normalized;
                }

                if (selectedBanner) {
                    selectedBanner.classList.remove("hidden");
                    selectedBanner.textContent = `Selected internship: ${item.title} (${item.company}) — Max duration: ${item.duration}`;
                }
            } catch (e) {
                // Keep defaults if internship cannot be loaded
            }
        }

        passwordInput.addEventListener("input", function () {
            var info = evaluatePasswordStrength(passwordInput.value);
            strengthBar.style.width = info.width;
            strengthBar.style.backgroundColor = info.color;
            strengthLabel.textContent = info.label;
        });

        form.addEventListener("submit", function (event) {
            event.preventDefault();

            var fullName = document.getElementById("signupName").value.trim();
            var email = document.getElementById("signupEmail").value.trim();
            var phone = document.getElementById("signupPhone").value.trim();
            var college = document.getElementById("signupCollege").value.trim();
            var department = document.getElementById("signupDepartment").value.trim();
            var year = document.getElementById("signupYear").value;
            var domain = domainSelect.value;
            var durationDays = Number(durationSelect.value);
            var password = passwordInput.value;
            var confirmPassword = confirmInput.value;

            if (!fullName || !college || !department || !year || !domain) {
                UI.showBannerMessage(feedback, "danger", "Please complete all required profile fields.");
                return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                UI.showBannerMessage(feedback, "danger", "Please enter a valid email address.");
                return;
            }
            if (!/^[+\d\s-]{10,15}$/.test(phone)) {
                UI.showBannerMessage(feedback, "danger", "Please enter a valid 10–15 digit phone number.");
                return;
            }
            if (!durationDays || (maxAllowedDays && durationDays > maxAllowedDays)) {
                UI.showBannerMessage(
                    feedback,
                    "danger",
                    `Selected duration exceeds the internship's available duration (${maxAllowedDays} Days).`
                );
                return;
            }
            if (password.length < 8) {
                UI.showBannerMessage(feedback, "danger", "Password must be at least 8 characters long.");
                return;
            }
            if (password !== confirmPassword) {
                UI.showBannerMessage(feedback, "danger", "Password and Confirm Password do not match.");
                return;
            }

            UI.showBannerMessage(
                feedback,
                "warning",
                "Account not created: Backend registration API (POST /api/auth/register) is not implemented yet. No account or password was saved."
            );
        });
    }

    /* ==================== 6. SIGN IN PAGE ==================== */
    async function initSignInPage() {
        var form = document.getElementById("signinForm");
        if (!form) {
            return;
        }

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
        if (signUpLink) {
            signUpLink.href = appendPreservedInternshipParam("signup.html", internshipId);
        }

        if (internshipId && /^[1-9]\d*$/.test(internshipId)) {
            Data.saveSelectedInternshipId(internshipId);
            try {
                var item = await Data.fetchInternshipById(internshipId);
                if (contextBanner) {
                    contextBanner.classList.remove("hidden");
                    contextBanner.textContent = `Sign in to continue applying for: ${item.title} at ${item.company}`;
                }
            } catch (e) {
                // Ignore if lookup fails
            }
        }

        if (forgotBtn && forgotModal) {
            forgotBtn.addEventListener("click", function () {
                forgotModal.classList.remove("hidden");
                var emailField = document.getElementById("forgotEmail");
                if (emailField) emailField.focus();
            });

            if (forgotClose) {
                forgotClose.addEventListener("click", function () {
                    forgotModal.classList.add("hidden");
                });
            }

            forgotModal.addEventListener("click", function (event) {
                if (event.target === forgotModal) {
                    forgotModal.classList.add("hidden");
                }
            });

            document.addEventListener("keydown", function (event) {
                if (event.key === "Escape" && !forgotModal.classList.contains("hidden")) {
                    forgotModal.classList.add("hidden");
                }
            });
        }

        if (forgotForm) {
            forgotForm.addEventListener("submit", function (event) {
                event.preventDefault();
                var resetEmail = document.getElementById("forgotEmail").value.trim();
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail)) {
                    UI.showBannerMessage(forgotFeedback, "danger", "Please enter a valid registered email address.");
                    return;
                }
                UI.showBannerMessage(
                    forgotFeedback,
                    "warning",
                    "Password reset requires a backend authentication & email service, which is not implemented yet."
                );
            });
        }

        form.addEventListener("submit", function (event) {
            event.preventDefault();
            var email = document.getElementById("signinEmail").value.trim();
            var password = document.getElementById("signinPassword").value;

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                UI.showBannerMessage(feedback, "danger", "Please enter a valid registered email address.");
                return;
            }
            if (!password) {
                UI.showBannerMessage(feedback, "danger", "Please enter your password.");
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = "Checking authentication...";

            setTimeout(function () {
                submitBtn.disabled = false;
                submitBtn.textContent = "Sign In →";
                UI.showBannerMessage(
                    feedback,
                    "warning",
                    "Authentication API unavailable: Backend sign-in endpoint (POST /api/auth/login) is not implemented yet. Credentials were not stored or transmitted."
                );
            }, 350);
        });
    }

    /* ==================== 7. STUDENT DASHBOARD ==================== */
    async function initDashboardPage() {
        var root = document.getElementById("dashboardRoot");
        if (!root) {
            return;
        }

        var pendingBox = document.getElementById("dashboardPendingInternship");
        var selectedId = Data.getSelectedInternshipId();

        if (pendingBox && selectedId && /^[1-9]\d*$/.test(selectedId)) {
            try {
                var item = await Data.fetchInternshipById(selectedId);
                pendingBox.innerHTML = `
                    <div class="alert alert-info" style="margin-bottom: 12px;">
                        <span>Selected internship awaiting submission (not yet saved to backend):</span>
                    </div>
                `;
                pendingBox.appendChild(UI.createInternshipCard(item));
            } catch (e) {
                // Ignore if invalid/missing
            }
        }
    }

    /* ==================== 8. EDIT PROFILE & PREFERENCES ==================== */
    function initProfilePage() {
        var form = document.getElementById("profileForm");
        if (!form) {
            return;
        }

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

        form.addEventListener("submit", function (event) {
            event.preventDefault();

            var fullName = document.getElementById("profileName").value.trim();
            var phone = document.getElementById("profilePhone").value.trim();
            var college = document.getElementById("profileCollege").value.trim();
            var department = document.getElementById("profileDepartment").value.trim();
            var year = document.getElementById("profileYear").value;
            var duration = document.getElementById("profileDuration").value;
            var selectedDomains = form.querySelectorAll('input[name="interestedDomains"]:checked');

            if (!fullName || !college || !department || !year || !duration) {
                UI.showBannerMessage(feedback, "danger", "Please complete all required profile and preference fields.");
                return;
            }
            if (!/^[+\d\s-]{10,15}$/.test(phone)) {
                UI.showBannerMessage(feedback, "danger", "Please enter a valid 10–15 digit phone number.");
                return;
            }
            if (selectedDomains.length === 0) {
                UI.showBannerMessage(feedback, "danger", "Please select at least one interested internship domain.");
                return;
            }

            UI.showBannerMessage(
                feedback,
                "warning",
                "Changes not saved: Backend student profile & preferences API (PUT /api/profile) is not implemented yet. Existing internship durations in the database remain unchanged."
            );
        });

        if (cancelBtn) {
            cancelBtn.addEventListener("click", function () {
                form.reset();
                UI.showBannerMessage(feedback, "info", "Form changes discarded.");
            });
        }
    }

    /* ==================== 9. CONTACT PAGE ==================== */
    function initContactPage() {
        var form = document.getElementById("contactForm");
        if (!form) {
            return;
        }

        var feedback = document.getElementById("contactFeedback");

        form.addEventListener("submit", function (event) {
            event.preventDefault();
            var name = document.getElementById("contactName").value.trim();
            var email = document.getElementById("contactEmail").value.trim();
            var subject = document.getElementById("contactSubject").value.trim();
            var message = document.getElementById("contactMessage").value.trim();

            if (!name || !subject || !message) {
                UI.showBannerMessage(feedback, "danger", "Please fill in your name, subject, and message.");
                return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                UI.showBannerMessage(feedback, "danger", "Please enter a valid email address.");
                return;
            }

            // Do not fake submission confirmation without a backend endpoint
            UI.showBannerMessage(
                feedback,
                "warning",
                "Message not sent: Backend contact submission endpoint (POST /api/contact) is not available yet. No submission confirmation was fabricated."
            );
        });
    }

    function escapeHtml(text) {
        return String(text == null ? "" : text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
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
