'use strict';
(() => {
  const $ = sel => document.querySelector(sel);
  const all = sel => Array.from(document.querySelectorAll(sel));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if ($('.education')) {
    const steps = all('#steps details'), toggle = $('.all');
    function update() {
      const shown = steps.every(s => s.open);
      toggle.setAttribute('aria-expanded', String(shown));
      toggle.querySelector('span').textContent = shown ? 'Chiudi tutti i dettagli' : 'Mostra tutti i dettagli';
    }
    toggle.addEventListener('click', () => {
      const expanded = !steps.every(s => s.open);
      steps.forEach(s => s.open = expanded);
      update();
    });
    steps.forEach(s => s.addEventListener('toggle',update));
    const previous = document.referrer && new URL(document.referrer);
    $('.back').addEventListener('click', e => {
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!previous||history.length<2) return;
      if(previous.origin === location.origin && previous.pathname.replace(/index\.html$/, '') === new URL('./',location.href).pathname) {
        e.preventDefault();
        history.back();
      }
    });
    return;
  }
  const header = $('#bar'), hero = $('.hero'), menu = $('.menu');
  const sections = all('.split,.meet');
  const anchors = all('.bar nav a[href^="#"]');
  function close() {
    header.classList.remove('open');
    menu.setAttribute('aria-expanded','false');
  }
  menu.addEventListener('click', (e) => {
    const active = header.classList.toggle('open');
    menu.setAttribute('aria-expanded',String(active));
    if (active && e.detail === 0) anchors[0].focus({preventScroll:true});
  });
  document.addEventListener('click', e => { if (!e.target.closest('.menu')) close() });
  document.addEventListener('focusin', e => { if (!header.contains(e.target)) close() });
  matchMedia('(max-width:800px)').addEventListener('change',close);
  let frame = 0;
  function refresh() {
    frame = 0;
    const rect = hero.getBoundingClientRect();
    const solid = rect.bottom < (innerWidth <= 800 ? rect.height*.87 : rect.height*.83);
    header.classList.toggle('solid',solid);
    const ref = innerHeight*.38;
    let active = sections.find(s => {
      const box = s.getBoundingClientRect();
      return box.top <= ref && box.bottom > ref;
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight-4) active = sections.at(-1);
    anchors.forEach(a => {
      if (active && a.hash === '#'+active.id) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
    if(!reduced.matches && rect.bottom>0 && innerWidth>820) {
      $('.slides').style.transform='translate3d(0,'+Math.max(0,-rect.top*.18)+'px,0)';
    } else $('.slides').style.transform='';
  }
  const schedule = () => {if (!frame) frame=requestAnimationFrame(refresh)};
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  addEventListener('pageshow', () => {close(); refresh()});
  refresh();

  // The cover stays on the chosen photograph until the reader changes it.
  const shots=all('.shot'), frames=all('.frame');
  let current = 0;
  function display(n) {
    const next = (n+shots.length)%shots.length;
    if(next===current) return;
    current=next;
    shots.forEach((s,i) => {
      s.classList.toggle('on',i===current);
      s.setAttribute('aria-hidden',String(i!==current));
      frames[i].setAttribute('aria-pressed',String(i===current));
    });
    $('#current').textContent=String(current+1).padStart(2,'0');
    $('#readout').textContent=frames[current].getAttribute('aria-label');
  }
  $('.prev').addEventListener('click',()=>display(current-1));
  $('.next').addEventListener('click',()=>display(current+1));
  frames.forEach((item,i)=>item.addEventListener('click',()=>display(i)));
  addEventListener('keydown', e => {
    if(e.key==='Escape' && header.classList.contains('open')) {close();menu.focus();return}
    if(e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || header.classList.contains('open') || hero.getBoundingClientRect().bottom < innerHeight*.55) return;
    if (e.key==='ArrowRight'||e.key==='ArrowLeft') {
      e.preventDefault();
      display(current+(e.key==='ArrowRight'?1:-1));
      if(document.activeElement.matches('.frame')) frames[current].focus({preventScroll:true});
    }
  });
  let touch = null;
  hero.addEventListener('pointerdown', e => {
    if (e.pointerType==='mouse' || !e.isPrimary || e.target.closest('a,button') || header.classList.contains('open')) return;
    touch=[e.clientX,e.clientY,e.pointerId];
  });
  hero.addEventListener('pointercancel',()=>touch=null);
  hero.addEventListener('pointerup', e => {
    if(!touch || touch[2]!==e.pointerId) return;
    const dx=e.clientX-touch[0], dy=e.clientY-touch[1];
    touch=null;
    if(Math.abs(dx)>44 && Math.abs(dx)>1.5*Math.abs(dy)) display(current-Math.sign(dx));
  });

  // One photograph for each question.
  const answers=all('.questions details'), prints=all('.proof img');
  const captions=['Il confronto','Lo sguardo degli altri','La scelta'];
  answers.forEach((answer,i) => answer.addEventListener('toggle', () => {
    if (!answer.open) return;
    answers.forEach((other,k)=>{if(k!==i) other.open=false});
    prints.forEach((pic,k)=>pic.classList.toggle('on',k===i));
    $('#nome').textContent=captions[i];
    $('#numero').textContent='0'+(i+1);
  }));
  const places=all('.modes button');
  places.forEach(b=>b.addEventListener('click',()=>{
    for (const p of places) {
      p.setAttribute('aria-pressed',String(p===b));
      document.getElementById(p.getAttribute('aria-controls')).hidden=p!==b;
    }
  }));
  if(!reduced.matches && 'IntersectionObserver' in window) {
    const appear = new IntersectionObserver(items=>{
      for(const entry of items) if(entry.isIntersecting) {
        entry.target.classList.remove('pending');
        appear.unobserve(entry.target);
      }
    },{rootMargin:'0px 0px -3% 0px'});
    all('.reveal').forEach(item=>{
      if(item.getBoundingClientRect().top < innerHeight*.95) return;
      item.classList.add('pending');
      appear.observe(item);
    });
  }
})();
