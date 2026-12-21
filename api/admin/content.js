const crypto = require("crypto");
const COOKIE = "rg_admin_session";

// This admin portal publishes to the verified production repository.
// Keep the write token in Vercel; repository coordinates are not secrets.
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
  const expected = crypto.createHmac("sha256", process.env.ADMIN_SESSION_SECRET || "").update(p[0] + "." + p[1]).digest("hex");
  return equal(p[2], expected) && equal(p[0], process.env.ADMIN_USERNAME);
}

function config() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("GitHub publishing token is missing. Add GITHUB_TOKEN to the Vercel Production environment.");
  return { owner: GITHUB_OWNER, repo: GITHUB_REPO, branch: GITHUB_BRANCH, token };
}

async function github(path, options = {}) {
  const c = config();
  const r = await fetch("https://api.github.com/repos/" + c.owner + "/" + c.repo + "/contents/" + path, {
    ...options,
    headers: {
      "Authorization": "Bearer " + c.token,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 404) throw new Error("GitHub could not find the target file or branch in officialdeepak406-dot/Rg-travel- (main). Check that GITHUB_TOKEN has Contents read/write access.");
    if (r.status === 401 || r.status === 403) throw new Error("GitHub rejected the publishing token. Update GITHUB_TOKEN in Vercel with repository Contents read/write access.");
    throw new Error(data.message || "GitHub request failed (" + r.status + ")");
  }
  return data;
}

module.exports = async function(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!authorized(req)) return res.status(401).json({ error: "Please sign in again." });

  try {
    if (req.method === "GET") {
      const f = await github("data/site-content.json");
      return res.status(200).json({
        content: JSON.parse(Buffer.from(f.content, "base64").toString("utf8")),
        sha: f.sha
      });
    }

    if (req.method === "PUT") {
      const body = req.body || {};
      if (!body.content || typeof body.content !== "object") {
        return res.status(400).json({ error: "Content is missing." });
      }
      const current = await github("data/site-content.json");
      const c = config();
      const saved = await github("data/site-content.json", {
        method: "PUT",
        body: JSON.stringify({
          message: "Update website content from RG admin portal",
          content: Buffer.from(JSON.stringify(body.content, null, 2) + "\n").toString("base64"),
          sha: current.sha,
          branch: c.branch
        })
      });
      return res.status(200).json({ ok: true, commit: saved.commit && saved.commit.sha });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (e) {
    return res.status(500).json({ error: e.message || "Could not publish website content." });
  }
};
