const crypto = require("crypto");
const manifest = require("../admin/manifest.json");

const COOKIE = "rg_admin_session";
const SESSION_SECONDS = 60 * 60 * 8;
const OWNER_REPO = process.env.GITHUB_REPOSITORY || "officialdeepak406-dot/Rg-travel-";
const GITHUB_BRANCH = process.env.GITHUB_BRANCH || "main";

function reply(res, status, body, extraHeaders = {}) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, max-age=0");
  Object.entries(extraHeaders).forEach(([k, v]) => res.setHeader(k, v));
  return res.status(status).json(body);
}
function safeEqual(a, b) {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}
function sign(value) {
  return crypto.createHmac("sha256", process.env.ADMIN_SESSION_SECRET).update(value).digest("base64url");
}
function makeSession(username) {
  const payload = Buffer.from(JSON.stringify({ username, exp: Date.now() + SESSION_SECONDS * 1000 })).toString("base64url");
  return payload + "." + sign(payload);
}
function readSession(req) {
  const cookie = req.headers.cookie || "";
  const token = cookie.split(";").map(v => v.trim()).find(v => v.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  if (!token || !process.env.ADMIN_SESSION_SECRET) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature || !safeEqual(signature, sign(payload))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.username || !data.exp || data.exp < Date.now()) return null;
    return data;
  } catch { return null; }
}
function cookieHeader(value, maxAge) {
  return `${COOKIE}=${value}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}
function allowedPaths() {
  const paths = new Set();
  const add = p => { if (p) paths.add(p); };
  manifest.homepage.forEach(x => add(x.path));
  manifest.tempoGallery.forEach(x => add(x.path));
  manifest.vehicles.forEach(v => { add(v.main); add(v.detail); v.gallery.forEach(add); });
  manifest.trips.forEach(t => { add(t.home); add(t.main); t.gallery.forEach(add); });
  return paths;
}
async function githubRequest(path, options = {}) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("GITHUB_TOKEN is not configured in Vercel.");
  const response = await fetch("https://api.github.com/repos/" + OWNER_REPO + "/contents/" + path.split("/").map(encodeURIComponent).join("/") + "?ref=" + encodeURIComponent(GITHUB_BRANCH), {
    ...options,
    headers: {
      "Accept": "application/vnd.github+json",
      "Authorization": "Bearer " + token,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  return response;
}

module.exports = async function handler(req, res) {
  const action = String(req.query.action || "");
  const configured = Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD && process.env.ADMIN_SESSION_SECRET);
  if (action === "login" && req.method === "POST") {
    if (!configured) return reply(res, 503, { error: "Admin login is not configured yet. Add the required Vercel environment variables first." });
    const { username, password } = req.body || {};
    if (!safeEqual(username, process.env.ADMIN_USERNAME) || !safeEqual(password, process.env.ADMIN_PASSWORD)) {
      return reply(res, 401, { error: "Incorrect username or password." });
    }
    const token = makeSession(process.env.ADMIN_USERNAME);
    return reply(res, 200, { ok: true, username: process.env.ADMIN_USERNAME }, { "Set-Cookie": cookieHeader(token, SESSION_SECONDS) });
  }
  if (action === "logout" && req.method === "POST") {
    return reply(res, 200, { ok: true }, { "Set-Cookie": cookieHeader("", 0) });
  }
  if (action === "session" && req.method === "GET") {
    const session = readSession(req);
    return reply(res, 200, { authenticated: Boolean(session), username: session?.username || null, configured });
  }
  const session = readSession(req);
  if (!session) return reply(res, 401, { error: "Please sign in to continue." });
  if (action === "manifest" && req.method === "GET") {
    return reply(res, 200, manifest);
  }
  if (action === "upload" && req.method === "POST") {
    const { path, contentBase64, mimeType, fileName } = req.body || {};
    if (!allowedPaths().has(path)) return reply(res, 403, { error: "This image slot is not approved for editing." });
    const allowedMime = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
    const ext = String(path).slice(String(path).lastIndexOf(".")).toLowerCase();
    if (!allowedMime[mimeType] || allowedMime[mimeType] !== ext) {
      return reply(res, 415, { error: "Please upload a JPG, PNG or WebP image matching this image slot." });
    }
    if (typeof contentBase64 !== "string" || contentBase64.length < 20 || contentBase64.length > 4700000) {
      return reply(res, 413, { error: "Image is too large. Please use an image under 3.4 MB." });
    }
    try {
      const current = await githubRequest(path);
      if (!current.ok) {
        const detail = await current.json().catch(() => ({}));
        return reply(res, current.status === 404 ? 404 : 502, { error: detail.message || "Could not read the existing GitHub image." });
      }
      const existing = await current.json();
      const put = await githubRequest(path, {
        method: "PUT",
        body: JSON.stringify({
          message: "Admin: replace " + path.split("/").pop(),
          content: contentBase64,
          sha: existing.sha,
          branch: GITHUB_BRANCH
        })
      });
      const result = await put.json().catch(() => ({}));
      if (!put.ok) return reply(res, 502, { error: result.message || "GitHub could not save this image." });
      return reply(res, 200, { ok: true, path, commit: result.commit?.html_url || null, fileName: fileName || null, message: "Image saved to GitHub. Vercel will deploy the update automatically." });
    } catch (error) {
      return reply(res, 500, { error: error.message || "Image upload failed." });
    }
  }
  return reply(res, 405, { error: "Unsupported admin action." }, { Allow: "GET, POST" });
};
