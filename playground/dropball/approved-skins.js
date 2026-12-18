/* Original Dropball skin proposals. One vector drawing per concept.
   All coordinates are local to the ball; drawCandidate works at any radius. */
'use strict';
const DropballSkinCatalog=(()=>{
const CANDIDATES=[];
const INK='#151515',WHT='#fffdf8',RED='#ee4038',ORANGE='#f59c35',YELLOW='#f8cd43',GREEN='#66b878',TEAL='#34a9a6',BLUE='#3874d8',SKY='#83cbea',PINK='#ef91ae',VIOLET='#9470d4',CREAM='#f3e4ca',BROWN='#a86b45',GRAY='#a7a9ac';
let c;
const circle=(x,y,r,f,s=null,w=5)=>ellipse(x,y,r,r,f,s,w);
function ellipse(x,y,rx,ry,f,s=null,w=5,rot=0){c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);fillStroke(f,s,w);}
function fillStroke(f,s,w){if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function path(d,f,s=null,w=5){const p=paths.get(d)||new Path2D(d);paths.set(d,p);if(f){c.fillStyle=f;c.fill(p)}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}}
const paths=new Map();
function rect(x,y,w,h,f,s=null,th=5,r=0){c.beginPath();if(r&&typeof c.roundRect==='function')c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);fillStroke(f,s,th)}
function line(points,s=INK,w=5){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));fillStroke(null,s,w)}
function arc(x,y,r,a,b,s=INK,w=5){c.beginPath();c.arc(x,y,r,a,b);fillStroke(null,s,w)}
function rot(a,fn,x=0,y=0){c.save();c.translate(x,y);c.rotate(a);fn();c.restore()}
function repeat(n,fn){for(let i=0;i<n;i++)fn(i,2*Math.PI*i/n)}
function star(x,y,r,f,s=null,n=5,ratio=.46){c.beginPath();for(let i=0;i<n*2;i++){let a=-Math.PI/2+i*Math.PI/n,rr=i%2?r*ratio:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}c.closePath();fillStroke(f,s,4)}
function text(t,x,y,size,fill=INK){c.font='900 '+size+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=fill;c.fillText(t,x,y)}
function eyes(x=16,y=-4,col=INK,r=4.5){circle(-x,y,r,col);circle(x,y,r,col)}
const smile=(y=8,col=INK)=>path('M-10 '+y+'Q0 '+(y+13)+' 10 '+y,null,col,5);
const nose=(y=5)=>path('M-6 '+y+'Q0 '+(y-3)+' 6 '+y+'L0 '+(y+6)+'Z',INK);
const freckles=(x,y,col)=>{circle(x-6,y,2,col);circle(x+6,y,2,col);circle(x,y+5,2,col)};
const cheek=(x=26,y=8)=>{ellipse(-x,y,7,4.5,PINK);ellipse(x,y,7,4.5,PINK)};
const highlight=(x=-23,y=-23,col=WHT)=>path('M'+(x-7)+' '+(y+9)+'Q'+(x-8)+' '+(y-5)+' '+(x+9)+' '+(y-9),null,col,6);
let group;
function category(name){group=name}
function skin(number,id,price,name,bg,paint){CANDIDATES.push({id,proposalId:'dbp-'+String(number).padStart(3,'0'),number,price,name,category:group,bg,paint})}
function drawCandidate(ctx,skin,x,y,r){const previous=c;c=ctx;c.save();c.translate(x,y);c.scale(r/46,r/46);c.lineJoin='round';c.lineCap='round';circle(0,0,46,skin.bg);c.save();c.beginPath();c.arc(0,0,45,0,Math.PI*2);c.clip();skin.paint();c.restore();circle(0,0,44.5,null,INK,5);c.restore();c=previous}
category('Deportes y juguetes');
skin(1,'eight',60,'Pool No. 8',INK,()=>{circle(4,-5,23,WHT);text('8',4,-5,31)});
skin(2,'dbp-002',60,'Pool No. 9',WHT,()=>{rect(-50,-25,100,50,YELLOW);circle(0,0,18,WHT,INK,3);text('9',0,0,23)});
skin(3,'basketball',60,'Basketball',ORANGE,()=>{line([[-48,0],[48,0]],INK,6);line([[0,-50],[0,50]],INK,6);path('M-37-36Q-3 0-37 36M37-36Q3 0 37 36',null,INK,6)});
skin(4,'tennis',60,'Tennis', '#cae64b',()=>{path('M-36-37Q17-24-16 17Q-37 36 1 47M37-36Q-14-25 15 16Q36 38-1 48',null,WHT,7)});
skin(5,'football',60,'Football',WHT,()=>{const poly='M0-14L14-4 9 13H-9L-14-4Z';path(poly,INK);repeat(5,(i,a)=>rot(a,()=>{path('M0-14V-34',null,INK,4);path('M-15-46L-11-34 0-29 11-34 15-46Z',INK)}))});
skin(6,'dbp-006',60,'Baseball',WHT,()=>{path('M-29-42Q-3 0-29 42M29-42Q3 0 29 42',null,RED,5);for(let y=-30;y<=30;y+=12){let x=17+y*y/100;line([[-x-5,y-3],[-x+4,y+4]],RED,3);line([[x-4,y+4],[x+5,y-3]],RED,3)}});
skin(7,'dbp-007',60,'Volleyball',WHT,()=>{repeat(3,(i,a)=>rot(a,()=>{path('M0 0Q-13-21-36-29M-10-16Q-2-37 24-48M-21-25Q-14-44 10-52',null,INK,4.7)}))});
skin(10,'dbp-010',60,'Bowling',VIOLET,()=>{circle(-12,-18,8,INK);circle(9,-13,8,INK);circle(0,9,10,INK);highlight(-26,-27,'#c6b2ef')});
skin(11,'dbp-011',60,'Dodgeball',RED,()=>{path('M-49 6Q0-36 49 6M-49 18Q0-24 49 18',null,INK,4);for(let i=-36;i<40;i+=12)line([[i,29],[i+5,24]],'#a12028',3)});
skin(13,'dbp-013',60,'Rugby',BROWN,()=>{rot(-.35,()=>{rect(-50,-32,100,10,WHT);rect(-50,22,100,10,WHT);line([[0,-18],[0,18]],WHT,6);for(let y=-15;y<20;y+=10)line([[-10,y],[10,y]],WHT,4)})});
skin(14,'dbp-014',250,'Marble',SKY,()=>{path('M-49 29Q-10-37 53-39Q12-5-1 48Z',BLUE);path('M-49-28Q-14-13 1-48L22-48Q3-6-46 6Z',WHT);highlight(-25,-28)});
skin(15,'dbp-015',250,'Pinball', '#c7cdd2',()=>{path('M-47 13Q-16-35 47-16V12Q5-11-47 36Z','#707b86');ellipse(-17,-22,16,8,WHT,null,5,-.7);circle(22,25,5,WHT)});
skin(16,'dbp-016',60,'Bouncy ball',PINK,()=>{path('M-50 5Q-27-26 0 5T50 5V50H-50Z',YELLOW);path('M-50-13Q-27-44 0-13T50-13',null,BLUE,9)});
skin(20,'dice',60,'Dice',WHT,()=>{rot(.3,()=>{rect(-28,-28,56,56,RED,INK,5,10);for(const [x,y] of [[-14,-14],[14,-14],[0,0],[-14,14],[14,14]])circle(x,y,5,WHT)})});

category('Animales');
skin(21,'panda',100,'Panda',WHT,()=>{circle(-28,-30,16,INK);circle(28,-30,16,INK);ellipse(-17,-4,13,17,INK,null,5,.55);ellipse(17,-4,13,17,INK,null,5,-.55);eyes(16,-6,WHT,4);nose(9);smile(17)});
skin(23,'fox',100,'Red fox',ORANGE,()=>{path('M-42-21L-14-8 0 11 14-8 42-21V45H-42Z',WHT);path('M-33-32L-30-12-12-24M33-32L30-12 12-24',INK);eyes(17,-7,INK,4.5);nose(13)});
skin(25,'penguin',100,'Penguin',INK,()=>{path('M-39 43Q-40-15-18-23Q0-37 18-23Q40-15 39 43Z',WHT);eyes(14,-3);path('M-10 7H10L0 19Z',ORANGE,INK,3)});
skin(27,'dbp-027',100,'Ladybug',RED,()=>{circle(0,-41,24,INK);line([[0,-15],[0,50]],INK,7);for(const [x,y] of [[-23,-4],[23,-4],[-15,23],[15,23]])circle(x,y,8,INK);eyes(8,-31,WHT,4)});
skin(28,'dbp-028',100,'Shiba', '#edac59',()=>{path('M-40-12L-29-43-10-23H10L29-43 40-12',BROWN,INK,4);path('M-44 21Q-22-18 0 8Q22-18 44 21V47H-44Z',WHT);eyes(15,-6);nose(9);smile(19)});
skin(29,'dbp-029',100,'Koala',GRAY,()=>{circle(-34,-25,19,'#777c87',INK,4);circle(34,-25,19,'#777c87',INK,4);circle(-34,-25,10,CREAM);circle(34,-25,10,CREAM);ellipse(0,5,33,37,GRAY);eyes(17,-5);ellipse(0,7,9,15,INK);smile(23)});
skin(30,'dbp-030',250,'Axolotl', '#f8b9cb',()=>{for(const a of [-1,1])for(let i=0;i<3;i++)ellipse(a*(34+i*1),-21+i*16,10,4,RED,null,3,a*(i-1)*.5);ellipse(0,4,33,30,'#ffdce3');eyes(16,0);cheek();smile(10)});
skin(31,'dbp-031',100,'Tiger',ORANGE,()=>{for(const a of [-1,1]){path('M'+(a*45)+'-19L'+(a*16)+'-12 '+(a*43)+'-1Z',INK);path('M'+(a*48)+' 9L'+(a*25)+' 12 '+(a*43)+' 22Z',INK)}path('M-9-45L0-18 9-45Z',INK);ellipse(-10,14,14,12,WHT);ellipse(10,14,14,12,WHT);eyes(15,-3);nose(9)});
skin(32,'dbp-032',100,'Cow',WHT,()=>{path('M-44-45Q-9-40-18-10T-45 7Z M45-40Q12-40 23-14Q47 3 51-8Z M-45 21Q-12 19-18 50H-45Z',INK);ellipse(0,21,29,17,PINK,INK,4);eyes(16,-5);eyes(10,21,INK,3.8)});
skin(33,'owl',100,'Owl',BROWN,()=>{path('M-39-34L0-19 39-34 32 12H-32Z','#dfba82');circle(-18,-9,17,WHT,INK,4);circle(18,-9,17,WHT,INK,4);eyes(18,-9,INK,7);path('M-8 9H8L0 22Z',ORANGE,INK,3);path('M-18 31Q0 22 18 31',null,CREAM,6)});
skin(35,'dbp-035',250,'Octopus', '#c282d9',()=>{for(let x=-32;x<=32;x+=16)ellipse(x,26,9,17,VIOLET,INK,3);ellipse(0,-5,37,32,'#d59fe0',INK,4);eyes(16,-6);cheek(25,5);circle(0,8,5,INK)});
skin(39,'dbp-039',100,'Bunny',WHT,()=>{ellipse(-16,-29,10,21,CREAM,INK,4,-.2);ellipse(16,-29,10,21,CREAM,INK,4,.2);ellipse(-16,-29,4,14,PINK);ellipse(16,-29,4,14,PINK);eyes(15,5);cheek(27,16);nose(16);path('M0 22V27M-10 28Q-4 34 0 27Q4 34 10 28',null,INK,4)});
skin(40,'dbp-040',100,'Raccoon',GRAY,()=>{path('M-38-25L-19-38-8-21H8L19-38 38-25',INK);path('M-45-8Q-20-20 0-2Q20-20 45-8L34 13Q15 18 0 9Q-15 18-34 13Z',INK);eyes(18,-2,WHT,5);ellipse(0,22,23,17,WHT);nose(14);smile(26)});

category('Comida');
skin(41,'egg',100,'Fried egg',WHT,()=>{path('M-41-3Q-35-32-12-32Q18-45 32-11Q48 1 29 25Q12 42-6 33Q-41 41-41-3Z',CREAM);circle(2,2,23,YELLOW,INK,4);highlight(-5,-5,'#ffef9e')});
skin(42,'watermelon',100,'Watermelon',GREEN,()=>{circle(0,0,37,'#a4d271');circle(0,0,31,RED);repeat(8,(i,a)=>rot(a,()=>ellipse(0,-20,3,6,INK)))});
skin(43,'dbp-043',100,'Lemon',YELLOW,()=>{circle(0,0,38,WHT);circle(0,0,33,'#ffd95a');repeat(8,(i,a)=>rot(a,()=>line([[0,0],[0,-32]],WHT,4)));circle(0,0,5,WHT)});
skin(44,'dbp-044',100,'Kiwi',BROWN,()=>{circle(0,0,38,'#8bbf52');circle(0,0,15,CREAM);repeat(12,(i,a)=>rot(a,()=>ellipse(0,-22,3,5,INK)))});
skin(45,'dbp-045',100,'Avocado','#45875c',()=>{ellipse(0,2,33,39,'#b0cd71');ellipse(0,12,20,22,BROWN,INK,4);highlight(-17,-18,'#d9e49f')});
skin(47,'orange',100,'Orange',ORANGE,()=>{circle(0,0,40,'#fff0b2');circle(0,0,34,'#ffb247');repeat(7,(i,a)=>rot(a,()=>line([[0,0],[0,-33]],WHT,5)));circle(0,0,6,WHT)});
skin(48,'dbp-048',100,'Apple',RED,()=>{path('M0-25Q-3-40 8-47',null,INK,6);ellipse(15,-31,16,7,GREEN,INK,3,-.5);highlight(-22,-16,'#ffada0')});
skin(49,'dbp-049',100,'Peach',PINK,()=>{ellipse(-14,4,29,39,'#f7b398');ellipse(14,4,29,39,'#ef8f85');path('M0-15Q-9 2 0 27',null,'#d76868',5);ellipse(6,-29,20,8,GREEN,INK,3,-.5)});
skin(50,'cookie',100,'Cookie', '#d79c60',()=>{for(const [x,y,a] of [[-22,-20,.3],[16,-26,0],[-6,0,.5],[24,13,.8],[-23,21,1],[4,29,.2]])rot(a,()=>rect(-6,-5,12,10,'#75452d',INK,2,2),x,y)});
skin(51,'donut',100,'Donut', '#dca360',()=>{circle(0,0,37,PINK);circle(0,0,15,CREAM,INK,5);for(const [x,y,a] of [[-23,-18,.3],[2,-27,.6],[25,-8,.7],[20,20,-.4],[-4,28,.2],[-26,10,-.2]])rot(a,()=>line([[-4,0],[4,0]],WHT,4),x,y)});
skin(52,'dbp-052',100,'Cinnamon roll', '#ca854a',()=>{path('M-40 10Q-45-25-15-37Q22-49 38-16Q53 18 21 33Q-9 46-26 19Q-38-7-12-19Q13-30 23-8Q35 15 10 20Q-10 25-12 6Q-14-4 1-7',null,CREAM,9)});
skin(53,'dbp-053',100,'Pepperoni', '#d89d5a',()=>{circle(0,0,39,RED);circle(0,0,34,YELLOW);for(const [x,y] of [[-18,-20],[18,-15],[0,0],[-19,18],[19,21]])circle(x,y,8,RED,INK,3)});
skin(56,'dbp-056',250,'Bagel', '#c88c48',()=>{circle(0,0,37,'#e7ae61');circle(0,0,14,CREAM,INK,5);repeat(10,(i,a)=>rot(a,()=>ellipse(0,-27,2.8,5.5,WHT)))});
skin(58,'dbp-058',100,'Bubble gum',PINK,()=>{path('M-48 9Q-17-28 48-11V-23Q-6-38-48-2Z','#f9cbd9');circle(12,8,23,'#e96da0');highlight(4,-1,'#ffd7e5')});
skin(60,'mint',100,'Peppermint',WHT,()=>{repeat(6,(i,a)=>rot(a,()=>path('M0 0Q-4-25-15-46L10-50Q23-23 0 0Z',RED)));circle(0,0,4,RED)});

category('Espacio');
skin(61,'dbp-061',150,'Moon craters','#d5d4d1',()=>{circle(-19,-19,12,'#999fa3');circle(18,-8,15,'#aeb3b6');circle(-8,23,11,'#a5a9ac');arc(-19,-19,12,Math.PI,2*Math.PI,WHT,3);arc(18,-8,15,Math.PI,2*Math.PI,WHT,3);circle(21,24,5,'#a9abad')});
skin(62,'earth',150,'Earth',BLUE,()=>{path('M-27-41L-8-31-7-20 12-9 8 4-10 8-16 22-26 18-29-1-46-9-46-32Z M22 4L42 9 39 29 21 37 13 21Z',GREEN);path('M-31-42Q0-34 25-41M-26 40Q0 32 19 43',null,WHT,6)});
skin(63,'dbp-063',150,'Mars','#d96a49',()=>{path('M-48-10Q-10-37 48-13L48-24Q-2-47-48-25Z M-47 12Q8 40 46 25V38Q-3 57-48 27Z','#a83e33');circle(14,1,10,'#bc4c38');circle(-15,17,6,'#eb8962')});
skin(65,'dbp-065',250,'Jupiter',CREAM,()=>{path('M-50-21Q-7-7 50-22V-8Q0 4-50-8Z M-50 8Q-10 21 50 5V19Q-4 33-50 19Z',BROWN);ellipse(18,12,17,10,RED,CREAM,3);path('M-50-34H50M-50 33H50',null,ORANGE,6)});
skin(66,'dbp-066',250,'Neptune',BLUE,()=>{path('M-50-15Q-30-25-8-13T50-15M-50 6Q-11-6 12 5T50 3M-50 25Q-11 8 15 25T50 22',null,SKY,7);ellipse(-15,-8,12,5,'#2357aa')});
skin(71,'dbp-071',400,'Nebula','#4e478d',()=>{path('M-50 26Q-13-31 50-17L50-35Q-21-43-50 10Z',PINK);path('M-50 45Q0-5 50 1V20Q4 13-50 54Z',SKY);star(8,-15,13,WHT,null,4);star(-28,12,5,YELLOW,null,4);circle(25,23,3,WHT)});
skin(74,'dbp-074',150,'Alien',GREEN,()=>{path('M0-34Q36-34 33-4Q29 24 0 39Q-29 24-33-4Q-36-34 0-34Z','#a8df77',INK,4);ellipse(-15,-3,9,16,INK,null,3,-.6);ellipse(15,-3,9,16,INK,null,3,.6);line([[-6,20],[6,20]],INK,3)});
skin(78,'moon',150,'Lunar phase',INK,()=>{circle(0,0,32,WHT);circle(13,-9,30,INK);circle(-16,18,4,'#d7d6cd');star(21,18,7,YELLOW,null,4)});
skin(79,'dbp-079',250,'Astro badge',SKY,()=>{circle(0,0,31,BLUE,INK,4);path('M0-25L15 19 0 11-15 19Z',WHT,INK,4);arc(0,0,36,.3,2.7,YELLOW,4);circle(-25,-26,4,YELLOW)});

category('Naturaleza');
skin(81,'dbp-081',150,'Sunflower',YELLOW,()=>{repeat(12,(i,a)=>rot(a,()=>ellipse(0,-29,7,15,ORANGE,INK,2)));circle(0,0,23,BROWN,INK,4);for(let y=-12;y<=12;y+=8)for(let x=-12;x<=12;x+=8)circle(x,y,2,INK)});
skin(82,'dbp-082',150,'Daisy',GREEN,()=>{repeat(8,(i,a)=>rot(a,()=>ellipse(0,-23,10,21,WHT,INK,2.5)));circle(0,0,13,YELLOW,INK,4)});
skin(92,'snow',150,'Snowflake',BLUE,()=>{repeat(6,(i,a)=>rot(a,()=>{line([[0,0],[0,-37]],WHT,5);line([[-9,-23],[0,-15],[9,-23]],WHT,4);line([[-6,-33],[0,-27],[6,-33]],WHT,4)}))});
skin(93,'bolt',150,'Lightning', '#343962',()=>{path('M7-39L-24 4H-4L-14 38 27-11H7Z',YELLOW,INK,4);star(-27,-22,6,SKY,null,4)});
skin(95,'fire',150,'Flame',INK,()=>{path('M-27 30Q-47 7-18-15L-15-2Q8-17 7-43Q48-8 28 28Q0 49-27 30Z',RED);path('M-14 31Q-21 14-5 3L-3 14Q12 7 12-7Q31 23 11 34Z',YELLOW)});

category('Objetos cotidianos');
skin(101,'vinyl',200,'Vinyl record',INK,()=>{for(const r of [36,31,26,21])arc(0,0,r,-2.7,-.9,'#777',2.8);for(const r of [36,28,23])arc(0,0,r,.3,1.6,'#555',2.8);circle(0,0,15,RED);circle(0,0,4,WHT)});
skin(102,'dbp-102',250,'Compact disc','#c9d6e2',()=>{repeat(6,(i,a)=>rot(a,()=>path('M0 0L-12-46H7Z',[PINK,SKY,YELLOW,VIOLET,TEAL,WHT][i])));circle(0,0,17,null,INK,3);circle(0,0,8,INK);circle(0,0,5,WHT)});
skin(103,'dbp-103',200,'Clock face',CREAM,()=>{repeat(12,(i,a)=>rot(a,()=>line([[0,-37],[0,-32]],INK,i%3===0?5:3)));line([[0,-20],[0,0],[19,10]],INK,6);circle(0,0,5,RED)});
skin(104,'dbp-104',200,'Compass',CREAM,()=>{circle(0,0,35,null,INK,3);repeat(4,(i,a)=>rot(a,()=>line([[0,-34],[0,-29]],INK,4)));rot(.6,()=>{path('M0-31L11 0 0 31-11 0Z',WHT,INK,4);path('M0-31L11 0H-11Z',RED);circle(0,0,4,INK)})});
skin(105,'dbp-105',250,'Camera lens', '#5b6573',()=>{circle(0,0,35,INK);circle(0,0,29,BLUE,'#9bbcce',4);circle(0,0,19,'#203754',INK,4);ellipse(-9,-10,10,6,SKY,null,3,-.7);circle(10,12,4,VIOLET)});
skin(107,'dbp-107',200,'Keyhole',GRAY,()=>{circle(0,-10,13,INK);path('M-6-3L-13 23H13L6-3Z',INK);circle(0,0,34,null,'#757980',4);for(const a of [-1,1])circle(a*33,0,3,INK)});
skin(108,'dbp-108',200,'Button',TEAL,()=>{circle(0,0,33,null,'#227a74',5);for(const [x,y] of [[-11,-11],[11,-11],[-11,11],[11,11]])circle(x,y,6,INK);path('M-11-11L11 11M11-11L-11 11',null,CREAM,5)});
skin(109,'dbp-109',200,'Yarn',RED,()=>{for(let i=-40;i<=40;i+=9)path('M-50 '+i+'Q-9 '+(i-18)+' 50 '+(i+14),null,'#f5a29a',4);for(let i=-35;i<=35;i+=10)path('M'+i+' 51Q'+(i-23)+' 12 '+(i+18)+'-48',null,'#b63938',4);highlight(-22,-23,'#ffc2af')});
skin(111,'dbp-111',200,'Bell',YELLOW,()=>{path('M-29 16Q-17 9-17-13Q-17-34 0-34Q17-34 17-13Q17 9 29 16Z',ORANGE,INK,5);rect(-29,15,58,8,YELLOW,INK,4,4);circle(0,29,7,INK);highlight(-6,-15,WHT)});

category('Robots y tecnología');
skin(127,'dbp-127',400,'Circuit board','#2d855c',()=>{rect(-13,-13,26,26,INK,CREAM,3,3);for(let i=-27;i<=27;i+=18){line([[i,-45],[i,-18],[0,-18],[0,-13]],YELLOW,3);line([[i,45],[i,18],[0,18],[0,13]],YELLOW,3)}line([[-45,-3],[-24,-3],[-24,8],[-13,8]],YELLOW,3);line([[45,-3],[24,-3],[24,8],[13,8]],YELLOW,3);circle(0,0,4,WHT)});
skin(128,'dbp-128',200,'Pixel heart',INK,()=>{path('M-32-20H-8V-12H8V-20H32V7H24V16H16V24H8V32H-8V24H-16V16H-24V7H-32Z',RED);rect(-24,-12,9,9,PINK)});
skin(132,'dbp-132',250,'Microphone',GRAY,()=>{rot(.45,()=>{rect(-11,-34,22,43,INK,INK,4,11);for(let y=-23;y<4;y+=7)line([[-7,y],[7,y]],GRAY,3);path('M-19-3V3Q-19 22 0 22Q19 22 19 3V-3M0 22V36M-14 36H14',null,INK,5)})});
skin(133,'dbp-133',200,'Speaker',INK,()=>{circle(0,0,37,GRAY);circle(0,0,31,'#4e535d',INK,4);circle(0,0,18,INK);circle(0,0,11,GRAY);arc(0,0,29,-2.7,-1.4,WHT,3)});
skin(134,'dbp-134',250,'Radar', '#213d3c',()=>{circle(0,0,35,null,GREEN,4);circle(0,0,23,null,GREEN,3);circle(0,0,10,null,GREEN,3);path('M0 0L0-35Q21-35 31-16Z','#b0df8e');line([[0,0],[29,-20]],WHT,4);circle(-12,15,4,YELLOW);circle(7,-22,4,WHT)});
skin(135,'dbp-135',400,'Steampunk gear',CREAM,()=>{repeat(10,(i,a)=>rot(a,()=>rect(-7,-39,14,17,BROWN,INK,3,2)));circle(0,0,31,'#c88d46',INK,4);circle(0,0,15,CREAM,INK,5);circle(0,0,5,INK)});
skin(136,'dbp-136',200,'Control knob',GRAY,()=>{repeat(9,(i,a)=>{rot(a*.8-.5,()=>line([[0,-43],[0,-36]],INK,3))});circle(0,0,29,'#4f5966',INK,4);rot(.6,()=>line([[0,-6],[0,-23]],WHT,6));circle(0,0,6,INK)});
skin(137,'dbp-137',250,'LED matrix',INK,()=>{for(let y=-24;y<=24;y+=12)for(let x=-24;x<=24;x+=12)circle(x,y,3.5,'#365644');for(const [x,y] of [[-12,-12],[12,-12],[-24,0],[24,0],[-12,12],[0,12],[12,12]])circle(x,y,5,'#a9ea80')});
skin(139,'dbp-139',400,'Battery core',INK,()=>{circle(0,0,36,GRAY);circle(0,0,30,'#204f68',INK,3);circle(0,0,21,SKY);circle(0,0,13,WHT);repeat(6,(i,a)=>rot(a,()=>rect(-4,-36,8,12,INK)))});
skin(140,'retro',200,'Pixel invader',VIOLET,()=>{path('M-27-16H-17V-25H-8V-16H8V-25H17V-16H27V-7H36V19H27V10H18V25H9V15H-9V25H-18V10H-27V19H-36V-7H-27Z',INK);rect(-19,-6,10,10,WHT);rect(9,-6,10,10,WHT)});

category('Caras y personajes');
skin(141,'smiley',120,'Happy',YELLOW,()=>{eyes(17,-7,INK,6);path('M-22 8Q0 17 22 8Q20 34 0 34Q-20 34-22 8Z',INK);path('M-11 27Q0 17 11 27Q0 37-11 27Z',PINK)});
skin(142,'dbp-142',120,'Sleepy',SKY,()=>{path('M-28-4Q-17 7-6-4M6-4Q17 7 28-4',null,INK,6);ellipse(0,17,7,10,INK);text('Z',25,-24,22,WHT)});
skin(144,'dbp-144',120,'Angry',RED,()=>{line([[-28,-16],[-7,-6]],INK,7);line([[28,-16],[7,-6]],INK,7);eyes(16,1,INK,5);path('M-14 25Q0 9 14 25',null,INK,6)});
skin(146,'dbp-146',120,'Cool',YELLOW,()=>{rect(-36,-13,31,18,INK,null,4,4);rect(5,-13,31,18,INK,null,4,4);line([[-5,-6],[5,-6]],INK,5);line([[-29,-9],[-17,-9]],WHT,4);line([[12,-9],[24,-9]],WHT,4);path('M-13 16Q2 28 15 14',null,INK,5)});
skin(147,'dbp-147',120,'Wink',ORANGE,()=>{circle(-17,-6,6,INK);path('M6-4Q16-14 27-4M-12 14Q0 25 14 12',null,INK,6);cheek(28,12)});
skin(149,'dbp-149',120,'Teary',SKY,()=>{path('M-28-4Q-17-18-6-4M6-4Q17-18 28-4',null,INK,6);path('M-20 5Q-31 20-20 24Q-9 20-20 5Z',WHT);path('M-12 24Q0 12 12 24',null,INK,5)});
skin(150,'dbp-150',250,'Clown',WHT,()=>{path('M-40-30L-9-18 0-40 9-18 40-30 29-6H-29Z',BLUE,INK,4);eyes(17,0);circle(0,10,8,RED,INK,3);path('M-18 19Q0 34 18 19',null,RED,7);cheek(27,11)});
skin(154,'skull',120,'Skeleton',CREAM,()=>{path('M-33-1Q-33-35 0-35Q33-35 33-1Q33 18 18 20V35H-18V20Q-33 18-33-1Z',WHT,INK,5);circle(-13,0,10,INK);circle(13,0,10,INK);path('M0 9L-5 18H5Z',INK);for(const x of [-8,0,8])line([[x,25],[x,35]],INK,3)});
skin(155,'dbp-155',250,'Mummy',CREAM,()=>{for(let y=-42;y<45;y+=13)line([[-50,y+4],[50,y-5]],BROWN,4);rot(-.3,()=>rect(-48,-14,96,26,INK));eyes(16,0,YELLOW,5)});
skin(156,'dbp-156',250,'Ninja',INK,()=>{path('M-45-15Q0-22 45-15V11Q0 4-45 11Z',CREAM);line([[-26,-9],[-8,-2]],INK,5);line([[26,-9],[8,-2]],INK,5);eyes(16,1,INK,4);path('M-44 32Q0 20 44 32',null,RED,7)});

category('Juegos y símbolos');
skin(161,'chip',150,'Poker chip',RED,()=>{circle(0,0,31,WHT,INK,4);repeat(6,(i,a)=>rot(a,()=>rect(-6,-46,12,12,WHT)));circle(0,0,21,RED,INK,3);text('25',0,0,19,WHT)});
skin(163,'dbp-163',150,'Diamond card',WHT,()=>{path('M0-36L27 0 0 36-27 0Z',RED,INK,4)});
skin(165,'dbp-165',250,'Gold coin',YELLOW,()=>{circle(0,0,34,null,ORANGE,6);circle(0,0,26,null,INK,3);star(0,0,18,ORANGE,INK);arc(0,0,34,-2.5,-1,WHT,4)});
skin(175,'target',150,'Target',WHT,()=>{circle(0,0,36,RED);circle(0,0,25,WHT);circle(0,0,14,RED);circle(0,0,6,INK)});
skin(176,'dbp-176',250,'Achievement',BLUE,()=>{circle(0,0,32,YELLOW,INK,4);star(0,0,23,WHT,INK);path('M-15 29L-22 48-5 41 0 31 5 41 22 48 15 29Z',RED,INK,3)});
skin(178,'dbp-178',150,'Lucky seven',RED,()=>{circle(0,0,31,WHT,INK,4);text('7',0,0,43,RED);star(-30,-27,6,YELLOW,null,4);star(29,27,6,YELLOW,null,4)});
skin(179,'eye',150,'Magic eye',VIOLET,()=>{path('M-39 0Q0-37 39 0Q0 37-39 0Z',WHT,INK,5);circle(0,0,17,TEAL,INK,4);circle(0,0,9,INK);circle(-4,-5,4,WHT)});
skin(180,'yinyang',150,'Yin yang',WHT,()=>{path('M0-45A45 45 0 0 1 0 45A22.5 22.5 0 0 1 0 0A22.5 22.5 0 0 0 0-45Z',INK);circle(0,-22.5,6,INK);circle(0,22.5,6,WHT)});

category('Materiales y estampados');
skin(181,'dbp-181',250,'Terrazzo',CREAM,()=>{const bits=[[-31,-23,RED],[-9,-30,BLUE],[13,-28,TEAL],[31,-13,ORANGE],[-25,1,INK],[0,-7,PINK],[20,8,BLUE],[-15,20,TEAL],[5,30,RED],[-32,31,ORANGE],[32,30,INK]];bits.forEach(([x,y,f],i)=>rot(i*.9,()=>path('M-7-4L3-8 8 1 3 7-5 4Z',f),x,y))});
skin(182,'dbp-182',150,'Black checker',WHT,()=>{for(let y=-50;y<50;y+=20)for(let x=-50;x<50;x+=20)if(((x+y+100)/20)%2===0)rect(x,y,20,20,INK)});
skin(184,'dbp-184',150,'Gingham',WHT,()=>{for(let x=-50;x<50;x+=24)rect(x,-50,12,100,'rgba(220,53,51,.65)');for(let y=-50;y<50;y+=24)rect(-50,y,100,12,'rgba(220,53,51,.65)')});
skin(185,'polka',150,'Polka dot',BLUE,()=>{for(let y=-36;y<=36;y+=24)for(let x=-36;x<=36;x+=24)circle(x+(y%48===-12?12:0),y,7,WHT)});
skin(192,'dbp-192',500,'Hologram',VIOLET,()=>{path('M-50-20L50-50V-10L-50 24Z',SKY);path('M-50 25L50-9V8L-50 43Z',PINK);path('M-50 38L50 4V22L-50 56Z',YELLOW);star(-14,-14,11,WHT,null,4);star(24,21,8,WHT,null,4)});
skin(197,'dbp-197',250,'Racing stripe',RED,()=>{rot(.37,()=>{rect(-18,-50,36,100,WHT);rect(-4,-50,8,100,INK)});circle(0,0,16,WHT,INK,4);text('1',0,0,23)});
skin(200,'dbp-200',400,'Color blocks',CREAM,()=>{rect(-50,-50,43,60,RED);rect(-7,-50,57,27,YELLOW);rect(-7,-23,57,33,WHT);rect(-50,10,72,40,BLUE);rect(22,10,28,40,CREAM);line([[-7,-50],[-7,10]],INK,5);line([[-7,-23],[50,-23]],INK,5);line([[-50,10],[50,10]],INK,5);line([[22,10],[22,50]],INK,5)});
const byId=new Map(CANDIDATES.map(s=>[s.id,s]));
return {
  skins:CANDIDATES.map(({id,proposalId,name,price})=>({id,proposalId,name,price})),
  draw(ctx,id,r){const s=byId.get(id);if(!s)return false;drawCandidate(ctx,s,0,0,r);return true;}
};
})();
