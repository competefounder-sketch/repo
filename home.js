'use strict';
(() => {
  const one=(s,root=document)=>root.querySelector(s);
  const all=(s,root=document)=>[...root.querySelectorAll(s)];
  // Anche con una copia precedente di percorso.js, la home termina al profilo.
  if(one('#inizio > #esperienze')){
    one('.vai-agli-studi')?.setAttribute('href','percorso-di-studi.html?v=43');
    document.addEventListener('DOMContentLoaded',()=>one('#inizio > #esperienze')?.remove(),{once:true});
  }
  // Segnala il passaggio nella stessa scheda anche se il browser omette il referrer.
  one('.vai-agli-studi')?.addEventListener('click', event=>{
    if(event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
    try { sessionStorage.setItem('eduardo:apertura-studi',String(Date.now())); } catch {}
  });
  const opening=one('.apertura'), phrases=all('.battuta');
  const field=one('.corrente'), canvas=one('canvas',field), ring=one('.invito');
  const conclusion=one('.conclusione'), closing=one('.presentazione',conclusion);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const portrait=matchMedia('(max-width:730px),(min-width:731px) and (max-aspect-ratio:4/5)');
  const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(n,hi));
  const ease=n=>n*n*(3-2*n);
  let running=0, tick=0, drawing=false, width=0, height=0;
  let position=0, pointer=false, cx=0, cy=0;
  let resizeFrame=0, pending=0;
  // Solo i link di confronto mostrano i controlli. La home mantiene la sua composizione.
  const url=new URL(location.href);
  const tones=url.searchParams.has('toni')||url.searchParams.has('tono');
  const compareKey=tones?'toni':'confronto';
  const review=url.searchParams.has(compareKey);
  const choice=Number(url.searchParams.get(review?compareKey:(tones?'tono':'hero')));
  const labels=[
    'Cormorant Garamond corsivo, verde petrolio',
    'DM Sans, blu indaco',
    'Bodoni Moda, antracite',
    'Barlow Condensed corsivo, terracotta',
    'Fraunces corsivo, prugna'
  ];
  const controls=review?one('#confronto').content.firstElementChild.cloneNode(true):null;
  const options=controls?all('button',controls):[];
  function arrange(n){
    const layout=tones?3:n;
    opening.dataset.hero=layout;
    if(tones)opening.dataset.tono=n;
    else delete opening.dataset.tono;
    phrases[2].firstElementChild.textContent=layout===5?'e continui a':'e continui';
    phrases[3].firstElementChild.textContent=layout===5?'pensarci.':'a pensarci.';
    options.forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i+1)));
  }
  if(controls){
    if(tones){
      controls.setAttribute('aria-label','Confronta font e colori della seconda parte del titolo');
      options.forEach((b,i)=>{
        b.setAttribute('aria-label',b.textContent+', '+labels[i]);
      });
    }
    opening.before(controls);
    options.forEach((b,i)=>b.addEventListener('click',()=>{
      if(b.getAttribute('aria-pressed')==='true')return;
      arrange(i+1);
      url.searchParams.set(compareKey,i+1);
      history.replaceState(null,'',url);
      // A parità di impaginazione, il cambio di carattere lascia ferma la prima metà.
      if(tones)return;
      for(const row of phrases){
        for(const entry of row.firstElementChild.getAnimations()){
          if(entry.animationName==='alza'){entry.cancel();entry.play()}
        }
      }
      resize();
    }));
  }
  if(Number.isInteger(choice)&&choice>=1&&choice<=5)arrange(choice);
  else if(review||tones)arrange(1);
  if(tones&&review&&document.fonts){
    for(const font of ['italic 400 1em Garamond','400 1em Bodoni','italic 400 1em Barlow','italic 400 1em Fraunces']){
      document.fonts.load(font,'e continui a pensarci.').catch(()=>{});
    }
  }

  const ctx=canvas.getContext('2d');
  let px=0,py=0,tx=0,ty=0;
  const stops=(grad,points)=>{for(const [x,c] of points)grad.addColorStop(x,c);return grad};
  function lobe(x,y,sx,sy,t,back){
    ctx.save();ctx.translate(x,y);ctx.scale(sx,sy);
    const wiggle=Math.cos(t)*.066, lift=.048*Math.sin(t*.83);
    ctx.beginPath();ctx.moveTo(-.5,-.51);ctx.lineTo(1,-.51);
    if(back){
      ctx.bezierCurveTo(1.02,.52,.86+wiggle,.98,.46,.985);
      ctx.bezierCurveTo(.12,1+lift,-.1,.95,-.5,.9);
    }else{
      ctx.bezierCurveTo(1.061,.012,1+wiggle,.094,.697,.217+lift);
      ctx.bezierCurveTo(.49+wiggle,.314+lift,.61+wiggle,.477,.436+wiggle,.703);
      ctx.bezierCurveTo(.24,.99+lift,.074,.963,-.5,1.05);
    }
    ctx.closePath();
    const shimmer=Math.cos(t)*.066;
    ctx.fillStyle=stops(ctx.createRadialGradient(.21,.125,.02,.28,.18,1.06),
      back?[[0,'#a4b8d5'],[.46,'#bbc7df'],[.83,'#dcdfee'],[1,'#faf6f2']]:
        [[0,'#cbd7ec'],[.33,'#d3dbee'],[.7,'#e1e4f3'],[1,'#fdfaf9']]);
    ctx.fill();
    ctx.clip();
    ctx.fillStyle=stops(ctx.createRadialGradient(.78+shimmer,.4,.02,.78,.4,.5),
      [[0,back?'#a7b3d279':'#fffefce1'],[.52,back?'#b7bfd747':'#f8f6ff99'],[1,'#eee8ff00']]);
    ctx.fillRect(-.51,-.6,1.8,1.9);
    ctx.fillStyle=stops(ctx.createLinearGradient(-.08,.18,.05,.97),[[0,'#abaedf0a'],[.62,'#d6d7f155'],[1,'#fef5ed80']]);
    ctx.fillRect(-.51,-.6,1.8,1.9);
    ctx.lineWidth=.004;ctx.strokeStyle='#fcfeff8f';ctx.stroke();
    ctx.restore();
  }
  function draw(time){
    if(!ctx||!width||!height)return;
    const W=width,H=height;
    ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    ctx.clearRect(0,0,W,H);
    const t=reduced.matches?1:time*.00055;
    const small=portrait.matches;
    const dx=px*W*.022,dy=py*H*.022, x=position*W*.26;
    ctx.globalAlpha=.88;
    lobe(-x+dx,-H*.08+dy,small?W*.392:W*.309,H*(small?.225:.39),t,true);
    ctx.globalAlpha=.86;
    lobe(-x*1.6-dx-(small?0:.023*W),-H*.067-dy,W*(small?.455:.343),H*(small?.398:.665),t+1.12,false);
    ctx.globalAlpha=small?.8:.67;
    lobe(W+x+dx+(small?0:.037*W),H*1.068+dy,-W*(small?.407:.288),-H*(small?.309:.471),t+2.55,false);
    field.classList.add('visible');
  }
  function animate(now){
    running=0;
    if(!drawing||reduced.matches||document.hidden)return;
    if(pointer){
      cx+=(tx-cx)*.175;cy+=(ty-cy)*.175;
      ring.style.transform='translate3d('+((cx+1)*width/2)+'px,'+((cy+1)*height/2)+'px,0) translate(-50%,-50%)';
      ring.style.setProperty('--twist',clamp((tx-cx)*65,-20,20)+'deg');
    }
    if(now-tick>=32){
      px+=(tx-px)*.079;py+=(ty-py)*.079;
      draw(now);tick=now;
    }
    running=requestAnimationFrame(animate);
  }
  function play(yes){
    drawing=!!(yes&&!document.hidden&&ctx&&!reduced.matches);
    if(drawing&&!running)running=requestAnimationFrame(animate);
    else if(!drawing&&running){cancelAnimationFrame(running);running=0}
  }
  opening.addEventListener('pointermove',ev=>{
    if(ev.pointerType==='mouse'&&!reduced.matches){
      tx=clamp(ev.clientX/width*2-1,-1,1);
      ty=clamp((ev.clientY-opening.getBoundingClientRect().top)/height*2-1,-1,1);
      if(!pointer){cx=tx;cy=ty;pointer=true}
      opening.classList.toggle('con-mouse',position<.47);
    }
  },{passive:true});
  opening.addEventListener('pointerleave',()=>{
    tx=ty=0;pointer=false;opening.classList.remove('con-mouse');
  });

  function paint(){
    pending=0;
    const h=innerHeight, y=Math.max(0,scrollY);
    const last=conclusion.getBoundingClientRect();
    const progress=clamp(y/height);
    if(controls)controls.hidden=y>65;
    if(reduced.matches)return;
    if(position!==progress){
      position=progress;
      phrases.forEach((row,i)=>{
        const k=clamp((progress-.024*i)/(.74+.053*i));
        const dx=[.018,-.015,-.01,.021][i]*width*ease(k);
        const dy=-height*progress*[.29,.18,.083,.017][i];
        row.style.transform='translate3d('+dx+'px,'+dy+'px,0)';
        row.style.opacity=1-ease(k);
        row.style.filter=k>.01?'blur('+k*(portrait.matches?8:11)+'px)':'none';
      });
      field.style.opacity=1-ease(clamp(progress/.76));
      opening.classList.toggle('con-mouse',pointer&&position<.47);
    }
    play(position<.76);
    const finish=ease(clamp((h-last.top)/(h*.86)));
    closing.style.opacity=finish;
    closing.style.filter=finish===1?'none':'blur('+10*(1-finish)+'px)';
    closing.style.transform='translate3d(0,'+((1-finish)*h*.12)+'px,0) scale('+(.915+.085*finish)+')';
  }
  function schedule(){if(!pending)pending=requestAnimationFrame(paint)}
  function measure(){
    resizeFrame=0;
    width=opening.clientWidth;height=opening.clientHeight;
    const ratio=Math.min(1.55,devicePixelRatio||1,Math.sqrt(1360000/(width*height)));
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    position=0;
    for(const node of [...phrases,field,closing])node.removeAttribute('style');
    play(false);
    opening.classList.remove('con-mouse');
    paint();draw(performance.now());
  }
  function resize(){if(!resizeFrame)resizeFrame=requestAnimationFrame(measure)}
  document.addEventListener('visibilitychange',()=>document.hidden?play(false):resize());
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',resize,{passive:true});
  addEventListener('pageshow',resize);
  reduced.addEventListener('change',resize);
  document.fonts?.ready.then(resize);
  measure();
})();
