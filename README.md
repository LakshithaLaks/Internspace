# InternSpace – Internship Search Platform & REST API

## About the Project

InternSpace is a full-stack internship discovery platform designed to help students explore technical internship opportunities in India.

Students can search, filter, and explore internships based on their interests, preferred duration, technical domain, and stipend.

The platform uses a responsive multi-page frontend built with HTML, CSS, and JavaScript, along with a Node.js and Express.js REST API backend connected to Supabase PostgreSQL.

**Tagline:** InternSpace – Find Your Internship, Build Your Future!

## Technologies Used

- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend:** Node.js, Express.js
- **Database:** Supabase PostgreSQL
- **Database Driver:** pg (node-postgres)
- **Environment Management:** dotenv
- **API Testing:** Postman
- **Automated Testing:** Node.js built-in test runner

## Project Structure

```text
InternSpace/
│
├── frontend/
│   ├── index.html
│   ├── internships.html
│   ├── internship-details.html
│   ├── about.html
│   ├── contact.html
│   ├── apply.html
│   ├── dashboard.html
│   ├── profile.html
│   ├── signin.html
│   ├── signup.html
│   │
│   ├── css/
│   │   └── style.css
│   │
│   ├── js/
│   │   ├── data-catalog.js
│   │   ├── script.js
│   │   ├── theme-init.js
│   │   └── ui.js
│   │
│   └── assets/
│       ├── favicon.svg
│       ├── hero-illustration.svg
│       └── internship-placeholder.svg
│
├── backend/
│   ├── server.js
│   │
│   ├── routes/
│   │   └── internships.js
│   │
│   ├── middleware/
│   │   ├── validateInternship.js
│   │   └── errorHandler.js
│   │
│   └── database/
│       ├── db.js
│       ├── migrate.js
│       ├── schema.sql
│       ├── seed.sql
│       └── sqlite-backup.json
│
├── tests/
│   └── api.test.js
│
├── postman/
│   └── InternSpace.postman_collection.json
│
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## Installation Instructions

### Prerequisites

- Node.js (v18 or later recommended)
- npm
- Git
- Supabase account
- Postman (optional, for API testing)

### 1. Clone the Repository

```bash
git clone https://github.com/LakshithaLaks/Internspace.git
```

### 2. Open the Project Folder

```bash
cd Internspace
```

### 3. Install Dependencies

```bash
npm install
```

## Supabase PostgreSQL Configuration

### 1. Create a Supabase Project

1. Sign in to [Supabase](https://supabase.com/).
2. Create a new project or open your existing project.
3. Open the database connection settings.
4. Copy your PostgreSQL connection string.

Example:

```text
postgresql://postgres.<project-ref>:<your-password>@aws-0-<region>.pooler.supabase.com:5432/postgres
```

Replace the placeholder password with your actual database password. URL-encode special characters if necessary.

### 2. Configure Environment Variables

Copy `.env.example` into a new `.env` file in the project root.

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure the `.env` file:

```env
DATABASE_URL=your_supabase_postgresql_connection_string
PORT=3000
```

**Important:** Never upload your actual `.env` file or database credentials to GitHub. The `.gitignore` file excludes secret environment files.

### 3. Create the Database Schema

Open your Supabase dashboard.

1. Navigate to SQL Editor.
2. Open `backend/database/schema.sql` in VS Code.
3. Copy its SQL contents.
4. Paste them into the Supabase SQL Editor.
5. Click Run.

This creates the required PostgreSQL database table.

### 4. Migrate Existing SQLite Data

InternSpace includes a migration script for transferring existing SQLite internship records to Supabase PostgreSQL.

Run:

```bash
npm run migrate
```

The migration script uses the existing SQLite database when available and can fall back to `sqlite-backup.json`.

It creates the required table if necessary and transfers records while avoiding duplicates.

Alternatively, after executing the schema, you can run the contents of `backend/database/seed.sql` in the Supabase SQL Editor.

## Starting the Backend Server

After configuring your environment variables and database schema, run:

```bash
npm start
```

Alternatively:

```bash
node backend/server.js
```

Once the server starts successfully, open:

```text
http://localhost:3000
```

API base URL:

```text
http://localhost:3000/api/internships
```

## REST API Endpoints

The InternSpace backend provides the following internship management endpoints.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/internships` | Retrieve all internships |
| GET | `/api/internships/:id` | Retrieve an internship by ID |
| POST | `/api/internships` | Create a new internship |
| PUT | `/api/internships/:id` | Update an internship |
| DELETE | `/api/internships/:id` | Delete an internship |

### Example: GET All Internships

**Request**

```http
GET /api/internships?page=1&limit=10
```

**Response**

```json
{
  "success": true,
  "message": "Internships retrieved successfully",
  "data": {
    "internships": [],
    "totalRecords": 0,
    "currentPage": 1,
    "limit": 10,
    "totalPages": 0
  }
}
```

### Example: POST Create Internship

**Request**

```http
POST /api/internships
Content-Type: application/json
```

**Request Body**

```json
{
  "company": "TechSpark India",
  "title": "Full Stack Developer Intern",
  "domain": "Backend",
  "duration": "3 Months",
  "stipend": 12000,
  "location": "Remote",
  "description": "Work on Node.js and Express REST APIs."
}
```

## Database Information

InternSpace uses Supabase PostgreSQL through the `pg` connection pool.

The `internships` table contains:

| Column | Data Type | Description |
|---|---|---|
| id | INTEGER | Unique internship ID |
| company | TEXT | Company name |
| title | TEXT | Internship title |
| domain | TEXT | Technical domain |
| duration | TEXT | Internship duration |
| stipend | DOUBLE PRECISION | Monthly stipend in INR |
| location | TEXT | Internship location or work mode |
| description | TEXT | Internship description |
| created_at | TIMESTAMPTZ | Record creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

Database queries use PostgreSQL parameterized statements to help prevent SQL injection.

## Pagination

The GET internships endpoint supports pagination.

Available query parameters:

- `page`: Page number (default: 1).
- `limit`: Number of records per page (default: 10, maximum: 100).

Example:

```http
GET /api/internships?page=2&limit=5
```

## Error Handling and Validation

The API uses centralized error handling and input validation.

Validation includes:

- Required company name.
- Required internship title.
- Required technical domain.
- Required internship duration.
- Valid non-negative stipend.
- Valid positive internship ID.
- Valid pagination parameters.

Common HTTP status codes:

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid request |
| 404 | Resource not found |
| 500 | Internal server error |

## API Testing

### Option 1: Postman

1. Start the backend server.
2. Open Postman.
3. Select Import.
4. Choose `postman/InternSpace.postman_collection.json`.
5. Run the available API requests.

### Option 2: Automated Tests

Run:

```bash
npm test
```

The automated test suite checks API functionality, validation, database connectivity, and persistence.

Database-dependent tests require a valid Supabase connection and the configured database schema.

## Available npm Commands

| Command | Purpose |
|---|---|
| `npm install` | Install project dependencies |
| `npm start` | Start the backend server |
| `npm run migrate` | Migrate SQLite data to PostgreSQL |
| `npm test` | Run automated tests |

## Security

- Database credentials are stored in `.env`.
- Secret environment files are excluded using `.gitignore`.
- `.env.example` contains placeholder configuration values.
- PostgreSQL parameterized queries are used for database operations.
- API input validation and centralized error handling are implemented.

## Future Improvements

- Additional internship discovery features.
- Improved student dashboard.
- Enhanced application management.
- Additional search and filtering options.

---

**InternSpace – Find Your Internship, Build Your Future!**
