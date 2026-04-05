# Finance Dashboard API

Backend for a finance dashboard — handles users, financial records, and analytics with role-based access control.

Built with Node.js, Express, and SQLite.

---

## Stack

- Node.js + Express
- SQLite via `better-sqlite3`
- JWT auth with bcrypt
- express-validator for input validation
- Jest + Supertest for tests

---

## Setup

```bash
npm install
cp .env.example .env   # set JWT_SECRET
npm run seed           # creates default users
npm start
```

For dev with auto-reload:
```bash
npm run dev
```

---

## Default accounts

| Email | Password | Role |
|---|---|---|
| admin@example.com | Admin@123 | admin |
| analyst@example.com | Analyst@123 | analyst |
| viewer@example.com | Viewer@123 | viewer |

---

## Tests

```bash
npm test
```

Uses an in-memory SQLite DB so no setup needed.

---

## API

All routes are prefixed with `/api`. Authenticated routes need:
```
Authorization: Bearer <token>
```

### Auth

```
POST /api/auth/login
POST /api/auth/register   (admin only)
GET  /api/auth/me
```

### Users (admin only)

```
GET   /api/users
GET   /api/users/:id
PATCH /api/users/:id
```

### Records

```
GET    /api/records                  (all roles)
GET    /api/records?type=income      (filter by type)
GET    /api/records?category=salary  (filter by category)
GET    /api/records?dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD
GET    /api/records/:id
POST   /api/records                  (analyst, admin)
PATCH  /api/records/:id              (analyst, admin)
DELETE /api/records/:id              (admin — soft delete)
```

### Dashboard (analyst, admin)

```
GET /api/dashboard/summary
GET /api/dashboard/categories
GET /api/dashboard/recent?limit=10
GET /api/dashboard/trends/monthly
GET /api/dashboard/trends/weekly
```

---

## Roles

| Action | Viewer | Analyst | Admin |
|---|---|---|---|
| View records | yes | yes | yes |
| Create/edit records | no | yes | yes |
| Delete records | no | no | yes |
| Dashboard analytics | no | yes | yes |
| Manage users | no | no | yes |

---

## Notes

- Deleted records are soft-deleted (hidden but not removed from DB)
- Registration is admin-only — use the seed script to bootstrap
- Rate limited to 200 requests per 15 minutes
- Pagination on all list endpoints (`page`, `limit` query params)

---

## Assumptions & Tradeoffs

- SQLite was chosen for simplicity and zero setup. The queries are standard SQL so swapping to PostgreSQL would be straightforward.
- Registration is admin-only by design. In a real system you'd have an invite flow, but for this scope the seed script handles bootstrapping.
- Viewer role can read records but not dashboard analytics. The reasoning: a viewer might be a data-entry person who needs to see raw records, while analytics are reserved for analysts who interpret the data.
- Analyst can create and update records but not delete them. Deletion is a destructive action so it's kept admin-only.
- Soft delete was used instead of hard delete so data isn't permanently lost and can be audited.
- JWT expiry is 7 days by default, configurable via `JWT_EXPIRES_IN` in `.env`.
- No refresh token flow — out of scope for this assessment.
- `notes` field on records is optional and capped at 500 characters.
