const crypto = require("crypto");
const COOKIE = "rg_admin_session";

const GITHUB_OWNER = "officialdeepak406-dot";
const GITHUB_REPO = "Rg-travel-";
const GITHUB_BRANCH = "main";

function equal(a, b) {
  const x = Buffer.from(String(a || ""));
  const y = Buffer.from(String(b || ""));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function authorized(req) {
  const raw = (req.headers.cookie || "").split(";").map(x => x.trim()).find(x => x.startsWith(COOKIE + "="));
  if (!raw) return false;
  const p = decodeURIComponent(raw.slice(COOKIE.length + 1)).split(".");
  if (p.length !== 3 || !/^\d+$/.test(p[1]) || Number(p[1]) < Date.now() / 1000) return false;
  const sig = crypto.createHmac("sha256", process.env.ADMIN_SESSION_SECRET || "").update(p[0] + "." + p[1]).digest("hex");
  return equal(p[2], sig) && equal(p[0], process.env.ADMIN_USERNAME);
}

// Vercel's default 1 MB parser limit is too small for base64-encoded photos.
module.exports.config = { api: { bodyParser: { sizeLimit: "4mb" } } };

module.exports = async function(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!authorized(req)) return res.status(401).json({ error: "Please sign in again." });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { name, mimeType, base64 } = req.body || {};
    const allowed = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
    if (!allowed[mimeType]) return res.status(400).json({ error: "Use JPG, PNG or WebP images." });
    if (typeof base64 !== "string" || base64.length > 4_200_000) {
      return res.status(413).json({ error: "Image is too large. Please use an image under 3 MB." });
    }

    const bytes = Buffer.from(base64, "base64");
    if (!bytes.length || bytes.length > 3 * 1024 * 1024) {
      return res.status(413).json({ error: "Image must be under 3 MB." });
    }

    const safe = String(name || "image")
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "image";

    const path = "assets/images/admin-uploads/" + safe + "-" + Date.now() + "." + allowed[mimeType];
    const token = process.env.GITHUB_TOKEN;
    if (!token) return res.status(500).json({ error: "GitHub publishing token is missing from Vercel." });

    const r = await fetch("https://api.github.com/repos/" + GITHUB_OWNER + "/" + GITHUB_REPO + "/contents/" + path, {
      method: "PUT",
      headers: {
        "Authorization": "Bearer " + token,
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: "Upload image from RG admin portal",
        content: bytes.toString("base64"),
        branch: GITHUB_BRANCH
      })
    });

    const result = await r.json().catch(() => ({}));
    if (!r.ok) {
      if (r.status === 404) throw new Error("GitHub could not find the target repository or main branch. Confirm GITHUB_TOKEN has Contents read/write access.");
      if (r.status === 401 || r.status === 403) throw new Error("GitHub rejected the publishing token. Update GITHUB_TOKEN in Vercel with repository Contents read/write access.");
      throw new Error(result.message || "GitHub image upload failed.");
    }

    return res.status(200).json({ ok: true, path, commit: result.commit && result.commit.sha });
  } catch (e) {
    return res.status(500).json({ error: e.message || "Image upload failed." });
  }
};

// Keep this after module.exports assignment so Next.js receives the body-parser config.
module.exports.config = { api: { bodyParser: { sizeLimit: "4mb" } } };
