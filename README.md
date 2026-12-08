# Student Management REST API

A RESTful backend API for managing student records, built with **Node.js**, **Express.js**, and **MySQL** (`mysql2/promise`).

## Features

- **Register Student (`POST /api/students`)** with input validation and duplicate detection (`email`, `student_code`)
- **Retrieve Students (`GET /api/students`)** with search, course/status filtering, sorting, and pagination
- **Retrieve Single Student (`GET /api/students/:id`)**
- **Update Student (`PUT /api/students/:id` & `PATCH /api/students/:id`)** for full replacement or partial updates
- **Delete Student (`DELETE /api/students/:id`)**
- **Database Health Check (`GET /api/health`)** to verify live MySQL connectivity
- **Postman Collection** included for one-click API testing

## Tech Stack

- **Runtime:** Node.js (`>= 20`)
- **Framework:** Express.js (`^4.21.2`)
- **Database:** MySQL (`mysql2` connection pool with parameterized queries)
- **Configuration:** `dotenv`, `cors`

## Project Structure

```text
.
├── .env.example
├── .gitignore
├── package.json
├── postman/
│   └── Student_Management_REST_API.postman_collection.json
├── sql/
│   ├── schema.sql
│   └── seed.sql
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   └── studentController.js
│   ├── middleware/
│   │   └── errorHandler.js
│   ├── models/
│   │   └── studentModel.js
│   ├── routes/
│   │   └── studentRoutes.js
│   ├── scripts/
│   │   └── initDb.js
│   └── utils/
│       └── validators.js
└── tests/
    └── students.test.js
```

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and update your MySQL credentials:

```bash
cp .env.example .env
```

`.env` variables:

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=student_management_db
DB_CONNECTION_LIMIT=10
```

### 3. Initialize the MySQL Database

Option A — Using the built-in Node initializer (creates the database and `students` table):

```bash
npm run db:init
```

To also insert sample student records:

```bash
npm run db:seed
```

Option B — Using MySQL Workbench or the `mysql` CLI directly:

Run [sql/schema.sql](sql/schema.sql) (and optionally [sql/seed.sql](sql/seed.sql)).

### 4. Start the Server

```bash
# Production mode
npm start

# Development mode (auto-restarts on file changes)
npm run dev
```

On startup, the server verifies the MySQL connection and listens at `http://localhost:5000`.

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | API overview and available endpoints |
| `GET` | `/api/health` | Check server status & MySQL connectivity |
| `POST` | `/api/students` | Register a new student |
| `GET` | `/api/students` | Retrieve all students (supports `search`, `course`, `status`, `page`, `limit`, `sortBy`, `order`) |
| `GET` | `/api/students/:id` | Retrieve a student by ID |
| `PUT` | `/api/students/:id` | Full update of a student record |
| `PATCH` | `/api/students/:id` | Partial update of a student record |
| `DELETE` | `/api/students/:id` | Delete a student record |

### Sample Register Payload (`POST /api/students`)

```json
{
  "student_code": "STU-2026-101",
  "first_name": "Ananya",
  "last_name": "Rao",
  "email": "ananya.rao@example.edu",
  "phone": "+91-9876501234",
  "date_of_birth": "2004-03-18",
  "gender": "female",
  "course": "B.Tech Computer Science",
  "department": "Computer Science",
  "enrollment_year": 2024,
  "gpa": 8.95,
  "status": "active",
  "address": "Hyderabad, Telangana"
}
```

Required fields on `POST` and `PUT`: `student_code`, `first_name`, `last_name`, `email`, `course`.

## Testing with Postman

1. Start the API server (`npm start` or `npm run dev`).
2. Open Postman and import `postman/Student_Management_REST_API.postman_collection.json`.
3. Run **Health Check (Verify DB Connectivity)** first to confirm `"database": "connected"`.
4. Run **Register Student** (it automatically saves the returned `id` to the `studentId` collection variable).
5. Run **Retrieve All Students**, **Retrieve Student by ID**, **Update Student (PUT)**, **Partial Update Student (PATCH)**, and **Delete Student**.

## Automated Tests

Run the automated API test suite (uses Node's built-in test runner):

```bash
npm test
```
