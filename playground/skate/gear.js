'use strict';
const SkateGear=(()=>{
 const hats=[
  ['none','Classic',0],['cap','Snapback',10],['ice','Beanie',20],
  ['frog','Frog',35],['west','Cowboy',50],['top','Top hat',75],
  ['magic','Wizard',100],['viking','Viking',150],['king','Crown',250]
 ].map(([id,name,cost])=>({id,name,cost}));
 // Head-local artwork. The visor follows the skater's facing direction.
 function hat(c,id,face=1){
  if(!id||id==='none')return;
  const ink='#111',gold='#ffcb24';
  c.save();c.lineJoin='round';c.lineCap='round';
  function shape(path,fill,stroke=ink,w=1){
   const d=new Path2D(path);
   if(fill){c.fillStyle=fill;c.fill(d)}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(d)}
  }
  function dot(x,y,r,fill,stroke=ink){
   c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
   if(stroke){c.strokeStyle=stroke;c.lineWidth=.85;c.stroke()}
  }
  switch(id){
   case 'cap':
    dot(0,-8.9,1,'#fa263c');
    shape('M-7 -2 Q-6 -10 0 -9 Q6 -9 7 -2 Z','#ff243e');
    shape('M0 -8 Q3 -7 3 -3',null,'#af101f',.7);
    c.scale(face<0?-1:1,1);
    shape('M-6 -3 L7 -3 L'+(7+5*Math.abs(face))+' -1 L4 -1Z','#ff3845');
    break;
   case 'ice':
    shape('M-6 -3 Q-6 -10 0 -10 Q6 -10 6 -3Z','#4b8dff');
    dot(0,-11,2.4,'white');
    shape('M-7 -5 H7 V-1 H-7Z','#64d5ff');
    shape('M-4 -4 V-2 M-2 -4 V-2 M0 -4 V-2 M2 -4 V-2 M4 -4 V-2',null,'#2461ab',.6);break;
   case 'frog':
    shape('M-8 -1 L-6 -7 Q0 -10 6 -7 L8 -1Z','#62db57');
    for(const x of [-4,4]){dot(x,-8,2.9,'#86ed65');dot(x,-8,1.85,'white',null);dot(x+.3,-8,1,ink,null)}
    shape('M-1 -5 Q0 -4 1 -5 M-9 -1 H9',null,ink,1.1);break;
   case 'west':
    shape('M-6 -2 L-5 -9 Q-4 -12 0 -9 Q5 -12 5 -9 L6 -2Z','#d88239');
    shape('M-6 -4 H6',null,'#692d18',2);
    shape('M-11 -5 Q-9 -1 0 -3 Q9 -1 11 -5 Q11 1 0 -1 Q-11 1 -11 -5Z','#ffb351');
    dot(0,-3,1.4,gold);break;
   case 'top':
    shape('M-6 -3 L-7 -13 H7 L6 -3Z','#2c2c3c');
    shape('M-6 -6 H6 V-2 H-6Z','#f32939');
    shape('M-9 -2 H9',null,ink,2.2);shape('M-5 -11 L-4.7 -8',null,'#888',1);break;
   case 'magic':
    shape('M-6 -3 L-2 -12 L5 -15 L3 -11 L6 -3Z','#8944f7');
    shape('M-6 -5 H6 L7 -2 H-7Z',gold);
    shape('M-10 -1 L-6 -3 H6 L10 -1Z','#9468ff');
    shape('M0 -11 L.6 -9 L2 -8.5 L.6 -8 L0 -6.5 L-.6 -8 L-2 -8.5 L-.6 -9Z',gold,null);break;
   case 'viking':
    for(const k of [-1,1]){c.save();c.scale(k,1);shape('M5 -8 Q10 -6 10 -13 Q15 -4 6 -4Z','#fff3cb');c.restore()}
    shape('M-7 -2 Q-7 -10 0 -10 Q7 -10 7 -2Z','#a0b6cd');
    shape('M-1 -10 H1 V-4 H7 V-1 H-7 V-4 H-1Z',gold);break;
   case 'king':
    shape('M-7 -2 L-9 -11 L-4 -7 L0 -13 L4 -7 L9 -11 L7 -2Z',gold);
    shape('M-7 -4 H7 V-1 H-7Z','#ffab0f');dot(0,-6,1.6,'#ff1744');
    for(const x of [-9,0,9])dot(x,x?-11:-13,1.15,gold);break;
  }
  c.restore();
 }
 // dx, dy and an optional return stroke define both the gesture and the tutorial.
 const tricks=[
  ['rocket','Rocket',150,0,-1,.38],
  ['stomp','Stomp',175,0,1,.39],
  ['shove','Shove-it',200,-1,0,.42],
  ['kickflip','Kickflip',225,1,0,.42],
  ['cork','Corkscrew',300,-1,-1,.48],
  ['starspin','Star Spin',300,1,-1,.48],
  ['varial','Varial',350,-1,1,.50],
  ['tre','Tre Flip',400,1,1,.52],
  ['boomerang','Boomerang',500,0,-1,.55,true],
  ['rebound','Rebound',550,0,1,.57,true]
 ].map(([id,name,points,x,y,duration,back],i)=>{
  const arrow=['↑','↓','←','→','↖','↗','↙','↘','↑↓','↓↑'][i];
  const gesture=['up','down','left','right','up-left','up-right','down-left','down-right','up then down','down then up'][i];
  return {id,name,points,x,y,duration,back,arrow,gesture,key:String((i+1)%10)};
 });
 // The pair is ordered left to right at touch-down, regardless of which finger landed first.
 for(const [id,name,points,x,y,duration,gesture,key] of [
  ['airwalk','Airwalk',425,-1,0,.47,'Spread apart','Q'],
  ['cannonball','Cannonball',475,1,0,.50,'Pinch together','W'],
  ['doubleflip','Double Flip',450,0,-1,.50,'Swipe both up','E'],
  ['nosedive','Nose Dive',500,0,1,.52,'Swipe both down','R']
 ]){
  tricks.push({id,name,points,x,y,duration,gesture,key,pair:true});
 }
 const byId=Object.fromEntries(tricks.map(t=>[t.id,t]));
 const boxPrice=50;
 // Same unowned pool and three-slot shuffle as Paper Plane and Dropball.
 function offers(owned){
  const pool=hats.filter(h=>h.cost&&!owned.includes(h.id));
  for(let i=pool.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [pool[i],pool[j]]=[pool[j],pool[i]];
  }
  return pool.slice(0,3);
 }
 function drawTrick(owned){
  const pool=tricks.filter(t=>!owned.includes(t.id));
  return pool[Math.floor(Math.random()*pool.length)];
 }
 function trace(d,x,y){
  d.dx=x;d.dy=y;
  // A convincing outbound vertical stroke establishes the turn direction.
  // The return may arc sideways: measure it from the actual turning point,
  // rather than requiring the finger to end directly above/below its start.
  if(d.returnTrick)return d.returnTrick;
  const previous=d.peak||0;
  if(Math.abs(y)>Math.abs(previous)&&(Math.abs(previous)<26
    ? Math.abs(y)>=1.1*Math.abs(x)
    : y*previous>0)){
   d.peak=y;d.peakX=x;
  }
  const peak=d.peak||0,returnY=(peak-y)*Math.sign(peak),returnX=Math.abs(x-(d.peakX||0));
  if(Math.abs(peak)>=26&&returnY>=Math.max(18,Math.abs(peak)*.58)&&returnY>=returnX*.62){
   // Once the reversal has completed, keep it until release.
   d.returnTrick=tricks[peak<0?8:9];return d.returnTrick;
  }
  if(Math.hypot(x,y)<19)return null;
  const sector=Math.round(Math.atan2(y,x)*4/Math.PI);
  return tricks[[3,7,1,6,2,4,0,5][(sector+8)%8]];
 }
 function tracePair(a,b){
  const [l,r]=a.x<=b.x?[a,b]:[b,a];
  const vertical=p=>Math.abs(p.dy)>Math.abs(p.dx);
  // Ignore thumb jitter. A clear second stroke takes priority over a hold + swipe.
  if(Math.min(Math.hypot(l.dx,l.dy),Math.hypot(r.dx,r.dy))<18)return null;
  if(vertical(l)&&vertical(r)&&l.dy*r.dy>0)return l.dy<0?byId.doubleflip:byId.nosedive;
  if(!vertical(l)&&!vertical(r)&&l.dx*r.dx<0)return l.dx<0?byId.airwalk:byId.cannonball;
  return null;
 }
 // The shop and the live rider use the same timed joint and deck curves.
 function frame(id,t,base){
  const {poses}=SkatePark,tau=2*Math.PI;
  const f=t*t*(3-2*t),lift=Math.sin(Math.PI*t),snap=Math.min(1,4*t,4*(1-t));
  let spin=0,yaw=0,flip=0,twist=0,deckAngle=0,drop=0,pose;
  switch(id){
   case 'rocket':pose=poses.PEACE;deckAngle=-1.1*lift;drop=-3*lift;break;
   case 'stomp':pose=poses.GRAB;deckAngle=.65*Math.sin(tau*t);drop=8*lift*lift;break;
   case 'shove':pose=poses.WINDMILL;twist=-tau*f;break;
   case 'kickflip':pose=poses.DAB;flip=tau*f;drop=3*lift;break;
   case 'cork':pose=poses.GRAB;spin=-tau*f;yaw=tau*f;break;
   case 'starspin':pose=poses.STAR;spin=tau*f;break;
   case 'varial':pose=poses.PEACE;twist=-tau*f;flip=-tau*f;break;
   case 'tre':pose=poses.SUPERMAN;twist=tau*f;flip=2*tau*f;break;
   case 'boomerang':pose=poses.SUPERMAN;twist=tau*lift;deckAngle=-.6*lift;drop=10*lift;break;
   case 'airwalk':
    pose=[-.14,0,3.76,3.05,-.64,-.32,.42,2,0,-.08,-21,15,-.38,21,15,.28];
    twist=tau*f;drop=8*lift;deckAngle=.22*Math.sin(tau*t);break;
   case 'cannonball':
    pose=[-.55,1.1,1.86,1.06,1,2.38,1.3,1,0,0,-3,5,-.35,3,5,.22];
    spin=-tau*f;drop=-4*lift;break;
   case 'doubleflip':
    pose=poses.PEACE;flip=2*tau*f;drop=6*lift;
    deckAngle=-.46*Math.sin(tau*t);break;
   case 'nosedive':
    pose=poses.SUPERMAN;spin=tau*f;deckAngle=1.32*lift;drop=9*lift;
    twist=-tau*f;break;
   case 'rebound':pose=poses.WINDMILL;spin=2.7*lift;flip=tau*f;drop=4*lift;break;
  }
  const joints=base.map((v,i)=>v+(pose[i]-v)*snap*(2-snap));
  if(id==='rocket'){joints[2]=base[2]+(4.5-base[2])*snap;joints[3]=base[3]+(4.8-base[3])*snap}
  return {joints,spin,yaw,flip,twist,deckAngle,drop};
 }
 return {offers,boxPrice,drawTrick,hats,hat,tricks,byId,trace,tracePair,frame};
})();
if(typeof module!=='undefined')module.exports=SkateGear;
