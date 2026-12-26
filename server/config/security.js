const JWT_SECRET = process.env.JWT_SECRET ||
  (["test", "development"].includes(process.env.NODE_ENV) ? "dev-secret-change-me" : undefined);

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET must be set outside test and development environments");
}

module.exports = {
  JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d"
};
