const mongoose = require("mongoose");
const Service = require("../models/Service");
const Incident = require("../models/Incident");

let demoHealthy = true;

exports.dashboard = async (req, res, next) => {
  try {
    const owner = new mongoose.Types.ObjectId(req.user.id);
    const [result] = await Service.aggregate([
      { $match: { owner } },
      { $facet: {
        uptime: [
          { $unwind: { path: "$recentChecks", preserveNullAndEmptyArrays: true } },
          { $group: {
            _id: null,
            total: { $sum: { $cond: [{ $ifNull: ["$recentChecks", false] }, 1, 0] } },
            up: { $sum: { $cond: [{ $eq: ["$recentChecks.ok", true] }, 1, 0] } }
          } },
          { $project: { _id: 0, uptimePct: { $cond: [{ $eq: ["$total", 0] }, 100, { $multiply: [{ $divide: ["$up", "$total"] }, 100] }] } } }
        ],
        openBySeverity: [
          { $lookup: {
            from: "incidents",
            let: { serviceId: "$_id", ownerId: "$owner" },
            pipeline: [
              { $match: { $expr: { $and: [{ $eq: ["$service", "$$serviceId"] }, { $eq: ["$owner", "$$ownerId"] }, { $in: ["$status", ["open", "investigating"]] }] } } }
            ],
            as: "active"
          } },
          { $unwind: "$active" },
          { $group: { _id: "$active.severity", count: { $sum: 1 } } },
          { $project: { severity: "$_id", count: 1, _id: 0 } }
        ],
        mttr: [
          { $lookup: {
            from: "incidents",
            let: { serviceId: "$_id", ownerId: "$owner" },
            pipeline: [{ $match: { $expr: { $and: [{ $eq: ["$service", "$$serviceId"] }, { $eq: ["$owner", "$$ownerId"] }] } } }],
            as: "incidents"
          } },
          { $unwind: "$incidents" },
          { $match: { "incidents.status": "resolved", "incidents.resolvedAt": { $exists: true } } },
          { $project: { duration: { $subtract: ["$incidents.resolvedAt", "$incidents.openedAt"] } } },
          { $group: { _id: null, mttrMs: { $avg: "$duration" } } }
        ]
      } },
      { $project: {
        uptimePct: { $ifNull: [{ $arrayElemAt: ["$uptime.uptimePct", 0] }, 100] },
        openBySeverity: 1,
        mttrMs: { $ifNull: [{ $arrayElemAt: ["$mttr.mttrMs", 0] }, 0] }
      } }
    ]);

    res.json({ success: true, data: result || { uptimePct: 100, openBySeverity: [], mttrMs: 0 } });
  } catch (err) { next(err); }
};

exports.statusPage = async (req, res, next) => {
  try {
    const service = await Service.findOne({ slug: req.params.slug })
      .select("owner name status uptimePct recentChecks lastCheckedAt");
    if (!service) return res.status(404).json({ success: false, message: "Service not found" });
    const total = service.recentChecks.length;
    const uptimePct = total ? (service.recentChecks.filter(c => c.ok).length / total) * 100 : 100;
    const incidents = await Incident.find({ service: service._id, owner: service.owner })
      .select("severity status openedAt resolvedAt timeline")
      .sort({ openedAt: -1 }).limit(10);
    res.json({
      success: true,
      data: {
        name: service.name,
        status: service.status,
        uptimePct,
        recentChecks: service.recentChecks,
        lastCheckedAt: service.lastCheckedAt,
        incidents: incidents.map(i => ({
          _id: i._id,
          severity: i.severity,
          status: i.status,
          openedAt: i.openedAt,
          resolvedAt: i.resolvedAt
        }))
      }
    });
  } catch (err) { next(err); }
};

exports.demoHealth = (_req, res) => {
  if (demoHealthy) return res.status(200).json({ success: true, data: { status: "healthy" } });
  res.status(503).json({ success: false, message: "Demo service unhealthy" });
};

exports.toggleDemo = (_req, res) => {
  demoHealthy = !demoHealthy;
  res.json({ success: true, data: { healthy: demoHealthy } });
};
