const crypto = require("crypto");

function secret() {
  if (!process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_SESSION_SECRET.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET is not configured");
  }
  return process.env.ADMIN_SESSION_SECRET;
}
function sign(value) {
  return crypto.createHmac("sha256", secret()).update(value).digest("base64url");
}
function cookieValue(req) {
  const raw = req.headers.cookie || "";
  const item = raw.split(";").map(v => v.trim()).find(v => v.startsWith("rg_admin="));
  return item ? decodeURIComponent(item.slice("rg_admin=".length)) : "";
}
function createSession() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + 8 * 60 * 60 * 1000 })).toString("base64url");
  return payload + "." + sign(payload);
}
function validSession(req) {
  try {
    const token = cookieValue(req);
    const [payload, signature] = token.split(".");
    if (!payload || !signature) return false;
    const expected = sign(payload);
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return Number(data.exp) > Date.now();
  } catch { return false; }
}
function requireAdmin(req, res) {
  if (validSession(req)) return true;
  res.status(401).json({ error: "Please sign in again." });
  return false;
}
function cookieOptions(value, maxAge) {
  return `rg_admin=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;
}
module.exports = { createSession, requireAdmin, cookieOptions };
