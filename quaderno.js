'use strict';
(() => {
  const root=document.documentElement;
  const $=s=>document.querySelector(s);
  const all=s=>[...document.querySelectorAll(s)];
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const button=$('.menu-trigger'), menu=$('#menu-links'), bar=$('.barra');
  const sections=all('main section');
  const anchors=all('#menu-links a');
  const zone=['inizio',...sections.slice(1).map(s=>s.id)];
  const palette=sections.map(section=>getComputedStyle(section).backgroundColor);
  const headerLink=$('.rapido');
  let active=-1, currentColor='', menuAt=0, frame;
  function arrange(){
    if(!menu.hidden)root.style.setProperty('--push',menu.offsetHeight+'px');
  }
  function toggle(open,focus=false){
    menu.hidden=!open;
    button.setAttribute('aria-expanded',String(open));
    if(open){menuAt=scrollY;arrange()}
    document.body.classList.toggle('aperto',open);
    refresh();
    if(focus)button.focus({preventScroll:true});
  }
  function update(){
    frame=0;
    if(opening)return;
    if(!menu.hidden && Math.abs(scrollY-menuAt)>20)toggle(false);
    const top=$('.top').getBoundingClientRect().bottom;
    const rects=sections.map(s=>s.offsetTop-scrollY);
    let current=0,header=0;
    for(let i=1;i<rects.length;i++){
      if(rects[i] <= Math.max(top+8,innerHeight*.34))current=i;
      if(rects[i]<=top+1)header=i;
    }
    const showFast=$('.center .invia').getBoundingClientRect().bottom<top && current!==sections.length-1;
    document.body.classList.toggle('lendo',scrollY>15);
    headerLink.hidden=!showFast && menu.hidden;
    if(active!==current){
      active=current;
      anchors.forEach(a=>{
        if(a.hash==='#'+zone[active])a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      });
    }
    if(currentColor!==zone[header]){
      currentColor=zone[header];
      document.body.dataset.zona=currentColor;
      root.style.setProperty('--paper-color',palette[header]);
      $('meta[name=theme-color]').content=palette[header];
    }
  }
  function refresh(){if(!frame)frame=requestAnimationFrame(update)}
  addEventListener('scroll',refresh,{passive:true});
  addEventListener('resize',()=>{arrange();refresh()});
  addEventListener('pageshow',refresh);
  document.fonts.ready.then(refresh);
  button.onclick=()=>toggle(menu.hidden);
  document.addEventListener('pointerdown',e=>{
    if(!menu.hidden&&!e.target.closest('header'))toggle(false);
  },{passive:true});
  document.addEventListener('focusin',e=>{if(!menu.hidden&&!bar.contains(e.target))toggle(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!menu.hidden){e.preventDefault();toggle(false,true)}
  });
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
    const target=document.getElementById(a.hash.slice(1));
    if(!target)return;
    e.preventDefault();
    if(opening)return;
    const sfoglia=verticale && a.classList.contains('scorri') && menu.hidden && !motion.matches;
    toggle(false);
    if(location.hash!==a.hash)history.pushState(null,'',a.hash);
    if(sfoglia)liftCover();
    else move(target,false);
  });
  function move(target,instant){
    const y=target===document.body?0:Math.max(0, target.offsetTop-bar.offsetHeight);
    window.scrollTo({top:y,behavior:instant||motion.matches?'instant':'smooth'});
    const focus=target===document.body?$('.firma'):target.querySelector('h2');
    if(focus){focus.tabIndex=-1;focus.focus({preventScroll:true})}
    refresh();
  }
  // Solo la copertina del quaderno verticale si solleva fino alla spirale.
  // Il resto della pagina mantiene lo scorrimento e i collegamenti nativi.
  const verticale=root.classList.contains('verticale');
  const cover=sections[0], prima=sections[1];
  let opening=false;
  function canOpen(){
    return !opening && menu.hidden && !motion.matches &&
      (window.visualViewport?.scale??1)<=1.01 && scrollY>=-1 &&
      scrollY<=Math.max(0,cover.offsetHeight-innerHeight)+8;
  }
  function liftCover(){
    const from=scrollY, to=prima.offsetTop-bar.offsetHeight;
    if(to<=from || !CSS.supports("clip-path","inset(0)")){move(prima,true);return}
    const height=cover.offsetHeight, width=cover.offsetWidth;
    const edge=document.createElement('div');
    edge.className='piega';
    edge.setAttribute('aria-hidden','true');
    const paper=document.createElement('i');
    edge.append(paper);
    $('.quaderno').append(edge);
    opening=true;
    root.classList.add('apertura');
    // La copertina rimane visivamente ferma mentre il primo capitolo si
    // posiziona sotto di essa. Gli anelli e i margini non si spostano.
    cover.style.transform='translate3d(0,'+(to-from)+'px,0)';
    // Aggiorniamo piega e ritaglio nello stesso fotogramma, anche quando
    // il browser compone le trasformazioni su un thread separato.
    const maxTilt=Math.min(width*.052,height*.056);
    let start;
    function draw(now){
      start??=now;
      const t=Math.min(1,(now-start)/650);
      if(t>=1 || motion.matches){
        edge.remove();
        cover.style.removeProperty('transform');
        cover.style.removeProperty('clip-path');
        root.classList.remove('apertura');
        opening=false;
        update();
        return;
      }
      const p=1-(1-t)**3*(1+3*t), curl=Math.sin(p*Math.PI);
      const center=height*(1-p), tilt=maxTilt*curl;
      const angle=Math.atan(-2*tilt/width);
      cover.style.clipPath='polygon(0 0,100% 0,100% '+(center-tilt)+'px,0 '+(center+tilt)+'px)';
      paper.style.transform='translate3d(0,'+(center-from)+'px,0) skewY('+angle+'rad) scaleY('+curl+')';
      requestAnimationFrame(draw);
    }
    move(prima,true);
    requestAnimationFrame(draw);
  }
  if(verticale){
    // Consumare solo il gesto di apertura e la sua eventuale inerzia.
    let wheelUntil=0, wheelLimit=0, finger=null, captured=false;
    const wheel=e=>{
      if(e.ctrlKey||e.metaKey||!e.cancelable||e.deltaY<=0||Math.abs(e.deltaX)>e.deltaY)return;
      const now=performance.now();
      if(opening || (now<wheelUntil && now<wheelLimit && scrollY>0)){
        e.preventDefault();wheelUntil=now+95;return;
      }
      if(!canOpen())return;
      e.preventDefault();wheelUntil=now+95;wheelLimit=now+820;
      liftCover();
    };
    addEventListener('wheel',wheel,{passive:false});
    cover.addEventListener('touchstart',e=>{
      captured=false;
      finger=e.touches.length===1 && canOpen()?e.touches[0]:null;
    },{passive:true});
    cover.addEventListener('touchmove',e=>{
      if(!finger||e.touches.length!==1||!e.cancelable)return;
      const dy=finger.clientY-e.touches[0].clientY;
      const dx=finger.clientX-e.touches[0].clientX;
      if(!captured && (dy<=0||Math.abs(dx)>dy))return;
      e.preventDefault();
      if(!captured && dy>=12 && canOpen()){captured=true;liftCover()}
    },{passive:false});
    const release=()=>{finger=null;captured=false};
    cover.addEventListener('touchend',release,{passive:true});
    cover.addEventListener('touchcancel',release,{passive:true});
    addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.defaultPrevented||
         !['ArrowDown','ArrowRight','PageDown',' '].includes(e.key)||
         e.target.closest('button,summary,input,textarea,select,[contenteditable]'))return;
      if(opening){e.preventDefault();return}
      if(!canOpen())return;
      e.preventDefault();liftCover();
    });
  }else{

    // A sideways gesture or a left/right key turns the notebook to the next section.
    let start=null, busy=false;
    function turn(sign){
      if(busy||!menu.hidden)return;
      const n=active+sign;
      if(n<0||n>=zone.length)return;
      const target=document.getElementById(zone[n]);
      const go=()=>{
        history.replaceState(null,'','#'+zone[n]);
        move(target,true);update();
      };
      if(motion.matches||!document.startViewTransition){history.replaceState(null,'','#'+zone[n]);move(target,false);return}
      busy=true;
      root.classList.toggle('precedente',sign<0);
      const t=document.startViewTransition(go);
      t.finished.finally(()=>{root.classList.remove('precedente');busy=false});
    }
    addEventListener('keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.defaultPrevented||e.repeat)return;
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}
    });
    const main=$('main');
    main.addEventListener('touchstart',e=>{
      start=e.touches.length===1 && !e.target.closest('a,button,summary') && e.touches[0].clientX>26 && e.touches[0].clientX<innerWidth-26 ? e.touches[0] : null;
    },{passive:true});
    main.addEventListener('touchend',e=>{
      if(!start||window.visualViewport?.scale>1.01)return;
      const dx=start.clientX-e.changedTouches[0].clientX,dy=start.clientY-e.changedTouches[0].clientY;
      start=null;
      if(Math.abs(dx)>58 && Math.abs(dx)>2*Math.abs(dy))turn(Math.sign(dx));
    },{passive:true});
    main.addEventListener('touchcancel',()=>{start=null},{passive:true});
  }
  const scenes=all('[data-scene]');
  all('.questions').forEach(group=>{
    const ideas=[...group.querySelectorAll('details')];
    ideas.forEach((detail,i)=>{
      detail.addEventListener('toggle',()=>{
        if(detail.open){
          ideas.forEach(other=>{if(other!==detail)other.open=false});
          if(group.closest('#ambiti')){
            scenes.forEach((s,j)=>s.classList.toggle('active',i===j));
          }
          if(document.activeElement===detail.querySelector('summary') &&
              detail.getBoundingClientRect().top<bar.offsetHeight){
            detail.scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'});
          }
        }
        refresh();
      });
    });
  });
  if('ResizeObserver' in window){
    const resize=new ResizeObserver(refresh);
    sections.forEach(section=>resize.observe(section));
  }
  const modes=all('.modes button');
  const message=$('#messaggio'), copy=$('#copia'), feedback=$('#feedback'), normal=feedback.textContent;
  let timer;
  function reset(){
    clearTimeout(timer);
    copy.lastElementChild.textContent='Copia';
    feedback.textContent=normal;
  }
  modes.forEach(b=>b.onclick=()=>{
    reset();
    modes.forEach(other=>{
      other.setAttribute('aria-pressed',String(b===other));
    });
    message.textContent='Buongiorno Eduardo, vorrei fissare un primo colloquio '+b.dataset.modo+'. Quando sarebbe disponibile?';
  });
  copy.addEventListener('click',async()=>{
    reset();
    let done=false;
    try{await navigator.clipboard.writeText(message.textContent);done=true}
    catch{
      const range=document.createRange(),selection=window.getSelection();
      range.selectNodeContents(message);selection.removeAllRanges();selection.addRange(range);
      try{done=document.execCommand('copy')}catch{}
      if(done)selection.removeAllRanges();
    }
    if(done)copy.lastElementChild.textContent='Copiato';
    feedback.textContent=done?'Testo copiato. Puoi incollarlo in un messaggio su LinkedIn.':'Seleziona il testo e copialo per incollarlo su LinkedIn.';
    timer=setTimeout(reset,7000);
  });
  if('IntersectionObserver' in window && !motion.matches){
    const io=new IntersectionObserver(items=>items.forEach(item=>{
      if(item.isIntersecting){
        item.target.classList.remove('attesa');
        io.unobserve(item.target);
      }
    }),{threshold:.08});
    sections.slice(1).forEach(s=>{s.classList.add('attesa');io.observe(s)});
  }
  update();
})();
