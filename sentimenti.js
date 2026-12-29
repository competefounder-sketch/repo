'use strict';
(() => {
  const section=document.querySelector('#temi');
  const field=section.querySelector('.wrap'), title=field.querySelector('h2');
  const words=[...field.querySelectorAll('li')];
  const portrait=matchMedia('(max-aspect-ratio:1/1),(max-width:33rem) and (min-height:32rem)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // Centri e ampiezze delle orbite, in percentuale dell'area disponibile.
  const wide=[
    [19,21,10,8],[80,24,8,7],[52,85,11,7],
    [40,10,9,6],[17,70,8,7],[64,9,7,5],[11,46,6,9],[88,47,6,8],
    [75,69,9,8],[25,91,9,5],[47,26,9,6],[85,91,8,6],[40,68,8,5]
  ];
  const narrow=[
    [30,10,12,5],[66,22,12,6],[65,64,12,5],
    [77,8,11,4],[73,84,11,6],[34,34,13,5],[18,23,10,6],[20,64,11,5],
    [76,35,10,6],[22,86,10,5],[32,75,13,4],[78,74,10,5],[53,94,15,4]
  ];
  const pause=document.createElement('button');
  pause.type='button';
  pause.className='pausa-sentimenti';
  pause.textContent='Ferma le parole';
  field.append(pause);
  const duration=42000, steps=168, tau=2*Math.PI;
  const bound=(x,min,max)=>Math.max(min,Math.min(x,max));
  let running=false, visible=false, stopped=false, tracks=[], queued=0;

  // Prima del movimento riserviamo spazio al titolo e separiamo gli ingombri delle parole.
  function separate(points,heading,W,H,margin){
    for(let n=0;n<6;n++){
      for(let i=0;i<points.length;i++){
        const a=points[i];
        for(let j=0;j<i;j++){
          const b=points[j],dx=a.x-b.x,dy=a.y-b.y;
          const ox=a.w+b.w-Math.abs(dx),oy=a.h+b.h-Math.abs(dy);
          if(ox<=0||oy<=0)continue;
          if(ox<oy*1.35){
            const move=(dx>0?1:-1)*ox/2;a.x+=move;b.x-=move;
          }else{
            const move=(dy>0?1:-1)*oy/2;a.y+=move;b.y-=move;
          }
        }
      }
      for(const a of points){
        if(a.side===0)a.y=Math.min(a.y,heading.top-a.h);
        if(a.side===1)a.y=Math.max(a.y,heading.bottom+a.h);
        if(a.side===2)a.x=Math.min(a.x,heading.left-a.w);
        if(a.side===3)a.x=Math.max(a.x,heading.right+a.w);
        a.x=bound(a.x,a.w+margin,W-a.w-margin);
        a.y=bound(a.y,a.h,H-a.h);
      }
    }
  }

  function playback(){
    const play=visible&&!document.hidden&&!stopped&&!reduced.matches;
    if(play===running)return;
    running=play;
    for(const animation of tracks)play?animation.play():animation.pause();
  }
  function compose(){
    queued=0;
    const W=field.clientWidth,H=field.clientHeight;
    if(!W||!H)return;
    const compact=portrait.matches, layout=compact?narrow:wide;
    const gap=Math.min(W*.024,H*.023,22);
    const heading={
      top:title.offsetTop-gap,bottom:title.offsetTop+title.offsetHeight+gap,
      left:title.offsetLeft-gap,right:title.offsetLeft+title.offsetWidth+gap
    };
    const boxes=words.map((li,i)=>{
      const [x,y,dx,dy]=layout[i];
      const width=li.offsetWidth, height=li.offsetHeight;
      return {x:x*.01*W,y:y*.01*H,dx:dx*.01*W,dy:dy*.01*H,
        width,height,w:width*.54+gap*.62,h:height*.55+width*.045+gap*.38,
        side:!compact&&(i===6||i===7)?i-4:(y<50?0:1)};
    });
    const still=reduced.matches;
    const t0=tracks[0]?.currentTime||0;
    tracks.forEach(anim=>anim.cancel());
    tracks=[];running=false;
    const path=boxes.map(()=>[]);
    // Il moto sullo schermo usa solo trasformazioni e opacità, senza spostare la pagina.
    const count=still?1:steps;
    for(let step=0;step<count;step++){
      const t=step*tau/steps;
      const frame=boxes.map((b,i)=>{
        const a=t*(2+i%3)+2.4*i+.55;
        const c=t*(3+i%2)-i*1.94+.23;
        const z=still?0:Math.cos(t*2+i*1.78);
        return {...b,x:b.x+(still?0:b.dx*(.8*Math.sin(a)+.2*Math.sin(c))),
          y:b.y+(still?0:b.dy*(.72*Math.cos(c)+.28*Math.cos(a))),
          angle:still?0:4.7*Math.sin(a+.2),z};
      });
      separate(frame,heading,W,H,gap*.42);
      frame.forEach((v,i)=>path[i].push(v));
    }
    words.forEach((li,i)=>{
      const frames=path[i].map((p,k,all)=>{
        const before=all[(k+count-1)%count], after=all[(k+1)%count];
        const x=(before.x+2*p.x+after.x)*.25-p.width/2;
        const y=(before.y+2*p.y+after.y)*.25-p.height/2;
        return {transform:'translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) rotate('+p.angle.toFixed(2)+'deg) scale('+(1+p.z*.049).toFixed(3)+')',
          opacity:i<3 ? .95+.05*p.z : .88+.10*p.z};
      });
      if(still){Object.assign(li.style,frames[0]);return}
      li.removeAttribute('style');
      frames.push(frames[0]);
      const animation=li.animate(frames,{duration,iterations:Infinity,easing:'linear'});
      animation.pause();animation.currentTime=t0;
      tracks.push(animation);
    });
    playback();
  }
  function schedule(){if(!queued)queued=requestAnimationFrame(compose)}
  pause.addEventListener('click',()=>{
    stopped=!stopped;
    pause.textContent=stopped?'Riavvia le parole':'Ferma le parole';
    playback();
  });
  field.classList.add('in-volo');
  compose();
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;playback()});
  observer.observe(section);
  const resize=new ResizeObserver(schedule);
  resize.observe(field);resize.observe(title);
  document.fonts.ready.then(schedule);
  reduced.addEventListener('change',schedule);
  portrait.addEventListener('change',schedule);
  document.addEventListener('visibilitychange',playback);
})();
