'use strict';
const SkateMotion=(()=>{
 const limit=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 // Turns are continuous, so a second swipe can add to one still in progress.
 function resetTurn(g){
  Object.assign(g,{rotation:0,target:0,omega:0,coast:0,tracking:false,turns:0});
 }
 // Momentum depends only on the gesture, never on the closest complete turn.
 const coastTime=.065;
 function projected(g){return g.target+g.coast*coastTime}
 function release(g,velocity){
  g.tracking=false;
  g.coast=limit(velocity*.045,-.155,.155)/coastTime;
 }
 function turn(g,dt){
  const tail=g.coast*coastTime*(1-Math.exp(-dt/coastTime));
  g.target+=tail;g.coast-=tail/coastTime;
  const stiffness=g.tracking?42:29;
  const a=stiffness*stiffness*(g.target-g.rotation)-1.85*stiffness*g.omega;
  g.omega=limit(g.omega+a*dt,-5.45,5.45);
  g.rotation+=g.omega*dt;
 }
 // Only after wheel contact, absorb the residual deck angle along with the knee bend.
 function catchDeck(g){
  const facing=Math.round(g.rotation);
  g.catchAngle=g.rotation-facing;
  g.catchTime=0;
  return facing;
 }
 function deckTurn(g){
  if(g.phase!=='ground'||!g.catchAngle)return g.rotation;
  const t=Math.min(1,g.catchTime/.105);
  return g.catchAngle*(1-t)**3;
 }
 // The rider turns around the local vertical. A completed 180 swaps stance,
 // independently of the lateral spin used to check wheel alignment.
 function trickProgress(g){
  if(!g.flip)return 0;
  const t=Math.min(1,g.flipAge/g.flipDuration);
  const left=g.duration-g.air;
  if(g.phase!=='air'||t<.5||g.flipAge+left<g.flipDuration*.71)return t;
  const ease=limit(1-left/.1,0,1);
  return t+(1-t)*ease*ease;
 }
 function yaw(g){
  const t=g.twist?0:trickProgress(g);
  return Math.PI*((g.facing||0)+(g.flip||0)*t*t*(3-2*t));
 }
 function canLand(g,level){
  const delta=Math.abs(g.rotation-Math.round(g.rotation));
  return delta<=.22+.022*level;
 }
 function poseState(rest){
  return {joints:[...rest],poseFrom:[...rest],pose:'',poseAge:0,posing:false,
   catchTime:0,catchAngle:0,press:0,pressV:0};
 }
 // A new tap interrupts the transition exactly where the previous one was drawn.
 function setPose(g,pose){
  if(!pose&&!g.pose)return;
  for(let i=0;i<g.joints.length;i++)g.poseFrom[i]=g.joints[i];
  g.pose=pose;g.poseAge=0;g.posing=true;
 }
 // Hips lead the hit. Hands and feet follow by about one frame, then lock.
 const settle=[.080,.075,.080,.092,.080,.092,.090,.075,.070,.070,.090,.090,.100,.090,.090,.100];
 function animate(g,dt,rest,poses){
  if(g.posing){
   g.poseAge+=dt;
   const goal=g.pose?poses[g.pose]:rest;
   g.posing=false;
   for(let i=0;i<rest.length;i++){
    const duration=g.pose?settle[i]:.120;
    const remaining=1-g.poseAge/duration;
    if(remaining<=0){g.joints[i]=goal[i];continue}
    // Small overshoot on the strike, smooth release on wheel contact.
    const back=g.pose?1.16:0;
    const weight=remaining*remaining*((1+back)*remaining-back);
    g.joints[i]=goal[i]+(g.poseFrom[i]-goal[i])*weight;
    g.posing=true;
   }
  }
  if(g.phase==='ground'&&g.catchAngle)g.catchTime+=dt;
  g.pressV+=(-690*g.press-29*g.pressV)*dt;
  g.press+=dt*g.pressV;
 }
 // Each landing compares its points with the previous one. Height is
 // earned by improving the jump, independent of the input/trick count.
 const baseHeight=144;
 function nextHeight(height,previous,points){
  height=Math.max(baseHeight,height);
  const earned=height-baseHeight;
  if(points>previous){
   // Big, varied jumps give a larger lift, with diminishing returns.
   const reward=500*(Math.sqrt(1+points/650)-1);
   const improvement=(points-previous)/points;
   return height+reward*(.4+.6*improvement);
  }
  if(points===previous&&points>0)return height;
  // A shortfall reduces up to 40% of the extra altitude. Empty jumps
  // continue losing altitude until the original ramp height is reached.
  const shortfall=previous>0?1-points/previous:1;
  const remaining=earned*(1-.4*shortfall);
  return baseHeight+(remaining<.5?0:remaining);
 }
 const airtime=[[baseHeight,1.24],[211,1.47],[362,1.89],[640,3.09],[866,3.86],[1900,8.34],[2250,9]];
 function jump(height=baseHeight){
  height=Math.max(baseHeight,height);
  // Preserve the existing arc and flight time at each altitude.
  for(let i=1;i<airtime.length;i++){
   const [base,t]=airtime[i-1],[top,total]=airtime[i];
   if(height<=top){
    const k=(height-base)/(top-base);
    return {height,duration:t+(total-t)*k};
   }
  }
  return {height,duration:9*Math.sqrt(height/2250)};
 }
 return {resetTurn,projected,release,turn,canLand,catchDeck,deckTurn,trickProgress,yaw,poseState,setPose,animate,jump,nextHeight,baseHeight};
})();
if(typeof module!=='undefined')module.exports=SkateMotion;
