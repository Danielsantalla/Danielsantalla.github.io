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
 function canLand(g,level){
  const delta=Math.abs(g.rotation-Math.round(g.rotation));
  return delta<=.22+.022*level;
 }
 function poseState(rest){
  return {joints:[...rest],velocity:rest.map(()=>0),pose:'',poseTime:0,catchTime:0,catchAngle:0,press:0,pressV:0};
 }
 // Secondary action while holding a pose. Keep a moving target instead of freezing on the keyframe.
 function gesture(g,rest,poses){
  if(!g.poseTime)return rest;
  const goal=poses[g.pose].slice(),t=1-g.poseTime/.27;
  const sway=Math.sin(Math.PI*t),kick=Math.sin(2*Math.PI*t);
  switch(g.pose){
   case 'DAB':
    goal[1]+=.24*kick;goal[8]-=1.3*sway;goal[14]+=3.6*kick;goal[15]-=.44*sway;break;
   case 'GRAB':
    goal[0]-=.16*kick;goal[8]+=1.6*kick;goal[13]+=3*kick;goal[14]+=2.6*sway;break;
   case 'SUPERMAN':
    goal[0]+=.16*kick;goal[11]+=5*kick;goal[12]+=.73*kick;goal[5]-=.26*sway;break;
   case 'STAR':
    goal[7]+=1.65*sway;goal[11]+=3.2*kick;goal[14]-=3.2*kick;goal[9]-=.32*kick;break;
   case 'PEACE':
    goal[8]+=2.5*kick;goal[11]+=4.5*kick;goal[5]+=.6*kick;goal[0]-=.15*kick;break;
   case 'WINDMILL':
    goal[2]+=1.35*kick;goal[3]+=1.52*kick;goal[4]+=1.35*kick;goal[5]+=1.52*kick;
    goal[9]+=.52*kick;goal[14]+=7*kick;goal[15]+=.6*sway;break;
  }
  return goal;
 }
 // Torso, elbows, head, hips, then two ankles. Hips lead the motion, toes trail it.
 const response=[1,1,1,.87,1,.87,.73,1,1.1,1.1,.83,.83,.69,.83,.83,.69];
 function animate(g,dt,rest,poses){
  g.poseTime=Math.max(0,g.poseTime-dt);
  const goal=gesture(g,rest,poses);
  for(let i=0;i<rest.length;i++){
   const k=(g.poseTime>0?42:31)*response[i];
   const v=g.velocity[i]+dt*(k*k*(goal[i]-g.joints[i])-1.27*k*g.velocity[i]);
   g.velocity[i]=v;g.joints[i]+=dt*v;
  }
  if(g.phase==='ground'&&g.catchAngle)g.catchTime+=dt;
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
 return {resetTurn,projected,release,turn,canLand,catchDeck,deckTurn,poseState,animate,jump};
})();
if(typeof module!=='undefined')module.exports=SkateMotion;
