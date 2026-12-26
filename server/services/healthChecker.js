const Service = require("../models/Service");
const Incident = require("../models/Incident");
const urlGuard = require("../validators/urlGuard");

async function runChecksOnce() {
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
          const response = await fetch(service.url, { signal: controller.signal });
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
      await Incident.create({
        owner: service.owner,
        service: service._id,
        severity: service.severity,
        status: "open",
        timeline: [{ type: "created", to: "open", note: "Opened after 3 consecutive failures", at: new Date(), by: null }]
      });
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

function startHealthChecker() {
  runChecksOnce().catch(() => {});
  return setInterval(() => runChecksOnce().catch(() => {}), 30000);
}

module.exports = { startHealthChecker, runChecksOnce };
