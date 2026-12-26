const Service = require("../models/Service");
const Incident = require("../models/Incident");
const mongoose = require("mongoose");
const urlGuard = require("../validators/urlGuard");

const fail = (res, status, message) => res.status(status).json({ success: false, message });

exports.listServices = async (req, res, next) => {
  try {
    const services = await Service.find({ owner: req.user.id }).sort({ createdAt: -1 });
    res.json({ success: true, data: services });
  } catch (err) { next(err); }
};

exports.createService = async (req, res, next) => {
  try {
    const { name, url, severity = "medium" } = req.body || {};
    if (typeof name !== "string" || !name.trim() || typeof url !== "string" || !url.trim()) {
      return fail(res, 400, "name and url are required");
    }
    if (!["low", "medium", "high", "critical"].includes(severity)) return fail(res, 400, "Invalid severity");
    const guard = await urlGuard(url);
    if (!guard.valid) return fail(res, 400, guard.message);
    const service = await Service.create({ owner: req.user.id, name, url, severity });
    res.status(201).json({ success: true, data: service });
  } catch (err) { next(err); }
};

exports.getService = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 404, "Service not found");
    const service = await Service.findOne({ _id: req.params.id, owner: req.user.id });
    if (!service) return fail(res, 404, "Service not found");
    res.json({ success: true, data: service });
  } catch (err) { next(err); }
};

exports.updateService = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 404, "Service not found");
    const allowed = ["name", "url", "severity"];
    const updates = {};
    for (const key of allowed) if (req.body && req.body[key] !== undefined) updates[key] = req.body[key];
    if (!Object.keys(updates).length) return fail(res, 400, "At least one valid field is required");
    if (Object.hasOwn(updates, "name") && (typeof updates.name !== "string" || !updates.name.trim())) return fail(res, 400, "Invalid name");
    if (Object.hasOwn(updates, "url") && (typeof updates.url !== "string" || !updates.url.trim())) return fail(res, 400, "Invalid url");
    if (Object.hasOwn(updates, "url")) {
      const guard = await urlGuard(updates.url);
      if (!guard.valid) return fail(res, 400, guard.message);
    }
    if (Object.hasOwn(updates, "severity") && !["low", "medium", "high", "critical"].includes(updates.severity)) return fail(res, 400, "Invalid severity");
    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!service) return fail(res, 404, "Service not found");
    res.json({ success: true, data: service });
  } catch (err) { next(err); }
};

exports.deleteService = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 404, "Service not found");
    const service = await Service.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
    if (!service) return fail(res, 404, "Service not found");
    await Incident.deleteMany({ service: service._id, owner: req.user.id });
    res.json({ success: true, data: { id: service._id } });
  } catch (err) { next(err); }
};
