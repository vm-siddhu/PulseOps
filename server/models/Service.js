const mongoose = require("mongoose");

const recentCheckSchema = new mongoose.Schema({
  ok: { type: Boolean, required: true },
  statusCode: Number,
  latencyMs: Number,
  checkedAt: { type: Date, default: Date.now }
}, { _id: false });

const serviceSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true },
  url: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, index: true },
  severity: { type: String, enum: ["low", "medium", "high", "critical"], default: "medium" },
  status: { type: String, enum: ["up", "down", "unknown"], default: "unknown" },
  consecutiveFailures: { type: Number, default: 0 },
  totalChecks: { type: Number, default: 0 },
  upChecks: { type: Number, default: 0 },
  recentChecks: { type: [recentCheckSchema], default: [] },
  lastCheckedAt: Date
}, { timestamps: true });

serviceSchema.pre("validate", function () {
  if (!this.slug && this.name) {
    this.slug = this.name.toLowerCase().trim()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
      + "-" + Math.random().toString(36).slice(2, 8);
  }
});

module.exports = mongoose.model("Service", serviceSchema);
