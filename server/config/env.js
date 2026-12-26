require("dotenv").config();
const { JWT_SECRET, JWT_EXPIRES_IN } = require("./security");

module.exports = {
  PORT: process.env.PORT || 5000,
  MONGO_URI: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/pulseops",
  JWT_SECRET,
  JWT_EXPIRES_IN,
};