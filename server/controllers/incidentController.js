const Incident = require("../models/Incident");
const mongoose = require("mongoose");

const fail = (res, status, message) => res.status(status).json({ success: false, message });

exports.listIncidents = async (req, res, next) => {
  try {
    const filter = { owner: req.user.id };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.severity) filter.severity = req.query.severity;
    if (!["open", "investigating", "resolved"].includes(filter.status) && filter.status) return fail(res, 400, "Invalid status");
    if (filter.severity && !["low", "medium", "high", "critical"].includes(filter.severity)) return fail(res, 400, "Invalid severity");
    const incidents = await Incident.find(filter).populate("service", "name slug status").sort({ openedAt: -1 });
    res.json({ success: true, data: incidents });
  } catch (err) { next(err); }
};

exports.getIncident = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 404, "Incident not found");
    const incident = await Incident.findOne({ _id: req.params.id, owner: req.user.id }).populate("service", "name slug status");
    if (!incident) return fail(res, 404, "Incident not found");
    res.json({ success: true, data: incident });
  } catch (err) { next(err); }
};

exports.updateStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 404, "Incident not found");
    const incident = await Incident.findOne({ _id: req.params.id, owner: req.user.id });
    if (!incident) return fail(res, 404, "Incident not found");
    const to = req.body && req.body.status;
    const allowed = {
      open: ["investigating", "resolved"],
      investigating: ["resolved"],
      resolved: ["open"]
    };
    if (!allowed[incident.status].includes(to)) return fail(res, 400, "Invalid status transition");

    const from = incident.status;
    incident.status = to;
    if (to === "resolved") incident.resolvedAt = new Date();
    if (to === "open") incident.resolvedAt = undefined;
    incident.timeline.push({
      type: to === "open" ? "reopened" : to === "resolved" ? "resolved" : "status",
      from, to,
      at: new Date(),
      by: req.user.id
    });
    await incident.save();
    res.json({ success: true, data: incident });
  } catch (err) {
    if (err.code === 11000) return fail(res, 409, "An active incident already exists for this service");
    next(err);
  }
};

exports.addNote = async (req, res, next) => {
  try {
    const note = req.body && req.body.note;
    if (typeof note !== "string" || !note.trim()) return fail(res, 400, "note is required");
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 404, "Incident not found");
    const incident = await Incident.findOne({ _id: req.params.id, owner: req.user.id });
    if (!incident) return fail(res, 404, "Incident not found");
    incident.timeline.push({ type: "note", note: note.trim(), at: new Date(), by: req.user.id });
    await incident.save();
    res.status(201).json({ success: true, data: incident });
  } catch (err) { next(err); }
};
