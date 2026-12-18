const $ = id => document.getElementById(id);
let siteContent = {};
let vehicleDraft = [];
let activeImageCategory = "homepage";

async function request(url, options = {}) {
  const response = await fetch(url, { credentials: "same-origin", ...options, headers: { "Content-Type": "application/json", ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}
function showDashboard() { $("loginView").hidden=true; $("dashboardView").hidden=false; $("logoutBtn").hidden=false; $("pageTitle").textContent="Image Manager"; }
function showLogin() { $("loginView").hidden=false; $("dashboardView").hidden=true; $("logoutBtn").hidden=true; $("pageTitle").textContent="Admin Login"; }
function esc(s) { return String(s??"").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch])); }
function normalizeVehicles(list) {
  return (Array.isArray(list)?list:[]).map(v=>({...v,gallery:(Array.isArray(v.gallery)?v.gallery:[]).map(g=>Array.isArray(g)?{src:g[0]||"",label:g[1]||"PHOTO"}:{src:g.src||"",label:g.label||"PHOTO"})}));
}
function fillForm(c) {
  const hero=c.hero||{}, booking=c.booking||{}, contact=c.contact||{}, footer=c.footer||{};
  $("heroTitle").value=hero.title||""; $("heroEyebrow").value=hero.eyebrow||""; $("heroDescription").value=hero.description||""; $("heroImage").value=hero.image||"";
  $("bookingTitle").value=booking.title||""; $("bookingDescription").value=booking.description||""; $("bookingImage").value=booking.image||"";
  $("whatsapp").value=contact.whatsapp||""; $("phone").value=contact.phone||""; $("footerDescription").value=footer.description||"";
  vehicleDraft=normalizeVehicles(c.vehicles);
  renderImageManager();
}
function previewPath(path) {
  if(!path)return "";
  if(path.startsWith("http://")||path.startsWith("https://")||path.startsWith("/"))return path;
  return "/"+path.replace(/^\\.\\//,"");
}
function imageCard(title,subtitle,path,target,emptyText) {
  const preview=path?'<img src="'+esc(previewPath(path))+'" alt="'+esc(title)+'" loading="lazy" onerror="this.style.display=\\'none\\';this.nextElementSibling.hidden=false">':"";
  return '<article class="im-card" data-target="'+esc(target)+'"><div class="im-preview">'+preview+'<div class="im-empty" '+(path?"hidden":"")+'><b>▧</b><span>'+esc(emptyText||"No image selected")+'</span></div><span class="im-source">GITHUB</span></div><div class="im-card-info"><div><b>'+esc(title)+'</b><small>'+esc(subtitle||path||"No image path")+'</small></div></div><div class="im-actions"><label class="im-replace">Replace<input type="file" class="im-file" accept="image/png,image/jpeg,image/webp,image/gif" hidden></label><button type="button" class="im-remove" data-action="remove">Remove</button></div></article>';
}
function categoryTabs() {
  const tabs=[{id:"homepage",label:"Homepage"},{id:"booking",label:"Booking Banner"}].concat(vehicleDraft.map(v=>({id:"vehicle:"+v.key,label:v.key+" Seater"})));
  return '<div class="im-tabs" role="tablist">'+tabs.map(t=>'<button type="button" class="im-tab '+(activeImageCategory===t.id?"active":"")+'" data-category="'+esc(t.id)+'">'+esc(t.label)+'</button>').join("")+'</div>';
}
function renderImageManager() {
  const root=$("imageManager");if(!root)return;
  let cards="",heading="",description="",count=1;
  if(activeImageCategory==="homepage"){
    heading="Homepage images";description="Main homepage banner image.";
    cards=imageCard("Homepage hero","Main homepage banner",$("heroImage").value,"hero");
  } else if(activeImageCategory==="booking"){
    heading="Booking banner";description="Image displayed above the booking form.";
    cards=imageCard("Booking banner","Booking section background",$("bookingImage").value,"booking");
  } else {
    const key=activeImageCategory.split(":")[1],v=vehicleDraft.find(item=>String(item.key)===key);
    if(!v){activeImageCategory="homepage";renderImageManager();return;}
    heading=(v.title||key+" Seater")+" images";description="Replace the cover image or manage every photo in this vehicle's gallery.";
    cards=imageCard((v.title||key+" Seater")+" · Cover","Fleet card and vehicle detail cover",v.cover||"","cover:"+key);
    cards+=(v.gallery||[]).map((g,i)=>imageCard((v.title||"Vehicle")+" · Image "+String(i+1).padStart(2,"0"),g.label||g.src,g.src,"gallery:"+key+":"+i)).join("");
    count=(v.gallery||[]).length+1;
    cards+='<article class="im-add-card"><div class="im-add-symbol">＋</div><b>Add another photo</b><small>Add a new image to this vehicle\\'s live gallery.</small><label class="im-add-btn">Upload image<input type="file" class="im-file" data-target="gallery-new:'+esc(key)+'" accept="image/png,image/jpeg,image/webp,image/gif" hidden></label></article>';
  }
  root.innerHTML=categoryTabs()+'<div class="im-section-heading"><div><h4>'+esc(heading)+'</h4><p>'+esc(description)+'</p></div><span class="im-count">'+count+' image slots</span></div><div class="im-grid">'+cards+'</div>';
}
function readForm() {
  return {
    ...siteContent,
    hero:{...(siteContent.hero||{}),title:$("heroTitle").value.trim(),eyebrow:$("heroEyebrow").value.trim(),description:$("heroDescription").value.trim(),image:$("heroImage").value.trim()},
    booking:{...(siteContent.booking||{}),title:$("bookingTitle").value.trim(),description:$("bookingDescription").value.trim(),image:$("bookingImage").value.trim()},
    contact:{...(siteContent.contact||{}),whatsapp:$("whatsapp").value.replace(/[^0-9]/g,""),phone:$("phone").value.trim()},
    footer:{...(siteContent.footer||{}),description:$("footerDescription").value.trim()},
    vehicles:vehicleDraft.map(v=>({...v,cardImage:v.cover||"",gallery:(v.gallery||[]).filter(g=>g.src).map(g=>({src:g.src,label:g.label||"PHOTO"}))}))
  };
}
async function loadContent() {
  const data=await request("/api/admin-content",{method:"GET"});
  siteContent=data.content||{};
  fillForm(siteContent);
}
async function uploadImage(file) {
  if(!file)return null;
  if(file.size>2.5*1024*1024)throw new Error("Please choose an image smaller than 2.5 MB.");
  const reader=new FileReader();
  const dataUrl=await new Promise((resolve,reject)=>{reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error("Could not read image."));reader.readAsDataURL(file);});
  const result=await request("/api/admin-upload",{method:"POST",body:JSON.stringify({name:file.name,data:dataUrl})});
  return result.url||result.path;
}
function updateImageTarget(target,path) {
  const parts=target.split(":");
  if(target==="hero")$("heroImage").value=path;
  else if(target==="booking")$("bookingImage").value=path;
  else if(parts[0]==="cover"){const v=vehicleDraft.find(item=>String(item.key)===parts[1]);if(v){v.cover=path;v.cardImage=path;}}
  else if(parts[0]==="gallery"){const v=vehicleDraft.find(item=>String(item.key)===parts[1]);if(v&&v.gallery[Number(parts[2])])v.gallery[Number(parts[2])].src=path;}
  else if(parts[0]==="gallery-new"){const v=vehicleDraft.find(item=>String(item.key)===parts[1]);if(v)v.gallery.push({src:path,label:"NEW PHOTO"});}
}
function removeImageTarget(target) {
  const parts=target.split(":");
  if(target==="hero")$("heroImage").value="";
  else if(target==="booking")$("bookingImage").value="";
  else if(parts[0]==="cover"){const v=vehicleDraft.find(item=>String(item.key)===parts[1]);if(v){v.cover="";v.cardImage="";}}
  else if(parts[0]==="gallery"){const v=vehicleDraft.find(item=>String(item.key)===parts[1]);if(v)v.gallery.splice(Number(parts[2]),1);}
}
document.addEventListener("DOMContentLoaded",async()=>{
  $("loginForm").addEventListener("submit",async e=>{e.preventDefault();$("loginMessage").textContent="Signing in…";try{await request("/api/admin-login",{method:"POST",body:JSON.stringify({password:$("password").value})});$("password").value="";showDashboard();await loadContent();}catch(err){$("loginMessage").textContent=err.message;}});
  $("contentForm").addEventListener("submit",async e=>{e.preventDefault();const btn=$("saveBtn");btn.disabled=true;$("saveMessage").textContent="Saving to GitHub…";try{const next=readForm();const result=await request("/api/admin-content",{method:"PUT",body:JSON.stringify({content:next})});siteContent=next;$("saveMessage").textContent=result.message||"Saved successfully.";}catch(err){$("saveMessage").textContent=err.message;}finally{btn.disabled=false;}});
  $("logoutBtn").addEventListener("click",async()=>{try{await request("/api/admin-logout",{method:"POST",body:"{}"});}finally{showLogin();}});
  $("imageManager").addEventListener("click",e=>{
    const tab=e.target.closest("[data-category]");if(tab){activeImageCategory=tab.dataset.category;renderImageManager();return;}
    const remove=e.target.closest("[data-action='remove']");if(remove){const card=remove.closest(".im-card");removeImageTarget(card.dataset.target);renderImageManager();$("saveMessage").textContent="Image removed from the pending changes. Click Save & publish changes.";return;}
  });
  $("imageManager").addEventListener("change",async e=>{
    const input=e.target.closest(".im-file");if(!input||!input.files[0])return;
    const target=input.dataset.target||input.closest(".im-card")?.dataset.target;
    $("saveMessage").textContent="Uploading image to GitHub…";
    try{const path=await uploadImage(input.files[0]);updateImageTarget(target,path);renderImageManager();$("saveMessage").textContent="Image uploaded. Click Save & publish changes to apply it to the live website.";}
    catch(err){$("saveMessage").textContent=err.message;}
    finally{input.value="";}
  });
  try{await loadContent();showDashboard();}catch(err){showLogin();}
});
