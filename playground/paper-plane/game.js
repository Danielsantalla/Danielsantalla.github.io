/* Paper Plane — port from the supplied Pocket gizmo.tsx.
   Original simulation, procedural patterns, canvas art and synthesized audio.
   Browser DOM replaces React UI; the logical playfield is 375 units wide. */
'use strict';
const WORLD_WIDTH=375, WALL_INSET=WORLD_WIDTH*0.0747, VIEW_WIDTH=WORLD_WIDTH-2*WALL_INSET, VIEW_HEIGHT=VIEW_WIDTH*16/9;
const SOUND_ON=true, TRAIL_ON=true, MAX_SPEED=190, MIN_VY=26, REPEAT_MS=110, SUBSTEP=6, TRANSITION_CLEARANCE=180, BEST_KEY='glide-best';
// The ready screen scrolls only the background; the actual run starts on input.
const BG_SPACING=24,IDLE_SCROLL_SPEED=75,START_SPEED_RAMP=.55,START_CLEARANCE=118;
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const easeOutCubic=t=>1-Math.pow(1-t,3);
function mulberry32(seed){let a=seed>>>0;return()=>{a|=0;a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
function formatScore(n){return n<1000?String(n).padStart(3,'0'):String(n);}
function loadBest(){try{const v=window.localStorage.getItem(BEST_KEY);const n=v?parseInt(v,10):0;return Number.isFinite(n)&&n>0?n:0;}catch{return 0;}}

/* Collection art: flat fills, clipped accents, uninterrupted topmost outline. */
const SKINS=[
['classic','Classic',0,'#111','#fff','M24 40L5 13L18 6L24 10L30 6L43 13Z','M24 10V40'],
['dart','Dart',35,'#EC4848','#FFB5AE','M24 43L10 5L24 13L38 5Z','M24 13V43'],
['sky','Sky',40,'#64B9F5','#DDF3FF','M24 38L3 12L17 9L24 14L31 9L45 12Z','M3 12L24 14L45 12M24 14V38'],
['postit','Post-it',40,'#F8D54B','#FFF1A0','M24 40L6 8L24 3L42 8Z','M6 8L24 17L42 8M24 17V40'],
['mint','Mint',45,'#8DDD89','#D9F7C9','M24 39L5 20L10 8L24 13L38 8L43 20Z','M10 8L24 22L38 8M24 22V39'],
['violet','Violet',50,'#A17AE9','#DAC7FF','M24 41L8 19L14 6L24 12L34 6L40 19Z','M14 6L24 24L34 6M24 24V41'],
['sunset','Sunset',60,'#F48B39','#FFCF57','M24 41L3 9L17 15L24 5L31 15L45 9Z','M3 9L24 24L45 9M24 5V41'],
['neon','Neon',75,'#222','#79F5A0','M24 43L4 15L17 4L24 10L31 4L44 15Z','M4 15L24 25L44 15M24 10V43'],
['pixel','Pixel',85,'#9B81F0','#D8CBFF','M20 41H28V33H36V25H44V9H32V17H16V9H4V25H12V33H20Z','M24 17V41'],
['ink','Ink',90,'#171717','#fff','M24 43L3 16L9 13L8 5L19 9L24 3L29 9L40 5L39 13L45 16Z','M24 3V43M9 13L24 27L39 13'],
['jet','Jet',110,'#58A9EE','#D9F5FF','M21 4H27L29 17L44 10V17L30 29L29 36Q24 49 19 36L18 29L4 17V10L19 17Z','M20 29Q24 24 28 29L26 36H22Z'],
['arrow','Arrow',65,'#F2534D','#F9A39A','M24 45L3 24H15V4H33V24H45Z','M24 8H28V28H34L24 38Z'],
['ufo','UFO',150,'#A6DF57','#C2E7FC','M12 15Q12 3 24 3Q36 3 36 15Q46 19 46 26Q46 35 24 39Q2 35 2 26Q2 19 12 15Z','M12 15Q12 3 24 3Q36 3 36 15Q24 21 12 15Z'],
['rocket','Rocket',175,'#fff','#ED4942','M24 45Q12 35 15 21L6 5L17 10Q24 1 31 10L42 5L33 21Q36 35 24 45Z','M15 21L6 5L17 10ZM33 21L42 5L31 10ZM17 34Q24 38 31 34L24 45Z'],
['pencil','Pencil',70,'#F9CB42','#F2A1AB','M15 4H33V33L24 46L15 33Z','M15 4H33V12H15Z'],
['hammer','Hammer',100,'#9BA7AF','#A16C45','M19 3H29V25H44V42H4V25H19Z','M19 3H29V25H19Z'],
['fishbone','Fishbone',125,'#fff','#222','M24 46L13 35L21 27L8 20L21 19L9 10L21 11L17 3L24 7L31 3L27 11L39 10L27 19L40 20L27 27L35 35Z','M24 31A3 3 0 1 1 24 37A3 3 0 1 1 24 31Z'],
["glider","Glider",45,"#F8F5EA","#D5D2C8","M24 41L3 8L24 14L45 8L31 29Z",[["M3 8L24 14L24 41Z","#DDDAD1","none",0],["M24 14L31 29L45 8","none","#111",1.6],["M24 14V41","none","#111",1.6]]],
["airmail","Airmail",60,"#FFF9EE","#E64D4D","M24 43L4 11L24 5L44 11Z",[["M5 11L24 20L43 11","none","#111",1.8],["M24 20V43","none","#111",1.6],["M7 16L12 23M13 26L18 33","none","#E64D4D",3.5],["M41 16L36 23M35 26L30 33","none","#4B91D8",3.5],["M21 9H28V14H21Z","#4B91D8","none",0]]],
["stealth","Stealth",95,"#303238","#A0A4AC","M24 43L17 32L5 24L3 9L18 16L24 3L30 16L45 9L43 24L31 32Z",[["M24 3L30 23L45 9L43 24L31 32L24 43Z","#50535B","none",0],["M18 16L24 31L30 16M24 3V43","none","#A0A4AC",1.7],["M11 19L16 22M32 22L37 19","none","#FFF",1.8]]],
["manta","Manta",125,"#67BFC1","#D5F1EB","M24 45L20 33Q9 33 3 19L3 7Q14 9 24 16Q34 9 45 7L45 19Q39 33 28 33Z",[["M3 7Q14 9 24 16Q34 9 45 7L36 23Q24 17 12 23Z","#D5F1EB","none",0],["M24 16V45","none","#111",1.5],["M17 27h1M30 27h1","none","#111",2.6]]],
["bat","Bat",120,"#34313D","#BCA4E8","M24 44L19 32Q13 24 8 29L2 7L15 14L19 6L24 11L29 6L33 14L46 7L40 29Q35 24 29 32Z",[["M2 7L19 24L15 14M46 7L29 24L33 14","none","#BCA4E8",1.8],["M19 6L24 11L29 6L29 32L24 44L19 32Z","#4C465C","none",0],["M20 28h1M27 28h1","none","#FFF",2.4]]],
["leaf","Leaf",55,"#79C778","#E0F3A8","M24 44Q5 31 9 13Q14 5 24 3Q34 5 39 13Q43 31 24 44Z",[["M24 3Q34 5 39 13Q43 31 24 44Z","#A8DB85","none",0],["M24 5V44M24 16L14 10M24 24L11 18M24 32L14 28M24 16L34 10M24 24L37 18M24 32L34 28","none","#355F3C",1.6]]],
["bee","Bee",85,"#FFD34F","#F9F9F4","M24 44L15 34L13 27Q2 28 2 17Q2 7 13 10L17 15Q24 3 31 15L35 10Q46 7 46 17Q46 28 35 27L33 34Z",[["M13 27Q2 28 2 17Q2 7 13 10L17 15L16 26Z","#E9F6F5","#111",1.7],["M35 27Q46 28 46 17Q46 7 35 10L31 15L32 26Z","#E9F6F5","#111",1.7],["M17 15Q24 3 31 15L33 20H15Z","#222","none",0],["M14 26H34L33 31H15Z","#222","none",0],["M20 40L24 44L28 40Z","#222","none",0],["M20 35h1M27 35h1","none","#111",2.4]]],
["butterfly","Flutter",100,"#F28CB5","#F9D0E3","M24 43L19 33Q5 38 4 24L9 19Q-1 8 8 5Q17 2 24 17Q31 2 40 5Q49 8 39 19L44 24Q43 38 29 33Z",[["M8 5Q17 2 24 17L19 27L9 19Q-1 8 8 5ZM40 5Q31 2 24 17L29 27L39 19Q49 8 40 5Z","#F9D0E3","#111",1.6],["M24 17L29 33L24 43L19 33Z","#34313D","none",0],["M10 28L15 25M38 28L33 25","none","#FFF",2.7]]],
["paperboat","Paper Boat",70,"#E8ECF2","#A3BCE0","M24 44L5 27L2 15L16 18L24 4L32 18L46 15L43 27Z",[["M16 18L24 4L32 18Z","#FFF","#111",1.7],["M2 15L24 29L46 15L43 27L24 44L5 27Z","#A3BCE0","#111",1.7],["M24 29V44M5 27L24 35L43 27","none","#111",1.5]]],
["comet","Comet",160,"#F49440","#FFE083","M24 44Q11 40 11 28L4 5L17 13L24 2L31 13L44 5L37 28Q37 40 24 44Z",[["M4 5L19 24L24 2L29 24L44 5L37 28H11Z","#FFE083","none",0],["M24 20A11 11 0 1 1 24 42A11 11 0 1 1 24 20Z","#F8BA67","#111",1.8],["M20 27A2.4 2.4 0 1 1 20 31.8A2.4 2.4 0 1 1 20 27Z","#C76B36","none",0],["M28 33h1","none","#C76B36",2.8]]],
["shuriken","Shuriken",135,"#B9C4CA","#EAF0F2","M24 44L18 31L4 35L12 24L4 9L19 15L24 3L30 16L44 9L36 24L44 35L30 31Z",[["M24 3L24 24L4 9L19 15ZM44 9L24 24L44 35L36 24ZM24 44L24 24L4 35L18 31Z","#EAF0F2","none",0],["M24 3V44M4 9L44 35M44 9L4 35","none","#65737B",1.4],["M24 19A5 5 0 1 1 24 29A5 5 0 1 1 24 19Z","#FFF","#111",1.8]]],
["dragon","Dragon",200,"#6AAE76","#E9CA67","M24 45L17 35L13 24L3 29L6 9L16 15L19 5L24 11L29 5L32 15L42 9L45 29L35 24L31 35Z",[["M6 9L16 15L17 32L3 29ZM42 9L32 15L31 32L45 29Z","#A1D59E","#111",1.6],["M19 5L24 11L29 5L28 18H20Z","#E9CA67","none",0],["M17 23L24 28L31 23M19 32L24 37L29 32","none","#355F3C",1.6],["M20 37h1M27 37h1","none","#111",2.4]]],
["fold","Fold",35,"#fff","#fff","M24 44L5 8L24 14L43 8Z",[["M24 14L43 8L24 44Z","#D9D9D9","none",0],["M24 14V44","none","#111",1.7]]],
["blueprint","Blueprint",55,"#3675C3","#fff","M24 44L3 12L16 4L24 12L32 4L45 12Z",[["M3 12L24 23L45 12M24 12V44","none","#EAF6FF",1.8],["M12 12L18 15M30 15L36 12M18 29L24 34L30 29","none","#9BCEF5",1.5]]],
["duotone","Duotone",50,"#F07C6F","#fff","M24 43L4 15L17 5L24 12L31 5L44 15Z",[["M24 12L31 5L44 15L24 43Z","#6BC6C2","none",0],["M4 15L24 25L44 15M24 12V43","none","#111",1.7]]],
["concorde","Concorde",100,"#F7F7F2","#fff","M24 46L18 34L3 16L5 9L20 17L21 3H27L28 17L43 9L45 16L30 34Z",[["M21 3H27L30 34L24 46L18 34Z","#D0D8E3","none",0],["M24 18V35","none","#D94444",3],["M21 35L24 40L27 35Z","#222","none",0]]],
["propeller","Propeller",90,"#7FA8DA","#fff","M24 44L18 33L17 25L3 19V10L18 14L20 5H28L30 14L45 10V19L31 25L30 33Z",[["M20 5H28L30 33L24 44L18 33Z","#E3EDF7","none",0],["M10 18L17 20M31 20L38 18","none","#E8F4FF",2],["M21 26H27V34H21Z","#263C55","none",0],["M14 39H34","none","#111",2.8]]],
["swept","Sweep",105,"#C3CCCF","#fff","M24 45L17 32L3 25L4 4L19 19L24 10L29 19L44 4L45 25L31 32Z",[["M24 10L29 19L44 4L45 25L31 32L24 45Z","#EAF0F1","none",0],["M24 10V45M4 4L17 32M44 4L31 32","none","#111",1.7],["M21 20H27L24 30Z","#4B6372","none",0]]],
["kite","Kite",65,"#FFCC55","#fff","M24 45L4 20L24 3L44 20Z",[["M24 3L44 20L24 45Z","#F18468","none",0],["M24 3V45M4 20L44 20","none","#111",1.7],["M24 3L18 9L24 12L30 9Z","#FFF0BA","none",0]]],
["newsprint","Newsprint",45,"#E9E6DC","#fff","M24 43L4 10L19 5L24 12L29 5L44 10Z",[["M24 12V43","none","#111",1.7],["M12 11L19 15M13 16L19 20M16 23L20 26M29 15L36 11M29 20L35 16M28 26L32 23","none","#555",1.5],["M29 28L34 24L29 35Z","#999","none",0]]],
["penguin","Penguin",85,"#30343A","#fff","M24 44Q10 44 10 29L3 15L8 11L15 19Q15 4 24 4Q33 4 33 19L40 11L45 15L38 29Q38 44 24 44Z",[["M24 14Q34 14 34 31Q34 40 24 41Q14 40 14 31Q14 14 24 14Z","#FFF","none",0],["M18.2 30a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0","#111","none",0],["M26.2 30a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0","#111","none",0],["M20 35H28L24 39Z","#F3A244","none",0]]],
["owl","Owl",110,"#B08364","#fff","M24 43Q7 43 7 25L4 8L16 13Q24 7 32 13L44 8L41 25Q41 43 24 43Z",[["M8 25Q24 15 40 25L38 38Q24 46 10 38Z","#EBD5A6","none",0],["M11 29a6 6 0 1 0 12 0a6 6 0 1 0 -12 0","#FFF4D6","none",0],["M25 29a6 6 0 1 0 12 0a6 6 0 1 0 -12 0","#FFF4D6","none",0],["M14.6 30a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0","#111","none",0],["M28.6 30a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0","#111","none",0],["M21 35H27L24 39Z","#D28D3A","none",0]]],
["ladybug","Ladybug",75,"#E95152","#fff","M24 44Q7 44 6 25Q5 9 24 5Q43 9 42 25Q41 44 24 44Z",[["M12 34Q24 28 36 34Q34 44 24 44Q14 44 12 34Z","#222","none",0],["M24 6V32","none","#111",1.7],["M11.5 15a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0","#111","none",0],["M29.5 15a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0","#111","none",0],["M12 25a3 3 0 1 0 6 0a3 3 0 1 0 -6 0","#111","none",0],["M30 25a3 3 0 1 0 6 0a3 3 0 1 0 -6 0","#111","none",0],["M18.8 38a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0 -2.4 0","#FFF","none",0],["M26.8 38a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0 -2.4 0","#FFF","none",0]]],
["dragonfly","Dragonfly",125,"#6CB8B3","#fff","M24 46L19 31L7 36Q1 36 3 27L16 21L4 12Q0 3 9 5L20 12L24 3L28 12L39 5Q48 3 44 12L32 21L45 27Q47 36 41 36L29 31Z",[["M3 8L20 16L16 21L4 12ZM45 8L28 16L32 21L44 12ZM3 29L19 26L19 31L7 36ZM45 29L29 26L29 31L41 36Z","#DDF3EF","none",0],["M24 8V38M20 21H28M21 29H27","none","#111",1.7],["M19.8 36a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0 -2.4 0","#111","none",0],["M25.8 36a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0 -2.4 0","#111","none",0]]],
["shark","Shark",130,"#799BAE","#fff","M24 45Q10 40 10 27L2 13L16 20L18 11L24 3L30 11L32 20L46 13L38 27Q38 40 24 45Z",[["M10 31Q24 38 38 31Q35 42 24 45Q13 42 10 31Z","#E7F1F0","none",0],["M15 32a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","#111","none",0],["M29 32a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","#111","none",0],["M20 40Q24 37 28 40","none","#111",1.7]]],
["maple","Maple",60,"#E48751","#fff","M24 45L19 34L5 32L9 23L2 11L15 14L17 4L24 11L31 4L33 14L46 11L39 23L43 32L29 34Z",[["M24 11L31 4L33 14L46 11L39 23L43 32L29 34L24 45Z","#F3B064","none",0],["M24 11V43M24 27L9 16M24 32L9 30M24 27L39 16M24 32L39 30","none","#875132",1.5]]],
["envelope","Envelope",40,"#FAF7E8","#fff","M24 44L4 28V7H44V28Z",[["M4 7L24 24L44 7Z","#E4DBCA","none",0],["M4 7L24 24L44 7M4 28L16 18M44 28L32 18","none","#111",1.7],["M20 24a4 4 0 1 0 8 0a4 4 0 1 0 -8 0","#E65B55","none",0]]],
["scissors","Scissors",90,"#85C5C6","#fff","M24 44L18 28L5 19Q0 4 11 4Q21 4 20 15L24 20L28 15Q27 4 37 4Q48 4 43 19L30 28Z",[["M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0","#fff","none",0],["M31 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0","#fff","none",0],["M18 22L24 29L30 22L24 44Z","#D6DEE2","none",0],["M24 29V44","none","#111",1.7],["M22 25a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","#111","none",0]]],
["crayon","Crayon",55,"#E95964","#fff","M16 4H32V32L24 45L16 32Z",[["M16 12H32V32H16Z","#F6B1AD","none",0],["M16 15H32M16 29H32","none","#111",1.7],["M16 32H32L24 45Z","#E95964","none",0],["M21 18H27V26H21Z","#E95964","none",0]]],
["eraser","Eraser",45,"#F1A4B3","#fff","M10 8Q10 4 14 4H34Q38 4 38 8V32L24 45L10 32Z",[["M10 23H38V32L24 45L10 32Z","#9EBDE2","none",0],["M10 23H38","none","#111",1.7],["M15 11H33","none","#FFF",2.2]]],
["clothespin","Clothespin",65,"#DCB785","#fff","M24 44L15 37L16 24L8 17L12 4L24 10L36 4L40 17L32 24L33 37Z",[["M24 10L36 4L40 17L32 24L33 37L24 44Z","#EED0A4","none",0],["M24 10V44","none","#111",1.7],["M15 19L33 19M15 23L33 23","none","#646A70",3],["M20 21a4 4 0 1 0 8 0a4 4 0 1 0 -8 0","#BFC6C9","none",0]]],
["paperclip","Paperclip",60,"#BFC9CF","#fff","M24 44Q11 44 11 31V13Q11 4 21 4Q31 4 31 13V29Q31 35 25 35Q19 35 19 29V15H24V29Q26 31 26 29V13Q26 9 21 9Q16 9 16 13V31Q16 39 24 39Q34 39 34 29V9H39V29Q39 44 24 44Z",[["M14 13V31Q14 41 24 41","none","#FFF",1.5],["M36 12V28","none","#FFF",1.4]]],
["paintbrush","Brush",75,"#D4A273","#fff","M16 4H32V22H35V30Q35 39 24 45Q13 39 13 30V22H16Z",[["M13 22H35V29H13Z","#C4CBD0","none",0],["M13 29H35Q35 39 24 45Q13 39 13 29Z","#426C9C","none",0],["M13 22H35M13 29H35","none","#111",1.7],["M19 32L24 42M27 32L24 42","none","#8EC0E8",1.4]]],
["satellite","Satellite",150,"#D6DDE2","#fff","M24 44L15 32V25H3V8H15V14H19V5H29V14H33V8H45V25H33V32Z",[["M3 8H15V25H3ZM33 8H45V25H33Z","#5C91C7","none",0],["M3 14H15M3 20H15M9 8V25M33 14H45M33 20H45M39 8V25","none","#DBF2FF",1.2],["M19 17H29V31H19Z","#A1ABB3","none",0],["M21 36a3 3 0 1 0 6 0a3 3 0 1 0 -6 0","#E9B94E","none",0]]],
["asteroid","Asteroid",100,"#9F9791","#fff","M24 45L10 39L3 26L8 13L18 5L33 4L44 17L43 31L35 40Z",[["M18 5L33 4L44 17L36 23L25 18Z","#BDB3A8","none",0],["M9 24a5 5 0 1 0 10 0a5 5 0 1 0 -10 0","#746D69","none",0],["M26 32a6 6 0 1 0 12 0a6 6 0 1 0 -12 0","#7A726D","none",0],["M27 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0","#8A807B","none",0],["M11 23a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","#BDB3A8","none",0]]],
["moon","Moon",120,"#F4D989","#fff","M24 44Q5 44 5 24Q5 9 20 4Q14 19 27 27Q35 32 43 25Q41 44 24 44Z",[["M10.6 25a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0 -6.8 0","#D9B761","none",0],["M21 36a4 4 0 1 0 8 0a4 4 0 1 0 -8 0","#D9B761","none",0],["M10.4 34a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0","#D9B761","none",0]]],
["star","Star",125,"#F7D25D","#fff","M24 45L16 32L3 34L9 20L3 8L18 10L24 2L30 10L45 8L39 20L45 34L32 32Z",[["M24 2L30 10L45 8L39 20L45 34L32 32L24 45Z","#F3AD43","none",0],["M17.2 27a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0","#111","none",0],["M27.2 27a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0","#111","none",0],["M21 32Q24 35 27 32","none","#111",1.7]]],
["invader","Invader",135,"#8ACC78","#fff","M20 44H28V37H36V30H44V14H36V5H28V12H20V5H12V14H4V30H12V37H20Z",[["M12 20H20V26H12ZM28 20H36V26H28Z","#222","none",0],["M20 32H28V37H20Z","#E1F6C6","none",0]]],
["ghost","Ghost",100,"#F7F7F7","#fff","M24 45Q7 45 7 28V7L15 13L24 5L33 13L41 7V28Q41 45 24 45Z",[["M7 7L15 13L24 5L33 13L41 7V20Q24 14 7 20Z","#D9DDE5","none",0],["M13 31a4 4 0 1 0 8 0a4 4 0 1 0 -8 0","#30343B","none",0],["M27 31a4 4 0 1 0 8 0a4 4 0 1 0 -8 0","#30343B","none",0],["M22 39a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","#30343B","none",0]]],
["robot","Robot",160,"#A8BEC8","#fff","M24 44L12 36V30H5V14H12V7H21V3H27V7H36V14H43V30H36V36Z",[["M13 14H35V29H13Z","#EDF2F3","none",0],["M16 18H21V23H16ZM27 18H32V23H27Z","#333","none",0],["M18 32H30V36H18Z","#596A74","none",0],["M24 3V11","none","#111",1.7]]],
["warp","Warp",200,"#453B65","#fff","M24 45L3 32L11 20L4 5L24 13L44 5L37 20L45 32Z",[["M24 13L37 20L45 32L24 45Z","#7656A1","none",0],["M4 5L24 30L44 5M3 32L24 30L45 32","none","#C9A8FF",2],["M20 30a4 4 0 1 0 8 0a4 4 0 1 0 -8 0","#E7D6FF","none",0]]],
["pizza","Pizza",85,"#F5C75C","#fff","M24 45L4 10Q24 0 44 10Z",[["M4 10Q24 0 44 10L40 17Q24 8 8 17Z","#C68B53","none",0],["M12 21a4 4 0 1 0 8 0a4 4 0 1 0 -8 0","#D9504D","none",0],["M26 22a4 4 0 1 0 8 0a4 4 0 1 0 -8 0","#D9504D","none",0],["M20.5 34a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0","#D9504D","none",0],["M22 19L24 22M31 30L28 33","none","#79A85B",2.2]]],
["icecream","Ice Cream",90,"#D6A570","#fff","M24 45L10 20Q5 19 5 12Q5 3 15 3Q24 0 33 3Q43 3 43 12Q43 19 38 20Z",[["M10 20Q5 19 5 12Q5 3 15 3Q24 0 33 3Q43 3 43 12Q43 19 38 20Z","#F4AEC6","none",0],["M13 22L29 38M20 21L34 30M35 22L19 38M28 21L14 30","none","#A77850",1.4],["M15.3 10a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0","#FFF","none",0],["M27.3 7a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0","#FFF","none",0]]],
["carrot","Carrot",55,"#F39449","#fff","M24 45Q10 32 11 18L3 8L15 10L18 3L24 9L30 3L33 10L45 8L37 18Q38 32 24 45Z",[["M11 18L3 8L15 10L18 3L24 9L30 3L33 10L45 8L37 18Q24 23 11 18Z","#7CBD70","none",0],["M12 25L20 27M36 30L29 32M18 36L24 38","none","#B76C38",1.9]]],
["watermelon","Melon",70,"#83BD6D","#fff","M24 45L3 11Q24 0 45 11Z",[["M24 39L8 13Q24 6 40 13Z","#F17A7F","none",0],["M8 13Q24 6 40 13","none","#E2F3B9",2.2],["M15.6 18a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0","#111","none",0],["M28.6 19a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0","#111","none",0],["M22.6 28a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0","#111","none",0],["M21.6 15a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0","#111","none",0]]],
["toast","Toast",65,"#D79B60","#fff","M24 45L8 36V19Q2 15 5 8Q8 3 24 3Q40 3 43 8Q46 15 40 19V36Z",[["M24 40L13 33V17Q7 12 11 9Q24 4 37 9Q41 12 35 17V33Z","#F6D9A4","none",0],["M19 19H29V29H19Z","#F6C75A","none",0],["M15.4 32a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0","#A77248","none",0],["M29.4 32a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0","#A77248","none",0]]],
["crown","Crown",175,"#F1C555","#fff","M24 45L8 35L3 9L16 18L24 3L32 18L45 9L40 35Z",[["M8 30H40V35L24 45L8 35Z","#F7DE89","none",0],["M8 30H40","none","#111",1.7],["M24 18L29 24L24 29L19 24Z","#E77B72","none",0],["M10 25a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","#EAF3E4","none",0],["M34 25a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","#EAF3E4","none",0]]],
["mask","Mask",145,"#36363E","#fff","M24 44L14 33L4 25L3 7L17 14L24 9L31 14L45 7L44 25L34 33Z",[["M6 19L19 24L18 30L8 26ZM42 19L29 24L30 30L40 26Z","#E8EEF1","none",0],["M24 25L29 34L24 44L19 34Z","#646674","none",0],["M24 9V20","none","#B8BBC5",1.8]]],
["dino","Dino",150,"#85C77A","#fff","M24 44L9 36L7 23L3 15L10 14L10 5L19 12L24 3L29 12L38 5L38 14L45 15L41 23L39 36Z",[["M12 28Q24 18 36 28L35 37L24 44L13 37Z","#CDE7A2","none",0],["M15 31a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","#111","none",0],["M29 31a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","#111","none",0],["M20 38H28","none","#111",1.7]]],
["rubberduck","Duck",110,"#F8D05D","#fff","M24 45Q9 44 8 34L2 24L11 22L13 11Q18 3 27 5Q37 6 38 17L46 23L40 29Q42 43 24 45Z",[["M38 17L46 23L40 29L33 25Z","#F19247","none",0],["M12 31Q24 21 31 33Q24 41 12 31Z","#E9AB3E","none",0],["M28.7 17a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0","#111","none",0],["M8 34Q24 44 40 34","none","#E9AB3E",1.5]]],
["cursor","Cursor",80,"#fff","#fff","M22.58 44L38.27 16.82L26.77 19.53L27.91 4.41L21.13 4L20.25 18.69L9.73 12.61Z",[],"M9.48 4L9.48 37.97L18.79 29.21L25.92 44L32.49 40.71L25.37 26.47L38.52 26.47Z"],
["boomerang","Boomerang",85,"#DDB382","#fff","M24 43L14 31L3 8L10 4L24 25L38 4L45 8L34 31Z",[["M3 8L10 4L16 13L9 17ZM38 4L45 8L39 17L32 13Z","#E76C58","none",0],["M14 31L24 35L34 31","none","#A57149",2]]],
["delta","Delta",95,"#ECEDF0","#fff","M24 45L3 15L12 7L24 12L36 7L45 15Z",[["M24 12L36 7L45 15L24 45Z","#9FB6D5","none",0],["M24 12V45M3 15L24 25L45 15","none","#111",1.7],["M21 29H27L24 36Z","#D95151","none",0]]],
["paraglider","Paraglider",120,"#F5BE60","#fff","M2 12Q24 -2 46 12L39 26L30 30L28 44H20L18 30L9 26Z",[["M2 12Q24 -2 46 12L42 19Q24 8 6 19Z","#EB7560","none",0],["M9 26L20 37M39 26L28 37M24 5V23","none","#111",1.7],["M20 35H28V44H20Z","#59606A","none",0]]],
["paperfan","Paper Fan",65,"#E4A2B6","#fff","M24 45L3 17Q6 5 15 7Q24 0 33 7Q42 5 45 17Z",[["M3 17Q6 5 15 7L24 45Z","#F8DFE5","none",0],["M24 3Q29 3 33 7L24 45Z","#F8DFE5","none",0],["M15 7L24 45M24 3V45M33 7L24 45","none","#111",1.7],["M22 39a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","#111","none",0]]],
["dragonfruit","Pitaya",100,"#E5639A","#fff","M24 45Q10 40 9 30L3 23L11 22L5 9L17 14L19 4L24 10L29 4L31 14L43 9L37 22L45 23L39 30Q38 40 24 45Z",[["M5 9L17 14L19 4L24 10L29 4L31 14L43 9L37 22L31 20L24 15L17 20L11 22Z","#8BC879","none",0],["M24 22Q34 22 34 33Q34 40 24 43Q14 40 14 33Q14 22 24 22Z","#FFF1EF","none",0],["M19 30a1 1 0 1 0 2 0a1 1 0 1 0 -2 0","#111","none",0],["M27 30a1 1 0 1 0 2 0a1 1 0 1 0 -2 0","#111","none",0],["M23 36a1 1 0 1 0 2 0a1 1 0 1 0 -2 0","#111","none",0],["M17.1 35a0.9 0.9 0 1 0 1.8 0a0.9 0.9 0 1 0 -1.8 0","#111","none",0],["M29.1 35a0.9 0.9 0 1 0 1.8 0a0.9 0.9 0 1 0 -1.8 0","#111","none",0]]],
["mushroom","Mushroom",90,"#E6645D","#fff","M24 45Q15 45 16 32H5Q1 32 4 22Q10 5 24 5Q38 5 44 22Q47 32 43 32H32Q33 45 24 45Z",[["M5 28H43L43 32H32Q33 45 24 45Q15 45 16 32H5Z","#F5E4C4","none",0],["M5 32H43","none","#111",1.7],["M11 16a4 4 0 1 0 8 0a4 4 0 1 0 -8 0","#FFF7E9","none",0],["M27 17a5 5 0 1 0 10 0a5 5 0 1 0 -10 0","#FFF7E9","none",0],["M21.5 9a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0","#FFF7E9","none",0]]],
["cactus","Cactus",85,"#78BF8D","#fff","M24 45L15 38V28H9Q3 28 3 22V13H10V19Q10 21 15 21V11Q15 3 24 3Q33 3 33 11V24H36Q38 24 38 20V15H45V24Q45 31 38 31H33V38Z",[["M16 36H32L35 40L24 45L13 40Z","#D89B73","none",0],["M22 8V32M28 11V30","none","#42845F",1.5],["M5 15H9M39 18H43","none","#BCE4A8",1.5]]],
["frog","Frog",110,"#88C876","#fff","M24 45Q6 43 6 27L3 12Q3 4 12 4Q18 4 20 13H28Q30 4 36 4Q45 4 45 12L42 27Q42 43 24 45Z",[["M7 13a5 5 0 1 0 10 0a5 5 0 1 0 -10 0","#F4F1D2","none",0],["M31 13a5 5 0 1 0 10 0a5 5 0 1 0 -10 0","#F4F1D2","none",0],["M10.5 14a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0","#111","none",0],["M32.5 14a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0","#111","none",0],["M10 32Q24 25 38 32Q35 42 24 43Q13 42 10 32Z","#DAE9A1","none",0],["M15 31Q24 37 33 31","none","#111",1.7],["M10 26a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","#EBB1A4","none",0],["M34 26a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","#EBB1A4","none",0]]],
["octopus","Octopus",150,"#BD9ADE","#fff","M24 45Q10 45 10 35Q2 38 2 30L5 23Q2 16 9 15L14 19Q9 4 24 4Q39 4 34 19L39 15Q46 16 43 23L46 30Q46 38 38 35Q38 45 24 45Z",[["M10 35Q24 28 38 35Q38 45 24 45Q10 45 10 35Z","#E5C8F2","none",0],["M14.7 30a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0","#111","none",0],["M28.7 30a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0","#111","none",0],["M21 36Q24 39 27 36","none","#111",1.7],["M7 25L12 27M36 27L41 25","none","#F3E5FC",2]]],
["turtle","Turtle",125,"#79B49C","#fff","M24 46L17 37L6 38L2 28L10 23L7 9L16 8L24 3L32 8L41 9L38 23L46 28L42 38L31 37Z",[["M24 5L35 13L38 25L31 34H17L10 25L13 13Z","#B4CE71","none",0],["M24 8L32 15L29 25L19 25L16 15ZM19 25L17 34M29 25L31 34M16 15L13 13M32 15L35 13","none","#111",1.7],["M18.6 39a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0","#111","none",0],["M26.6 39a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0","#111","none",0]]],
["axolotl","Axolotl",150,"#F2A6BB","#fff","M24 45Q10 45 10 32L3 29L8 23L2 14L12 17L9 5L19 14Q24 9 29 14L39 5L36 17L46 14L40 23L45 29L38 32Q38 45 24 45Z",[["M3 29L8 23L2 14L12 17L9 5L19 14L16 26ZM45 29L40 23L46 14L36 17L39 5L29 14L32 26Z","#DE729F","none",0],["M14.7 32a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0","#111","none",0],["M28.7 32a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0","#111","none",0],["M21 37Q24 40 27 37","none","#111",1.7],["M11 37a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","#ED86A7","none",0],["M33 37a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","#ED86A7","none",0]]],
["bowtie","Bow Tie",60,"#E35D67","#fff","M24 35L3 44L5 7L24 17L43 7L45 44Z",[["M24 17L43 7L45 44L24 35Z","#BC3F50","none",0],["M19 18H29V35H19Z","#F4A5A7","none",0],["M19 21L9 16M19 30L9 36M29 21L39 16M29 30L39 36","none","#111",1.7]]],
["button","Button",75,"#85B6DF","#fff","M24 45Q3 45 3 24Q3 3 24 3Q45 3 45 24Q45 45 24 45Z",[["M24 8A16 16 0 1 1 24 40A16 16 0 1 1 24 8Z","none","#D7E9F5",2.2],["M14.8 18a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0","#111","none",0],["M26.8 18a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0","#111","none",0],["M14.8 30a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0","#111","none",0],["M26.8 30a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0","#111","none",0],["M18 18L30 30M30 18L18 30","none","#F6E6CA",2.4]]],
["floppy","Floppy",100,"#8794A4","#fff","M7 3H36L43 10V35L24 45L5 35V5Z",[["M13 3H34V18H13Z","#D5DDE2","none",0],["M26 5H32V15H26Z","#444B55","none",0],["M10 22H38V35L24 42L10 35Z","#FCF8E9","none",0],["M15 27H33M15 32H33","none","#9AABC4",1.5]]],
["hourglass","Hourglass",130,"#E3CDAA","#fff","M8 3H40V9L33 18L28 24L33 30L40 39V45H8V39L15 30L20 24L15 18L8 9Z",[["M11 9H37L26 23L22 23Z","#E8F2F0","none",0],["M13 39L24 27L35 39Z","#E3A94C","none",0],["M8 3H40V9H8ZM8 39H40V45H8Z","#906D4F","none",0],["M24 23V29","none","#D8A44F",2]]],
["lightbulb","Bulb",115,"#F8D76E","#fff","M24 46Q7 43 7 27Q7 17 16 11V4H32V11Q41 17 41 27Q41 43 24 46Z",[["M16 4H32V15H16Z","#A6B0B7","none",0],["M16 8H32M16 12H32","none","#111",1.7],["M18 26L24 32L30 26M24 32V15","none","#111",1.7],["M13 29Q13 21 19 19","none","#FFF6C9",2.5]]],
["teabag","Tea Bag",65,"#F5E9CF","#fff","M18 3H30V10L39 20V35L24 45L9 35V20L18 10Z",[["M9 28Q24 24 39 28V35L24 45L9 35Z","#C5A270","none",0],["M18 3H30V10H18Z","#D6D8D1","#111",1.7],["M24 10V22","none","#111",1.7],["M19 19H29V27H19Z","#76AA79","none",0]]],
["popcorn","Popcorn",95,"#E4635F","#fff","M24 45L8 39L4 19Q1 13 6 10Q5 3 12 3Q18 1 21 8Q24 1 30 5Q38 0 41 8Q48 10 44 19L40 39Z",[["M4 19Q1 13 6 10Q5 3 12 3Q18 1 21 8Q24 1 30 5Q38 0 41 8Q48 10 44 19Z","#FFF0C0","none",0],["M12 19H19L21 44L15 41ZM29 19H36L33 41L27 44Z","#FFF6EC","none",0],["M4 19H44","none","#111",1.7],["M12 10L16 12M27 9L30 13M37 12L40 14","none","#E2C477",1.5]]],
["sushi","Sushi",130,"#343A36","#fff","M24 45Q5 45 5 27Q5 7 24 5Q43 7 43 27Q43 45 24 45Z",[["M24 9Q39 9 39 23Q39 34 24 34Q9 34 9 23Q9 9 24 9Z","#FFF5DF","none",0],["M17 22a7 7 0 1 0 14 0a7 7 0 1 0 -14 0","#E9907B","none",0],["M21 15H27V29H21Z","#A9CA78","none",0],["M10 36Q24 41 38 36","none","#7D8A70",2]]],
["cloud","Cloud",140,"#F7FAFC","#fff","M24 45Q12 45 10 36Q1 35 2 25Q2 16 11 15Q9 5 20 4Q29 1 33 13Q45 11 46 23Q47 33 38 36Q36 45 24 45Z",[["M2 25Q24 34 46 23Q47 33 38 36Q36 45 24 45Q12 45 10 36Q1 35 2 25Z","#D6E9F5","none",0],["M17.2 31a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0","#111","none",0],["M27.2 31a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0","#111","none",0],["M21 35Q24 38 27 35","none","#111",1.7]]],
["goldwing","Goldwing",400,"#E1AE42","#fff","M24 45L3 15L8 5L19 12L24 3L29 12L40 5L45 15Z",[["M24 3L29 12L40 5L45 15L24 45Z","#B77C2D","none",0],["M3 15L19 12L24 45Z","#FBE39A","none",0],["M29 12L45 15L24 45Z","#E9C15C","none",0],["M24 3V45M8 5L24 24L40 5","none","#111",1.7],["M18 15L24 10L30 15L24 24Z","#FFF5CB","none",0]]],
["diamond","Diamond",450,"#92D5E8","#fff","M24 45L3 17L12 4H36L45 17Z",[["M12 4L18 17L24 45L3 17Z","#BFEFF2","none",0],["M36 4L30 17L24 45L45 17Z","#539FBF","none",0],["M18 17L24 4L30 17L24 45Z","#E9FCFF","none",0],["M3 17H45M12 4L18 17L24 45L30 17L36 4M18 17L24 4L30 17","none","#376A8F",1.5]]],
["origami-koi","Origami Koi",400,"#FFF6E9","#fff","M24 45L12 34L8 24L3 16L15 17L12 4L24 12L36 4L33 17L45 16L40 24L36 34Z",[["M12 4L24 12L36 4L33 17L24 21L15 17Z","#E66B53","none",0],["M8 24L17 20L24 27L14 35Z","#E66B53","none",0],["M30 29L40 24L36 34L24 45Z","#EC8E63","none",0],["M24 12V45M3 16L24 27L45 16","none","#8F6857",1.5],["M17.3 36a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0","#111","none",0],["M27.3 36a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0","#111","none",0]]],
["phoenix","Phoenix",500,"#F49A43","#fff","M24 46L17 35L6 29L2 6L12 14L15 4L24 15L33 4L36 14L46 6L42 29L31 35Z",[["M2 6L12 14L15 4L24 15L17 35L6 29Z","#F6CF63","none",0],["M46 6L36 14L33 4L24 15L31 35L42 29Z","#E65B43","none",0],["M24 15L31 35L24 46L17 35Z","#FFE5A2","none",0],["M7 17L17 29M41 17L31 29","none","#AF4939",1.8],["M19.6 35a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0","#111","none",0],["M25.6 35a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0","#111","none",0]]],
["mecha","Mecha",500,"#E5E7E9","#fff","M24 46L17 36L7 32L3 11L12 5L19 15L24 3L29 15L36 5L45 11L41 32L31 36Z",[["M3 11L12 5L19 15L17 36L7 32Z","#678BC3","none",0],["M45 11L36 5L29 15L31 36L41 32Z","#678BC3","none",0],["M19 15L24 3L29 15L29 30H19Z","#F0C34F","none",0],["M15 30L24 26L33 30L30 36H18Z","#303741","none",0],["M19 31H29","none","#8EE6E6",2.7],["M21 38H27L24 46Z","#E36459","none",0]]],
["nebula","Nebula",450,"#37324E","#fff","M24 44L3 12L16 5L24 12L32 5L45 12Z",[["M3 12Q16 26 45 12L37 25Q16 35 9 22Z","#7059A7","none",0],["M13 29Q24 11 40 20L34 30Q22 24 19 37Z","#C17CA9","none",0],["M11.4 14a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0","#FFF","none",0],["M32.6 13a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0","#FFF","none",0],["M21.4 29a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0","#FFF","none",0],["M24 8L26 14L32 16L26 18L24 24L22 18L16 16L22 14Z","#F9E5BC","none",0],["M24 24V44","none","#C4B7ED",1.3]]],
["prism","Prism",400,"#F6F7F7","#fff","M24 45L3 13L24 3L45 13Z",[["M3 13L24 3L24 45Z","#BCE4EF","none",0],["M24 3L45 13L24 45Z","#E0D4F3","none",0],["M7 19L24 15L41 19L37 25L24 21L11 25Z","#EA786D","none",0],["M11 25L24 21L37 25L33 31L24 27L15 31Z","#F6CB65","none",0],["M15 31L24 27L33 31L29 37L24 33L19 37Z","#81C7A8","none",0],["M24 3V45","none","#516477",1.5]]],
["royal-seal","Royal Seal",500,"#833E64","#fff","M24 45L8 36L3 12L15 5L24 10L33 5L45 12L40 36Z",[["M8 36L24 40L40 36L24 45Z","#DAB05C","none",0],["M8 13L24 17L40 13M11 32L24 40L37 32","none","#F1D88D",2.3],["M13 19L19 23L24 14L29 23L35 19L32 31H16Z","#F2CD74","none",0],["M16 28H32V31H16Z","#BA7D38","none",0],["M21.5 25a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0","#FFF1BC","none",0]]],
["sakura","Sakura",400,"#FAE5EA","#fff","M24 45L20 34Q6 40 4 27Q0 17 13 15Q9 2 20 4L24 9L28 4Q39 2 35 15Q48 17 44 27Q42 40 28 34Z",[["M13 15L24 24L35 15Q48 17 44 27Q42 40 28 34L24 45L20 34Q6 40 4 27Z","#F0AAC4","none",0],["M24 9V24M13 15L24 24L35 15M20 34L24 24L28 34","none","#B76388",1.6],["M19 24a5 5 0 1 0 10 0a5 5 0 1 0 -10 0","#F8D287","none",0],["M22 24a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","#B76388","none",0]]],
["porcelain","Porcelain",450,"#F8F7F0","#fff","M24 45L4 13L15 5L24 11L33 5L44 13Z",[["M4 13L24 25L44 13M24 11V45","none","#305F9F",2],["M11 14Q14 8 19 14Q13 16 19 21Q22 17 24 21Q26 17 29 21Q35 16 29 14Q34 8 37 14","none","#305F9F",1.8],["M18 29L24 25L30 29L24 37Z","#376CAA","none",0],["M22.5 30a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0","#FFF","none",0]]],
["obsidian","Obsidian",500,"#262733","#fff","M24 46L4 26L2 9L17 13L24 3L31 13L46 9L44 26Z",[["M24 3L31 13L46 9L44 26L24 46Z","#424456","none",0],["M2 9L17 13L24 30L4 26Z","#565169","none",0],["M24 3V46M2 9L24 30L46 9","none","#8273AA",1.7],["M20 24L24 18L28 24L24 30Z","#BFA8EE","none",0],["M10 24L15 29M33 29L38 24","none","#A9A4C1",1.5]]],
["chronos","Chronos",600,"#C3A46A","#fff","M24 46L8 35L4 14L14 5L24 9L34 5L44 14L40 35Z",[["M8 35L24 46L40 35L32 30H16Z","#A37B48","none",0],["M11 23a13 13 0 1 0 26 0a13 13 0 1 0 -26 0","#6A5A48","none",0],["M13.5 23a10.5 10.5 0 1 0 21 0a10.5 10.5 0 1 0 -21 0","#F4E5BE","none",0],["M24 14V17M24 29V32M15 23H18M30 23H33","none","#70583E",1.8],["M24 17V23L30 26","none","#333",2],["M22.5 23a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0","#111","none",0],["M21 39H27L24 44Z","#FFE7A2","none",0]]]
];
const SKIN_MAP=Object.fromEntries(SKINS.map(s=>[s[0],s]));
const isPremiumSkin=s=>s[2]>=400;
const UPGRADE_LIST=[
{id:'magnet',name:'Coin Magnet',desc:'Attract nearby coins',prices:[25,50,125,250,1000],icon:'magnet'},
{id:'life',name:'Extra Life',desc:'One extra hit per level',prices:[50,100,200,350,1000],icon:'heart'},
{id:'brake',name:'Air Brake',desc:'Two fingers · 5s slow flight',prices:[500],icon:'brake'}
];
const ECON_KEY='paper-plane-progress-v1';
function cleanProgress(value){
  const v=value&&typeof value==='object'?value:{};
  const owned=['classic',...new Set(Array.isArray(v.owned)?v.owned.filter(id=>id!=='classic'&&Object.hasOwn(SKIN_MAP,id)):[])];
  const upgrades={};for(const u of UPGRADE_LIST){const n=Number(v.upgrades?.[u.id]);upgrades[u.id]=Number.isFinite(n)?clamp(Math.floor(n),0,u.prices.length):0;}
  const n=Number(v.coins);
  return {coins:Number.isFinite(n)?clamp(Math.floor(n),0,999999999):0,owned,equipped:owned.includes(v.equipped)?v.equipped:'classic',upgrades};
}
function loadProgress(){try{return cleanProgress(JSON.parse(window.localStorage.getItem(ECON_KEY)||'null'));}catch{return cleanProgress(null);}}
function saveProgress(p){try{window.localStorage.setItem(ECON_KEY,JSON.stringify(p));return true;}catch{return false;}}
function buySkin(p,id){const s=SKIN_MAP[id];if(!Object.hasOwn(SKIN_MAP,id)||p.owned.includes(id)||p.coins<s[2])return false;p.coins-=s[2];p.owned.push(id);p.equipped=id;return true;}
function buyUpgrade(p,id){const u=UPGRADE_LIST.find(x=>x.id===id);if(!u)return false;const lvl=p.upgrades[id],price=u.prices[lvl];if(price===undefined||p.coins<price)return false;p.coins-=price;p.upgrades[id]++;return true;}
function makeOffers(p,rng=Math.random){const pool=SKINS.filter(s=>!p.owned.includes(s[0])).map(s=>s[0]);for(let i=pool.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}return pool.slice(0,3);}
function skinLayers(s){
  if(Array.isArray(s[6]))return s[6].map(([d,fill,stroke,width])=>({d,fill,stroke,width}));
  const id=s[0],out=[{d:s[6],fill:['jet','arrow','ufo','rocket','pencil','hammer','fishbone'].includes(id)?s[4]:'none',stroke:['jet','ufo','rocket','pencil','hammer'].includes(id)?'#111':s[4],width:['classic','dart','sky','postit','mint','violet','sunset','neon','pixel','ink'].includes(id)?2:1.7}];
  const circle=(x,y,r,fill,stroke='#111',width=1.5)=>({d:'M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+(r*2)+' 0a'+r+' '+r+' 0 1 0 '+(-r*2)+' 0',fill,stroke,width});
  if(id==='ufo')for(const x of [11,24,37])out.push(circle(x,x===24?29:26,2.3,'#FFDB55','#111',1));
  if(id==='rocket')out.push(circle(24,23,4.5,'#73C3F4','#111',2));
  if(id==='pencil')out.push({d:'M15 33H33L24 46Z',fill:'#D4AB82',stroke:'#111',width:1.6},{d:'M20 40H28L24 46Z',fill:'#111',stroke:'none',width:0},{d:'M21 13V32',fill:'none',stroke:'#111',width:1.4});
  if(id==='fishbone')out[0].stroke='none';
  return out;
}
// Draw the shadow at the displayed icon size: the same 4-unit tile as
// the UI, with the game shadow's offset. Only the artwork is scaled.
const skinPreviewSize=Object.freeze({shop:38,collection:32,rank:27});
let svgSerial=0;
function skinSvg(id,displaySize=skinPreviewSize.shop){
 const k=displaySize/56,s=SKIN_MAP[id]||SKINS[0],outline=s[7]||s[5],clip='skinClip'+(++svgSerial),shadow=clip+'Shadow',mask=clip+'Silhouette',d=shadowOffset();
 const layers=skinLayers(s).map(l=>'<path d="'+l.d+'" fill="'+l.fill+'" stroke="'+l.stroke+'" stroke-width="'+l.width+'"/>').join('');
 const shadowTransform='translate('+(4*k+d.x)+' '+(4*k+d.y)+') scale('+k+')';
 return '<svg aria-hidden="true" viewBox="0 0 '+displaySize+' '+displaySize+'" overflow="visible" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="'+clip+'"><path d="'+outline+'"/></clipPath><clipPath id="'+mask+'" clipPathUnits="userSpaceOnUse"><path d="'+outline+'" transform="'+shadowTransform+'"/></clipPath><pattern id="'+shadow+'" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 0h1.5v1.5H0zM2 2h1.5v1.5H2z" fill="#555"/></pattern></defs><rect x="-6" y="-6" width="'+(displaySize+12)+'" height="'+(displaySize+12)+'" fill="url(#'+shadow+')" clip-path="url(#'+mask+')" class="skin-shadow"/><g transform="scale('+k+') translate(4 4)" stroke-linejoin="round" stroke-linecap="round"><path d="'+outline+'" fill="'+s[3]+'"/><g clip-path="url(#'+clip+')">'+layers+'</g><path d="'+outline+'" fill="none" stroke="#111" stroke-width="2.8"/></g></svg>';
}
const skinCache={};
function drawSkin(ctx,id,damaged=false){
  const s=SKIN_MAP[id]||SKINS[0];
  if(typeof Path2D==='undefined'||s[0]==='classic'){
    ctx.fillStyle=damaged?'#E03438':'#111111';ctx.beginPath();ctx.moveTo(0,14);ctx.lineTo(11,-4);ctx.lineTo(3,-8);ctx.lineTo(0,-6);ctx.lineTo(-3,-8);ctx.lineTo(-11,-4);ctx.closePath();ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,12);ctx.lineTo(0,-7);ctx.stroke();return;
  }
  let art=skinCache[s[0]];if(!art){art=skinCache[s[0]]={outline:new Path2D(s[5]),layers:skinLayers(s).map(l=>({...l,path:new Path2D(l.d)}))};}
  ctx.save();ctx.scale(.55,.55);ctx.translate(-24,-24);ctx.lineJoin='round';ctx.lineCap='round';ctx.fillStyle=damaged?'#E03438':s[3];ctx.fill(art.outline);
  ctx.save();ctx.clip(art.outline);
  for(const l of art.layers){if(l.fill!=='none'){ctx.fillStyle=damaged?(l.fill==='#111'||l.fill==='#222'?'#762126':'#F58A86'):l.fill;ctx.fill(l.path);}if(l.stroke!=='none'){ctx.strokeStyle=damaged?(l.stroke==='#111'?'#111':'#FFB1AA'):l.stroke;ctx.lineWidth=l.width;ctx.stroke(l.path);}}
  ctx.restore();ctx.strokeStyle='#111';ctx.lineWidth=2.8;ctx.stroke(art.outline);ctx.restore();
}
/* Coins occupy clear spaces, outside the swept bounds of moving geometry. */
function coinClear(G,x,y,r=11){
  if(x-r<G.wallL||x+r>G.wallR)return false;
  for(const f of G.floors){if(f.saw){const a=f.saw;if(Math.abs(y-a.y)<=r+a.radius&&Math.abs(x-a.x)<=r+a.radius+a.amp)return false;}for(const b of f.rects){
    let x0=b.x,x1=b.x+b.w,y0=f.y+(b.dy||0),y1=y0+(b.h||f.thickness);
    if(b.poly?.length){x0=Math.min(...b.poly.map(p=>p.x));x1=Math.max(...b.poly.map(p=>p.x));y0=f.y+Math.min(...b.poly.map(p=>p.y));y1=f.y+Math.max(...b.poly.map(p=>p.y));}
    const pad=spikeCoverage(f.checkpointIndex)>0?SPIKE_DEPTH:0;if(y+r<y0-pad||y-r>y1+pad)continue;
    const amp=Math.abs(f.moveAmp||0);if(x+r>=x0-amp-pad&&x-r<=x1+amp+pad)return false;
  }}return true;
}
function genCoins(G){
  for(let i=0;i<G.floors.length-1;i++){
    const f=G.floors[i];if(f.coinDone||(f.checkpointIndex>=70&&!f.hazardsReady))continue;f.coinDone=true;
    const y=f.y-23,center=f.openingCenter;
    const offsets=f.checkpointIndex%4===2?[-17,0,17]:f.checkpointIndex%3===1?[-9,9]:[0];
    for(const dx of offsets){const x=clamp(center+dx,G.wallL+13,G.wallR-13);
      if(coinClear(G,x,y)&&!G.coins.some(c=>Math.hypot(c.x-x,c.y-y)<14))G.coins.push({x,y,collected:false});
    }
  }
  G.coins=G.coins.filter(c=>!c.collected&&(c.attracted||c.y>G.cameraY-60));
}
// Magnet is a visible homing effect, not an enlarged instant pickup radius.
const MAGNET_CAPACITY=5,MAGNET_RANGES=[0,45,57,69,81,93],MAGNET_COOLDOWNS=[0,15,11.25,7.5,3.75,0];
function magnetRange(level){return MAGNET_RANGES[level]||0;}
function tickMagnet(G,dt){if(G.magnetCooldown>0){G.magnetCooldown=Math.max(0,G.magnetCooldown-dt);if(G.magnetCooldown<1e-6){G.magnetCooldown=0;G.magnetUsed=0;}}}
function magnetSegments(fill){return Array.from({length:MAGNET_CAPACITY},(_,i)=>clamp(fill*MAGNET_CAPACITY-i,0,1));}
function magnetIndicator(G,level){const cooling=G.magnetCooldown>0,unlimited=level===5;return {cooling,unlimited,fill:unlimited?1:cooling?1-G.magnetCooldown/MAGNET_COOLDOWNS[level]:clamp(1-G.magnetUsed/MAGNET_CAPACITY,0,1),label:unlimited?'∞':cooling?Math.ceil(G.magnetCooldown)+'s':String(MAGNET_CAPACITY-G.magnetUsed),description:unlimited?'Magnet always active':cooling?'Magnet recharging: '+Math.ceil(G.magnetCooldown)+' seconds':(MAGNET_CAPACITY-G.magnetUsed)+' magnet charges remaining'};}
function collectCoins(G,progress,dt=0){
  let n=0;const level=progress.upgrades.magnet,range=magnetRange(level);
  for(const c of G.coins){
    if(c.collected)continue;
    let dx=G.planeX-c.x,dy=G.planeY-c.y,d=Math.hypot(dx,dy);
    if(level>0&&!c.attracted&&d>17&&d<=range&&G.magnetCooldown===0&&(level===5||G.magnetUsed<MAGNET_CAPACITY)){c.attracted=true;c.pullAge=0;if(level<5){G.magnetUsed++;G.magnetPending++;}}
    if(c.attracted){
      c.pullAge+=dt;
      const speed=Math.min(650,246+c.pullAge*850);
      const move=Math.min(d,speed*dt);
      if(d>0){c.x+=dx/d*move;c.y+=dy/d*move;}
      d=Math.hypot(G.planeX-c.x,G.planeY-c.y);
    }
    if(d<=(c.attracted?8:17)){
      c.collected=true;n++;G.coinFx.push({x:c.x,y:c.y,t:0});
      if(c.attracted&&level<5){G.magnetPending=Math.max(0,G.magnetPending-1);if(G.magnetUsed===MAGNET_CAPACITY&&G.magnetPending===0)G.magnetCooldown=MAGNET_COOLDOWNS[level];}
    }
  }
  if(n){G.runCoins+=n;progress.coins+=n;}
  return n;
}
function drawCoins(ctx,G){
  ctx.save();const shadow=objectDitherPattern(ctx,G.dpr),d=shadowOffset(5/6,6/7);
  for(const c of G.coins){if(c.collected)continue;const y=c.y-G.cameraY;if(y<-10||y>G.H+10)continue;const p=stableRenderOrigin(G,c.x,y);
    ctx.save();ctx.translate(p.x,p.y);
    if(shadow){ctx.fillStyle=shadow;ctx.beginPath();ctx.arc(d.x,d.y,6,0,Math.PI*2);ctx.fill();}
    ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.fillStyle='#F2C548';ctx.fill();ctx.restore();
  }
  for(const c of G.coinFx){const t=clamp(c.t/.28,0,1);ctx.globalAlpha=1-t;ctx.strokeStyle='#F2C548';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(c.x,c.y-G.cameraY,7+12*t,0,Math.PI*2);ctx.stroke();}
  ctx.restore();
}
// Separate persisted quota: gameplay saves in other tabs cannot overwrite it.
const SHARE_QUOTA_KEY='paper-plane-share-quota-v1',SHARE_LIMIT=3,SHARE_COOLDOWN_MS=24*60*60*1000;
function cleanShareQuota(value,now=Date.now()){
  const count=Number(value?.count),resetAt=Number(value?.resetAt);
  if(!Number.isInteger(count)||count<0||count>SHARE_LIMIT)return {count:0,resetAt:0};
  if(count===SHARE_LIMIT){
    if(Number.isSafeInteger(resetAt)&&resetAt>now)return {count,resetAt};
    return {count:0,resetAt:0};
  }
  return {count,resetAt:0};
}
function loadShareQuota(now=Date.now()){
  try{return cleanShareQuota(JSON.parse(window.localStorage.getItem(SHARE_QUOTA_KEY)||'null'),now);}catch{return null;}
}
function saveShareQuota(quota){
  try{window.localStorage.setItem(SHARE_QUOTA_KEY,JSON.stringify(quota));return true;}catch{return false;}
}
// Coins are already credited as collected. Only successful, positive rewards consume a slot.
function claimShareBonus(run,progress,quota,now=Date.now()){
  if(!quota||!run||run.phase!=='over'||run.shareBonusClaimed||!Number.isSafeInteger(run.runCoins)||run.runCoins<=0)return 0;
  const current=cleanShareQuota(quota,now);
  if(current.count>=SHARE_LIMIT)return 0;
  const bonus=Math.min(run.runCoins,Math.max(0,999999999-progress.coins));
  if(!bonus)return 0;
  quota.count=current.count+1;
  quota.resetAt=quota.count===SHARE_LIMIT?now+SHARE_COOLDOWN_MS:0;
  run.shareBonusClaimed=true;
  progress.coins+=bonus;
  return bonus;
}
// Generate a real shareable PNG using the same plane artwork as gameplay.
function createScoreCard(run,bestScore){
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1080;
  const c=canvas.getContext('2d');if(!c)throw Error('Canvas unavailable');
  const black='#111111',gray='#777777';
  c.fillStyle='#fff';c.fillRect(0,0,1080,1080);
  c.fillStyle='#e4e4e4';
  for(let y=30;y<1080;y+=42)for(let x=30;x<1080;x+=42){c.beginPath();c.arc(x,y,2.8,0,Math.PI*2);c.fill();}
  c.textAlign='center';c.textBaseline='middle';
  const label=(str,y,size,color=black,font='700')=>{c.fillStyle=color;c.font=font+' '+size+'px "Helvetica Neue", Arial, sans-serif';c.fillText(str,540,y,940);};
  c.fillStyle=black;c.font='700 94px Oswald, "Arial Narrow", Arial, sans-serif';c.fillText('Paper plane',540,110,940);
  label('HOW FAR CAN YOU FALL?',191,25,gray);
  label('MY SCORE',282,32,gray);
  label(formatScore(run.score),425,226);
  label('BEST '+formatScore(bestScore),554,32,gray);
  // A short flight path leads to the player’s equipped skin between two obstacles.
  c.fillStyle=black;c.fillRect(62,659,275,14);c.fillRect(530,659,488,14);
  c.fillRect(62,816,550,14);c.fillRect(808,816,210,14);
  c.save();c.strokeStyle='#aaa';c.lineWidth=5;c.setLineDash([5,12]);c.lineCap='round';c.beginPath();c.moveTo(432,624);c.bezierCurveTo(423,705,650,676,710,752);c.stroke();c.restore();
  c.save();c.translate(710,752);c.rotate(-.32);c.scale(5.1,5.1);drawSkin(c,run.skin);c.restore();
  c.fillStyle=black;c.fillRect(0,888,1080,192);
  label('CAN YOU BEAT ME?',952,49,'#fff');
  label('danielsantalla.com/playground/paper-plane/',1020,29,'#fff','500');
  // Keep this synchronous so the native share call retains user activation.
  const data=atob(canvas.toDataURL('image/png').split(',')[1]);
  const bytes=new Uint8Array(data.length);for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i);
  return new File([bytes],'paper-plane-score-'+run.score+'.png',{type:'image/png'});
}
function initRun(G,p){G.skin=p.equipped;G.lives=p.upgrades.life;G.brakeReady=!!p.upgrades.brake;G.brakeTime=0;G.invulnerable=0;G.damageFx=null;G.magnetUsed=0;G.magnetPending=0;G.magnetCooldown=0;G.coins=[];G.coinFx=[];G.runCoins=0;G.shareBonusClaimed=false;genCoins(G);}
const DAMAGE_DURATION=1, DAMAGE_RING_DURATION=.55;
// Visual-only damped elastic response; the collision shape and position are unchanged.
function damageJiggle(t){if(!Number.isFinite(t)||t>=DAMAGE_DURATION)return {rotation:0,x:0,y:0,sx:1,sy:1};const decay=Math.exp(-t*2.8)*Math.pow(1-clamp(t/DAMAGE_DURATION,0,1),.65),wave=Math.cos(t*32),wobble=Math.sin(t*36+0.85);return {rotation:.72*wobble*decay,x:5.5*Math.sin(t*52+1)*decay,y:3*Math.cos(t*45)*decay,sx:1+.56*wave*decay,sy:1-.40*wave*decay};}
function drawDamageFx(ctx,G){
 const fx=G.damageFx;if(!fx)return;
 drawImpactBurst(ctx,fx,G.cameraY,fx.t/DAMAGE_RING_DURATION,'#E03438','#C32B31',G.dpr);
}
function absorbHit(G){if(G.lives<=0)return false;G.lives--;G.invulnerable=1;G.damageFx={...makeImpactFx(G),t:0};G.planeX=clamp(G.planeX,G.wallL+14,G.wallR-14);if(G.planeX<=G.wallL+14||G.planeX>=G.wallR-14)G.angleIndex=4;return true;}

class SfxEngine{
 constructor(){this.ctx=null;this.master=null;this.noiseBuf=null;this.enabled=SOUND_ON;}
 graph(){if(!this.ctx||!this.master){const Ctor=window.AudioContext||window.webkitAudioContext;if(!Ctor)return null;const ctx=new Ctor();const comp=ctx.createDynamicsCompressor();comp.connect(ctx.destination);const master=ctx.createGain();master.gain.value=0.9;master.connect(comp);const len=ctx.sampleRate;const buf=ctx.createBuffer(1,len,ctx.sampleRate);const d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;this.ctx=ctx;this.master=master;this.noiseBuf=buf;}return{ctx:this.ctx,master:this.master,noise:this.noiseBuf};}
 resume(){try{const g=this.graph();if(g&&g.ctx.state==='suspended')void g.ctx.resume();}catch{}}
 tone(freq,dur,peak,delay=0,type='sine'){if(!this.enabled)return;try{const g=this.graph();if(!g)return;const t=g.ctx.currentTime+delay,osc=g.ctx.createOscillator(),env=g.ctx.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,t);env.gain.setValueAtTime(0.0001,t);env.gain.exponentialRampToValueAtTime(peak,t+0.005);env.gain.exponentialRampToValueAtTime(0.0001,t+dur);osc.connect(env).connect(g.master);osc.start(t);osc.stop(t+dur+0.02);}catch{}}
 milestone(){this.tone(880,0.12,0.08);this.tone(1320,0.14,0.08,0.11);}
 coin(){this.tone(1047,0.07,0.07);this.tone(1568,0.09,0.045,0.035);}
 // Short, quiet pitched ticks for arrivals; a brighter two-note finish.
 rewardArrival(fraction,final=false){
   const pitches=[784,880,988,1047,1175,1319],index=Math.min(pitches.length-1,Math.floor(Math.max(0,fraction)*pitches.length)),f=pitches[index];
   this.tone(f,.065,.046,0,'triangle');this.tone(f*2,.055,.019,.008);
   if(final){this.tone(1568,.11,.042,.035);this.tone(2093,.13,.026,.075);}
 }
 click(){this.tone(1200,0.03,0.07);}
 floor(){this.tone(660,0.08,0.05);this.tone(880,0.1,0.05,0.06);}
 impact(){if(!this.enabled)return;try{const g=this.graph();if(!g)return;const t=g.ctx.currentTime,src=g.ctx.createBufferSource();src.buffer=g.noise;const filter=g.ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(900,t);filter.frequency.exponentialRampToValueAtTime(120,t+0.12);const env=g.ctx.createGain();env.gain.setValueAtTime(0.12,t);env.gain.exponentialRampToValueAtTime(0.0001,t+0.12);src.connect(filter).connect(env).connect(g.master);src.start(t);src.stop(t+0.14);}catch{}}
 // Separate arcade cues: a recoverable hit versus the end of a flight.
 damage(){this.impact();this.tone(330,.075,.072,0,'triangle');this.tone(196,.13,.065,.045,'triangle');}
 death(){this.impact();this.tone(294,.10,.075,0,'triangle');this.tone(196,.13,.068,.075,'triangle');this.tone(98,.24,.075,.16,'triangle');}
 rankStep(fraction){const notes=[523,659,784,880,1047,1319],i=Math.min(5,Math.floor(Math.max(0,fraction)*6));this.tone(notes[i],.055,.047,0,'triangle');}
 rankLand(){this.tone(784,.10,.055,0,'triangle');this.tone(1047,.13,.05,.065,'triangle');this.tone(1319,.19,.046,.135);this.tone(1568,.23,.025,.19);}
 best(){this.tone(523,0.12,0.08,0);this.tone(659,0.12,0.08,0.09);this.tone(784,0.18,0.08,0.18);}
}
const sfx=new SfxEngine();
function gapFor(n,rng,pw){let frac,jitter;if(n<=10){frac=0.52;jitter=7;}else if(n<=25){frac=0.49;jitter=7;}else if(n<=50){frac=0.46;jitter=7;}else{frac=0.43;jitter=7;}if(n>=61&&n<=80)frac-=0.02;return pw*frac+(rng()-0.5)*2*jitter;}
function ledgeFraction(n,rng){if(n<=10)return 0.6+rng()*0.06;if(n<=25)return 0.66+rng()*0.06;if(n<=50)return 0.71+rng()*0.06;return 0.74+rng()*0.06;}
function thicknessFor(n,rng){return Math.round(14+Math.min(8,n*0.07)+rng()*1.5);}
function sectionOf(checkpointIndex){return Math.floor(checkpointIndex/10);}
function floorOffset(f,elapsed){if(!f.moveAmp||!f.movePeriod)return 0;return Math.sin(elapsed*2*Math.PI/f.movePeriod+(f.movePhase||0))*f.moveAmp;}
function floorBottom(f){let m=f.thickness;for(const r of f.rects){m=Math.max(m,(r.dy||0)+(r.h||f.thickness));if(r.poly)for(const p of r.poly)m=Math.max(m,p.y);}return f.y+m;}
function labelOfCenter(center,mid){return center<mid-18?'left':center>mid+18?'right':'center';}
function candSafeInterval(c){let lo=c.openingCenter-c.openingWidth/2+15,hi=c.openingCenter+c.openingWidth/2-15;if(c.moveAmp){lo-=c.moveAmp;hi+=c.moveAmp;}if(c.topCenter!==undefined){const tLo=c.topCenter-c.openingWidth/2+15,tHi=c.topCenter+c.openingWidth/2-15;lo=Math.max(lo,tLo);hi=Math.min(hi,tHi);}return[lo,hi];}
function safeOfFloor(f){return candSafeInterval(f);}
function candOk(G,c,gap=150){const safe=candSafeInterval(c),prev=G.floors.length?G.floors[G.floors.length-1]:null,prevPrev=G.floors.length>1?G.floors[G.floors.length-2]:null;if(!prev)return true;const prevSafe=safeOfFloor(prev),shift=Math.abs(c.openingCenter-G.prevCenter);if(shift<28)return false;const maxDx=gap*1.0;if(shift>maxDx+26)return false;const expLo=prevSafe[0]-maxDx-13,expHi=prevSafe[1]+maxDx+13;if(safe[1]<expLo||safe[0]>expHi)return false;if(prevPrev){const prevPrevSafe=safeOfFloor(prevPrev),interLo=Math.max(safe[0],prevSafe[0],prevPrevSafe[0]),interHi=Math.min(safe[1],prevSafe[1],prevPrevSafe[1]);if(interHi-interLo>=26)return false;}return true;}
function sequenceOk(G,c,gap){return candOk(G,c,gap);}
function exitInfo(G){const lastFloor=G.floors.length?G.floors[G.floors.length-1]:null;if(!lastFloor)return{center:G.prevCenter,safe:[G.prevCenter-60,G.prevCenter+60]};return{center:G.prevCenter,safe:safeOfFloor(lastFloor)};}
function makeTransitionWindowCand(G){const mid=(G.wallL+G.wallR)/2,gapWidth=120,center=clamp(G.prevCenter,G.wallL+68,G.wallR-68),gapL=center-gapWidth/2,gapR=center+gapWidth/2;const rects=[{x:G.wallL,w:Math.max(0,gapL-G.wallL),side:'left'},{x:gapR,w:Math.max(0,G.wallR-gapR),side:'right'}];return{rects,openingCenter:center,openingWidth:gapWidth,side:labelOfCenter(center,mid),patternId:3};}
function ledgeSideOf(f,G){if(f&&f.rects.length){const s=f.rects[0].side;if(s==='left'||s==='right')return s;}return G.lastSide||'left';}
function makeZigzagFallback(G){const rng=G.rng,mid=(G.wallL+G.wallR)/2,pw=G.wallR-G.wallL,n=G.nextCheckpointIndex+1,side=G.lastSide==='left'?'right':'left',ledgeLength=pw*ledgeFraction(n,rng),openingWidth=Math.max(62,pw-ledgeLength),lo=G.wallL+openingWidth/2+8,hi=G.wallR-openingWidth/2-8,center=side==='left'?hi-rng()*26:lo+rng()*26,openL=center-openingWidth/2,openR=center+openingWidth/2;const rects=side==='left'?[{x:G.wallL,w:Math.max(0,openL-G.wallL),side:'left'}]:[{x:openR,w:Math.max(0,G.wallR-openR),side:'right'}];return{rects,openingCenter:clamp(center,lo,hi),openingWidth,side:labelOfCenter(center,mid),patternId:1};}
function makeWindowCand(G,gapWidth,move,patternId){const rng=G.rng,mid=(G.wallL+G.wallR)/2,pw=G.wallR-G.wallL,zones=[0.28,0.5,0.72];const zoneOf=f=>{let best=0,bd=Infinity;zones.forEach((z,i)=>{const d=Math.abs(f.openingCenter-(G.wallL+z*pw));if(d<bd){bd=d;best=i;}});return best;};let zi=Math.floor(rng()*3);const prevs=G.floors.slice(-2);if(prevs.length===2&&zoneOf(prevs[0])===zoneOf(prevs[1])&&zoneOf(prevs[1])===zi)zi=(zi+1+Math.floor(rng()*2))%3;const center=G.wallL+zones[zi]*pw+(rng()-0.5)*36,gapL=center-gapWidth/2,gapR=center+gapWidth/2;const rects=[{x:G.wallL,w:Math.max(0,gapL-G.wallL),side:'left'},{x:gapR,w:Math.max(0,G.wallR-gapR),side:'right'}];const cand={rects,openingCenter:center,openingWidth:gapWidth,side:labelOfCenter(center,mid),patternId};if(move){cand.moveAmp=18+rng()*6;cand.movePeriod=3.2+rng()*1.0;cand.movePhase=rng()*Math.PI*2;cand.baseCenter=center;}return cand;}
function makeStaircaseCand(G,tight){const rng=G.rng,mid=(G.wallL+G.wallR)/2,pw=G.wallR-G.wallL,secStep=G.nextCheckpointIndex%10,runStep=secStep%4,prev=G.floors.length?G.floors[G.floors.length-1]:null;if(runStep===3){const side=ledgeSideOf(prev,G)==='left'?'right':'left',ledgeLength=pw*(0.55+rng()*0.05),openingWidth=Math.max(90,pw-ledgeLength),lo=G.wallL+openingWidth/2+8,hi=G.wallR-openingWidth/2-8,center=side==='left'?hi-rng()*26:lo+rng()*26,openL=center-openingWidth/2,openR=center+openingWidth/2;const rects=side==='left'?[{x:G.wallL,w:Math.max(0,openL-G.wallL),side:'left'}]:[{x:openR,w:Math.max(0,G.wallR-openR),side:'right'}];return{rects,openingCenter:clamp(center,lo,hi),openingWidth,side:labelOfCenter(center,mid),patternId:2};}const side=runStep===0?(prev?ledgeSideOf(prev,G):rng()<0.5?'left':'right'):ledgeSideOf(prev,G),fracs=[0.6,0.68,0.76],ledgeLength=pw*(fracs[runStep]+rng()*0.02),openingWidth=Math.max(tight?62:70,pw-ledgeLength),lo=G.wallL+openingWidth/2+8,hi=G.wallR-openingWidth/2-8;let center;if(runStep===0)center=side==='left'?hi-rng()*26:lo+rng()*26;else{const dir=side==='left'?1:-1;center=G.prevCenter+dir*(42+rng()*6);}center=clamp(center,lo,hi);const openL=center-openingWidth/2,openR=center+openingWidth/2,rects=side==='left'?[{x:G.wallL,w:Math.max(0,openL-G.wallL),side:'left'}]:[{x:openR,w:Math.max(0,G.wallR-openR),side:'right'}];return{rects,openingCenter:center,openingWidth,side:labelOfCenter(center,mid),patternId:2};}
function makeLabyrinthCand(G,_thickness,_tight){const rng=G.rng,mid=(G.wallL+G.wallR)/2,pw=G.wallR-G.wallL,side=G.labSide?(G.labSide==='left'?'right':'left'):rng()<0.5?'left':'right',ledgeLength=pw*(0.6+rng()*0.03),ledgeThickness=Math.round(16+rng()*4),stemW=16+Math.round(rng()*2),stemLen=55+rng()*15,footLen=30+rng()*6,totalH=ledgeThickness+stemLen+14;let rects,openingCenter,openingWidth;if(side==='left'){const tip=G.wallL+ledgeLength,stemX=tip-stemW,footTip=Math.min(stemX+footLen,G.wallR-78);openingWidth=G.wallR-footTip;openingCenter=(footTip+G.wallR)/2;const poly=[{x:G.wallL,y:0},{x:tip,y:0},{x:tip,y:ledgeThickness+stemLen},{x:footTip,y:ledgeThickness+stemLen},{x:footTip,y:totalH},{x:stemX,y:totalH},{x:stemX,y:ledgeThickness},{x:G.wallL,y:ledgeThickness}];rects=[{x:G.wallL,w:Math.max(0,footTip-G.wallL),side:'left',h:totalH,poly},{x:G.wallR-16,w:16,side:'right',dy:-48,h:56,kind:'vertical'}];}else{const tip=G.wallR-ledgeLength,stemX=tip,footTip=Math.max(stemX+stemW-footLen,G.wallL+78);openingWidth=footTip-G.wallL;openingCenter=(G.wallL+footTip)/2;const poly=[{x:G.wallR,y:0},{x:tip,y:0},{x:tip,y:ledgeThickness+stemLen},{x:footTip,y:ledgeThickness+stemLen},{x:footTip,y:totalH},{x:stemX+stemW,y:totalH},{x:stemX+stemW,y:ledgeThickness},{x:G.wallR,y:ledgeThickness}];rects=[{x:footTip,w:Math.max(0,G.wallR-footTip),side:'right',h:totalH,poly},{x:G.wallL,w:16,side:'left',dy:-48,h:56,kind:'vertical'}];}return{rects,openingCenter,openingWidth,side:labelOfCenter(openingCenter,mid),thickness:ledgeThickness,patternId:4};}
function makeIslandCand(G,thickness,tight){const rng=G.rng,mid=(G.wallL+G.wallR)/2,pw=G.wallR-G.wallL,secStep=G.nextCheckpointIndex%10,zoneLeft=secStep%2===0,islandW=70+rng()*50;let islandX=G.wallL+(zoneLeft?0.32:0.62)*pw+(rng()-0.5)*30;islandX=clamp(islandX,G.wallL+26,G.wallR-26-islandW);const prevSafe=G.floors.length?safeOfFloor(G.floors[G.floors.length-1]):null;if(prevSafe&&(islandX+islandW<prevSafe[0]||islandX>prevSafe[1])){const target=clamp((prevSafe[0]+prevSafe[1])/2-islandW/2,G.wallL+26,G.wallR-26-islandW);islandX=target;}const rects=[];let openingCenter,openingWidth;if(rng()<0.6){const ledgeSide=islandX+islandW/2<mid?'right':'left',ledgeLen=pw*(0.36+rng()*0.1),tip=ledgeSide==='left'?G.wallL+ledgeLen:G.wallR-ledgeLen,gapW=95+rng()*20;if(ledgeSide==='left'){islandX=clamp(tip+gapW,G.wallL+26,G.wallR-26-islandW);rects.push({x:G.wallL,w:Math.max(0,tip-G.wallL),side:'left'});openingCenter=(tip+islandX)/2;openingWidth=Math.max(70,islandX-tip);}else{islandX=clamp(tip-gapW-islandW,G.wallL+26,G.wallR-26-islandW);rects.push({x:tip,w:Math.max(0,G.wallR-tip),side:'right'});openingCenter=(islandX+islandW+tip)/2;openingWidth=Math.max(70,tip-(islandX+islandW));}rects.push({x:islandX,w:islandW,side:'center',h:thickness,kind:'island'});}else{const w2=50+rng()*20,gapW=95+rng()*20;let x2;if(islandX+islandW/2<mid){x2=clamp(islandX+islandW+gapW,G.wallL+26,G.wallR-26-w2);openingCenter=(islandX+islandW+x2)/2;openingWidth=Math.max(70,x2-(islandX+islandW));}else{x2=clamp(islandX-gapW-w2,G.wallL+26,G.wallR-26-w2);openingCenter=(x2+w2+islandX)/2;openingWidth=Math.max(70,islandX-(x2+w2));}rects.push({x:islandX,w:islandW,side:'center',h:thickness,kind:'island'});rects.push({x:x2,w:w2,side:'center',h:thickness,kind:'island'});}return{rects,openingCenter,openingWidth,side:labelOfCenter(openingCenter,mid),patternId:5};}
function makeFunnelCand(G,_thickness,_withIsland){const rng=G.rng,mid=(G.wallL+G.wallR)/2,pw=G.wallR-G.wallL,funnelThickness=Math.round(72+rng()*12),exitWidth=92+rng()*12,entranceWidth=exitWidth+96+rng()*24,exitHalf=exitWidth/2,entranceHalf=entranceWidth/2,zones=[0.30,0.50,0.70];let prevZone=0,bd=Infinity;zones.forEach((z,i)=>{const d=Math.abs(G.prevCenter-(G.wallL+z*pw));if(d<bd){bd=d;prevZone=i;}});const excluded=new Set([prevZone]);if(G.lastFunnelZone!==null)excluded.add(G.lastFunnelZone);const candidates=[0,1,2].filter(i=>!excluded.has(i)),zi=candidates.length?candidates[Math.floor(rng()*candidates.length)]:(prevZone+1)%3,zoneCenter=G.wallL+zones[zi]*pw;let exitCenter=clamp(zoneCenter+(rng()-0.5)*16,G.wallL+exitHalf+4,G.wallR-exitHalf-4);if(Math.abs(exitCenter-G.prevCenter)<50){const dir=zoneCenter>=G.prevCenter?1:-1;exitCenter=clamp(G.prevCenter+dir*50,G.wallL+exitHalf+4,G.wallR-exitHalf-4);}G.lastFunnelZone=zi;let topCenter=(G.prevCenter+exitCenter)/2;const halfDiff=entranceHalf-exitHalf,maxOff=Math.max(0,62-halfDiff);if(Math.abs(topCenter-exitCenter)>maxOff)topCenter=exitCenter+Math.sign(topCenter-exitCenter)*maxOff;topCenter=clamp(topCenter,G.wallL+entranceHalf,G.wallR-entranceHalf);
const leftPoly=[{x:G.wallL,y:0},{x:topCenter-entranceHalf,y:0},{x:exitCenter-exitHalf,y:funnelThickness},{x:G.wallL,y:funnelThickness}],rightPoly=[{x:G.wallR,y:0},{x:topCenter+entranceHalf,y:0},{x:exitCenter+exitHalf,y:funnelThickness},{x:G.wallR,y:funnelThickness}],leftMax=Math.max(topCenter-entranceHalf,exitCenter-exitHalf),rightMin=Math.min(topCenter+entranceHalf,exitCenter+exitHalf),rects=[{x:G.wallL,w:Math.max(0,leftMax-G.wallL),side:'left',poly:leftPoly},{x:rightMin,w:Math.max(0,G.wallR-rightMin),side:'right',poly:rightPoly}];return{rects,openingCenter:exitCenter,openingWidth:exitWidth,side:labelOfCenter(exitCenter,mid),thickness:funnelThickness,patternId:7};}
function ensureTunnelPlan(G){const cp=G.nextCheckpointIndex,start=cp-(cp%10);if(G.tunnelPlan&&G.tunnelPlan.startIndex===start)return G.tunnelPlan;const rng=G.rng,halfW=54,lo=G.wallL+86,hi=G.wallR-86,centers=[clamp(G.prevCenter,lo,hi)];let dir=rng()<0.5?-1:1;for(let i=1;i<=10;i++){const stepSize=44+rng()*18;let next=centers[i-1]+dir*stepSize;if(next<lo||next>hi){dir=-dir;next=centers[i-1]+dir*stepSize;if(next<lo||next>hi)next=clamp(next,lo,hi);}centers.push(next);dir=-dir;}const plan={startIndex:start,centers,halfW};G.tunnelPlan=plan;return plan;}
function tunnelWallPolys(topCenter,bottomCenter,halfW,thickness,openExit,wallL,wallR){if(openExit)return[[{x:wallL,y:-2},{x:topCenter-halfW,y:-2},{x:wallL,y:thickness+2}],[{x:wallR,y:-2},{x:topCenter+halfW,y:-2},{x:wallR,y:thickness+2}]];return[[{x:wallL,y:-2},{x:topCenter-halfW,y:-2},{x:bottomCenter-halfW,y:thickness+2},{x:wallL,y:thickness+2}],[{x:wallR,y:-2},{x:topCenter+halfW,y:-2},{x:bottomCenter+halfW,y:thickness+2},{x:wallR,y:thickness+2}]];}
function makeTunnelCand(G,gap,_tight,mini=false,openExitArg=false){const rng=G.rng,mid=(G.wallL+G.wallR)/2,halfW=54,thickness=Math.round(gap),openExit=openExitArg||mini;let topCenter,bottomCenter;if(mini){topCenter=clamp(G.prevCenter,G.wallL+halfW+6,G.wallR-halfW-6);let dir=rng()<0.5?-1:1;const shift=44+rng()*18,lo=G.wallL+halfW+6,hi=G.wallR-halfW-6;bottomCenter=topCenter+dir*shift;if(bottomCenter<lo||bottomCenter>hi){dir=-dir;bottomCenter=clamp(topCenter+dir*shift,lo,hi);}}else{const plan=ensureTunnelPlan(G),i=G.nextCheckpointIndex%10;topCenter=plan.centers[i];bottomCenter=plan.centers[i+1];}const[leftPoly,rightPoly]=tunnelWallPolys(topCenter,bottomCenter,halfW,thickness,openExit,G.wallL,G.wallR),leftMax=openExit?topCenter-halfW:Math.max(topCenter-halfW,bottomCenter-halfW),rightMin=openExit?topCenter+halfW:Math.min(topCenter+halfW,bottomCenter+halfW),rects=[{x:G.wallL,w:Math.max(0,leftMax-G.wallL),side:'left',poly:leftPoly},{x:rightMin,w:Math.max(0,G.wallR-rightMin),side:'right',poly:rightPoly}];if(openExit)return{rects,openingCenter:mid,openingWidth:G.wallR-G.wallL,topCenter,side:labelOfCenter(mid,mid),thickness,patternId:8,tunnelExit:true};return{rects,openingCenter:bottomCenter,openingWidth:2*halfW,topCenter,side:labelOfCenter(bottomCenter,mid),thickness,patternId:8};}
function makeTunnelExitCand(G,gap){return makeTunnelCand(G,gap,false,false,true);}
function validateTunnelExit(G,c,thickness,gap){const pw=G.wallR-G.wallL,bottomY=thickness+2;let ok=true,leftBottom=G.wallL,rightBottom=G.wallR;for(const r of c.rects){if(!r.poly){ok=false;continue;}for(const p of r.poly){if(p.y>bottomY)ok=false;}const atBottom=r.poly.filter(p=>p.y>=bottomY).map(p=>p.x);if(r.side==='left'&&atBottom.length)leftBottom=Math.max(leftBottom,...atBottom);if(r.side==='right'&&atBottom.length)rightBottom=Math.min(rightBottom,...atBottom);}if(rightBottom-leftBottom<80)ok=false;const prevCenter=G.prevCenter,topCenter=c.topCenter!==undefined?c.topCenter:prevCenter;if(Math.abs(topCenter-prevCenter)>gap+26)ok=false;if(ok)return c;const clampedTop=clamp(prevCenter,G.wallL+54+6,G.wallR-54-6),mid=(G.wallL+G.wallR)/2,[leftPoly,rightPoly]=tunnelWallPolys(clampedTop,clampedTop,54,thickness,true,G.wallL,G.wallR),rects=[{x:G.wallL,w:Math.max(0,clampedTop-54-G.wallL),side:'left',poly:leftPoly},{x:clampedTop+54,w:Math.max(0,G.wallR-(clampedTop+54)),side:'right',poly:rightPoly}];return{rects,openingCenter:mid,openingWidth:pw,topCenter:clampedTop,side:labelOfCenter(mid,mid),thickness,patternId:8,tunnelExit:true};}
function makeDoubleCand(G,gap,thickness,tight,stepOverride){const s=stepOverride!==undefined?stepOverride:G.nextCheckpointIndex%10;if(s%2===0)return makeWindowCand(G,112+G.rng()*16,false,9);const c=makeFunnelCand(G,thickness,false);c.patternId=9;return c;}
function makeSinglePatternCand(G,pattern,gap,thickness,tight){const secStep=G.nextCheckpointIndex%10;switch(pattern){case 2:return makeStaircaseCand(G,tight);case 3:return makeWindowCand(G,tight?100+rng0(G):(secStep<3?118+G.rng()*12:105+G.rng()*18),false,3);case 4:return makeLabyrinthCand(G,thickness,tight);case 5:return makeIslandCand(G,thickness,tight);case 6:return makeWindowCand(G,tight?128+G.rng()*12:136+G.rng()*12,true,6);case 7:return makeFunnelCand(G,thickness,false);case 8:return makeTunnelCand(G,gap,tight);default:return makeZigzagFallback(G);}}
function rng0(G){return G.rng()*15;}
const MASTERY_CYCLE=[2,3,4,5,6,7,8,3,4,7];
function makeMasteryCand(G,gap,thickness,s){const pick=MASTERY_CYCLE[s%10];if(pick===8)return makeTunnelCand(G,gap,true,true);const c=makeSinglePatternCand(G,pick,gap,thickness,true);c.patternId=pick;return c;}
function makePatternCand(G,pattern,gap,thickness,tight){if(pattern===9)return makeDoubleCand(G,gap,thickness,tight);if(pattern===10)return makeMasteryCand(G,gap,thickness,G.nextCheckpointIndex%10);return makeSinglePatternCand(G,pattern,gap,thickness,tight);}
function alternateCand(G,pattern,gap,thickness,tight){const s=G.nextCheckpointIndex%10;if(pattern===9)return makeDoubleCand(G,gap,thickness,tight,(s+1)%10);if(pattern===10)return makeMasteryCand(G,gap,thickness,(s+1)%10);return makeWindowCand(G,120,false,3);}
function pushCand(G,c,gap,baseThickness){const cp=G.nextCheckpointIndex,n=cp+1,y=G.nextFloorY,thickness=c.thickness||baseThickness;if(c.tunnelExit)c=validateTunnelExit(G,c,thickness,gap);const floor={index:cp,checkpointIndex:cp,topCenter:c.topCenter,y,thickness,rects:c.rects,openingCenter:c.openingCenter,openingWidth:c.openingWidth,passed:false,tunnelExit:c.tunnelExit};if(c.moveAmp){floor.moveAmp=c.moveAmp;floor.movePeriod=c.movePeriod;floor.movePhase=c.movePhase;floor.baseCenter=c.baseCenter;}G.floors.push(floor);if(n%6===0){const decoY=y-gap/2,decoX=clamp(c.openingCenter,G.wallL+20,G.wallR-20);let overlaps=false;for(const r of c.rects){const ry=y+(r.dy||0),rh=r.h||thickness;if(decoY>ry-12&&decoY<ry+rh+12&&decoX>r.x-12&&decoX<r.x+r.w+12){overlaps=true;break;}}if(!overlaps)G.decos.push({y:decoY,x:decoX,kind:n%3,size:16+G.rng()*10});}const mid=(G.wallL+G.wallR)/2,sideLabel=labelOfCenter(c.openingCenter,mid);G.prevCenter=c.openingCenter;const trackSide=sideLabel==='center'?G.lastSide:sideLabel;if(trackSide&&G.lastSide===trackSide)G.sameCount+=1;else G.sameCount=1;G.lastSide=trackSide;const secStep=cp%10;if(secStep===0){G.sectionSide=null;G.sectionCount=0;}G.sectionStep=secStep;G.sectionCount=secStep+1;if(sideLabel!=='center')G.sectionSide=sideLabel;if(c.patternId===4&&c.rects.length)G.labSide=c.rects[0].side==='right'?'right':'left';if(c.patternId)G.patternHist.push(c.patternId);if(secStep===9&&G.tunnelPlan&&G.tunnelPlan.startIndex===cp-9)G.tunnelPlan=null;G.nextCheckpointIndex+=1;G.nextFloorIndex+=1;if(c.tunnelExit)G.nextFloorY=floorBottom(floor)+(G.wallR-G.wallL);else G.nextFloorY=y+gap;}
function genPatternFloor(G,gapIn,thicknessIn){const cp=G.nextCheckpointIndex,sec=sectionOf(cp),secStep=cp%10,pattern=sec<10?sec+1:sec%2===0?9:10,tight=sec>=9;let gap=gapIn;if(pattern===2&&secStep%4<3)gap*=0.94;const isBoundary=secStep===0&&G.floors.length>0;if(sec===7){const tunnelCand=secStep===9?makeTunnelExitCand(G,gap):makeTunnelCand(G,gap,tight);if(isBoundary)G.nextFloorY+=TRANSITION_CLEARANCE;pushCand(G,tunnelCand,gap,thicknessIn);return;}const exit=exitInfo(G),transitionGap=gap+TRANSITION_CLEARANCE,prevFloor=G.floors.length?G.floors[G.floors.length-1]:null,prevTunnelExit=!!prevFloor?.tunnelExit,reachGap=prevTunnelExit?(G.wallR-G.wallL)+gap:(isBoundary?transitionGap:gap);let cand=null,lastCand=null;for(let attempt=0;attempt<24;attempt++){const c=makePatternCand(G,pattern,gap,thicknessIn,tight);lastCand=c;if(isBoundary&&Math.abs(c.openingCenter-exit.center)>130)continue;if(sequenceOk(G,c,reachGap)){cand=c;break;}}if(!cand){for(let attempt=0;attempt<12;attempt++){const c=alternateCand(G,pattern,gap,thicknessIn,tight);lastCand=c;if(isBoundary&&Math.abs(c.openingCenter-exit.center)>130)continue;if(sequenceOk(G,c,reachGap)){cand=c;break;}}}if(!cand){if(isBoundary)cand=makeTransitionWindowCand(G);else cand=sec===0?makeZigzagFallback(G):lastCand||makeWindowCand(G,120,false,3);}if(isBoundary){const prevSectionTunnel=cp>0&&sectionOf(cp-1)===7,boundaryClearance=secStep===0&&prevSectionTunnel?0:TRANSITION_CLEARANCE;G.nextFloorY+=boundaryClearance;}pushCand(G,cand,gap,thicknessIn);}
function genBaseFloor(G){const cp=G.nextCheckpointIndex,n=cp+1,rng=G.rng,mid=(G.wallL+G.wallR)/2,pw=G.wallR-G.wallL,y=G.nextFloorY,thickness=thicknessFor(n,rng),gap=gapFor(n,rng,pw);if(sectionOf(cp)>0){genPatternFloor(G,gap,thickness);return;}let chosenSide;if(G.lastSide===null)chosenSide=rng()<0.5?'left':'right';else if(G.sameCount>=2)chosenSide=G.lastSide==='left'?'right':'left';else{const opposite=G.lastSide==='left'?'right':'left';chosenSide=rng()<0.72?opposite:G.lastSide;}const prevFloor=G.floors.length?G.floors[G.floors.length-1]:null,prevPrevFloor=G.floors.length>1?G.floors[G.floors.length-2]:null,safeOf=f=>[f.openingCenter-f.openingWidth/2+15,f.openingCenter+f.openingWidth/2-15],prevSafe=prevFloor?safeOf(prevFloor):null,prevPrevSafe=prevPrevFloor?safeOf(prevPrevFloor):null,prevSide=prevFloor&&prevFloor.rects.length?prevFloor.rects[0].side:G.lastSide;let side=chosenSide,center=mid,openingWidth=pw*0.36;for(let attempt=0;attempt<24;attempt++){const isLast=attempt===23;if(isLast&&G.lastSide!==null)side=G.lastSide==='left'?'right':'left';else side=chosenSide;const ledgeLength=pw*ledgeFraction(n,rng);openingWidth=Math.max(62,pw-ledgeLength);const lo=G.wallL+openingWidth/2+8,hi=G.wallR-openingWidth/2-8;if(isLast)center=side==='left'?hi:lo;else if(side==='left')center=hi-rng()*26;else center=lo+rng()*26;center=clamp(center,lo,hi);if(side==='left'&&center<=mid+18)center=clamp(hi-rng()*26,lo,hi);if(side==='right'&&center>=mid-18)center=clamp(lo+rng()*26,lo,hi);center=clamp(center,lo,hi);if(isLast)break;const openL=center-openingWidth/2,openR=center+openingWidth/2,safe=[openL+15,openR-15];let ok=true;if(prevFloor&&prevSafe){const shift=Math.abs(center-G.prevCenter);if(shift>150)ok=false;if(prevSide!==null&&side!==prevSide){if(!(safe[1]<=prevSafe[0]||safe[0]>=prevSafe[1]))ok=false;}else if(prevSide!==null&&side===prevSide){if(shift<34)ok=false;}}if(ok&&prevSafe&&prevPrevSafe){const interLo=Math.max(safe[0],prevSafe[0],prevPrevSafe[0]),interHi=Math.min(safe[1],prevSafe[1],prevPrevSafe[1]);if(interLo<interHi)ok=false;}if(ok)break;}
const openL=center-openingWidth/2,openR=center+openingWidth/2,rects=side==='left'?[{x:G.wallL,w:Math.max(0,openL-G.wallL),side:'left'}]:[{x:openR,w:Math.max(0,G.wallR-openR),side:'right'}];G.floors.push({index:cp,checkpointIndex:cp,y,thickness,rects,openingCenter:center,openingWidth,passed:false});if(n%6===0){const decoX=clamp(center,G.wallL+20,G.wallR-20);G.decos.push({y:y-gap/2,x:decoX,kind:n%3,size:16+rng()*10});}G.prevCenter=center;if(G.lastSide===side)G.sameCount+=1;else G.sameCount=1;G.lastSide=side;const secStep0=cp%10;if(secStep0===0){G.sectionSide=null;G.sectionCount=0;}G.sectionStep=secStep0;G.sectionCount=secStep0+1;G.sectionSide=side==='left'?'right':'left';G.patternHist.push(1);G.nextCheckpointIndex+=1;G.nextFloorIndex+=1;G.nextFloorY=y+gap;}
function createState(W,H,seed){const wallL=W*0.0747,wallR=W-wallL;const G={W,H,seed,dpr:1,wallL,wallR,anchorY:H*0.3,phase:'ready',planeX:W/2,planeY:0,angleIndex:4,cameraY:-H*0.3,floors:[],decos:[],nextFloorY:Math.ceil(H*.7+START_CLEARANCE),nextFloorIndex:1,nextCheckpointIndex:0,tunnelPlan:null,lastFunnelZone:null,prevCenter:W/2,lastSide:null,sameCount:0,elapsed:0,sectionStep:0,sectionSide:null,sectionCount:0,patternHist:[],labSide:null,rng:mulberry32(seed),score:0,trail:[],trailEnabled:TRAIL_ON,fragments:[],impactFx:null,crashElapsed:0,overShown:false,idleTime:0,idleScroll:0,startElapsed:0,transitionStartScale:1};fillCourse(G,G.planeY+1700);return G;}
// Keep a short polyline of the actual flight path and interpolate dots
// at fixed distances behind the current plane, every rendered frame.
const TRAIL_SPACING=5.5,TRAIL_COUNT=10;
function sampleTrail(G){
  const x=G.planeX,y=G.planeY,path=G.trail,last=path[path.length-1];
  if(!last){path.push({x,y,d:0});return;}
  const step=Math.hypot(x-last.x,y-last.y);
  if(step<1e-6)return;
  const d=last.d+step;path.push({x,y,d});
  while(path.length>2&&path[1].d<d-TRAIL_SPACING*(TRAIL_COUNT+1))path.shift();
}
function trailDots(G){
  const path=G.trail,n=path.length,dots=[];
  if(n<2)return dots;
  const end=path[n-1].d;let j=n-1;
  for(let k=0;k<TRAIL_COUNT;k++){
    const target=end-k*TRAIL_SPACING;
    if(target<path[0].d)break;
    while(j>1&&path[j-1].d>target)j--;
    const a=path[j-1],b=path[j],t=(target-a.d)/(b.d-a.d);
    dots.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,frac:1-k/(TRAIL_COUNT-1)});
  }
  return dots.reverse();
}
function genAhead(G){fillCourse(G,G.planeY+1700);if(G.floors.length&&floorBottom(G.floors[0])<G.cameraY-60)G.floors=G.floors.filter(f=>floorBottom(f)>G.cameraY-60);if(G.decos.length&&G.decos[0].y<G.cameraY-80)G.decos=G.decos.filter(d=>d.y>G.cameraY-80);}
function planeCorners(G){const deg=-90+G.angleIndex*22.5,a=deg*Math.PI/180,dx=Math.sin(a),dy=Math.cos(a),px=Math.cos(a),py=-Math.sin(a),cx=G.planeX,cy=G.planeY;return[{x:cx+dx*13,y:cy+dy*13},{x:cx+px*9,y:cy+py*9},{x:cx-dx*13,y:cy-dy*13},{x:cx-px*9,y:cy-py*9}];}
function project(pts,ax,ay){let mn=Infinity,mx=-Infinity;for(const p of pts){const d=p.x*ax+p.y*ay;if(d<mn)mn=d;if(d>mx)mx=d;}return{mn,mx};}
function polyPolyHit(corners,poly,dirX,dirY,perpX,perpY){const axes=[[dirX,dirY],[perpX,perpY]];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];axes.push([-(b.y-a.y),b.x-a.x]);}for(const[ax,ay]of axes){const p=project(corners,ax,ay),q=project(poly,ax,ay);if(p.mx<q.mn||q.mx<p.mn)return false;}return true;}
function polyRectHit(corners,rx,ry,rw,rh,dirX,dirY,perpX,perpY){const rectPts=[{x:rx,y:ry},{x:rx+rw,y:ry},{x:rx,y:ry+rh},{x:rx+rw,y:ry+rh}],axes=[[dirX,dirY],[perpX,perpY],[1,0],[0,1]];for(const[ax,ay]of axes){const a=project(corners,ax,ay),b=project(rectPts,ax,ay);if(a.mx<b.mn||b.mx<a.mn)return false;}return true;}
// Independent seeded decoration: never consume the layout/replay RNG.
const SPIKE_DEPTH=8,SPIKE_PITCH=12;
// Ramp from 1% at score 70 to 40% at 130; cap there for the rest of the run.
function spikeCoverage(index){return index<70?0:0.01+0.39*clamp((index-70)/60,0,1);}
function floorSpikes(G,f){return f.spikes||[];}
function spikeCandidates(G,f){
  const coverage=spikeCoverage(f.checkpointIndex);if(!coverage)return [];
  const rng=mulberry32((G.seed^Math.imul(f.checkpointIndex+1,0x9e3779b1))>>>0),all=[],depth=f.spikeDepth??SPIKE_DEPTH;
  for(const r of f.rects){
    if(r.w<=0)continue;
    const y=r.dy||0,h=r.h||f.thickness,poly=r.poly||[{x:r.x,y},{x:r.x+r.w,y},{x:r.x+r.w,y:y+h},{x:r.x,y:y+h}];
    const area=poly.reduce((sum,a,i)=>{const b=poly[(i+1)%poly.length];return sum+a.x*b.y-b.x*a.y;},0);
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<.01)continue;
      const nx=Math.sign(area)*dy/len,ny=-Math.sign(area)*dx/len;
      // Outside the playable corridor and buried tunnel joins are not exposed edges.
      if((Math.abs(a.x-G.wallL)<.01&&Math.abs(b.x-G.wallL)<.01)||(Math.abs(a.x-G.wallR)<.01&&Math.abs(b.x-G.wallR)<.01))continue;
      if(sectionOf(f.checkpointIndex)===7&&Math.abs(dy)<.01&&((a.y<0&&f.checkpointIndex%10!==0)||(a.y>f.thickness&&!f.tunnelExit)))continue;
      const count=Math.max(1,Math.ceil(len/SPIKE_PITCH));
      for(let j=0;j<count;j++){
        const t=j/count,u=(j+1)/count,m=(t+u)/2,tipX=a.x+dx*m+nx*depth,tipY=a.y+dy*m+ny*depth;
        if(tipX<G.wallL||tipX>G.wallR)continue;
        all.push({r,poly:[{x:a.x+dx*t,y:a.y+dy*t},{x:tipX,y:tipY},{x:a.x+dx*u,y:a.y+dy*u}],order:rng()});
      }
    }
  }
  all.sort((a,b)=>a.order-b.order);
  return all;
}
// Clearance validator: a conservative 32-unit square surrounds the plane's
// 26-unit maximum diameter. Sweep moving obstacles through their entire range.
const CLEAR_RADIUS=16,CLEAR_STEP=4;
function clearanceShapes(G,fs){
  const shapes=[];
  for(const f of fs){
    if(f.saw){const a=f.saw,left=a.x-a.amp-a.radius,right=a.x+a.amp+a.radius,top=a.y-a.radius,bottom=a.y+a.radius;
      shapes.push({poly:[{x:left,y:top},{x:right,y:top},{x:right,y:bottom},{x:left,y:bottom}],top,bottom,min:0,max:0});}
    const amp=Math.abs(f.moveAmp||0),parts=f.rects.filter(r=>r.w>0).map(r=>{const y=r.dy||0,h=r.h||f.thickness;return {r,poly:r.poly||[{x:r.x,y},{x:r.x+r.w,y},{x:r.x+r.w,y:y+h},{x:r.x,y:y+h}]};});
    parts.push(...floorSpikes(G,f));
    for(const {r,poly} of parts){
      const p=poly.map(v=>({x:v.x,y:v.y+f.y})),ys=p.map(v=>v.y);
      shapes.push({poly:p,top:Math.min(...ys),bottom:Math.max(...ys),min:clamp(r.x-amp,G.wallL,G.wallR-r.w)-r.x,max:clamp(r.x+amp,G.wallL,G.wallR-r.w)-r.x});
    }
  }return shapes;
}
function clearanceSpan(poly,y0,y1){
  let lo=Infinity,hi=-Infinity;const add=x=>{lo=Math.min(lo,x);hi=Math.max(hi,x);};
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];
    if(a.y>=y0&&a.y<=y1)add(a.x);
    if(a.y!==b.y)for(const y of [y0,y1])if(y>=Math.min(a.y,b.y)&&y<=Math.max(a.y,b.y))add(a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y));
  }return lo<=hi?[lo,hi]:null;
}
// Find a connected route for the original geometry before adding hazards.
// The plane fits inside a radius-13 circle; the extra .5 is safety clearance.
// Max horizontal/vertical speed ratio is 190/26; use a smaller ratio of 6.
function clearanceRoute(G,fs,D=2,R=13.5){
  const shapes=clearanceShapes(G,fs);if(!shapes.length)return null;
  const x0=G.wallL+R,n=Math.floor((G.wallR-G.wallL-2*R)/D)+1,J=6;
  const top=Math.floor((Math.min(...shapes.map(p=>p.top))-R-D)/D)*D,bottom=Math.ceil((Math.max(...shapes.map(p=>p.bottom))+R+D)/D)*D;
  let reach=new Uint8Array(n).fill(1);const parents=[];
  for(let y=top;y<=bottom;y+=D){
    const blocked=new Uint8Array(n),next=new Uint8Array(n),parent=new Int16Array(n).fill(-1);
    for(const p of shapes){if(p.top>y+R+D||p.bottom<y-R-D)continue;
      const span=clearanceSpan(p.poly,y-R-D,y+R+D);if(!span)continue;
      const lo=Math.max(0,Math.ceil((span[0]+p.min-R-x0)/D)),hi=Math.min(n-1,Math.floor((span[1]+p.max+R-x0)/D));
      for(let j=lo;j<=hi;j++)blocked[j]=1;
    }
    // Reachable predecessors in the same continuous free interval.
    for(let i=0;i<n;i++){if(blocked[i])continue;
      if(reach[i]){next[i]=1;parent[i]=i;continue;}
      for(let sign of [-1,1]){for(let d=1;d<=J;d++){const j=i+sign*d;if(j<0||j>=n||blocked[j])break;if(reach[j]){next[i]=1;parent[i]=j;break;}}if(next[i])break;}
    }
    if(!next.some(Boolean))return null;reach=next;parents.push(parent);
  }
  let i=Math.floor(n/2);if(!reach[i]){let best=-1;for(let j=0;j<n;j++)if(reach[j]&&(best<0||Math.abs(j-i)<Math.abs(best-i)))best=j;i=best;}
  const xs=new Float64Array(parents.length);
  for(let k=parents.length-1;k>=0;k--){xs[k]=x0+i*D;i=parents[k][i];}
  return {top,D,R,xs};
}
function clearancePass(G,fs){return !!(clearanceRoute(G,fs)||clearanceRoute(G,fs,1));}
function clearanceBounds(G,f){
  const shapes=clearanceShapes(G,[f]);return {top:Math.min(f.y,...shapes.map(p=>p.top)),bottom:Math.max(f.y+f.thickness,...shapes.map(p=>p.bottom))};
}
function shapeAvoidsRoute(p,route){
  const {top,D,R,xs}=route,lo=Math.max(0,Math.ceil((p.top-R-D-top)/D)),hi=Math.min(xs.length-1,Math.floor((p.bottom+R+D-top)/D));
  for(let i=lo;i<=hi;i++){const y=top+i*D,span=clearanceSpan(p.poly,y-R-D,y+R+D);if(!span)continue;
    const a=Math.min(xs[i],xs[Math.max(0,i-1)]),b=Math.max(xs[i],xs[Math.max(0,i-1)]);
    if(b>=span[0]+p.min-R&&a<=span[1]+p.max+R)return false;
  }return true;
}
function spikeShape(G,f,sp){
  const r=sp.r,amp=Math.abs(f.moveAmp||0),poly=sp.poly.map(p=>({x:p.x,y:p.y+f.y})),ys=poly.map(p=>p.y);
  return {poly,top:Math.min(...ys),bottom:Math.max(...ys),min:clamp(r.x-amp,G.wallL,G.wallR-r.w)-r.x,max:clamp(r.x+amp,G.wallL,G.wallR-r.w)-r.x};
}
const SAW_RADIUS=17;
function sawSchedule(i){
  const t=clamp((i-100)/120,0,1);
  return {minGap:Math.round(6-4*t),targetGap:Math.round(12-8*t),chance:.22+.43*t};
}
function placeSaw(G,f,prev,route){
  const i=f.checkpointIndex;if(i<100||!prev)return;
  const schedule=sawSchedule(i),since=i-(G.lastSawIndex??94);
  if(since<schedule.minGap)return;
  const rng=mulberry32((G.seed^Math.imul(i+1,0x85ebca6b))>>>0);
  if(since<schedule.targetGap&&rng()>schedule.chance)return;
  const low=clearanceBounds(G,prev).bottom,high=clearanceBounds(G,f).top;
  if(high-low<48)return;
  const y=(low+high)/2,phase=rng()*Math.PI*2,period=2.8+rng()*.7;
  const xRoute=route.xs[clamp(Math.round((y-route.top)/route.D),0,route.xs.length-1)];
  let best=null,bestDist=Infinity;
  for(const amp of [36,28,20])for(let x=G.wallL+amp+SAW_RADIUS+6;x<=G.wallR-amp-SAW_RADIUS-6;x+=6){
    const left=x-amp-SAW_RADIUS,right=x+amp+SAW_RADIUS,top=y-SAW_RADIUS,bottom=y+SAW_RADIUS;
    const shape={poly:[{x:left,y:top},{x:right,y:top},{x:right,y:bottom},{x:left,y:bottom}],top,bottom,min:0,max:0};
    if(!shapeAvoidsRoute(shape,route))continue;
    const distance=Math.abs(x-xRoute)-amp-SAW_RADIUS+(36-amp)*.2;
    if(distance<bestDist){bestDist=distance;best={x,y,amp,phase,period,radius:SAW_RADIUS};}
  }
  if(best){f.saw=best;G.lastSawIndex=i;}
}
function planHazardGroup(G,group){
  // Never change original walls or spacing. When the baseline itself cannot
  // be certified by this conservative model, add no hazards to that group.
  const route=clearanceRoute(G,group)||clearanceRoute(G,group,1);
  for(const f of group){
    f.hazardsReady=true;
    if(!route||f.checkpointIndex<70)continue;
    const candidates=spikeCandidates(G,f),target=Math.ceil(candidates.length*spikeCoverage(f.checkpointIndex));
    f.spikes=candidates.filter(sp=>shapeAvoidsRoute(spikeShape(G,f,sp),route)).slice(0,target);
  }
  if(route)for(let i=1;i<group.length;i++)placeSaw(G,group[i],group[i-1],route);
}
function genOneFloor(G){
  genBaseFloor(G);const f=G.floors[G.floors.length-1];if(f.checkpointIndex<69)return;
  const pending=G.pendingHazards||(G.pendingHazards=[]);
  if(pending.length){
    const bottom=Math.max(...pending.map(p=>clearanceBounds(G,p).bottom)),top=clearanceBounds(G,f).top;
    // Existing full-width bands separate route planning without adding space.
    if(top-bottom>=220){planHazardGroup(G,pending);G.pendingHazards=[f];return;}
    // Bound lookahead for unusual original layouts. Do not add hazards to an
    // unresolved segment, nor change its geometry to manufacture a safe band.
    if(pending.length>=30){for(const p of pending)p.hazardsReady=true;G.pendingHazards=[f];return;}
  }
  pending.push(f);
}
function fillCourse(G,limit){
  while(G.nextFloorY<limit||(G.pendingHazards?.length&&G.pendingHazards[0].y<limit+100))genOneFloor(G);
}
function sawCenter(a,t){return {x:a.x+Math.sin(t*2*Math.PI/a.period+a.phase)*a.amp,y:a.y};}
function sawHits(corners,c,r){
  let positive=false,negative=false;
  for(let i=0;i<corners.length;i++){
    const a=corners[i],b=corners[(i+1)%corners.length],dx=b.x-a.x,dy=b.y-a.y,cross=dx*(c.y-a.y)-dy*(c.x-a.x);
    if(cross>0)positive=true;if(cross<0)negative=true;
    const u=clamp(((c.x-a.x)*dx+(c.y-a.y)*dy)/(dx*dx+dy*dy),0,1);
    if((a.x+u*dx-c.x)**2+(a.y+u*dy-c.y)**2<=r*r)return true;
  }
  return !(positive&&negative);
}
function drawSaws(ctx,G){
  ctx.save();
  for(const f of G.floors){const a=f.saw;if(!a)continue;const c=sawCenter(a,G.elapsed),y=c.y-G.cameraY;if(y<-25||y>G.H+25)continue;
    // Thin dotted track previews the entire side-to-side movement.
    ctx.strokeStyle='#b8b8b8';ctx.lineWidth=1;ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(a.x-a.amp,y);ctx.lineTo(a.x+a.amp,y);ctx.stroke();ctx.setLineDash([]);
    ctx.save();ctx.translate(c.x,y);ctx.rotate(G.elapsed*5+a.phase);
    ctx.beginPath();for(let i=0;i<12;i++){const t=i*Math.PI/6;for(const [offset,r] of [[0,12.5],[.12,16.5],[.25,16.5],[.40,12.5]]){const angle=t+offset,x=Math.cos(angle)*r,y=Math.sin(angle)*r;if(i===0&&offset===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}}ctx.closePath();
    ctx.fillStyle='#E8212E';ctx.fill();ctx.strokeStyle='#111';ctx.lineWidth=1;ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.fillStyle='#111';ctx.fill();
    ctx.beginPath();ctx.arc(0,0,3.5,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.restore();
  }
  ctx.restore();
}
function spikeWorld(G,f,sp,off){const r=sp.r,shift=clamp(r.x+off,G.wallL,G.wallR-r.w)-r.x;return sp.poly.map(p=>({x:p.x+shift,y:f.y+p.y}));}
function spikeHit(corners,poly){
  // SAT using all actual diamond and triangle edge normals.
  for(const pts of [corners,poly])for(let i=0;i<pts.length;i++){
    const a=pts[i],b=pts[(i+1)%pts.length],ax=-(b.y-a.y),ay=b.x-a.x,p=project(corners,ax,ay),q=project(poly,ax,ay);
    if(p.mx<q.mn||q.mx<p.mn)return false;
  }return true;
}
function drawSpikes(ctx,G){
  ctx.save();ctx.fillStyle='#E8212E';ctx.strokeStyle='#111';ctx.lineWidth=0.8;
  for(const f of G.floors){if(!spikeCoverage(f.checkpointIndex)||f.y>G.cameraY+G.H+80||floorBottom(f)<G.cameraY-20)continue;
    const off=floorOffset(f,G.elapsed);ctx.beginPath();
    for(const sp of floorSpikes(G,f)){const p=spikeWorld(G,f,sp,off);ctx.moveTo(p[0].x,p[0].y-G.cameraY);ctx.lineTo(p[1].x,p[1].y-G.cameraY);ctx.lineTo(p[2].x,p[2].y-G.cameraY);ctx.closePath();}
    ctx.fill();ctx.stroke();
  }ctx.restore();
}
function checkCollision(G){const corners=planeCorners(G);for(const c of corners){if(c.x<G.wallL+0.5||c.x>G.wallR-0.5)return true;}const deg=(-90+G.angleIndex*22.5)*Math.PI/180,dirX=Math.sin(deg),dirY=Math.cos(deg),perpX=Math.cos(deg),perpY=-Math.sin(deg);for(const f of G.floors){if(f.saw&&Math.abs(G.planeY-f.saw.y)<=f.saw.radius+13&&sawHits(corners,sawCenter(f.saw,G.elapsed),f.saw.radius))return true;let top=f.y,bottom=f.y+f.thickness;for(const r of f.rects){top=Math.min(top,f.y+(r.dy||0));bottom=Math.max(bottom,f.y+(r.dy||0)+(r.h||f.thickness));}if(top>G.planeY+42||bottom<G.planeY-42)continue;const off=floorOffset(f,G.elapsed);for(const sp of floorSpikes(G,f)){const p=spikeWorld(G,f,sp,off);if(spikeHit(corners,p))return true;}for(const r of f.rects){const rx=clamp(r.x+off,G.wallL,G.wallR-r.w);if(r.poly){const delta=rx-r.x,poly=r.poly.map(p=>({x:p.x+delta,y:f.y+p.y}));if(polyPolyHit(corners,poly,dirX,dirY,perpX,perpY))return true;}else if(polyRectHit(corners,rx,f.y+(r.dy||0),r.w,r.h||f.thickness,dirX,dirY,perpX,perpY))return true;}}return false;}
function ledgePath(ctx,x,y,w,h,side,r,kind,dy){const rr=Math.min(r,h/2,w/2);ctx.beginPath();if(kind==='vertical'){const freeTop=(dy||0)<0;if(freeTop){ctx.moveTo(x+rr,y);ctx.lineTo(x+w-rr,y);ctx.quadraticCurveTo(x+w,y,x+w,y+rr);ctx.lineTo(x+w,y+h);ctx.lineTo(x,y+h);ctx.lineTo(x,y+rr);ctx.quadraticCurveTo(x,y,x+rr,y);}else{ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w,y+h-rr);ctx.quadraticCurveTo(x+w,y+h,x+w-rr,y+h);ctx.lineTo(x+rr,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-rr);ctx.lineTo(x,y);}ctx.closePath();return;}if(side==='center'){ctx.moveTo(x+rr,y);ctx.lineTo(x+w-rr,y);ctx.quadraticCurveTo(x+w,y,x+w,y+rr);ctx.lineTo(x+w,y+h-rr);ctx.quadraticCurveTo(x+w,y+h,x+w-rr,y+h);ctx.lineTo(x+rr,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-rr);ctx.lineTo(x,y+rr);ctx.quadraticCurveTo(x,y,x+rr,y);ctx.closePath();return;}if(side==='left'){ctx.moveTo(x,y);ctx.lineTo(x+w-rr,y);ctx.quadraticCurveTo(x+w,y,x+w,y+rr);ctx.lineTo(x+w,y+h-rr);ctx.quadraticCurveTo(x+w,y+h,x+w-rr,y+h);ctx.lineTo(x,y+h);ctx.closePath();}else{ctx.moveTo(x+rr,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w,y+h);ctx.lineTo(x+rr,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-rr);ctx.lineTo(x,y+rr);ctx.quadraticCurveTo(x,y,x+rr,y);ctx.closePath();}}
/* Experimental art direction: cached ordered dither, screen-space drop shadows.
   No shadow is part of the collision geometry. */
const shadowSettings=Object.freeze({x:-4,y:5});
function shadowOffset(sx=1,sy=sx){return {x:shadowSettings.x*sx,y:shadowSettings.y*sy};}
// Clip out the area covered by each UI card, leaving only the exposed offset silhouette.
function shadowClip(x,y){
 const a=Math.abs(x)+'px',b=Math.abs(y)+'px',r='calc(100% - '+a+')',d='calc(100% - '+b+')';
 if(x<=0&&y>=0)return 'polygon(0 0,'+a+' 0,'+a+' '+d+',100% '+d+',100% 100%,0 100%)';
 if(x>=0&&y>=0)return 'polygon('+r+' 0,100% 0,100% 100%,0 100%,0 '+d+','+r+' '+d+')';
 if(x<=0&&y<=0)return 'polygon(0 0,100% 0,100% '+b+','+a+' '+b+','+a+' 100%,0 100%)';
 return 'polygon(0 0,100% 0,100% 100%,'+r+' 100%,'+r+' '+b+',0 '+b+')';
}
const ditherPatterns=new WeakMap();
function ditherPattern(ctx){
  if(ditherPatterns.has(ctx))return ditherPatterns.get(ctx);
  let pattern=null;
  if(typeof document!=='undefined'&&typeof ctx.createPattern==='function'){
    const tile=document.createElement('canvas');tile.width=4;tile.height=4;
    const t=tile.getContext('2d');if(t){t.fillStyle='#555';t.fillRect(0,0,1.5,1.5);t.fillRect(2,2,1.5,1.5);pattern=ctx.createPattern(tile,'repeat');}
  }
  ditherPatterns.set(ctx,pattern);return pattern;
}
// Object-local stipple: bake the tile at backing-buffer resolution and keep its
// phase attached to the geometry. Snap only render origins, not camera/physics.
const objectDitherCache=new WeakMap();
function objectDitherPattern(ctx,dpr){
  const cached=objectDitherCache.get(ctx);if(cached?.dpr===dpr)return cached.pattern;
  let pattern=null;
  if(typeof document!=='undefined'&&typeof DOMMatrix!=='undefined'&&typeof ctx.createPattern==='function'){
    const tile=document.createElement('canvas'),size=Math.max(4,Math.round(4*dpr)),half=size/2;tile.width=tile.height=size;
    const t=tile.getContext('2d');if(t){t.fillStyle='#555';t.fillRect(0,0,size*.375,size*.375);t.fillRect(half,half,size*.375,size*.375);pattern=ctx.createPattern(tile,'repeat');
      if(pattern?.setTransform)pattern.setTransform(new DOMMatrix().scale(1/dpr));else pattern=null;}
  }
  if(!pattern)pattern=ditherPattern(ctx);
  objectDitherCache.set(ctx,{dpr,pattern});return pattern;
}
function stableRenderOrigin(G,x,y){
  const d=G.dpr||1;return {x:G.wallL+Math.round((x-G.wallL)*d)/d,y:Math.round(y*d)/d};
}
function drawFloorLayer(ctx,G,shadow=false){
  const pattern=shadow?objectDitherPattern(ctx,G.dpr):null;if(shadow&&!pattern)return;
  ctx.save();ctx.fillStyle=shadow?pattern:'#111111';
  const dx=shadow?shadowSettings.x:0,dy=shadow?shadowSettings.y:0;
  for(const f of G.floors){const off=floorOffset(f,G.elapsed);for(const r of f.rects){
    if(r.w<=0)continue;const ry=f.y+(r.dy||0),rh=r.h||f.thickness,sy=ry-G.cameraY;
    if(sy>G.H+30||sy+rh<-30)continue;
    const rx=clamp(r.x+off,G.wallL,G.wallR-r.w),p=stableRenderOrigin(G,rx,sy);
    ctx.save();ctx.translate(p.x,p.y);
    if(r.poly){ctx.beginPath();ctx.moveTo(r.poly[0].x-r.x+dx,r.poly[0].y+dy);for(let i=1;i<r.poly.length;i++)ctx.lineTo(r.poly[i].x-r.x+dx,r.poly[i].y+dy);ctx.closePath();}
    else ledgePath(ctx,dx,dy,r.w,rh,r.side,3,r.kind,r.dy);
    ctx.fill();ctx.restore();
  }}ctx.restore();
}
// Screen-space tile: cancel the entire current transform, including DPR.
const screenDitherCache=new WeakMap();
function screenDitherPattern(ctx,dpr,color='#555'){
 if(typeof ctx.getTransform!=='function'||typeof document==='undefined')return null;
 let cache=screenDitherCache.get(ctx);if(!cache||cache.dpr!==dpr){cache={dpr,patterns:new Map()};screenDitherCache.set(ctx,cache);}
 if(!cache.patterns.has(color)){
  const tile=document.createElement('canvas'),n=Math.max(4,Math.round(4*dpr));tile.width=tile.height=n;const t=tile.getContext('2d');
  if(!t)return null;t.fillStyle=color;t.fillRect(0,0,n*.375,n*.375);t.fillRect(n/2,n/2,n*.375,n*.375);
  const pattern=ctx.createPattern(tile,'repeat');if(!pattern?.setTransform)return null;cache.patterns.set(color,pattern);
 }
 const pattern=cache.patterns.get(color),inverse=ctx.getTransform().inverse();
 if(![inverse.a,inverse.b,inverse.c,inverse.d,inverse.e,inverse.f].every(Number.isFinite))return null;
 pattern.setTransform(inverse);return pattern;
}
function fillScreenDither(ctx,dpr,path){
 const pattern=screenDitherPattern(ctx,dpr);if(!pattern)return;ctx.fillStyle=pattern;if(path)ctx.fill(path);else ctx.fill();
}
// Draw a single transformed silhouette in the same unrotated coordinate
// system as coins and ledges. Avoid a rotated clip + separate pattern fill,
// which can introduce raster seams on fractional angles.
function drawPlaneShadow(ctx,G,x,y,rotation,jiggle,scale){
 const dpr=G.dpr||1,pattern=objectDitherPattern(ctx,dpr);if(!pattern)return;
 const skin=SKIN_MAP[G.skin]||SKINS[0],sx=scale*jiggle.sx,sy=scale*jiggle.sy;
 const p=stableRenderOrigin(G,x,y),c=Math.cos(rotation),s=Math.sin(rotation);
 const tx=x+shadowSettings.x-p.x+c*jiggle.x-s*jiggle.y,ty=y+shadowSettings.y-p.y+s*jiggle.x+c*jiggle.y;
 const a=c*sx,b=s*sx,d=c*sy,e=-s*sy;
 ctx.save();
 try{
   ctx.translate(p.x,p.y);ctx.fillStyle=pattern;
   if(skin[0]!=='classic'&&typeof Path2D!=='undefined'&&typeof DOMMatrix!=='undefined'&&typeof Path2D.prototype.addPath==='function'){
     let art=skinCache[skin[0]];if(!art)art=skinCache[skin[0]]={outline:new Path2D(skin[5]),layers:skinLayers(skin).map(l=>({...l,path:new Path2D(l.d)}))};
     const shape=new Path2D();
     const matrix=new DOMMatrix([a,b,e,d,tx,ty]).scale(.55,.55).translate(-24,-24);
     shape.addPath(art.outline,matrix);ctx.fill(shape);
   }else{
     // Classic path (also the compatibility fallback), transformed directly
     // rather than rotating the canvas or the pattern.
     const points=[[0,14],[11,-4],[3,-8],[0,-6],[-3,-8],[-11,-4]];
     ctx.beginPath();for(let i=0;i<points.length;i++){const [u,v]=points[i],px=a*u+e*v+tx,py=b*u+d*v+ty;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}ctx.closePath();ctx.fill();
   }
 }finally{ctx.restore();}
}
// Cosmetic remote planes, drawn behind the local obstacles and never registered as colliders.
let ghostWorld=null,replayWorld=null;
function drawRemotePilots(ctx,G){
 if(G.phase==='over')return;
 const now=performance.now(),live=ghostWorld?.store.visible(G.cameraY,G.H,now,G.seed)||[],replays=replayWorld?.visible(G,now)||[],pilots=typeof combineVisiblePilots==='function'?combineVisiblePilots(live,replays):[];
 for(const {peer,pos} of pilots){
  const fx=peer.fx,age=fx?(now-fx.start)/1000:Infinity;
  const alpha=.42*clamp((6000-(now-peer.last))/1200,0,1)*(peer.launchAlpha??1);
  const y=pos.y-G.cameraY,skin=Object.hasOwn(SKIN_MAP,peer.skin)?peer.skin:'classic';
  if(fx&&age<.55){
   const p=clamp(age/.55,0,1),r=9+40*easeOutCubic(p),x=fx.x,sy=fx.y-G.cameraY;ctx.save();ctx.globalAlpha=alpha*(1-p);ctx.strokeStyle=fx.type==='hit'?'#E03438':'#555';ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(x,sy,r,0,Math.PI*2);ctx.stroke();ctx.fillStyle=ctx.strokeStyle;
   for(let i=0;i<8;i++){const a=i*Math.PI/4+.3;ctx.save();ctx.translate(x+Math.cos(a)*r,sy+Math.sin(a)*r);ctx.rotate(a+p*2);ctx.fillRect(-1.5,-1.5,3,3);ctx.restore();}ctx.restore();
  }
  if(peer.phase==='dead'){
   if(age<.55&&fx){ctx.save();ctx.globalAlpha=alpha*(1-age/.55);ctx.fillStyle='#555';for(let i=0;i<5;i++){const a=i*Math.PI*2/5+.4,d=6+age*75;ctx.save();ctx.translate(fx.x+Math.cos(a)*d,fx.y-G.cameraY+Math.sin(a)*d);ctx.rotate(a+age*4);ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(4,3);ctx.lineTo(-3,3);ctx.closePath();ctx.fill();ctx.restore();}ctx.restore();}continue;
  }
  const jiggle=damageJiggle(fx?.type==='hit'?age:Infinity),rot=(90-pos.a*22.5)*Math.PI/180;
  ctx.save();ctx.globalAlpha=alpha;ctx.translate(pos.x,y);ctx.rotate(rot+jiggle.rotation);ctx.translate(jiggle.x,jiggle.y);ctx.scale(jiggle.sx,jiggle.sy);drawSkin(ctx,skin,fx?.type==='hit'&&age<.3);ctx.restore();
  ctx.save();ctx.globalAlpha=Math.min(.72,alpha*1.55);ctx.font='600 9px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.lineJoin='round';const name=peer.name||'Pilot',half=Math.min(65,ctx.measureText(name).width/2),labelX=clamp(pos.x,G.wallL+half+3,G.wallR-half-3);ctx.strokeStyle='#fff';ctx.lineWidth=2.5;ctx.strokeText(name,labelX,y-18,130);ctx.fillStyle='#333';ctx.fillText(name,labelX,y-18,130);ctx.restore();
 }
}
function backgroundPhase(G){return ((G.cameraY+G.idleScroll)%BG_SPACING+BG_SPACING)%BG_SPACING;}
// Ramp the real simulation together with the scrolling camera so background and objects remain aligned.
function startSpeedFactor(t){const p=clamp(t/START_SPEED_RAMP,0,1),e=p*p*(3-2*p);return IDLE_SCROLL_SPEED/MAX_SPEED+(1-IDLE_SCROLL_SPEED/MAX_SPEED)*e;}
function tickIdleFlight(G,dt){G.idleTime+=dt;G.idleScroll=(G.idleScroll+IDLE_SCROLL_SPEED*dt)%BG_SPACING;}
function drawScene(ctx,G){const{W,H}=G;ctx.setTransform(G.dpr,0,0,G.dpr,-G.wallL*G.dpr,0);ctx.fillStyle='#FFFFFF';ctx.fillRect(0,0,W,H);const spacing=BG_SPACING,off=backgroundPhase(G),columns=Math.max(1,Math.floor((G.wallR-G.wallL)/spacing)),firstX=(G.wallL+G.wallR-(columns-1)*spacing)/2;ctx.fillStyle='#E5E5E5';ctx.beginPath();for(let sy=-off;sy<H+spacing;sy+=spacing){for(let col=0;col<columns;col++){const sx=firstX+col*spacing;ctx.moveTo(sx+1.5,sy);ctx.arc(sx,sy,1.5,0,Math.PI*2);}}ctx.fill();/* Background decorations intentionally not rendered; keep generator RNG sequence unchanged. */
drawFloorLayer(ctx,G,true);drawRemotePilots(ctx,G);drawFloorLayer(ctx,G,false);drawSpikes(ctx,G);drawSaws(ctx,G);
if(G.coins)drawCoins(ctx,G);
if(G.trailEnabled&&G.trail.length>1&&G.phase!=='crashed'&&G.phase!=='over'){for(const t of trailDots(G)){const sy=t.y-G.cameraY,frac=t.frac,radius=Math.max(0.5+frac*1.5,0.75/Math.max(0.1,G.dpr)),trailFade=G.phase==='starting'?clamp((G.startElapsed-0.3)/0.3,0,1):1;ctx.globalAlpha=(0.2+frac*0.6)*trailFade;ctx.fillStyle='#B8B8B8';ctx.beginPath();ctx.arc(t.x,sy,radius,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;}
if(G.damageFx)drawDamageFx(ctx,G);
if(G.impactFx)drawImpactFx(ctx,G);
if(G.fragments.length){ctx.save();for(const fr of G.fragments){ctx.save();ctx.translate(fr.x+shadowSettings.x*5/6,fr.y-G.cameraY+shadowSettings.y*6/7);ctx.rotate(fr.rot);ctx.beginPath();ctx.moveTo(fr.pts[0][0],fr.pts[0][1]);for(let i=1;i<fr.pts.length;i++)ctx.lineTo(fr.pts[i][0],fr.pts[i][1]);ctx.closePath();fillScreenDither(ctx,G.dpr);ctx.restore();}ctx.restore();ctx.fillStyle='#111111';for(const fr of G.fragments){const sy=fr.y-G.cameraY;ctx.save();ctx.translate(fr.x,sy);ctx.rotate(fr.rot);ctx.beginPath();ctx.moveTo(fr.pts[0][0],fr.pts[0][1]);for(let i=1;i<fr.pts.length;i++)ctx.lineTo(fr.pts[i][0],fr.pts[i][1]);ctx.closePath();ctx.fill();ctx.restore();}return;}
const deg=-90+G.angleIndex*22.5,a=deg*Math.PI/180,sx=G.planeX,sy=G.planeY-G.cameraY;let planeScale=1;if(G.phase==='ready')planeScale=1+0.015*(1-Math.cos(2*Math.PI*G.idleTime/2.5));else if(G.phase==='starting')planeScale=1+(G.transitionStartScale-1)*(1-easeOutCubic(Math.min(G.startElapsed/0.1,1)));const damageAge=G.damageFx?.t??Infinity,jiggle=damageJiggle(damageAge);
drawPlaneShadow(ctx,G,sx,sy,-a+jiggle.rotation,jiggle,planeScale);
ctx.save();ctx.translate(sx,sy);ctx.rotate(-a+jiggle.rotation);ctx.translate(jiggle.x,jiggle.y);ctx.scale(planeScale*jiggle.sx,planeScale*jiggle.sy);
if(G.invulnerable>0&&damageAge>=.30)ctx.globalAlpha=.75+.25*Math.cos(G.invulnerable*22);
drawSkin(ctx,G.skin,damageAge<.30);ctx.restore();}
function makeFragments(G){const shapes=[[[0,0],[9,-3],[2,-8]],[[0,0],[-9,-3],[-2,-8]],[[0,0],[6,6],[-2,8]],[[0,0],[-6,6],[2,8]],[[-3,-2],[3,-2],[3,3],[-3,3]]],frags=[];for(let i=0;i<5;i++){const ang=i/5*Math.PI*2+0.4,speed=42+G.rng()*48;frags.push({x:G.planeX,y:G.planeY,vx:Math.cos(ang)*speed,vy:Math.sin(ang)*speed*0.6+18,rot:G.rng()*Math.PI,vr:(G.rng()-0.5)*5,pts:shapes[i],kind:i});}return frags;}

/* Minimal monochrome impact: one expanding ring and eight graphic accents.
   Independent visual RNG leaves procedural generation unchanged. */
const IMPACT_DURATION=0.5;
function makeImpactFx(G){
  const rng=mulberry32((Date.now()^Math.round(G.planeX*71)^Math.round(G.planeY*37))>>>0);
  const shapes=[],count=8,offset=rng()*Math.PI*2;
  for(let i=0;i<count;i++){
    const angle=offset+i/count*Math.PI*2+(rng()-0.5)*0.28;
    shapes.push({kind:i%3,angle,distance:27+rng()*31,size:2.2+rng()*2.4,rotation:rng()*Math.PI*2,spin:(rng()-0.5)*2.4,alpha:0.48+rng()*0.32});
  }
  return {x:clamp(G.planeX,G.wallL,G.wallR),y:G.planeY,shapes};
}
function drawImpactFx(ctx,G){
  const fx=G.impactFx;
  if(!fx||G.phase!=='crashed')return;
  drawImpactBurst(ctx,fx,G.cameraY,G.crashElapsed/IMPACT_DURATION,'#111111','#444444',G.dpr);
}
function drawImpactBurst(ctx,fx,cameraY,progress,color,detailColor,dpr){
  const p=clamp(progress,0,1);
  if(p>=1)return;
  const travel=easeOutCubic(p),fade=1-p,sy=fx.y-cameraY;
  ctx.save();
  const ringPattern=screenDitherPattern(ctx,dpr,detailColor);
  if(ringPattern){ctx.save();ctx.strokeStyle=ringPattern;ctx.globalAlpha=.44*Math.pow(fade,1.4);ctx.lineWidth=2.2*(1-p*.45);ctx.beginPath();ctx.arc(fx.x-1.5,sy+2,9+travel*53,0,Math.PI*2);ctx.stroke();ctx.restore();}
  ctx.strokeStyle=color;
  ctx.lineWidth=1.55*(1-p*0.45);
  ctx.globalAlpha=0.62*Math.pow(fade,1.4);
  ctx.beginPath();
  ctx.arc(fx.x,sy,9+travel*53,0,Math.PI*2);
  ctx.stroke();
  ctx.restore();
  for(const s of fx.shapes){
    const d=7+s.distance*travel;
    const size=s.size*(1-p*0.45);
    ctx.save();
    ctx.translate(fx.x+Math.cos(s.angle)*d,sy+Math.sin(s.angle)*d);
    ctx.rotate(s.rotation+s.spin*p);
    ctx.globalAlpha=s.alpha*Math.pow(fade,1.1);
    ctx.fillStyle=color;
    ctx.strokeStyle=detailColor;
    ctx.lineWidth=1.05;
    ctx.lineCap='round';
    ctx.beginPath();
    if(s.kind===0){
      ctx.moveTo(0,-size);
      ctx.lineTo(size*0.85,size*0.65);
      ctx.lineTo(-size*0.85,size*0.65);
      ctx.closePath();
      ctx.fill();
      const dots=screenDitherPattern(ctx,dpr,detailColor);if(dots){ctx.save();ctx.strokeStyle=dots;ctx.lineWidth=2;ctx.stroke();ctx.restore();}
    }else if(s.kind===1){
      ctx.moveTo(0,-size);
      ctx.lineTo(size*0.72,0);
      ctx.lineTo(0,size);
      ctx.lineTo(-size*0.72,0);
      ctx.closePath();
      ctx.stroke();
    }else{
      ctx.moveTo(-size,0);
      ctx.lineTo(size,0);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/* Browser integration */
function fitResultsScale(natural,available){return natural>0?Math.min(1,Math.max(0,available)/natural):1;}
// UI motion uses presentation-only counters; actual balance and purchases stay synchronous.
function counterAt(from,to,t){return Math.round(from+(to-from)*easeOutCubic(clamp(t,0,1)));}
function mountGame(){
 const challenge=PaperPlaneChallenge.parse(location.search),fair=challenge.kind!=='classic';
 const courseProps={mode:challenge.kind,...(fair?{course_day:Math.floor(Date.parse(challenge.day+'T00:00:00Z')/86400000),...(challenge.target!==null?{target_score:challenge.target}:{})}:{})};
 function gameAnalytics(event,properties={}){try{window.SiteAnalytics?.capture(event,{game:'paper_plane',...courseProps,...properties});}catch{}}
 const $=id=>document.getElementById(id),frame=$('frame'),stage=$('stage'),canvas=$('canvas'),ctx=canvas.getContext('2d'),intro=$('intro'),hud=$('hud'),scoreEl=$('score'),ring=$('ring'),bestEl=$('best'),over=$('over'),overScore=$('over-score'),overBest=$('over-best'),newBestEl=$('new-best'),retry=$('retry'),wallet=$('wallet-value'),abilities=$('abilities'),collection=$('collection'),collectionGrid=$('collection-grid'),collectionCount=$('collection-count');
 if(!ctx)throw new Error('Canvas unavailable');
 let progress=loadProgress(),G=createState(WORLD_WIDTH,VIEW_HEIGHT,fair?challenge.seed:(typeof paperPlaneReplaySeed==='function'?paperPlaneReplaySeed():(Date.now()^0x9e3779b9)>>>0)),best=loadBest(),isNewBest=false,hold={timer:null,side:0,pointerId:null,key:null},scoreAnim=null,ringAnim=null,offers=[],touches=new Set(),arrowKeys=new Set();
 const fairProgress=()=>({...progress,upgrades:{magnet:0,life:0,brake:0}});
 function initializeFlight(g){initRun(g,fair?fairProgress():progress);if(fair)g.coins=[];}
 initializeFlight(G);
 if(!fair&&typeof PaperPlaneGhostWorld!=='undefined')ghostWorld=new PaperPlaneGhostWorld();
 if(!fair&&typeof PaperPlaneReplayWorld!=='undefined')replayWorld=new PaperPlaneReplayWorld(G.seed);
 const coach=$('steer-coach'),steerDemo=$('steer-demo'),instruction=$('steer-instruction');
 const tutorialKey='paper-plane-steering-score-learned-v2',brakeTutorialKey='paper-plane-brake-learned-v1';
 function tutorialRead(key){try{return localStorage.getItem(key)==='1';}catch{return false;}}
 function tutorialWrite(key){try{localStorage.setItem(key,'1');}catch{}}
 let holdLearned=best>5||tutorialRead(tutorialKey),brakeLearned=tutorialRead(brakeTutorialKey),tutorialInput=window.matchMedia?.('(pointer: coarse)').matches?'touch':'keyboard',coachUntil=0,coachKind='',nextBrakeHint=Infinity;
 function setTutorialInput(mode){tutorialInput=mode;steerDemo.classList.toggle('is-keyboard',mode==='keyboard');instruction.textContent=mode==='keyboard'?'Hold ← or → to steer.':'Tap & hold to steer';}
 setTutorialInput(tutorialInput);
 function hideCoach(){coach.hidden=true;coachKind='';coachUntil=0;}
 function showCoach(kind,message,now,duration){coachKind=kind;coach.textContent=message;coach.hidden=false;coachUntil=now+duration;if(!reduced&&coach.animate)coach.animate([{opacity:0,transform:'translate(-50%,5px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:180,easing:'ease-out'});}
 function learnHold(){if(holdLearned)return;holdLearned=true;tutorialWrite(tutorialKey);if(coachKind==='hold')hideCoach();}
 function syncSteeringTutorial(){if(G.score>5)learnHold();const visible=!holdLearned&&G.score<=3&&['ready','starting','playing'].includes(G.phase);instruction.hidden=!visible;steerDemo.hidden=!visible;} function tickTutorial(now){syncSteeringTutorial();if(!coach.hidden&&now>=coachUntil)hideCoach();if(G.phase==='playing'&&G.brakeReady&&!brakeLearned&&(holdLearned||G.score>3)&&now>=nextBrakeHint&&coach.hidden){nextBrakeHint=Infinity;showCoach('brake',tutorialInput==='keyboard'?'Air Brake: hold both arrow keys.':'Air Brake: hold both sides.',now,4000);}}
 steerDemo.hidden=false;
 const pilotForm=$('pilot-form'),pilotInput=$('pilot-name'),pilotFooter=$('pilot-footer'),pilotDisplay=$('pilot-display'),pilotEdit=$('pilot-edit');
 let pilotName=ghostWorld?.name||loadLocalPilotName();
 function loadLocalPilotName(){try{return safePilotName(localStorage.getItem('paper-plane-pilot-name-v1'));}catch{return '';}}
 function safePilotName(value){return typeof cleanPilotName==='function'?cleanPilotName(value,''):Array.from(String(value||'').trim()).slice(0,16).join('');}
 function storePilotName(value){const name=safePilotName(value);if(!name)return false;pilotName=ghostWorld?ghostWorld.setName(name):name;try{localStorage.setItem('paper-plane-pilot-name-v1',pilotName);}catch{}renderPilotName();return !!pilotName;}
 function renderPilotName(){pilotDisplay.textContent=pilotName||'Set pilot name';}
 function closePilot(){pilotInput.blur();pilotForm.hidden=true;pilotInput.value=pilotName;}
 function savePilotName(){if(!storePilotName(pilotInput.value)){pilotInput.setCustomValidity('Choose a name first.');pilotInput.reportValidity();return;}closePilot();}
 pilotInput.addEventListener('input',()=>pilotInput.setCustomValidity(''));
 pilotEdit.addEventListener('click',()=>{if(G.phase!=='ready'||!rankModal.hidden||!collection.hidden)return;endHold();pilotInput.value=pilotName;pilotForm.hidden=false;try{pilotInput.focus({preventScroll:true});}catch{pilotInput.focus();}});
 $('pilot-cancel').addEventListener('click',closePilot);
 pilotForm.addEventListener('click',e=>{if(e.target===pilotForm)closePilot();});
 pilotForm.addEventListener('submit',e=>{e.preventDefault();savePilotName();});
 renderPilotName();
 const rankClient=typeof PaperPlaneRank!=='undefined'?new PaperPlaneRank():null,rankModal=$('ranking');let rankPeriod='all',rankEpoch=0,rankSession=null,rankResultEpoch=0,rankPending=null,recordRank=null,recordView=false,recordSettled=false;
 const dailyRankClient=fair&&typeof PaperPlaneDailyRank!=='undefined'?new PaperPlaneDailyRank():null;
 let dailySession=null,dailyResult=null,dailyBest=fair?(PaperPlaneChallenge.read()[challenge.day]??0):0,dailyRequestEpoch=0;
 function dailyRankMessage(message){const p=document.createElement('p');p.textContent=message;$('challenge-board-list').replaceChildren(p);}
 function renderDailyRank(data){
   const rows=$('challenge-board-list');rows.replaceChildren();
   const list=Array.isArray(data?.top)?data.top:[],me=data?.me;
   function row(item){const el=document.createElement('div');el.className='challenge-row'+(item.you?' you':'');for(const value of [String(item.rank).padStart(2,'0'),String(item.name||'Pilot')+(item.you?' · YOU':''),formatScore(item.score)]){const span=document.createElement('span');span.textContent=value;el.append(span);}rows.append(el);}
   for(const item of list.slice(0,100))row(item);
   if(me&&!list.some(r=>r.you))row({...me,you:true});
   if(!rows.children.length)dailyRankMessage('No ranked flights on this course yet.');
 }
 async function loadDailyRank(runResult=dailyResult){
   const epoch=++dailyRequestEpoch;dailyRankMessage('Loading daily rankings…');
   if(!dailyRankClient){dailyRankMessage('Daily rankings unavailable on this device.');return;}
   try{
     const submission=runResult?await runResult.catch(()=>null):null;
     const data=await dailyRankClient.read(challenge.day);
     if(epoch===dailyRequestEpoch&&G.phase==='over'){
       renderDailyRank(data);
       if(!submission?.ok){const note=document.createElement('p');note.textContent='This flight could not be ranked. You can try again.';$('challenge-board-list').prepend(note);}
     }
   }catch{if(epoch===dailyRequestEpoch&&G.phase==='over')dailyRankMessage('Daily rankings unavailable. Your personal best is saved on this device.');}
 }
 const recordKey='paper-plane-pending-name-v1' ,recordBanner=$('rank-record'),recordStatus=$('rank-record-status'),recordForm=$('rank-name-form'),recordInput=$('rank-name-input'),recordContinue=$('rank-continue'),rankClose=$('rank-close');
 function rememberRecord(record){try{localStorage.setItem(recordKey,JSON.stringify({score:record.score,skin:record.skin,run:record.session?.run||null}));}catch{}}
 function forgetRecord(){try{localStorage.removeItem(recordKey);}catch{}}
 function restoreRecord(){try{const p=JSON.parse(localStorage.getItem(recordKey)||'null');if(!p||!Number.isSafeInteger(p.score)||p.score<=0)return null;const run=typeof p.run==='string'&&/^[0-9a-f-]{36}$/i.test(p.run)?p.run:null;return {score:p.score,skin:Object.hasOwn(SKIN_MAP,p.skin)?p.skin:'classic',session:run?{run,started:Promise.resolve({ok:true})}:null,before:readPreviousRank(),result:null};}catch{return null;}}
 function readPreviousRank(){return rankClient?rankClient.read('all').catch(()=>null):Promise.resolve(null);}
 function rankRow(item){const row=document.createElement('div');row.className='rank-row'+(item.you?' is-you':'');const pos=document.createElement('span');pos.className='rank-pos';pos.textContent=String(item.rank).padStart(2,'0');const art=document.createElement('span');art.className='rank-art';art.innerHTML=skinSvg(Object.hasOwn(SKIN_MAP,item.skin)?item.skin:'classic',skinPreviewSize.rank);const name=document.createElement('span');name.className='rank-name';name.textContent=item.name+(item.you?' · YOU':'');const score=document.createElement('span');score.className='rank-score';score.textContent=formatScore(item.score);row.append(pos,art,name,score);return row;}
 function fitRankRows(){const rows=$('rank-rows');if(rankModal.hidden)return;rows.style.maxHeight='';const first=rows.querySelector('.rank-row');if(!first)return;const rowHeight=first.offsetHeight;if(rowHeight>0){const fullRows=Math.floor(rows.clientHeight/rowHeight);if(fullRows>0)rows.style.maxHeight=(fullRows*rowHeight)+'px';}}
 function rankMessage(el,message){if(el.id==='rank-rows'){el.style.maxHeight='';}el.replaceChildren();const m=document.createElement('div');m.className='rank-message';m.textContent=message;el.append(m);}

 function showRankRows(data){const rows=$('rank-rows'),me=$('rank-me');rows.replaceChildren();me.replaceChildren();let own=null;for(const item of data.top||[]){const row=rankRow(item);rows.append(row);if(item.you)own=row;}if(!data.top?.length)rankMessage(rows,'No scores yet. Be the first to fly!');if(data.me&&!own){own=rankRow({...data.me,you:true});me.append(own);}rows.scrollTop=0;fitRankRows();return own;}
 function updateRankTabs(){rankModal.querySelectorAll('[data-period]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.period===rankPeriod));b.disabled=recordView;});}
 async function loadRanking(){const epoch=++rankEpoch,rows=$('rank-rows'),me=$('rank-me');updateRankTabs();rankMessage(rows,'Loading…');me.replaceChildren();try{if(!rankClient)throw Error();if(rankPending)await rankPending.catch(()=>{});const data=await rankClient.read(rankPeriod);if(epoch!==rankEpoch||rankModal.hidden||recordView)return;showRankRows(data);}catch{if(epoch===rankEpoch&&!rankModal.hidden&&!recordView)rankMessage(rows,'Ranking unavailable. Try again.');}}
 function updateRecordControls(){recordBanner.hidden=!recordView;recordForm.hidden=!recordView||!!pilotName;recordContinue.hidden=!recordView||!pilotName;recordContinue.disabled=!recordSettled;rankClose.hidden=recordView;updateRankTabs();fitRankRows();}
 function openRanking(record=false){const special=record===true&&!!recordRank;if(fair||!['ready','over'].includes(G.phase)||!pilotForm.hidden||!collection.hidden||!rankModal.hidden)return;endHold();rankPeriod='all';recordView=special;recordSettled=false;rankModal.hidden=false;gameAnalytics('leaderboard_open',{phase:G.phase});updateRecordControls();enter(rankModal,0,0,170);enter(rankModal.querySelector('.rank-panel'),0,8,260);if(special){$('rank-record-score').textContent='NEW PERSONAL BEST · '+formatScore(recordRank.score);recordStatus.hidden=false;recordStatus.textContent=pilotName?'Finding your new position…':'Choose a public nickname to post your score.';recordInput.value='';recordInput.setCustomValidity('');rankMessage($('rank-rows'),pilotName?'Updating leaderboard…':'Your new score is ready!');$('rank-me').replaceChildren();if(pilotName)revealRecord();else{const epoch=++rankEpoch;recordRank.before.then(data=>{if(epoch!==rankEpoch||rankModal.hidden||!recordView||pilotName||!data)return;showRankRows(data);});}}else loadRanking();}
 function closeRanking(){if(recordView&&(!pilotName||!recordSettled))return;clearRankCelebration();rankEpoch++;rankModal.hidden=true;recordView=false;recordSettled=false;updateRecordControls();}
 function showRankResult(data,epoch){if(epoch!==rankResultEpoch)return;$('result-rank-text').textContent=data?.me?'GLOBAL RANK #'+data.me.rank:data?'UNRANKED':'GLOBAL RANK · UNAVAILABLE';}
 function sendRank(run,name){const epoch=++rankResultEpoch;$('result-rank-text').textContent='GLOBAL RANK · CHECKING…';const p=(rankClient&&name&&run.session?rankClient.finish(run.session,name,run.skin,run.score).then(()=>rankClient.read('all')):Promise.reject(Error('Ranking unavailable'))).then(data=>{showRankResult(data,epoch);return data;}).catch(()=>{showRankResult(null,epoch);return null;});rankPending=p;return p;}
 function beginRecordSubmission(record){if(!record.result){record.result=record.before.then(()=>sendRank(record,pilotName));}return record.result;}
 function clearRankCelebration(){
   rankCelebration=null;rankConfetti.replaceChildren();stage.querySelector('#rank-celebration')?.remove();
 }
 function celebrateRank(){
   if(reduced)return;
   stage.querySelector('#rank-celebration')?.remove();
   const layer=document.createElement('canvas');
   layer.id='rank-celebration';layer.setAttribute('aria-hidden','true');
   Object.assign(layer.style,{position:'absolute',inset:'0',width:'100%',height:'100%',zIndex:'999',pointerEvents:'none'});
   stage.append(layer);
   const c=layer.getContext('2d');if(!c){layer.remove();return;}
   const w=stage.clientWidth,h=stage.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1);
   layer.width=Math.round(w*dpr);layer.height=Math.round(h*dpr);c.scale(dpr,dpr);
   const rand=(a,b)=>a+Math.random()*(b-a),pieces=[],rings=[];
   const palette=['#FF496C','#FFB52E','#F9D84A','#38C98A','#35A7FF','#7965F2','#F36FC5'];
   const sources=[[.08,.24],[.92,.35],[.12,.76],[.88,.83],[.5,.48]];
   sources.forEach(([x,y],j)=>{
     const delay=j*.13;
     rings.push({x:x*w,y:y*h,delay});
     for(let i=0;i<22;i++){
       const angle=rand(0,Math.PI*2),speed=rand(55,205);
       pieces.push({x:x*w,y:y*h,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-65,delay:delay+rand(0,.09),life:rand(1.05,1.85),size:rand(2,5.4),angle:rand(0,Math.PI*2),spin:rand(-7,7),phase:rand(0,6.28),kind:i%3,color:palette[Math.floor(rand(0,palette.length))]});
     }
   });
   let start=null,last=null;
   function tick(now){
     if(!layer.isConnected||rankModal.hidden){layer.remove();return;}
     if(start===null){start=last=now;}
     const t=(now-start)/1000,dt=Math.min(.035,(now-last)/1000);last=now;
     c.clearRect(0,0,w,h);
     for(const r of rings){const p=(t-r.delay)/.55;if(p<0||p>=1)continue;c.save();c.globalAlpha=.42*Math.pow(1-p,1.4);c.strokeStyle='#111';c.lineWidth=1.3*(1-p*.45);c.beginPath();c.arc(r.x,r.y,8+easeOutCubic(p)*49,0,Math.PI*2);c.stroke();c.restore();}
     for(const p of pieces){
       const age=t-p.delay;if(age<0||age>=p.life)continue;
       p.vx+=(Math.sin(age*9+p.phase)*55-p.vx*1.65)*dt;
       p.vy+=(125-p.vy*.85)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.angle+=p.spin*dt;
       const fade=Math.min(1,age/.045,(p.life-age)/.42),s=p.size*(1-.23*age/p.life);
       c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.scale(.28+.72*Math.abs(Math.cos(age*6+p.phase)),1);c.globalAlpha=.85*fade;c.fillStyle=p.color;c.strokeStyle=p.color;c.lineWidth=1.15;c.lineCap='round';c.beginPath();
       if(p.kind===0){c.moveTo(0,-s);c.lineTo(s*.85,s*.65);c.lineTo(-s*.85,s*.65);c.closePath();c.fill();}
       else if(p.kind===1){c.moveTo(0,-s);c.lineTo(s*.72,0);c.lineTo(0,s);c.lineTo(-s*.72,0);c.closePath();c.stroke();}
       else{c.moveTo(-s,0);c.lineTo(s,0);c.stroke();}
       c.restore();
     }
     if(t<2.6)requestAnimationFrame(tick);else layer.remove();
   }
   requestAnimationFrame(tick);
 }
 function burstRankConfetti(row){if(row?.isConnected)celebrateRank();}
 function tickRankCelebration(now){
   const fx=rankCelebration;if(!fx)return;
   if(rankModal.hidden||!recordView||fx.epoch!==rankEpoch||!fx.row.isConnected){clearRankCelebration();return;}
   const elapsed=now-fx.start;
   if(!fx.landed){
     // The rank counter uses the same easing/duration. Play a short tick only
     // when the displayed position improves, with a cap for large jumps.
     const pos=Number(fx.row.querySelector('.rank-pos').textContent);
     if(!reduced&&fx.climbing&&Number.isFinite(pos)&&pos<fx.lastRank&&elapsed<850&&now-fx.lastTick>=75&&fx.ticks<6){
       fx.lastRank=pos;fx.lastTick=now;fx.ticks++;sfx.rankStep((fx.oldRank-pos)/(fx.oldRank-fx.newRank));
     }
     if(elapsed>=850||reduced){
       fx.landed=true;fx.end=now;sfx.rankLand();try{navigator.vibrate?.(14);}catch{}
       burstRankConfetti(fx.row);punch(fx.row.querySelector('.rank-score'),1.12,280);
     }
   }else if(now-fx.end>=2700)clearRankCelebration();
 }
 function animateRecordRow(row,before,after){
   if(!row||!after)return;
   clearRankCelebration();
   const oldRank=before?.me?.rank,oldScore=before?.me?.score,newRank=after.rank;
   const delta=Number.isFinite(oldRank)?Math.max(0,Math.min(9,oldRank-newRank)):3;
   const rows=$('rank-rows');let shift=Math.max(12,delta*30);
   // Make the player's final position visible without scrolling the whole page.
   if(row.parentElement===rows){
     const top=row.offsetTop-rows.offsetTop;
     rows.scrollTop=Math.max(0,Math.min(top-row.offsetHeight*2,rows.scrollHeight-rows.clientHeight));
     const rr=row.getBoundingClientRect(),vr=rows.getBoundingClientRect(),scale=stage.getBoundingClientRect().width/VIEW_WIDTH||1;
     if(rr.top<vr.top)rows.scrollTop+= (rr.top-vr.top)/scale;
     else if(rr.bottom>vr.bottom)rows.scrollTop+=(rr.bottom-vr.bottom)/scale;
     const space=(rows.getBoundingClientRect().bottom-row.getBoundingClientRect().bottom)/scale;
     shift=Math.max(0,Math.min(shift,space));
   }
   animate(row,[{opacity:.15,transform:'translateY('+shift+'px)',backgroundColor:'#fff'},{opacity:1,transform:'translateY(0)',backgroundColor:'#f2c548',offset:.72},{opacity:1,transform:'translateY(0)',backgroundColor:'#efefef'}],{duration:850,easing:ease});
   if(Number.isFinite(oldRank))countTo(row.querySelector('.rank-pos'),newRank,n=>String(n).padStart(2,'0'),720,oldRank);
   if(Number.isFinite(oldScore))countTo(row.querySelector('.rank-score'),after.score,formatScore,720,oldScore);
   rankCelebration={row,epoch:rankEpoch,start:performance.now(),oldRank,newRank,lastRank:oldRank,lastTick:-Infinity,ticks:0,climbing:Number.isFinite(oldRank)&&oldRank>newRank,landed:false,end:null};
   if(reduced)tickRankCelebration(performance.now());
 }
 async function revealRecord(){const record=recordRank,epoch=++rankEpoch;if(!record||!pilotName)return;recordStatus.hidden=false;recordStatus.textContent='Finding your new position…';recordSettled=false;updateRecordControls();rankMessage($('rank-rows'),'Updating leaderboard…');$('rank-me').replaceChildren();const [before,data]=await Promise.all([record.before,beginRecordSubmission(record)]);if(epoch!==rankEpoch||rankModal.hidden||!recordView)return;if(!data?.me){if(data)showRankRows(data);else rankMessage($('rank-rows'),'Ranking unavailable. Your personal best is saved on this device.');recordStatus.textContent='PERSONAL BEST SAVED';recordSettled=true;updateRecordControls();return;}const row=showRankRows(data);recordStatus.textContent='';recordStatus.hidden=true;fitRankRows();animateRecordRow(row,before,data.me);const unlock=()=>{if(epoch===rankEpoch&&!rankModal.hidden){recordSettled=true;updateRecordControls();}};if(reduced)unlock();else setTimeout(unlock,900);}
 recordInput.addEventListener('input',()=>recordInput.setCustomValidity(''));
 recordForm.addEventListener('submit',e=>{e.preventDefault();if(!recordView||!recordRank)return;if(!storePilotName(recordInput.value)){recordInput.setCustomValidity('Choose a name first.');recordInput.reportValidity();return;}recordInput.blur();sfx.resume();forgetRecord();updateRecordControls();revealRecord();});
 recordContinue.addEventListener('click',closeRanking);
 for(const id of ['ready-ranking','over-ranking','result-rank'])$(id).addEventListener('click',()=>openRanking());rankClose.addEventListener('click',closeRanking);rankModal.addEventListener('click',e=>{if(e.target===rankModal)closeRanking();const b=e.target.closest('[data-period]');if(b&&!recordView){rankPeriod=b.dataset.period;loadRanking();}});
 function submitRank(Gc){const session=rankSession;rankSession=null;const run={session,skin:Gc.skin,score:Gc.score};recordRank=null;if(isNewBest){recordRank={...run,before:readPreviousRank(),result:null};if(pilotName)beginRecordSubmission(recordRank);else{rememberRecord(recordRank);$('result-rank-text').textContent='GLOBAL RANK · ADD YOUR NAME';}return;}if(pilotName)sendRank(run,pilotName);else{$('result-rank-text').textContent='GLOBAL RANK · SET A NAME';rankPending=null;}}

 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
 const motion=new WeakMap(),counters=new Map();
 const ease='cubic-bezier(.2,.75,.25,1)',spring='cubic-bezier(.22,1.45,.42,1)';
 let collectionClosing=false,collectionEpoch=0,toastEpoch=0,previousScore=G.score,previousCoins=progress.coins,previousMagnet=null;
 let rewardFx=null,lastPickupHaptic=-Infinity,rankCelebration=null;
 const rankConfetti=$('rank-confetti');
 const purchaseCanvas=$('purchase-impact'),purchaseCtx=purchaseCanvas.getContext('2d');
 const purchaseBursts=[];
 const overBalance=$('over-wallet-value'),earnedLabel=$('earned'),dooberLayer=$('coin-doobers');
 function animate(el,frames,options={}){
   if(!el||reduced||!el.animate)return null;
   motion.get(el)?.cancel();
   const anim=el.animate(frames,{duration:240,easing:ease,...options});motion.set(el,anim);return anim;
 }
 function cancelMotion(el){if(el)motion.get(el)?.cancel();}
 function enter(el,delay=0,dy=9,duration=280){return animate(el,[{opacity:0,transform:'translateY('+dy+'px)'},{opacity:1,transform:'translateY(0)'}],{duration,delay,fill:'backwards'});}
 function punch(el,strength=1.12,duration=240){return animate(el,[{transform:'scale(1)'},{transform:'scale('+strength+')',offset:.3},{transform:'scale(1)'}],{duration,easing:spring});}
 function countTo(el,target,format=String,duration=350,start){
   if(!el)return;
   const old=counters.get(el);
   if(start===undefined&&old?.to===target)return;
   const parsed=Number(el.textContent.replace(/[^0-9-]/g,''));
   const from=start??(old?old.current:Number.isFinite(parsed)?parsed:target);
   if(reduced||from===target){counters.delete(el);el.textContent=format(target);return;}
   el.textContent=format(from);counters.set(el,{from,to:target,current:from,format,start:performance.now(),duration});
 }
 function advanceCounters(now){for(const [el,c] of counters){const t=clamp((now-c.start)/c.duration,0,1),value=counterAt(c.from,c.to,t);if(value!==c.current){c.current=value;el.textContent=c.format(value);}if(t>=1){el.textContent=c.format(c.to);counters.delete(el);}}}
 function showToast(message){
   const el=$('ui-toast'),epoch=++toastEpoch;el.hidden=false;el.textContent=message;
   const a=animate(el,[{opacity:0,transform:'translateY(8px) scale(.97)'},{opacity:1,transform:'translateY(0) scale(1)',offset:.16},{opacity:1,transform:'translateY(0) scale(1)',offset:.8},{opacity:0,transform:'translateY(-5px) scale(.98)'}],{duration:1350,fill:'both'});
   const hide=()=>{if(epoch===toastEpoch){el.hidden=true;cancelMotion(el);}};if(a)a.finished.then(hide,()=>{});else setTimeout(hide,1000);
 }
 function clearToast(){toastEpoch++;cancelMotion($('ui-toast'));$('ui-toast').hidden=true;}
 function playPurchase(){sfx.resume();sfx.tone(659,.08,.055);sfx.tone(880,.1,.06,.06);sfx.tone(1175,.14,.06,.13);try{navigator.vibrate?.(12);}catch{}}
 // Use the exact gameplay impact renderer (ring, dither and geometric debris)
 // on a transparent canvas above the results UI. Purchases remain synchronous.
 function clearPurchaseImpacts(){
   purchaseBursts.length=0;
   if(purchaseCtx){purchaseCtx.setTransform(1,0,0,1,0,0);purchaseCtx.clearRect(0,0,purchaseCanvas.width,purchaseCanvas.height);}
   purchaseCanvas.hidden=true;
 }
 function spawnPurchaseImpact(el){
   if(reduced||!purchaseCtx||!el||G.phase!=='over')return;
   const p=stagePoint(el);
   const fx=makeImpactFx({planeX:p.x,planeY:p.y,wallL:0,wallR:VIEW_WIDTH});
   purchaseBursts.push({fx,start:performance.now()});
   if(purchaseBursts.length>6)purchaseBursts.shift();
   purchaseCanvas.hidden=false;
 }
 function tickPurchaseImpacts(now){
   if(!purchaseBursts.length)return;
   if(G.phase!=='over'||!rankModal.hidden||!collection.hidden){clearPurchaseImpacts();return;}
   const dpr=G.dpr||1,w=Math.max(1,Math.round(VIEW_WIDTH*dpr)),h=Math.max(1,Math.round(VIEW_HEIGHT*dpr));
   if(purchaseCanvas.width!==w)purchaseCanvas.width=w;
   if(purchaseCanvas.height!==h)purchaseCanvas.height=h;
   purchaseCtx.setTransform(1,0,0,1,0,0);purchaseCtx.clearRect(0,0,w,h);
   purchaseCtx.setTransform(dpr,0,0,dpr,0,0);
   for(let i=purchaseBursts.length-1;i>=0;i--){
     const b=purchaseBursts[i],p=(now-b.start)/(IMPACT_DURATION*1000);
     if(p>=1){purchaseBursts.splice(i,1);continue;}
     drawImpactBurst(purchaseCtx,b.fx,0,p,'#F2C548','#9A771B',dpr);
   }
   if(!purchaseBursts.length)clearPurchaseImpacts();
 }
 function purchaseFeedback(card,message){
   if(card){const target=card.querySelector('button[data-upgrade]')||card.querySelector('svg')||card;spawnPurchaseImpact(target);animate(card,[{transform:'scale(.97)',backgroundColor:'#fff5cf',borderColor:'#111'},{transform:'scale(1.025)',offset:.35,backgroundColor:'#fff8dc',borderColor:'#111'},{transform:'scale(1)'}],{duration:480,easing:ease});punch(target,1.18,350);const last=card.querySelector('.levels i.filled:last-of-type')||Array.from(card.querySelectorAll('.levels i.filled')).pop();if(last)punch(last,1.45,300);}
   punch($('over-wallet'),1.10,260);playPurchase();showToast(message);
 }
 function introMotion(){enter(intro.querySelector('h1'),0,11,360);enter($('game-credit'),210,4,320);enter($('mode-extra'),70,6,320);enter(intro.querySelector('.subtitle'),85,8,320);enter($('mode-context'),100,7,320);enter($('daily-start-prompt'),145,6,320);enter($('daily-entry').querySelector(fair?'#challenge-classic':'#daily-link'),170,5,280);if(!holdLearned){enter(instruction,155,6,320);enter(steerDemo,200,5,300);}animate($('ready-nav'),[{opacity:0,transform:'translate(-50%,7px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:300,delay:150,fill:'backwards'});enter(pilotFooter,170,5,280);enter(hud,40, -6,290);}

 // Presentation only: collectCoins already credits and persists the reward.
 function finishResultReward(){
   if(!rewardFx)return;
   rewardFx=null;dooberLayer.replaceChildren();earnedLabel.hidden=true;earnedLabel.style.opacity='';
   counters.delete(overBalance);overBalance.textContent=String(progress.coins);
 }
 function queueResultReward(amount=G.runCoins,originEl=overScore){
   finishResultReward();const total=Math.max(0,amount);
   earnedLabel.hidden=true;if(!total)return;
   counters.delete(overBalance);overBalance.textContent=String(Math.max(0,progress.coins-total));
   rewardFx={total,originEl,delivered:0,start:null,end:null,particles:[],bursts:[],lastHaptic:-Infinity};
 }
 function stagePoint(el){
   const r=el.getBoundingClientRect(),s=stage.getBoundingClientRect(),scale=s.width/VIEW_WIDTH||1;
   return {x:(r.left+r.width/2-s.left)/scale,y:(r.top+r.height/2-s.top)/scale};
 }
 function rewardArrivalFeedback(fx,now,final){
   sfx.rewardArrival(fx.delivered/fx.total,final);
   if(now-fx.lastHaptic>=65){fx.lastHaptic=now;try{navigator.vibrate?.(final?16:8);}catch{}}
   if(reduced)return;
   const icon=$('over-wallet').querySelector('.coin-icon'),target=stagePoint(icon);
   punch(icon,final?1.42:1.26,final?260:180);
   punch(overBalance,final?1.15:1.08,final?230:150);
   const burst=document.createElement('div');burst.className='coin-arrival-burst'+(final?' is-final':'');
   burst.style.left=target.x+'px';burst.style.top=target.y+'px';
   const ring=document.createElement('i');ring.className='coin-impact-ring';burst.append(ring);
   const flash=document.createElement('i');flash.className='coin-impact-flash';burst.append(flash);
   const count=final?8:5;
   for(let i=0;i<count;i++){
     const spark=document.createElement('i'),a=i*Math.PI*2/count+fx.delivered*.35,d=(final?20:12)+(i%3)*3;
     spark.className='coin-impact-spark';spark.style.setProperty('--spark-x',(Math.cos(a)*d).toFixed(2)+'px');spark.style.setProperty('--spark-y',(Math.sin(a)*d).toFixed(2)+'px');burst.append(spark);
   }
   dooberLayer.append(burst);fx.bursts.push({el:burst,expires:now+400});
   // Bound the number of live effects even for very large rewards.
   while(fx.bursts.length>6)fx.bursts.shift().el.remove();
 }
 function tickResultReward(now){
   const fx=rewardFx;if(!fx||G.phase!=='over')return;
   // New-record dialog takes priority. Start the reward once results are visible.
   if(!rankModal.hidden||!collection.hidden){if(fx.start!==null)finishResultReward();return;}
   while(fx.bursts.length&&fx.bursts[0].expires<=now)fx.bursts.shift().el.remove();
   if(fx.start===null){
     fx.start=now;earnedLabel.textContent='+'+fx.total;earnedLabel.hidden=false;earnedLabel.style.opacity='1';
     if(reduced){fx.delivered=fx.total;overBalance.textContent=String(progress.coins);rewardArrivalFeedback(fx,now,true);fx.end=now;}
     else{
       const count=Math.min(12,fx.total),origin=stagePoint(fx.originEl);
       for(let i=0;i<count;i++){
         const el=document.createElement('i');el.className='coin-doober';el.style.opacity='0';dooberLayer.append(el);
         const value=Math.floor((i+1)*fx.total/count)-Math.floor(i*fx.total/count);
         fx.particles.push({el,value,x:origin.x+(i%5-2)*6,y:origin.y+18+(i%3)*5,delay:160+i*45,duration:530+(i%3)*50,done:false});
       }
     }
   }
   if(fx.end===null){
     const target=stagePoint($('over-wallet').querySelector('.coin-icon'));let arrived=0;
     for(const p of fx.particles){
       if(p.done)continue;
       const t=(now-fx.start-p.delay)/p.duration;if(t<0)continue;
       if(t>=1){p.done=true;p.el.remove();fx.delivered+=p.value;arrived+=p.value;continue;}
       const q=t*t*(3-2*t),u=1-q,cx=p.x+30,cy=Math.min(p.y,target.y)-24;
       const x=u*u*p.x+2*u*q*cx+q*q*target.x,y=u*u*p.y+2*u*q*cy+q*q*target.y;
       p.el.style.opacity='1';p.el.style.transform='translate('+(x-5.5)+'px,'+(y-5.5)+'px) scale('+(1+.2*Math.sin(Math.PI*t))+')';
     }
     if(arrived){overBalance.textContent=String(Math.max(0,progress.coins-(fx.total-fx.delivered)));rewardArrivalFeedback(fx,now,fx.delivered>=fx.total);}
     if(fx.delivered>=fx.total){overBalance.textContent=String(progress.coins);fx.end=now;}
   }
   if(fx.end!==null){const elapsed=now-fx.end;earnedLabel.style.opacity=String(1-clamp((elapsed-1900)/350,0,1));if(elapsed>=2250)finishResultReward();}
 }
 function resultsMotion(){enter(over,0,0,150);enter(over.querySelector('.over-title'),35,7,250);enter(overScore,80,12,360);enter(over.querySelector('.result-meta'),135,6,260);if(isNewBest){enter(newBestEl,230,4,280);punch(newBestEl,1.12,360);}enter($('result-actions'),160,8,290);const sections=over.querySelectorAll('.over-inner section');sections.forEach((el,i)=>enter(el,210+i*90,10,300));$('upgrades').querySelectorAll('.upgrade').forEach((el,i)=>enter(el,240+i*40,5,260));$('shop').querySelectorAll('.offer').forEach((el,i)=>enter(el,320+i*45,6,280));enter($('over-nav'),435,6,260);enter($('more-games'),495,6,260);enter($('result-rank'),190,4,260);
   countTo(overScore,G.score,formatScore,550,0);queueResultReward();
 }
 const coin='<span class="coin-icon" aria-hidden="true"></span>';
 const icons={magnet:'<path d="M5 3v8a7 7 0 0 0 14 0V3h-5v8a2 2 0 0 1-4 0V3Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 7h5m4 0h5" stroke="currentColor" stroke-width="1.5"/>',heart:'<path fill="currentColor" d="M12 22 3.4 13.5C-4 5.9 5.8-3.2 12 5.2 18.2-3.2 28 5.9 20.6 13.5Z"/>',brake:'<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 7v10m6-10v10" stroke="currentColor" stroke-width="2"/>'};
 function persist(){const ok=saveProgress(progress);$('save-warning').hidden=ok;return ok;}
 // Fit the results column to the logical viewport; measure natural layout rather
 // than visual transforms from its entrance animations. Gameplay keeps 9:16.
 function fitResults(){if(over.hidden)return;const inner=over.querySelector('.over-inner'),style=getComputedStyle(over),available=over.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-6;inner.style.transform='';const natural=inner.offsetHeight,scale=fitResultsScale(natural,available);inner.style.transform=scale<1?'scale('+scale+')':'';}
 function resize(){const scale=(frame.getBoundingClientRect().width||VIEW_WIDTH)/VIEW_WIDTH,dpr=Math.min((window.devicePixelRatio||1)*scale,2);stage.style.width=VIEW_WIDTH+'px';stage.style.height=VIEW_HEIGHT+'px';stage.style.transform='scale('+scale+')';canvas.width=Math.max(1,Math.round(VIEW_WIDTH*dpr));canvas.height=Math.max(1,Math.round(VIEW_HEIGHT*dpr));G.H=VIEW_HEIGHT;G.dpr=dpr;G.anchorY=VIEW_HEIGHT*.3;G.cameraY=G.planeY-G.anchorY;drawScene(ctx,G);fitResults();fitRankRows();}
 function updateHud(){
   scoreEl.textContent=formatScore(G.score);bestEl.textContent=(fair?(challenge.target!==null?'BEAT '+formatScore(challenge.target):'DAILY BEST '+formatScore(dailyBest)):'BEST '+formatScore(best));
   if(G.score!==previousScore){if(G.score>previousScore&&G.score%10!==0)punch(scoreEl,1.075,190);previousScore=G.score;}
   if(progress.coins!==previousCoins){countTo(wallet,progress.coins,String,220);if(!rewardFx)countTo(overBalance,progress.coins,String,320);if(progress.coins>previousCoins&&G.phase!=='over')punch($('wallet'),1.12,220);previousCoins=progress.coins;}
   else {if(!counters.has(wallet))wallet.textContent=String(progress.coins);if(!rewardFx&&!counters.has(overBalance))overBalance.textContent=String(progress.coins);}
   const hearts=$('hearts'),count=G.phase==='crashed'||G.phase==='over'?0:G.lives;
   const before=Number(hearts.dataset.count||0);
   if(before>count&&G.phase!=='over'&&G.phase!=='ready'&&!reduced){const children=Array.from(hearts.children).slice(count),stageRect=stage.getBoundingClientRect(),scale=stageRect.width/VIEW_WIDTH||1;for(const child of children){const r=child.getBoundingClientRect(),ghost=child.cloneNode(true);ghost.classList.add('heart-ghost');ghost.style.left=(r.left-stageRect.left)/scale+'px';ghost.style.top=(r.top-stageRect.top)/scale+'px';stage.appendChild(ghost);const a=animate(ghost,[{opacity:1,transform:'scale(1)'},{opacity:1,transform:'scale(1.45)',offset:.25},{opacity:0,transform:'translateY(-12px) scale(.5)'}],{duration:430,fill:'both'});if(a)a.finished.then(()=>ghost.remove(),()=>ghost.remove());else ghost.remove();}}
   hearts.hidden=G.phase==='over'||count===0;
   if(hearts.dataset.count!==String(count)){hearts.dataset.count=String(count);hearts.setAttribute('aria-label',count+' extra '+(count===1?'life':'lives'));hearts.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 22 3.4 13.5C-4 5.9 5.8-3.2 12 5.2 18.2-3.2 28 5.9 20.6 13.5Z"/></svg>'.repeat(count);}
   updateAbilities();
 }
 function updateAbilities(){
   const brake=!fair&&progress.upgrades.brake?(G.brakeTime>0?'SLOW '+G.brakeTime.toFixed(1)+'s':G.brakeReady?'BRAKE READY':'BRAKE USED'):'';
   if(abilities.textContent!==brake)abilities.textContent=brake;
   const level=fair?0:progress.upgrades.magnet,el=$('magnet-hud');el.hidden=!level||G.phase==='over'||G.phase==='crashed';
   if(!el.hidden){const m=magnetIndicator(G,level);if(previousMagnet&&(previousMagnet.cooling!==m.cooling||(!m.cooling&&previousMagnet.fill>m.fill)))punch(el,m.cooling?1.08:1.13,230);previousMagnet=m;el.classList.toggle('cooling',m.cooling);el.classList.toggle('unlimited',m.unlimited);const fills=magnetSegments(m.fill);for(let i=0;i<fills.length;i++){const pip=$('magnet-pip-'+i),width=(fills[i]*100).toFixed(1)+'%';if(pip.style.width!==width)pip.style.width=width;}if(el.getAttribute('aria-label')!==m.description)el.setAttribute('aria-label',m.description);}
 }
 function renderShop(){
   $('collection-button').textContent='COLLECTION  ·  '+String(progress.owned.length).padStart(2,'0')+' / '+SKINS.length;
   $('upgrades').innerHTML=UPGRADE_LIST.map(u=>{
     const lvl=progress.upgrades[u.id],price=u.prices[lvl],max=price===undefined;
     const next=Math.min(lvl+1,5),desc=u.id==='magnet'?('Attract nearby coins · '+(MAGNET_COOLDOWNS[next]===0?'No cooldown':[0,15,11,7,4,0][next]+'s cooldown')):u.desc;
     const bars=Array.from({length:u.prices.length},(_,i)=>'<i class="'+(i<lvl?'filled':'')+'"></i>').join('');
     return '<div class="upgrade"><svg viewBox="0 0 24 24" class="upgrade-icon'+(u.id==='life'?' is-life':'')+'" aria-hidden="true">'+icons[u.icon]+'</svg><div class="upgrade-copy"><strong>'+u.name+'</strong><small>'+desc+'</small></div><div class="levels" aria-label="Level '+lvl+' of '+u.prices.length+'">'+bars+'</div><button class="price" data-upgrade="'+u.id+'" '+(max||progress.coins<price?'disabled':'')+'>'+ (max?'MAX':coin+price)+'</button></div>';
   }).join('');
   $('shop').innerHTML=offers.length?offers.map(id=>{
     const s=SKIN_MAP[id],owned=progress.owned.includes(id);
     return '<div class="offer'+(isPremiumSkin(s)?' is-premium':'')+'">'+skinSvg(id,skinPreviewSize.shop)+'<strong>'+s[1]+(isPremiumSkin(s)?'<span class="premium-mark" title="Premium skin" aria-label="Premium skin">✦</span>':'')+'</strong><button class="price" data-buy="'+id+'" '+(owned||progress.coins<s[2]?'disabled':'')+'>'+(owned?'OWNED':coin+s[2])+'</button></div>';
   }).join(''):'<div class="shop-complete">ALL SKINS COLLECTED</div>';
   updateHud();fitResults();
 }
 const COLLECTION_PAGE_SIZE=20;let collectionPage=0;
 function renderCollection(){
   const pages=Math.ceil(SKINS.length/COLLECTION_PAGE_SIZE);
   collectionPage=clamp(collectionPage,0,pages-1);
   collectionCount.textContent=String(progress.owned.length).padStart(2,'0')+' / '+SKINS.length;
   $('collection-page').textContent=(collectionPage+1)+' / '+pages;
   $('collection-prev').disabled=collectionPage===0;
   $('collection-next').disabled=collectionPage===pages-1;
   collectionGrid.innerHTML=SKINS.slice(collectionPage*COLLECTION_PAGE_SIZE,(collectionPage+1)*COLLECTION_PAGE_SIZE).map(s=>{const owned=progress.owned.includes(s[0]),eq=progress.equipped===s[0];
     return '<button class="collection-item '+(!owned?'locked':eq?'equipped':'')+'" '+(owned?'data-equip="'+s[0]+'"':'disabled aria-label="Locked skin"')+'>'+(owned?skinSvg(s[0],skinPreviewSize.collection)+'<span>'+(eq?'EQUIPPED':s[1])+'</span>':'<b>?</b>')+'</button>';
   }).join('');
 }
 function openCollection(){if(!['ready','over'].includes(G.phase)||!rankModal.hidden||!collection.hidden)return;endHold();collectionEpoch++;collectionClosing=false;collectionPage=Math.floor(Math.max(0,SKINS.findIndex(s=>s[0]===progress.equipped))/COLLECTION_PAGE_SIZE);renderCollection();collection.hidden=false;gameAnalytics('collection_open',{phase:G.phase});animate(collection,[{opacity:0},{opacity:1}],{duration:160});animate(collection.querySelector('.collection-panel'),[{opacity:0,transform:'translateY(12px) scale(.96)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:310,easing:spring});collectionGrid.querySelectorAll('.collection-item').forEach((el,i)=>enter(el,35+Math.min(i,14)*13,5,220));}
 function closeCollection(immediate=false){if(collection.hidden)return;const epoch=++collectionEpoch;collectionClosing=true;const hide=()=>{if(epoch===collectionEpoch){collection.hidden=true;collectionClosing=false;cancelMotion(collection);cancelMotion(collection.querySelector('.collection-panel'));}};if(immediate===true||reduced){hide();return;}animate(collection.querySelector('.collection-panel'),[{transform:'scale(1)'},{transform:'translateY(6px) scale(.97)'}],{duration:145,fill:'forwards'});const a=animate(collection,[{opacity:1},{opacity:0}],{duration:155,fill:'forwards'});if(a)a.finished.then(hide,()=>{});else hide();}
 function refreshChallengeUI(){
   const ready=G.phase==='ready',ended=G.phase==='over',today=PaperPlaneChallenge.today();
   const stats=PaperPlaneChallenge.read(),streak=PaperPlaneChallenge.streak(stats);
   $('daily-link').href=PaperPlaneChallenge.dailyQuery(today);$('challenge-next-day').href=PaperPlaneChallenge.dailyQuery(today);
   $('daily-entry').hidden=!ready;
   $('daily-link').classList.toggle('is-unplayed',!Object.hasOwn(stats,today));
   $('challenge-classic').hidden=!fair;$('daily-link').hidden=fair;
   $('mode-title-text').textContent=fair?'DAILY CHALLENGE':'Tap to start';
   $('mode-context').hidden=!fair;
   $('mode-context').textContent=fair?((challenge.target!==null?'Beat '+formatScore(challenge.target)+' points':'Everyone plays the same track')+'\nOne life, no upgrades'):'';
   $('mode-extra').hidden=!fair;$('daily-start-prompt').hidden=!fair;
   $('mode-extra').textContent=fair?(challenge.day===today?PaperPlaneChallenge.countdown():challenge.day+' · Archived track'):'';
   $('daily-entry-detail').hidden=!streak;
   $('daily-entry-detail').textContent=streak?streak+' day streak':'';
   $('daily-mode-tag').hidden=!fair||ready;$('daily-mode-tag').textContent=fair?(challenge.day===today?'DAILY CHALLENGE':'PAST COURSE'):'';
   $('challenge-summary').hidden=!fair||!ended;$('challenge-board').hidden=!fair||!ended;$('challenge-result-nav').hidden=!fair||!ended;
   $('challenge-next-day').hidden=challenge.day===today;
   $('over-wallet').hidden=fair;$('wallet').hidden=fair;$('result-rank').hidden=fair;
   $('challenge-share-label').hidden=!fair;
   for(const el of over.querySelectorAll('.results-shop,.results-upgrades,#over-nav'))el.hidden=fair;
   if(fair&&ended){
     const won=challenge.target!==null&&G.score>challenge.target;
     const streakLabel=streak+' DAY'+(streak===1?'':'S')+' STREAK';
     $('challenge-summary').hidden=challenge.target===null&&!streak;
     $('challenge-streak-icon').hidden=challenge.target!==null;
     $('challenge-result-title').textContent=challenge.target===null?streakLabel:won?'CHALLENGE BEATEN!':G.score===challenge.target?'TIED · TRY AGAIN':'TARGET '+formatScore(challenge.target);
     $('challenge-result-detail').hidden=challenge.target===null||!streak;
     $('challenge-result-detail').textContent=streakLabel;
     const dayDate=$('challenge-board-date');dayDate.dateTime=challenge.day;
     dayDate.textContent=new Date(challenge.day+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}).toUpperCase();
   }
 }
 function setPhase(p){if(p!=='over'){finishResultReward();clearPurchaseImpacts();}G.phase=p;if(p==='ready'||p==='over'||p==='crashed'){hideCoach();}if(p==='ready'){nextBrakeHint=Infinity;}syncSteeringTutorial();if(p==='playing'&&G.brakeReady&&!brakeLearned)nextBrakeHint=performance.now()+1800;$('game-credit').hidden=p!=='ready';closePilot();pilotFooter.hidden=p!=='ready';intro.hidden=p!=='ready'&&p!=='starting';hud.hidden=p==='over';over.hidden=p!=='over';$('ready-nav').hidden=p!=='ready'||fair;if(p!=='ready'&&p!=='over')closeRanking();abilities.hidden=p==='over'||p==='ready'||fair;
   refreshChallengeUI();if(p==='over'){over.querySelector('.over-title').textContent=fair?'DAILY CHALLENGE':'FLIGHT ENDED';updateShareBonus();overScore.textContent=formatScore(G.score);overBest.textContent=fair?'DAILY BEST '+formatScore(dailyBest):'BEST '+formatScore(best);newBestEl.hidden=!isNewBest;
   if(!fair){offers=makeOffers(progress);renderShop();}else{loadDailyRank();fitResults();}
   resultsMotion();}updateHud();if(p==='ready')introMotion();}
 function endHold(){if(hold.timer!==null){clearInterval(hold.timer);hold.timer=null;}hold.pointerId=null;hold.key=null;}
 function doStep(dir){if(!rankModal.hidden||!pilotForm.hidden||!collection.hidden||G.phase==='crashed'||G.phase==='over')return;if(G.phase==='ready'){sfx.resume();G.transitionStartScale=1+0.015*(1-Math.cos(2*Math.PI*G.idleTime/2.5));G.startElapsed=0;if(fair){
     dailySession=dailyRankClient?.begin(challenge.day)||null;
     gameAnalytics('challenge_start',{skin:G.skin});
   }else rankSession=rankClient?.begin()||null;
   gameAnalytics('game_start',{skin:G.skin});replayWorld?.start(G,pilotName);setPhase('starting');}const ni=clamp(G.angleIndex+dir,0,8);if(ni!==G.angleIndex){G.angleIndex=ni;sfx.click();}}
 function beginHold(dir){const pid=hold.pointerId,k=hold.key;endHold();hold.pointerId=pid;hold.key=k;hold.side=dir;doStep(dir);hold.timer=setInterval(()=>doStep(dir),REPEAT_MS);}
 function activateBrake(){if(!['starting','playing'].includes(G.phase)||!G.brakeReady)return;G.brakeReady=false;G.brakeTime=5;brakeLearned=true;tutorialWrite(brakeTutorialKey);if(coachKind==='brake')hideCoach();sfx.tone(440,.14,.07);updateHud();}
 function resetGame(){if(!rankModal.hidden)return;rankResultEpoch++;closeRanking();recordRank=null;ghostWorld?.nextRun();endHold();touches.clear();arrowKeys.clear();closeCollection(true);clearToast();lastPickupHaptic=-Infinity;counters.clear();stage.querySelectorAll('.heart-ghost').forEach(e=>e.remove());previousMagnet=null;cancelMotion(scoreEl);cancelMotion(over);scoreAnim?.cancel();ringAnim?.cancel();scoreEl.style.transform='';ring.style.transform='';ring.style.opacity='0';const old=G;dailyRequestEpoch++;G=createState(old.W,old.H,old.seed);replayWorld?.prepare();G.dpr=old.dpr;G.trailEnabled=TRAIL_ON;initializeFlight(G);isNewBest=false;intro.style.opacity='';intro.style.transform='';setPhase('ready');}
 function milestone(){scoreAnim?.cancel();ringAnim?.cancel();if(scoreEl.animate){scoreAnim=scoreEl.animate([{transform:'scale(1)'},{transform:'scale(1.2)',offset:.25},{transform:'scale(1)'}],{duration:400,easing:'cubic-bezier(.34,1.56,.64,1)'});ringAnim=ring.animate([{transform:'scale(1)',opacity:.9},{transform:'scale(1.6)',opacity:0}],{duration:450,easing:'ease-out'});}}
 function crash(Gc){arrowKeys.clear();gameAnalytics('game_over',{skin:Gc.skin,score:Gc.score,coins:Gc.runCoins,duration_seconds:Math.round(Gc.elapsed)});setPhase('crashed');endHold();Gc.damageFx=null;Gc.fragments=makeFragments(Gc);Gc.impactFx=makeImpactFx(Gc);Gc.crashElapsed=0;Gc.overShown=false;try{navigator.vibrate?.(30);}catch{}sfx.death();if(fair){
     const saved=PaperPlaneChallenge.record(challenge.day,Gc.score);dailyBest=Math.max(dailyBest,saved.best);isNewBest=!!saved.newBest;
     gameAnalytics('challenge_complete',{score:Gc.score,duration_seconds:Math.round(Gc.elapsed)});
     if(challenge.target!==null&&Gc.score>challenge.target)gameAnalytics('challenge_beaten',{score:Gc.score});
     const session=dailySession;dailySession=null;dailyResult=session&&dailyRankClient?dailyRankClient.finish(session,pilotName||'Pilot',Gc.score):null;dailyResult?.catch(()=>{});
   }else{if(Gc.score>best){best=Gc.score;isNewBest=true;try{window.localStorage.setItem(BEST_KEY,String(best));}catch{}updateHud();}else isNewBest=false;submitRank(Gc);}}
 // Safari can throttle animation frames in Low Power Mode. Keep simulation
 // time separate from the browser's presentation rate, without catching up
 // large background/suspension gaps.
 const MAX_FRAME_DT=.1, SIM_STEP=1/60, STEP_TOLERANCE=.001;
 let last=null;
 function loop(now){
   requestAnimationFrame(loop);
   if(document.visibilityState==='hidden'){last=null;return;}
   const frameDt=last===null?0:clamp((now-last)/1000,0,MAX_FRAME_DT);last=now;
   tickTutorial(now);advanceCounters(now);tickRankCelebration(now);tickResultReward(now);tickPurchaseImpacts(now);
   const Gc=G;
   if(frameDt>0){
     const steps=Math.max(1,Math.ceil(frameDt/(SIM_STEP+STEP_TOLERANCE))),dt=frameDt/steps;
     for(let i=0;i<steps;i++)simulateFrame(Gc,dt,now);
   }
   if(ghostWorld){ghostWorld.tick(Gc,now);const status=$('ghost-status'),n=ghostWorld.store.peers.size;const label=ghostWorld.mode==='online'?(n+1)+' ONLINE':ghostWorld.mode==='local'?'LOCAL TEST · '+(n+1)+' TAB'+(n?'S':''):ghostWorld.mode==='connecting'?'CONNECTING…':'OFFLINE';status.classList.toggle('is-online',ghostWorld.mode==='online');if(status.textContent!==label)status.textContent=label;}
   drawScene(ctx,Gc);
 }
 function simulateFrame(Gc,dt,now){
   replayWorld?.tickAmbient(dt,Gc);
   if(Gc.phase==='ready')tickIdleFlight(Gc,dt);
   if(Gc.phase==='playing'||Gc.phase==='starting'){
     replayWorld?.advance(dt);
     if(Gc.phase==='starting'){Gc.startElapsed+=dt;const p=clamp(Gc.startElapsed/.6,0,1);intro.style.opacity=String(1-p);intro.style.transform='translateY('+(-12*easeOutCubic(p))+'px)';if(Gc.startElapsed>=.6)setPhase('playing');}
     const braking=Gc.brakeTime>0;Gc.brakeTime=Math.max(0,Gc.brakeTime-dt);tickMagnet(Gc,dt);
     Gc.invulnerable=Math.max(0,Gc.invulnerable-dt);if(Gc.damageFx){Gc.damageFx.t+=dt;if(Gc.damageFx.t>=DAMAGE_DURATION)Gc.damageFx=null;}
     const launchFactor=Gc.phase==='starting'?startSpeedFactor(Gc.startElapsed-dt*.5):1;
     const simdt=dt*launchFactor*(braking?.45:1);Gc.elapsed+=simdt;
     const a=(-90+Gc.angleIndex*22.5)*Math.PI/180,vx=Math.sin(a)*MAX_SPEED,vy=Math.max(Math.cos(a)*MAX_SPEED,MIN_VY),dx=vx*simdt,dy=vy*simdt,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/SUBSTEP));
     let crashed=false;
     for(let s=0;s<steps;s++){
       Gc.planeX+=dx/steps;Gc.planeY+=dy/steps;
       if(Gc.invulnerable>0){const oldX=Gc.planeX;Gc.planeX=clamp(oldX,Gc.wallL+14,Gc.wallR-14);if(oldX!==Gc.planeX)Gc.angleIndex=4;}
       else if(checkCollision(Gc)){
         if(absorbHit(Gc)){replayWorld?.capture(Gc,1,true);ghostWorld?.publish(Gc,now,'hit');sfx.damage();try{navigator.vibrate?.(20);}catch{}updateHud();break;}
         crashed=true;break;
       }
       if(!fair&&collectCoins(Gc,progress,simdt/steps)){persist();sfx.coin();if(now-lastPickupHaptic>=45){lastPickupHaptic=now;try{navigator.vibrate?.(10);}catch{}}updateHud();}
       for(const f of Gc.floors){if(!f.passed&&Gc.planeY>f.y+f.thickness){f.passed=true;Gc.score++;syncSteeringTutorial();updateHud();if(Gc.score%10===0){sfx.milestone();milestone();}else sfx.floor();}}
     }
     updateAbilities();Gc.cameraY=Gc.planeY-Gc.anchorY;sampleTrail(Gc);genAhead(Gc);if(!fair)genCoins(Gc);
     for(const c of Gc.coinFx)c.t+=dt;Gc.coinFx=Gc.coinFx.filter(c=>c.t<.28);
     if(crashed){replayWorld?.finish(Gc);crash(Gc);ghostWorld?.publish(Gc,now,'death');updateHud();}else replayWorld?.capture(Gc);
   }else if(Gc.phase==='crashed'){
     if(Gc.crashElapsed<IMPACT_DURATION){Gc.crashElapsed+=dt;for(const fr of Gc.fragments){fr.x+=fr.vx*dt;fr.y+=fr.vy*dt;const drag=Math.pow(.94,dt*60);fr.vx*=drag;fr.vy*=drag;fr.rot+=fr.vr*dt;}for(const c of Gc.coinFx)c.t+=dt;Gc.coinFx=Gc.coinFx.filter(c=>c.t<.28);}
     else if(!Gc.overShown){Gc.overShown=true;Gc.impactFx=null;setPhase('over');if(isNewBest){sfx.best();if(!fair)openRanking(true);}}
   }
 }
 function sideFromEvent(e){const rect=stage.getBoundingClientRect();return e.clientX-rect.left<rect.width/2?-1:1;}
 // Suppress browser text selection and iOS long-press callouts without blocking shop buttons.
 const suppressNativeGesture=e=>{if(e.cancelable)e.preventDefault();};
 for(const type of ['selectstart','contextmenu','dragstart'])frame.addEventListener(type,e=>{if(!e.target.closest?.('#pilot-form,#rank-name-form'))suppressNativeGesture(e);});
 const suppressPlayTouch=e=>{if(rankModal.hidden&&collection.hidden&&['ready','starting','playing','crashed'].includes(G.phase)&&!e.target.closest?.('button,input,a,#pilot-form'))suppressNativeGesture(e);};
 stage.addEventListener('touchstart',suppressPlayTouch,{passive:false});
 stage.addEventListener('touchmove',suppressPlayTouch,{passive:false});
 stage.addEventListener('pointerdown',e=>{
   if(e.target.closest('button,input,a,#pilot-form,#ranking')||!rankModal.hidden||!pilotForm.hidden||!collection.hidden||G.phase==='over'||G.phase==='crashed')return;
   suppressNativeGesture(e);
   touches.add(e.pointerId);if(!e.isPrimary||touches.size>1){activateBrake();return;}setTutorialInput('touch');
   sfx.resume();hold.pointerId=e.pointerId;try{stage.setPointerCapture(e.pointerId);}catch{}beginHold(sideFromEvent(e));
 });
 stage.addEventListener('pointermove',e=>{if(hold.pointerId!==e.pointerId||!['playing','ready','starting'].includes(G.phase))return;const dir=sideFromEvent(e);if(dir!==hold.side)beginHold(dir);});
 const onPointerEnd=e=>{touches.delete(e.pointerId);if(hold.pointerId===e.pointerId)endHold();};
 for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,onPointerEnd);
 window.addEventListener('pointerup',onPointerEnd);window.addEventListener('pointercancel',onPointerEnd);
 window.addEventListener('keydown',e=>{
   if(e.key==='Escape'){arrowKeys.clear();endHold();if(!rankModal.hidden){closeRanking();return;}if(!pilotForm.hidden){closePilot();return;}closeCollection();return;}
   const arrow=e.key==='ArrowLeft'||e.key==='ArrowRight';
   if(!rankModal.hidden||!pilotForm.hidden||!collection.hidden||e.target?.closest?.('input,textarea,select,[contenteditable="true"],#pilot-form'))return;
   if(e.code==='Space'&&['playing','starting'].includes(G.phase)){e.preventDefault();if(!e.repeat)activateBrake();return;}
   if(!arrow)return;
   e.preventDefault();
   if(G.phase==='over'||G.phase==='crashed'||e.repeat||arrowKeys.has(e.key))return;
   arrowKeys.add(e.key);sfx.resume();
   if(arrowKeys.size===2){endHold();activateBrake();return;}setTutorialInput('keyboard');
   hold.key=e.key;beginHold(e.key==='ArrowLeft'?-1:1);
 });
 window.addEventListener('keyup',e=>{
   if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
   const wasChord=arrowKeys.size===2;
   arrowKeys.delete(e.key);
   if(e.key===hold.key)endHold();
   if(wasChord&&arrowKeys.size===1&&['ready','starting','playing'].includes(G.phase)&&rankModal.hidden&&pilotForm.hidden&&collection.hidden){
     const key=arrowKeys.values().next().value;hold.key=key;beginHold(key==='ArrowLeft'?-1:1);
   }
 });
 window.addEventListener('pagehide',()=>ghostWorld?.leave(G,performance.now()));window.addEventListener('blur',()=>{endHold();touches.clear();arrowKeys.clear();});document.addEventListener('visibilitychange',()=>{last=null;if(document.visibilityState!=='visible'){endHold();touches.clear();arrowKeys.clear();}});
 const shareScoreButton=$('share-score'),shareBadge=$('share-bonus'),shareLabel=$('share-bonus-label');
 let sharingScore=false,shareResetTimer=null;
 function updateShareBonus(){
   clearTimeout(shareResetTimer);shareResetTimer=null;
   if(fair){shareBadge.hidden=true;shareScoreButton.setAttribute('aria-label','Challenge a friend to beat this score');shareScoreButton.title='Challenge a friend';return;}
   const now=Date.now(),quota=loadShareQuota(now),available=!!quota&&quota.count<SHARE_LIMIT;
   const eligible=available&&G.runCoins>0&&!G.shareBonusClaimed&&progress.coins<999999999;
   // Advertise available rewards even on zero-coin runs; only a positive bonus uses a slot.
   shareBadge.hidden=!available;
   shareLabel.textContent=G.shareBonusClaimed?'✓':'2×';
   shareScoreButton.classList.toggle('is-claimed',available&&G.shareBonusClaimed);
   const bonus=Math.min(G.runCoins,Math.max(0,999999999-progress.coins));
   const label=eligible?'Share your score for '+bonus+' bonus coins (double this run’s coins) · '+(SHARE_LIMIT-quota.count)+' rewards left':G.shareBonusClaimed&&available?'Share your score again — bonus already claimed':available?'Share your score · '+(SHARE_LIMIT-quota.count)+' rewards left (collect coins to earn 2×)':quota?'Share your score · bonus returns in '+Math.max(1,Math.ceil((quota.resetAt-now)/3600000))+'h':'Share your score · bonus unavailable (storage blocked)';
   shareScoreButton.setAttribute('aria-label',label);shareScoreButton.title=label;
   if(quota?.resetAt>now)shareResetTimer=setTimeout(()=>{if(G.phase==='over')updateShareBonus();},Math.min(2147483647,quota.resetAt-now+25));
 }
 window.addEventListener('storage',e=>{if((e.key===SHARE_QUOTA_KEY||e.key===null)&&G.phase==='over')updateShareBonus();});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&G.phase==='over')updateShareBonus();});
 function awardSharedRun(run){
   if(fair||G!==run||G.phase!=='over')return false;
   const quota=loadShareQuota(),bonus=claimShareBonus(run,progress,quota);
   if(!bonus){updateShareBonus();return false;}
   if(!saveShareQuota(quota)){progress.coins-=bonus;run.shareBonusClaimed=false;updateShareBonus();return false;}
   finishResultReward();
   persist();updateShareBonus();
   queueResultReward(bonus,shareScoreButton);renderShop();
   gameAnalytics('score_share_reward',{score:run.score,skin:run.skin,coins:bonus});
   playPurchase();punch(shareScoreButton,1.12,300);
   showToast('2× COINS · +'+bonus);
   return true;
 }
 shareScoreButton.addEventListener('click',async()=>{
   if(G.phase!=='over'||sharingScore)return;
   sharingScore=true;shareScoreButton.disabled=true;retry.disabled=true;
   const run=G,score=run.score,skin=run.skin;
   let url;
   try{
     url=fair?PaperPlaneChallenge.shareURL(challenge.day,score):'https://danielsantalla.com/playground/paper-plane/?utm_source=paper_plane_share';
     if(fair&&['raw.githack.com','rawcdn.githack.com'].includes(location.hostname))url=location.origin+location.pathname+new URL(url).search;
   }catch{showToast('SCORE CANNOT BE SHARED');sharingScore=false;shareScoreButton.disabled=false;retry.disabled=false;return;}
   const text=fair?'I got '+score+' point'+(score===1?'':'s')+' in Paper Plane 😈\nThink you can beat me? Same track, one life.':'✈ PAPER PLANE\n\nMy score: '+formatScore(score)+'\nCan you beat me?\n\nPlay free:';
   const message=text+(fair?'\n\n':'\n')+url;
   gameAnalytics('score_share_open',{score,skin});if(fair)gameAnalytics('challenge_share_open',{score});
   sfx.resume();sfx.click();
   try{
     if(typeof navigator.share==='function'){
       try{
         let file=null;
         try{if(!fair&&typeof File==='function'&&typeof navigator.canShare==='function')file=createScoreCard(run,best);}catch{}
         if(!fair&&file&&navigator.canShare({files:[file],text:message})){
           await navigator.share({files:[file],text:message});
           gameAnalytics('score_share_card',{score,skin});
         }else{
           await navigator.share({title:'Paper Plane',text,url});
         }
         gameAnalytics('score_share_native',{score,skin});if(fair)gameAnalytics('challenge_share_native',{score});
         awardSharedRun(run);
         return;
       }catch(err){if(err?.name==='AbortError')return;}
     }
     if(navigator.clipboard?.writeText){
       try{
         await navigator.clipboard.writeText(message);
         gameAnalytics('score_share_copy',{score,skin});if(fair)gameAnalytics('challenge_share_copy',{score});
         if(!awardSharedRun(run)&&G===run&&G.phase==='over')showToast('CHALLENGE COPIED');
         return;
       }catch{}
     }
     // Manual selection cannot confirm copying, so no bonus is awarded.
     window.prompt('Copy your challenge:',message);
   }finally{sharingScore=false;shareScoreButton.disabled=false;retry.disabled=false;}
 });
 retry.addEventListener('click',()=>{gameAnalytics('play_again',{previous_score:G.score});sfx.resume();sfx.click();resetGame();});$('collection-button').addEventListener('click',openCollection);$('ready-collection').addEventListener('click',openCollection);$('close-collection').addEventListener('click',closeCollection);for(const [id,dir] of [['collection-prev',-1],['collection-next',1]])$(id).addEventListener('click',()=>{if(collectionClosing||collection.hidden)return;collectionPage+=dir;renderCollection();sfx.resume();sfx.click();});
 collection.addEventListener('click',e=>{if(e.target===collection)closeCollection();});
 collectionGrid.addEventListener('click',e=>{const id=e.target.closest('[data-equip]')?.dataset.equip;if(collectionClosing||!id||!progress.owned.includes(id)||progress.equipped===id)return;progress.equipped=id;gameAnalytics('skin_equip',{skin:id});if(G.phase==='ready')G.skin=id;persist();renderCollection();sfx.resume();sfx.tone(880,.08,.05);punch(collectionGrid.querySelector('[data-equip="'+id+'"]'),1.09,280);});
 $('shop').addEventListener('click',e=>{const id=e.target.closest('[data-buy]')?.dataset.buy;if(fair||G.phase!=='over'||!offers.includes(id)||!buySkin(progress,id))return;finishResultReward();gameAnalytics('skin_purchase',{skin:id});persist();renderShop();purchaseFeedback($('shop').querySelector('[data-buy="'+id+'"]')?.closest('.offer'),SKIN_MAP[id][1]+' UNLOCKED');});
 $('upgrades').addEventListener('click',e=>{const id=e.target.closest('[data-upgrade]')?.dataset.upgrade;if(fair||G.phase!=='over'||!id||!buyUpgrade(progress,id))return;finishResultReward();gameAnalytics('upgrade_purchase',{upgrade:id,level:progress.upgrades[id]});persist();renderShop();const u=UPGRADE_LIST.find(x=>x.id===id);purchaseFeedback($('upgrades').querySelector('[data-upgrade="'+id+'"]')?.closest('.upgrade'),u.name.toUpperCase()+' · '+(progress.upgrades[id]===u.prices.length?'MAX':'LV '+progress.upgrades[id]));});
 // Apply fixed shadow settings to UI cards.
 const d=shadowOffset(4/6,4/7);
 stage.style.setProperty('--shadow-x',d.x+'px');stage.style.setProperty('--shadow-y',d.y+'px');stage.style.setProperty('--shadow-clip',shadowClip(d.x,d.y));

 resize();if(window.ResizeObserver){new ResizeObserver(resize).observe(frame);new ResizeObserver(fitResults).observe(over.querySelector('.over-inner'));}else window.addEventListener('resize',resize);
 stage.classList.toggle('is-challenge',fair);
 if(fair){$('ghost-status').hidden=true;pilotFooter.querySelector('.pilot-divider').hidden=true;pilotFooter.style.display='flex';pilotFooter.style.justifyContent='center';gameAnalytics(challenge.kind==='challenge'?'challenge_received':'daily_open');}
 if(challenge.invalid)setTimeout(()=>showToast('INVALID CHALLENGE · CLASSIC MODE'),350);
 setPhase('ready');if(!fair){if(!pilotName){recordRank=restoreRecord();if(recordRank)openRanking(true);}else forgetRecord();}
 // Refresh the countdown and daily entrance at midnight without changing an ongoing course.
 setInterval(()=>{if(G.phase==='ready'||G.phase==='over')refreshChallengeUI();},1000);
 requestAnimationFrame(loop);
}
if(typeof document!=='undefined')mountGame();
