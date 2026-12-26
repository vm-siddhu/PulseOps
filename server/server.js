require("dotenv").config();
require("./config/db");

const app = require("./app");

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`PulseOps server running on port ${PORT}`);
  require("./services/healthChecker").startHealthChecker();
});