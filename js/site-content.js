(function () {
  const fallback = {
    hero: { eyebrow: "PREMIUM TEMPO TRAVELLER RENTALS", title: "Travel together.\\nTravel beautifully.", description: "Tempo Travellers | Group Trips | Family Tours | Outstation Travel", image: "assets/images/site/hero-main.png" },
    booking: { title: "Tell us your date and destination.", description: "Share four quick details. We’ll prepare your booking request on WhatsApp.", image: "assets/images/site/tamilnadu-tour.jpg" },
    contact: { whatsapp: "919003085856", phone: "+91 90030 85856" },
    footer: { description: "Premium group travel from Chennai. Comfortable vehicles, thoughtful service and journeys planned around you." }
  };
  function setText(el, value) { if (el && typeof value === "string") el.textContent = value; }
  function apply(data) {
    const c = { ...fallback, ...(data || {}) };
    const hero = c.hero || fallback.hero;
    const h = document.querySelector(".hero-copy h1");
    if (h && typeof hero.title === "string") h.innerHTML = hero.title.split("\\n").map((line, i) => i ? "<br><em>" + escapeHtml(line) + "</em>" : escapeHtml(line)).join("");
    setText(document.querySelector(".hero-copy .eyebrow"), hero.eyebrow);
    setText(document.querySelector(".hero-copy > p"), hero.description);
    const firstSlide = document.querySelector(".hero-slide");
    if (firstSlide && hero.image) firstSlide.style.backgroundImage = "url('" + safeAsset(hero.image) + "')";
    const booking = c.booking || fallback.booking;
    setText(document.querySelector("#booking .banner-content h3"), booking.title);
    setText(document.querySelector("#booking .banner-content p"), booking.description);
    const banner = document.querySelector("#booking .banner");
    if (banner && booking.image) banner.style.backgroundImage = "url('" + safeAsset(booking.image) + "')";
    setText(document.querySelector(".rg-footer-brand p"), (c.footer || fallback.footer).description);
    const wa = String((c.contact || fallback.contact).whatsapp || "").replace(/\D/g, "");
    if (wa) document.querySelectorAll('a[href*="wa.me/"]').forEach(a => {
      try { const u = new URL(a.href); u.pathname = "/" + wa; a.href = u.toString(); } catch {}
    });
    const phone = String((c.contact || fallback.contact).phone || "");
    if (phone) document.querySelectorAll('a[href^="tel:"]').forEach(a => { a.href = "tel:" + phone.replace(/[^+\d]/g, ""); if (a.closest(".rg-footer-contact")) a.textContent = phone; });
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch])); }
  function safeAsset(s) { return String(s).replace(/[\\'"]/g, ""); }
  fetch("/data/site-content.json", { cache: "no-store" }).then(r => r.ok ? r.json() : fallback).then(apply).catch(() => apply(fallback));
})();
