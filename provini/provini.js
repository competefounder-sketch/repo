'use strict';
(() => {
 const $ = sel => document.querySelector(sel);
 const list = sel => Array.from(document.querySelectorAll(sel));
 const mast = $('.mast'), menu = $('#menu'), modal = $('#credits');
 function closeMenu(){
   mast.classList.remove('show');
   menu.setAttribute('aria-expanded','false');
 }
 menu.addEventListener('click', event => {
   const open=mast.classList.toggle('show');
   menu.setAttribute('aria-expanded',String(open));
   if(open && !event.detail) $('#sections a').focus({preventScroll:true});
 });
 document.addEventListener('click',e=>{ if(!e.target.closest('#menu'))closeMenu() });
 document.addEventListener('focusin',e=>{if(!mast.contains(e.target))closeMenu()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape' && mast.classList.contains('show')){closeMenu();menu.focus()}});
 matchMedia('(max-width:800px)').addEventListener('change',closeMenu);
 window.addEventListener('pageshow',closeMenu);
 list('[data-credit]').forEach(b=>b.addEventListener('click',()=>modal.showModal()));
 modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)modal.close()}});
 if($('.inside')){
   const back=$('.back');
   const ref=document.referrer && new URL(document.referrer);
   const from = ref && ref.origin===location.origin && ref.pathname.startsWith(new URL('./',location.href).pathname);
   if(from && history.length>1){
    back.addEventListener('click',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
      e.preventDefault();history.back();
    });
   }
   const all=$('.all'), steps=list('#steps details');
   if(all){
     const update=()=>{
       const show=steps.every(el=>el.open);
       all.setAttribute('aria-expanded',String(show));
       all.querySelector('span').textContent=show?'Chiudi tutti i dettagli':'Mostra tutti i dettagli';
     };
     all.addEventListener('click',()=>{
       const show=!steps.every(el=>el.open);
       steps.forEach(d=>d.open=show);update();
     });
     steps.forEach(s=>s.addEventListener('toggle',update));
   }
   const questions=list('.questions details');
   questions.forEach(q=>q.addEventListener('toggle',()=>{if(q.open)questions.forEach(s=>{if(s!==q)s.open=false})}));
   const places=list('.modes button');
   places.forEach(b=>b.addEventListener('click',()=>places.forEach(p=>{
     p.setAttribute('aria-pressed',String(p===b));
     document.getElementById(p.getAttribute('aria-controls')).hidden=p!==b;
   })));
   return;
 }
 const mark=$('.wordmark'), words=list('.wordmark span');
 const narrow=matchMedia('(max-width:620px) and (orientation:portrait)');
 function sizeTitle(){
   mark.style.fontSize='';
   mark.style.width='';
   let el=narrow.matches?words[1]:mark;
   if(el===mark)mark.style.width='max-content';
   const gap=parseFloat(getComputedStyle(mast).paddingLeft);
   const width=document.documentElement.clientWidth;
   const val=parseFloat(getComputedStyle(mark).fontSize);
   const intended=width-gap*2+val*(el===mark ? .105 : .064);
   const next=val*intended/el.getBoundingClientRect().width;
   mark.style.fontSize=Math.min(next,innerWidth>innerHeight && innerHeight<580?innerHeight*.205:Infinity)+'px';
 }
 sizeTitle();document.fonts.ready.then(sizeTitle);
 window.addEventListener('resize',sizeTitle);
 const field=$('.field'), prints=list('.negative'), caption=$('.caption a'), counter=$('.count span');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const key='provini:active';
 const restoring=performance.getEntriesByType('navigation')[0]?.type==='back_forward';
 let current=0;
 if(restoring){try{current=Math.abs(parseInt(sessionStorage.getItem(key),10)||0)%prints.length}catch(e){}}
 function render(dir=0){
   const count=prints.length;
   current=(current+count)%count;
   const active=prints[current];
   prints.forEach((p,i)=>{
     let pos=(i-current+count)%count;
     if(pos>1)pos-=count;
     if(pos===-2 && (dir<0 || !dir))pos=2;
     const old=Number(p.dataset.slot);
     if(!dir || Math.abs(old-pos)>1){
       p.style.transition='none';
       p.dataset.slot=String(dir?pos+dir:pos);
       p.getBoundingClientRect();p.style.transition='';
     }
     p.dataset.slot=String(pos);
     p.tabIndex=pos===0?0:-1;
     p.setAttribute('aria-hidden',String(pos!==0));
   });
   caption.href=active.href;
   caption.querySelector('span').textContent=active.getAttribute('aria-label');
   counter.textContent=String(current+1).padStart(2,'0');
   if(dir && !reduced.matches){
    caption.animate([{opacity:0,transform:'translateX('+dir*12+'px)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'});
   }
   try{sessionStorage.setItem(key,String(current))}catch(e){}
 }
 render();field.classList.add('first');
 function move(dir){
   closeMenu();field.classList.remove('first');
   const refocus=document.activeElement.matches('.negative');
   current+=dir;render(dir);
   if(refocus)prints[current].focus({preventScroll:true});
 }
 $('.previous').addEventListener('click',()=>move(-1));
 $('.next').addEventListener('click',()=>move(1));
 let drag=null, ignoreUntil=0;
 field.addEventListener('dragstart',e=>e.preventDefault());
 field.addEventListener('pointerdown',e=>{
   if(!e.isPrimary || e.button!==0)return;
   drag={x:e.clientX,y:e.clientY,id:e.pointerId};
   if(e.target.closest('.negative'))e.target.closest('.negative').setPointerCapture(e.pointerId);
 });
 field.addEventListener('pointercancel',()=>drag=null);
 field.addEventListener('pointerup',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag=null;
   if(Math.abs(dx)>30 && Math.abs(dx)>Math.abs(dy)*1.1){ignoreUntil=performance.now()+360;move(-Math.sign(dx))}
 });
 prints.forEach(p=>p.addEventListener('click',e=>{
    if(e.detail&&performance.now()<ignoreUntil){e.preventDefault();return}
    const slot=Number(p.dataset.slot);
    if(slot && !e.metaKey && !e.ctrlKey){e.preventDefault();move(Math.sign(slot))}
 }));
 addEventListener('keydown',e=>{
   if(modal.open || mast.classList.contains('show') || e.altKey || e.ctrlKey || e.metaKey)return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
 });
 let last=0,hold=0,sum=0;
 addEventListener('wheel',e=>{
   if(modal.open || mast.classList.contains('show') || e.ctrlKey || e.metaKey || document.documentElement.scrollHeight>innerHeight+6)return;
   const now=performance.now(),delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
   if(now-last>140)sum=0;
   last=now;
   if(now<hold||Math.abs(delta)<1)return;
   sum+=delta*(e.deltaMode===1?20:1);
   if(Math.abs(sum)>=40){move(Math.sign(sum));sum=0;hold=now+660}
 },{passive:true});
})();
