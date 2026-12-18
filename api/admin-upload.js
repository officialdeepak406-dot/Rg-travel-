const { requireAdmin } = require("./_lib/auth");
module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!requireAdmin(req, res)) return;
  try {
    if (!process.env.GITHUB_TOKEN) throw new Error("GITHUB_TOKEN is not configured in Vercel");
    const { name, data } = req.body || {};
    if (!name || !data || typeof data !== "string" || !data.startsWith("data:image/")) return res.status(400).json({ error: "Choose a valid image." });
    const match = data.match(/^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) return res.status(400).json({ error: "Only PNG, JPG, WEBP and GIF images are supported." });
    const bytes = Buffer.from(match[2], "base64");
    if (bytes.length > 2.5 * 1024 * 1024) return res.status(413).json({ error: "Image must be 2.5 MB or smaller." });
    const ext = match[1] === "jpeg" ? "jpg" : match[1];
    const safe = String(name).toLowerCase().replace(/\.[^.]+$/, "").replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "rg-image";
    const path = `assets/images/uploads/${safe}-${Date.now()}.${ext}`;
    const owner = process.env.GITHUB_OWNER || "officialdeepak406-dot";
    const repo = process.env.GITHUB_REPO || "Rg-travel-";
    const branch = process.env.GITHUB_BRANCH || "main";
    const r = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${path}`, {
      method: "PUT",
      headers: { Authorization: "Bearer " + process.env.GITHUB_TOKEN, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Upload website image from RG Travel admin", content: match[2], branch })
    });
    const result = await r.json();
    if (!r.ok) throw new Error(result.message || "GitHub image upload failed");
    return res.status(200).json({ ok: true, path, url: result.content && result.content.path ? "/" + result.content.path : "/" + path });
  } catch (e) { return res.status(500).json({ error: e.message || "Image upload failed." }); }
};
