(function (global) {
    "use strict";

    var metaApi = document.querySelector('meta[name="api-base-url"]');
    var host = (global.location && global.location.hostname) || "";
    var port = (global.location && global.location.port) || "";
    var isLocal = host === "localhost" || host === "127.0.0.1";

    var API_ORIGIN =
        (metaApi && metaApi.getAttribute("content")) ||
        (isLocal && port === "3001"
            ? "http://localhost:3000"
            : isLocal
                ? ""
                : "https://internspace-pf2l.onrender.com");

    var API_BASE = `${API_ORIGIN}/api/internships`;
    var SELECTED_INTERNSHIP_KEY = "internspace-selected-internship-id";
    var AUTH_TOKEN_KEY = "internspace-auth-token";
    var AUTH_USER_KEY = "internspace-auth-user";

    var ALL_DOMAINS = [
        "UI/UX Design",
        "Frontend Development",
        "Backend Development",
        "Full Stack Development",
        "Java Development",
        "Python Development",
        "Data Science",
        "Artificial Intelligence",
        "Machine Learning",
        "Generative AI",
        "Cybersecurity",
        "Cloud Computing",
        "DSA"
    ];

    var DURATION_PREFERENCE_OPTIONS = [
        { days: 15, label: "15 Days" },
        { days: 30, label: "30 Days" },
        { days: 45, label: "45 Days" },
        { days: 60, label: "60 Days" }
    ];

    var DOMAIN_ALIASES = {
        "ui/ux": "UI/UX Design",
        "ui/ux design": "UI/UX Design",
        "frontend": "Frontend Development",
        "frontend development": "Frontend Development",
        "backend": "Backend Development",
        "backend development": "Backend Development",
        "full stack": "Full Stack Development",
        "full stack development": "Full Stack Development",
        "java": "Java Development",
        "java development": "Java Development",
        "python": "Python Development",
        "python development": "Python Development",
        "data science": "Data Science",
        "artificial intelligence": "Artificial Intelligence",
        "ai": "Artificial Intelligence",
        "machine learning": "Machine Learning",
        "ml": "Machine Learning",
        "generative ai": "Generative AI",
        "cybersecurity": "Cybersecurity",
        "cloud computing": "Cloud Computing",
        "dsa": "DSA",
        "data structures & algorithms": "DSA"
    };

    var DOMAIN_CATALOG = {
        "UI/UX Design": {
            icon: "palette",
            summary: "Craft user flows, wireframes, design systems, and interactive prototypes.",
            skills: ["User Research", "Wireframing", "Interactive Prototyping", "Visual Hierarchy", "Usability Testing"],
            languages: ["Design Tokens (JSON)", "HTML5 Fundamentals", "CSS3 Layout Concepts"],
            tools: ["Figma", "FigJam", "Adobe XD", "Miro", "Browser DevTools"],
            learningOutcomes: [
                "Translate user problems into clear information architecture.",
                "Design accessible, high-contrast UI components for desktop and mobile.",
                "Build clickable prototypes ready for developer handoff."
            ],
            eligibility: [
                "Interest in product design, typography, and user experience.",
                "Basic familiarity with Figma or visual design tools."
            ],
            expectedOutcomes: [
                "Portfolio-ready UI/UX case study.",
                "Strong command of component-based design systems.",
                "Experience collaborating with frontend engineers."
            ]
        },
        "Frontend Development": {
            icon: "layout",
            summary: "Build responsive, accessible web interfaces with modern HTML, CSS, and JavaScript.",
            skills: ["Responsive Web Design", "DOM Manipulation", "REST API Integration", "Accessibility (a11y)", "State Handling"],
            languages: ["HTML5", "CSS3", "JavaScript (ES6+)"],
            tools: ["VS Code", "Git", "GitHub", "Browser Developer Tools", "npm"],
            learningOutcomes: [
                "Build semantic, mobile-first layouts using Flexbox and CSS Grid.",
                "Consume REST APIs cleanly with loading, empty, and error states.",
                "Write modular, maintainable client-side JavaScript."
            ],
            eligibility: [
                "Foundational knowledge of HTML, CSS, and JavaScript.",
                "Familiarity with Git version control and browser debugging."
            ],
            expectedOutcomes: [
                "Practical frontend development experience.",
                "Understanding of responsive design and UI performance.",
                "Completion of a production-style web interface project."
            ]
        },
        "Backend Development": {
            icon: "server",
            summary: "Design RESTful APIs, validation middleware, and relational database integrations.",
            skills: ["REST API Design", "Input Validation", "Parameterized SQL", "Error Handling", "Server Architecture"],
            languages: ["JavaScript (Node.js)", "SQL (PostgreSQL)"],
            tools: ["Node.js", "Express.js", "PostgreSQL", "Postman", "Git & GitHub"],
            learningOutcomes: [
                "Architect clean route, middleware, and database layers.",
                "Prevent SQL injection with parameterized queries.",
                "Design consistent JSON responses and HTTP status codes."
            ],
            eligibility: [
                "Basic understanding of JavaScript and HTTP methods.",
                "Interest in server-side logic and relational databases."
            ],
            expectedOutcomes: [
                "Hands-on backend engineering and API design experience.",
                "Confidence working with SQL databases and testing tools.",
                "Deployment-ready backend service architecture."
            ]
        },
        "Full Stack Development": {
            icon: "layers",
            summary: "Connect modern frontend interfaces with scalable backend APIs and SQL databases.",
            skills: ["Frontend UI Engineering", "REST API Development", "Database Modeling", "End-to-End Debugging"],
            languages: ["HTML5", "CSS3", "JavaScript (ES6+)", "SQL"],
            tools: ["VS Code", "Node.js", "Express.js", "PostgreSQL", "Git & Postman"],
            learningOutcomes: [
                "Bridge client-side UI components with persistent server APIs.",
                "Manage application state, validation, and data consistency across tiers."
            ],
            eligibility: ["Working familiarity with HTML/CSS/JavaScript and basic backend concepts."],
            expectedOutcomes: ["End-to-end software development workflow mastery.", "Completed full-stack portfolio project."]
        },
        "Java Development": {
            icon: "coffee",
            summary: "Build robust object-oriented applications and enterprise backend services in Java.",
            skills: ["Object-Oriented Programming", "Collections Framework", "JDBC & SQL", "Exception Handling"],
            languages: ["Java (JDK 17+)", "SQL"],
            tools: ["IntelliJ IDEA / VS Code", "Maven / Gradle", "Spring Boot", "Postman", "Git"],
            learningOutcomes: ["Apply clean OOP principles and layered Java architecture.", "Connect Java apps safely to SQL."],
            eligibility: ["Core Java syntax and OOP fundamentals."],
            expectedOutcomes: ["Enterprise Java development practices.", "Confidence building backend Java services."]
        },
        "Python Development": {
            icon: "terminal",
            summary: "Write clean Python backend modules, automation scripts, and web APIs.",
            skills: ["Python OOP", "REST API Development", "Scripting & Automation", "Data Handling"],
            languages: ["Python 3", "SQL"],
            tools: ["VS Code / PyCharm", "Django / Flask / FastAPI", "pip & venv", "Git"],
            learningOutcomes: ["Structure modular Python packages.", "Build clean REST endpoints and data utilities."],
            eligibility: ["Comfort with Python syntax, functions, and basic data structures."],
            expectedOutcomes: ["Practical Python engineering workflow.", "Maintainable Python backend applications."]
        },
        "Data Science": {
            icon: "chart",
            summary: "Analyze structured datasets, build visual insights, and prepare predictive models.",
            skills: ["Exploratory Data Analysis", "Data Cleaning", "Statistical Reasoning", "Data Visualization"],
            languages: ["Python", "SQL"],
            tools: ["Jupyter Notebook", "Pandas", "NumPy", "Matplotlib / Seaborn", "Scikit-learn"],
            learningOutcomes: ["Clean and transform raw datasets.", "Communicate trends with reproducible notebooks."],
            eligibility: ["Basic Python programming and foundational statistics/math."],
            expectedOutcomes: ["Real-world analytical storytelling experience.", "Portfolio-ready data science notebook."]
        },
        "Artificial Intelligence": {
            icon: "cpu",
            summary: "Explore machine learning foundations, neural networks, and intelligent problem-solving.",
            skills: ["Machine Learning Concepts", "Model Evaluation", "Feature Engineering", "Algorithmic Thinking"],
            languages: ["Python"],
            tools: ["Jupyter Notebook", "NumPy", "Scikit-learn", "PyTorch / TensorFlow", "Git"],
            learningOutcomes: ["Understand supervised and unsupervised learning workflows.", "Evaluate model metrics cleanly."],
            eligibility: ["Python basics and interest in mathematics and machine learning."],
            expectedOutcomes: ["Strong grasp of ML experimentation lifecycle.", "Practical applied AI prototype."]
        },
        "Machine Learning": {
            icon: "cpu",
            summary: "Train, tune, and deploy predictive machine learning models on real datasets.",
            skills: ["Feature Pipelines", "Cross-Validation", "Hyperparameter Tuning", "Model Serving"],
            languages: ["Python", "SQL"],
            tools: ["Scikit-learn", "Jupyter Notebook", "FastAPI", "Git"],
            learningOutcomes: ["Build leakage-free ML pipelines.", "Serve tuned models via REST endpoints."],
            eligibility: ["Python fundamentals and linear algebra / statistics basics."],
            expectedOutcomes: ["End-to-end ML modeling and serving experience."]
        },
        "Generative AI": {
            icon: "sparkles",
            summary: "Build LLM workflows, structured prompt pipelines, and Retrieval-Augmented Generation.",
            skills: ["Prompt Engineering", "RAG Pipelines", "Vector Embeddings", "Evaluation & Guardrails"],
            languages: ["Python", "JavaScript"],
            tools: ["LLM APIs", "LangChain / LlamaIndex", "Vector Databases", "Postman", "Git"],
            learningOutcomes: ["Design grounded LLM prompts.", "Implement document chunking and RAG retrieval."],
            eligibility: ["Familiarity with Python or JavaScript and working with REST APIs."],
            expectedOutcomes: ["Hands-on experience building practical GenAI applications."]
        },
        "Cybersecurity": {
            icon: "shield",
            summary: "Practice vulnerability assessment, network analysis, and secure system hardening.",
            skills: ["Network Security", "Linux Hardening", "OWASP Top 10", "Vulnerability Scanning"],
            languages: ["Bash", "Python Basics", "SQL Security Concepts"],
            tools: ["Linux CLI", "Wireshark", "Nmap", "OWASP ZAP", "Browser DevTools"],
            learningOutcomes: ["Identify common web vulnerabilities.", "Recommend remediation controls."],
            eligibility: ["Interest in computer networks, Linux basics, and web security."],
            expectedOutcomes: ["Practical defensive security mindset and auditing experience."]
        },
        "Cloud Computing": {
            icon: "cloud",
            summary: "Deploy containerized applications and manage cloud infrastructure workflows.",
            skills: ["Cloud Fundamentals", "Containerization", "CI/CD Pipelines", "Linux Administration"],
            languages: ["Bash / Shell Scripting", "YAML"],
            tools: ["Docker", "AWS / Azure Fundamentals", "GitHub Actions", "Linux CLI"],
            learningOutcomes: ["Package apps inside Docker containers.", "Manage cloud deployment pipelines."],
            eligibility: ["Basic familiarity with command-line tools and Git."],
            expectedOutcomes: ["Practical DevOps and cloud deployment literacy."]
        },
        "DSA": {
            icon: "code",
            summary: "Master core data structures, algorithmic complexity, and problem-solving patterns.",
            skills: ["Time & Space Complexity", "Arrays & Strings", "Trees & Graphs", "Dynamic Programming"],
            languages: ["Java", "C++", "Python"],
            tools: ["VS Code", "Git", "GitHub", "Debugging & Profiling Tools"],
            learningOutcomes: ["Analyze Big-O complexity.", "Apply core algorithmic patterns."],
            eligibility: ["Proficiency in at least one programming language (Java, Python, or C++)."],
            expectedOutcomes: ["Strong technical interview and problem-solving foundation."]
        }
    };

    function normalizeDomain(rawDomain) {
        if (!rawDomain || typeof rawDomain !== "string") return "Other";
        var key = rawDomain.trim().toLowerCase();
        return DOMAIN_ALIASES[key] || rawDomain.trim();
    }

    function getDomainProfile(rawDomain) {
        var normalized = normalizeDomain(rawDomain);
        return (
            DOMAIN_CATALOG[normalized] || {
                icon: "briefcase",
                summary: "Gain practical, mentor-guided experience working on real technical deliverables.",
                skills: ["Problem Solving", "Version Control", "Technical Documentation"],
                languages: ["Based on domain stack"],
                tools: ["VS Code", "Git", "GitHub"],
                learningOutcomes: ["Apply foundational concepts to real-world deliverables."],
                eligibility: ["Foundational interest in the internship domain."],
                expectedOutcomes: ["Hands-on practical experience and completed project work."]
            }
        );
    }

    function parseDurationDays(durationStr) {
        if (typeof durationStr === "number" && Number.isFinite(durationStr)) return durationStr;
        if (!durationStr || typeof durationStr !== "string") return null;
        var text = durationStr.trim().toLowerCase();
        var match = text.match(/(\d+(?:\.\d+)?)\s*(day|days|week|weeks|month|months|year|years)/);
        if (!match) {
            var numOnly = Number(text);
            return Number.isFinite(numOnly) && numOnly > 0 ? numOnly : null;
        }
        var value = Number(match[1]);
        var unit = match[2];
        if (unit.startsWith("day")) return Math.round(value);
        if (unit.startsWith("week")) return Math.round(value * 7);
        if (unit.startsWith("month")) return Math.round(value * 30);
        if (unit.startsWith("year")) return Math.round(value * 365);
        return null;
    }

    function formatStipend(amount) {
        if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return "Not specified";
        var num = Number(amount);
        if (num === 0) return "Unpaid (₹0)";
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0
        }).format(num);
    }

    function formatDate(isoString) {
        if (!isoString) return "Not provided";
        var parsed = new Date(isoString);
        if (Number.isNaN(parsed.getTime())) return "Not provided";
        return parsed.toLocaleDateString("en-IN", {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    }

    function getToken() {
        try {
            return localStorage.getItem(AUTH_TOKEN_KEY) || null;
        } catch {
            return null;
        }
    }

    function getStoredUser() {
        try {
            var raw = localStorage.getItem(AUTH_USER_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }

    function setSession(token, user) {
        try {
            if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
            if (user) localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
        } catch {
            // Ignore storage restrictions
        }
    }

    function clearSession() {
        try {
            localStorage.removeItem(AUTH_TOKEN_KEY);
            localStorage.removeItem(AUTH_USER_KEY);
            sessionStorage.removeItem(SELECTED_INTERNSHIP_KEY);
        } catch {
            // Ignore storage restrictions
        }
    }

    async function apiRequest(endpointPath, options) {
        var opts = options || {};
        var headers = Object.assign({}, opts.headers || {});
        var token = getToken();

        if (token && !headers.Authorization) {
            headers.Authorization = `Bearer ${token}`;
        }
        if (opts.body && !(opts.body instanceof FormData) && !headers["Content-Type"]) {
            headers["Content-Type"] = "application/json";
        }

        var response = await fetch(`${API_ORIGIN}${endpointPath}`, {
            method: opts.method || "GET",
            headers,
            body:
                opts.body && typeof opts.body !== "string" && !(opts.body instanceof FormData)
                    ? JSON.stringify(opts.body)
                    : opts.body
        });

        var payload = null;
        try {
            payload = await response.json();
        } catch {
            payload = { success: false, message: `Server returned status ${response.status}` };
        }

        if (response.status === 401 && !opts.skipAuthClear) {
            clearSession();
        }

        if (!response.ok || !payload.success) {
            var err = new Error(payload.message || `Request failed (${response.status})`);
            err.status = response.status;
            throw err;
        }

        return payload;
    }

    async function downloadProtectedPdf(endpointPath, fallbackFilename) {
        var token = getToken();
        if (!token) {
            throw new Error("Please sign in to download this document.");
        }

        var response = await fetch(`${API_ORIGIN}${endpointPath}`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!response.ok) {
            var msg = `Download failed (${response.status})`;
            try {
                var errJson = await response.json();
                if (errJson && errJson.message) msg = errJson.message;
            } catch {
                // Ignore parse error
            }
            throw new Error(msg);
        }

        var blob = await response.blob();
        var disposition = response.headers.get("Content-Disposition") || "";
        var match = disposition.match(/filename="?([^"]+)"?/i);
        var filename = match ? match[1] : fallbackFilename;

        var blobUrl = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = blobUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () {
            URL.revokeObjectURL(blobUrl);
        }, 5000);
    }

    async function fetchAllInternships(page, limit, filters) {
        var params = new URLSearchParams();
        params.set("page", String(page || 1));
        params.set("limit", String(limit || 100));
        if (filters) {
            Object.entries(filters).forEach(function ([k, v]) {
                if (v !== undefined && v !== null && v !== "" && v !== "all") {
                    params.set(k, String(v));
                }
            });
        }
        var res = await apiRequest(`/api/internships?${params.toString()}`, { skipAuthClear: true });
        return res.data;
    }

    async function fetchInternshipById(id) {
        var res = await apiRequest(`/api/internships/${encodeURIComponent(id)}`, { skipAuthClear: true });
        return res.data;
    }

    function saveSelectedInternshipId(id) {
        try {
            if (id) sessionStorage.setItem(SELECTED_INTERNSHIP_KEY, String(id));
        } catch {
            // Ignore
        }
    }

    function getSelectedInternshipId() {
        var params = new URLSearchParams(global.location.search);
        var fromQuery = params.get("internshipId") || params.get("id");
        if (fromQuery) {
            saveSelectedInternshipId(fromQuery);
            return fromQuery;
        }
        try {
            return sessionStorage.getItem(SELECTED_INTERNSHIP_KEY);
        } catch {
            return null;
        }
    }

    function clearSelectedInternshipId() {
        try {
            sessionStorage.removeItem(SELECTED_INTERNSHIP_KEY);
        } catch {
            // Ignore
        }
    }

    global.InternSpaceData = {
        API_ORIGIN: API_ORIGIN,
        API_BASE: API_BASE,
        ALL_DOMAINS: ALL_DOMAINS,
        DURATION_PREFERENCE_OPTIONS: DURATION_PREFERENCE_OPTIONS,
        DOMAIN_CATALOG: DOMAIN_CATALOG,
        normalizeDomain: normalizeDomain,
        getDomainProfile: getDomainProfile,
        parseDurationDays: parseDurationDays,
        formatStipend: formatStipend,
        formatDate: formatDate,
        getToken: getToken,
        getStoredUser: getStoredUser,
        setSession: setSession,
        clearSession: clearSession,
        apiRequest: apiRequest,
        downloadProtectedPdf: downloadProtectedPdf,
        fetchAllInternships: fetchAllInternships,
        fetchInternshipById: fetchInternshipById,
        saveSelectedInternshipId: saveSelectedInternshipId,
        getSelectedInternshipId: getSelectedInternshipId,
        clearSelectedInternshipId: clearSelectedInternshipId
    };
})(window);
