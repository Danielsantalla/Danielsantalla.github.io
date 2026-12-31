'use strict';
function SkateEffects(ctx,reduce){
 const tau=2*Math.PI,rand=(a,b)=>a+Math.random()*(b-a);
 const items=[],wheels=[null,null];
 let comboCue=null,bonusCue=null;
 // A pointed ink silhouette with a hot core, shared by both wheel trails and impacts.
 const outer=new Path2D('M0 -12 C1 -5 10 4 0 11 Q-8 7 0 -12Z');
 const inner=new Path2D('M-1 -2 Q5 5 0 9 Q-4 6 -1 -2Z');
 const fire=ctx.createLinearGradient(0,-12,0,10);
 fire.addColorStop(0,'#e90331');fire.addColorStop(.57,'#ff4218');fire.addColorStop(.97,'#ffb915');
 function clearCombo(){comboCue=null;bonusCue=null}
 function clear(){items.length=0;wheels.fill(null);clearCombo()}
 function combo(count){
  if(count>=2)comboCue={count,life:.85,max:.85};
 }
 function bonus(x,y){
  bonusCue={life:1,max:1};
  goldBurst(x,y,32);
 }
 function drawCombo(p,minY=-Infinity){
  if(!comboCue&&!bonusCue)return;
  const side=p.x<160?1:-1;
  function cue(q,label,size,offset,color){
   const t=q.life/q.max,u=1-t;
   ctx.save();ctx.translate(p.x+side*65,Math.max(minY,p.y+31-(reduce?0:10*u))+offset);
   if(!reduce){
    ctx.rotate(-.1);const pop=1+.28*Math.exp(-u*10)*Math.cos(u*16);
    ctx.scale(pop,pop);ctx.globalAlpha=Math.min(1,t*4);
   }
   ctx.font='italic 1000 '+size+'px Arial,sans-serif';ctx.textAlign='center';ctx.lineJoin='round';
   ctx.lineWidth=4;ctx.strokeStyle='#111';ctx.strokeText(label,0,0);
   ctx.fillStyle=color;ctx.fillText(label,0,0);ctx.restore();
  }
  if(bonusCue)cue(bonusCue,'2× POINTS!',19,0,'#fff347');
  if(comboCue)cue(comboCue,'COMBO ×'+comboCue.count,bonusCue?14:17,bonusCue?22:0,'#ffda23');
 }
 function add(kind,x,y,vx,vy,life,r,a,color){
  items.push({kind,x,y,vx,vy,life,max:life,r,a,color});
 }
 function goldBurst(x,y,count=18){
  if(reduce)return;
  const side=x<160?1:-1;
  for(let i=0;i<count;i++){
   const a=rand(-1.15,.85),v=rand(145,440);
   add('spark',x,y,side*Math.cos(a)*v,Math.sin(a)*v-65,
    rand(.3,.56),rand(3,7),a,['#ffae0e','#ffda31','#fff3a7'][i%3]);
  }
 }
 function perfect(x){
  if(reduce)return;
  const side=x<160?1:-1;
  for(const wheel of [-10,10]){
   for(let i=0;i<9;i++){
    const a=(i-4)*.36+rand(-.08,.08);
    add('flash',x+side*3,wheel,0,0,rand(.2,.31),rand(35,82),side>0?a:Math.PI-a);
   }
  }
  goldBurst(x,0);
  add('perfect',x+side*52,-49,0,-23,.76);
 }
 function impact(x,y,crash=false){
  if(reduce)return;
  if(!crash)add('ring',x,y,0,0,.33,0,0);
  for(let i=0;i<38;i++){
   const a=rand(0,tau),v=rand(76,332),hot=!crash&&i%3===0;
   add(hot?'fire':'ray',x,y,v*Math.sin(a),v*Math.cos(a)-65,rand(.13,.38),hot?rand(5,10):rand(4,16),-a,
     crash?['#111','#e81025','#111'][i%3]:['#161318','#ffb20c','#ff4216'][i%3]);
  }
 }
 function tick(dt,p,g){
  if(comboCue&&(comboCue.life-=dt)<=0)comboCue=null;
  if(bonusCue&&(bonusCue.life-=dt)<=0)bonusCue=null;
  if(reduce)return;
  let count=0;
  for(const q of items){
   q.life-=dt;if(q.life<=0)continue;
   q.x+=q.vx*dt;q.y+=q.vy*dt;
   if(q.kind!=='ring'&&q.kind!=='flash'&&q.kind!=='perfect')q.vy+=dt*142;
   items[count++]=q;
  }
  items.length=count;
  const air=g.phase==='air',angle=p.a+tau*SkateMotion.deckTurn(g);
  const spin=Math.abs(g.omega),travel=air?4*g.height/g.duration*(2*g.air/g.duration-1):0;
  if(air&&Math.abs(travel)>170&&Math.random()<.22){
   const side=p.x<160?1:-1;
   add('ray',p.x+side*rand(-8,48),p.y+Math.sign(travel)*rand(32,94),0,-travel*.14,
    rand(.12,.28),rand(9,29),0,'#777');
  }
  if((!air&&g.phase!=='ground')||(!g.fire&&spin<1)){wheels.fill(null);return}
  const strength=Math.min(1,.52+spin*.09+Math.min(.48,Math.max(0,g.height-144)*.00068)+(g.phase==='ground'?.28:0));
  const yaw=SkateMotion.yaw(g)+g.twist*tau*SkateMotion.trickProgress(g);
  for(let i=0;i<2;i++){
   const dx=(i?10:-10)*Math.cos(yaw);
   const x=p.x+24*Math.sin(p.a)+dx*Math.cos(angle)-21*Math.sin(angle);
   const y=p.y-24*Math.cos(p.a)+dx*Math.sin(angle)+21*Math.cos(angle);
   const prev=wheels[i];if(!prev){wheels[i]={x,y};continue}
   const vx=x-prev.x,vy=y-prev.y,d=Math.hypot(vx,vy);
   if(d<5.2)continue;
   const n=Math.min(5,Math.ceil(d/8)),a=Math.atan2(-vx,vy);
   for(let j=1;j<=n;j++){
    const r=rand(5.6,9.6)*strength;
    add('fire',prev.x+vx*j/n,prev.y+vy*j/n,rand(-17,17),rand(-35,10),
     .082+strength*.079,r,a+rand(-.25,.25));
   }
   wheels[i]={x,y};
  }
 }
 function draw(night){
  ctx.save();
  for(const q of items){
   const t=q.life/q.max,u=1-t;
   if(q.kind==='flash'){
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);
    const tip=q.r*(1-t**3),base=tip*u*u;
    ctx.globalAlpha=Math.min(1,t*3);
    ctx.beginPath();ctx.moveTo(base,0);ctx.lineTo(base+5,-3*t);
    ctx.lineTo(tip,0);ctx.lineTo(base+5,3*t);ctx.closePath();
    ctx.fillStyle='#ffcf19';ctx.fill();ctx.strokeStyle='#ad6300';ctx.lineWidth=.75*t;ctx.stroke();
    ctx.restore();
   }else if(q.kind==='perfect'){
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(-.1);
    const size=1+.2*Math.sin(Math.min(1,u*5)*Math.PI);
    ctx.scale(size,size);ctx.globalAlpha=Math.min(1,t*4,u*14);
    ctx.font='italic 1000 17px Arial,sans-serif';ctx.textAlign='center';ctx.lineJoin='round';
    ctx.lineWidth=4;ctx.strokeStyle='#111';ctx.strokeText('PERFECT!',0,0);
    ctx.fillStyle='#ffda23';ctx.fillText('PERFECT!',0,0);ctx.restore();
   }else if(q.kind==='ring'){
    for(let i=0;i<3;i++){
     const r=(1-t**2)*(93-i*19);
     ctx.beginPath();ctx.ellipse(q.x,q.y,r*.32,r,0,0,tau);
     ctx.globalAlpha=t;ctx.lineWidth=1.8*t+.55;ctx.strokeStyle=['#f21938','#ff7b18','#ffc519'][i];ctx.stroke();
    }
   }else if(q.kind==='spark'){
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a+u*3);
    const r=q.r*Math.sin(Math.PI*u);ctx.scale(r,r);
    ctx.beginPath();
    for(let i=0;i<8;i++){
     const a=i*tau/8,d=i%2 ? .3 : 1;
     ctx.lineTo(Math.cos(a)*d,Math.sin(a)*d);
    }
    ctx.closePath();ctx.globalAlpha=Math.min(1,t*4);
    ctx.fillStyle=q.color;ctx.fill();ctx.strokeStyle='#111';ctx.lineWidth=.19;ctx.stroke();ctx.restore();
   }else if(q.kind==='ray'){
    const x=Math.sin(q.a)*q.r,y=Math.cos(q.a)*q.r;
    ctx.globalAlpha=t;ctx.strokeStyle=night>.5?'#fff':q.color;ctx.lineWidth=1.2;
    ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x-x,q.y+y);ctx.stroke();
   }else{
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a+.23*u);
    const r=q.r*(.37+.63*t);ctx.globalAlpha=Math.min(1,t*2.3);
    ctx.scale(r/8,r/8);ctx.fillStyle=fire;ctx.fill(outer);
    ctx.strokeStyle='#19101a';ctx.lineWidth=1.15;ctx.stroke(outer);
    ctx.fillStyle='#ffdd26';ctx.fill(inner);ctx.restore();
   }
  }
  ctx.restore();
 }
 return {clear,clearCombo,combo,bonus,drawCombo,impact,perfect,goldBurst,tick,draw};
}
