const express = require("express");
const router = express.Router();
const { registerValidator, loginValidator } = require("../validators/authValidators");
const authController = require("../controllers/authController");
const { authMiddleware } = require("../middleware/authMiddleware");
const { validationResult } = require("express-validator");

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: errors.array()[0].msg });
  next();
};

router.post("/register", registerValidator, validate, authController.register);
router.post("/login", loginValidator, validate, authController.login);
router.get("/me", authMiddleware, authController.me);

module.exports = router;