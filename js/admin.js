const $ = id => document.getElementById(id);
let siteContent = {};
let vehicleDraft = [];
let imageDraft = {};
let activeImageCategory = "homepage";
let activeTripKey = null;

async function request(url, options = {}) {
  const response = await fetch(url, { credentials: "same-origin", ...options, headers: { "Content-Type": "application/json", ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}
function showDashboard() { document.body.classList.add("is-auth"); $("loginView").hidden=true; $("dashboardView").hidden=false; $("logoutBtn").hidden=false; $("pageTitle").textContent="Admin Dashboard"; }
function showLogin() { document.body.classList.remove("is-auth"); $("loginView").hidden=false; $("dashboardView").hidden=true; $("logoutBtn").hidden=true; $("pageTitle").textContent="Admin Login"; }
function esc(s) { return String(s??"").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch])); }
function normalizeVehicles(list) {
  return (Array.isArray(list)?list:[]).map(v=>({...v,cover:v.cover||v.cardImage||"",cardImage:v.cardImage||v.cover||"",gallery:(Array.isArray(v.gallery)?v.gallery:[]).map(g=>Array.isArray(g)?{src:g[0]||"",label:g[1]||"PHOTO"}:{src:g.src||"",label:g.label||"PHOTO"})}));
}
function normalizeImages(images) {
  const src=images&&typeof images==="object"?images:{};
  return {
    tempoGallery:Array.isArray(src.tempoGallery)?src.tempoGallery.map(x=>({...x})):[],
    signatureTrips:Array.isArray(src.signatureTrips)?src.signatureTrips.map(x=>({...x})):[],
    occasions:Array.isArray(src.occasions)?src.occasions.map(x=>({...x})):[]
  };
}
function fillForm(c) {
  const hero=c.hero||{}, booking=c.booking||{}, contact=c.contact||{}, footer=c.footer||{};
  $("heroTitle").value=hero.title||""; $("heroEyebrow").value=hero.eyebrow||""; $("heroDescription").value=hero.description||""; $("heroImage").value=hero.image||"";
  $("bookingTitle").value=booking.title||""; $("bookingDescription").value=booking.description||""; $("bookingImage").value=booking.image||"";
  $("whatsapp").value=contact.whatsapp||""; $("phone").value=contact.phone||""; $("footerDescription").value=footer.description||"";
  vehicleDraft=normalizeVehicles(c.vehicles);
  imageDraft=normalizeImages(c.images);
  $("statVehicles").textContent=vehicleDraft.length;
  $("statTempo").textContent=imageDraft.tempoGallery.length;
  $("statTrips").textContent=imageDraft.signatureTrips.length;
  renderImageManager();
}
function previewPath(path) {
  if(!path)return "";
  if(path.startsWith("http://")||path.startsWith("https://")||path.startsWith("/"))return path;
  return "/"+path.replace("./","");
}
function imageCard(title,subtitle,path,target,emptyText) {
  const preview=path?'<img src="'+esc(previewPath(path))+'" alt="'+esc(title)+'" loading="lazy" onerror="this.style.display=\'none\';this.nextElementSibling.hidden=false">':"";
  return '<article class="im-card" data-target="'+esc(target)+'"><div class="im-preview">'+preview+'<div class="im-empty" '+(path?"hidden":"")+'><b>▧</b><span>'+esc(emptyText||"No image selected")+'</span></div><span class="im-source">GITHUB</span></div><div class="im-card-info"><div><b>'+esc(title)+'</b><small>'+esc(subtitle||path||"No image path")+'</small></div></div><div class="im-actions"><label class="im-replace">Replace<input type="file" class="im-file" accept="image/png,image/jpeg,image/webp,image/gif" hidden></label><button type="button" class="im-remove" data-action="remove">Remove</button></div></article>';
}
function categoryTabs() {
  const tabs=[{id:"homepage",label:"Homepage"},{id:"booking",label:"Booking Banner"}]
    .concat(vehicleDraft.map(v=>({id:"vehicle:"+v.key,label:(v.title||v.key+" Seater")})))
    .concat([{id:"tempoGallery",label:"Tempo Gallery"},{id:"signatureTrips",label:"Signature Trips"},{id:"occasions",label:"Occasion Images"}]);
  return '<div class="im-tabs" role="tablist" aria-label="Website image sections">'+tabs.map(t=>'<button type="button" role="tab" aria-selected="'+(activeImageCategory===t.id)+'" class="im-tab '+(activeImageCategory===t.id?"active":"")+'" data-category="'+esc(t.id)+'">'+esc(t.label)+'</button>').join("")+'</div>';
}
function renderCollectionCards(key) {
  const items=imageDraft[key]||[];
  return items.map((item,i)=>imageCard(item.title||("Image "+(i+1)),item.label||item.src,item.src||"", "collection:"+key+":"+i)).join("");
}
function renderTripDestinationCards() {
  const items=imageDraft.signatureTrips||[];
  return items.map((item,i)=>{
    const path=item.src||"";
    const preview=path?'<img src="'+esc(previewPath(path))+'" alt="'+esc(item.title||"Destination")+'" loading="lazy" onerror="this.style.display=\'none\';this.nextElementSibling.hidden=false">':"";
    return '<button type="button" class="im-card im-city-card" data-trip="'+esc(item.key||String(i))+'"><div class="im-preview">'+preview+'<div class="im-empty" '+(path?"hidden":"")+'><b>⌖</b><span>No image selected</span></div><span class="im-source">DESTINATION</span></div><div class="im-card-info"><div><b>'+esc(item.title||("Destination "+(i+1)))+'</b><small>'+esc(item.label||"Signature Trips image")+'</small></div></div><span class="im-city-open">Manage city image →</span></button>';
  }).join("");
}
function renderImageManager() {
  const root=$("imageManager");if(!root)return;
  let cards="",heading="",description="",count=1,tripDetail=false;
  if(activeImageCategory==="homepage"){
    heading="Homepage images";description="Main homepage banner image.";
    cards=imageCard("Homepage hero","Main homepage banner", $("heroImage").value,"hero");
  } else if(activeImageCategory==="booking"){
    heading="Booking banner";description="Image displayed above the booking form.";
    cards=imageCard("Booking banner","Booking section background",$("bookingImage").value,"booking");
  } else if(activeImageCategory==="tempoGallery"||activeImageCategory==="occasions"){
    const cfg={
      tempoGallery:["TEMPO GALLERY","Preview and manage every image shown in the Tempo Gallery section."],
      occasions:["MADE FOR YOUR OCCASION","Friends & Family, Corporate Travel, and Events & Tours images."]
    }[activeImageCategory];
    heading=cfg[0];description=cfg[1];count=(imageDraft[activeImageCategory]||[]).length;
    cards=renderCollectionCards(activeImageCategory);
  } else if(activeImageCategory==="signatureTrips"){
    const items=imageDraft.signatureTrips||[];
    if(activeTripKey!==null){
      const item=items.find((x,i)=>String(x.key||i)===String(activeTripKey));
      if(!item){activeTripKey=null;renderImageManager();return;}
      heading=item.title||"Destination image";description="Preview and replace the image used for this destination in the Signature Trips section.";
      count=1;tripDetail=true;
      cards='<button type="button" class="im-back" data-trip-back>← Back to all destinations</button><div class="im-detail-layout">'+imageCard(item.title||"Destination",item.label||"Signature Trips destination image",item.src||"","trip:"+String(item.key||items.indexOf(item)))+'<div class="im-detail-copy"><span class="section-kicker">DESTINATION IMAGE</span><h5>'+esc(item.title||"Destination")+'</h5><p>This image appears on the matching destination card on your live RG Travel website. Replacing it keeps the destination title and website layout unchanged.</p><p><b>Current file</b><br>'+esc(item.src||"No image selected")+'</p></div></div>';
    } else {
      heading="SIGNATURE TRIPS · DESTINATIONS";description="Select a city or trip to open its image manager. Each destination has its own preview, replace and remove controls.";
      count=items.length;
      cards=renderTripDestinationCards();
    }
  } else {
    const key=activeImageCategory.split(":")[1],v=vehicleDraft.find(item=>String(item.key)===key);
    if(!v){activeImageCategory="homepage";renderImageManager();return;}
    heading=(v.title||key+" Seater")+" images";description="Manage the fleet card image, vehicle detail cover, and every gallery photo for this vehicle.";
    cards=imageCard((v.title||key+" Seater")+" · Fleet main image","Image shown in the Our Vehicles section",v.cardImage||v.cover||"","card:"+key);
    cards+=imageCard((v.title||key+" Seater")+" · Detail image","Large image on the vehicle details page",v.cover||"","cover:"+key);
    cards+=(v.gallery||[]).map((g,i)=>imageCard((v.title||"Vehicle")+" · Gallery "+String(i+1).padStart(2,"0"),g.label||g.src,g.src,"gallery:"+key+":"+i)).join("");
    count=(v.gallery||[]).length+2;
    cards+='<article class="im-add-card"><div class="im-add-symbol">＋</div><b>Add another vehicle photo</b><small>Upload an additional photo to this vehicle detail gallery.</small><label class="im-add-btn">Upload image<input type="file" class="im-file" data-target="gallery-new:'+esc(key)+'" accept="image/png,image/jpeg,image/webp,image/gif" hidden></label></article>';
  }
  root.innerHTML=categoryTabs()+'<div class="im-section-heading"><div><h4>'+esc(heading)+'</h4><p>'+esc(description)+'</p></div><span class="im-count">'+count+' image slots</span></div>'+(tripDetail?'<div class="im-trip-detail">'+cards+'</div>':'<div class="im-grid">'+cards+'</div>');
}
function readForm() {
  return {
    ...siteContent,
    hero:{...(siteContent.hero||{}),title:$("heroTitle").value.trim(),eyebrow:$("heroEyebrow").value.trim(),description:$("heroDescription").value.trim(),image:$("heroImage").value.trim()},
    booking:{...(siteContent.booking||{}),title:$("bookingTitle").value.trim(),description:$("bookingDescription").value.trim(),image:$("bookingImage").value.trim()},
    contact:{...(siteContent.contact||{}),whatsapp:$("whatsapp").value.replace(/[^0-9]/g,""),phone:$("phone").value.trim()},
    footer:{...(siteContent.footer||{}),description:$("footerDescription").value.trim()},
    vehicles:vehicleDraft.map(v=>({...v,cardImage:v.cardImage||v.cover||"",gallery:(v.gallery||[]).filter(g=>g.src).map(g=>({src:g.src,label:g.label||"PHOTO"}))})),
    images:imageDraft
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
  else if(parts[0]==="card"||parts[0]==="cover"){
    const v=vehicleDraft.find(item=>String(item.key)===parts[1]);
    if(v){if(parts[0]==="card")v.cardImage=path;else v.cover=path;}
  } else if(parts[0]==="gallery"){
    const v=vehicleDraft.find(item=>String(item.key)===parts[1]);if(v&&v.gallery[Number(parts[2])])v.gallery[Number(parts[2])].src=path;
  } else if(parts[0]==="gallery-new"){
    const v=vehicleDraft.find(item=>String(item.key)===parts[1]);if(v)v.gallery.push({src:path,label:"NEW PHOTO"});
  } else if(parts[0]==="collection"){
    const list=imageDraft[parts[1]]||[];if(list[Number(parts[2])])list[Number(parts[2])].src=path;
  } else if(parts[0]==="trip"){
    const item=(imageDraft.signatureTrips||[]).find((x,i)=>String(x.key||i)===String(parts[1]));if(item)item.src=path;
  }
}
function removeImageTarget(target) {
  const parts=target.split(":");
  if(target==="hero")$("heroImage").value="";
  else if(target==="booking")$("bookingImage").value="";
  else if(parts[0]==="card"||parts[0]==="cover"){
    const v=vehicleDraft.find(item=>String(item.key)===parts[1]);if(v){if(parts[0]==="card")v.cardImage="";else v.cover="";}
  } else if(parts[0]==="gallery"){
    const v=vehicleDraft.find(item=>String(item.key)===parts[1]);if(v)v.gallery.splice(Number(parts[2]),1);
  } else if(parts[0]==="collection"){
    const list=imageDraft[parts[1]]||[];if(list[Number(parts[2])])list[Number(parts[2])].src="";
  } else if(parts[0]==="trip"){
    const item=(imageDraft.signatureTrips||[]).find((x,i)=>String(x.key||i)===String(parts[1]));if(item)item.src="";
  }
}
document.addEventListener("DOMContentLoaded",async()=>{
  $("loginForm").addEventListener("submit",async e=>{e.preventDefault();$("loginMessage").textContent="Signing in…";try{await request("/api/admin-login",{method:"POST",body:JSON.stringify({password:$("password").value})});$("password").value="";showDashboard();await loadContent();}catch(err){$("loginMessage").textContent=err.message;}});
  $("contentForm").addEventListener("submit",async e=>{e.preventDefault();const btn=$("saveBtn");btn.disabled=true;$("saveMessage").textContent="Saving changes to GitHub…";try{const next=readForm();const result=await request("/api/admin-content",{method:"PUT",body:JSON.stringify({content:next})});siteContent=next;vehicleDraft=normalizeVehicles(next.vehicles);imageDraft=normalizeImages(next.images);$("saveMessage").textContent=result.message||"Saved successfully. Vercel will publish the changes.";renderImageManager();}catch(err){$("saveMessage").textContent=err.message;}finally{btn.disabled=false;}});
  $("logoutBtn").addEventListener("click",async()=>{try{await request("/api/admin-logout",{method:"POST",body:"{}"});}finally{showLogin();}});
  $("imageManager").addEventListener("click",e=>{
    const back=e.target.closest("[data-trip-back]");if(back){activeTripKey=null;renderImageManager();return;}
    const trip=e.target.closest("[data-trip]");if(trip){activeTripKey=trip.dataset.trip;renderImageManager();return;}
    const tab=e.target.closest("[data-category]");if(tab){activeImageCategory=tab.dataset.category;if(activeImageCategory!=="signatureTrips")activeTripKey=null;renderImageManager();return;}
    const remove=e.target.closest("[data-action='remove']");if(remove){const card=remove.closest(".im-card");removeImageTarget(card.dataset.target);renderImageManager();$("saveMessage").textContent="Image removed from pending changes. Click Save & publish changes to apply it.";return;}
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
