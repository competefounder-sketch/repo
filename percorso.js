'use strict';
(() => {
  // Alcune copie della vecchia home richiamano ancora questo script.
  const section = document.querySelector('main#esperienze');
  if (!section) {
    document.querySelector('#inizio > #esperienze')?.remove();
    document.querySelector('.vai-agli-studi')?.setAttribute('href', 'percorso-di-studi.html?v=43');
    return;
  }
  // Ripristina la posizione nativa della landing. Per gli accessi diretti resta il link al profilo.
  const from = document.referrer && new URL(document.referrer);
  let fromHome = from && from.origin === location.origin && (from.pathname === '/' || from.pathname === '/index.html');
  try {
    const opened = Number(sessionStorage.getItem('eduardo:apertura-studi'));
    sessionStorage.removeItem('eduardo:apertura-studi');
    if (!from && Date.now() - opened < 60000) fromHome = true;
  } catch {}
  if (fromHome && history.length > 1) {
    for (const link of section.querySelectorAll('.torna-indietro, .torna-al-profilo')) {
      link.addEventListener('click', event => {
        if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        history.back();
      });
    }
  }
  const track = section.querySelector('.percorso');
  const rows = [...track.querySelectorAll('li')];
  const route = track.querySelector('#itinerario');
  const arrow = track.querySelector('.freccia');
  const clip = track.querySelector('#avanzamento rect');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let points = [], stops = [], wanted = 0, current = 0;
  let frame = 0, pending = 0, moving = null, resumeAt = 0;
  const smooth = t => t * t * (3 - 2 * t);

  function draw(distance) {
    const tip = route.getPointAtLength(distance);
    const tail = route.getPointAtLength(Math.max(0, distance - 3));
    const angle = Math.atan2(tail.x - tip.x, tip.y - tail.y) * 180 / Math.PI;
    clip.setAttribute('height', tip.y);
    arrow.setAttribute('transform', 'translate(' + tip.x + ' ' + tip.y + ') rotate(' + angle + ')');
  }

  function land(index) {
    current = index;
    draw(stops[index]);
    rows.forEach((row, i) => {
      row.classList.toggle('raggiunta', i < index);
      row.classList.toggle('attuale', i + 1 === index);
    });
  }

  // Il tratto termina prima del punto. Il testo resta leggibile anche durante il moto.
  function layout() {
    pending = 0;
    const rect = track.getBoundingClientRect();
    if (!rect.width) return;
    points = rows.map(row => {
      const pin = row.querySelector('.punto').getBoundingClientRect();
      const bounds = row.getBoundingClientRect();
      return {
        x: pin.left + pin.width / 2 - rect.left,
        y: pin.top + pin.height / 2 - rect.top,
        top: bounds.top - rect.top, bottom: bounds.bottom - rect.top
      };
    });
    let d = 'M ' + (rect.width * .5) + ' 8';
    stops = [1];
    // Le curve attraversano soltanto lo spazio libero tra due testi.
    for (const [i, point] of points.entries()) {
      const prev = points[i-1];
      const x = prev ? prev.x : rect.width * .5;
      const from = prev ? prev.bottom : 8;
      const gap = point.top - from;
      d += ' V ' + from + ' C ' + x + ' ' + (from + gap * .6) + ' ' +
        point.x + ' ' + (point.top - gap * .6) + ' ' + point.x + ' ' + point.top +
        ' V ' + point.y;
      route.setAttribute('d', d);
      stops.push(route.getTotalLength() - 17);
    }
    cancelAnimationFrame(frame);
    frame = 0;
    moving = null;
    resumeAt = 0;
    track.classList.add('pronto');
    readPosition(true);
  }

  function travel(now) {
    frame = 0;
    if (!moving && wanted === current) return;
    if (now >= resumeAt) {
      if (!moving) {
        const delta = wanted - current;
        moving = { to: current + Math.sign(delta), start: now,
          duration: Math.abs(delta) > 1 ? 300 : (current ? 720 : 540) };
        if (current) rows[current-1].classList.remove('attuale');
      }
      const t = Math.min(1, (now - moving.start) / moving.duration);
      draw(stops[current] + (stops[moving.to] - stops[current]) * smooth(t));
      if (t === 1) {
        land(moving.to);
        moving = null;
        resumeAt = now + 165;
      }
    }
    if (moving || wanted !== current) frame = requestAnimationFrame(travel);
  }

  function readPosition(reset) {
    if (!points.length) return;
    const rect = section.getBoundingClientRect();
    const h = window.innerHeight;
    const top = track.getBoundingClientRect().top;
    track.style.setProperty('--sopra', -top + 'px');
    track.style.setProperty('--fondo', (h - top) + 'px');
    let index = 0;
    if (still.matches || rect.bottom <= h + 1) index = rows.length;
    else {
      for (const [i, point] of points.entries()) {
        const line = h * (i === 0 ? .74 : .51);
        const threshold = i === points.length-1
          ? Math.max(line, h - (rect.bottom - top - point.y) + Math.min(h * .09, 75)) : line;
        if (top + point.y <= threshold + (!reset && wanted > i ? 16 : 0)) index = i + 1;
      }
    }
    wanted = index;
    if (reset || still.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      moving = null;
      resumeAt = 0;
      if (reset || current !== wanted) land(wanted);
    } else if (!frame && wanted !== current) {
      frame = requestAnimationFrame(travel);
    }
  }

  function measure() { if (!pending) pending = requestAnimationFrame(layout); }
  const watch = new ResizeObserver(measure);
  watch.observe(track);
  rows.forEach(row => watch.observe(row));
  window.addEventListener('scroll', () => readPosition(false), {passive:true});
  window.addEventListener('resize', () => readPosition(false), {passive:true});
  window.addEventListener('pageshow', measure);
  still.addEventListener('change', measure);
  document.fonts?.ready.then(measure);
  layout();
})();
