(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  let manifest = null;
  let selectedVehicle = null;
  let selectedTrip = null;
  let toastTimer = null;

  const titles = {
    overview:["Admin Dashboard","Manage your travel website visuals and content."],
    vehicles:["Vehicle Manager","Update the main photo, detail photo and gallery for each vehicle."],
    tempo:["Tempo Gallery","Replace the photos in the homepage Tempo Traveller gallery."],
    trips:["Signature Trips","Manage the homepage destination cards and each city page gallery."],
    homepage:["Homepage Manager","Update the rotating homepage hero images."],
    fares:["Vehicle Fares","Manage vehicle pricing safely."],
    settings:["Settings","Private account and publishing information."]
  };

  function toast(message, error = false) {
    const node = $("#toast");
    node.textContent = message;
    node.className = "toast show" + (error ? " error" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.className = "toast", 4300);
  }
  async function api(action, options = {}) {
    const response = await fetch("/api/admin?action=" + encodeURIComponent(action), {
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "The request could not be completed.");
    return data;
  }
  function showLogin(error = "") {
    $("#loginView").hidden = false;
    $("#adminApp").hidden = true;
    $("#loginError").textContent = error;
  }
  function showApp(username) {
    $("#loginView").hidden = true;
    $("#adminApp").hidden = false;
    $("#signedUsername").textContent = username || "Administrator";
    renderAll();
    showSection("overview");
  }
  async function checkSession() {
    try {
      const session = await api("session");
      if (session.authenticated) {
        manifest = await api("manifest");
        showApp(session.username);
      } else if (!session.configured) {
        showLogin("Admin login needs setup before first sign-in. Add ADMIN_USERNAME, ADMIN_PASSWORD and ADMIN_SESSION_SECRET in Vercel environment variables.");
      }
    } catch (error) {
      showLogin(error.message);
    }
  }
  $("#loginForm").addEventListener("submit", async event => {
    event.preventDefault();
    const button = $(".login-submit");
    const username = $("#adminUsername").value.trim();
    const password = $("#adminPassword").value;
    button.disabled = true;
    $("span", button).textContent = "Signing in…";
    $("#loginError").textContent = "";
    try {
      const result = await api("login", { method:"POST", body:JSON.stringify({ username, password }) });
      manifest = await api("manifest");
      showApp(result.username);
    } catch (error) {
      $("#loginError").textContent = error.message;
    } finally {
      button.disabled = false;
      $("span", button).textContent = "Sign in to dashboard";
    }
  });
  $("#togglePassword").addEventListener("click", () => {
    const field = $("#adminPassword");
    const visible = field.type === "password";
    field.type = visible ? "text" : "password";
    $("#togglePassword").textContent = visible ? "Hide" : "Show";
  });
  $("#signOutBtn").addEventListener("click", async () => {
    try { await api("logout", { method:"POST", body:"{}" }); } catch {}
    showLogin();
    $("#adminPassword").value = "";
  });

  function showSection(id) {
    $$(".admin-section").forEach(section => section.classList.toggle("active", section.id === "section-" + id));
    $$(".nav-item").forEach(button => button.classList.toggle("active", button.dataset.section === id));
    $("#pageTitle").textContent = titles[id][0];
    $("#pageSubtitle").textContent = titles[id][1];
    $("#sidebar").classList.remove("open");
    window.scrollTo({ top:0, behavior:"smooth" });
  }
  $$(".nav-item").forEach(button => button.addEventListener("click", () => showSection(button.dataset.section)));
  $$("[data-go]").forEach(button => button.addEventListener("click", () => showSection(button.dataset.go)));
  $("#mobileMenuBtn").addEventListener("click", () => $("#sidebar").classList.toggle("open"));

  function imageCard(item, label, badge) {
    const card = document.createElement("article");
    card.className = "image-card";
    card.dataset.path = item.path;
    const src = "/" + item.path;
    card.innerHTML = `
      <div class="image-preview"><img src="${src}" alt="${label}" loading="lazy" onerror="this.style.display='none';this.parentElement.insertAdjacentHTML('beforeend','<div class=&quot;no-preview&quot;>Image preview unavailable</div>')"><span class="image-badge">${badge || "WEBSITE IMAGE"}</span></div>
      <div class="image-info"><h4>${label}</h4><code>${item.path}</code>
        <div class="image-actions"><button class="replace-btn" type="button">Choose image</button><button class="save-btn" type="button" disabled>Publish</button></div>
        <input type="file" accept="image/jpeg,image/png,image/webp" hidden>
        <div class="pending-label" hidden>New image selected · preview only</div>
      </div>`;
    const input = $("input[type=file]", card);
    const preview = $("img", card);
    const save = $(".save-btn", card);
    let file = null;
    $(".replace-btn", card).addEventListener("click", () => input.click());
    input.addEventListener("change", () => {
      file = input.files?.[0] || null;
      if (!file) return;
      if (!["image/jpeg","image/png","image/webp"].includes(file.type)) { toast("Choose a JPG, PNG or WebP image.", true); input.value=""; file=null; return; }
      if (file.size > 3.4 * 1024 * 1024) { toast("Please use an image smaller than 3.4 MB.", true); input.value=""; file=null; return; }
      preview.src = URL.createObjectURL(file);
      card.classList.add("pending");
      $(".pending-label", card).hidden = false;
      save.disabled = false;
    });
    save.addEventListener("click", async () => {
      if (!file) return;
      save.disabled = true;
      save.textContent = "Publishing…";
      try {
        const base64 = await fileToBase64(file);
        const result = await api("upload", { method:"POST", body:JSON.stringify({ path:item.path, fileName:file.name, mimeType:file.type, contentBase64:base64 }) });
        card.classList.remove("pending");
        $(".pending-label", card).textContent = "Published to GitHub";
        $(".pending-label", card).hidden = false;
        preview.src = "/" + item.path + "?v=" + Date.now();
        file = null;
        input.value = "";
        toast(result.message || "Image published successfully.");
      } catch (error) {
        toast(error.message, true);
      } finally {
        save.textContent = "Publish";
        save.disabled = !file;
      }
    });
    return card;
  }
  function fileToBase64(file) {
    return new Promise((resolve,reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
  function renderImageGrid(container, items, labeler, badge) {
    container.innerHTML = "";
    items.forEach((item,index) => container.appendChild(imageCard(item, labeler(item,index), badge)));
  }
  function renderVehicleList() {
    const list = $("#vehicleList");
    list.innerHTML = "";
    manifest.vehicles.forEach(vehicle => {
      const button = document.createElement("button");
      button.className = "selector-option" + (selectedVehicle?.id === vehicle.id ? " active" : "");
      button.innerHTML = `<span class="seat">${vehicle.capacity.split(" ")[0]}</span><span>${vehicle.name}</span><small>›</small>`;
      button.addEventListener("click", () => { selectedVehicle=vehicle; renderVehicleList(); renderVehicleEditor(); });
      list.appendChild(button);
    });
  }
  function renderVehicleEditor() {
    const editor = $("#vehicleEditor");
    if (!selectedVehicle) return;
    editor.innerHTML = `<div class="editor-head"><div><h3>${selectedVehicle.name}</h3><p>${selectedVehicle.capacity} · ${selectedVehicle.page}</p></div><span class="editor-tag">6 IMAGE VIEWS</span></div><div class="image-grid" id="vehicleImageGrid"></div>`;
    const items = [
      {path:selectedVehicle.main,label:"Main image — vehicle page hero"},
      {path:selectedVehicle.detail,label:"Detail image — side / close-up"},
      ...selectedVehicle.gallery.map((path,i)=>({path,label:"Vehicle gallery — image 0"+(i+1)}))
    ];
    renderImageGrid($("#vehicleImageGrid"),items,(item)=>item.label,"VEHICLE");
  }
  function renderTripList() {
    const list = $("#tripList");
    list.innerHTML = "";
    manifest.trips.forEach(trip => {
      const button = document.createElement("button");
      button.className = "trip-option" + (selectedTrip?.id === trip.id ? " active" : "");
      button.innerHTML = `<span class="trip-mark">⌖</span><span class="trip-name"><b>${trip.name}</b><small>${trip.region}</small></span><small>›</small>`;
      button.addEventListener("click", () => { selectedTrip=trip; renderTripList(); renderTripEditor(); });
      list.appendChild(button);
    });
  }
  function renderTripEditor() {
    const editor = $("#tripEditor");
    if (!selectedTrip) return;
    const items = [
      {path:selectedTrip.home,label:"Homepage trip card image"},
      {path:selectedTrip.main,label:"City page main / hero image"},
      ...selectedTrip.gallery.map((path,i)=>({path,label:"Trip gallery — image 0"+(i+1)}))
    ];
    editor.innerHTML = `<div class="editor-head"><div><h3>${selectedTrip.name}</h3><p>${selectedTrip.region} · Main page photo + four gallery photos</p></div><span class="editor-tag">6 IMAGE VIEWS</span></div><div class="image-grid" id="tripImageGrid"></div>`;
    renderImageGrid($("#tripImageGrid"),items,(item)=>item.label,"DESTINATION");
  }
  function renderAll() {
    renderVehicleList();
    renderTripList();
    renderImageGrid($("#tempoGrid"),manifest.tempoGallery,(item,i)=>item.title,"TEMPO GALLERY");
    renderImageGrid($("#homepageGrid"),manifest.homepage,(item,i)=>item.title,"HOMEPAGE HERO");
    const fares = $("#fareVehicleList");
    fares.innerHTML = "";
    manifest.vehicles.forEach(v => {
      const row = document.createElement("div");
      row.className = "fare-vehicle-row";
      row.innerHTML = `<div><b>${v.name}</b><small>${v.capacity} · ${v.page}</small></div><span>PRICE EDITOR IN SETUP</span>`;
      fares.appendChild(row);
    });
  }
  checkSession();
})();