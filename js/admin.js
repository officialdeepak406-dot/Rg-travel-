const $ = id => document.getElementById(id);
let siteContent = {};
async function request(url, options = {}) {
  const response = await fetch(url, { credentials: "same-origin", ...options, headers: { "Content-Type": "application/json", ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}
function showDashboard() {
  $("loginView").hidden = true;
  $("dashboardView").hidden = false;
  $("logoutBtn").hidden = false;
  $("pageTitle").textContent = "Admin Dashboard";
}
function showLogin() {
  $("loginView").hidden = false;
  $("dashboardView").hidden = true;
  $("logoutBtn").hidden = true;
  $("pageTitle").textContent = "Admin Login";
}
function fillForm(c) {
  const hero = c.hero || {}, booking = c.booking || {}, contact = c.contact || {}, footer = c.footer || {};
  $("heroTitle").value = hero.title || "";
  $("heroEyebrow").value = hero.eyebrow || "";
  $("heroDescription").value = hero.description || "";
  $("heroImage").value = hero.image || "";
  $("bookingTitle").value = booking.title || "";
  $("bookingDescription").value = booking.description || "";
  $("bookingImage").value = booking.image || "";
  $("whatsapp").value = contact.whatsapp || "";
  $("phone").value = contact.phone || "";
  $("footerDescription").value = footer.description || "";
}
function readForm() {
  return {
    ...siteContent,
    hero: { ...(siteContent.hero || {}), title: $("heroTitle").value.trim(), eyebrow: $("heroEyebrow").value.trim(), description: $("heroDescription").value.trim(), image: $("heroImage").value.trim() },
    booking: { ...(siteContent.booking || {}), title: $("bookingTitle").value.trim(), description: $("bookingDescription").value.trim(), image: $("bookingImage").value.trim() },
    contact: { ...(siteContent.contact || {}), whatsapp: $("whatsapp").value.replace(/\D/g, ""), phone: $("phone").value.trim() },
    footer: { ...(siteContent.footer || {}), description: $("footerDescription").value.trim() }
  };
}
async function loadContent() {
  const data = await request("/api/admin-content", { method: "GET" });
  siteContent = data.content || {};
  fillForm(siteContent);
}
async function uploadImage(file, fieldId, label) {
  if (!file) return;
  if (file.size > 4 * 1024 * 1024) throw new Error("Please choose an image smaller than 4 MB.");
  const reader = new FileReader();
  const dataUrl = await new Promise((resolve, reject) => { reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error("Could not read image.")); reader.readAsDataURL(file); });
  label.textContent = "Uploading…";
  try {
    const result = await request("/api/admin-upload", { method: "POST", body: JSON.stringify({ name: file.name, data: dataUrl }) });
    $(fieldId).value = result.url || result.path;
    $("saveMessage").textContent = "Image uploaded to GitHub. Save & publish to apply it to the website.";
  } finally { label.textContent = "Upload image"; }
}
document.addEventListener("DOMContentLoaded", async () => {
  $("loginForm").addEventListener("submit", async e => {
    e.preventDefault(); $("loginMessage").textContent = "Signing in…";
    try {
      await request("/api/admin-login", { method: "POST", body: JSON.stringify({ password: $("password").value }) });
      $("password").value = ""; showDashboard(); await loadContent();
    } catch (err) { $("loginMessage").textContent = err.message; }
  });
  $("contentForm").addEventListener("submit", async e => {
    e.preventDefault(); const btn = $("saveBtn"); btn.disabled = true; $("saveMessage").textContent = "Saving to GitHub…";
    try {
      const result = await request("/api/admin-content", { method: "PUT", body: JSON.stringify({ content: readForm() }) });
      siteContent = readForm(); $("saveMessage").textContent = result.message || "Saved successfully.";
    } catch (err) { $("saveMessage").textContent = err.message; }
    finally { btn.disabled = false; }
  });
  $("logoutBtn").addEventListener("click", async () => { try { await request("/api/admin-logout", { method: "POST", body: "{}" }); } finally { showLogin(); } });
  for (const [inputId, fieldId] of [["heroUpload","heroImage"],["bookingUpload","bookingImage"]]) {
    const input = $(inputId), label = input.closest("label");
    input.addEventListener("change", async () => { try { await uploadImage(input.files[0], fieldId, label); } catch (err) { $("saveMessage").textContent = err.message; label.textContent = "Upload image"; } input.value = ""; });
  }
  try { await loadContent(); showDashboard(); }
  catch (err) { if (err.message.includes("sign in") || err.message.includes("Please sign")) showLogin(); else showLogin(); }
});
