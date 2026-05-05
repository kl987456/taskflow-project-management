# TaskFlow — Team Task Manager

A production-grade full-stack web application for managing projects, assigning tasks to team members, and tracking progress with role-based access control.

## Tech Stack

| Layer    | Technology                                |
|----------|-------------------------------------------|
| Frontend | React 18, Vite, Tailwind CSS, React Router v6 |
| Backend  | Node.js, Express                          |
| Database | PostgreSQL 16                             |
| Auth     | JWT (Bearer token), bcryptjs              |
| Deploy   | Railway (backend + DB), Vercel (frontend) |
| Docker   | Docker Compose for local development      |

---

## Features

- **Role-based access control** — Admin and Member roles with distinct permissions
- **Project management** — Create, archive, and track project completion
- **Task management** — Assign tasks with priority, due dates, and status tracking
- **Dashboard** — Stats, overdue tasks, and real-time activity feed
- **Pagination + filters** — Search, filter by status/priority, overdue flag
- **Activity logs** — Every create/update/delete action is recorded
- **Secure** — Helmet headers, rate limiting, input validation, parameterised SQL

---

## Demo Accounts

Run `npm run seed` (inside `backend/`) to populate the database with sample data.  
All demo accounts use the password **`Password123!`**

| Name          | Email                  | Role   | Access                                      |
|---------------|------------------------|--------|---------------------------------------------|
| Alice Johnson | alice@taskflow.dev     | Admin  | Can create/delete projects & manage members |
| Bob Smith     | bob@taskflow.dev       | Member | Assigned to Website Redesign & API Integration |
| Carol White   | carol@taskflow.dev     | Member | Assigned to Website Redesign & Mobile App v2 |
| David Brown   | david@taskflow.dev     | Member | Assigned to Mobile App v2 & API Integration |

### Sample data included

| Resource        | Count | Details                                              |
|-----------------|-------|------------------------------------------------------|
| Users           | 4     | 1 admin + 3 members                                  |
| Projects        | 3     | Website Redesign (active), Mobile App v2 (active), API Integration (completed) |
| Tasks           | 15    | Mix of pending / in_progress / completed, low–high priority |
| Project members | 8     | Each user is on 2 projects                           |

> The seed script is **idempotent** — safe to re-run any time without creating duplicates.

---

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 15+ (or Docker)

### Option A — Docker (recommended)

```bash
# Clone and start everything
git clone <your-repo-url>
cd team-task-manager
docker-compose up --build
```

App is at `http://localhost` | API at `http://localhost:5000`

### Option B — Manual setup

**Backend**

```bash
cd backend
cp .env.example .env          # Fill in DATABASE_URL and JWT_SECRET
npm install
node src/db/migrate.js        # Create tables
npm run seed                  # Load demo data (optional)
npm run dev                   # Starts on :5000
```

**Frontend**

```bash
cd frontend
npm install
npm run dev                   # Starts on :5173
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable       | Description                                      |
|----------------|--------------------------------------------------|
| `DATABASE_URL` | PostgreSQL connection string                     |
| `JWT_SECRET`   | Random 64-byte hex string (see below)            |
| `JWT_EXPIRES_IN` | Token lifespan, e.g. `7d`                      |
| `PORT`         | HTTP port (default `5000`)                       |
| `CORS_ORIGIN`  | Frontend origin(s), comma-separated              |
| `NODE_ENV`     | `development` or `production`                    |

Generate a secure JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

## API Reference

### Auth

| Method | Endpoint              | Auth | Description         |
|--------|-----------------------|------|---------------------|
| POST   | `/api/auth/register`  | —    | Create account      |
| POST   | `/api/auth/login`     | —    | Sign in             |
| GET    | `/api/auth/me`        | ✓    | Current user        |

### Projects

| Method | Endpoint                              | Role   | Description          |
|--------|---------------------------------------|--------|----------------------|
| GET    | `/api/projects`                       | Any    | List projects        |
| POST   | `/api/projects`                       | Admin  | Create project       |
| GET    | `/api/projects/:id`                   | Member | Get project          |
| PUT    | `/api/projects/:id`                   | Admin  | Update project       |
| DELETE | `/api/projects/:id`                   | Admin  | Delete project       |
| GET    | `/api/projects/:id/members`           | Member | List members         |
| POST   | `/api/projects/:id/members`           | Admin  | Add member           |
| DELETE | `/api/projects/:id/members/:userId`   | Admin  | Remove member        |
| GET    | `/api/projects/:id/tasks`             | Member | List project tasks   |
| POST   | `/api/projects/:id/tasks`             | Member | Create task          |

### Tasks

| Method | Endpoint              | Auth | Description        |
|--------|-----------------------|------|--------------------|
| GET    | `/api/tasks/my-tasks` | ✓    | Your assigned tasks|
| GET    | `/api/tasks/:id`      | ✓    | Get task           |
| PUT    | `/api/tasks/:id`      | ✓    | Update task        |
| DELETE | `/api/tasks/:id`      | ✓    | Delete task        |

### Dashboard

| Method | Endpoint                | Auth | Description       |
|--------|-------------------------|------|-------------------|
| GET    | `/api/dashboard/stats`  | ✓    | Stats summary     |
| GET    | `/api/dashboard/activity` | ✓  | Activity feed     |

---

## Deployment on Railway

### Backend + Database

1. Push code to GitHub
2. Create a new Railway project → **Deploy from GitHub repo**
3. Add a **PostgreSQL** plugin — Railway auto-injects `DATABASE_URL`
4. Set environment variables in Railway dashboard:
   ```
   NODE_ENV=production
   JWT_SECRET=<your-generated-secret>
   JWT_EXPIRES_IN=7d
   CORS_ORIGIN=https://your-frontend.vercel.app
   ```
5. In **Settings → Deploy** set root directory to `/backend`
6. Set start command: `npm start`
7. After first deploy, run migration:
   ```bash
   railway run node src/db/migrate.js
   ```

### Frontend on Vercel

1. Import repo to Vercel, set root directory to `/frontend`
2. Set environment variable:
   ```
   VITE_API_URL=https://your-railway-backend.up.railway.app
   ```
3. Update `vite.config.js` proxy target to the Railway backend URL for production, **or** update `api/axios.js` to use `import.meta.env.VITE_API_URL` as the base URL.

---

## Project Structure

```
team-task-manager/
├── backend/
│   ├── src/
│   │   ├── config/          # DB pool
│   │   ├── controllers/     # Route handlers (thin layer)
│   │   ├── db/              # SQL schema + migration runner
│   │   ├── middleware/       # Auth, RBAC, validation, errors
│   │   ├── routes/          # Express routers
│   │   ├── services/        # Business logic
│   │   ├── utils/           # Logger, pagination
│   │   └── __tests__/       # Jest + Supertest
│   ├── server.js
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios calls, one file per domain
│   │   ├── components/      # Reusable UI components
│   │   ├── context/         # AuthContext (React Context)
│   │   ├── pages/           # Route-level components
│   │   └── utils/           # Date helpers, constants
│   ├── Dockerfile
│   └── nginx.conf
├── docker-compose.yml
└── README.md
```

---

## Running Tests

```bash
cd backend
NODE_ENV=test DATABASE_URL=<test-db-url> npm test
```

Tests use a real PostgreSQL database and clean up after themselves.

---

## Security Considerations

- Passwords hashed with bcrypt (12 rounds)
- JWT verified on every request; user re-fetched from DB to detect deactivated accounts
- All SQL queries use parameterised statements (no string interpolation)
- Helmet sets security headers (CSP, HSTS, X-Frame-Options, etc.)
- Rate limiting: 200 req/15 min globally, 20 req/15 min on auth endpoints
- CORS restricted to configured origins only
- Input validation on both frontend (controlled forms) and backend (express-validator)

---

## License

MIT
