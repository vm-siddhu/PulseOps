# PulseOps

MERN-stack service reliability, uptime monitoring, and incident lifecycle tracker.

Small teams can learn about endpoint downtime late and lack a shared incident record. PulseOps checks endpoints with a consecutive-failure threshold to reduce false alarms, tracks incident response, and shares service health on a public status page.

## Features

- JWT registration and login; protected API routes scope service and incident data to the authenticated owner.
- Service CRUD with HTTP(S)-only URL validation and SSRF protection through `urlGuard`.
- A 30-second health checker opens an incident after three consecutive failures and resolves an active incident on recovery.
- Three-column incident board with a strict open → investigating → resolved lifecycle (resolved incidents can reopen) and an embedded timeline for status changes and notes.
- Dashboard metrics for uptime, active incidents by severity, and mean time to resolve (MTTR).
- Unauthenticated public status page at `/status/:slug`.
- Public `/api/demo/health` and authenticated `/api/demo/toggle` endpoints for simulating a healthy or unhealthy target.

## Architecture

```text
                         ┌──────────────────────────┐
                         │ React + Vite + Tailwind  │
                         │  Dashboard / Services /   │
                         │  Incidents / Status Page │
                         └────────────┬─────────────┘
                                      │ JSON API
                                      ▼
┌────────────────┐          ┌────────────────────────┐
│ Public target  │◄─checks──│ Express API + 30s      │
│ services       │          │ health checker         │
└────────────────┘          └───────────┬────────────┘
                                        │ Mongoose
                                        ▼
                              ┌──────────────────────┐
                              │ MongoDB              │
                              │ Users, Services,     │
                              │ Incidents + timelines│
                              └──────────────────────┘
```

### Repository layout

```text
server/
  config/       Environment, security, and database setup
  controllers/  Authentication, service, incident, and operations handlers
  middleware/   JWT authentication
  models/       Mongoose User, Service, and Incident models
  routes/       Express API route modules
  services/     Periodic health checker
  validators/   Authentication input and target URL validation
  tests/        Jest + Supertest API integration suite
client/src/
  api/          JSON API helper and live-resource polling
  components/   App shell, protected route, and status badges
  context/      Authentication and toast contexts
  pages/        Login, register, dashboard, services, incidents, and public status
```

### REST API

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register and receive a JWT |
| `POST` | `/api/auth/login` | Public | Authenticate and receive a JWT |
| `GET` | `/api/auth/me` | JWT | Read the authenticated user ID |
| `GET`, `POST` | `/api/services` | JWT, owner-scoped | List or create services |
| `GET`, `PATCH`, `DELETE` | `/api/services/:id` | JWT, owner-scoped | Read, update, or delete a service |
| `GET` | `/api/incidents` | JWT, owner-scoped | List incidents; optional status/severity filters |
| `GET` | `/api/incidents/:id` | JWT, owner-scoped | Read an incident |
| `PATCH` | `/api/incidents/:id/status` | JWT, owner-scoped | Apply a valid incident transition |
| `POST` | `/api/incidents/:id/notes` | JWT, owner-scoped | Add a timeline note |
| `GET` | `/api/dashboard` | JWT | Aggregate owner-scoped uptime, active counts, and MTTR |
| `GET` | `/api/status/:slug` | Public | Read projected public service status and recent incidents |
| `GET` | `/api/demo/health` | Public | Return demo target health |
| `POST` | `/api/demo/toggle` | JWT | Flip the in-memory demo target state |

## Setup and running locally

Requirements: Node.js, npm, and MongoDB. The integration suite uses `mongodb-memory-server`.

```bash
git clone https://github.com/vm-siddhu/PulseOps-.git
cd PulseOps-
```

Copy `server/.env.example` to `server/.env`, then set an appropriate `JWT_SECRET` and `MONGO_URI`.

### Backend

```bash
cd server
npm install
npm run dev
```

For a normal start without the development watcher, use `npm start` from `server/`.

### Frontend

In a second terminal from the repository root:

```bash
cd client
npm install
npm run dev
```

Create a production client bundle with `npm run build` from `client/`.

### Tests

Run the backend integration suite from `server/`:

```bash
cd server
npm test
```

### Environment variables

These names and example values match `server/.env.example`:

| Variable | Purpose |
| --- | --- |
| `PORT` | Express listening port (`5000` in the example). |
| `MONGO_URI` | MongoDB connection string (local `pulseops` database in the example). |
| `JWT_SECRET` | Secret used to sign and verify JWTs; use a long random value outside test/development. |
| `JWT_EXPIRES_IN` | JWT lifetime (`7d` in the example). |
| `ALLOW_PRIVATE_TARGETS` | Defaults to `false`. Set to `true` only when testing against trusted local/private demo targets; it bypasses private-target blocking. Do not enable for untrusted service URLs. |

## Screenshots

![PulseOps Dashboard](docs/screenshots/dashboard.png)

![PulseOps Incident Board](docs/screenshots/incidents.png)

![PulseOps Public Status Page](docs/screenshots/status-page.png)

## Testing and security

The backend test suite uses Jest, Supertest, and `mongodb-memory-server`. The verified result is **13/13 tests passing**, covering authentication, owner isolation, SSRF validation, incident transitions, health-check threshold and recovery behavior, dashboard scoping, and public status privacy.

Security and bug fixes verified during the audit:

1. Restricted the JWT fallback to test/development, protected `/api/auth/me`, and excluded password hashes from normal User queries.
2. Hardened `urlGuard` and health checks to reject private IP/DNS targets, pin requests to validated DNS results, and disable redirects.
3. Enforced authentication request validators and returned `400` for invalid input.
4. Kept the public status incident lookup owner-scoped internally while returning only explicitly projected public fields.

## Known limitations

- The health checker uses a single-process `setInterval`; it is not a distributed scheduler.
- Email, Slack, and webhook notifications are not implemented.
- Demo target health is held in memory and resets when the backend restarts.

## Key design decisions

- Three consecutive failures are required before opening an incident, reducing transient false alarms; an active-incident unique index prevents duplicate active incidents for a service.
- Incident transitions are restricted to the defined state machine so invalid lifecycle changes cannot silently alter incident history.
- JWT middleware supplies the authenticated owner ID, and private Mongoose queries include that owner to isolate user data.
- URL validation checks schemes, literal IP ranges, and DNS results; the health checker connects using the validated addresses and does not follow redirects.

## AI Development Experience (Code0)

Code0 was used iteratively to build the backend, tests, and React interface, with manual source review alongside automated verification.  
The backend suite and `.gitignore` contents were verified; no live Atlas/browser walkthrough or frontend production build is claimed here.

| Task | What I asked Code0 | How it helped | What I independently verified | Outcome |
| --- | --- | --- | --- | --- |
| Backend API, Auth & Service/Incident CRUD | Implement authenticated APIs and owner-scoped CRUD for services and incidents. | Added route handlers, validation, models, and consistent responses. | `npm test`: authentication and owner-isolation cases pass as part of 13/13. | API behavior covered by the passing integration suite. |
| 30s Health Checker, State Machine & Public Status API | Add periodic checks, incident lifecycle handling, dashboard metrics, and public status. | Connected checks, incident timeline updates, and owner-scoped aggregates. | `npm test`: failure threshold, duplicate prevention, recovery, dashboard scoping, and public privacy cases pass. | Covered by the passing integration suite; no live target test is claimed. |
| React UI, Live Polling & Visual Polish | Build the monitoring screens and refine the dashboard, board, and public status page. | Added reusable layout, badges, polling, and page-specific visual hierarchy. | Reviewed the allowed React source files; no `npm run build` or live browser walkthrough was run. | UI implementation is present; browser rendering remains unverified. |
| Automated Integration Testing (Jest + Supertest + `mongodb-memory-server`) | Add API tests without importing the server entry point or connecting to a real database. | Set up an in-memory MongoDB suite that imports `server/app.js`. | Ran `npm test` from `server/`: 1 suite passed, 13 tests passed, 0 failed. | Integration suite passes. |
| Security Audit & Bug Fixes | Audit JWT handling, owner scoping, SSRF checks, and public responses. | Fixed secret policy, validation enforcement, DNS-pinned requests, incident uniqueness, and public projection. | Reviewed the fixes and verified relevant cases in the 13 passing API tests; checked `.gitignore` entries. | Reported audit findings were fixed; no production deployment review is claimed. |
