// The title stays fixed. Each beat is one ballistic hop, a slide through the gap,
// and a landing one floor lower. The camera continues moving after contact.
(()=>{
  const cover=document.getElementById('drop-cover');
  if(!cover)return;
  const floors=cover.querySelectorAll('.drop-floors use');
  const ball=cover.querySelector('.drop-orb'),impact=cover.querySelector('.drop-impact');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>{const t=clamp(x);return t*t*(3-2*t);};
  const spacing=94,radius=16,beat=800;
  function render(time){
    const hop=Math.floor(time/beat),t=time/beat-hop;
    const slide=ease((t-.15)/.53);
    const camera=spacing*(ease((t+.45)/.60)-1+ease((t-.55)/.60));
    const floorY=204-camera;
    for(let i=0;i<floors.length;i++){
      const n=i-1,mirror=(hop+n)%2!==0;
      const y=floorY+n*spacing;
      const shift=130*(i%2?slide:1-slide);
      floors[i].setAttribute('transform','translate('+(mirror?600-shift:shift)+' '+y+') scale('+(mirror?-1:1)+' 1)');
      floors[i].setAttribute('opacity',ease((y-133)/38));
    }
    const fall=(spacing+300)*t*t-300*t;
    const contact=ease((t-.965)/.035);
    const ms=t*beat,release=ease((ms-22)/70),returning=ease((ms-92)/65),settle=ease((ms-157)/53);
    const squash=1-release+contact,stretch=clamp((t-.68)/.28)*(1-contact);
    const sx=1+.44*squash-.21*(release-returning)+.05*(returning-settle)-.1*stretch;
    const sy=1-.35*squash+.29*(release-returning)-.04*(returning-settle)+.2*stretch;
    const y=floorY+fall-radius*sy;
    ball.setAttribute('transform','translate(300 '+y+') scale('+sx+' '+sy+')');
    impact.setAttribute('transform','translate(300 '+floorY+')');
    impact.setAttribute('opacity',1-clamp(t*beat/90));
  }
  let frame=0,previous=0,elapsed=0,visible=true;
  function animate(now){
    if(previous)elapsed+=Math.min(now-previous,80);
    previous=now;render(elapsed);
    frame=requestAnimationFrame(animate);
  }
  function sync(){
    cancelAnimationFrame(frame);previous=0;
    if(reduced.matches){render(beat*.19);return;}
    if(visible&&!document.hidden)frame=requestAnimationFrame(animate);
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(cover);
  }
  reduced.addEventListener?.('change',sync);
  document.addEventListener('visibilitychange',sync);
  sync();
})();
