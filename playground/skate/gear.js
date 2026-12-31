'use strict';
const SkateGear=(()=>{
 // Approved head-local hat artwork.
 const approvedHats=(()=>{
  const ink='#111',red='#ff3046',gold='#ffc824',blue='#528cf1',white='#fff',cream='#ffedcb',green='#6ac963',brown='#ad7147',purple='#9a67e8',pink='#fc91be',gray='#aab5c4',orange='#ff8a33',dark='#303843',teal='#42c9c5';
  const list=[],artists=new Map();
  // The stock skater has a circular head of radius 6.28; every design fits that coordinate system.
  function art(c){
   const p=(fill,d,stroke=ink,w=.9)=>{const a=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(a)}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(a)}};
   const e=(fill,x,y,rx,ry=rx,stroke=ink)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=.85;c.stroke()}};
   const l=(d,color=ink,w=.85)=>p(null,d,color,w);
   const band=(fill=dark)=>p(fill,'M-7 -4 H7 V-1 H-7Z');
   const dome=(fill)=>p(fill,'M-7 -2 Q-8 -11 0 -11 Q8 -11 7 -2Z');
   const brim=(fill)=>p(fill,'M-11 -3 Q0 -5 11 -3 L11 -1 Q0 1 -11 -1Z');
   const star=(x,y,r,fill=gold)=>{let d='';for(let i=0;i<10;i++){let a=i*Math.PI/5-Math.PI/2,v=i%2?r*.43:r;d+=(i?'L':'M')+(x+Math.cos(a)*v)+' '+(y+Math.sin(a)*v)}p(fill,d+'Z',ink,.55)};
   const ears=(fill,inner=cream)=>{p(fill,'M-7 -6 L-8 -15 L-1 -10 M7 -6 L8 -15 L1 -10');p(inner,'M-6 -11 L-5 -8 L-3 -10 M6 -11 L5 -8 L3 -10',null)};
   return {p,e,l,band,dome,brim,star,ears,c};
  }
  const group=(category,rows)=>rows.forEach(([id,name,cost,fn])=>{const h={id:'hat-'+id,name,cost};list.push(h);artists.set(h.id,fn)});
  group('Streetwear',[
  ['visor','Sun Visor',35,({p,l})=>{p(red,'M-7 -6 Q0 -9 7 -6 L7 -3 H-7Z');p(red,'M-7 -3 H7 L13 -1 H4Z');l('M-6 -5 H6',white)}],
  ['bucket','Bucket Hat',55,({p,l})=>{p(teal,'M-6 -3 L-5 -11 Q0 -13 5 -11 L6 -3 L10 0 H-10Z');l('M-6 -4 H6',dark,1.2);l('M-8 -1 H8',white,.65)}],
  ['fisher','Fishing Hat',65,({p,l,e})=>{p('#75976a','M-6 -4 L-5 -11 H5 L7 -4 L11 -1 Q0 1 -11 -1Z');l('M-6 -4 H6',brown,1.6);e(gold,3,-7,1.1);l('M3 -6 Q6 -2 7 -5',ink,.6)}],
  ['beret','Beret',40,({p,e,band})=>{p(red,'M-8 -3 Q-12 -9 -5 -11 Q5 -15 10 -8 L6 -3Z');band(dark);e(red,0,-12,1.2)}],
  ['boater','Straw Boater',55,({p,l,brim})=>{p(cream,'M-6 -1 V-10 H6 V-1Z');p(red,'M-6 -5 H6 V-2 H-6Z');brim('#e7bb74');l('M-7 -2 H7',brown)}],
  ]);
  group('Jobs & uniforms',[
  ['hardhat','Hard Hat',65,({dome,p,l})=>{dome(gold);p(gold,'M-9 -4 H9 L11 -1 H-10Z');l('M0 -10 V-5 M-4 -9 L-3 -5 M4 -9 L3 -5',orange)}],
  ['chef','Chef',80,({p,e,band,l})=>{e(white,-5,-11,4);e(white,0,-14,5);e(white,5,-11,4);p(white,'M-6 -11 H6 V-2 H-6Z');l('M-6 -5 H6',gray);band(white)}],
  ['medic','Medic',60,({p})=>{p(white,'M-7 -2 L-6 -10 H6 L7 -2Z');p(red,'M-1 -9 H1 V-7 H3 V-5 H1 V-3 H-1 V-5 H-3 V-7 H-1Z',null)}],
  ['welder','Welder',125,({p,l})=>{p('#53616d','M-8 -10 H8 L9 2 L5 5 H-5 L-9 2Z');p('#233c49','M-5 -7 H5 V-1 H-5Z');l('M-4 -6 H4',teal,1.4);l('M-6 2 H6',gray)}],
  ['astronaut','Astronaut',250,({e,p,l})=>{e(white,0,-3,10,11);p('#303d56','M-8 -6 Q0 -13 8 -6 L7 1 Q0 4 -7 1Z');l('M-5 -7 Q-2 -9 1 -9',white,1.3);p(gray,'M-8 2 H8 V5 H-8Z')}],
  ['diver','Diver',180,({e,p,l})=>{e(gold,0,-3,10,10);e('#245a73',0,-3,6.5,6.5);l('M-5 -3 H5 M0 -9 V3',gold,1.3);p(brown,'M-8 3 H8 V5 H-8Z');e(orange,9,-2,2)}],
  ]);
  group('Sports',[
  ['football','Football Helmet',105,({p,dome,l})=>{dome(orange);p(orange,'M-7 -4 H-3 V3 H-7Z');l('M4 -3 H11 V3 H4 M4 0 H11 M8 -3 V3',gray,1.4);l('M0 -10 V-3',white,1.2)}],
  ['snow','Snow Goggles',90,({dome,p,l})=>{dome(purple);p(dark,'M-8 -6 Q0 -9 8 -6 L7 -1 L2 0 L0 -2 L-2 0 L-7 -1Z');p('#86dcf4','M-6 -5 Q0 -7 6 -5 L5 -2 H-5Z');l('M-3 -5 L-1 -3',white,.75)}],
  ['karate','Karate Bandana',45,({p,l})=>{p(red,'M-7 -5 Q0 -6 7 -5 V-1 H-7Z');p(red,'M-7 -3 L-12 -6 L-10 -1 L-14 2 L-6 0Z');l('M-5 -3 H5',white,.65)}],
  ]);
  group('Animals',[
  ['cat','Cat',85,({p,e,ears})=>{ears(gray,pink);p(gray,'M-7 -2 Q-8 -10 0 -10 Q8 -10 7 -2Z');e(dark,-3,-6,1);e(dark,3,-6,1);e(pink,0,-4,1)}],
  ['bear','Bear',90,({e,dome,p})=>{e(brown,-6,-10,3.3);e(brown,6,-10,3.3);e(cream,-6,-10,1.8);e(cream,6,-10,1.8);dome(brown);e(cream,0,-4,3.7,2.5);e(ink,0,-5,1.4)}],
  ['bunny','Bunny',95,({p,e,dome})=>{e(white,-4,-15,2.8,7);e(white,4,-15,2.8,7);e(pink,-4,-15,1.3,5,null);e(pink,4,-15,1.3,5,null);dome(white);e(pink,0,-4,1.3)}],
  ['fox','Fox',105,({ears,p,e})=>{ears(orange,cream);p(orange,'M-8 -6 Q0 -13 8 -6 L5 -2 L0 -1 L-5 -2Z');p(cream,'M-8 -6 L0 -2 L8 -6 L4 -1 H-4Z',null);e(ink,0,-2,1.1)}],
  ['panda','Panda',115,({e,dome})=>{e(dark,-6,-10,3.4);e(dark,6,-10,3.4);dome(white);e(dark,-3,-6,2.1,2.5);e(dark,3,-6,2.1,2.5);e(white,-3,-7,.7,.7,null);e(white,3,-7,.7,.7,null)}],
  ['mouse','Mouse',75,({e,dome})=>{e(gray,-7,-10,4.2);e(gray,7,-10,4.2);e(pink,-7,-10,2.6);e(pink,7,-10,2.6);dome(gray);e(pink,0,-4,1.3)}],
  ['shark','Shark',150,({p,e})=>{p(blue,'M-9 -2 Q-9 -11 -2 -11 L2 -18 L5 -11 Q10 -11 9 -2Z');e(white,-4,-6,1.4);e(ink,-4,-6,.65);p(white,'M-8 -3 L-6 0 L-4 -3 L-2 0 L0 -3 L2 0 L4 -3 L6 0 L8 -3Z')}],
  ['duck','Duck',80,({dome,e,p})=>{dome(gold);e(orange,0,-3,4.7,2);e(ink,-3,-7,1);e(ink,3,-7,1);p(gold,'M-2 -11 L0 -14 L2 -11Z')}],
  ]);
  group('Food',[
  ['pizza','Pizza Slice',125,({p,e})=>{p('#f3ba56','M-10 -14 Q0 -17 10 -14 L0 1Z');p(gold,'M-9 -11 Q0 -14 9 -11 L0 0Z');e(red,0,-9,2.2);e(red,-4,-7,1.6);e(red,3,-5,1.6)}],
  ['pineapple','Pineapple',115,({e,p,l})=>{e(gold,0,-8,6,9);p(green,'M0 -17 L-7 -22 L-3 -15 L0 -24 L2 -16 L7 -21 L4 -13Z');l('M-4 -13 L4 -5 M-5 -8 L1 -2 M4 -13 L-4 -5 M5 -8 L-1 -2',orange,.9)}],
  ['egg','Fried Egg',100,({p,e})=>{p(white,'M-11 -3 Q-12 -10 -6 -11 Q-4 -15 1 -12 Q8 -14 8 -8 Q14 -5 9 -2 Q4 2 -1 -1 Q-9 2 -11 -3Z');e(gold,0,-7,4.5);e(cream,-1,-8,1.4,1.4,null)}],
  ]);
  group('Fantasy',[
  ['knight','Knight',175,({p,l})=>{p(gray,'M-8 -8 L-5 -15 H5 L8 -8 V3 L0 6 L-8 3Z');p(dark,'M-6 -5 H6 V-1 H-6Z');l('M0 -14 V-7 M-4 1 H4 M-4 3 H4',white,1)}],
  ['jester','Jester',175,({p,e,band})=>{p(red,'M-7 -2 L-13 -13 Q-7 -17 0 -9 L0 -2Z');p(purple,'M0 -2 L0 -9 Q7 -17 13 -13 L7 -2Z');p(gold,'M-3 -6 L0 -18 L3 -6Z');for(const [x,y] of [[-13,-13],[0,-18],[13,-13]])e(gold,x,y,1.75);band(gold)}],
  ['halo','Halo',200,({e,l})=>{e(gold,0,-13,10,2.6);e(white,0,-13,6.5,1.25);l('M-10 -18 V-15 M-11 -16 H-8 M9 -19 V-16 M8 -17 H11',gold,1.05)}],
  ['witch','Witch',135,({p,l,e})=>{p(dark,'M-7 -3 L-1 -19 L5 -14 L3 -10 L7 -3Z');p(dark,'M-13 -2 H13 L9 1 H-9Z');p(purple,'M-6 -6 H6 V-3 H-6Z');e(gold,0,-4.5,1.8)}],
  ]);
  group('Absurd & iconic',[
  ['tv','Tiny TV',200,({p,e,l})=>{p(dark,'M-10 -14 H10 V0 H-10Z');p(teal,'M-8 -12 H5 V-2 H-8Z');e(gold,7.5,-9,1);e(gray,7.5,-5,1);l('M-3 -14 L-6 -20 M-3 -14 L3 -19');l('M-6 -9 H3 M-6 -5 H3',white,.65)}],
  ['ufo','UFO',250,({p,e})=>{e(gray,0,-4,15,3.8);p(teal,'M-7 -6 Q-7 -16 0 -16 Q7 -16 7 -6Z');e(blue,0,-8,3.9,2);for(let x of [-10,-5,0,5,10])e(gold,x,-3,1.05);p(dark,'M-4 -1 H4 V1 H-4Z')}],
  ['box','Cardboard Box',80,({p,l,e})=>{p('#bb8750','M-9 -12 H9 V1 H-9Z');p('#e4b985','M-9 -12 L-5 -16 H5 L9 -12Z');p(cream,'M-1 -16 H1 V-9 H-1Z',null);e(ink,-3,-5,1.4);e(ink,3,-5,1.4);l('M-2 -1 H2',brown)}],
  ['propeller','Propeller Beanie',80,({dome,p,l,e})=>{dome(red);p(blue,'M0 -11 Q8 -11 7 -2 H0Z');l('M0 -11 V-15',ink,1.5);e(gold,-5,-15,5,1.8);e(gold,5,-15,5,1.8);e(cream,0,-15,1.5)}],
  ['umbrella','Umbrella',155,({p,l})=>{l('M0 -3 V-15',dark,1.5);p(red,'M-14 -12 Q0 -25 14 -12 Q9 -15 5 -12 Q0 -15 -5 -12 Q-9 -15 -14 -12Z');p(white,'M-5 -12 Q-3 -19 0 -20 Q3 -19 5 -12 Q0 -15 -5 -12Z');l('M0 -20 V-22',ink)}],
  ]);
  group('Nature',[
  ['sunflower','Sunflower',125,({e,p,l})=>{l('M0 -2 V-12',green,2);for(let i=0;i<9;i++){let a=i*Math.PI*2/9;e(gold,Math.cos(a)*5,-14+Math.sin(a)*5,3)}e(brown,0,-14,4.3);e(cream,-1,-15,.7,.7,null)}],
  ['rainbow','Rainbow',220,({p,l,e})=>{p(null,'M-10 -2 A10 10 0 0 1 10 -2',red,4);p(null,'M-7.5 -2 A7.5 7.5 0 0 1 7.5 -2',gold,3);p(null,'M-5 -2 A5 5 0 0 1 5 -2',teal,2.7);e(white,-9,-2,3);e(white,9,-2,3)}],
  ]);
  group('Formal',[
  ['fez','Fez',75,({p,l,e})=>{p(red,'M-6 -1 L-5 -13 H5 L6 -1Z');l('M0 -13 Q9 -15 10 -7 V-3',dark,1.4);e(dark,10,-3,1.3,2.4)}],
  ['graduate','Graduation Cap',100,({p,l,e})=>{p(dark,'M-6 -8 H6 V-2 H-6Z');p(dark,'M-13 -11 L0 -16 L13 -11 L0 -6Z');l('M0 -11 L10 -11 V-4',gold,1.2);e(gold,10,-4,1.3,2)}],
  ]);
  function draw(c,id,face=1){const artist=artists.get(id);if(!artist)return false;c.save();c.lineJoin=c.lineCap='round';c.scale(face<0?-1:1,1);artist(art(c));c.restore();return true}
  return {items:list,draw};
 })();
 const hats=[
  ['none','Classic',0],['cap','Snapback',10],['ice','Beanie',20],
  ['frog','Frog',35],['west','Cowboy',50],['top','Top hat',75],
  ['magic','Wizard',100],['viking','Viking',150],['king','Crown',250]
 ].map(([id,name,cost])=>({id,name,cost})).concat(approvedHats.items);
 // Head-local artwork. The visor follows the skater's facing direction.
 function hat(c,id,face=1){
  if(!id||id==='none')return;
  if(approvedHats.draw(c,id,face))return;
  const ink='#111',gold='#ffcb24';
  c.save();c.lineJoin='round';c.lineCap='round';
  function shape(path,fill,stroke=ink,w=1){
   const d=new Path2D(path);
   if(fill){c.fillStyle=fill;c.fill(d)}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(d)}
  }
  function dot(x,y,r,fill,stroke=ink){
   c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
   if(stroke){c.strokeStyle=stroke;c.lineWidth=.85;c.stroke()}
  }
  switch(id){
   case 'cap':
    dot(0,-8.9,1,'#fa263c');
    shape('M-7 -2 Q-6 -10 0 -9 Q6 -9 7 -2 Z','#ff243e');
    shape('M0 -8 Q3 -7 3 -3',null,'#af101f',.7);
    c.scale(face<0?-1:1,1);
    shape('M-6 -3 L7 -3 L'+(7+5*Math.abs(face))+' -1 L4 -1Z','#ff3845');
    break;
   case 'ice':
    shape('M-6 -3 Q-6 -10 0 -10 Q6 -10 6 -3Z','#4b8dff');
    dot(0,-11,2.4,'white');
    shape('M-7 -5 H7 V-1 H-7Z','#64d5ff');
    shape('M-4 -4 V-2 M-2 -4 V-2 M0 -4 V-2 M2 -4 V-2 M4 -4 V-2',null,'#2461ab',.6);break;
   case 'frog':
    shape('M-8 -1 L-6 -7 Q0 -10 6 -7 L8 -1Z','#62db57');
    for(const x of [-4,4]){dot(x,-8,2.9,'#86ed65');dot(x,-8,1.85,'white',null);dot(x+.3,-8,1,ink,null)}
    shape('M-1 -5 Q0 -4 1 -5 M-9 -1 H9',null,ink,1.1);break;
   case 'west':
    shape('M-6 -2 L-5 -9 Q-4 -12 0 -9 Q5 -12 5 -9 L6 -2Z','#d88239');
    shape('M-6 -4 H6',null,'#692d18',2);
    shape('M-11 -5 Q-9 -1 0 -3 Q9 -1 11 -5 Q11 1 0 -1 Q-11 1 -11 -5Z','#ffb351');
    dot(0,-3,1.4,gold);break;
   case 'top':
    shape('M-6 -3 L-7 -13 H7 L6 -3Z','#2c2c3c');
    shape('M-6 -6 H6 V-2 H-6Z','#f32939');
    shape('M-9 -2 H9',null,ink,2.2);shape('M-5 -11 L-4.7 -8',null,'#888',1);break;
   case 'magic':
    shape('M-6 -3 L-2 -12 L5 -15 L3 -11 L6 -3Z','#8944f7');
    shape('M-6 -5 H6 L7 -2 H-7Z',gold);
    shape('M-10 -1 L-6 -3 H6 L10 -1Z','#9468ff');
    shape('M0 -11 L.6 -9 L2 -8.5 L.6 -8 L0 -6.5 L-.6 -8 L-2 -8.5 L-.6 -9Z',gold,null);break;
   case 'viking':
    for(const k of [-1,1]){c.save();c.scale(k,1);shape('M5 -8 Q10 -6 10 -13 Q15 -4 6 -4Z','#fff3cb');c.restore()}
    shape('M-7 -2 Q-7 -10 0 -10 Q7 -10 7 -2Z','#a0b6cd');
    shape('M-1 -10 H1 V-4 H7 V-1 H-7 V-4 H-1Z',gold);break;
   case 'king':
    shape('M-7 -2 L-9 -11 L-4 -7 L0 -13 L4 -7 L9 -11 L7 -2Z',gold);
    shape('M-7 -4 H7 V-1 H-7Z','#ffab0f');dot(0,-6,1.6,'#ff1744');
    for(const x of [-9,0,9])dot(x,x?-11:-13,1.15,gold);break;
  }
  c.restore();
 }
 // dx, dy and an optional return stroke define both the gesture and the tutorial.
 const tricks=[
  ['rocket','Rocket',150,0,-1,.38],
  ['stomp','Stomp',175,0,1,.39],
  ['shove','Shove-it',200,-1,0,.42],
  ['kickflip','Kickflip',225,1,0,.42],
  ['cork','Corkscrew',300,-1,-1,.48],
  ['starspin','Star Spin',300,1,-1,.48],
  ['varial','Varial',350,-1,1,.50],
  ['tre','Tre Flip',400,1,1,.52],
  ['boomerang','Boomerang',500,0,-1,.55,true],
  ['rebound','Rebound',550,0,1,.57,true]
 ].map(([id,name,points,x,y,duration,back],i)=>{
  const arrow=['↑','↓','←','→','↖','↗','↙','↘','↑↓','↓↑'][i];
  const gesture=['up','down','left','right','up-left','up-right','down-left','down-right','up then down','down then up'][i];
  return {id,name,points,x,y,duration,back,arrow,gesture,key:String((i+1)%10)};
 });
 // The pair is ordered left to right at touch-down, regardless of which finger landed first.
 for(const [id,name,points,x,y,duration,gesture,key] of [
  ['airwalk','Airwalk',425,-1,0,.47,'Spread apart','Q'],
  ['cannonball','Cannonball',475,1,0,.50,'Pinch together','W'],
  ['doubleflip','Double Flip',450,0,-1,.50,'Swipe both up','E'],
  ['nosedive','Nose Dive',500,0,1,.52,'Swipe both down','R']
 ]){
  tricks.push({id,name,points,x,y,duration,gesture,key,pair:true});
 }
 const byId=Object.fromEntries(tricks.map(t=>[t.id,t]));
 const boxPrice=50;
 // Same unowned pool and three-slot shuffle as Paper Plane and Dropball.
 function offers(owned){
  const pool=hats.filter(h=>h.cost&&!owned.includes(h.id));
  for(let i=pool.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [pool[i],pool[j]]=[pool[j],pool[i]];
  }
  return pool.slice(0,3);
 }
 function drawTrick(owned){
  const pool=tricks.filter(t=>!owned.includes(t.id));
  return pool[Math.floor(Math.random()*pool.length)];
 }
 function trace(d,x,y){
  d.dx=x;d.dy=y;
  // A convincing outbound vertical stroke establishes the turn direction.
  // The return may arc sideways: measure it from the actual turning point,
  // rather than requiring the finger to end directly above/below its start.
  if(d.returnTrick)return d.returnTrick;
  const previous=d.peak||0;
  if(Math.abs(y)>Math.abs(previous)&&(Math.abs(previous)<26
    ? Math.abs(y)>=1.1*Math.abs(x)
    : y*previous>0)){
   d.peak=y;d.peakX=x;
  }
  const peak=d.peak||0,returnY=(peak-y)*Math.sign(peak),returnX=Math.abs(x-(d.peakX||0));
  if(Math.abs(peak)>=26&&returnY>=Math.max(18,Math.abs(peak)*.58)&&returnY>=returnX*.62){
   // Once the reversal has completed, keep it until release.
   d.returnTrick=tricks[peak<0?8:9];return d.returnTrick;
  }
  if(Math.hypot(x,y)<19)return null;
  const sector=Math.round(Math.atan2(y,x)*4/Math.PI);
  return tricks[[3,7,1,6,2,4,0,5][(sector+8)%8]];
 }
 function tracePair(a,b){
  const [l,r]=a.x<=b.x?[a,b]:[b,a];
  const vertical=p=>Math.abs(p.dy)>Math.abs(p.dx);
  // Ignore thumb jitter. A clear second stroke takes priority over a hold + swipe.
  if(Math.min(Math.hypot(l.dx,l.dy),Math.hypot(r.dx,r.dy))<18)return null;
  if(vertical(l)&&vertical(r)&&l.dy*r.dy>0)return l.dy<0?byId.doubleflip:byId.nosedive;
  if(!vertical(l)&&!vertical(r)&&l.dx*r.dx<0)return l.dx<0?byId.airwalk:byId.cannonball;
  return null;
 }
 // The shop and the live rider use the same timed joint and deck curves.
 function frame(id,t,base){
  const {poses}=SkatePark,tau=2*Math.PI;
  const f=t*t*(3-2*t),lift=Math.sin(Math.PI*t),snap=Math.min(1,4*t,4*(1-t));
  let spin=0,yaw=0,flip=0,twist=0,deckAngle=0,drop=0,pose;
  switch(id){
   case 'rocket':pose=poses.PEACE;deckAngle=-1.1*lift;drop=-3*lift;break;
   case 'stomp':pose=poses.GRAB;deckAngle=.65*Math.sin(tau*t);drop=8*lift*lift;break;
   case 'shove':pose=poses.WINDMILL;twist=-tau*f;break;
   case 'kickflip':pose=poses.DAB;flip=tau*f;drop=3*lift;break;
   case 'cork':pose=poses.GRAB;spin=-tau*f;yaw=tau*f;break;
   case 'starspin':pose=poses.STAR;spin=tau*f;break;
   case 'varial':pose=poses.PEACE;twist=-tau*f;flip=-tau*f;break;
   case 'tre':pose=poses.SUPERMAN;twist=tau*f;flip=2*tau*f;break;
   case 'boomerang':pose=poses.SUPERMAN;twist=tau*lift;deckAngle=-.6*lift;drop=10*lift;break;
   case 'airwalk':
    pose=[-.14,0,3.76,3.05,-.64,-.32,.42,2,0,-.08,-21,15,-.38,21,15,.28];
    twist=tau*f;drop=8*lift;deckAngle=.22*Math.sin(tau*t);break;
   case 'cannonball':
    pose=[-.55,1.1,1.86,1.06,1,2.38,1.3,1,0,0,-3,5,-.35,3,5,.22];
    spin=-tau*f;drop=-4*lift;break;
   case 'doubleflip':
    pose=poses.PEACE;flip=2*tau*f;drop=6*lift;
    deckAngle=-.46*Math.sin(tau*t);break;
   case 'nosedive':
    pose=poses.SUPERMAN;spin=tau*f;deckAngle=1.32*lift;drop=9*lift;
    twist=-tau*f;break;
   case 'rebound':pose=poses.WINDMILL;spin=2.7*lift;flip=tau*f;drop=4*lift;break;
  }
  const joints=base.map((v,i)=>v+(pose[i]-v)*snap*(2-snap));
  if(id==='rocket'){joints[2]=base[2]+(4.5-base[2])*snap;joints[3]=base[3]+(4.8-base[3])*snap}
  return {joints,spin,yaw,flip,twist,deckAngle,drop};
 }
 return {offers,boxPrice,drawTrick,hats,hat,tricks,byId,trace,tracePair,frame};
})();
if(typeof module!=='undefined')module.exports=SkateGear;
