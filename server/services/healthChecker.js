const Service = require("../models/Service");
const Incident = require("../models/Incident");
const urlGuard = require("../validators/urlGuard");
const http = require("http");
const https = require("https");

let currentRun;

function requestTarget(target, signal, addresses) {
  if (process.env.NODE_ENV === "test") {
    return fetch(target, { signal, redirect: "manual" });
  }
  const url = new URL(target);
  const client = url.protocol === "https:" ? https : http;
  if (!addresses?.length) return Promise.reject(new Error("Target has no resolved addresses"));
  return new Promise((resolve, reject) => {
    const lookup = (_hostname, options, callback) => {
      if (options?.all) callback(null, addresses);
      else callback(null, addresses[0].address, addresses[0].family);
    };
    const req = client.request(url, { method: "GET", lookup }, (response) => {
      response.resume();
      resolve({ status: response.statusCode, ok: response.statusCode >= 200 && response.statusCode < 300 });
    });
    const abort = () => req.destroy(new Error("Health check timed out"));
    signal.addEventListener("abort", abort, { once: true });
    req.once("close", () => signal.removeEventListener("abort", abort));
    req.once("error", reject);
    req.end();
  });
}

async function performChecks() {
  const services = await Service.find({});
  for (const service of services) {
    let ok = false;
    let statusCode = 0;
    let latencyMs = 0;
    try {
      const guard = await urlGuard(service.url);
      if (guard.valid) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const start = Date.now();
        try {
          const response = await requestTarget(service.url, controller.signal, guard.addresses);
          statusCode = response.status;
          latencyMs = Date.now() - start;
          ok = response.ok;
        } finally {
          clearTimeout(timer);
        }
      }
    } catch (_) {
      ok = false;
      latencyMs = latencyMs || 5000;
    }

    service.totalChecks += 1;
    if (ok) service.upChecks += 1;
    service.consecutiveFailures = ok ? 0 : service.consecutiveFailures + 1;
    service.status = ok ? "up" : "down";
    service.lastCheckedAt = new Date();
    service.recentChecks.push({ ok, statusCode, latencyMs, checkedAt: service.lastCheckedAt });
    if (service.recentChecks.length > 30) service.recentChecks.splice(0, service.recentChecks.length - 30);

    const active = await Incident.findOne({
      owner: service.owner,
      service: service._id,
      status: { $in: ["open", "investigating"] }
    });

    if (!ok && service.consecutiveFailures >= 3 && !active) {
      try {
        await Incident.create({
          owner: service.owner,
          service: service._id,
          severity: service.severity,
          status: "open",
          timeline: [{ type: "created", to: "open", note: "Opened after 3 consecutive failures", at: new Date(), by: null }]
        });
      } catch (err) {
        if (err.code !== 11000) throw err;
      }
    } else if (ok && active) {
      const from = active.status;
      active.status = "resolved";
      active.resolvedAt = new Date();
      active.timeline.push({ type: "resolved", from, to: "resolved", note: "Resolved after recovery", at: new Date(), by: null });
      await active.save();
    }
    await service.save();
  }
}

function runChecksOnce() {
  if (currentRun) return currentRun;
  currentRun = performChecks().finally(() => { currentRun = null; });
  return currentRun;
}

function startHealthChecker() {
  const run = () => runChecksOnce().catch((err) => console.error("Health check run failed:", err.message));
  run();
  return setInterval(run, 30000);
}

module.exports = { startHealthChecker, runChecksOnce };
