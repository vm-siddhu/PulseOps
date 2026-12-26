const express = require("express");
const { authMiddleware } = require("../middleware/authMiddleware");
const c = require("../controllers/opsController");
const router = express.Router();

router.get("/api/dashboard", authMiddleware, c.dashboard);
router.get("/api/status/:slug", c.statusPage);
router.get("/api/demo/health", c.demoHealth);
router.post("/api/demo/toggle", authMiddleware, c.toggleDemo);

module.exports = router;
