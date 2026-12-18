const crypto = require("crypto");
const { createSession, cookieOptions } = require("./_lib/auth");

module.exports = function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const configured = process.env.ADMIN_PASSWORD;
  if (!configured || configured.length < 12) return res.status(503).json({ error: "Admin login is not configured yet. Set ADMIN_PASSWORD in Vercel." });
  const supplied = String((req.body && req.body.password) || "");
  const a = Buffer.from(supplied);
  const b = Buffer.from(configured);
  const match = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!match) return res.status(401).json({ error: "Incorrect password." });
  res.setHeader("Set-Cookie", cookieOptions(createSession(), 8 * 60 * 60));
  return res.status(200).json({ ok: true });
};
