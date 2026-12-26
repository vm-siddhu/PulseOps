# PulseOps

PulseOps helps small teams find out about service outages sooner and keep a shared record of what happened. Teams can monitor HTTP endpoints, coordinate incident response, and share a public status page.

## Features

- JWT registration and login with bcrypt-hashed passwords.
- Owner-scoped create, read, update, and delete operations for monitored services.
- A backend health checker that checks each service every 30 seconds, opens an incident after three consecutive failures, and resolves the active incident on recovery.
- An incident board with open, investigating, and resolved states, status history, and notes.
- A dashboard with recent-check uptime, active incidents by severity, and mean time to resolve.
- A public status page with uptime history and the latest incidents.
- A demo health endpoint and authenticated toggle for simulating a healthy or unhealthy target.

## Technology

React 18 with Vite and Tailwind CSS; Node.js and Express; MongoDB with Mongoose; JWT authentication; bcryptjs password hashing; Jest, Supertest, and mongodb-memory-server for API tests.

## Architecture

```mermaid
flowchart LR
  Browser[React + Vite client] -->|JSON API / Bearer JWT| API[Express API]
  API <--> DB[(MongoDB via Mongoose)]
  Checker[30-second health checker] --> DB
  Checker -->|HTTP health requests| Targets[Monitored target services]
  Browser -->|Public status request| API
```

## Local setup

Requirements: Node.js, npm, and a MongoDB server for normal application use.

1. Copy `server/.env.example` to `server/.env` and set a unique, long `JWT_SECRET` and the desired `MONGO_URI`.
2. Install dependencies in each application directory:

   ```powershell
   cd server
   npm install
   cd ..\client
   npm install
   ```

3. Start the backend from `server/` with `npm run dev` (or `npm start`).
4. Start the frontend from `client/` with `npm run dev`. The Vite development server proxies API requests to the backend.
5. Run the backend API tests from `server/` with `npm test`. Tests use a MongoDB memory server and do not need the local MongoDB instance.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `PORT` | Express listening port; defaults to `5000`. |
| `MONGO_URI` | MongoDB connection string; defaults to the local `pulseops` database. |
| `JWT_SECRET` | Secret used to sign and verify access tokens. Required outside test and development. |
| `JWT_EXPIRES_IN` | Token lifetime accepted by jsonwebtoken; defaults to `7d`. |
| `ALLOW_PRIVATE_TARGETS` | Set to exactly `true` only for trusted development targets; otherwise local and private URL targets are rejected. |

The example values are in [`server/.env.example`](server/.env.example). Never commit a real `.env` or production secret.

## Screenshots

- [Dashboard](docs/screenshots/dashboard.png)
- [Incidents](docs/screenshots/incidents.png)
- [Public status page](docs/screenshots/status-page.png)

## Known limitations

- The health checker runs in-process, so multiple backend instances can check the same services independently; use a single instance for this prototype.
- There are no email or Slack notifications.
- The demo target health flag is held in memory and resets when the process restarts.
- Public status pages expose recent availability and incident status by design; they do not include account details.

## AI development experience

| Task | What I asked Code0 | How it helped | What I verified | Outcome |
|---|---|---|---|---|
| API creation | Build the PulseOps service, incident, dashboard, and public status APIs. |  |  |  |
| Database/health checker integration | Model services and incidents, track checks, and open or resolve incidents automatically. |  |  |  |
| React UI & components | Create a responsive dashboard, service manager, incident board, and public status UI. |  |  |  |
| Automated testing | Add API tests for authentication, ownership, validation, incident lifecycle, health checks, and public status. |  |  |  |
| Security audit & refactoring | Audit authentication, owner isolation, URL safety, and public responses; fix issues with focused changes. |  |  |  |
