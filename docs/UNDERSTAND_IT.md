# Understand PulseOps

## File map

### Server

- `server/server.js` loads environment/database setup, starts Express, and starts the health checker.
- `server/app.js` configures middleware, mounts API routes, and formats unmatched/error responses.
- `server/config/db.js` connects Mongoose using `MONGO_URI`; `env.js` loads environment values; `security.js` provides the JWT secret policy.
- `server/models/User.js` stores account data and hashes passwords; `Service.js` stores monitored endpoints and embedded check history; `Incident.js` stores incident state and embedded timeline events.
- `server/validators/authValidators.js` validates authentication input; `urlGuard.js` validates schemes, hostnames, and resolved addresses before monitoring targets.
- `server/middleware/authMiddleware.js` verifies Bearer JWTs and sets `req.user`.
- `server/routes/authRoutes.js`, `serviceRoutes.js`, `incidentRoutes.js`, and `opsRoutes.js` map API paths to controllers.
- `server/controllers/authController.js` handles registration, login, and the current-user endpoint; `serviceController.js` owns service CRUD; `incidentController.js` owns incident queries and transitions; `opsController.js` supplies dashboard metrics, public status, and demo health.
- `server/services/healthChecker.js` performs periodic checks and opens or resolves incidents.
- `server/tests/pulseops.test.js` tests the API and health-check lifecycle with an in-memory MongoDB.

### Client

- `client/package.json`, `vite.config.js`, `tailwind.config.js`, and `postcss.config.js` configure the Vite/Tailwind frontend; `index.html` and `src/main.jsx` bootstrap React; `src/index.css` includes Tailwind styles.
- `client/src/App.jsx` declares public and protected routes.
- `client/src/api/client.js` sends JSON requests with the stored Bearer token and handles API errors; `useLiveResource.js` polls page data and cleans up its timer.
- `client/src/context/AuthContext.jsx` owns authentication state; `ToastContext.jsx` provides action feedback.
- `client/src/components/ProtectedRoute.jsx` gates private screens; `AppShell.jsx` provides navigation and layout; `StatusBadge.jsx` labels service, incident, and severity states.
- `client/src/pages/Login.jsx` and `Register.jsx` provide account access; `Dashboard.jsx` shows metrics; `Services.jsx` manages targets; `Incidents.jsx` and `IncidentDetail.jsx` support incident work; `StatusPage.jsx` renders public service status.

## End-to-end request trace

Adding a service starts when a signed-in user submits the service form in `Services.jsx`. The page calls `api()` in `client/src/api/client.js`, which attaches the stored Bearer token and sends `POST /api/services`. Express matches `server/routes/serviceRoutes.js`, then `authMiddleware.js` verifies the JWT and sets `req.user.id`. `serviceController.createService` validates the fields and URL, creates a Mongoose `Service` document with the authenticated owner, and Mongoose persists it to MongoDB. Express returns `{ success: true, data: service }`; the API helper parses the response, and the page refreshes its resource state so the new row appears.

## Interview practice

### 1. Why does PulseOps wait for three failures before opening an incident?

Transient network errors can happen; the consecutive-failure threshold filters one-off blips while still detecting sustained downtime. A successful check resets the counter.

### 2. How does the health checker avoid duplicate active incidents?

It checks for an existing open or investigating incident before creating one, and serialized in-process runs prevent overlapping check passes from racing each other. A multi-instance deployment would need a database-level coordination strategy.

### 3. What happens when a monitored service recovers?

The active incident is moved to `resolved`, gets a `resolvedAt` timestamp, and receives a recovery event in its embedded timeline.

### 4. Which incident state transitions are allowed?

`open` can move to `investigating` or `resolved`; `investigating` can move to `resolved`; `resolved` can reopen to `open`. Reopening clears `resolvedAt`, and every transition is recorded.

### 5. How does JWT authentication establish ownership?

The middleware verifies a Bearer token with the configured secret and sets `req.user.id` from its subject payload. Controllers include that ID in private service and incident queries.

### 6. Why is a missing production JWT secret an error?

A publicly known fallback would let an attacker mint tokens for arbitrary user IDs. The app only has a development/test fallback; other environments must configure a secret.

### 7. How does `urlGuard` reduce SSRF risk?

It permits only HTTP(S), rejects local/private IPv4 and IPv6 addresses, and checks DNS results before a target is monitored. Health requests do not follow redirects; private access is opt-in for trusted development.

### 8. What does the dashboard aggregation calculate?

It aggregates recent check results for uptime, joins active incidents to count them by severity, and averages durations of resolved incidents for MTTR. It scopes matching services and incidents by owner.

### 9. What does the public status endpoint expose?

It returns the service name, status, uptime percentage, recent check samples, last-check time, and a small projection of the latest incidents. It does not include the service owner or user/account details.

### 10. How do the API tests avoid a real database or starting the checker?

They create a `MongoMemoryServer`, connect Mongoose to it, and import `server/app.js` directly. This avoids importing `server/server.js`, which connects to the configured database and starts the periodic checker.
