const crypto = require("crypto");
const COOKIE = "rg_admin_session";
const MAX_AGE = 8 * 60 * 60;
module.exports.config = { api: { bodyParser: { sizeLimit: "1mb" } } };
function sign(value) {
  return crypto.createHmac("sha256", process.env.ADMIN_SESSION_SECRET || "").update(value).digest("hex");
}
function safeEqual(a, b) {
  const aa = Buffer.from(String(a || ""));
  const bb = Buffer.from(String(b || ""));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}
function cookieOptions(maxAge) {
  return `${COOKIE}=; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}
function validSession(req) {
  const raw = (req.headers.cookie || "").split(";").map(x => x.trim()).find(x => x.startsWith(COOKIE + "="));
  if (!raw) return false;
  const token = decodeURIComponent(raw.slice(COOKIE.length + 1));
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [user, exp, signature] = parts;
  if (!/^\d+$/.test(exp) || Number(exp) < Math.floor(Date.now() / 1000)) return false;
  return safeEqual(signature, sign(user + "." + exp)) && safeEqual(user, process.env.ADMIN_USERNAME);
}
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  console.log("[rg-admin-session] request", req.method, "bodyParsed", !!req.body);
  if (req.method === "GET") return res.status(200).json({ authenticated: validSession(req) });
  if (req.method === "DELETE") {
    res.setHeader("Set-Cookie", cookieOptions(0));
    return res.status(200).json({ ok: true });
  }
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  let body = req.body || {};
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (_) { body = {}; } }
  const { username, password } = body;
  if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD || !process.env.ADMIN_SESSION_SECRET) {
    return res.status(500).json({ error: "Admin login is not configured in Vercel." });
  }
  if (!safeEqual(username, process.env.ADMIN_USERNAME) || !safeEqual(password, process.env.ADMIN_PASSWORD)) {
    return res.status(401).json({ error: "Incorrect username or password." });
  }
  const user = process.env.ADMIN_USERNAME;
  const exp = String(Math.floor(Date.now() / 1000) + MAX_AGE);
  const value = user + "." + exp;
  const token = value + "." + sign(value);
  res.setHeader("Set-Cookie", `${COOKIE}=${encodeURIComponent(token)}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${MAX_AGE}`);
  return res.status(200).json({ ok: true });
};