'use strict';
// Each tier contributes a line item, not a replacement total.
// Reference tables: https://www.darkspyro.net/year/skateboard/
const SkateScoring=(()=>{
 const spin=[50,100,200,750,2000];
 const moves={
  right:['Spin R',spin,'SPIN'],
  left:['Spin L',spin,'SPIN'],
  kick:['Kickflip',[50,100,350,1000,2000],'FLIP'],
  heel:['Heelflip',[50,150,350,1000,2000],'FLIP'],
  upTwist:['Twist ↑',[150,750,2000],'FLIP'],
  downTwist:['Twist ↓',[300,750,2000],'FLIP']
 };
 const names=['Single','Double','Triple','Quad','Quint'];
 function create(dailyBonus=null){
  // The history belongs to the run. A crash discards both points and pending penalties.
  const landed=new Map();
  let previous=null,streak=0,total=0,lines=[];
  function add(move){
   const [title,tiers,type]=moves[move]??[move,[50],'POSE'];
   const special=previous==='kick'&&streak===1&&move==='downTwist';
   streak=previous===move?streak+1:1;
   previous=move;
   const tier=Math.min(streak,tiers.length)-1;
   const id=special?'flipTwist':move+'/'+tier;
   const name=special?'Flip + twist':type==='POSE'?title:names[tier]+' '+title;
   const base=special?2500:tiers[tier];
   const repeats=landed.get(id)||0;
   const bonus=dailyBonus===type?2:1;
   // Keep long endless runs scoring, even once integer halving reaches one.
   const value=Math.max(1,Math.floor(base/2**repeats))*bonus;
   lines.push({id,name,value,repeats,bonus});
   total+=value;
   return {count:lines.length,points:total,recent:lines.slice(-5)};
  }
  function finish(landedClean){
   const result={count:lines.length,points:landedClean?total:0};
   if(landedClean){
    // Consecutive tricks at the cap pay the same amount within a single jump.
    for(const key of new Set(lines.map(line=>line.id)))landed.set(key,(landed.get(key)||0)+1);
   }
   previous=null;streak=0;total=0;lines=[];
   return result;
  }
  return {add,finish};
 }
 return {create};
})();
if(typeof module!=='undefined')module.exports=SkateScoring;
