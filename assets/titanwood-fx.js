/* Titanwood: 3D liikumine hiirega (ainult hiirega seadmetel) */
(function(){
  if(!window.matchMedia||!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  function bind(el,max,lift){
    el.addEventListener('mousemove',function(e){
      var r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      el.style.setProperty('--ry',(x*max)+'deg');el.style.setProperty('--rx',(-y*max)+'deg');
      if(lift)el.style.setProperty('--lift',lift);el.classList.add('is-tilting');
    });
    el.addEventListener('mouseleave',function(){
      el.style.setProperty('--ry','0deg');el.style.setProperty('--rx','0deg');
      if(lift)el.style.setProperty('--lift','0px');el.classList.remove('is-tilting');
    });
  }
  document.querySelectorAll('.cms-navbar a.bg-brand-green,[data-tilt]').forEach(function(b){if(!b.dataset.twb){b.dataset.twb=1;bind(b,14,'-3px')}});
  document.querySelectorAll('main img, section img, article img').forEach(function(img){
    if(img.closest('.cms-navbar')||img.classList.contains('tw-logo')||img.classList.contains('tw-hero__img')||img.classList.contains('tw-shero__img'))return;
    if(img.getBoundingClientRect().width<160)return;
    img.classList.add('tw-tilt');bind(img,9);
  });
})();
