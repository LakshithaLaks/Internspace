(function (global) {
    "use strict";

   var API_BASE = "https://internspace-pf2l.onrender.com/api/internships";
    var SELECTED_INTERNSHIP_KEY = "internspace-selected-internship-id";

    var ALL_DOMAINS = [
        "UI/UX Design",
        "Frontend Development",
        "Backend Development",
        "Full Stack Development",
        "Java",
        "Python",
        "Data Science",
        "Artificial Intelligence",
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
        "java": "Java",
        "java development": "Java",
        "python": "Python",
        "python development": "Python",
        "data science": "Data Science",
        "artificial intelligence": "Artificial Intelligence",
        "ai": "Artificial Intelligence",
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
            tasks: [
                "Conduct heuristic audits and map user journeys.",
                "Create responsive low-fidelity wireframes and high-fidelity mockups.",
                "Maintain reusable typography, color, and spacing component libraries."
            ],
            projects: [
                "End-to-end responsive web product redesign in Figma.",
                "Reusable multi-theme design system and interactive prototype."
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
            tasks: [
                "Create responsive web pages and reusable UI components.",
                "Develop interactive search, filtering, and form validation flows.",
                "Implement accessible navigation bars and light/dark theme systems."
            ],
            projects: [
                "Interactive multi-page web platform connected to REST endpoints.",
                "Responsive component library with keyboard accessibility."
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
            tasks: [
                "Build CRUD REST API endpoints with pagination and filtering.",
                "Implement request validation and centralized error middleware.",
                "Write automated API integration tests and Postman collections."
            ],
            projects: [
                "Production-ready Express + PostgreSQL REST API service.",
                "Automated endpoint test suite verifying persistence and error paths."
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
            tasks: [
                "Develop responsive multi-page UI views and interactive forms.",
                "Build and integrate RESTful backend endpoints with PostgreSQL."
            ],
            projects: [
                "Full-stack web application with persistent CRUD workflows."
            ],
            eligibility: [
                "Working familiarity with HTML/CSS/JavaScript and basic backend concepts."
            ],
            expectedOutcomes: [
                "End-to-end software development workflow mastery.",
                "Completed full-stack portfolio project."
            ]
        },
        "Java": {
            icon: "coffee",
            summary: "Build robust object-oriented applications and enterprise backend services in Java.",
            skills: ["Object-Oriented Programming", "Collections Framework", "JDBC & SQL", "Exception Handling"],
            languages: ["Java (JDK 17+)", "SQL"],
            tools: ["IntelliJ IDEA / VS Code", "Maven / Gradle", "Spring Boot", "Postman", "Git"],
            learningOutcomes: [
                "Apply clean OOP principles and layered Java architecture.",
                "Connect Java applications to relational databases safely."
            ],
            tasks: [
                "Develop REST controllers, service classes, and data repositories.",
                "Write unit tests and debug SQL queries with JDBC/Spring Boot."
            ],
            projects: [
                "Spring Boot RESTful service backed by a relational database."
            ],
            eligibility: [
                "Core Java syntax and OOP fundamentals."
            ],
            expectedOutcomes: [
                "Enterprise Java development practices.",
                "Confidence building and testing backend Java services."
            ]
        },
        "Python": {
            icon: "terminal",
            summary: "Write clean Python backend modules, automation scripts, and web APIs.",
            skills: ["Python OOP", "REST API Development", "Scripting & Automation", "Data Handling"],
            languages: ["Python 3", "SQL"],
            tools: ["VS Code / PyCharm", "Django / Flask / FastAPI", "pip & venv", "Git"],
            learningOutcomes: [
                "Structure modular Python packages and virtual environments.",
                "Build clean REST endpoints and automated data utilities."
            ],
            tasks: [
                "Develop backend views, serializers, and validation helpers.",
                "Write automation scripts and debug Python modules."
            ],
            projects: [
                "Python web API service with clean data validation."
            ],
            eligibility: [
                "Comfort with Python syntax, functions, and basic data structures."
            ],
            expectedOutcomes: [
                "Practical Python engineering workflow.",
                "Experience building maintainable Python backend applications."
            ]
        },
        "Data Science": {
            icon: "chart",
            summary: "Analyze structured datasets, build visual insights, and prepare predictive models.",
            skills: ["Exploratory Data Analysis", "Data Cleaning", "Statistical Reasoning", "Data Visualization"],
            languages: ["Python", "SQL"],
            tools: ["Jupyter Notebook", "Pandas", "NumPy", "Matplotlib / Seaborn", "Scikit-learn"],
            learningOutcomes: [
                "Clean and transform raw datasets into reliable analytical tables.",
                "Communicate trends clearly with reproducible notebooks and charts."
            ],
            tasks: [
                "Perform exploratory analysis and handle missing or noisy data.",
                "Create visualizations and evaluate baseline ML models."
            ],
            projects: [
                "End-to-end exploratory data analysis and insight dashboard notebook."
            ],
            eligibility: [
                "Basic Python programming and foundational statistics/math."
            ],
            expectedOutcomes: [
                "Real-world analytical storytelling experience.",
                "Portfolio-ready data science notebook project."
            ]
        },
        "Artificial Intelligence": {
            icon: "cpu",
            summary: "Explore machine learning foundations, neural networks, and intelligent problem-solving.",
            skills: ["Machine Learning Concepts", "Model Evaluation", "Feature Engineering", "Algorithmic Thinking"],
            languages: ["Python"],
            tools: ["Jupyter Notebook", "NumPy", "Scikit-learn", "PyTorch / TensorFlow", "Git"],
            learningOutcomes: [
                "Understand supervised and unsupervised learning workflows.",
                "Evaluate model accuracy, bias, and generalization metrics."
            ],
            tasks: [
                "Preprocess datasets and train baseline classification/regression models.",
                "Document model experiments and benchmark performance."
            ],
            projects: [
                "Applied machine learning classifier or recommendation prototype."
            ],
            eligibility: [
                "Python basics and interest in mathematics and machine learning."
            ],
            expectedOutcomes: [
                "Strong grasp of ML experimentation lifecycle.",
                "Practical applied AI project deliverable."
            ]
        },
        "Generative AI": {
            icon: "sparkles",
            summary: "Build LLM workflows, structured prompt pipelines, and Retrieval-Augmented Generation.",
            skills: ["Prompt Engineering", "RAG Pipelines", "Vector Embeddings", "Evaluation & Guardrails"],
            languages: ["Python", "JavaScript"],
            tools: ["LLM APIs", "LangChain / LlamaIndex", "Vector Databases", "Postman", "Git"],
            learningOutcomes: [
                "Design reliable, grounded LLM prompts with structured outputs.",
                "Implement document chunking, retrieval, and context grounding."
            ],
            tasks: [
                "Build and evaluate prompt templates and RAG retrieval workflows.",
                "Test edge cases, latency, and response accuracy."
            ],
            projects: [
                "Domain-grounded Q&A assistant using Retrieval-Augmented Generation."
            ],
            eligibility: [
                "Familiarity with Python or JavaScript and working with REST APIs."
            ],
            expectedOutcomes: [
                "Hands-on experience building practical GenAI applications.",
                "Understanding of grounding, evaluation, and safety practices."
            ]
        },
        "Cybersecurity": {
            icon: "shield",
            summary: "Practice vulnerability assessment, network analysis, and secure system hardening.",
            skills: ["Network Security", "Linux Hardening", "OWASP Top 10", "Vulnerability Scanning"],
            languages: ["Bash", "Python Basics", "SQL Security Concepts"],
            tools: ["Linux CLI", "Wireshark", "Nmap", "OWASP ZAP", "Browser DevTools"],
            learningOutcomes: [
                "Identify common web vulnerabilities like XSS and SQL injection.",
                "Analyze network traffic and recommend remediation controls."
            ],
            tasks: [
                "Conduct controlled security audits and log analysis.",
                "Document findings with clear severity ratings and fixes."
            ],
            projects: [
                "Security assessment checklist and vulnerability remediation report."
            ],
            eligibility: [
                "Interest in computer networks, Linux basics, and web security."
            ],
            expectedOutcomes: [
                "Practical defensive security mindset.",
                "Hands-on familiarity with security auditing workflows."
            ]
        },
        "Cloud Computing": {
            icon: "cloud",
            summary: "Deploy containerized applications and manage cloud infrastructure workflows.",
            skills: ["Cloud Fundamentals", "Containerization", "CI/CD Pipelines", "Linux Administration"],
            languages: ["Bash / Shell Scripting", "YAML"],
            tools: ["Docker", "AWS / Azure Fundamentals", "GitHub Actions", "Linux CLI"],
            learningOutcomes: [
                "Package web applications cleanly inside Docker containers.",
                "Understand cloud networking, environment configs, and deployment pipelines."
            ],
            tasks: [
                "Write Dockerfiles and verify local multi-service containers.",
                "Document deployment steps and environment security practices."
            ],
            projects: [
                "Containerized web application with automated CI workflow."
            ],
            eligibility: [
                "Basic familiarity with command-line tools and Git."
            ],
            expectedOutcomes: [
                "Practical DevOps and cloud deployment literacy.",
                "Completed containerization project."
            ]
        },
        "DSA": {
            icon: "code",
            summary: "Master core data structures, algorithmic complexity, and problem-solving patterns.",
            skills: ["Time & Space Complexity", "Arrays & Strings", "Trees & Graphs", "Dynamic Programming"],
            languages: ["Java", "C++", "Python"],
            tools: ["VS Code", "Git", "GitHub", "Debugging & Profiling Tools"],
            learningOutcomes: [
                "Analyze Big-O complexity and optimize brute-force solutions.",
                "Apply recursion, sliding window, two pointers, and graph traversal."
            ],
            tasks: [
                "Solve and document algorithmic problems with test cases.",
                "Review code readability, edge-case coverage, and optimization."
            ],
            projects: [
                "Curated algorithm solutions repository with complexity analysis."
            ],
            eligibility: [
                "Proficiency in at least one programming language (Java, Python, or C++)."
            ],
            expectedOutcomes: [
                "Strong technical interview and algorithmic problem-solving foundation.",
                "Clean, well-tested code patterns."
            ]
        }
    };

    function normalizeDomain(rawDomain) {
        if (!rawDomain || typeof rawDomain !== "string") {
            return "Other";
        }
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
                languages: ["Based on domain stack (not specified in listing)"],
                tools: ["VS Code", "Git", "GitHub"],
                learningOutcomes: [
                    "Apply foundational concepts to real-world project milestones.",
                    "Improve engineering collaboration and code quality."
                ],
                tasks: [
                    "Collaborate on scoped technical tasks and deliverables.",
                    "Test, debug, and document completed work."
                ],
                projects: ["Scoped capstone deliverable aligned with the internship domain."],
                eligibility: ["Basic foundational knowledge in the internship domain."],
                expectedOutcomes: ["Hands-on practical experience and completed project work."]
            }
        );
    }

    function parseDurationDays(durationStr) {
        if (typeof durationStr === "number" && Number.isFinite(durationStr)) {
            return durationStr;
        }
        if (!durationStr || typeof durationStr !== "string") {
            return null;
        }
        var text = durationStr.trim().toLowerCase();
        var match = text.match(/(\d+(?:\.\d+)?)\s*(day|days|week|weeks|month|months|year|years)/);
        if (!match) {
            var numOnly = Number(text);
            return Number.isFinite(numOnly) && numOnly > 0 ? numOnly : null;
        }
        var value = Number(match[1]);
        var unit = match[2];
        if (unit.startsWith("day")) {
            return Math.round(value);
        }
        if (unit.startsWith("week")) {
            return Math.round(value * 7);
        }
        if (unit.startsWith("month")) {
            return Math.round(value * 30);
        }
        if (unit.startsWith("year")) {
            return Math.round(value * 365);
        }
        return null;
    }

    function extractWorkMode(location) {
        if (!location || typeof location !== "string") {
            return "Not specified";
        }
        var lower = location.toLowerCase();
        if (lower.includes("hybrid")) {
            return "Hybrid";
        }
        if (lower.includes("on-site") || lower.includes("onsite")) {
            return "On-site";
        }
        if (lower.includes("remote")) {
            return "Remote";
        }
        return "On-site";
    }

    function formatStipend(amount) {
        if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
            return "Not specified";
        }
        var num = Number(amount);
        if (num === 0) {
            return "Unpaid (₹0)";
        }
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0
        }).format(num);
    }

    function formatDate(isoString) {
        if (!isoString) {
            return "Not provided";
        }
        var parsed = new Date(isoString);
        if (Number.isNaN(parsed.getTime())) {
            return "Not provided";
        }
        return parsed.toLocaleDateString("en-IN", {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    }

    async function fetchAllInternships(page, limit) {
        var p = page || 1;
        var l = limit || 100;
        var response = await fetch(`${API_BASE}?page=${encodeURIComponent(p)}&limit=${encodeURIComponent(l)}`);
        var payload = await response.json();
        if (!response.ok || !payload.success) {
            throw new Error(payload.message || "Unable to fetch internships.");
        }
        return payload.data;
    }

    async function fetchInternshipById(id) {
        var response = await fetch(`${API_BASE}/${encodeURIComponent(id)}`);
        var payload = await response.json();
        if (!response.ok || !payload.success) {
            var error = new Error(payload.message || "Unable to load internship details.");
            error.status = response.status;
            throw error;
        }
        return payload.data;
    }

    function saveSelectedInternshipId(id) {
        try {
            if (id) {
                sessionStorage.setItem(SELECTED_INTERNSHIP_KEY, String(id));
            }
        } catch (e) {
            // Ignore storage restrictions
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
        } catch (e) {
            return null;
        }
    }

    global.InternSpaceData = {
        ALL_DOMAINS: ALL_DOMAINS,
        DURATION_PREFERENCE_OPTIONS: DURATION_PREFERENCE_OPTIONS,
        DOMAIN_CATALOG: DOMAIN_CATALOG,
        normalizeDomain: normalizeDomain,
        getDomainProfile: getDomainProfile,
        parseDurationDays: parseDurationDays,
        extractWorkMode: extractWorkMode,
        formatStipend: formatStipend,
        formatDate: formatDate,
        fetchAllInternships: fetchAllInternships,
        fetchInternshipById: fetchInternshipById,
        saveSelectedInternshipId: saveSelectedInternshipId,
        getSelectedInternshipId: getSelectedInternshipId
    };
})(window);
