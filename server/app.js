const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// Routes mounted by phase
// app.use("/api/auth", require("./routes/authRoutes"));
// app.use("/api/services", require("./routes/serviceRoutes"));
// app.use("/api/incidents", require("./routes/incidentRoutes"));
// app.use("/api/notes", require("./routes/noteRoutes"));
// app.use("/api/status", require("./routes/statusRoutes"));

app.use((err, req, res, next) => {
  const status = err.statusCode || 500;
  res.status(status).json({ message: err.message || "Server error" });
});

module.exports = app;