'use strict';
// The first five fresh totals are 100, 200, 400, 800 and 1,500.
// Discount just the new contribution, keeping earlier tricks intact in a mixed jump.
const SkateScoring=(()=>{
 const values=[100,100,200,400,700];
 function increment(index){
  return values[index]??Math.min(3000,1000+(index-5)*500);
 }
 function create(dailyBonus=null){
  const history=[];
  let pending=[],sum=0;
  function add(name,type){
   const repeats=history.reduce((n,jump)=>n+Number(jump.has(name)),0);
   const factor=(dailyBonus===type?2:1)/2**repeats;
   sum+=increment(pending.length)*factor;
   pending.push({name,factor});
   return {count:pending.length,points:Math.round(sum),recent:pending.slice(-4)};
  }
  function finish(landed){
   // One mark per trick per jump. Even an empty jump ages the window.
   history.push(new Set(landed?pending.map(t=>t.name):[]));
   if(history.length>3)history.shift();
   const result={count:pending.length,points:landed?Math.round(sum):0};
   pending=[];sum=0;
   return result;
  }
  return {add,finish};
 }
 return {create};
})();
if(typeof module!=='undefined')module.exports=SkateScoring;
