const express = require("express");
const { authMiddleware } = require("../middleware/authMiddleware");
const c = require("../controllers/incidentController");
const router = express.Router();

router.use(authMiddleware);
router.get("/", c.listIncidents);
router.get("/:id", c.getIncident);
router.patch("/:id/status", c.updateStatus);
router.post("/:id/notes", c.addNote);

module.exports = router;
