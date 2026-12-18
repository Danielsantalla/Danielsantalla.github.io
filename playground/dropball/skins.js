'use strict';
// Artwork in a 20 × 20 disc. Each group has its own palette and silhouettes.
const DROP_ART=[
 ['panda','Panda','#fff','#111','M-8-4l5-3 2 5-4 4z M8-4L3-7 1-2 5 2z M-2 3h4L0 6z'],
 ['cat','Cat','#ffbf47','#111','M-8-6l5 2-4 1zM8-6L3-4l4 1z M-6-2h2v4h-2z M4-2h2v4H4zM-2 1h4L0 4zM-9 3l6 1-6 1zM9 3L3 4l6 1z'],
 ['fox','Fox','#f75427','#fff','M-10-6L0 4 10-6 9 8H-9z','#111','M-3 3h6L0 7zM-7-3h3v2h-3zM4-3h3v2H4z'],
 ['frog','Frog','#9ae550','#152700','M-6-5h3v4h-3zM3-5h3v4H3zM-7 1Q0 6 7 1Q0 11-7 1'],
 ['bee','Bumble','#ffcf24','#111','M-6-10h4v20h-4zM2-10h4v20H2z'],
 ['penguin','Penguin','#111','#fff','M-7 9Q-8-9 0-3Q8-9 7 9z','#ffae12','M-4 0H4L0 4z'],
 ['owl','Owl','#6a3c29','#ffdb7e','M-9-5L0-3 9-5Q7 7 0 2Q-7 7-9-5M-2 4H2L0 8z','#111','M-6-2h3v3h-3zM3-2h3v3H3z'],
 ['berry','Berry','#ef234d','#fff','M-6-1h2v2h-2zM-1-1h2v2h-2zM4-1h2v2H4zM-4 3h2v2h-2zM2 3h2v2H2z','#217537','M-8-10H8L6-3 2-5 0-2-2-5-6-3z'],
 ['lime','Lime','#9adb28','#fff','M-1-9h2V9h-2zM-9-1H9v2H-9zM-7-6l1-1L7 6 6 7zM-7 6L6-7l1 1L-6 7z'],
 ['cherry','Cherries','#ffe1f3','#e51b33','M-8 3a4 4 0 1 0 8 0a4 4 0 1 0-8 0M1 2a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0','#14682b','M-5 0L1-8 6-1 4 0 1-5-3 1z'],
 ['donut','Donut','#cd742d','#ff90c4','M-10 2V-10H10V1Q6 7 3 2Q0 7-4 3Q-7 8-10 2','#fff','M-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0'],
 ['egg','Egg','#fff','#ffb20a','M-5 1a5 5 0 1 0 10 0a5 5 0 1 0-10 0'],
 ['sushi','Maki','#111','#fff','M-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0','#ff673c','M-4-4H4V1H0V4H-4Z'],
 ['mint','Mint','#fff','#e9212d','M0 0L-4-10H2zM0 0L10-4V2zM0 0L4 10H-2zM0 0L-10 4V-2z'],
 ['bolt','Voltage','#24205c','#fff232','M2-9L-7 2H-1L-3 9 7-3H1z'],
 ['drop','Raindrop','#7fdcff','#1248c3','M0-8Q-12 6 0 7Q12 6 0-8'],
 ['fire','Ember','#ff4321','#ffe844','M-6 6Q-9 1-4-4L-3 0 1-9Q11 6 0 8Z'],
 ['leaf','Sprout','#163e2c','#adfa64','M0 7Q-2-3 7-6Q8 3 1 4V8zM-1 3Q-9 1-7-5Q0-5-1 3'],
 ['peak','Alpine','#9bdcf9','#141924','M-10 7L-1-7 4 0 6-3 10 7z','#fff','M-5-1L-1-7 3-1 0-2-1 0-3-2z'],
 ['wave','Tide','#1648c8','#fff','M-10 4Q-6 5-3-2Q2-11 8-3Q2-4 4 1Q6 5 10 3V6H-10z'],
 ['snow','Frost','#4087bb','#fff','M-1-9H1V9H-1zM-8-4l1-2L8 4 7 6zM-8 4L7-6 8-4-7 6z'],
 ['plus','Plus','#fff','#ee222e','M-2-7h4v5h5v4H2v5h-4V2h-5v-4h5z'],
 ['cross','Cancel','#f83536','#fff','M-7-4l3-3 4 4 4-4 3 3-4 4 4 4-3 3-4-4-4 4-3-3 4-4z'],
 ['pause','Pause','#111','#fff','M-5-5h3v10h-3zM2-5h3v10H2z'],
 ['play','Play','#ff2626','#fff','M-4-6L6 0-4 6z'],
 ['down','Gravity','#111','#ffc623','M-2-7h4v7h5L0 8-7 0h5z'],
 ['equal','Balance','#ffc734','#111','M-6-4H6v3H-6zM-6 1H6v3H-6z'],
 ['check','Check','#45d570','#111','M-8 0l3-3 4 4 6-7 3 3-9 10z'],
 ['redheart','Love','#fff','#ef2140','M0 7L-7 0Q-9-8 0-4Q9-8 7 0z'],
 ['spade','Spade','#eee','#111','M0-8L7 0Q8 6 1 4L3 7H-3L-1 4Q-8 6-7 0z'],
 ['club','Club','#111','#fff','M-4-4a4 4 0 1 0 8 0a4 4 0 1 0-8 0M-8 1a4 4 0 1 0 8 0a4 4 0 1 0-8 0M0 1a4 4 0 1 0 8 0a4 4 0 1 0-8 0M-3 7L0 0 3 7Z'],
 ['ruby','Ruby','#ffe5d0','#e41a33','M0-8L6 0 0 8-6 0z'],
 ['ace','Ace','#f5eacc','#111','M-7 6L-2-7H2L7 6H3L2 3H-2L-3 6Z','#f5eacc','M-1 0L0-4 1 0Z'],
 ['joker','Jester','#9113b4','#f8cd2d','M-8-8H0V0H-8zM0 0H10V10H0z'],
 ['chip','Casino','#ed3131','#fff','M-3-10H3V-6H-3zM-3 6H3V10H-3zM-10-3H-6V3H-10zM6-3H10V3H6zM-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0'],
 ['retro','Pixel','#1b173a','#69f7ff','M-7-4H-4V-7H4V-4H7V4H4V7H-4V4H-7z','#1b173a','M-4-2H-1V1H-4zM1-2H4V1H1z'],
 ['headset','Stereo','#fb772d','#111','M-8 0Q0-16 8 0V5H3V-1H5Q0-10-5-1H-3V5H-8Z'],
 ['note','Beat','#162e3c','#ff75d9','M-2-6L6-8V-3L1-2V4Q-3 10-7 4Q-8 0-2 0z'],
 ['bars','Mixer','#191919','#40f18e','M-7-2H-4V4H-7zM-2-7H1V6H-2zM3-4H6V3H3z'],
 ['cursor','Cursor','#fff','#111','M-6-8L7 0 2 1 5 6 1 8-2 3-6 6Z'],
 ['disk','Save','#32335f','#fff','M-5-8H4V-3H-5zM-6 0H6V7H-6Z','#32335f','M-4 2H4V4H-4z'],
 ['signal','Signal','#111','#fff','M-9-2Q0-12 9-2L7 0Q0-7-7 0zM-5 2Q0-4 5 2L3 4Q0 1-3 4zM-2 5H2V8H-2z']
];
// Seven geometric prints with four custom colourways each.
const PRINTS=[
 ['pinwheel','M0 0Q-8-5-4-10H2Q-3-6 0 0',4],
 ['orbit','M-1-10H1V-5H-1zM-3-4H3L0 0z',6],
 ['lotus','M0 0Q-5-6 0-9Q5-6 0 0',7],
 ['burst','M0 1L-2-10 2-10z',9],
 ['gear','M-3-7H-1V-10H1V-7H3L2-4H-2z',6],
 ['prism','M0 0L-5-8 5-8z',3],
 ['petal','M0-1L-3-5 0-9 3-5z',5]
];
const PALETTES=[
 ['#fff','#101010','#e8212e','Ink'],
 ['#192e4e','#81edff','#ffffff','Ice'],
 ['#520e4d','#ff6e5c','#ffcb31','Solar'],
 ['#18161e','#ffcd40','#fff8dc','Gold']
];
const EXTRA_SKINS=DROP_ART.map(([id,name],i)=>[id,name,[60,80,120,150,200,250][Math.floor(i/7)]]);
for(const [id] of PRINTS)PALETTES.forEach((p,i)=>EXTRA_SKINS.push([id+i,p[3]+' '+id,[150,250,400,500][i]]));
const skinPaths=new Map();
function drawExtraSkin(c,id,r){
 const type=DROP_ART.find(s=>s[0]===id),print=PRINTS.find(s=>s[0]===id.slice(0,-1));
 if(!type&&!print)return false;
 const [bg,ink,accent]=type?type.slice(2,5):PALETTES[Number(id.at(-1))];
 c.save();c.scale(r/10,r/10);c.fillStyle=bg;c.fillRect(-10,-10,20,20);
 function paint(d,fill){
   if(!skinPaths.has(d))skinPaths.set(d,new Path2D(d));
   c.fillStyle=fill;c.fill(skinPaths.get(d));
 }
 if(type){paint(type[4],ink);if(type[6])paint(type[6],type[5]);}
 else{
   for(let i=0;i<print[2];i++){paint(print[1],ink);c.rotate(2*Math.PI/print[2]);}
   c.fillStyle=accent;c.beginPath();c.arc(0,0,2.5,0,Math.PI*2);c.fill();
 }
 c.restore();return true;
}
