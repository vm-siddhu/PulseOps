process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "pulseops-test-secret";

const request = require("supertest");
const mongoose = require("mongoose");
const dns = require("dns").promises;
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../app");
const User = require("../models/User");
const Service = require("../models/Service");
const Incident = require("../models/Incident");
const { runChecksOnce } = require("../services/healthChecker");

let mongo;
let originalFetch;

async function register(email, name = "Team Member") {
  return request(app).post("/api/auth/register").send({ name, email, password: "password123" });
}

async function createService(token, overrides = {}) {
  const response = await request(app).post("/api/services").set("Authorization", `Bearer ${token}`).send({
    name: "API",
    url: "https://service.example/health",
    severity: "high",
    ...overrides
  });
  expect(response.status).toBe(201);
  return response.body.data;
}

async function makeIncident(service, owner, status = "open") {
  return Incident.create({
    owner,
    service: service._id,
    severity: service.severity,
    status,
    openedAt: new Date(Date.now() - 1000),
    timeline: [{ type: "created", to: "open", at: new Date() }]
  });
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  jest.spyOn(dns, "lookup").mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
  originalFetch = global.fetch;
}, 180000);

beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})));
  process.env.ALLOW_PRIVATE_TARGETS = "true";
  global.fetch = jest.fn();
});

afterAll(async () => {
  delete process.env.ALLOW_PRIVATE_TARGETS;
  global.fetch = originalFetch;
  jest.restoreAllMocks();
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

describe("authentication", () => {
  test("register hashes password and does not expose it", async () => {
    const response = await register("alice@example.com", "Alice");
    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toBeTruthy();
    expect(response.body.data.user).toEqual(expect.objectContaining({ name: "Alice", email: "alice@example.com" }));
    expect(response.body.data.user.password).toBeUndefined();
    const saved = await User.findOne({ email: "alice@example.com" }).select("+password");
    expect(saved.password).not.toBe("password123");
  });

  test("rejects duplicate email and invalid registration fields", async () => {
    await register("alice@example.com");
    const duplicate = await register("alice@example.com");
    const invalid = await request(app).post("/api/auth/register").send({ name: "", email: "nope", password: "x" });
    expect(duplicate.status).toBe(400);
    expect(duplicate.body.success).toBe(false);
    expect(invalid.status).toBe(400);
  });

  test("login returns a JWT and bad password is unauthorized", async () => {
    await register("alice@example.com");
    const good = await request(app).post("/api/auth/login").send({ email: "alice@example.com", password: "password123" });
    const bad = await request(app).post("/api/auth/login").send({ email: "alice@example.com", password: "wrong-password" });
    expect(good.status).toBe(200);
    expect(good.body.data.token).toBeTruthy();
    expect(bad.status).toBe(401);
    expect(bad.body.success).toBe(false);
  });

  test("rejects missing, invalid, and expired tokens", async () => {
    const missing = await request(app).get("/api/services");
    const invalid = await request(app).get("/api/services").set("Authorization", "Bearer invalid");
    const jwt = require("jsonwebtoken");
    const expired = jwt.sign({ userId: new mongoose.Types.ObjectId() }, process.env.JWT_SECRET, { expiresIn: -1 });
    const old = await request(app).get("/api/services").set("Authorization", `Bearer ${expired}`);
    expect([missing.status, invalid.status, old.status]).toEqual([401, 401, 401]);
    expect(missing.body).toEqual(expect.objectContaining({ success: false, message: expect.any(String) }));
  });
});

describe("service ownership, validation, and SSRF protection", () => {
  test("owner-only service reads, updates, and deletes", async () => {
    const a = (await register("a@example.com")).body.data;
    const b = (await register("b@example.com")).body.data;
    const service = await createService(a.token);
    const get = await request(app).get(`/api/services/${service._id}`).set("Authorization", `Bearer ${b.token}`);
    const patch = await request(app).patch(`/api/services/${service._id}`).set("Authorization", `Bearer ${b.token}`).send({ name: "Hijacked" });
    const remove = await request(app).delete(`/api/services/${service._id}`).set("Authorization", `Bearer ${b.token}`);
    expect([get.status, patch.status, remove.status]).toEqual([404, 404, 404]);
    expect((await Service.findById(service._id)).name).toBe("API");
  });

  test("rejects missing fields, invalid severity, unsupported protocols, and private targets", async () => {
    const account = (await register("a@example.com")).body.data;
    const auth = { Authorization: `Bearer ${account.token}` };
    const missing = await request(app).post("/api/services").set(auth).send({ name: "" });
    expect(missing.status).toBe(400);
    const badSeverity = await request(app).post("/api/services").set(auth).send({ name: "API", url: "https://public.example", severity: "urgent" });
    expect(badSeverity.status).toBe(400);

    delete process.env.ALLOW_PRIVATE_TARGETS;
    for (const url of ["ftp://public.example", "javascript:alert(1)", "http://localhost", "http://127.0.0.1", "http://10.2.3.4", "http://172.16.0.1", "http://192.168.1.5", "http://169.254.169.254", "http://[::1]", "http://[fc00::1]", "http://[fe80::1]"]) {
      const response = await request(app).post("/api/services").set(auth).send({ name: "Unsafe", url });
      expect(response.status).toBe(400);
    }
    process.env.ALLOW_PRIVATE_TARGETS = "true";
    const stillRejectsNonHttp = await request(app).post("/api/services").set(auth).send({ name: "Unsafe", url: "ftp://127.0.0.1" });
    expect(stillRejectsNonHttp.status).toBe(400);
  });

  test("rejects domains resolving to a private address", async () => {
    const account = (await register("a@example.com")).body.data;
    delete process.env.ALLOW_PRIVATE_TARGETS;
    dns.lookup.mockResolvedValueOnce([{ address: "10.0.0.7", family: 4 }]);
    const response = await request(app).post("/api/services").set("Authorization", `Bearer ${account.token}`).send({ name: "DNS", url: "https://attacker.example" });
    expect(response.status).toBe(400);
  });
});

describe("incident lifecycle and ownership", () => {
  test("owner-only incident reads, status changes, and notes", async () => {
    const a = (await register("a@example.com")).body.data;
    const b = (await register("b@example.com")).body.data;
    const service = await createService(a.token);
    const incident = await makeIncident(service, a.user.id);
    const get = await request(app).get(`/api/incidents/${incident.id}`).set("Authorization", `Bearer ${b.token}`);
    const patch = await request(app).patch(`/api/incidents/${incident.id}/status`).set("Authorization", `Bearer ${b.token}`).send({ status: "resolved" });
    const note = await request(app).post(`/api/incidents/${incident.id}/notes`).set("Authorization", `Bearer ${b.token}`).send({ note: "unauthorized" });
    expect([get.status, patch.status, note.status]).toEqual([404, 404, 404]);
    expect((await Incident.findById(incident.id)).status).toBe("open");
  });

  test("allows only specified transitions and records timeline entries", async () => {
    const account = (await register("a@example.com")).body.data;
    const service = await createService(account.token);
    const incident = await makeIncident(service, account.user.id);
    const auth = { Authorization: `Bearer ${account.token}` };
    for (const status of ["open", "invalid"]) {
      const response = await request(app).patch(`/api/incidents/${incident.id}/status`).set(auth).send({ status });
      expect(response.status).toBe(400);
    }
    const investigating = await request(app).patch(`/api/incidents/${incident.id}/status`).set(auth).send({ status: "investigating" });
    expect(investigating.status).toBe(200);
    const invalidInvestigation = await request(app).patch(`/api/incidents/${incident.id}/status`).set(auth).send({ status: "open" });
    expect(invalidInvestigation.status).toBe(400);
    const note = await request(app).post(`/api/incidents/${incident.id}/notes`).set(auth).send({ note: "Investigating root cause" });
    expect(note.status).toBe(201);
    const resolved = await request(app).patch(`/api/incidents/${incident.id}/status`).set(auth).send({ status: "resolved" });
    expect(resolved.body.data.timeline.map((item) => item.to)).toContain("resolved");
    const reopened = await request(app).patch(`/api/incidents/${incident.id}/status`).set(auth).send({ status: "open" });
    expect(reopened.status).toBe(200);
    expect(reopened.body.data.resolvedAt).toBeFalsy();
    expect(reopened.body.data.timeline.at(-1)).toEqual(expect.objectContaining({ type: "reopened", from: "resolved", to: "open" }));
  });

  test("does not allow reopening when another active incident exists", async () => {
    const account = (await register("a@example.com")).body.data;
    const service = await createService(account.token);
    const resolved = await makeIncident(service, account.user.id, "resolved");
    await makeIncident(service, account.user.id, "open");
    const response = await request(app)
      .patch(`/api/incidents/${resolved.id}/status`)
      .set("Authorization", `Bearer ${account.token}`)
      .send({ status: "open" });
    expect(response.status).toBe(409);
    expect(await Incident.countDocuments({ service: service._id, status: { $in: ["open", "investigating"] } })).toBe(1);
  });
});

describe("health checker, dashboard, and public status page", () => {
  test("three failures create one incident, later failures do not duplicate, recovery resolves it", async () => {
    const account = (await register("health@example.com")).body.data;
    const service = await createService(account.token);
    global.fetch.mockResolvedValue({ ok: false, status: 503 });
    await runChecksOnce();
    await runChecksOnce();
    expect(await Incident.countDocuments({ service: service._id })).toBe(0);
    await runChecksOnce();
    expect(await Incident.countDocuments({ service: service._id })).toBe(1);
    await runChecksOnce();
    expect(await Incident.countDocuments({ service: service._id })).toBe(1);

    global.fetch.mockResolvedValue({ ok: true, status: 200 });
    await runChecksOnce();
    const incident = await Incident.findOne({ service: service._id });
    expect(incident.status).toBe("resolved");
    expect(incident.resolvedAt).toBeInstanceOf(Date);
    expect(incident.timeline.at(-1)).toEqual(expect.objectContaining({ type: "resolved", from: "open", to: "resolved" }));
    expect(global.fetch).toHaveBeenCalledWith(service.url, expect.objectContaining({ redirect: "manual" }));
  });

  test("dashboard metrics are restricted to the requesting owner", async () => {
    const a = (await register("a@example.com")).body.data;
    const b = (await register("b@example.com")).body.data;
    const serviceA = await createService(a.token);
    const serviceB = await createService(b.token);
    await Service.updateOne({ _id: serviceA._id }, { $set: { recentChecks: [{ ok: true }, { ok: false }] } });
    await Service.updateOne({ _id: serviceB._id }, { $set: { recentChecks: [{ ok: false }] } });
    await makeIncident(serviceA, a.user.id, "open");
    await makeIncident(serviceB, b.user.id, "open");
    const response = await request(app).get("/api/dashboard").set("Authorization", `Bearer ${a.token}`);
    expect(response.status).toBe(200);
    expect(response.body.data.uptimePct).toBe(50);
    expect(response.body.data.openBySeverity).toEqual([{ severity: "high", count: 1 }]);
  });

  test("public status response has no owner or account data", async () => {
    const account = (await register("private@example.com", "Private User")).body.data;
    const service = await createService(account.token);
    await makeIncident(service, account.user.id);
    const response = await request(app).get(`/api/status/${service.slug}`);
    const json = JSON.stringify(response.body);
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(expect.objectContaining({
      name: service.name,
      status: service.status,
      uptimePct: expect.any(Number),
      recentChecks: expect.any(Array),
      incidents: expect.any(Array)
    }));
    expect(json).not.toContain(account.user.id);
    expect(json).not.toContain("private@example.com");
    expect(json).not.toContain("password");
    expect(response.body.data.incidents[0].owner).toBeUndefined();
  });
});
