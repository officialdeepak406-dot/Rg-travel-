function applyVehicleTariff(rates){const leaf=location.pathname.split('/').pop(),key=leaf.split('-')[0],rate=Array.isArray(rates)?rates.find(x=>String(x.key)===key):null,section=document.querySelector('#tariff');if(!rate||!section)return;section.querySelectorAll('[data-rg-fare]').forEach(el=>{const value=Number(rate[el.dataset.rgFare]);if(!Number.isFinite(value))return;el.dataset.inr=String(value);el.textContent='₹'+value.toLocaleString('en-IN',{maximumFractionDigits:2});});section.querySelectorAll('[data-rg-fare-copy]').forEach(el=>{const key=el.dataset.rgFareCopy,value=key==='localPackage'?(rate.localHours+' hours / '+rate.localKm+' km'):rate[key];if(typeof value==='string'&&value.trim())el.textContent=value;});const conditionCopy=section.querySelectorAll('.condition-card p');if(conditionCopy[0]&&rate.driverText)conditionCopy[0].textContent=rate.driverText;if(conditionCopy[1]&&rate.hillText)conditionCopy[1].textContent=rate.hillText;const note=section.querySelector('.tariff-note');if(note&&rate.conditions){const lines=rate.conditions.split(/\\n/).filter(Boolean);const strong=note.querySelector('strong')?.outerHTML||'<strong>Important tariff conditions</strong>';note.innerHTML=strong+'<br>• Local package: '+rate.localHours+' hours / '+rate.localKm+' km.<br>• Extra-hour charges apply as listed above.<br>• Outstation running is charged at the applicable per-kilometre rate.<br>• Driver bata: ₹'+Number(rate.driverBata).toLocaleString('en-IN')+'.<br>• Hill-station charge: ₹'+Number(rate.hillStation).toLocaleString('en-IN')+'.<br>• '+lines.map(s=>s.replace(/[&<>]/g,'')).join('<br>• ');}}const OWNER_WHATSAPP='919003085856';
function toggleDetailMenu(){document.getElementById('detailMenu')?.classList.toggle('open')}
function backToFleet(event){
  const sameSiteReferrer=(()=>{try{return document.referrer && new URL(document.referrer).origin===window.location.origin}catch{return false}})();
  if(sameSiteReferrer && window.history.length>1){event?.preventDefault();window.history.back();return false}
  return true;
}
function moveTrack(btn,dir){const track=btn.closest('.media-slider')?.querySelector('.media-track');if(track)track.scrollBy({left:dir*track.clientWidth*.82,behavior:'smooth'})}
function sendCallback(form){const d=new FormData(form);const msg=`RG Tempo Traveller — Callback Request\n\nPage: ${d.get('context')||'-'}\nName: ${d.get('name')||'-'}\nCustomer Phone / WhatsApp: ${d.get('phone')||'-'}\nPreferred Date: ${d.get('date')||'-'}\nTravellers: ${d.get('travellers')||'-'}\nPickup & Destination: ${d.get('route')||'-'}\n\nPlease call the customer back regarding availability and booking.`;window.open('https://wa.me/'+OWNER_WHATSAPP+'?text='+encodeURIComponent(msg),'_blank');return false}
function galleryMetrics(slider){
 const track=slider.querySelector('.preview-gallery-track');
 const cards=track?[...track.querySelectorAll('.preview-gallery-card')]:[];
 if(!track||!cards.length)return null;
 const gap=parseFloat(getComputedStyle(track).gap)||0;
 const index=cards.reduce((best,card,i)=>Math.abs(card.offsetLeft-track.scrollLeft)<Math.abs(cards[best].offsetLeft-track.scrollLeft)?i:best,0);
 return{track,cards,gap,index,max:Math.max(0,track.scrollWidth-track.clientWidth)};
}
function classifyGalleryImage(img){
 const card=img.closest('.preview-gallery-card');
 if(!card)return;
 const w=img.naturalWidth,h=img.naturalHeight;
 if(!w||!h)return;
 card.classList.remove('is-portrait','is-landscape','is-square');
 const ratio=w/h;
 card.classList.add(ratio<0.82?'is-portrait':ratio>1.18?'is-landscape':'is-square');
}
function scrollGalleryTo(slider,index){
 const m=galleryMetrics(slider);if(!m)return;
 const safe=Math.max(0,Math.min(m.cards.length-1,index));
 m.track.scrollTo({left:m.cards[safe].offsetLeft,behavior:'smooth'});
}
function updateGalleryDots(){/* Dots are intentionally hidden for the clean gallery layout. */}
function goPreviewGallery(button,index){
 const slider=button.closest('[data-gallery-slider]');
 if(slider)scrollGalleryTo(slider,index);
}
function movePreviewGallery(button,dir){
 const slider=button.closest('[data-gallery-slider]');
 const m=slider&&galleryMetrics(slider);
 if(!m)return;
 let next=m.index+dir;
 if(next>=m.cards.length)next=0;
 if(next<0)next=m.cards.length-1;
 scrollGalleryTo(slider,next);
}
function startPreviewGallery(slider){
 const m=galleryMetrics(slider);if(!m)return;
 const track=m.track;
 let pauseUntil=0;
 let autoTimer=null;
 let resumeTimer=null;
 const pause=(duration=5000)=>{
   pauseUntil=Date.now()+duration;
   if(resumeTimer)clearTimeout(resumeTimer);
   resumeTimer=setTimeout(()=>{pauseUntil=0},duration);
 };
 // Mouse drag support; touchscreen keeps native swipe.
 let drag=null;
 track.addEventListener('pointerdown',e=>{
   if(e.pointerType!=='mouse'||e.button!==0)return;
   drag={x:e.clientX,left:track.scrollLeft,moved:false};
   pause(5000);
 });
 track.addEventListener('pointermove',e=>{
   if(!drag)return;
   const dx=e.clientX-drag.x;
   if(Math.abs(dx)>4){
     drag.moved=true;
     track.classList.add('is-dragging');
     track.scrollLeft=drag.left-dx;
     e.preventDefault();
   }
 });
 const stopDrag=()=>{
   if(!drag)return;
   track.classList.remove('is-dragging');
   drag=null;
 };
 track.addEventListener('pointerup',stopDrag);
 track.addEventListener('pointercancel',stopDrag);
 track.addEventListener('pointerleave',stopDrag);
 track.querySelectorAll('img').forEach(img=>{
   if(img.complete)classifyGalleryImage(img);
   else{
     img.addEventListener('load',()=>classifyGalleryImage(img),{once:true});
     img.addEventListener('error',()=>{}, {once:true});
   }
 });
 ['mouseenter','focusin','touchstart','pointerdown'].forEach(name=>
   slider.addEventListener(name,()=>pause(5500),{passive:true})
 );
 slider.addEventListener('mouseleave',()=>pause(900));
 slider.addEventListener('touchend',()=>pause(1200),{passive:true});
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!reduced&&m.cards.length>1){
   autoTimer=window.setInterval(()=>{
     if(Date.now()<pauseUntil)return;
     const current=galleryMetrics(slider);if(!current)return;
     // Seamless loop: return to first card after the final card.
     const next=current.index>=current.cards.length-1?0:current.index+1;
     current.track.scrollTo({left:current.cards[next].offsetLeft,behavior:'smooth'});
   },4000);
 }
 updateGalleryDots(slider);
}
document.querySelectorAll('[data-gallery-slider]').forEach(startPreviewGallery);
function startGallery(el){const track=el.querySelector('.media-track');if(!track||track.scrollWidth<=track.clientWidth+5)return;let paused=false;let timer=setInterval(()=>{if(paused)return;let next=track.scrollLeft+track.clientWidth*.82;const max=track.scrollWidth-track.clientWidth;if(next>=max-8)next=0;track.scrollTo({left:next,behavior:'smooth'})},Number(el.dataset.autoplay||4200));el.addEventListener('mouseenter',()=>paused=true);el.addEventListener('mouseleave',()=>paused=false);el.addEventListener('touchstart',()=>paused=true,{passive:true});el.addEventListener('touchend',()=>setTimeout(()=>paused=false,1400),{passive:true});}
document.querySelectorAll('.media-slider').forEach(startGallery);
fetch('/data/site-content.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{ applyVehicleTariff(data&&data.rates);

 const slug=location.pathname.split('/').pop().replace(/\.html$/,'');
 const trip=data&&data.images&&Array.isArray(data.images.signatureTrips)?data.images.signatureTrips.find(item=>item.slug===slug):null;
 if(!trip)return;
 const path=value=>!value?'':(/^https?:\/\//.test(value)||value.startsWith('/')?value:'../../'+value);
 const hero=document.querySelector('.detail-hero .hero-image img');
 if(hero&&trip.detailImage){hero.src=path(trip.detailImage);hero.alt=trip.title||'Trip destination';hero.dataset.fallback=path(trip.detailImage);}
 const images=[...document.querySelectorAll('.media-track .media-card img')];
 (trip.gallery||[]).slice(0,4).forEach((item,i)=>{if(!images[i])return;images[i].src=path(item.src);images[i].alt=item.label||trip.title||'Trip gallery';images[i].dataset.fallback=path(trip.detailImage||trip.src);});
}).catch(()=>{});
const revealObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)e.target.classList.add('in')}),{threshold:.08});document.querySelectorAll('.section,.day-card,.spec-box,.info-panel,.callback-grid').forEach(e=>{e.style.opacity='0';e.style.transform='translateY(24px)';e.style.transition='opacity .75s cubic-bezier(.16,1,.3,1),transform .85s cubic-bezier(.16,1,.3,1)';revealObserver.observe(e)});document.addEventListener('DOMContentLoaded',()=>document.querySelectorAll('.in').forEach(e=>{e.style.opacity='1';e.style.transform='none'}));
new MutationObserver(()=>document.querySelectorAll('.in').forEach(e=>{e.style.opacity='1';e.style.transform='none'})).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});
