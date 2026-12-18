const { requireAdmin } = require("./_lib/auth");
const API = "https://api.github.com";
const filePath = "data/site-content.json";
function headers() {
  if (!process.env.GITHUB_TOKEN) throw new Error("GITHUB_TOKEN is not configured in Vercel");
  return { Authorization: "Bearer " + process.env.GITHUB_TOKEN, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
}
function repoPath() {
  const owner = process.env.GITHUB_OWNER || "officialdeepak406-dot";
  const repo = process.env.GITHUB_REPO || "Rg-travel-";
  const branch = process.env.GITHUB_BRANCH || "main";
  return { owner, repo, branch, url: `${API}/repos/${owner}/${repo}/contents/${filePath}` };
}
module.exports = async function handler(req, res) {
  if (!["GET", "PUT"].includes(req.method)) return res.status(405).json({ error: "Method not allowed" });
  if (!requireAdmin(req, res)) return;
  try {
    const cfg = repoPath();
    if (req.method === "GET") {
      const r = await fetch(cfg.url + "?ref=" + encodeURIComponent(cfg.branch), { headers: headers() });
      if (r.status === 404) return res.status(200).json({ content: {} });
      const data = await r.json();
      if (!r.ok) throw new Error(data.message || "Could not read website content from GitHub");
      const content = JSON.parse(Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf8"));
      return res.status(200).json({ content });
    }
    const content = req.body && req.body.content;
    if (!content || typeof content !== "object" || Array.isArray(content)) return res.status(400).json({ error: "Invalid content." });
    const current = await fetch(cfg.url + "?ref=" + encodeURIComponent(cfg.branch), { headers: headers() });
    let sha;
    if (current.ok) sha = (await current.json()).sha;
    const encoded = Buffer.from(JSON.stringify(content, null, 2), "utf8").toString("base64");
    const r = await fetch(cfg.url, {
      method: "PUT", headers: { ...headers(), "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Update RG Travel website content from admin portal", content: encoded, branch: cfg.branch, ...(sha ? { sha } : {}) })
    });
    const result = await r.json();
    if (!r.ok) throw new Error(result.message || "GitHub save failed");
    return res.status(200).json({ ok: true, message: "Saved to GitHub. Vercel will deploy the update shortly.", commit: result.commit && result.commit.sha });
  } catch (e) {
    return res.status(500).json({ error: e.message || "Unable to save changes." });
  }
};
