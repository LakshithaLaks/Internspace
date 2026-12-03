(function (global) {
    "use strict";

    var THEME_KEY = "internspace-theme";

    var ICONS = {
        sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
        moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
        menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>',
        close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
        building: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg>',
        clock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
        pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
        palette: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>',
        layout: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>',
        server: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/></svg>',
        layers: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/></svg>',
        coffee: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/></svg>',
        terminal: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/></svg>',
        chart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>',
        cpu: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/></svg>',
        sparkles: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>',
        shield: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>',
        cloud: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>',
        code: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
        briefcase: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>'
    };

    function getIconSvg(name) {
        return ICONS[name] || ICONS.briefcase;
    }

    function getCurrentTheme() {
        return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    }

    function applyTheme(theme) {
        var resolved = theme === "dark" ? "dark" : "light";
        document.documentElement.setAttribute("data-theme", resolved);
        try {
            localStorage.setItem(THEME_KEY, resolved);
        } catch {
            // Ignore
        }

        var toggleBtn = document.getElementById("themeToggle");
        if (toggleBtn) {
            var isDark = resolved === "dark";
            toggleBtn.innerHTML =
                (isDark ? ICONS.sun : ICONS.moon) +
                `<span>${isDark ? "Light" : "Dark"}</span>`;
            toggleBtn.setAttribute(
                "aria-label",
                isDark ? "Switch to Light Mode" : "Switch to Dark Mode"
            );
            toggleBtn.setAttribute("aria-pressed", String(isDark));
        }
    }

    function initThemeToggle() {
        applyTheme(getCurrentTheme());
        var toggleBtn = document.getElementById("themeToggle");
        if (!toggleBtn) return;
        toggleBtn.addEventListener("click", function () {
            applyTheme(getCurrentTheme() === "dark" ? "light" : "dark");
        });
    }

    function initMobileNav() {
        var toggle = document.getElementById("mobileMenuToggle");
        var collapse = document.getElementById("navCollapse");
        if (!toggle || !collapse) return;

        function setMenuOpen(isOpen) {
            collapse.classList.toggle("is-open", isOpen);
            toggle.setAttribute("aria-expanded", String(isOpen));
            toggle.innerHTML = isOpen ? ICONS.close : ICONS.menu;
        }

        setMenuOpen(false);
        toggle.addEventListener("click", function () {
            setMenuOpen(!collapse.classList.contains("is-open"));
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && collapse.classList.contains("is-open")) {
                setMenuOpen(false);
                toggle.focus();
            }
        });
    }

    function renderNavbarUser(user) {
        var guestActions = document.getElementById("guestAuthActions");
        var profileMenu = document.getElementById("profileMenu");
        var profileTrigger = document.getElementById("profileTrigger");
        var profileDropdown = document.getElementById("profileDropdown");

        var isAuth = Boolean(user && global.InternSpaceData.getToken());

        if (guestActions) guestActions.classList.toggle("hidden", isAuth);
        if (profileMenu) profileMenu.classList.toggle("hidden", !isAuth);

        if (isAuth && profileTrigger && profileDropdown) {
            var firstName = (user.full_name || "Account").split(" ")[0];
            profileTrigger.innerHTML = `<span>${escapeText(firstName)} ▾</span>`;

            // Ensure Admin Panel link appears inside dropdown for admins only
            var existingAdminLink = profileDropdown.querySelector('a[href="admin.html"]');
            if (user.role === "admin" && !existingAdminLink) {
                var adminLink = document.createElement("a");
                adminLink.href = "admin.html";
                adminLink.setAttribute("role", "menuitem");
                adminLink.textContent = "Admin Panel";
                profileDropdown.insertBefore(adminLink, profileDropdown.firstChild);
            } else if (user.role !== "admin" && existingAdminLink) {
                existingAdminLink.remove();
            }
        }
    }

    async function initAuthNavbarState() {
        var Data = global.InternSpaceData;
        var profileTrigger = document.getElementById("profileTrigger");
        var profileDropdown = document.getElementById("profileDropdown");
        var logoutBtn = document.getElementById("logoutBtn");

        if (profileTrigger && profileDropdown) {
            profileTrigger.addEventListener("click", function () {
                var expanded = profileTrigger.getAttribute("aria-expanded") === "true";
                profileTrigger.setAttribute("aria-expanded", String(!expanded));
                profileDropdown.classList.toggle("hidden", expanded);
            });

            document.addEventListener("click", function (event) {
                if (!profileTrigger.contains(event.target) && !profileDropdown.contains(event.target)) {
                    profileTrigger.setAttribute("aria-expanded", "false");
                    profileDropdown.classList.add("hidden");
                }
            });
        }

        if (logoutBtn) {
            logoutBtn.addEventListener("click", async function () {
                try {
                    await Data.apiRequest("/api/auth/logout", { method: "POST" });
                } catch {
                    // Proceed clearing local session even if token already expired
                }
                Data.clearSession();
                renderNavbarUser(null);
                global.location.href = "signin.html";
            });
        }

        var storedUser = Data.getStoredUser();
        if (Data.getToken() && storedUser) {
            renderNavbarUser(storedUser);
            try {
                var meRes = await Data.apiRequest("/api/auth/me");
                Data.setSession(Data.getToken(), meRes.data);
                renderNavbarUser(meRes.data);
            } catch {
                Data.clearSession();
                renderNavbarUser(null);
            }
        } else {
            renderNavbarUser(null);
        }
    }

    function initScrollReveal() {
        var elements = document.querySelectorAll("[data-reveal]");
        if (!elements.length) return;
        if (!("IntersectionObserver" in global)) {
            elements.forEach(function (el) {
                el.classList.add("is-visible");
            });
            return;
        }
        var observer = new IntersectionObserver(
            function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.08 }
        );
        elements.forEach(function (el) {
            observer.observe(el);
        });
    }

    function animateCounter(el, target) {
        if (!el || typeof target !== "number" || !Number.isFinite(target)) return;
        var reduceMotion =
            global.matchMedia &&
            global.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduceMotion || target <= 0) {
            el.textContent = String(target);
            return;
        }
        var start = 0;
        var duration = 600;
        var startTime = performance.now();
        function step(now) {
            var progress = Math.min((now - startTime) / duration, 1);
            el.textContent = String(Math.round(start + (target - start) * progress));
            if (progress < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }

    function navigateToApply(internshipId) {
        var Data = global.InternSpaceData;
        Data.saveSelectedInternshipId(internshipId);
        if (Data.getToken()) {
            global.location.href = `apply.html?internshipId=${encodeURIComponent(internshipId)}`;
        } else {
            global.location.href = `signin.html?internshipId=${encodeURIComponent(internshipId)}`;
        }
    }

    function createInternshipCard(item, options) {
        var opts = options || {};
        var dataApi = global.InternSpaceData;
        var card = document.createElement("article");
        card.className = "internship-card";

        var top = document.createElement("div");
        top.className = "internship-card-top";

        var domainBadge = document.createElement("span");
        domainBadge.className = "domain-pill";
        domainBadge.textContent = item.domain || "Domain not provided";

        var typeBadge = document.createElement("span");
        typeBadge.className = "mode-pill";
        var internType = item.internship_type || "Remote";
        typeBadge.textContent = internType;

        top.append(domainBadge, typeBadge);

        var title = document.createElement("h3");
        title.textContent = item.title || "Untitled Internship";

        var company = document.createElement("div");
        company.className = "company-line";
        company.innerHTML = ICONS.building;
        var companyText = document.createElement("span");
        companyText.textContent = item.company || "Organization not specified";
        company.appendChild(companyText);

        var desc = document.createElement("p");
        desc.className = "card-desc";
        desc.textContent = item.description || "Description has not been provided in this listing.";

        var metaRow = document.createElement("div");
        metaRow.className = "card-meta-row";

        var durationTag = document.createElement("span");
        durationTag.className = "meta-tag";
        durationTag.innerHTML = ICONS.clock;
        var durText = document.createElement("span");
        durText.textContent = item.duration || `${item.duration_days || 30} Days`;
        durationTag.appendChild(durText);

        var locTag = document.createElement("span");
        locTag.className = "meta-tag";
        locTag.innerHTML = ICONS.pin;
        var locText = document.createElement("span");
        locText.textContent = item.location || internType;
        locTag.appendChild(locText);

        var stipendTag = document.createElement("span");
        stipendTag.className = "meta-tag stipend";
        stipendTag.textContent = `${dataApi.formatStipend(item.stipend)} / month`;

        metaRow.append(durationTag, locTag, stipendTag);

        if (item.is_available === false) {
            var unavailTag = document.createElement("span");
            unavailTag.className = "status-badge status-rejected";
            unavailTag.textContent = "Currently Unavailable";
            metaRow.appendChild(unavailTag);
        }

        var actions = document.createElement("div");
        actions.className = "internship-card-actions";

        var infoLink = document.createElement("a");
        infoLink.className = "btn btn-outline btn-sm";
        infoLink.href = `internship-details.html?id=${encodeURIComponent(item.id)}`;
        infoLink.textContent = "More Information";

        var applyBtn = document.createElement("button");
        applyBtn.type = "button";
        applyBtn.className = "btn btn-primary btn-sm";
        if (item.is_available === false) {
            applyBtn.disabled = true;
            applyBtn.textContent = "Closed";
        } else {
            applyBtn.textContent = opts.applyLabel || "Apply Now";
            applyBtn.addEventListener("click", function () {
                if (typeof opts.onSelectApply === "function") {
                    opts.onSelectApply(item);
                } else {
                    navigateToApply(item.id);
                }
            });
        }

        actions.append(infoLink, applyBtn);
        card.append(top, title, company, desc, metaRow, actions);
        return card;
    }

    function renderLoadingSkeletons(container, count) {
        if (!container) return;
        container.replaceChildren();
        for (var i = 0; i < (count || 3); i++) {
            var skel = document.createElement("div");
            skel.className = "skeleton-card";
            skel.setAttribute("aria-hidden", "true");
            skel.innerHTML =
                '<div class="skeleton-line w-40"></div>' +
                '<div class="skeleton-line w-75"></div>' +
                '<div class="skeleton-line w-60"></div>' +
                '<div class="skeleton-line w-90"></div>' +
                '<div class="skeleton-line w-60"></div>';
            container.appendChild(skel);
        }
    }

    function renderStateBox(container, options) {
        if (!container) return;
        container.replaceChildren();
        var box = document.createElement("div");
        box.className = "state-box";

        var heading = document.createElement("h3");
        heading.textContent = options.title;

        var desc = document.createElement("p");
        desc.textContent = options.message;

        box.append(heading, desc);

        if (options.actionLabel && typeof options.onAction === "function") {
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn btn-primary btn-sm";
            btn.textContent = options.actionLabel;
            btn.addEventListener("click", options.onAction);
            box.appendChild(btn);
        }

        container.appendChild(box);
    }

    function showBannerMessage(container, type, text) {
        if (!container) return;
        container.className = `alert alert-${type}`;
        container.textContent = text;
        container.classList.remove("hidden");
    }

    function confirmDialog(title, message, confirmLabel) {
        return new Promise(function (resolve) {
            var backdrop = document.createElement("div");
            backdrop.className = "modal-backdrop";
            backdrop.setAttribute("role", "dialog");
            backdrop.setAttribute("aria-modal", "true");

            backdrop.innerHTML = `
                <div class="modal-panel">
                    <div class="modal-header">
                        <h2 style="font-size: 1.15rem;">${escapeText(title)}</h2>
                        <button type="button" class="modal-close" aria-label="Close">✕</button>
                    </div>
                    <p style="color: var(--text-secondary); font-size: 0.92rem;">${escapeText(message)}</p>
                    <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px;">
                        <button type="button" class="btn btn-outline btn-sm" data-cancel>Cancel</button>
                        <button type="button" class="btn btn-primary btn-sm" data-confirm>${escapeText(confirmLabel || "Confirm")}</button>
                    </div>
                </div>
            `;

            function cleanup(result) {
                backdrop.remove();
                document.removeEventListener("keydown", onKey);
                resolve(result);
            }

            function onKey(e) {
                if (e.key === "Escape") cleanup(false);
            }

            backdrop.querySelector(".modal-close").addEventListener("click", function () { cleanup(false); });
            backdrop.querySelector("[data-cancel]").addEventListener("click", function () { cleanup(false); });
            backdrop.querySelector("[data-confirm]").addEventListener("click", function () { cleanup(true); });
            backdrop.addEventListener("click", function (e) {
                if (e.target === backdrop) cleanup(false);
            });
            document.addEventListener("keydown", onKey);
            document.body.appendChild(backdrop);
        });
    }

    function escapeText(str) {
        return String(str == null ? "" : str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    document.addEventListener("DOMContentLoaded", function () {
        initThemeToggle();
        initMobileNav();
        initAuthNavbarState();
        initScrollReveal();
    });

    global.InternSpaceUI = {
        getIconSvg: getIconSvg,
        animateCounter: animateCounter,
        navigateToApply: navigateToApply,
        renderNavbarUser: renderNavbarUser,
        createInternshipCard: createInternshipCard,
        renderLoadingSkeletons: renderLoadingSkeletons,
        renderStateBox: renderStateBox,
        showBannerMessage: showBannerMessage,
        confirmDialog: confirmDialog
    };
})(window);
