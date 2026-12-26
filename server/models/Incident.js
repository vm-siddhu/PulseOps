const mongoose = require("mongoose");

const timelineSchema = new mongoose.Schema({
  type: { type: String, enum: ["created", "status", "resolved", "reopened", "note"], required: true },
  from: String,
  to: String,
  note: String,
  at: { type: Date, default: Date.now },
  by: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { _id: false });

const incidentSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  service: { type: mongoose.Schema.Types.ObjectId, ref: "Service", required: true },
  severity: { type: String, enum: ["low", "medium", "high", "critical"], required: true },
  status: { type: String, enum: ["open", "investigating", "resolved"], default: "open" },
  openedAt: { type: Date, default: Date.now },
  resolvedAt: Date,
  timeline: { type: [timelineSchema], default: [] }
}, { timestamps: true });

incidentSchema.index(
  { service: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ["open", "investigating"] } } }
);

module.exports = mongoose.model("Incident", incidentSchema);
