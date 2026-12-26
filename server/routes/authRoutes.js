const express = require("express");
const router = express.Router();
const { registerValidator, loginValidator } = require("../validators/authValidators");
const authController = require("../controllers/authController");

router.post("/register", registerValidator, authController.register);
router.post("/login", loginValidator, authController.login);
router.get("/me", authController.me);

module.exports = router;