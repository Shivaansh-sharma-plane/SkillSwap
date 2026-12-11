# SkillSwap — Full-stack project

This version keeps the supplied React + Vite interface and connects it to a Java 17 / Spring Boot REST API and MySQL database.

## Requirements
- Java JDK 17+
- Maven 3.8+
- MySQL Server 8+
- Node.js 20.19+ (or 22.12+) and npm

## 1. Configure MySQL
Start MySQL Server. The backend creates the `skillswap` database automatically and creates its tables on first start.

Default local configuration is in `backend/src/main/resources/application.properties`:
- database: `skillswap`
- username: `root`
- password: blank

If your MySQL root account has a password, set it before starting the backend:

```bash
export DB_USER=root
export DB_PASSWORD='YOUR_MYSQL_PASSWORD'
```

The JDBC URL can also be overridden with `DB_URL`.

## 2. Start backend
Open Terminal in the project folder:

```bash
cd backend
mvn spring-boot:run
```

API runs at `http://localhost:8080`. On first run, the backend creates tables and seeds six example skills plus the admin account.

## 3. Start frontend
Open a second Terminal window:

```bash
cd ..
npm install
npm run dev
```

Open the Vite URL shown in Terminal (normally `http://localhost:5173`). Keep both terminals running.

## Admin demo account
- Email: `admin@skillswap.com`
- Password: `Admin@123`

Change this demo password before any real/public deployment. This is a college demonstration setup, not a production deployment configuration.

## What is stored in MySQL
- `users`: account name, unique email, BCrypt password hash, role, creation time
- `sessions`: login tokens and expiry
- `skills`: skill title, category, teacher, owner, level, image and description
- `swap_requests`: requester, skill, teacher, status and timestamp
- `saved_skills`: saved skill relationships per user

## Features connected to backend
- Registration and login with password hashing
- Session token authentication and logout
- Browse skills from MySQL
- Add a skill to the marketplace
- Create swap requests and prevent duplicate requests
- View personal swap requests
- Save/unsave skills per account
- Admin dashboard data, registered users, request status updates and skill removal

## Troubleshooting
- **Access denied for MySQL user**: set `DB_PASSWORD` to the password configured in MySQL.
- **Communications link failure**: start MySQL Server and verify its port (default 3306).
- **Port 8080 in use**: stop the other process or change `server.port` in `application.properties`.
- **Frontend cannot reach API**: make sure backend is running on port 8080 and frontend on port 5173.
- **Old browser demo session**: sign out and sign in again; the app now requires a backend token.

## API routes
`POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/me`, `GET /api/skills`, `POST /api/skills`, `DELETE /api/skills/{id}`, `POST /api/requests`, `GET /api/requests`, `PATCH /api/requests/{id}`, `GET /api/saved`, `POST /api/saved/{id}`, `GET /api/admin/users`.
