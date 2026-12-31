// Original head-local canvas art. These proposals are intentionally separate from the live gear catalog.
const SkateHatCandidates=(()=>{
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
 const group=(category,rows)=>rows.forEach(([id,name,cost,fn])=>{const h={id:'hat-'+id,name,cost,category,candidate:true};list.push(h);artists.set(h.id,fn)});
 group('Streetwear',[
 ['visor','Sun Visor',35,({p,l})=>{p(red,'M-7 -6 Q0 -9 7 -6 L7 -3 H-7Z');p(red,'M-7 -3 H7 L13 -1 H4Z');l('M-6 -5 H6',white)}],
 ['trucker','Trucker',40,({p,l,dome})=>{dome(cream);p(blue,'M-7 -3 Q-6 -11 0 -11 V-3Z');p(blue,'M-7 -3 H7 L12 -1 H4Z');l('M2 -9 L5 -5 M3 -6 L5 -9',gray,.55)}],
 ['backcap','Backwards Cap',45,({p,l,dome})=>{dome(purple);p(purple,'M-12 -2 L-6 -4 H7 L5 -1Z');l('M3 -7 H7 M4 -5 H7',white)}],
 ['bucket','Bucket Hat',55,({p,l})=>{p(teal,'M-6 -3 L-5 -11 Q0 -13 5 -11 L6 -3 L10 0 H-10Z');l('M-6 -4 H6',dark,1.2);l('M-8 -1 H8',white,.65)}],
 ['fisher','Fishing Hat',65,({p,l,e})=>{p('#75976a','M-6 -4 L-5 -11 H5 L7 -4 L11 -1 Q0 1 -11 -1Z');l('M-6 -4 H6',brown,1.6);e(gold,3,-7,1.1);l('M3 -6 Q6 -2 7 -5',ink,.6)}],
 ['beret','Beret',40,({p,e,band})=>{p(red,'M-8 -3 Q-12 -9 -5 -11 Q5 -15 10 -8 L6 -3Z');band(dark);e(red,0,-12,1.2)}],
 ['newsboy','Newsboy',65,({p,l})=>{p(brown,'M-9 -4 Q-10 -11 0 -12 Q9 -12 8 -4Z');l('M0 -11 L0 -5 M-5 -10 L-3 -5 M5 -10 L3 -5',cream,.55);p(brown,'M-6 -4 H7 L12 -1 H3Z')}],
 ['boater','Straw Boater',55,({p,l,brim})=>{p(cream,'M-6 -1 V-10 H6 V-1Z');p(red,'M-6 -5 H6 V-2 H-6Z');brim('#e7bb74');l('M-7 -2 H7',brown)}],
 ['sunhat','Sun Hat',70,({p,l,e})=>{p('#ffc099','M-7 -4 Q-7 -13 0 -13 Q7 -13 7 -4Z');e('#ffc099',0,-3,15,3);l('M-6 -5 H6',red,1.8);e(red,-6,-5,2)}],
 ['ushanka','Ushanka',85,({p,band})=>{p(brown,'M-7 -3 Q-8 -13 0 -13 Q8 -13 7 -3 L9 3 H5 L4 -4 H-4 L-5 3 H-9Z');p(cream,'M-7 -8 H7 V-2 H-7Z')}],
 ['earmuffs','Earmuffs',50,({l,e})=>{l('M-7 -2 Q-10 -13 0 -13 Q10 -13 7 -2',red,2.3);e(pink,-7,-1,3,4);e(pink,7,-1,3,4)}],
 ['headphones','Headphones',100,({l,p,e})=>{l('M-7 -1 Q-9 -13 0 -13 Q9 -13 7 -1',dark,2.3);p(dark,'M-9 -5 H-5 V3 H-9Z M5 -5 H9 V3 H5Z');e(teal,-7,-1,1.25,2.4);e(teal,7,-1,1.25,2.4)}],
 ]);
 group('Jobs & uniforms',[
 ['hardhat','Hard Hat',65,({dome,p,l})=>{dome(gold);p(gold,'M-9 -4 H9 L11 -1 H-10Z');l('M0 -10 V-5 M-4 -9 L-3 -5 M4 -9 L3 -5',orange)}],
 ['firefighter','Firefighter',110,({p,l,star})=>{p(red,'M-7 -3 Q-7 -13 0 -13 Q8 -13 7 -3 L12 0 H-11Z');p(gold,'M-2 -10 H2 L3 -5 H-3Z');l('M-8 -3 H9',gold,1.3)}],
 ['chef','Chef',80,({p,e,band,l})=>{e(white,-5,-11,4);e(white,0,-14,5);e(white,5,-11,4);p(white,'M-6 -11 H6 V-2 H-6Z');l('M-6 -5 H6',gray);band(white)}],
 ['medic','Medic',60,({p})=>{p(white,'M-7 -2 L-6 -10 H6 L7 -2Z');p(red,'M-1 -9 H1 V-7 H3 V-5 H1 V-3 H-1 V-5 H-3 V-7 H-1Z',null)}],
 ['sailor','Sailor',70,({p,l,e})=>{p(white,'M-8 -3 Q-11 -10 -5 -10 H5 Q11 -10 8 -3Z');p(blue,'M-7 -4 H7 V-1 H-7Z');e(gold,0,-9,1.4)}],
 ['captain','Captain',120,({p,l,star})=>{p(white,'M-9 -5 L-6 -11 H6 L9 -5Z');p(dark,'M-7 -5 H7 L12 -1 H-5Z');l('M-7 -5 H7',gold,1.4);star(0,-8,2)}],
 ['conductor','Conductor',90,({p,l,e})=>{p('#345c9e','M-7 -3 L-7 -11 H7 V-3Z');p(dark,'M-7 -4 H7 L11 -1 H3Z');e(gold,0,-7,2.1);l('M-6 -4 H6',gold)}],
 ['pilot','Pilot',110,({dome,p,l,e})=>{dome(brown);p(brown,'M-7 -5 H-4 V3 H-7Z M4 -5 H7 V3 H4Z');p(gray,'M-8 -9 H8 V-5 H-8Z');e(teal,-4,-7,2.5,2);e(teal,4,-7,2.5,2);l('M-5 -4 L-4 2 M5 -4 L4 2',cream)}],
 ['welder','Welder',125,({p,l})=>{p('#53616d','M-8 -10 H8 L9 2 L5 5 H-5 L-9 2Z');p('#233c49','M-5 -7 H5 V-1 H-5Z');l('M-4 -6 H4',teal,1.4);l('M-6 2 H6',gray)}],
 ['astronaut','Astronaut',250,({e,p,l})=>{e(white,0,-3,10,11);p('#303d56','M-8 -6 Q0 -13 8 -6 L7 1 Q0 4 -7 1Z');l('M-5 -7 Q-2 -9 1 -9',white,1.3);p(gray,'M-8 2 H8 V5 H-8Z')}],
 ['diver','Diver',180,({e,p,l})=>{e(gold,0,-3,10,10);e('#245a73',0,-3,6.5,6.5);l('M-5 -3 H5 M0 -9 V3',gold,1.3);p(brown,'M-8 3 H8 V5 H-8Z');e(orange,9,-2,2)}],
 ['mail','Mail Carrier',50,({p,l,e})=>{p(blue,'M-8 -4 L-5 -11 H5 L8 -4Z');p(dark,'M-7 -4 H7 L11 -1 H4Z');p(white,'M-3 -9 H3 V-5 H-3Z');l('M-3 -9 L0 -7 L3 -9',blue,.65)}],
 ]);
 group('Sports',[
 ['skatehelm','Skate Helmet',60,({dome,p,e,l})=>{dome(dark);p(red,'M-7 -4 H7 V-1 H-7Z');for(let x of [-4,0,4])e(gray,x,-7,1.1,2.1,null);l('M-6 -2 L-4 3',dark,1.2)}],
 ['bikehelm','Cycling Helmet',90,({p,l})=>{p(teal,'M-9 -3 L-7 -10 L-2 -13 H5 L11 -7 L7 -2Z');l('M-6 -8 L-1 -11 M0 -7 L5 -10 M5 -5 L9 -7',dark,1.8)}],
 ['football','Football Helmet',105,({p,dome,l})=>{dome(orange);p(orange,'M-7 -4 H-3 V3 H-7Z');l('M4 -3 H11 V3 H4 M4 0 H11 M8 -3 V3',gray,1.4);l('M0 -10 V-3',white,1.2)}],
 ['catcher','Catcher Mask',115,({p,l,e})=>{e(red,0,-3,8,10);p(dark,'M-7 -8 H7 V4 H-7Z');l('M-7 -5 H7 M-7 -1 H7 M-7 3 H7 M-3 -8 V4 M3 -8 V4',gray,1.1)}],
 ['hockey','Hockey Helmet',120,({dome,p,l})=>{dome(blue);p(blue,'M-7 -4 H-4 V2 H-7Z M4 -4 H7 V2 H4Z');l('M-6 -2 Q0 6 7 -2 M-6 1 H6 M-3 -1 V3 M3 -1 V3',gray,1.1)}],
 ['snow','Snow Goggles',90,({dome,p,l})=>{dome(purple);p(dark,'M-8 -6 Q0 -9 8 -6 L7 -1 L2 0 L0 -2 L-2 0 L-7 -1Z');p('#86dcf4','M-6 -5 Q0 -7 6 -5 L5 -2 H-5Z');l('M-3 -5 L-1 -3',white,.75)}],
 ['tennis','Tennis Band',25,({p,l})=>{p(white,'M-7 -5 Q0 -6 7 -5 V-1 Q0 -2 -7 -1Z');l('M-6 -4 Q0 -5 6 -4',green,1.1)}],
 ['karate','Karate Bandana',45,({p,l})=>{p(red,'M-7 -5 Q0 -6 7 -5 V-1 H-7Z');p(red,'M-7 -3 L-12 -6 L-10 -1 L-14 2 L-6 0Z');l('M-5 -3 H5',white,.65)}],
 ['boxing','Boxing Headguard',100,({p,e})=>{p(red,'M-8 4 L-10 -3 Q-10 -12 0 -12 Q10 -12 10 -3 L8 4 H4 V-5 Q0 -7 -4 -5 V4Z');e(dark,-7,-2,1.3,2);e(dark,7,-2,1.3,2)}],
 ['swim','Swim Cap',45,({dome,p,e,l})=>{dome(teal);l('M0 -10 V-4',white);p(dark,'M-8 -4 H8 V-1 H-8Z');e(blue,-4,-2,3,2.1);e(blue,4,-2,3,2.1)}],
 ]);
 group('Animals',[
 ['cat','Cat',85,({p,e,ears})=>{ears(gray,pink);p(gray,'M-7 -2 Q-8 -10 0 -10 Q8 -10 7 -2Z');e(dark,-3,-6,1);e(dark,3,-6,1);e(pink,0,-4,1)}],
 ['dog','Puppy',85,({e,p})=>{p(cream,'M-7 -2 Q-8 -10 0 -10 Q8 -10 7 -2Z');e(brown,-7,-5,3,6);e(brown,7,-5,3,6);e(brown,0,-5,3,2.2);e(ink,0,-5,1.4)}],
 ['bear','Bear',90,({e,dome,p})=>{e(brown,-6,-10,3.3);e(brown,6,-10,3.3);e(cream,-6,-10,1.8);e(cream,6,-10,1.8);dome(brown);e(cream,0,-4,3.7,2.5);e(ink,0,-5,1.4)}],
 ['bunny','Bunny',95,({p,e,dome})=>{e(white,-4,-15,2.8,7);e(white,4,-15,2.8,7);e(pink,-4,-15,1.3,5,null);e(pink,4,-15,1.3,5,null);dome(white);e(pink,0,-4,1.3)}],
 ['fox','Fox',105,({ears,p,e})=>{ears(orange,cream);p(orange,'M-8 -6 Q0 -13 8 -6 L5 -2 L0 -1 L-5 -2Z');p(cream,'M-8 -6 L0 -2 L8 -6 L4 -1 H-4Z',null);e(ink,0,-2,1.1)}],
 ['raccoon','Raccoon',105,({ears,dome,p,e})=>{ears(gray,white);dome(gray);p(dark,'M-7 -7 Q-3 -10 0 -6 Q3 -10 7 -7 L5 -3 L0 -5 L-5 -3Z');e(white,-3,-6,1);e(white,3,-6,1);e(ink,0,-3,1)}],
 ['panda','Panda',115,({e,dome})=>{e(dark,-6,-10,3.4);e(dark,6,-10,3.4);dome(white);e(dark,-3,-6,2.1,2.5);e(dark,3,-6,2.1,2.5);e(white,-3,-7,.7,.7,null);e(white,3,-7,.7,.7,null)}],
 ['mouse','Mouse',75,({e,dome})=>{e(gray,-7,-10,4.2);e(gray,7,-10,4.2);e(pink,-7,-10,2.6);e(pink,7,-10,2.6);dome(gray);e(pink,0,-4,1.3)}],
 ['bat','Bat',140,({p,e,dome})=>{p(purple,'M-6 -6 L-16 -12 L-15 -4 L-11 -6 L-8 -2 L-5 -5 M6 -6 L16 -12 L15 -4 L11 -6 L8 -2 L5 -5');dome(dark);p(dark,'M-5 -9 L-5 -14 L-1 -10 M5 -9 L5 -14 L1 -10');e(red,-2,-6,1);e(red,2,-6,1)}],
 ['shark','Shark',150,({p,e})=>{p(blue,'M-9 -2 Q-9 -11 -2 -11 L2 -18 L5 -11 Q10 -11 9 -2Z');e(white,-4,-6,1.4);e(ink,-4,-6,.65);p(white,'M-8 -3 L-6 0 L-4 -3 L-2 0 L0 -3 L2 0 L4 -3 L6 0 L8 -3Z')}],
 ['duck','Duck',80,({dome,e,p})=>{dome(gold);e(orange,0,-3,4.7,2);e(ink,-3,-7,1);e(ink,3,-7,1);p(gold,'M-2 -11 L0 -14 L2 -11Z')}],
 ['octopus','Octopus',200,({e,p,l})=>{e(pink,0,-9,7,7);for(let x of [-7,-3,3,7])p(pink,'M'+x+' -6 Q'+(x*1.5)+' -1 '+x+' 2 L'+(x-2)+' 1 L'+(x-2)+' -6Z');e(white,-2.6,-10,1.6);e(white,2.6,-10,1.6);e(ink,-2.6,-10,.75);e(ink,2.6,-10,.75);l('M-1 -7 Q0 -6 1 -7',red)}],
 ]);
 group('Food',[
 ['burger','Burger',125,({p,l,e})=>{p('#dc9448','M-10 -7 Q-9 -15 0 -15 Q9 -15 10 -7Z');p(green,'M-10 -7 L-7 -5 -4 -7 0 -5 4 -7 7 -5 10 -7 L10 -4 H-10Z');p(brown,'M-10 -5 H10 V-2 H-10Z');p(gold,'M-6 -4 H7 L2 -1Z');p('#dc9448','M-10 -2 H10 Q9 2 0 2 Q-9 2 -10 -2Z');for(let x of [-5,0,5])e(cream,x,-11,.6,.35,null)}],
 ['taco','Taco',120,({p,e})=>{p(gold,'M-12 -2 Q-12 -15 0 -15 Q12 -15 12 -2Z');p(green,'M-10 -6 Q-5 -14 0 -12 Q5 -14 10 -6Z');for(let x of [-6,0,6])e(red,x,-8,1.8);p('#eaa83d','M-12 -3 Q0 -10 12 -3 L10 0 H-10Z')}],
 ['pizza','Pizza Slice',125,({p,e})=>{p('#f3ba56','M-10 -14 Q0 -17 10 -14 L0 1Z');p(gold,'M-9 -11 Q0 -14 9 -11 L0 0Z');e(red,0,-9,2.2);e(red,-4,-7,1.6);e(red,3,-5,1.6)}],
 ['donut','Donut',130,({e,p,l})=>{e(brown,0,-7,10,8);e(pink,0,-7,9,7);e(ink,0,-7,3,2.3);l('M-6 -10 L-4 -9 M3 -12 L4 -10 M5 -5 L7 -6 M-5 -4 L-6 -6',white,1.3)}],
 ['icecream','Ice Cream',140,({p,e,l})=>{p('#dba568','M-5 -8 H5 L0 0Z');l('M-4 -6 L2 -2 M3 -7 L-1 -3',brown,.6);e(pink,0,-12,6,5);e(red,0,-17,1.6);l('M0 -18 Q3 -20 3 -17',green)}],
 ['ramen','Ramen Bowl',150,({p,l,e})=>{p(red,'M-10 -7 H10 Q9 0 0 1 Q-9 0 -10 -7Z');e(cream,0,-7,10,3);l('M-8 -7 Q-3 -11 2 -7 T8 -7',orange,1.1);l('M1 -9 L9 -18 M4 -9 L12 -17',brown,1.2)}],
 ['pineapple','Pineapple',115,({e,p,l})=>{e(gold,0,-8,6,9);p(green,'M0 -17 L-7 -22 L-3 -15 L0 -24 L2 -16 L7 -21 L4 -13Z');l('M-4 -13 L4 -5 M-5 -8 L1 -2 M4 -13 L-4 -5 M5 -8 L-1 -2',orange,.9)}],
 ['watermelon','Watermelon',100,({p,e})=>{p(green,'M-11 -12 Q0 8 11 -12Z');p(red,'M-9 -11 Q0 4 9 -11Z');for(let x of [-5,0,5])e(ink,x,-8,1,1.65,null);e(ink,0,-4,.7,1.2,null)}],
 ['egg','Fried Egg',100,({p,e})=>{p(white,'M-11 -3 Q-12 -10 -6 -11 Q-4 -15 1 -12 Q8 -14 8 -8 Q14 -5 9 -2 Q4 2 -1 -1 Q-9 2 -11 -3Z');e(gold,0,-7,4.5);e(cream,-1,-8,1.4,1.4,null)}],
 ['sushi','Sushi Roll',150,({p,e,l})=>{p(dark,'M-7 -10 H7 V-1 H-7Z');e(white,0,-10,7,3);p(orange,'M-3 -12 H3 V-9 H-3Z');e(green,1,-10,1.1);l('M-4 -6 H4',green,1)}],
 ]);
 group('Fantasy',[
 ['knight','Knight',175,({p,l})=>{p(gray,'M-8 -8 L-5 -15 H5 L8 -8 V3 L0 6 L-8 3Z');p(dark,'M-6 -5 H6 V-1 H-6Z');l('M0 -14 V-7 M-4 1 H4 M-4 3 H4',white,1)}],
 ['samurai','Samurai',240,({p,l,e})=>{p(dark,'M-8 -3 L-7 -10 L-4 -13 H4 L7 -10 L8 -3 L12 1 H-12Z');p(red,'M-6 -8 H6 V-3 H-6Z');p(gold,'M-1 -12 L-7 -17 L-2 -10 L0 -7 L2 -10 L7 -17 L1 -12Z');l('M-8 -3 H8',gold,1.2)}],
 ['jester','Jester',175,({p,e,band})=>{p(red,'M-7 -2 L-13 -13 Q-7 -17 0 -9 L0 -2Z');p(purple,'M0 -2 L0 -9 Q7 -17 13 -13 L7 -2Z');p(gold,'M-3 -6 L0 -18 L3 -6Z');for(const [x,y] of [[-13,-13],[0,-18],[13,-13]])e(gold,x,y,1.75);band(gold)}],
 ['halo','Halo',200,({e,l})=>{e(gold,0,-13,10,2.6);e(white,0,-13,6.5,1.25);l('M-10 -18 V-15 M-11 -16 H-8 M9 -19 V-16 M8 -17 H11',gold,1.05)}],
 ['devil','Devil Horns',125,({p,l})=>{p(red,'M-6 -4 Q-11 -8 -8 -16 Q-7 -10 -2 -8Z M6 -4 Q11 -8 8 -16 Q7 -10 2 -8Z');l('M-6 -6 Q0 -10 6 -6',red,1.7)}],
 ['mushroom','Mushroom',150,({p,e})=>{p(cream,'M-4 -10 H4 L5 -1 H-5Z');p(red,'M-13 -8 Q-10 -19 0 -20 Q10 -19 13 -8 Q0 -4 -13 -8Z');e(white,-6,-12,2.2);e(white,3,-15,2.8);e(white,7,-10,1.5)}],
 ['witch','Witch',135,({p,l,e})=>{p(dark,'M-7 -3 L-1 -19 L5 -14 L3 -10 L7 -3Z');p(dark,'M-13 -2 H13 L9 1 H-9Z');p(purple,'M-6 -6 H6 V-3 H-6Z');e(gold,0,-4.5,1.8)}],
 ['dragon','Dragon',300,({p,e,dome})=>{dome(green);p(cream,'M-6 -9 L-10 -17 L-2 -11 M6 -9 L10 -17 L2 -11');p(green,'M-13 -7 L-7 -11 L-6 -3Z M13 -7 L7 -11 L6 -3Z');p(orange,'M0 -10 L-2 -15 L0 -14 L2 -15Z');e(red,-3,-6,1.3);e(red,3,-6,1.3)}],
 ['unicorn','Unicorn',300,({p,e,dome,l})=>{dome(white);p(white,'M-7 -8 L-7 -15 L-2 -10 M7 -8 L7 -15 L2 -10');p(gold,'M-2 -10 L0 -23 L3 -10Z');l('M-1 -15 L2 -14 M-1 -18 L1 -17',orange,.7);p(pink,'M4 -10 Q11 -8 7 -1 L3 -2Z');e(teal,-3,-6,1.1)}],
 ['crystal','Crystal Crown',350,({p,l})=>{p('#8bf5ff','M-8 -2 L-11 -12 L-6 -16 L-3 -9 L0 -23 L4 -10 L8 -15 L11 -10 L8 -2Z');l('M0 -23 L0 -3 M-6 -16 L-4 -3 M8 -15 L5 -3',blue,1);p(purple,'M-8 -4 H8 V-1 H-8Z')}],
 ['pirate','Pirate',145,({p,e,l})=>{p(dark,'M-12 -4 L-9 -11 L-4 -8 Q0 -14 4 -8 L9 -11 L12 -4 Q0 2 -12 -4Z');e(white,0,-7,2.6);e(ink,-1,-7,.55);e(ink,1,-7,.55);l('M-3 -4 L3 -2 M3 -4 L-3 -2',white,.7);l('M-9 -4 H9',red)}],
 ['pharaoh','Pharaoh',220,({p,l})=>{p(gold,'M-6 -3 Q-7 -14 0 -15 Q7 -14 6 -3 L10 4 H5 L2 -4 H-2 L-5 4 H-10Z');l('M-6 -10 H6 M-7 -6 H7 M-7 -2 L-9 1 M7 -2 L9 1',blue,1.4);p(red,'M-1 -12 L0 -17 L1 -12 L0 -9Z')}],
 ]);
 group('Absurd & iconic',[
 ['cone','Traffic Cone',110,({p})=>{p(orange,'M-2.8 -18 H2.8 L7 -2 H-7Z');p(white,'M-4.5 -12 H4.5 L5.8 -7 H-5.8Z');p(orange,'M-10 -2 H10 V1 H-10Z')}],
 ['traffic','Traffic Light',175,({p,e})=>{p(dark,'M-5 -20 H5 V-1 H-5Z');e(red,0,-16,2.1);e(gold,0,-10.5,2.1);e(green,0,-5,2.1)}],
 ['tv','Tiny TV',200,({p,e,l})=>{p(dark,'M-10 -14 H10 V0 H-10Z');p(teal,'M-8 -12 H5 V-2 H-8Z');e(gold,7.5,-9,1);e(gray,7.5,-5,1);l('M-3 -14 L-6 -20 M-3 -14 L3 -19');l('M-6 -9 H3 M-6 -5 H3',white,.65)}],
 ['ufo','UFO',250,({p,e})=>{e(gray,0,-4,15,3.8);p(teal,'M-7 -6 Q-7 -16 0 -16 Q7 -16 7 -6Z');e(blue,0,-8,3.9,2);for(let x of [-10,-5,0,5,10])e(gold,x,-3,1.05);p(dark,'M-4 -1 H4 V1 H-4Z')}],
 ['dish','Satellite Dish',180,({p,l,e})=>{p(gray,'M-5 -2 L-3 -7 H3 L5 -2Z');p(white,'M-10 -14 Q0 -5 10 -14 Q10 -1 0 -5 Q-10 -1 -10 -14Z');l('M0 -7 L5 -17',dark,1.2);e(red,5,-17,1.5)}],
 ['box','Cardboard Box',80,({p,l,e})=>{p('#bb8750','M-9 -12 H9 V1 H-9Z');p('#e4b985','M-9 -12 L-5 -16 H5 L9 -12Z');p(cream,'M-1 -16 H1 V-9 H-1Z',null);e(ink,-3,-5,1.4);e(ink,3,-5,1.4);l('M-2 -1 H2',brown)}],
 ['plantpot','Flower Pot',100,({p,l,e})=>{p(brown,'M-7 -8 H7 L5 0 H-5Z');p(orange,'M-8 -9 H8 V-6 H-8Z');l('M0 -9 V-20',green,2);e(green,-3,-16,3,1.6);e(green,3,-18,3,1.6);e(pink,0,-21,3);e(gold,0,-21,1.3)}],
 ['rubberduck','Rubber Duck',140,({e,p})=>{e(gold,-2,-6,8,4.7);e(gold,4,-12,4.7);p(orange,'M8 -12 L13 -10 L8 -8Z');e(ink,5,-13,.8);e(cream,-3,-7,3,1.7,null)}],
 ['propeller','Propeller Beanie',80,({dome,p,l,e})=>{dome(red);p(blue,'M0 -11 Q8 -11 7 -2 H0Z');l('M0 -11 V-15',ink,1.5);e(gold,-5,-15,5,1.8);e(gold,5,-15,5,1.8);e(cream,0,-15,1.5)}],
 ['umbrella','Umbrella',155,({p,l})=>{l('M0 -3 V-15',dark,1.5);p(red,'M-14 -12 Q0 -25 14 -12 Q9 -15 5 -12 Q0 -15 -5 -12 Q-9 -15 -14 -12Z');p(white,'M-5 -12 Q-3 -19 0 -20 Q3 -19 5 -12 Q0 -15 -5 -12Z');l('M0 -20 V-22',ink)}],
 ['bulb','Light Bulb',150,({e,p,l})=>{e(gold,0,-13,6.5,8);p(gray,'M-3.2 -6 H3.2 V-1 H-3.2Z');l('M-3 -4 H3 M-2 -2 H2',dark);l('M-2 -9 L-2 -15 L2 -15 L2 -9',orange);l('M-11 -14 H-8 M8 -14 H11 M0 -24 V-22',gold,1.4)}],
 ['clock','Alarm Clock',155,({e,l,p})=>{e(red,0,-10,8.5);e(white,0,-10,6.5);e(red,-6,-17,3,2);e(red,6,-17,3,2);l('M0 -15 V-10 L3 -7',dark,1.5);p(dark,'M-5 -3 L-7 0 H-3 M5 -3 L7 0 H3')}],
 ]);
 group('Nature',[
 ['cactus','Cactus',120,({p,l,e})=>{p(green,'M-3 -1 V-16 Q0 -21 3 -16 V-10 H6 V-15 Q8 -17 9 -15 V-8 L3 -6 V-1Z M-3 -8 L-8 -9 V-13 Q-8 -16 -6 -14 L-6 -11 H-3Z');l('M0 -17 V-3 M7 -13 V-8','#40863e');e(pink,0,-19,2)}],
 ['leaf','Sprout',60,({p,l})=>{l('M0 -2 V-13',green,2);p(green,'M0 -10 Q-11 -9 -9 -18 Q-2 -18 0 -10Z');p(teal,'M0 -13 Q1 -23 10 -21 Q11 -14 0 -13Z');l('M-7 -16 L0 -10 M8 -19 L0 -13',dark,.65)}],
 ['sunflower','Sunflower',125,({e,p,l})=>{l('M0 -2 V-12',green,2);for(let i=0;i<9;i++){let a=i*Math.PI*2/9;e(gold,Math.cos(a)*5,-14+Math.sin(a)*5,3)}e(brown,0,-14,4.3);e(cream,-1,-15,.7,.7,null)}],
 ['bonsai','Bonsai',200,({p,e,l})=>{p(brown,'M-8 -4 H8 L6 0 H-6Z');l('M0 -5 Q-4 -11 1 -14 L2 -17 M0 -12 L-6 -16 M0 -11 L6 -13',brown,2);e(green,-6,-16,5,3);e(green,2,-18,6,3);e('#4ba34d',6,-13,5,3)}],
 ['shell','Seashell',125,({p,l})=>{p(pink,'M0 -1 Q-13 -3 -11 -10 Q-9 -14 -6 -12 Q-5 -16 -2 -13 Q0 -17 2 -13 Q5 -16 6 -12 Q11 -14 11 -9 Q13 -3 0 -1Z');l('M0 -2 L-8 -10 M0 -2 L-4 -12 M0 -2 V-14 M0 -2 L4 -12 M0 -2 L8 -10',white,.85)}],
 ['cloud','Cloud',110,({p,e,l})=>{e(white,-7,-6,4.5);e(white,0,-10,6.5);e(white,7,-6,4.5);p(white,'M-11 -7 Q0 -8 11 -7 V-2 H-11Z');l('M-8 -1 H8',blue,1.2)}],
 ['rainbow','Rainbow',220,({p,l,e})=>{p(null,'M-10 -2 A10 10 0 0 1 10 -2',red,4);p(null,'M-7.5 -2 A7.5 7.5 0 0 1 7.5 -2',gold,3);p(null,'M-5 -2 A5 5 0 0 1 5 -2',teal,2.7);e(white,-9,-2,3);e(white,9,-2,3)}],
 ]);
 group('Formal',[
 ['tiara','Tiara',250,({p,e,l})=>{p(gray,'M-9 -2 L-8 -9 L-4 -5 L0 -14 L4 -5 L8 -9 L9 -2Z');e(pink,0,-8,1.9,2.7);e(blue,-5,-5,1.2);e(blue,5,-5,1.2);l('M-7 -2 H7',white,1.2)}],
 ['fez','Fez',75,({p,l,e})=>{p(red,'M-6 -1 L-5 -13 H5 L6 -1Z');l('M0 -13 Q9 -15 10 -7 V-3',dark,1.4);e(dark,10,-3,1.3,2.4)}],
 ['bowler','Bowler',65,({dome,e,l})=>{dome(dark);e(dark,0,-2,10,2.3);l('M-6 -4 H6',gray,1.5)}],
 ['graduate','Graduation Cap',100,({p,l,e})=>{p(dark,'M-6 -8 H6 V-2 H-6Z');p(dark,'M-13 -11 L0 -16 L13 -11 L0 -6Z');l('M0 -11 L10 -11 V-4',gold,1.2);e(gold,10,-4,1.3,2)}],
 ]);
 function draw(c,id,face=1){const artist=artists.get(id);if(!artist)return false;c.save();c.lineJoin=c.lineCap='round';c.scale(face<0?-1:1,1);artist(art(c));c.restore();return true}
 return {items:list,draw};
})();
if(typeof module!=='undefined')module.exports=SkateHatCandidates;
