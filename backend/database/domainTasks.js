/**
 * Domain-specific 5-task curriculum catalog for InternSpace.
 * Each domain defines 5 unique, progressive tasks with title, description,
 * expected outcome, and submission instructions.
 */

const DOMAIN_ALIASES = {
    "ui/ux": "UI/UX Design",
    "ui/ux design": "UI/UX Design",
    "frontend": "Frontend Development",
    "frontend development": "Frontend Development",
    "backend": "Backend Development",
    "backend development": "Backend Development",
    "full stack": "Full Stack Development",
    "full stack development": "Full Stack Development",
    "python": "Python Development",
    "python development": "Python Development",
    "java": "Java Development",
    "java development": "Java Development",
    "data science": "Data Science",
    "artificial intelligence": "Artificial Intelligence",
    "ai": "Artificial Intelligence",
    "machine learning": "Machine Learning",
    "ml": "Machine Learning",
    "generative ai": "Generative AI",
    "cybersecurity": "Cybersecurity",
    "cloud computing": "Cloud Computing",
    "dsa": "DSA"
};

const DOMAIN_TASKS = {
    "Frontend Development": [
        {
            task_number: 1,
            title: "Semantic HTML5 Layout & Responsive Grid Foundation",
            description: "Build a semantic multi-section landing page using accessible HTML5 landmarks, CSS Flexbox, and CSS Grid that adapts cleanly across mobile, tablet, and desktop viewports.",
            expected_outcome: "A responsive, W3C-clean static webpage with zero horizontal overflow at 375px, 768px, and 1280px.",
            submission_instructions: "Push the HTML/CSS codebase to a GitHub repository and deploy a live preview (Vercel/Netlify/GitHub Pages)."
        },
        {
            task_number: 2,
            title: "Interactive Navigation, Theme Switcher & Accessible Modals",
            description: "Implement a sticky responsive navigation bar with mobile drawer toggle, Light/Dark mode persisted via localStorage, and keyboard-accessible modal dialogs.",
            expected_outcome: "Smooth theme switching without page-load flash, Escape-key modal closing, and full keyboard focus visibility.",
            submission_instructions: "Submit the updated GitHub commit/repo link or live deployed demo URL."
        },
        {
            task_number: 3,
            title: "Dynamic Search, Multi-Filter & Sorting Interface",
            description: "Create an interactive listing view supporting real-time keyword search, multi-criteria filtering (category, duration, budget), sorting, and clear empty-state handling.",
            expected_outcome: "Instant client-side filtering and sorting with accessible aria-live result count announcements.",
            submission_instructions: "Provide the GitHub repository URL or deployed interactive page URL."
        },
        {
            task_number: 4,
            title: "REST API Integration with Loading & Error States",
            description: "Connect frontend views to a live REST API using fetch with async/await, rendering shimmer loading skeletons, retryable failure states, and client-side form validation.",
            expected_outcome: "Clean separation of API helpers, DOM rendering, and visible loading/error/empty UI feedback.",
            submission_instructions: "Submit your GitHub repo containing the API integration code or a working deployed URL."
        },
        {
            task_number: 5,
            title: "Performance Audit, Accessibility Polish & Capstone Release",
            description: "Audit your complete frontend application using Chrome DevTools Lighthouse for accessibility, contrast, semantic labels, and image/asset optimization, then ship a documented final release.",
            expected_outcome: "Production-ready frontend application with README documentation and verified responsive screenshots.",
            submission_instructions: "Submit the final GitHub repository URL and deployed production URL."
        }
    ],
    "Backend Development": [
        {
            task_number: 1,
            title: "Express.js REST Server & Health Architecture",
            description: "Initialize a modular Express.js backend structured into routes, middleware, and config layers with structured JSON response helpers and graceful shutdown.",
            expected_outcome: "Running Express API server returning consistent JSON payloads and proper 404/500 error handling.",
            submission_instructions: "Submit the GitHub repository link with setup instructions in README.md."
        },
        {
            task_number: 2,
            title: "Relational Database Schema & Parameterized CRUD Endpoints",
            description: "Design a normalized PostgreSQL schema with constraints and build full CRUD endpoints using strictly parameterized SQL queries and pagination.",
            expected_outcome: "SQL schema file and working paginated GET/POST/PUT/DELETE endpoints immune to SQL injection.",
            submission_instructions: "Submit the GitHub repository URL or deployed API base URL."
        },
        {
            task_number: 3,
            title: "Bcrypt Authentication & JWT Authorization Middleware",
            description: "Implement user registration and login using bcrypt password hashing, JWT bearer verification, role-based access control, and server-side logout invalidation.",
            expected_outcome: "Protected private endpoints rejecting unauthenticated or unauthorized user requests with 401/403.",
            submission_instructions: "Provide the GitHub repository URL with documented auth endpoints."
        },
        {
            task_number: 4,
            title: "API Hardening: Helmet, Rate Limiting & Strict Validation",
            description: "Secure the API with Helmet headers, strict CORS allowlists, proxy-aware express-rate-limit rules, and server-side input validation middleware.",
            expected_outcome: "API enforces HTTP 429 rate limits on auth/write endpoints and rejects malformed payloads with 400.",
            submission_instructions: "Submit the GitHub repository link or live Render/Railway API URL."
        },
        {
            task_number: 5,
            title: "Automated Integration Testing & API Documentation",
            description: "Write an automated integration test suite covering CRUD flows, auth protection, rate limits, and edge cases alongside a complete Postman collection.",
            expected_outcome: "Passing automated test suite and documented API specification.",
            submission_instructions: "Submit the final GitHub repository URL containing tests and Postman collection."
        }
    ],
    "Full Stack Development": [
        {
            task_number: 1,
            title: "Full-Stack Architecture & Relational Schema Design",
            description: "Define the system architecture connecting a multi-page frontend, Express REST API, and PostgreSQL schema covering users, listings, and submissions.",
            expected_outcome: "SQL schema scripts and cleanly separated frontend/backend project structure.",
            submission_instructions: "Submit the GitHub repository URL containing the schema and initial app skeleton."
        },
        {
            task_number: 2,
            title: "End-to-End Authentication Flow (UI + JWT API)",
            description: "Build Sign Up, Sign In, and Logout pages connected to bcrypt/JWT backend endpoints with preserved redirect state and secure token handling.",
            expected_outcome: "Users can register, sign in, access protected views, and invalidate sessions on logout.",
            submission_instructions: "Submit the GitHub repo URL or deployed live application link."
        },
        {
            task_number: 3,
            title: "Dynamic Catalog Search, Filtering & Detail Views",
            description: "Implement backend filter queries and connect them to frontend search/filter controls and dynamic item detail pages with loading and error states.",
            expected_outcome: "Seamless search and detail navigation backed entirely by live PostgreSQL queries.",
            submission_instructions: "Submit the GitHub repository link or deployed frontend URL."
        },
        {
            task_number: 4,
            title: "Protected Submission Workflow & Role-Based Admin Review",
            description: "Build authenticated submission forms with client+server validation and an admin review dashboard supporting approval, rejection feedback, and audit trails.",
            expected_outcome: "Complete end-to-end user submission and admin moderation flow persisted in PostgreSQL.",
            submission_instructions: "Provide the GitHub repo URL and/or deployed full-stack link."
        },
        {
            task_number: 5,
            title: "Security Hardening, Automated Tests & Cloud Deployment",
            description: "Configure Helmet, CORS, rate limiting, automated E2E/API tests, and Vercel + Render + Supabase deployment configuration.",
            expected_outcome: "Verified full-stack capstone passing automated tests and ready for cloud deployment.",
            submission_instructions: "Submit the final GitHub repository and live deployed URL."
        }
    ],
    "UI/UX Design": [
        {
            task_number: 1,
            title: "User Research, Personas & Information Architecture",
            description: "Research target student/applicant pain points, define two user personas, and create a complete sitemap and navigation user flow diagram.",
            expected_outcome: "Documented persona profiles, user journey map, and clear navigation hierarchy.",
            submission_instructions: "Upload design docs/PDF or Figma link inside a GitHub repo or share a public live prototype URL."
        },
        {
            task_number: 2,
            title: "Low-Fidelity Wireframes for Desktop & Mobile",
            description: "Create low-fidelity wireframes covering Home, Explore Listings, Details, Application Form, Dashboard, and Mobile Navigation states.",
            expected_outcome: "Complete set of annotated desktop (1440px) and mobile (375px) wireframes.",
            submission_instructions: "Submit a GitHub repository with exported wireframes or a live Figma/prototype link."
        },
        {
            task_number: 3,
            title: "Accessible Design System & Light/Dark Theme Tokens",
            description: "Design a reusable component system with WCAG AA color contrast tokens for Light and Dark modes, typography scale, spacing grid, and status badges.",
            expected_outcome: "Documented UI kit covering buttons, inputs, cards, alerts, badges, and theme tokens.",
            submission_instructions: "Submit the design tokens/styleguide repo link or published Figma/live styleguide URL."
        },
        {
            task_number: 4,
            title: "High-Fidelity Interactive Prototype & Micro-Interactions",
            description: "Build high-fidelity screens with realistic data states (loading skeletons, empty states, validation errors) and clickable transitions between flows.",
            expected_outcome: "Clickable end-to-end prototype demonstrating discovery, auth, application, and tracking states.",
            submission_instructions: "Submit the live prototype link or GitHub repository containing HTML/CSS interactive mockups."
        },
        {
            task_number: 5,
            title: "Usability Evaluation Report & Developer Handoff Package",
            description: "Run structured heuristic/usability checks on your prototype, iterate on findings, and package redlines, assets, and responsive specs for developers.",
            expected_outcome: "Usability findings summary and complete developer-ready design handoff documentation.",
            submission_instructions: "Submit the final GitHub repo link and/or published live case-study URL."
        }
    ],
    "Python Development": [
        {
            task_number: 1,
            title: "Modular Python CLI & Data Validation Package",
            description: "Create a cleanly packaged Python 3 module using type hints, dataclasses, virtual environments, and strict input validation helpers.",
            expected_outcome: "Structured Python package with requirements.txt and clean validation functions.",
            submission_instructions: "Push your Python project to GitHub and submit the repository URL."
        },
        {
            task_number: 2,
            title: "Automated File & JSON/CSV Processing Pipeline",
            description: "Build a Python script that ingests, sanitizes, deduplicates, and transforms structured records while safely logging malformed inputs.",
            expected_outcome: "Fault-tolerant Python ETL utility producing clean normalized output.",
            submission_instructions: "Submit the GitHub repository URL with sample input/output fixtures."
        },
        {
            task_number: 3,
            title: "RESTful API Service with FastAPI or Flask",
            description: "Develop a Python web API exposing paginated list, detail, create, update, and delete endpoints with schema validation and clear HTTP status codes.",
            expected_outcome: "Working Python REST API with OpenAPI/Swagger or documented JSON endpoints.",
            submission_instructions: "Submit the GitHub repo URL or live deployed Python API endpoint URL."
        },
        {
            task_number: 4,
            title: "PostgreSQL Integration & Parameterized Queries",
            description: "Connect your Python API to PostgreSQL using psycopg/SQLAlchemy with parameterized queries, environment variables, and connection error handling.",
            expected_outcome: "Persistent Python CRUD service backed by PostgreSQL tables and migrations.",
            submission_instructions: "Submit the updated GitHub repository URL."
        },
        {
            task_number: 5,
            title: "Pytest Suite, Security Review & Documentation",
            description: "Write comprehensive pytest unit and API integration tests covering validation, edge cases, and persistence alongside a beginner-friendly README.",
            expected_outcome: "All pytest suites passing with clean code structure and full setup docs.",
            submission_instructions: "Submit the final GitHub repository URL and optional live API URL."
        }
    ],
    "Java Development": [
        {
            task_number: 1,
            title: "Core Java OOP Domain Model & Collections Design",
            description: "Design object-oriented domain entities using encapsulation, interfaces, custom exceptions, and Java Collections with Java 17+ best practices.",
            expected_outcome: "Clean Maven/Gradle Java project modeling core internship and user entities.",
            submission_instructions: "Push the Java project to GitHub and submit the repository URL."
        },
        {
            task_number: 2,
            title: "JDBC / JPA Relational Persistence Layer",
            description: "Implement a data access layer using PreparedStatements or Spring Data JPA connected to PostgreSQL with parameterized queries.",
            expected_outcome: "Working DAO/Repository layer safely performing CRUD operations without SQL injection.",
            submission_instructions: "Submit the GitHub repository link containing schema and repository classes."
        },
        {
            task_number: 3,
            title: "Spring Boot REST Controllers & Validation",
            description: "Build RESTful endpoints with Spring Boot, Jakarta Bean Validation (@Valid), DTO mapping, and paginated responses.",
            expected_outcome: "Cleanly layered Controller -> Service -> Repository REST API.",
            submission_instructions: "Submit the GitHub repository URL or deployed Spring Boot service URL."
        },
        {
            task_number: 4,
            title: "Spring Security Authentication & Global Exception Handling",
            description: "Add BCrypt password encoding, JWT or session security filters, role checks, and @ControllerAdvice uniform JSON error responses.",
            expected_outcome: "Secured Java REST endpoints with role-based access control and sanitized errors.",
            submission_instructions: "Submit the updated GitHub repository link."
        },
        {
            task_number: 5,
            title: "JUnit 5 / MockMvc Testing & Production Packaging",
            description: "Implement JUnit 5 and MockMvc tests covering validation, auth guards, and CRUD operations, and verify clean JAR build.",
            expected_outcome: "Passing Maven/Gradle test suite and documented API usage guide.",
            submission_instructions: "Submit the final GitHub repository URL and optional deployed URL."
        }
    ],
    "Data Science": [
        {
            task_number: 1,
            title: "Dataset Acquisition, Auditing & Data Cleaning",
            description: "Load a real-world tabular dataset in Python/Pandas, inspect schema types, detect duplicates, handle missing values, and normalize text/numeric columns.",
            expected_outcome: "Reproducible Python script/notebook producing a clean analytical dataset and audit summary.",
            submission_instructions: "Push your Jupyter Notebook and scripts to GitHub and submit the repository URL."
        },
        {
            task_number: 2,
            title: "Exploratory Data Analysis & Statistical Summary",
            description: "Compute descriptive statistics, distribution skewness, group-by aggregations, and correlation insights across key numerical and categorical variables.",
            expected_outcome: "Structured EDA report highlighting statistically grounded findings.",
            submission_instructions: "Submit the GitHub repository URL containing the updated EDA notebook."
        },
        {
            task_number: 3,
            title: "Interactive Visualizations & Insight Storytelling",
            description: "Create clear, labeled visualizations (histograms, box plots, correlation heatmaps, trend charts) using Matplotlib/Seaborn/Plotly.",
            expected_outcome: "Publication-quality visual charts with clear axes, units, and written takeaways.",
            submission_instructions: "Submit the GitHub repo URL or live hosted notebook/dashboard link."
        },
        {
            task_number: 4,
            title: "Feature Engineering & Baseline Predictive Modeling",
            description: "Split data safely into train/test sets, encode categorical features, scale numerics inside a Pipeline, and benchmark baseline Scikit-learn models.",
            expected_outcome: "Leakage-free modeling pipeline evaluated using RMSE/F1/ROC-AUC metrics.",
            submission_instructions: "Submit the GitHub repository URL with reproducible model evaluation."
        },
        {
            task_number: 5,
            title: "Interactive Analytics Report / Streamlit App Capstone",
            description: "Package your cleaned insights and interactive filters into a lightweight Streamlit dashboard or polished analytical report.",
            expected_outcome: "Interactive data exploration app or executive report backed by real metrics.",
            submission_instructions: "Submit the final GitHub repo URL and/or live Streamlit Cloud link."
        }
    ],
    "Artificial Intelligence": [
        {
            task_number: 1,
            title: "Search Algorithms & Heuristic Problem Solver",
            description: "Implement classical AI search algorithms (BFS, DFS, A*) on a state-space pathfinding problem and compare node expansions and runtime.",
            expected_outcome: "Working Python solver with benchmark comparison across heuristic functions.",
            submission_instructions: "Push the codebase to GitHub and submit the repository URL."
        },
        {
            task_number: 2,
            title: "Data Preprocessing & Knowledge Representation Pipeline",
            description: "Build a structured preprocessing and rule/embedding representation pipeline preparing raw domain text or tabular features for AI inference.",
            expected_outcome: "Modular preprocessing utility with unit-tested edge-case handling.",
            submission_instructions: "Submit the GitHub repository URL."
        },
        {
            task_number: 3,
            title: "Supervised Classification & Error Analysis",
            description: "Train and compare multiple AI classifiers (Logistic Regression, Decision Trees, Neural MLP), plotting confusion matrices and analyzing failure cases.",
            expected_outcome: "Evaluated classification pipeline with precision/recall tradeoffs documented.",
            submission_instructions: "Submit the GitHub repository URL containing notebooks and evaluation charts."
        },
        {
            task_number: 4,
            title: "NLP / Semantic Similarity & Ranking Prototype",
            description: "Build a TF-IDF or embedding-based semantic matcher that ranks relevant items or documents for user queries without fabricated results.",
            expected_outcome: "Working semantic search prototype returning ranked top-K results with scores.",
            submission_instructions: "Submit the GitHub repo URL or live hosted demo URL."
        },
        {
            task_number: 5,
            title: "AI Inference API & Responsible AI Evaluation Report",
            description: "Wrap your AI model behind a clean FastAPI/Flask endpoint with input validation, latency measurements, and bias/limitation documentation.",
            expected_outcome: "Working AI inference service and documented responsible-AI evaluation.",
            submission_instructions: "Submit the final GitHub repo URL and optional live API/demo link."
        }
    ],
    "Machine Learning": [
        {
            task_number: 1,
            title: "ML Problem Framing, Train/Validation/Test Splitting",
            description: "Define target metrics, inspect class balance/outliers, and construct a reproducible stratified train/validation/test split pipeline.",
            expected_outcome: "Clean data-splitting pipeline preventing data leakage.",
            submission_instructions: "Push the Python notebook/scripts to GitHub and submit the repository URL."
        },
        {
            task_number: 2,
            title: "Scikit-Learn Preprocessing & Feature Engineering Pipeline",
            description: "Build a ColumnTransformer pipeline handling imputation, scaling, one-hot encoding, and domain feature creation.",
            expected_outcome: "Serializable preprocessing pipeline tested on unseen validation samples.",
            submission_instructions: "Submit the GitHub repository link."
        },
        {
            task_number: 3,
            title: "Model Benchmarking & Cross-Validation",
            description: "Train linear, tree-based, and ensemble models (Random Forest / Gradient Boosting) using K-Fold cross-validation and compare scores.",
            expected_outcome: "Comparison table of cross-validated metrics and learning curves.",
            submission_instructions: "Submit the GitHub repo link containing experiment results."
        },
        {
            task_number: 4,
            title: "Hyperparameter Tuning & Feature Importance Analysis",
            description: "Tune the best candidate model using RandomizedSearchCV/GridSearchCV and inspect permutation/SHAP feature importance.",
            expected_outcome: "Tuned model artifact (.joblib) and explainability summary.",
            submission_instructions: "Submit the updated GitHub repository URL."
        },
        {
            task_number: 5,
            title: "Model Serving API & Interactive Prediction UI",
            description: "Expose the trained ML model via FastAPI/Flask with strict schema validation and a simple prediction interface.",
            expected_outcome: "Reproducible end-to-end ML inference service with documented test predictions.",
            submission_instructions: "Submit the final GitHub repo URL and/or live deployed prediction URL."
        }
    ],
    "Generative AI": [
        {
            task_number: 1,
            title: "Structured Prompt Engineering & Output Schema Design",
            description: "Design deterministic prompt templates producing strict JSON outputs with explicit fallback handling for edge-case queries.",
            expected_outcome: "Versioned prompt template library with test cases and output validators.",
            submission_instructions: "Push prompt templates and test runner to GitHub and submit the repo URL."
        },
        {
            task_number: 2,
            title: "Document Chunking & Embedding Indexing Pipeline",
            description: "Build a text ingestion utility that splits documents cleanly with overlap, generates embeddings (or local open-source vectors), and persists an index.",
            expected_outcome: "Working local document chunker and vector retrieval module.",
            submission_instructions: "Submit the GitHub repository URL."
        },
        {
            task_number: 3,
            title: "Retrieval-Augmented Generation (RAG) Grounding Pipeline",
            description: "Combine top-K document retrieval with context-grounded generation, returning source citations and refusing out-of-scope claims.",
            expected_outcome: "Grounded RAG pipeline that cites retrieved passages accurately.",
            submission_instructions: "Submit the GitHub repository link or live hosted demo URL."
        },
        {
            task_number: 4,
            title: "Hallucination Guardrails & Evaluation Harness",
            description: "Implement automated evaluation checks measuring retrieval recall, citation accuracy, prompt-injection resistance, and response latency.",
            expected_outcome: "Evaluation benchmark script reporting real precision/latency numbers.",
            submission_instructions: "Submit the updated GitHub repository URL."
        },
        {
            task_number: 5,
            title: "Full GenAI Assistant Web Interface & Deployment",
            description: "Build a clean web UI backed by your RAG API with loading states, error handling, and clear source attributions.",
            expected_outcome: "Working GenAI web application ready for demonstration.",
            submission_instructions: "Submit the final GitHub repo URL and optional live deployed URL."
        }
    ],
    "Cybersecurity": [
        {
            task_number: 1,
            title: "OWASP Top 10 Threat Modeling & Security Audit Checklist",
            description: "Analyze a web application's endpoints and forms to map potential threats (SQLi, XSS, CSRF, Broken Access Control) and create a remediation checklist.",
            expected_outcome: "Detailed threat model matrix with risk ratings and mitigation controls.",
            submission_instructions: "Push the Markdown/PDF security documentation to GitHub and submit the repo URL."
        },
        {
            task_number: 2,
            title: "HTTP Security Headers, CORS & Rate-Limiting Hardening",
            description: "Configure and verify Helmet security headers (CSP, HSTS, X-Frame-Options), strict CORS allowlists, and rate limiting on an Express/web app.",
            expected_outcome: "Verified security header audit script confirming protections against clickjacking and brute force.",
            submission_instructions: "Submit the GitHub repository URL containing the hardened configuration and verification tests."
        },
        {
            task_number: 3,
            title: "Authentication, Password Hashing & Access Control Lab",
            description: "Audit and implement secure bcrypt hashing, JWT expiry/revocation, and IDOR (Broken Object Level Authorization) prevention tests.",
            expected_outcome: "Test suite proving unauthorized users cannot read or modify another user's records.",
            submission_instructions: "Submit the GitHub repository URL."
        },
        {
            task_number: 4,
            title: "SQL Injection & Input Sanitization Verification",
            description: "Write automated security tests probing parameterized queries, XSS escaping, and malformed payload handling across API endpoints.",
            expected_outcome: "Zero SQL injection or stored-XSS vulnerabilities across tested endpoints.",
            submission_instructions: "Submit the GitHub repository URL containing security test scripts."
        },
        {
            task_number: 5,
            title: "Log Analysis, Incident Playbook & Final Pentest Report",
            description: "Create a structured log analyzer script detecting suspicious 401/429 bursts and compile an executive vulnerability remediation report.",
            expected_outcome: "Working log parser utility and comprehensive security assessment report.",
            submission_instructions: "Submit the final GitHub repository URL."
        }
    ],
    "Cloud Computing": [
        {
            task_number: 1,
            title: "Linux Service Diagnostics & Environment Configuration",
            description: "Write documented shell/Node diagnostics verifying environment variables, port bindings, health endpoints, and secret isolation (.env/.gitignore).",
            expected_outcome: "Automated health/environment preflight script and zero leaked secrets.",
            submission_instructions: "Push scripts and documentation to GitHub and submit the repository URL."
        },
        {
            task_number: 2,
            title: "Multi-Stage Dockerization of a Web Application",
            description: "Author an optimized, non-root Dockerfile and .dockerignore packaging a Node.js/web application cleanly for container portability.",
            expected_outcome: "Minimal, reproducible Docker image passing local container health checks.",
            submission_instructions: "Submit the GitHub repository URL with Dockerfile and build/run steps."
        },
        {
            task_number: 3,
            title: "Local Multi-Container Orchestration with Docker Compose",
            description: "Configure docker-compose.yml connecting the backend container, PostgreSQL database, persistent volumes, and healthchecks.",
            expected_outcome: "Single-command local stack (`docker compose up`) with persisted DB state.",
            submission_instructions: "Submit the GitHub repository URL."
        },
        {
            task_number: 4,
            title: "Automated CI Pipeline with GitHub Actions",
            description: "Create a GitHub Actions workflow (.github/workflows/ci.yml) that installs dependencies, checks syntax/linting, and runs automated tests on push.",
            expected_outcome: "Reproducible CI pipeline configuration validated cleanly.",
            submission_instructions: "Submit the GitHub repository URL showing the CI workflow."
        },
        {
            task_number: 5,
            title: "Cloud Deployment Architecture & Observability Guide",
            description: "Deploy or document free-tier deployment architecture across Vercel (static frontend), Render (Node backend), and Supabase (PostgreSQL) with health monitoring.",
            expected_outcome: "Production deployment guide with live URLs or reproducible cloud configuration.",
            submission_instructions: "Submit the final GitHub repository URL and live deployed URL."
        }
    ],
    "DSA": [
        {
            task_number: 1,
            title: "Arrays, Strings, Hashing & Two-Pointer Patterns",
            description: "Solve and document 5 foundational problems covering sliding window, prefix sums, and hash maps with formal time/space Big-O proofs.",
            expected_outcome: "Cleanly commented solutions and unit tests passing edge cases (empty, single-element, duplicates).",
            submission_instructions: "Push solutions and test cases to GitHub and submit the repository URL."
        },
        {
            task_number: 2,
            title: "Linked Lists, Stacks, Queues & Monotonic Patterns",
            description: "Implement custom LinkedList, Stack, and Queue structures plus monotonic stack / cycle-detection algorithms from scratch.",
            expected_outcome: "Modular data structure implementations with automated assertions.",
            submission_instructions: "Submit the GitHub repository URL."
        },
        {
            task_number: 3,
            title: "Recursion, Binary Search & Divide-and-Conquer",
            description: "Implement binary search on answer space, merge sort, quicksort, and backtracking problems with recursion tree analysis.",
            expected_outcome: "Verified algorithmic modules and Big-O complexity comparisons.",
            submission_instructions: "Submit the GitHub repository URL."
        },
        {
            task_number: 4,
            title: "Trees, Heaps & Graph Traversal Algorithms",
            description: "Implement BST operations, priority queue/heap, BFS, DFS, topological sort, and Dijkstra's shortest path algorithm.",
            expected_outcome: "Tested tree and graph library handling disconnected and cyclic graphs.",
            submission_instructions: "Submit the GitHub repository URL."
        },
        {
            task_number: 5,
            title: "Dynamic Programming & Capstone Complexity Benchmark",
            description: "Solve knapsack, LIS, LCS, and grid DP problems using both memoization and tabulation, benchmarking runtime differences.",
            expected_outcome: "Complete DSA repository with benchmark notes and 100% passing test suite.",
            submission_instructions: "Submit the final GitHub repository URL."
        }
    ]
};

function normalizeDomainName(rawDomain) {
    if (!rawDomain || typeof rawDomain !== "string") {
        return "Frontend Development";
    }
    const key = rawDomain.trim().toLowerCase();
    return DOMAIN_ALIASES[key] || rawDomain.trim();
}

function getTasksForDomain(rawDomain) {
    const normalized = normalizeDomainName(rawDomain);
    return DOMAIN_TASKS[normalized] || DOMAIN_TASKS["Frontend Development"];
}

module.exports = {
    DOMAIN_ALIASES,
    DOMAIN_TASKS,
    normalizeDomainName,
    getTasksForDomain
};
