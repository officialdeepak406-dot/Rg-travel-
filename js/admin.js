const $ = id => document.getElementById(id);
let siteContent = {};
async function request(url, options = {}) {
  const response = await fetch(url, { credentials: "same-origin", ...options, headers: { "Content-Type": "application/json", ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}
function showDashboard() { $("loginView").hidden=true; $("dashboardView").hidden=false; $("logoutBtn").hidden=false; $("pageTitle").textContent="Admin Dashboard"; }
function showLogin() { $("loginView").hidden=false; $("dashboardView").hidden=true; $("logoutBtn").hidden=true; $("pageTitle").textContent="Admin Login"; }
function fillForm(c) {
  const hero=c.hero||{}, booking=c.booking||{}, contact=c.contact||{}, footer=c.footer||{};
  $("heroTitle").value=hero.title||""; $("heroEyebrow").value=hero.eyebrow||""; $("heroDescription").value=hero.description||""; $("heroImage").value=hero.image||"";
  $("bookingTitle").value=booking.title||""; $("bookingDescription").value=booking.description||""; $("bookingImage").value=booking.image||"";
  $("whatsapp").value=contact.whatsapp||""; $("phone").value=contact.phone||""; $("footerDescription").value=footer.description||"";
  renderVehicles(c.vehicles||[]);
}
function esc(s) { return String(s??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch])); }
function renderVehicles(list) {
  const root=$("vehicleManager");
  if(!list.length){root.innerHTML='<p class="vehicle-loading">No vehicles found in website content.</p>';return;}
  root.innerHTML=list.map((v,i)=>`
    <article class="vehicle-editor" data-key="${esc(v.key)}">
      <div class="vehicle-editor-head"><div><span class="vehicle-seat-tag">${esc(v.key)} SEATER</span><h4>${esc(v.title)}</h4></div><span class="vehicle-image-count">${(v.gallery||[]).length} gallery images</span></div>
      <div class="field-grid">
        <div class="field"><label>Vehicle name</label><input class="v-title" maxlength="100" value="${esc(v.title)}"></div>
        <div class="field"><label>Short description</label><input class="v-description" maxlength="240" value="${esc(v.description)}"></div>
        <div class="field full"><label>Vehicle cover image</label><div class="vehicle-image-row"><input class="v-cover" value="${esc(v.cover)}" placeholder="assets/images/..."><label class="upload-btn">Replace cover<input type="file" class="vehicle-upload" data-target="cover" accept="image/png,image/jpeg,image/webp,image/gif" hidden></label><button type="button" class="small-danger clear-cover">Remove</button></div></div>
      </div>
      <div class="vehicle-gallery-head"><div><b>Vehicle gallery</b><small>Add more photos or remove any existing photo.</small></div><button type="button" class="small-add add-gallery">+ Add image</button></div>
      <div class="vehicle-gallery-list">${(v.gallery||[]).map((g,j)=>galleryRow(g,j)).join("")}</div>
    </article>`).join("");
}
function galleryRow(g={},i) {
  return `<div class="vehicle-gallery-row"><div class="field"><label>Image path</label><input class="g-src" value="${esc(g.src||"")}" placeholder="Upload an image or paste its path"></div><div class="field gallery-label-field"><label>Image label</label><input class="g-label" maxlength="40" value="${esc(g.label||"PHOTO")}"></div><label class="upload-btn gallery-upload-btn">Upload<input type="file" class="vehicle-upload" data-target="gallery" accept="image/png,image/jpeg,image/webp,image/gif" hidden></label><button type="button" class="small-danger remove-gallery">Remove</button></div>`;
}
function readForm() {
  const vehicles=[...document.querySelectorAll(".vehicle-editor")].map(card=>({
    key:card.dataset.key,
    title:card.querySelector(".v-title").value.trim(),
    description:card.querySelector(".v-description").value.trim(),
    cover:card.querySelector(".v-cover").value.trim(),
    cardImage:card.querySelector(".v-cover").value.trim(),
    gallery:[...card.querySelectorAll(".vehicle-gallery-row")].map(row=>({src:row.querySelector(".g-src").value.trim(),label:row.querySelector(".g-label").value.trim()})).filter(g=>g.src)
  }));
  return {
    ...siteContent,
    hero:{...(siteContent.hero||{}),title:$("heroTitle").value.trim(),eyebrow:$("heroEyebrow").value.trim(),description:$("heroDescription").value.trim(),image:$("heroImage").value.trim()},
    booking:{...(siteContent.booking||{}),title:$("bookingTitle").value.trim(),description:$("bookingDescription").value.trim(),image:$("bookingImage").value.trim()},
    contact:{...(siteContent.contact||{}),whatsapp:$("whatsapp").value.replace(/[^0-9]/g,""),phone:$("phone").value.trim()},
    footer:{...(siteContent.footer||{}),description:$("footerDescription").value.trim()},
    vehicles
  };
}
async function loadContent() { const data=await request("/api/admin-content",{method:"GET"}); siteContent=data.content||{}; fillForm(siteContent); }
async function uploadImage(file,field,label) {
  if(!file)return;
  if(file.size>2.5*1024*1024)throw new Error("Please choose an image smaller than 2.5 MB.");
  const reader=new FileReader();
  const dataUrl=await new Promise((resolve,reject)=>{reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error("Could not read image."));reader.readAsDataURL(file);});
  const textNode=[...label.childNodes].find(node=>node.nodeType===3);const old=textNode?textNode.textContent:"Upload";if(textNode)textNode.textContent="Uploading…";
  try{const result=await request("/api/admin-upload",{method:"POST",body:JSON.stringify({name:file.name,data:dataUrl})});field.value=result.url||result.path;$("saveMessage").textContent="Image uploaded to GitHub. Click Save & publish changes to apply it."; }
  finally{if(textNode)textNode.textContent=old;}
}
document.addEventListener("DOMContentLoaded",async()=>{
  $("loginForm").addEventListener("submit",async e=>{e.preventDefault();$("loginMessage").textContent="Signing in…";try{await request("/api/admin-login",{method:"POST",body:JSON.stringify({password:$("password").value})});$("password").value="";showDashboard();await loadContent();}catch(err){$("loginMessage").textContent=err.message;}});
  $("contentForm").addEventListener("submit",async e=>{e.preventDefault();const btn=$("saveBtn");btn.disabled=true;$("saveMessage").textContent="Saving to GitHub…";try{const next=readForm();const result=await request("/api/admin-content",{method:"PUT",body:JSON.stringify({content:next})});siteContent=next;$("saveMessage").textContent=result.message||"Saved successfully.";}catch(err){$("saveMessage").textContent=err.message;}finally{btn.disabled=false;}});
  $("logoutBtn").addEventListener("click",async()=>{try{await request("/api/admin-logout",{method:"POST",body:"{}"});}finally{showLogin();}});
  for(const [inputId,fieldId] of [["heroUpload","heroImage"],["bookingUpload","bookingImage"]]){const input=$(inputId),label=input.closest("label");input.addEventListener("change",async()=>{try{await uploadImage(input.files[0],$(fieldId),label);}catch(err){$("saveMessage").textContent=err.message;}input.value="";});}
  $("vehicleManager").addEventListener("click",e=>{
    const card=e.target.closest(".vehicle-editor");if(!card)return;
    if(e.target.closest(".clear-cover")){card.querySelector(".v-cover").value="";return;}
    if(e.target.closest(".remove-gallery")){e.target.closest(".vehicle-gallery-row").remove();return;}
    if(e.target.closest(".add-gallery")){const list=card.querySelector(".vehicle-gallery-list");list.insertAdjacentHTML("beforeend",galleryRow({src:"",label:"NEW PHOTO"}));return;}
  });
  $("vehicleManager").addEventListener("change",async e=>{
    const input=e.target.closest(".vehicle-upload");if(!input)return;
    const card=input.closest(".vehicle-editor");const row=input.closest(".vehicle-gallery-row");const field=input.dataset.target==="cover"?card.querySelector(".v-cover"):row.querySelector(".g-src");const label=input.closest("label");
    try{await uploadImage(input.files[0],field,label);}catch(err){$("saveMessage").textContent=err.message;}input.value="";
  });
  try{await loadContent();showDashboard();}catch(err){showLogin();}
});
