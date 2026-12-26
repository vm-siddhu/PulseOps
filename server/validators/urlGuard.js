const dns = require("dns").promises;
const net = require("net");

function privateIPv4(ip) {
  const p = ip.split(".").map(Number);
  return p[0] === 10 || p[0] === 127 || p[0] === 0 ||
    (p[0] === 169 && p[1] === 254) ||
    (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
    (p[0] === 192 && p[1] === 168) ||
    (p[0] === 100 && p[1] >= 64 && p[1] <= 127);
}

function privateIP(ip) {
  if (net.isIPv4(ip)) return privateIPv4(ip);
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === "::1" || lower === "::" || lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe8") || lower.startsWith("fe9") || lower.startsWith("fea") || lower.startsWith("feb")) return true;
    const mapped = lower.match(/^::ffff:(?:(\d+\.\d+\.\d+\.\d+)|([0-9a-f]{1,4}):([0-9a-f]{1,4}))$/);
    if (mapped) {
      const address = mapped[1] || [
        parseInt(mapped[2], 16) >> 8,
        parseInt(mapped[2], 16) & 255,
        parseInt(mapped[3], 16) >> 8,
        parseInt(mapped[3], 16) & 255
      ].join(".");
      return net.isIPv4(address) && privateIPv4(address);
    }
  }
  return false;
}

async function urlGuard(value) {
  let url;
  try {
    url = new URL(value);
  } catch (_) {
    return { valid: false, message: "URL must be a valid http or https URL" };
  }
  if (!["http:", "https:"].includes(url.protocol)) return { valid: false, message: "Only http and https URLs are allowed" };
  const allowPrivate = process.env.ALLOW_PRIVATE_TARGETS === "true";
  const host = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();
  if (!allowPrivate && (host === "localhost" || host.endsWith(".localhost") || privateIP(host))) {
    return { valid: false, message: "Private or local targets are not allowed" };
  }
  try {
    const addresses = await dns.lookup(host, { all: true, verbatim: true });
    if (!allowPrivate && addresses.some(({ address }) => privateIP(address))) {
      return { valid: false, message: "Private or local targets are not allowed" };
    }
    return { valid: true, addresses };
  } catch (_) {
    return { valid: false, message: "Target hostname could not be resolved" };
  }
}

module.exports = urlGuard;
