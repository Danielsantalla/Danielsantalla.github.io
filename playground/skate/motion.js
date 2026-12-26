'use strict';
const SkateMotion=(()=>{
 const limit=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 // Turns are continuous, so a second swipe can add to one still in progress.
 function resetTurn(g){
  Object.assign(g,{rotation:0,target:0,omega:0,coast:0,settle:0,tracking:false,turns:0});
 }
 function release(g,velocity,level){
  g.tracking=false;
  // Give a flick a short tail, preserving the direction of the last few samples.
  const tail=limit(velocity*.054,-.202,.202);
  g.coast=tail/.065;
  const projected=g.target+tail,n=Math.round(projected);
  // Never turn a nearly completed spin into a bail just because the release was fast.
  const start=Math.round(g.target);
  const keep=start!==0 && Math.abs(g.target-start)<.31 && Math.abs(projected-start)<.51;
  const tolerance=.355+.022*level;
  const fast=Math.abs(velocity)>2.25;
  const reaches=Math.abs(projected-n)<=tolerance || (fast && Math.abs(projected-n)<.418);
  const shortFlick=fast && Math.abs(g.target)>=.29 && Math.abs(g.target)<.56 && g.target*velocity>0;
  const goal=Math.abs(g.target)<.29?0:keep?start:shortFlick?Math.sign(velocity):reaches?n:projected;
  g.settle=goal-projected;
  g.releaseAge=0;
 }
 function turn(g,dt,level){
  const remaining=Math.max(0,g.duration-g.air);
  const tail=g.coast*.065*(1-Math.exp(-dt/.065));
  g.target+=tail;g.coast-=tail/.065;
  if(g.settle){
   g.releaseAge+=dt;
   // Pull into line after the coast has started, with no position or speed discontinuity.
   const fraction=1-Math.exp(-dt*Math.min(28,190*g.releaseAge));
   const correction=g.settle*fraction;
   g.target+=correction;g.settle-=correction;
  }
  let aim=g.target;
  // Bias a recoverable deck toward the coping in the last part of the descent.
  const aligned=Math.round(aim);
  if(remaining<.21 && Math.abs(aligned-aim)<.29+level*.023)
   aim+=(aligned-aim)*(1-remaining/.21)**2;
  const stiffness=g.tracking?42:25;
  const a=stiffness*stiffness*(aim-g.rotation)-1.77*stiffness*g.omega;
  g.omega=limit(g.omega+a*dt,-5.45,5.45);
  g.rotation+=g.omega*dt;
 }
 function canLand(g,level){
  const delta=Math.abs(g.rotation-Math.round(g.rotation));
  return delta<=.22+.022*level;
 }
 function poseState(rest){
  return {joints:[...rest],velocity:rest.map(()=>0),pose:'',poseTime:0,press:0,pressV:0};
 }
 function animate(g,dt,rest,poses){
  g.poseTime=Math.max(0,g.poseTime-dt);
  const goal=g.poseTime>0?poses[g.pose]:rest;
  for(let i=0;i<rest.length;i++){
   // Let the hands and head finish after the torso. Keep velocity between taps.
   const k=(g.poseTime>0?43:31)*(i===6?.73:i===3||i===5?.87:1);
   const v=g.velocity[i]+dt*(k*k*(goal[i]-g.joints[i])-1.27*k*g.velocity[i]);
   g.velocity[i]=v;g.joints[i]+=dt*v;
  }
  g.pressV+=(-690*g.press-29*g.pressV)*dt;
  g.press+=dt*g.pressV;
 }
 // Higher combos carry the skater through the clouds and into orbit.
 const heights=[[0,144,1.24],[2,211,1.47],[5,362,1.89],[9,640,3.09],[11,866,3.86],[17,1900,8.34],[26,2250,9]];
 function jump(combo){
  for(let i=1;i<heights.length;i++){
   const [c,h,t]=heights[i-1],[next,top,total]=heights[i];
   if(combo<=next){
    const k=(combo-c)/(next-c);
    return {height:h+k*(top-h),duration:t+k*(total-t)};
   }
  }
  return {height:2250,duration:9};
 }
 return {resetTurn,release,turn,canLand,poseState,animate,jump};
})();
if(typeof module!=='undefined')module.exports=SkateMotion;
