/* Shared by Skate and the animated Playground tile. All distances in stage pixels. */
'use strict';
const SkatePark=(()=>{
const pi=Math.PI, half=pi/2, W=319, wall=54, lip=39, radius=80, flat=W-2*(wall+radius);
const bend=radius*half, length=2*(lip+bend)+flat, black='#111',red='#f31628';
const skins=[
 ['Classic',red,'#fff',0],['Cobalt','#2364ff','#fff',25],['Lime','#b8ef1d','#111',35],
 ['Grape','#ad54ff','#fff',45],['Tangerine','#ff7415','#222',55],['Candy','#ff5fa9','#ffc7de',70],
 ['Ocean','#00cbd4','#154780',90],['Ink','#222','#fff',110],['Bee','#ffcc08','#262626',125],
 ['Mint','#0cd196','#e2fff8',150],['Rocket','#ef3434','#2049cd',175],['Gold','#ffbf00','#ffed8e',250]
];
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
  c.lineCap=c.lineJoin='round';
  c.fillStyle='white';c.fillRect(0,0,W,568);
  c.fillStyle='#e8e8e8';c.beginPath();
  for(let y=7+cam*.09%19;y<568;y+=19)for(let x=7.5;x<W;x+=19){c.moveTo(x+.76,y);c.arc(x,y,.76,0,pi*2)}
  c.fill();
  c.save();c.translate(282,tile?34:(home?137:100)+cam*.29);c.rotate(t*.28);
  circle(0,0,14,'white',1.7);circle(0,0,4,red);
  for(let i=0;i<8;i++){line([18,0,24,0],1.8);c.rotate(pi/4)}c.restore();
  for(let i=0;i<4;i++){
   const y=cam*.73-55-i*56;if(y<0)break;
   c.save();c.translate(((i*139+t*6+34)%410)-26,y);
   c.beginPath();c.moveTo(-22,0);c.bezierCurveTo(-26,-8,-19,-12,-12,-9);
   c.bezierCurveTo(-11,-26,12,-23,13,-11);c.bezierCurveTo(24,-13,28,-4,24,0);
   c.closePath();c.fillStyle='white';c.fill();c.strokeStyle='#aaa';c.lineWidth=1.4;c.stroke();c.restore();
  }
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
 function deck(flip,accent){
  c.save();c.translate(0,-5);c.scale(1,Math.cos(flip));
  for(const x of [-10,10])circle(x,2.3,2.45,'white',1.7);
  line([-17,-4,-13,0,13,0,17,-4],3.1);c.restore();
  const h=Math.sin(flip)*5;
  if(Math.abs(h)>.4)line([-16, -5,-12,-5-h,12,-5-h,16,-5,12,-5+h,-12,-5+h],1.6,black,accent);
 }
 function skater({x,y,a,dir=1,skin=0,tuck=0,pose='',flip=0,spin=0,fall=0,scale=1}){
  const [,accent,shirt]=skins[skin];
  c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale);c.translate(0,-23);
  c.rotate(spin);c.translate(0,23);c.scale(dir,1);
  c.lineCap=c.lineJoin='round';
  const superman=pose==='SUPERMAN',grab=pose==='GRAB',dab=pose==='DAB',wind=pose==='WINDMILL',kick=Math.abs(Math.sin(flip*.5));
  const squat=6*tuck+(grab?5:0), hip=-21+squat-kick*3;
  c.save();c.translate(fall*16,fall*-20);c.rotate(fall*5);deck(flip,accent);c.restore();
  for(let k of [-1,1]){
   const foot=k*9,fy=-8.4-kick*(k===1?10:7)-fall*4;
   line([-2,hip,foot+k*2+3*tuck,hip+(fy-hip)*.36,foot,fy-1],5);
   line([foot-2,fy-1,foot+1,fy-1,foot+3.8,fy+.6,foot-2,fy+.6],1.55,black,'white');
  }
  c.translate(-2,hip);
  c.rotate((superman?.96:.13)+tuck*.45+(dab?.32:0)+(grab?.34:0));
  function arm(p){line(p,5.2);line(p,2.4,'white')}
  arm(superman?[4,-10,6,-18,5,-28]:grab?[3,-10,10,-4,16,4]:dab?[3,-10,10,-15,19,-19]:[3,-10,10,-8,16,wind||fall?-18:-11+tuck*6]);
  line([-5,0,-5,-10,-3,-14,4,-14,5,-9,5,0],2,black,shirt);
  line([-4,-6,4,-6],3.2,accent);
  circle(1,-18,7.4,black);
  c.save();c.translate(1,-18);c.rotate(dab?.4:-.08);
  circle(2,-.2,1.05,'white');circle(5.5,-.2,1,'white');
  c.beginPath();c.arc(-.3,-4.2,7.3,pi,pi*2);c.closePath();c.fillStyle=accent;c.fill();c.strokeStyle=black;c.lineWidth=1.7;c.stroke();
  line([-7,-4,11,-4],3.1);line([-6,-4,10,-4],1.1,accent);circle(-1,-11.7,1.45,black);c.restore();
  arm(superman?[-4,-10,-5,-18,-5,-24]:dab?[-4,-10,-9,-14,3,-17]:grab?[-4,-10,-11,-5,-10,8]:[-4,-10,-10,-6,-16,wind||fall?-16:-9+tuck*2]);
  c.restore();
 }
 return {sky,ramp,skater};
}
function demo(t){
 const cycle=t%4,side=cycle<2?1:-1,u=cycle%2;
 if(u<.8){
  const f=u/.8,p=f-.16*Math.sin(2*pi*f)/(2*pi);
  return {...surface(length*(side>0?p:1-p)),dir:side,tuck:Math.sin(pi*f)};
 }
 const f=(u-.8)/1.2,e=f*(1-f)*4;
 return {...surface(side>0?length:0),y:-88*e,dir:side,spin:side*2*pi*f*f*(3-2*f),pose:e>.6?'GRAB':''};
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
return {renderer,surface,length,skins,demo};
})();
