(function(){
  const values=document.querySelectorAll(".rg-trust-value[data-count]");
  if(!values.length)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function format(value,kind){
    if(kind==="k")return Math.round(value/1000)+"K+";
    if(kind==="plus")return Math.round(value)+"+";
    if(kind==="rating")return value.toFixed(1)+"/5";
    return String(Math.round(value));
  }
  function animate(el){
    if(el.dataset.animated)return;
    el.dataset.animated="true";
    const target=Number(el.dataset.count),kind=el.dataset.format||"";
    if(reduced){el.textContent=format(target,kind);return;}
    const start=performance.now(),duration=1250;
    function frame(now){
      const progress=Math.min((now-start)/duration,1);
      const eased=1-Math.pow(1-progress,3);
      el.textContent=format(target*eased,kind);
      if(progress<1)requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  if(!("IntersectionObserver" in window)){values.forEach(animate);return;}
  const observer=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){animate(entry.target);observer.unobserve(entry.target);}
    });
  },{threshold:.45});
  values.forEach(el=>observer.observe(el));
})();