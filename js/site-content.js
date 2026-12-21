(function () {
  const fallback = {
    hero:{eyebrow:"PREMIUM TEMPO TRAVELLER RENTALS",title:"Travel together.\nTravel beautifully.",description:"Tempo Travellers | Group Trips | Family Tours | Outstation Travel",image:"assets/images/site/hero-main.png"},
    booking:{title:"Tell us your date and destination.",description:"Share four quick details. We’ll prepare your booking request on WhatsApp.",image:"assets/images/site/tamilnadu-tour.jpg"},
    contact:{whatsapp:"919003085856",phone:"+91 90030 85856"},
    footer:{description:"Premium group travel from Chennai. Comfortable vehicles, thoughtful service and journeys planned around you."},
    vehicles:[]
  };
  function setText(el,value){if(el&&typeof value==="string")el.textContent=value;}
  function escapeHtml(s){return String(s??"").replace(/[&<>\"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
  function safeAsset(s){return String(s||"").replace(/[\\\\'\"]/g,"");}
  function assetPath(s,detail){const path=safeAsset(s);if(!path)return "";if(path.startsWith("http://")||path.startsWith("https://")||path.startsWith("/"))return path;return detail?"../../"+path:path;}
  function applyVehicles(vehicles){
    if(!Array.isArray(vehicles)||!vehicles.length)return;
    const cards=[...document.querySelectorAll("#fleetSnap .vehicle-card")];
    cards.forEach((card,i)=>{
      const v=vehicles[i];if(!v)return;
      const img=card.querySelector(".vehicle-photo img");if(img){if(v.cardImage||v.cover)img.src=assetPath(v.cardImage||v.cover,false);else img.removeAttribute("src");img.alt=v.title||"RG Travel vehicle";}
      setText(card.querySelector(".vehicle-body h3"),v.title);
      setText(card.querySelector(".vehicle-body p"),v.description);
      card.dataset.link="pages/vehicles/"+v.key+"-seater.html";
      const book=card.querySelector(".vehicle-actions .btn.outline");if(book)book.setAttribute("onclick","bookVehicle("+JSON.stringify(v.title||"Vehicle")+")");
    });
    const leaf=location.pathname.split("/").pop();if(!leaf.endsWith("-seater.html"))return;
    const key=leaf.split("-")[0],v=vehicles.find(item=>String(item.key)===key);if(!v)return;
    const cover=document.querySelector(".preview-hero-image img");
    if(cover){if(v.cover)cover.src=assetPath(v.cover,true);else cover.removeAttribute("src");cover.alt=v.title||"RG Travel vehicle";}
    setText(document.querySelector(".preview-hero-content h1"),v.title);
    setText(document.querySelector(".preview-hero-content > p"),v.description);
    const track=document.querySelector(".preview-gallery-track");
    if(track&&Array.isArray(v.gallery)){
      track.innerHTML=v.gallery.filter(g=>g&&g.src).map(g=>'<article class="preview-gallery-card"><img src="'+escapeHtml(assetPath(g.src,true))+'" alt="'+escapeHtml((v.title||"Vehicle")+" "+(g.label||"gallery photo"))+'" loading="lazy"><span>'+escapeHtml(g.label||"PHOTO")+'</span></article>').join("");
      track.querySelectorAll("img").forEach(img=>img.addEventListener("load",()=>{if(typeof classifyGalleryImage==="function")classifyGalleryImage(img);}));
    }
  }
  function applyImageCollection(selector,items,detail){
    if(!Array.isArray(items))return;
    const nodes=[...document.querySelectorAll(selector)];
    nodes.forEach((img,i)=>{
      const item=items[i];if(!item)return;
      if(item.src)img.src=assetPath(item.src,!!detail);else img.removeAttribute("src");
      if(item.label)img.alt=item.label;
    });
  }
  function applyTrips(items){
    if(!Array.isArray(items))return;
    const slug=location.pathname.split('/').pop().replace(/\.html$/,'');
    const trip=items.find(item=>item.slug===slug);if(!trip)return;
    const hero=document.querySelector('.detail-hero .hero-image img');
    if(hero&&trip.detailImage){hero.src=assetPath(trip.detailImage,true);hero.alt=trip.title||'Trip destination';hero.dataset.fallback=assetPath(trip.detailImage,true);}
    const gallery=[...document.querySelectorAll('.media-track .media-card img')];
    (trip.gallery||[]).slice(0,4).forEach((item,i)=>{if(!gallery[i])return;gallery[i].src=assetPath(item.src,true);gallery[i].alt=item.label||trip.title||'Trip gallery';gallery[i].dataset.fallback=assetPath(trip.detailImage||trip.src,true);});
  }
  function apply(data){
    const c={...fallback,...(data||{})},hero=c.hero||fallback.hero;
    const h=document.querySelector(".hero-copy h1");
    if(h&&typeof hero.title==="string")h.innerHTML=hero.title.split("\n").map((line,i)=>i?"<br><em>"+escapeHtml(line)+"</em>":escapeHtml(line)).join("");
    setText(document.querySelector(".hero-copy .eyebrow"),hero.eyebrow);
    setText(document.querySelector(".hero-copy > p"),hero.description);
    const firstSlide=document.querySelector(".hero-slide");if(firstSlide)firstSlide.style.backgroundImage=hero.image?"url("+JSON.stringify(safeAsset(hero.image))+")":"none";
    const booking=c.booking||fallback.booking;
    setText(document.querySelector("#booking .banner-content h3"),booking.title);
    setText(document.querySelector("#booking .banner-content p"),booking.description);
    const banner=document.querySelector("#booking .banner");if(banner)banner.style.backgroundImage=booking.image?"url("+JSON.stringify(safeAsset(booking.image))+")":"none";
    setText(document.querySelector(".rg-footer-brand p"),(c.footer||fallback.footer).description);
    const contact=c.contact||fallback.contact,wa=String(contact.whatsapp||"").replace(/[^0-9]/g,"");
    if(wa)document.querySelectorAll('a[href*="wa.me/"]').forEach(a=>{try{const u=new URL(a.href);u.pathname="/"+wa;a.href=u.toString();}catch{}});
    const phone=String(contact.phone||"");if(phone)document.querySelectorAll('a[href^="tel:"]').forEach(a=>{a.href="tel:"+phone.replace(/[^+0-9]/g,"");if(a.closest(".rg-footer-contact"))a.textContent=phone;});
    applyVehicles(c.vehicles);
    const images=c.images||{};
    applyImageCollection("#gallerySnap .rg-gallery-card img",images.tempoGallery,false);
    applyImageCollection("#tripSnap .dest-card img",images.signatureTrips,false);
    applyImageCollection("#occasions .occasion-cover",images.occasions,false);
    applyTrips(images.signatureTrips);
  }
  fetch("/data/site-content.json",{cache:"no-store"}).then(r=>r.ok?r.json():fallback).then(apply).catch(()=>apply(fallback));
})();
