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
  upTwist:['Twist ↑',[300,750,2000],'FLIP'],
  downTwist:['Twist ↓',[150,750,2000],'FLIP']
 };
 const names=['Single','Double','Triple','Quad','Quint'];
 function create(dailyBonus=null){
  // Compare inputs, not tier names. A second right spin still matches a single right spin.
  let lastJump=[],lastMoves=new Set();
  let previous=null,streak=0,subtotal=0,lines=[],overlap=false;
  function tally(){
   const fresh=lastJump.length>0&&lines.length>=3&&!overlap;
   return {count:lines.length,subtotal,fresh,points:fresh?Math.round(subtotal*1.5):subtotal};
  }
  function add(move){
   const [title,tiers,type]=moves[move]??[move,[50],'POSE'];
   const special=previous==='kick'&&streak===1&&move==='upTwist';
   streak=previous===move?streak+1:1;
   previous=move;
   const tier=Math.min(streak,tiers.length)-1;
   const name=special?'Flip + twist':type==='POSE'?title:names[tier]+' '+title;
   const base=special?2500:tiers[tier];
   const percent=lastJump[lines.length]===move?50:lastMoves.has(move)?75:100;
   if(percent!==100)overlap=true;
   const bonus=dailyBonus===type?2:1;
   const value=Math.round(base*bonus*percent/100);
   lines.push({move,name,value,percent,bonus});
   subtotal+=value;
   return {...tally(),recent:lines.slice(-5)};
  }
  function finish(landedClean){
   const result=tally();
   if(landedClean){
    lastJump=lines.map(line=>line.move);
    lastMoves=new Set(lastJump);
   }
   previous=null;streak=0;subtotal=0;lines=[];overlap=false;
   return landedClean?result:{count:result.count,subtotal:0,points:0,fresh:false};
  }
  return {add,finish};
 }
 return {create};
})();
if(typeof module!=='undefined')module.exports=SkateScoring;
