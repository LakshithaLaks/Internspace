-- InternSpace Supabase PostgreSQL Sample Seed & SQLite Backup Migration SQL
-- Safe to run multiple times: skips records that already exist by id or (company, title)
-- Preserves all 12 existing records from SQLite (internspace.db) with stipends in INR

INSERT INTO internships (id, company, title, domain, duration, stipend, location, description, created_at, updated_at)
SELECT
    v.id,
    v.company,
    v.title,
    v.domain,
    v.duration,
    v.stipend,
    v.location,
    v.description,
    v.created_at::timestamptz,
    v.updated_at::timestamptz
FROM (
    VALUES
    (
        1,
        'PixelCraft Studio',
        'UI/UX Design Intern',
        'UI/UX',
        '1 Month',
        5000,
        'Remote',
        'Design intuitive wireframes, user flows, and interactive prototypes using Figma.',
        '2026-12-01 05:52:19+00',
        '2026-12-01 05:52:19+00'
    ),
    (
        2,
        'CodeBridge Technologies',
        'DSA Developer Intern',
        'DSA',
        '3 Months',
        8000,
        'Remote',
        'Solve algorithmic challenges, optimize data structures, and assist with competitive programming content.',
        '2026-12-01 05:52:19+00',
        '2026-12-01 05:52:19+00'
    ),
    (
        3,
        'WebNest Technologies',
        'Frontend Developer Intern',
        'Frontend',
        '3 Months',
        10000,
        'Bengaluru (Hybrid)',
        'Build responsive web interfaces using HTML5, CSS3, JavaScript, and React.',
        '2026-12-01 05:52:19+00',
        '2026-12-01 05:52:19+00'
    ),
    (
        4,
        'DevCore Solutions',
        'Backend Developer Intern',
        'Backend',
        '6 Months',
        15000,
        'Remote',
        'Develop RESTful APIs with Node.js, Express.js, and SQLite/PostgreSQL databases.',
        '2026-12-01 05:52:19+00',
        '2026-12-01 05:52:19+00'
    ),
    (
        5,
        'PyWorks India',
        'Python Developer Intern',
        'Python',
        '2 Months',
        7500,
        'Pune (Remote)',
        'Write clean Python automation scripts, backend modules, and Django REST endpoints.',
        '2026-12-01 05:52:19+00',
        '2026-12-01 05:52:19+00'
    ),
    (
        6,
        'FutureMind AI',
        'Generative AI Intern',
        'Generative AI',
        '6 Months',
        18000,
        'Hyderabad (Hybrid)',
        'Experiment with LLMs, prompt engineering, and Retrieval-Augmented Generation (RAG) pipelines.',
        '2026-12-01 05:52:19+00',
        '2026-12-01 05:52:19+00'
    ),
    (
        7,
        'Insight Analytics',
        'Data Science Intern',
        'Data Science',
        '3 Months',
        12000,
        'Bengaluru (Hybrid)',
        'Analyze datasets with Python, Pandas, and NumPy, and create actionable visualizations.',
        '2026-12-01 05:52:19+00',
        '2026-12-01 05:52:19+00'
    ),
    (
        8,
        'SecureNet Labs',
        'Cybersecurity Intern',
        'Cybersecurity',
        '2 Months',
        9000,
        'Remote',
        'Perform vulnerability assessments, network traffic analysis, and Linux security auditing.',
        '2026-12-01 05:52:19+00',
        '2026-12-01 05:52:19+00'
    ),
    (
        9,
        'CloudBase Systems',
        'Cloud Computing Intern',
        'Cloud Computing',
        '3 Months',
        11000,
        'Chennai (Remote)',
        'Assist with AWS/Azure cloud deployments, Docker containerization, and CI/CD pipelines.',
        '2026-12-01 05:52:19+00',
        '2026-12-01 05:52:19+00'
    ),
    (
        10,
        'ByteWorks Infotech',
        'Java Developer Intern',
        'Java',
        '6 Months',
        14000,
        'Noida (On-site)',
        'Build enterprise backend services using Core Java, JDBC, and Spring Boot.',
        '2026-12-01 05:52:19+00',
        '2026-12-01 05:52:19+00'
    ),
    (
        11,
        'CraftUI Labs',
        'Product Design & UI/UX Intern',
        'UI/UX',
        '3 Months',
        8500,
        'Mumbai (Hybrid)',
        'Conduct user research, build design systems, and test mobile-first web layouts.',
        '2026-12-01 05:52:19+00',
        '2026-12-01 05:52:19+00'
    ),
    (
        12,
        'NexaStack Innovations',
        'Node.js Backend Intern',
        'Backend',
        '3 Months',
        12500,
        'Remote',
        'Design scalable Express.js microservices, middleware validation, and SQLite data models.',
        '2026-12-01 05:52:19+00',
        '2026-12-01 05:52:19+00'
    )
) AS v(id, company, title, domain, duration, stipend, location, description, created_at, updated_at)
WHERE NOT EXISTS (
    SELECT 1
    FROM internships existing
    WHERE existing.id = v.id
       OR (existing.company = v.company AND existing.title = v.title)
);

-- Keep the PostgreSQL identity sequence aligned with the highest ID
SELECT setval(
    pg_get_serial_sequence('internships', 'id'),
    COALESCE((SELECT MAX(id) FROM internships), 1),
    EXISTS (SELECT 1 FROM internships)
);
