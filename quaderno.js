'use strict';
(()=>{
 const root=document.documentElement;
 const main=document.querySelector('main');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const titles=['Copertina','Chi sono','Come lavoro','I colloqui'];
 const hashes=['#inizio','#chi-sono','#come-lavoro','#colloqui'];
 const titleHome='Eduardo Calvanese — Il quaderno',titleStudy='Il mio percorso di studi — Eduardo Calvanese';
 const state={home:[],study:[]};
 const studyPath='studi-quaderno.html';
 const homePath='./';
 const isStudy=()=>location.pathname.endsWith('/'+studyPath);
 const live=document.createElement('span');
 live.className='notice';
 live.setAttribute('role','status');
 document.body.append(live);
 const fold=document.createElement('div');
 fold.className='fold';fold.hidden=true;fold.setAttribute('aria-hidden','true');
 fold.innerHTML='<i class="backside"></i><i class="shade"></i>';
 document.body.append(fold);
 const verso=fold.firstElementChild,shade=fold.lastElementChild;
 let menu,trigger,prepared=new WeakSet();
 const arrow='<svg viewBox="0 0 42 21" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12Q18 9 39 10M29 2Q35 8 40 10Q32 14 29 19"/></svg>';
 let current=null,drag=null,flip=null,raf=0;
 let fetching=null,routeSerial=0,ignoreClick=0;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const page=(group,n)=>state[group][n];
 const pageIndex=el=>state[el.dataset.group].indexOf(el);
 const groupOf=()=>current.dataset.group;
 const siblings=()=>state[groupOf()];
 function pager(left,n,total,right){
   const el=document.createElement('nav');
   el.className='folio';el.setAttribute('aria-label','Sfoglia il quaderno');
   const next=n<total?'<button class="next" type="button">'+right+arrow+'</button>':'';
   el.innerHTML='<button class="prev" type="button">'+arrow+left+'</button><span aria-label="Pagina '+n+' di '+total+'">'+n+' / '+total+'</span>'+next;
   return el;
 }
 function prepare(el,group,label){
   const sheet=document.createElement('div');
   sheet.className='sheet';
   el.replaceWith(sheet);
   sheet.append(el);
   el.classList.add('leaf');
   el.tabIndex=-1;el.inert=true;el.dataset.group=group;
   el.setAttribute('aria-label',label);
   state[group].push(el);
 }
 function resetContent(){
   current.classList.remove('share-top');
   current.style.removeProperty('--menu-x');
   current.style.removeProperty('--menu-y');
   current.style.removeProperty('--menu-scale');
 }
 function positionContent(){
   if(!trigger)return;
   resetContent();
   const cover=current.classList.contains('cover');
   const block=current.querySelector(cover?'.center':'.layout');
   const links=menu.getBoundingClientRect();
   const top=links.bottom+12, edge=links.left-12;
   // Only the elements occupying the right-hand margin can meet the menu.
   const parts=block.querySelectorAll(cover?':scope > *':'.text > *, .camera, .conversation, .vignette');
   const firstAtRight=()=>Math.min(...Array.from(parts,part=>{
     const box=part.getBoundingClientRect();
     return box.right>edge?box.top:Infinity;
   }));
   let first=firstAtRight();
   if(first>=top)return;
   if(!cover&&!current.classList.contains('compact')&&matchMedia('(max-width:760px) and (orientation:portrait)').matches){
     current.classList.add('share-top');
     first=firstAtRight();
   }
   let content=block.getBoundingClientRect();
   const pageBox=current.getBoundingClientRect();
   const left=pageBox.left+parseFloat(getComputedStyle(current).paddingLeft)+5;
   const bottom=current.querySelector(cover?'.read':'.folio').getBoundingClientRect().top-6;
   if(first>=top&&content.bottom<=bottom)return;
   if(first>=top||content.top<links.top-4){
     current.classList.remove('share-top');
     content=block.getBoundingClientRect();
     first=content.top;
   }
   const leftFit=Math.max(.4,clamp((edge-left)/content.width));
   const belowFit=Math.max(.4,clamp((bottom-top)/(content.bottom-first)));
   if(leftFit>belowFit||(leftFit===1&&content.right-edge<top-first)){
     const x=edge-(content.left+content.width*(1+leftFit)/2);
     current.style.setProperty('--menu-x',x+'px');
     current.style.setProperty('--menu-scale',leftFit);
   }else{
     const y=top-first+(first-content.top-content.height/2)*(1-belowFit);
     current.style.setProperty('--menu-y',y+'px');
     current.style.setProperty('--menu-scale',belowFit);
   }
 }
 function openMenu(button){
   trigger=button;
   trigger.setAttribute('aria-expanded','true');
   for(const a of menu.querySelectorAll('a')){
     if(a.getAttribute('href')===hashes[pageIndex(current)])a.setAttribute('aria-current','page');
     else a.removeAttribute('aria-current');
   }
   trigger.after(menu);
   menu.hidden=false;
   current.classList.add('menu-open');
   positionContent();
 }
 function closeMenu(focus=true){
   if(!trigger)return;
   current.classList.remove('menu-open');
   resetContent();
   menu.hidden=true;
   trigger.setAttribute('aria-expanded','false');
   if(focus)trigger.focus({preventScroll:true});
   trigger=null;
 }
 function visit(href){
   if(href===studyPath)openGroup('study',0,1,'push');
   else if(hashes.includes(href))go(page('home',hashes.indexOf(href)));
 }
 function mountHome(doc){
   menu=doc.querySelector('#menu-links');
   if(doc!==document)document.body.append(menu);
   const template=doc.querySelector('#index').content.firstElementChild;
   const sheets=doc.querySelectorAll('main>.cover,main>.chapter');
   sheets.forEach((el,i)=>{
     if(doc!==document)main.append(el);
     prepare(el,'home',titles[i]);
     if(!i)return;
     const index=template.cloneNode(true);
     if(i===sheets.length-1){
       const home=index.querySelector('.home');
       const name=document.createElement('span');
       name.className=home.className;
       name.append(...home.childNodes);
       home.replaceWith(name);
     }
     el.prepend(index);
     el.append(pager(titles[i-1],i,sheets.length-1,titles[i+1]));
   });
   const ideas=[...main.querySelectorAll('.questions details')];
   const gallery=main.querySelectorAll('[data-scene]');
   ideas.forEach((entry,index)=>{
     entry.addEventListener('toggle',()=>{
       if(entry.open){
         ideas.forEach(other=>{if(other!==entry)other.open=false});
         gallery.forEach((v,i)=>v.classList.toggle('active',i===index));
       }
       prepared.delete(page('home',2));
       if(current===page('home',2))fit(current);
     });
   });
   const modes=[...main.querySelectorAll('.modes button')];
   modes.forEach(b=>b.addEventListener('click',()=>{
     for(const m of modes){
       m.setAttribute('aria-pressed',String(m===b));
       document.getElementById(m.getAttribute('aria-controls')).hidden=m!==b;
     }
     prepared.delete(current);fit(current);
   }));
 }
 function mountStudy(doc){
   const el=doc.querySelector('main>.studi');
   if(doc!==document)main.append(el);
   prepare(el,'study','Il mio percorso di studi');
   const all=el.querySelector('.all-steps');
   const entries=[...el.querySelectorAll('details')];
   function updateAll(){
     const expanded=entries.every(item=>item.open);
     all.setAttribute('aria-expanded',String(expanded));
     all.querySelector('span').textContent=expanded?'Chiudi tutti i dettagli':'Mostra tutti i dettagli';
   }
   all.addEventListener('click',()=>{
     const expand=!entries.every(item=>item.open);
     for(const item of entries)item.open=expand;
     el.scrollTop=0;
     updateAll();
   });
   for(const item of entries){
     item.addEventListener('toggle',updateAll);
     item.querySelector('summary').addEventListener('click',()=>{
       requestAnimationFrame(()=>{
         if(item.open&&current===el)item.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
       });
     });
   }
 }
 function revealStep(el){
   if(!/^#tappa-\d+$/.test(location.hash))return;
   const item=el.querySelector(location.hash+' details');
   if(!item)return;
   item.open=true;
   requestAnimationFrame(()=>{if(current===el)item.scrollIntoView({block:'start'})});
 }
 // Load the other document only when requested. Direct links work independently.
 async function load(group){
   if(state[group].length)return;
   if(!fetching){
     fetching=fetch(group==='study'?studyPath:homePath).then(r=>{
       if(!r.ok)throw Error('Pagina non disponibile');
       return r.text();
     }).then(html=>{
       const doc=new DOMParser().parseFromString(html,'text/html');
       if(!doc.querySelector('main[data-part="'+group+'"]'))throw Error('Pagina non disponibile');
       if(group==='home')mountHome(doc);else mountStudy(doc);
       warmPages();
     }).finally(()=>{fetching=null});
   }
   await fetching;
 }
 function fit(el){
   if(!el||el.dataset.group==='study'||el.classList.contains('cover')||prepared.has(el))return;
   prepared.add(el);
   const content=el.querySelector('.layout');
   const space=el.clientHeight-el.firstElementChild.offsetHeight-el.lastElementChild.offsetHeight-
    parseFloat(getComputedStyle(el).paddingTop)-parseFloat(getComputedStyle(el).paddingBottom);
   el.classList.remove('tight','compact');
   content.style.transform='';
   if(content.offsetHeight>space-26)el.classList.add('tight');
   if(content.offsetHeight>space-18)el.classList.add('compact');
   if(content.offsetHeight>space-10){
     content.style.transform='scale('+Math.min(1,(space-10)/content.offsetHeight)+')';
   }
 }
 function update(){
   const study=groupOf()==='study';
   root.classList.toggle('reading-studies',study);
   if(study)revealStep(current);
   document.title=study?titleStudy:titleHome;
   document.querySelector('meta[name=theme-color]').content=current.classList.contains('cover')?'#f7a872':current.classList.contains('method')?'#ffe5a7':'#fff6e3';
   live.textContent=current.getAttribute('aria-label');
 }
 function show(el,focus=true){
   closeMenu(false);
   if(current&&current!==el){
     current.parentElement.classList.remove('active');
     current.classList.remove('visible');
     current.inert=true;
   }
   current=el;el.parentElement.classList.add('active');el.inert=false;
   fit(el);el.classList.add('visible');
   if(focus)el.focus({preventScroll:true});
   update();
 }
 // The outer sheet and the printed page move in opposite directions.
 // Their transforms cancel in the visible area. Only the folded edge travels.
 function pose(turn,progress){
   const t=turn.dir>0?progress:1-progress;
   const lift=Math.sin(t*Math.PI);
   const shift=turn.w*t;
   const angle=turn.slant*lift;
   const edge='translate3d('+-shift+'px,0,0) skewX('+angle+'rad)';
   return [
     edge,
     'translate3d('+shift+'px,0,0) skewX('+-angle+'rad)',
     edge+' scaleX('+Math.max(.0001,lift)+')',
     edge+' scaleX('+Math.max(.0001,Math.sqrt(lift))+')'
   ];
 }
 function draw(){
   raf=0;
   if(!flip||reduced.matches)return;
   const values=pose(flip,flip.progress);
   flip.layers.forEach((layer,i)=>{layer.style.transform=values[i]});
 }
 function start(to,dir,tilt=1){
   const top=dir>0?current:to;
   const w=main.clientWidth,h=main.clientHeight;
   const layers=[top.parentElement,top,verso,shade];
   flip={from:current,to,top,dir,progress:0,w,slant:-tilt*Math.min(.12,.12*w/h),commit:false,layers,animations:[]};
   if(reduced.matches)return;
   fit(to);
   root.classList.add('turning');
   top.parentElement.classList.add('front');
   to.parentElement.classList.add('active');
   to.classList.add('visible');
   verso.className='backside'+(top.classList.contains('cover')?' orange':top.classList.contains('method')?' gold':'');
   fold.hidden=false;
   draw();
 }
 function finish(ok){
   if(!flip)return;
   cancelAnimationFrame(raf);raf=0;
   const {from,to,top,layers,animations}=flip;
   flip=null;
   if(ok)show(to);
   else{
     to.parentElement.classList.remove('active');
     to.classList.remove('visible');from.inert=false;
   }
   fold.hidden=true;
   top.parentElement.classList.remove('front');
   root.classList.remove('turning');
   layers.forEach(el=>{el.style.transform=''});
   animations.forEach(a=>a.cancel());
 }
 function animate(ok){
   const turn=flip;
   if(!turn)return;
   turn.commit=ok;
   if(raf){cancelAnimationFrame(raf);raf=0}
   const x=turn.progress,delta=Number(ok)-x;
   if(reduced.matches||Math.abs(delta)<.008||!Element.prototype.animate){finish(ok);return}
   // All four layers share a timeline. No per-frame layout or JS on release.
   const timing={duration:Math.round(85+Math.abs(delta)*(ok?295:120)),fill:'both',
     easing:x>0?'cubic-bezier(.18,.68,.26,1)':'cubic-bezier(.26,.06,.24,1)'};
   const poses=Array.from({length:11},(_,i)=>pose(turn,x+delta*i/10));
   turn.animations=turn.layers.map((el,i)=>el.animate(poses.map(p=>({transform:p[i]})),timing));
   turn.animations[0].onfinish=()=>{if(flip===turn)finish(ok)};
 }
 function remember(to){
   const index=pageIndex(to);
   if(to.dataset.group==='study'){
     for(const item of to.querySelectorAll('details[open]'))item.open=false;
     to.scrollTop=0;
     history.pushState({fromBook:true},'',studyPath);
   }else{
     history.pushState(null,'',homePath+(index?hashes[index]:''));
   }
 }
 function go(to,dir,save=true){
   if(!to||to===current||flip)return;
   if(save)remember(to);
   if(reduced.matches){show(to);return}
   start(to,dir||Math.sign(pageIndex(to)-pageIndex(current)));animate(true);
 }
 function backFromStudies(){
   if(history.state?.fromBook&&history.length>1){history.back();return}
   if(document.referrer){
     const ref=new URL(document.referrer);
     if(ref.origin===location.origin&&ref.pathname.replace(/index\.html$/,'')===new URL(homePath,location.href).pathname&&history.length>1){history.back();return}
   }
   openGroup('home',0,-1,'replace');
 }
 async function openGroup(group,index,dir,action){
   const ticket=++routeSerial;
   try{await load(group)}
   catch{
     if(ticket===routeSerial)location.assign(group==='study'?studyPath:homePath);
     return;
   }
   if(ticket!==routeSerial)return;
   const to=page(group,index)||page(group,0);
   if(action==='replace')history.replaceState(null,'',homePath);
   if(to===current&&group==='study'){revealStep(to);return}
   go(to,dir,action==='push');
 }
 function target(dir){
   return siblings()[pageIndex(current)+dir]||null;
 }
 function adjacent(dir){
   if(flip)return;
   const to=target(dir);
   if(to)go(to,dir);
 }
 function readLocation(){
   if(!isStudy())return ['home',Math.max(0,hashes.indexOf(location.hash))];
   return ['study',0];
 }
 function restore(){
   closeMenu(false);
   drag=null;
   if(flip)finish(flip.commit);
   const [group,index]=readLocation();
   const dir=group!==groupOf()?(group==='study'?1:-1):Math.sign(index-pageIndex(current));
   openGroup(group,index,dir,'restore');
 }
 if('scrollRestoration' in history)history.scrollRestoration='manual';
 addEventListener('popstate',restore);
 addEventListener('hashchange',()=>{if(!flip)restore()});
 // A touch on a hybrid laptop can also set CSS :hover.
 function inputMode(e){
   root.classList.toggle('with-cursor',e.pointerType==='mouse');
 }
 addEventListener('pointerover',inputMode,{passive:true});
 addEventListener('pointerdown',inputMode,{capture:true,passive:true});
 main.addEventListener('click',e=>{
   if(performance.now()<ignoreClick&&e.detail){e.preventDefault();e.stopImmediatePropagation();return}
   if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.button!==0)return;
   if(flip){e.preventDefault();return}
   const link=e.target.closest('a,button');
   if(trigger&&!e.target.closest('.menu-slot'))closeMenu(false);
   if(!link)return;
   if(link.matches('.menu-trigger')){
     if(trigger)closeMenu();else openMenu(link);
     return;
   }
   if(trigger&&link.matches('[aria-current="page"]')){
     e.preventDefault();closeMenu();return;
   }
   if(link.matches('.prev,.next')){adjacent(link.matches('.next')?1:-1);return}
   if(link.matches('.back')){e.preventDefault();backFromStudies();return}
   const href=link.getAttribute('href');
   if(href===studyPath||hashes.includes(href)){e.preventDefault();visit(href)}
 },true);
 const directions=new Map([['ArrowRight',1],['ArrowDown',1],['PageDown',1],['ArrowLeft',-1],['ArrowUp',-1],['PageUp',-1]]);
 addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.defaultPrevented)return;
   if(trigger){
     if(e.key==='Escape'&&!flip){e.preventDefault();closeMenu()}
     return;
   }
   if(groupOf()==='study'){
     if(!flip&&!e.repeat&&(e.key==='Escape'||e.key==='ArrowLeft')){
       e.preventDefault();backFromStudies();
     }
     return;
   }
   if(!directions.has(e.key)&&!['Escape','Home','End'].includes(e.key))return;
   e.preventDefault();
   if(flip||drag||e.repeat)return;
   if(groupOf()==='home'&&current===siblings().at(-1)&&(e.key==='Home'||e.key==='Escape'))return;
   if(directions.has(e.key))adjacent(directions.get(e.key));
   else if(e.key==='Escape')go(page('home',0),-1);
   else go(e.key==='Home'?siblings()[0]:siblings().at(-1));
 });
 // Use one dominant axis and consume the inertia of a trackpad swipe.
 let wheel=0,wheelTime=0;
 addEventListener('wheel',e=>{
   if(groupOf()==='study'||trigger||e.ctrlKey||e.metaKey||window.visualViewport?.scale>1.01)return;
   const unit=e.deltaMode;
   const delta=Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX;
   if(!delta)return;
   e.preventDefault();
   const now=performance.now();
   if(now-wheelTime>185)wheel=0;
   wheelTime=now;
   if(flip||drag){wheel=null;return}
   if(wheel===null)return;
   if(wheel*delta<0)wheel=0;
   wheel+=unit===0?delta:Math.sign(delta)*40;
   if(Math.abs(wheel)>=40){adjacent(Math.sign(wheel));wheel=null}
 },{passive:false});
 main.addEventListener('dragstart',e=>e.preventDefault());
 main.addEventListener('pointerdown',e=>{
   if(groupOf()==='study'||trigger||flip||drag||!e.isPrimary||e.button!==0||window.visualViewport?.scale>1.01)return;
   if(e.pointerType==='mouse'){
     if(e.target.closest('.text p,summary'))return;
     if(!e.target.closest('a,button'))e.preventDefault();
   }
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp};
 });
 function travel(d,e){
   return d.vertical?d.y-e.clientY:d.x-e.clientX;
 }
 addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   if(drag.vertical===undefined){
     const dx=Math.abs(e.clientX-drag.x),dy=Math.abs(e.clientY-drag.y);
     if(Math.max(dx,dy)<11)return;
     // Keep the visual turn horizontal even when the finger moves up.
     drag.vertical=dy>dx;
     drag.span=drag.vertical?Math.min(main.clientHeight*.65,400):main.clientWidth*.88;
     const dir=Math.sign(travel(drag,e)),to=target(dir);
     main.setPointerCapture(e.pointerId);
     if(!to)return;
     start(to,dir,drag.y<main.clientHeight*.4?-1:1);
   }
   if(!flip)return;
   flip.progress=clamp(flip.dir*travel(drag,e)/drag.span);
   if(!reduced.matches&&!raf)raf=requestAnimationFrame(draw);
 });
 function release(e){
   if(!drag||drag.id!==e.pointerId)return;
   const down=drag;drag=null;
   if(down.vertical===undefined)return;
   ignoreClick=performance.now()+220;
   const distance=travel(down,e);
   if(!flip)return;
   const forward=distance*flip.dir;
   const commit=e.type==='pointerup'&&(forward>down.span*.24||(forward>39&&forward/Math.max(1,e.timeStamp-down.time)>.32));
   if(commit)remember(flip.to);
   animate(commit);
 }
 addEventListener('pointerup',release);
 addEventListener('pointercancel',release);
 addEventListener('blur',()=>{if(drag){drag=null;if(flip)finish(false)}});
 let warmup=0;
 function warmPages(){
   const token=++warmup;
   const pending=state.home.filter(el=>el!==current&&!prepared.has(el));
   const idle=fn=>window.requestIdleCallback ? window.requestIdleCallback(fn) : setTimeout(fn,36);
   function next(){
     if(token!==warmup||!pending.length)return;
     if(flip||drag){setTimeout(next,120);return}
     fit(pending.shift());
     if(pending.length)idle(next);
   }
   idle(next);
 }
 function size(){
   prepared=new WeakSet();
   drag=null;if(flip)finish(flip.commit);
   fit(current);positionContent();warmPages();
 }
 root.classList.add('bound');
 if(main.dataset.part==='study')mountStudy(document);else mountHome(document);
 show(page(...readLocation()),false);
 addEventListener('resize',size);
 document.fonts.ready.then(()=>{prepared=new WeakSet();fit(current);positionContent();warmPages()});
})();
