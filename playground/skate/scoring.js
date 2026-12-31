'use strict';
// Base tier values from https://www.darkspyro.net/year/skateboard/
const SkateScoring=(()=>{
 const spin=[50,100,200,750,2000];
 const moves={
  right:['Spin R',spin],
  left:['Spin L',spin],
  up:['Turn ↑',[50,100,350,1000,2000]],
  down:['Turn ↓',[50,150,350,1000,2000]],
  upTwist:['Twist ↑',[300,750,2000]],
  downTwist:['Twist ↓',[150,750,2000]]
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
 const names=['Single','Double','Triple','Quad','Quint'];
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
  let matched=false,previous=null,streak=0,total=0,count=0,recent=[];
  function add(move){
   const extra=specials[move];
   if(extra&&!owned.has(move))return null;
   const [title,tiers]=extra?[extra.name,[extra.points]]:moves[move]??[move,[50]];
   const special=previous==='up'&&streak===1&&move==='upTwist';
   streak=previous===move?streak+1:1;
   previous=move;
   const tier=Math.min(streak,tiers.length)-1;
   const turn=move==='up'||move==='down';
   const name=special?'180° + twist':turn?(180*streak)+'° '+title:!moves[move]?title:names[tier]+' '+title;
   const base=special?2500:tiers[tier];
   const hot=target===(extra||moves[move]?move:'pose');
   const value=hot?base*2:base;
   if(hot){matched=true;advance()}
   recent.push({name,value,hot});
   if(recent.length>5)recent.shift();
   count++;total+=value;
   return {count,points:total,hot,recent:recent.slice()};
  }
  function finish(landedClean){
   const result={count,points:landedClean?total:0};
   previous=null;streak=0;total=0;count=0;recent=[];
   // Keep the fresh target visible across landing, including last-frame hits.
   if(!matched)advance();
   matched=false;
   return result;
  }
  return {add,finish,get target(){return target}};
 }
 return {create,targets};
})();
if(typeof module!=='undefined')module.exports=SkateScoring;
