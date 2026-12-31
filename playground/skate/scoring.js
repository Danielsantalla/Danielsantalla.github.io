'use strict';
const SkateScoring=(()=>{
 const comboPoints=650;
 const moves={
  right:['Spin R',50],left:['Spin L',50],
  up:['180° Turn ↑',50],down:['180° Turn ↓',50],
  upTwist:['Twist ↑',300],downTwist:['Twist ↓',150]
 };
 // Icon rotation from vertical, banner text and gesture hint.
 const targets={
  up:[0,'TURN 180°','Swipe up'],
  down:[180,'TURN 180°','Swipe down'],
  right:[90,'SPIN RIGHT','Drag right for a full spin'],
  left:[-90,'SPIN LEFT','Drag left for a full spin'],
  upTwist:[45,'TWIST UP','Swipe ↖ or ↗'],
  downTwist:[135,'TWIST DOWN','Swipe ↙ or ↘'],
  pose:[null,'TAP TO POSE','Tap in the air']
 };
 const specials=typeof SkateGear!=='undefined'?SkateGear.byId:require('./gear.js').byId;
 for(const item of Object.values(specials)){
  targets[item.id]=[null,item.name.toUpperCase(),item.pair?'2 fingers · '+item.gesture:'Hold one finger · Swipe '+item.gesture+' with the other'];
 }
 function create(seed=null,unlocked=[],featured=null){
  const owned=new Set(seed===null?unlocked:[]);
  const eligible=Object.keys(targets).filter(id=>!specials[id]||owned.has(id));
  // Daily challenges get the same shuffle for everyone, regardless of their inputs.
  let state=seed,bag=[],target;
  function random(){
   if(seed===null)return Math.random();
   state=(Math.imul(state,1664525)+1013904223)>>>0;
   return state/4294967296;
  }
  function advance(){
   if(!bag.length){
    bag=eligible.slice();
    for(let i=bag.length-1;i>0;i--){
     const j=Math.floor(random()*(i+1));
     [bag[i],bag[j]]=[bag[j],bag[i]];
    }
    if(bag[0]===target)[bag[0],bag[1]]=[bag[1],bag[0]];
    if(!target&&seed===null){
     const first=owned.has(featured)&&specials[featured]?featured:'up';
     bag.unshift(...bag.splice(bag.indexOf(first),1));
    }
   }
   target=bag.shift();
  }
  advance();
  let matched=false,total=0,count=0,recent=[],upTurns=0;
  // Repetition spans jumps. All tap poses share one input, even when their names change.
  let previous=null,repeat=0;
  function add(move){
   const extra=specials[move];
   if(extra&&!owned.has(move))return null;
   const kind=extra||moves[move]?move:'pose';
   repeat=previous===kind?repeat+1:0;
   previous=kind;
   const combo=move==='upTwist'&&upTurns===1;
   upTurns=move==='up'?upTurns+1:0;
   const [name,base]=combo?['180° + twist',comboPoints]:extra?[extra.name,extra.points]:moves[move]??[move,50];
   const hot=target===kind;
   const value=Math.floor(base/2**repeat)*(hot?2:1);
   if(hot){matched=true;advance()}
   recent.push({name,value,hot,repeat});
   if(recent.length>5)recent.shift();
   count++;total+=value;
   return {count,points:total,hot,recent:recent.slice()};
  }
  function finish(landedClean){
   const result={count,points:landedClean?total:0};
   upTurns=0;total=0;count=0;recent=[];
   // Keep the target selected by a hit for the next takeoff.
   if(!matched)advance();
   matched=false;
   return result;
  }
  return {add,finish,get target(){return target}};
 }
 return {create,targets,comboPoints};
})();
if(typeof module!=='undefined')module.exports=SkateScoring;
