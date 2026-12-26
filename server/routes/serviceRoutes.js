const express = require("express");
const { authMiddleware } = require("../middleware/authMiddleware");
const c = require("../controllers/serviceController");
const router = express.Router();

router.use(authMiddleware);
router.get("/", c.listServices);
router.post("/", c.createService);
router.get("/:id", c.getService);
router.patch("/:id", c.updateService);
router.delete("/:id", c.deleteService);

module.exports = router;
