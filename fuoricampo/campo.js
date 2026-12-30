(() => {
  const root = document.documentElement;
  const panels = [...document.querySelectorAll('main section')];
  const stills = [...document.querySelectorAll('.still')];
  const copies = panels.map(p => p.querySelector('.copy'));
  const reel = document.querySelector('.reel');
  const menu = document.querySelector('.mobile-menu');
  const links = [...document.querySelectorAll('nav a,#indice a')];
  const next = document.querySelector('.next');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let horizontal, linear, step, height, index = -1, pending = false;
  const last = panels.length - 1;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const ease = x => x * x * (3 - 2*x);
  function setActive(current) {
    if (index === current) return;
    index = current;
    for (const link of links) {
      if (link.hash === '#' + panels[index].id) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    next.href = '#' + panels[(index+1) % panels.length].id;
    next.querySelector('.suggestion').textContent = index === last ? 'Torna in alto' : 'Scorri';
    next.classList.toggle('end',index===last);
    next.setAttribute('aria-label', index===last ? 'Torna in alto' : 'Scorri al capitolo ' + links[index+1].textContent);
  }
  function draw() {
    pending = false;
    if (linear) return;
    const pos = clamp(window.scrollY / height, 0, last);
    const current = Math.round(pos);
    setActive(current);
    const frame = reduced.matches ? current : pos;
    const offset = -(frame + 1) * step;
    reel.style.transform = horizontal ? 'translate3d(' + offset + 'px,0,0)' : 'translate3d(0,' + offset + 'px,0)';
    root.style.setProperty('--spin', (reduced.matches ? 0 : frame * 90)+'deg');
    stills.forEach((s,i) => {
      const value = ease(clamp(1-Math.abs(i-1-frame), 0, 1));
      s.style.setProperty('--light',String(value));
    });
    copies.forEach((copy,i) => {
      const delta = pos - i;
      const opacity = 1 - ease(clamp((Math.abs(delta)-.075)/.47, 0, 1));
      copy.style.opacity = reduced.matches ? (i===current ? 1 : 0) : opacity;
      const drift = horizontal ? 46 : 84;
      const shift = delta * height - (reduced.matches ? 0 : delta * drift);
      copy.style.transform = 'translate3d(0,' + shift + 'px,0)';
      copy.style.pointerEvents = i===current ? 'auto' : 'none';
      copy.style.visibility = Math.abs(delta) > .9 ? 'hidden' : 'visible';
      copy.inert = i !== current;
    });
  }
  function schedule() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(draw);
    }
  }
  function measure() {
    root.classList.remove('linear');
    horizontal = getComputedStyle(reel).flexDirection === 'row';
    step = (horizontal ? reel.getBoundingClientRect().width : reel.getBoundingClientRect().height) + parseFloat(getComputedStyle(reel).gap);
    height = panels[0].getBoundingClientRect().height;
    linear = height < 495 || innerWidth < 305 || panels.some(p=>Math.abs(p.getBoundingClientRect().height - height)>1);
    root.classList.toggle('linear', linear);
    if (linear) {
      copies.forEach(copy=>{
        copy.inert = false;
        copy.style.removeProperty('visibility');
        copy.style.removeProperty('pointer-events');
      });
      return;
    }
    draw();
  }
  copies.forEach((copy,i) => {
    copy.style.setProperty('--photo','url("'+stills[i+1].querySelector('img').src+'")');
  });
  const dialogs = [...document.querySelectorAll('dialog')];
  function closeAll() {
    dialogs.forEach(d=>{ if (d.open) d.close(); });
  }
  document.querySelectorAll('[data-dialog]').forEach(button=>{
    button.addEventListener('click',()=>{
      const dialog=document.getElementById(button.dataset.dialog);
      closeAll();
      dialog.showModal();
      dialog.scrollTop=0;
      menu.setAttribute('aria-expanded',document.getElementById('indice').open);
    });
  });
  dialogs.forEach(dialog=>{
    dialog.addEventListener('click',e=>{
      const b=dialog.getBoundingClientRect();
      if (e.target.closest('.close,a[href^="#"]') || (e.target===dialog && (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom))) dialog.close();
    });
    dialog.addEventListener('close',()=>menu.setAttribute('aria-expanded',document.getElementById('indice').open));
  });
  document.addEventListener('keydown',e=>{
    if (linear || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.querySelector('dialog[open]')) return;
    const diff = ['ArrowDown','ArrowRight','PageDown'].includes(e.key) ? 1 : ['ArrowUp','ArrowLeft','PageUp'].includes(e.key) ? -1 : 0;
    if (!diff) return;
    e.preventDefault();
    panels[clamp(index + diff,0,last)].scrollIntoView();
  });
  const main = document.querySelector('main');
  let touch = null;
  main.addEventListener('touchstart', e=>{
    touch = !linear && horizontal && e.touches.length===1 && !e.target.closest('button,a') ? e.touches[0] : null;
  },{passive:true});
  main.addEventListener('touchend', e=>{
    if (!touch) return;
    const dx = touch.clientX - e.changedTouches[0].clientX;
    const dy = touch.clientY - e.changedTouches[0].clientY;
    touch = null;
    if (Math.abs(dx) > 46 && Math.abs(dx) > 1.65 * Math.abs(dy)) {
      panels[clamp(index + Math.sign(dx), 0, last)].scrollIntoView();
    }
  },{passive:true});
  main.addEventListener('touchcancel', ()=>{ touch=null; },{passive:true});
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',measure);
  window.addEventListener('pageshow',measure);
  reduced.addEventListener('change',schedule);
  measure();
  document.fonts.ready.then(measure);
})();
