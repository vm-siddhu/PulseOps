const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/services", require("./routes/serviceRoutes"));
app.use("/api/incidents", require("./routes/incidentRoutes"));
app.use("/", require("./routes/opsRoutes"));

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Not found" });
});

app.use((err, req, res, next) => {
  const status = err.statusCode || err.status || 500;
  const message = status >= 500 && process.env.NODE_ENV === "production"
    ? "Server error"
    : err.message || "Server error";
  res.status(status).json({ success: false, message });
});

module.exports = app;