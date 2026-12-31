/* Shared by Skate and the animated Playground tile. All distances in stage pixels. */
'use strict';
const SkatePark=(()=>{
const pi=Math.PI, half=pi/2, W=319, wall=54, lip=39, radius=80, flat=W-2*(wall+radius);
const bend=radius*half, length=2*(lip+bend)+flat, black='#111',red='#f31628';
// Sample by distance along the surface, keeping wheels tangent through both transitions.
function surface(s){
 const right=s>length/2;
 let u=(right?length-s:s)-lip,x=wall,y=lip+u,a=half;
 if(u>bend){x+=radius+u-bend;y=lip+radius;a=0}
 else if(u>0){a-=u/radius;x+=radius*(1-Math.sin(a));y=lip+radius*Math.cos(a)}
 return {x:right?W-x:x,y,a:right?-a:a};
}
function renderer(c){
 const line=(points,width=2,color=black,fill=null)=>{
  c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}
 };
 const circle=(x,y,r,color,w=0,edge=black)=>{
  c.beginPath();c.arc(x,y,r,0,2*pi);c.fillStyle=color;c.fill();
  if(w){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
 };
 function sky(t,cam,home,tile=false){
  // Altitude bands follow the actual jump, not the elapsed run time.
  // Smooth fades keep a scenery layer from popping in as the camera reverses.
  const ease=(lo,hi,v=cam)=>{
   const f=Math.max(0,Math.min(1,(v-lo)/(hi-lo)));return f*f*(3-2*f);
  };
  c.lineCap=c.lineJoin='round';
  c.fillStyle='white';c.fillRect(0,0,W,568);
  c.fillStyle='#e8e8e8';c.beginPath();
  for(let y=7+cam*.09%19;y<568;y+=19)for(let x=7.5;x<W;x+=19){c.moveTo(x+.76,y);c.arc(x,y,.76,0,pi*2)}
  c.fill();
  const day=1-ease(680,1050);
  if(day>0){
   c.save();c.globalAlpha=day;c.translate(282,tile?34:(home?137:100)+cam*.29);c.rotate(t*.28);
   circle(0,0,14,'white',1.7);circle(0,0,4,red);
   for(let i=0;i<8;i++){line([18,0,24,0],1.8);c.rotate(pi/4)}c.restore();

   for(let i=0;i<7;i++){
    const altitude=95+i*89,y=(cam-altitude)*.85-9;
    if(y<-26||y>601)continue;
    c.save();c.translate(((i*151+t*6+34)%410)-34,y);
    c.globalAlpha=day*Math.min(.87,.24+cam/980)*ease(altitude-30,altitude+58);
    c.scale(i%2?.82:1.18,i%2?.82:1.18);
    c.beginPath();c.moveTo(-22,0);c.bezierCurveTo(-26,-8,-19,-12,-12,-9);
    c.bezierCurveTo(-11,-26,12,-23,13,-11);c.bezierCurveTo(24,-13,28,-4,24,0);
    c.closePath();c.fillStyle='white';c.fill();c.strokeStyle=black;c.lineWidth=1.2;c.stroke();
    if(i%3===0)line([-14,-3,16,-3],1,red);
    c.restore();
   }
  }
  // Air traffic occupies a separate band above the first clouds.
  const planeFade=1-ease(1000,1230);
  if(planeFade>0)for(let i=0;i<3;i++){
   const altitude=490+i*220,y=(cam-altitude)*.83-15;
   if(y<-22||y>590)continue;
   const drift=t*.72+i*2.3;
   c.save();c.globalAlpha=planeFade*ease(altitude,altitude+65);
   c.translate(159+Math.sin(drift)*108,y);c.scale(Math.cos(drift)<0?-1:1,1);c.rotate(.12);
   line([-18,0,-22,-7,-17,-7,-11,-2,12,-2,17,1,12,3,-12,3],1.4,black,'white');
   line([-6,2,-14,10,-10,10,4,2],1.1,black,red);
   for(let j=0;j<4;j++)circle(j*3,0,1,black);
   c.restore();
  }

  const night=ease(1060,1510);
  if(!night)return 0;
  c.save();c.globalAlpha=night;c.fillStyle='#0b0e18';c.fillRect(0,0,W,568);
  for(let i=0;i<175;i++){
   const x=i*137.28%W,y=(i*i*71.3+cam*(.22+.11*(i%4)))%576;
   c.globalAlpha=night*(.48+.28*Math.sin(t*3+i));circle(x,y,.43+i%4*.23,'white');
   if(i%17===1){line([x-2,y,x+2,y],.85,'white');line([x,y-2,x,y+2],.85,'white')}
  }
  // Each body is fixed at a widely spaced world altitude. It enters at
  // the top of the screen and stays opaque until it has passed the bottom.
  const bodies=[
   [1770,238,'moon'],
   [2670,76,'mars'],
   [3640,241,'jupiter'],
   [4700,82,'saturn'],
   [5840,236,'uranus'],
   [7050,79,'neptune'],
   [8320,233,'satellite']
  ];
  for(const [altitude,x,id] of bodies){
   const y=(cam-altitude)*1.02-65;
   if(y<-65||y>633)continue;
   c.save();c.globalAlpha=1;
   c.translate(x+Math.sin(t*.45+x)*5,y);c.rotate(-.24);
   if(id==='moon'){
    circle(0,0,27,'#f0f0f0',2);
    for(const [x,y,r] of [[-10,-12,6],[10,3,8],[-12,11,4],[4,17,3]])
     circle(x,y,r,'#c7c8cb',1.2,'#8b8f98');
   }else if(id==='mars'){
    circle(0,0,28,'#ed583f',2);
    line([-22,-11,-14,-20,-5,-17,2,-11,-3,-5,-12,-7,-17,0,-24,-2],1.3,black,'#b92b27');
    line([6,8,15,5,23,9,20,17,12,23,4,16],1.3,black,'#ff9865');
    circle(3,-11,4,'#b92b27',1.1);
   }else if(id==='jupiter'){
    circle(0,0,33,'#f2bd7d',2);
    c.save();c.beginPath();c.arc(0,0,31,0,2*pi);c.clip();
    line([-36,-19,36,-15],6,'#fff2d8');line([-36,-7,36,-4],7,'#c47a46');
    line([-36,7,36,11],5,'#fff1d3');line([-36,20,36,23],7,'#bc6842');
    c.beginPath();c.ellipse(10,8,9,4,.08,0,2*pi);c.fillStyle='#d8422d';c.fill();c.restore();
   }else if(id==='saturn'){
    circle(0,0,26,'#ffbb1b',2);line([-23,-5,23,-5],5,'#fff');line([-21,9,21,9],1.9,red);
    c.beginPath();c.ellipse(0,1,45,9,0,-.98,pi+.98);c.strokeStyle='#ffbc14';c.lineWidth=3.2;c.stroke();
   }else if(id==='uranus'||id==='neptune'){
    const ice=id==='uranus';
    circle(0,0,29,ice?'#9ce5ed':'#596bea',2);
    c.save();c.beginPath();c.arc(0,0,27,0,2*pi);c.clip();
    line([-31,-11,31,-8],4,ice?'#d6ffff':'#91a8ff');
    line([-31,10,31,13],5,ice?'#70cbd6':'#3b4fb1');
    c.restore();
    if(ice){c.save();c.rotate(.87);c.beginPath();c.ellipse(0,0,40,5,0,-.9,pi+.9);c.strokeStyle='#c9f6fb';c.lineWidth=1.7;c.stroke();c.restore()}
   }else{
    c.rotate(-.55);line([-14,-5,10,-5,20,0,10,5,-14,5],1.8,black,'white');
    circle(6,0,3,red);line([-15,-3,-24,0,-15,3],1,black,'#ffbd18');
   }
   c.restore();
  }
  // Shooting stars are a later detail, not an instant wall of VFX.
  const meteor=ease(4650,5100);
  if(meteor)for(let i=0;i<2;i++){
   const x=(t*56+i*163)%423-33,y=(cam*.5+t*39+i*257)%650;
   c.globalAlpha=meteor*.75;
   line([x,y,x-27,y-22],1.2,'white');line([x-6,y,x-19,y-10],1,'#ffc91a');circle(x,y,2.4,'white');
  }
  c.restore();return night;
 }
 function heightMarks(top,p,personal,nearby,night){
  const visible=h=>Number.isSafeInteger(h)&&h>0&&top-h*10>=185&&top-h*10<=536;
  const selected=[];
  if(visible(personal))selected.push({height:personal,name:'YOUR BEST',own:true});
  const current=-p.y/10;
  const seen=new Set();
  for(const m of nearby.filter(m=>visible(m.height)&&m.height!==personal)
      .sort((a,b)=>Math.abs(a.height-current)-Math.abs(b.height-current))){
   if(seen.has(m.name.toLowerCase())||selected.some(s=>Math.abs(s.height-m.height)*10<39))continue;
   selected.push(m);seen.add(m.name.toLowerCase());
   if(selected.filter(s=>!s.own).length>=2)break;
  }
  const right=p.x<W/2,x=right?W-9:9,sign=right?-1:1,dark=night>.55;
  c.save();c.textAlign=right?'right':'left';c.textBaseline='alphabetic';c.lineJoin='round';
  for(const {height,name,own} of selected){
   const y=top-height*10,ink=dark?'#e8e9ef':'#555',gold=dark?'#ffdb38':'#e5a900';
   c.strokeStyle=own?gold:ink;c.lineWidth=own?2:1;
   c.setLineDash(own?[]:[4,3]);c.beginPath();c.moveTo(x,y);c.lineTo(x+sign*(own?74:52),y);c.stroke();c.setLineDash([]);
   if(own)circle(x,y,2.8,gold);
   c.font=own?'900 10px Arial':'700 9px Arial';
   const text=name+' · '+height.toLocaleString('en-US')+' m';
   c.strokeStyle=dark?'#0b0e18':'#fff';c.lineWidth=3;c.strokeText(text,x,y-5,136);
   c.fillStyle=own?(dark?'#ffdb38':'#111'):ink;c.fillText(text,x,y-5,136);
  }
  c.restore();
 }
 function ramp(top){
  c.save();c.translate(0,top);
  c.beginPath();c.moveTo(-70,0);c.lineTo(wall,0);c.lineTo(wall,lip);
  c.arc(wall+radius,lip,radius,pi,half,true);
  c.arc(W-wall-radius,lip,radius,half,0,true);c.lineTo(W-wall,0);c.lineTo(W+70,0);
  c.lineTo(W+70,570);c.lineTo(-70,570);c.fillStyle='white';c.fill();
  c.strokeStyle=black;c.lineWidth=2.3;c.stroke();
  for(let i=7;i<length/2;i+=8){
   const {x,y,a}=surface(i);
   for(let k of [-1,1]){
    c.save();c.translate(k<0?W-x:x,y);c.scale(k,1);c.rotate(a);
    line([-2,4,1,8],1.1);c.restore();
   }
  }
  for(let x of [wall,W-wall]){
   circle(x,0,4.2,red,2);
   c.save();c.translate(x+(x===wall?-19:19),0);
   line([-7,-2,-1.7,-20,1.7,-20,7,-2],1.5,black,'#ff6614');
   line([-4,-12,4,-12,5,-8,-5,-8],.8,black,'#fff');
   line([-8,0,-8,-3,8,-3,8,0],1.5,black,'#ff6816');c.restore();
  }
  c.restore();
 }
 // All joints are drawn in the deck frame. The stance stays continuous across a reversal.
 // Rotate the trucks and both edges of the deck around the same local Y axis as the rider.
 function deck(flip,yaw,night){
  const cs=Math.cos(yaw),sn=Math.sin(yaw),bank=Math.cos(flip),side=Math.sin(flip);
  function project(x,y,z){
   const h=y*bank-z*side,d=y*side+z*bank;
   return [x*cs+d*sn,-5+h+.18*(d*cs-x*sn)*Math.abs(sn)];
  }
  const edge=z=>[...project(-17,-3,z*.68),...project(-12,0,z),...project(12,0,z),...project(17,-3,z*.68)];
  const near=edge(4.8),far=edge(-4.8);
  const outline=[...near,...far.slice(6),...far.slice(4,6),...far.slice(2,4),...far.slice(0,2),...near.slice(0,2)];
  if(night>.25)line(outline,5,'white');
  line(outline,2.35,black,bank<0?red:'#fff');
  for(const x of [-10,10]){
   for(const z of [-3.8,3.8]){
    const [wx,wy]=project(x,2.35,z);
    circle(wx,wy,2.35-.75*Math.abs(sn),'#fff',1.6);
   }
  }
  // A red nose makes the changed stance visible even at rest.
  line([...project(12,0,0),...project(17,-3,0)],2.5,red);
 }
 function skater({x,y,a,tuck=0,joints=neutral,flip=0,spin=0,yaw=0,twist=0,fall=0,scale=1,night=0,lean=0,hat=null,deckAngle=0,drop=0}){
  c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale);c.translate(0,-24);
  c.rotate(spin);c.translate(0,24);
  c.lineCap=c.lineJoin='round';
  const kick=Math.abs(Math.sin(flip*.5));
  const [tilt,bend,back,elbow,front,wrist,look,lift,shift,roll]=joints;
  const squat=Math.min(1.28,tuck+bend);
  const hipX=shift-2.8*tuck+Math.sin(twist)*3,hipY=-22+6.4*squat-kick*3-lift;
  const angle=tilt+.52*tuck+lean-.47*Math.sin(twist);
  const sx=hipX+Math.sin(angle)*13,sy=hipY-Math.cos(angle)*13;
  const hx=sx+Math.sin(angle+look)*9.3,hy=sy-Math.cos(angle+look)*9.3;
  // A little depth at the knees, elbows and feet keeps the side view legible.
  const cs=Math.cos(yaw),sn=Math.sin(yaw);
  const project=(x,y,z)=>[x*cs+z*sn,y+.18*(z*cs-x*sn)*Math.abs(sn)];
  const head=project(hx,hy,2.4);
  const limbs=[];
  // The hips rock independently. Plant each foot or solve a free kick from its own target.
  for(const k of [-1,1]){
   const index=k<0?10:13;
   const px=hipX+k*1.5*Math.cos(roll),py=hipY+k*1.5*Math.sin(roll);
   const x=joints[index]+kick*(k<0?1:3);
   const y=-7.8-Math.max(0,joints[index+1])-kick*(k>0?9:6)-fall*5;
   const toe=joints[index+2]+kick*k*.6;
   let dx=x-px,dy=y-py;
   const reach=Math.min(1,19.9/Math.max(.01,Math.hypot(dx,dy)));
   dx*=reach;dy*=reach;
   const len=Math.max(.01,Math.hypot(dx,dy)),knee=Math.sqrt(Math.max(0,100-len*len*.25));
   const kx=px+dx*.5+k*dy/len*knee,ky=py+dy*.5-k*dx/len*knee;
   const fx=px+dx,fy=py+dy;
   limbs.push([...project(hipX,hipY,0),...project(px,py,k),...project(kx,ky,3+k*3.4),
    ...project(fx,fy,k*2),...project(fx+3.5*Math.cos(toe),fy+3.5*Math.sin(toe),k*2+2)]);
  }
  function arm(upper,lower,k){
   const ex=sx+9.2*Math.cos(upper),ey=sy+9.2*Math.sin(upper);
   limbs.push([...project(sx,sy,0),...project(ex,ey,k*4.6+3.2),
    ...project(ex+10.4*Math.cos(lower),ey+10.4*Math.sin(lower),k*7.5+5.8)]);
  }
  arm(back-tuck*.45-fall,elbow+tuck*.45+fall,-1);
  arm(front-tuck*.4+fall,wrist-tuck*.55-fall,1);
  limbs.push([...project(hipX,hipY,0),...project(sx,sy,0),...head]);
  c.save();c.translate(fall*23,-fall*17);c.rotate(fall*5);
  if(drop||deckAngle){c.translate(0,drop-5);c.rotate(deckAngle);c.translate(0,5)}
  deck(flip,yaw+twist,night);c.restore();
  if(night>0){
   c.save();c.globalAlpha=night;
   limbs.forEach(path=>line(path,5.4,'white'));circle(...head,7.3,'white');c.restore();
  }
  limbs.forEach((path,i)=>line(path,i===4?4.1:i<2?3.65:3.05,'#080809'));
  circle(...head,6.28,'#080809');
  if(hat&&hat!=='none'){
   const shoulder=limbs[4];
   c.save();c.translate(...head);
   c.rotate(Math.atan2(head[0]-shoulder[2],shoulder[3]-head[1]));
   SkateGear.hat(c,hat,cs);c.restore();
  }
  c.restore();
 }
 return {sky,ramp,skater,heightMarks};
}
// Torso, compression, arm angles, head, lift, hip shift/roll, then each ankle's x, lift and toe angle.
const neutral=[.09,0,2.77,3.33,.32,-.39,.1,0,0,0, -9,0,0, 9,0,0];
const poses={
 // Drop onto the back leg and kick the other foot out under the tucked elbow.
 DAB:[.64,.77,3.66,3.71,-1.14,-2.75,.72,0,-5.6,-.32, -10,0,0, 15,5,-.62],
 // Fold over the rear rail. The low hand meets the tail, with the opposite knee pulled in.
 GRAB:[-.77,.82,1.92,1.85,-.16,-.92,.97,0,3.4,-.49, -9,0,0, 6,5.5,-.4],
 // Fly parallel to the deck, reaching forward with both arms and streaming one leg behind.
 SUPERMAN:[1.29,.11,4.88,5.64,.48,.02,-.52,.7,-4,.46, -22,16,-.6, 5,0,.18],
 // Scissor kick with opposing shoulders.
 WINDMILL:[-.88,.21,2.94,2.23,-.85,-1.39,.48,.9,3,.68, -5,0,0, 20,17,-1.12],
 // Both feet leave the deck.
 STAR:[.01,-.04,3.66,3.75,-.51,-.61,.1,2.7,0,0, -18,8.5,-1.07, 18,8.5,1.07],
 // Balance on one foot and pull the other heel up.
 PEACE:[-.33,-.09,2.64,2.99,-.27,-1.59,.3,1.7,5.6,-.41, -8,11,-.92, 6,0,.05]
};
function demo(t){
 const cycle=t%4,side=cycle<2?1:-1,u=cycle%2;
 if(u<.8){
  const f=u/.8,p=f-.16*Math.sin(2*pi*f)/(2*pi);
  return {...surface(length*(side>0?p:1-p)),tuck:.82*Math.sin(pi*f)};
 }
 const f=(u-.8)/1.2,e=f*(1-f)*4;
 const mix=Math.sin(pi*f)**2,pose=side>0?poses.GRAB:poses.DAB;
 return {...surface(side>0?length:0),y:-88*e,spin:side*2*pi*f*f*(3-2*f),
  joints:neutral.map((v,i)=>v+(pose[i]-v)*mix)};
}
const cover=document.getElementById('skate-cover');
if(cover){
 const c=cover.getContext('2d'),r=renderer(c);
 const paint=t=>{
  c.setTransform(cover.width/W,0,0,cover.width/W,0,0);
  r.sky(t,0,true,true);c.save();c.translate(0,-15);c.translate(159.5,92);c.scale(.74,.74);c.translate(-159.5,0);
  r.ramp(0);const rider=demo(t);r.skater({...rider,y:rider.y<0?rider.y*.56:rider.y,scale:1.09});c.restore();
  c.fillStyle=black;c.font='1000 24px Arial,sans-serif';c.textAlign='center';c.fillText('SKATE',159.5,46);
  c.fillStyle=red;c.fillRect(121,50,77,2);
 };
 paint(1.35);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  let id;const loop=t=>{paint(t/1000);id=requestAnimationFrame(loop)};
  new IntersectionObserver(([e])=>{cancelAnimationFrame(id);if(e.isIntersecting)id=requestAnimationFrame(loop)}).observe(cover);
 }
}
return {renderer,surface,length,poses,neutral,demo};
})();
