/* Original Dropball skin proposals. One vector drawing per concept.
   All coordinates are local to the ball; drawCandidate works at any radius. */
'use strict';
const CANDIDATES=[];
const INK='#151515',WHT='#fffdf8',RED='#ee4038',ORANGE='#f59c35',YELLOW='#f8cd43',GREEN='#66b878',TEAL='#34a9a6',BLUE='#3874d8',SKY='#83cbea',PINK='#ef91ae',VIOLET='#9470d4',CREAM='#f3e4ca',BROWN='#a86b45',GRAY='#a7a9ac';
let c;
const circle=(x,y,r,f,s=null,w=5)=>ellipse(x,y,r,r,f,s,w);
function ellipse(x,y,rx,ry,f,s=null,w=5,rot=0){c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);fillStroke(f,s,w);}
function fillStroke(f,s,w){if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function path(d,f,s=null,w=5){const p=paths.get(d)||new Path2D(d);paths.set(d,p);if(f){c.fillStyle=f;c.fill(p)}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}}
const paths=new Map();
function rect(x,y,w,h,f,s=null,th=5,r=0){c.beginPath();if(r)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);fillStroke(f,s,th)}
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
function skin(name,bg,paint){const i=CANDIDATES.length+1;CANDIDATES.push({id:'dbp-'+String(i).padStart(3,'0'),number:i,name,category:group,bg,paint})}
function drawCandidate(ctx,skin,x,y,r){const previous=c;c=ctx;c.save();c.translate(x,y);c.scale(r/46,r/46);c.lineJoin='round';c.lineCap='round';circle(0,0,46,skin.bg);c.save();c.beginPath();c.arc(0,0,45,0,Math.PI*2);c.clip();skin.paint();c.restore();circle(0,0,44.5,null,INK,5);c.restore();c=previous}
category('Deportes y juguetes');
skin('Pool No. 8',INK,()=>{circle(4,-5,23,WHT);text('8',4,-5,31)});
skin('Pool No. 9',WHT,()=>{rect(-50,-25,100,50,YELLOW);circle(0,0,18,WHT,INK,3);text('9',0,0,23)});
skin('Basketball',ORANGE,()=>{line([[-48,0],[48,0]],INK,6);line([[0,-50],[0,50]],INK,6);path('M-37-36Q-3 0-37 36M37-36Q3 0 37 36',null,INK,6)});
skin('Tennis', '#cae64b',()=>{path('M-36-37Q17-24-16 17Q-37 36 1 47M37-36Q-14-25 15 16Q36 38-1 48',null,WHT,7)});
skin('Football',WHT,()=>{const poly='M0-14L14-4 9 13H-9L-14-4Z';path(poly,INK);repeat(5,(i,a)=>rot(a,()=>{path('M0-14V-34',null,INK,4);path('M-15-46L-11-34 0-29 11-34 15-46Z',INK)}))});
skin('Baseball',WHT,()=>{path('M-29-42Q-3 0-29 42M29-42Q3 0 29 42',null,RED,5);for(let y=-30;y<=30;y+=12){let x=17+y*y/100;line([[-x-5,y-3],[-x+4,y+4]],RED,3);line([[x-4,y+4],[x+5,y-3]],RED,3)}});
skin('Volleyball',WHT,()=>{repeat(3,(i,a)=>rot(a,()=>{path('M0 0Q-13-21-36-29M-10-16Q-2-37 24-48M-21-25Q-14-44 10-52',null,INK,4.7)}))});
skin('Beach ball',WHT,()=>{repeat(6,(i,a)=>rot(a,()=>path('M0-17Q-23-19-20-48L10-50Q25-30 0-17Z',[RED,YELLOW,BLUE,GREEN,ORANGE,SKY][i])));circle(0,-17,10,WHT,INK,4)});
skin('Golf',WHT,()=>{for(let y=-27;y<=30;y+=12)for(let x=-30;x<=30;x+=14){let xx=x+(y%24===-3?7:0);if(xx*xx+y*y<1350)circle(xx,y,3.5,'#bfc5c8')}});
skin('Bowling',VIOLET,()=>{circle(-12,-18,8,INK);circle(9,-13,8,INK);circle(0,9,10,INK);highlight(-26,-27,'#c6b2ef')});
skin('Dodgeball',RED,()=>{path('M-49 6Q0-36 49 6M-49 18Q0-24 49 18',null,INK,4);for(let i=-36;i<40;i+=12)line([[i,29],[i+5,24]],'#a12028',3)});
skin('Cricket', '#b72d38',()=>{rot(-.65,()=>{rect(-9,-55,18,110,'#832432');line([[-7,-55],[-7,55]],CREAM,3);line([[7,-55],[7,55]],CREAM,3);for(let y=-45;y<50;y+=11)line([[-5,y],[5,y+3]],WHT,3)})});
skin('Rugby',BROWN,()=>{rot(-.35,()=>{rect(-50,-32,100,10,WHT);rect(-50,22,100,10,WHT);line([[0,-18],[0,18]],WHT,6);for(let y=-15;y<20;y+=10)line([[-10,y],[10,y]],WHT,4)})});
skin('Marble',SKY,()=>{path('M-49 29Q-10-37 53-39Q12-5-1 48Z',BLUE);path('M-49-28Q-14-13 1-48L22-48Q3-6-46 6Z',WHT);highlight(-25,-28)});
skin('Pinball', '#c7cdd2',()=>{path('M-47 13Q-16-35 47-16V12Q5-11-47 36Z','#707b86');ellipse(-17,-22,16,8,WHT,null,5,-.7);circle(22,25,5,WHT)});
skin('Bouncy ball',PINK,()=>{path('M-50 5Q-27-26 0 5T50 5V50H-50Z',YELLOW);path('M-50-13Q-27-44 0-13T50-13',null,BLUE,9)});
skin('Rubber duck',YELLOW,()=>{ellipse(0,9,34,22,ORANGE);circle(-12,-12,24,YELLOW,INK,4);path('M-34-8L-48 1-30 7Z',ORANGE,INK,4);circle(-18,-15,5,INK);ellipse(15,10,17,9,YELLOW,INK,4)});
skin('Yoyo',RED,()=>{circle(0,0,32,WHT,INK,5);circle(0,0,23,RED,INK,4);circle(0,0,8,INK);path('M0 0Q-3-24 30-40',null,YELLOW,6)});
skin('Toy rocket',CREAM,()=>{path('M0-36Q24-18 14 15L25 30 6 25H-6L-25 30-14 15Q-24-18 0-36Z',RED,INK,5);circle(0,-8,9,SKY,INK,4);path('M-9 29L0 45 9 29',YELLOW,INK,3)});
skin('Dice',WHT,()=>{rot(.3,()=>{rect(-28,-28,56,56,RED,INK,5,10);for(const [x,y] of [[-14,-14],[14,-14],[0,0],[-14,14],[14,14]])circle(x,y,5,WHT)})});

category('Animales');
skin('Panda',WHT,()=>{circle(-28,-30,16,INK);circle(28,-30,16,INK);ellipse(-17,-4,13,17,INK,null,5,.55);ellipse(17,-4,13,17,INK,null,5,-.55);eyes(16,-6,WHT,4);nose(9);smile(17)});
skin('Black cat',INK,()=>{path('M-35-10L-30-43-9-24H9L30-43 35-10',GRAY);ellipse(-16,-3,10,9,YELLOW);ellipse(16,-3,10,9,YELLOW);ellipse(-16,-3,2.5,8,INK);ellipse(16,-3,2.5,8,INK);path('M-6 9H6L0 15Z',PINK);line([[-30,10],[-12,14]],WHT,3);line([[12,14],[30,10]],WHT,3)});
skin('Red fox',ORANGE,()=>{path('M-42-21L-14-8 0 11 14-8 42-21V45H-42Z',WHT);path('M-33-32L-30-12-12-24M33-32L30-12 12-24',INK);eyes(17,-7,INK,4.5);nose(13)});
skin('Frog', '#86cc61',()=>{circle(-21,-27,19,GREEN,INK,4);circle(21,-27,19,GREEN,INK,4);ellipse(-20,-23,12,14,WHT);ellipse(20,-23,12,14,WHT);eyes(20,-21,INK,5);circle(0,10,30,'#b8df83');path('M-19 11Q0 24 19 11',null,INK,5)});
skin('Penguin',INK,()=>{path('M-39 43Q-40-15-18-23Q0-37 18-23Q40-15 39 43Z',WHT);eyes(14,-3);path('M-10 7H10L0 19Z',ORANGE,INK,3)});
skin('Bumblebee',YELLOW,()=>{rot(.35,()=>{rect(-50,-27,100,15,INK);rect(-50,13,100,16,INK);ellipse(-19,-22,14,16,SKY,INK,3);ellipse(19,-22,14,16,SKY,INK,3);eyes(11,0);smile(4)})});
skin('Ladybug',RED,()=>{circle(0,-41,24,INK);line([[0,-15],[0,50]],INK,7);for(const [x,y] of [[-23,-4],[23,-4],[-15,23],[15,23]])circle(x,y,8,INK);eyes(8,-31,WHT,4)});
skin('Shiba', '#edac59',()=>{path('M-40-12L-29-43-10-23H10L29-43 40-12',BROWN,INK,4);path('M-44 21Q-22-18 0 8Q22-18 44 21V47H-44Z',WHT);eyes(15,-6);nose(9);smile(19)});
skin('Koala',GRAY,()=>{circle(-34,-25,19,'#777c87',INK,4);circle(34,-25,19,'#777c87',INK,4);circle(-34,-25,10,CREAM);circle(34,-25,10,CREAM);ellipse(0,5,33,37,GRAY);eyes(17,-5);ellipse(0,7,9,15,INK);smile(23)});
skin('Axolotl', '#f8b9cb',()=>{for(const a of [-1,1])for(let i=0;i<3;i++)ellipse(a*(34+i*1),-21+i*16,10,4,RED,null,3,a*(i-1)*.5);ellipse(0,4,33,30,'#ffdce3');eyes(16,0);cheek();smile(10)});
skin('Tiger',ORANGE,()=>{for(const a of [-1,1]){path('M'+(a*45)+'-19L'+(a*16)+'-12 '+(a*43)+'-1Z',INK);path('M'+(a*48)+' 9L'+(a*25)+' 12 '+(a*43)+' 22Z',INK)}path('M-9-45L0-18 9-45Z',INK);ellipse(-10,14,14,12,WHT);ellipse(10,14,14,12,WHT);eyes(15,-3);nose(9)});
skin('Cow',WHT,()=>{path('M-44-45Q-9-40-18-10T-45 7Z M45-40Q12-40 23-14Q47 3 51-8Z M-45 21Q-12 19-18 50H-45Z',INK);ellipse(0,21,29,17,PINK,INK,4);eyes(16,-5);eyes(10,21,INK,3.8)});
skin('Owl',BROWN,()=>{path('M-39-34L0-19 39-34 32 12H-32Z','#dfba82');circle(-18,-9,17,WHT,INK,4);circle(18,-9,17,WHT,INK,4);eyes(18,-9,INK,7);path('M-8 9H8L0 22Z',ORANGE,INK,3);path('M-18 31Q0 22 18 31',null,CREAM,6)});
skin('Hamster', '#e9ac6f',()=>{circle(-26,-28,15,BROWN);circle(26,-28,15,BROWN);circle(-26,-28,8,PINK);circle(26,-28,8,PINK);ellipse(0,26,35,24,WHT);ellipse(-20,15,16,13,CREAM);ellipse(20,15,16,13,CREAM);eyes(15,-4);nose(7);ellipse(0,19,6,5,WHT,INK,3)});
skin('Octopus', '#c282d9',()=>{for(let x=-32;x<=32;x+=16)ellipse(x,26,9,17,VIOLET,INK,3);ellipse(0,-5,37,32,'#d59fe0',INK,4);eyes(16,-6);cheek(25,5);circle(0,8,5,INK)});
skin('Shark',SKY,()=>{path('M-49 19Q0-31 49 19V50H-49Z',WHT);eyes(22,-10,INK,5);path('M-22 14Q0-2 22 14Q0 34-22 14Z',INK);for(let x=-14;x<16;x+=9)path('M'+x+' 11l5 9 4-9Z',WHT)});
skin('Chameleon',GREEN,()=>{path('M-44 12Q-30 34 9 15Q37-7 35-41H50V50H-50Z','#498e51');circle(13,-11,19,YELLOW,INK,4);circle(17,-11,9,INK);circle(20,-14,3,WHT);path('M-29 14Q-3 25 24 13',null,INK,5);for(let i=0;i<3;i++)circle(-26+i*10,-21+i*2,5,TEAL)});
skin('Jellyfish',BLUE,()=>{for(let x=-24;x<=24;x+=12)path('M'+x+' 8q-10 10 0 19t0 22',null,SKY,5);path('M-34 10Q-34-35 0-35Q34-35 34 10Q0 26-34 10Z',PINK,INK,4);eyes(13,1);smile(6)});
skin('Bunny',WHT,()=>{ellipse(-16,-29,10,21,CREAM,INK,4,-.2);ellipse(16,-29,10,21,CREAM,INK,4,.2);ellipse(-16,-29,4,14,PINK);ellipse(16,-29,4,14,PINK);eyes(15,5);cheek(27,16);nose(16);path('M0 22V27M-10 28Q-4 34 0 27Q4 34 10 28',null,INK,4)});
skin('Raccoon',GRAY,()=>{path('M-38-25L-19-38-8-21H8L19-38 38-25',INK);path('M-45-8Q-20-20 0-2Q20-20 45-8L34 13Q15 18 0 9Q-15 18-34 13Z',INK);eyes(18,-2,WHT,5);ellipse(0,22,23,17,WHT);nose(14);smile(26)});

category('Comida');
skin('Fried egg',WHT,()=>{path('M-41-3Q-35-32-12-32Q18-45 32-11Q48 1 29 25Q12 42-6 33Q-41 41-41-3Z',CREAM);circle(2,2,23,YELLOW,INK,4);highlight(-5,-5,'#ffef9e')});
skin('Watermelon',GREEN,()=>{circle(0,0,37,'#a4d271');circle(0,0,31,RED);repeat(8,(i,a)=>rot(a,()=>ellipse(0,-20,3,6,INK)))});
skin('Lemon',YELLOW,()=>{circle(0,0,38,WHT);circle(0,0,33,'#ffd95a');repeat(8,(i,a)=>rot(a,()=>line([[0,0],[0,-32]],WHT,4)));circle(0,0,5,WHT)});
skin('Kiwi',BROWN,()=>{circle(0,0,38,'#8bbf52');circle(0,0,15,CREAM);repeat(12,(i,a)=>rot(a,()=>ellipse(0,-22,3,5,INK)))});
skin('Avocado','#45875c',()=>{ellipse(0,2,33,39,'#b0cd71');ellipse(0,12,20,22,BROWN,INK,4);highlight(-17,-18,'#d9e49f')});
skin('Strawberry',RED,()=>{path('M-28-40L-8-24 0-46 8-24 28-40 33-24 0-16-33-24Z',GREEN,INK,3);for(const [x,y] of [[-23,-4],[0,-5],[23,-4],[-13,15],[13,15],[0,31]])ellipse(x,y,3,6,YELLOW,null,3,.23)});
skin('Orange',ORANGE,()=>{circle(0,0,40,'#fff0b2');circle(0,0,34,'#ffb247');repeat(7,(i,a)=>rot(a,()=>line([[0,0],[0,-33]],WHT,5)));circle(0,0,6,WHT)});
skin('Apple',RED,()=>{path('M0-25Q-3-40 8-47',null,INK,6);ellipse(15,-31,16,7,GREEN,INK,3,-.5);highlight(-22,-16,'#ffada0')});
skin('Peach',PINK,()=>{ellipse(-14,4,29,39,'#f7b398');ellipse(14,4,29,39,'#ef8f85');path('M0-15Q-9 2 0 27',null,'#d76868',5);ellipse(6,-29,20,8,GREEN,INK,3,-.5)});
skin('Cookie', '#d79c60',()=>{for(const [x,y,a] of [[-22,-20,.3],[16,-26,0],[-6,0,.5],[24,13,.8],[-23,21,1],[4,29,.2]])rot(a,()=>rect(-6,-5,12,10,'#75452d',INK,2,2),x,y)});
skin('Donut', '#dca360',()=>{circle(0,0,37,PINK);circle(0,0,15,CREAM,INK,5);for(const [x,y,a] of [[-23,-18,.3],[2,-27,.6],[25,-8,.7],[20,20,-.4],[-4,28,.2],[-26,10,-.2]])rot(a,()=>line([[-4,0],[4,0]],WHT,4),x,y)});
skin('Cinnamon roll', '#ca854a',()=>{path('M-40 10Q-45-25-15-37Q22-49 38-16Q53 18 21 33Q-9 46-26 19Q-38-7-12-19Q13-30 23-8Q35 15 10 20Q-10 25-12 6Q-14-4 1-7',null,CREAM,9)});
skin('Pepperoni', '#d89d5a',()=>{circle(0,0,39,RED);circle(0,0,34,YELLOW);for(const [x,y] of [[-18,-20],[18,-15],[0,0],[-19,18],[19,21]])circle(x,y,8,RED,INK,3)});
skin('Maki',INK,()=>{circle(0,0,37,WHT);rect(-19,-18,25,21,'#ea926d',INK,3,6);rect(3,-5,17,21,GREEN,INK,3,4);rect(-15,7,15,15,YELLOW,INK,3,4)});
skin('Ramen',CREAM,()=>{path('M-42 4Q0 16 42 4Q34 41 0 42Q-34 41-42 4Z',RED,INK,5);ellipse(0,3,41,13,ORANGE,INK,4);for(let x=-22;x<=22;x+=12)path('M'+x+' 8q-12-13 0-17t0-15',null,CREAM,4);rot(-.45,()=>{line([[18,-38],[18,6]],BROWN,4);line([[28,-38],[28,6]],BROWN,4)})});
skin('Bagel', '#c88c48',()=>{circle(0,0,37,'#e7ae61');circle(0,0,14,CREAM,INK,5);repeat(10,(i,a)=>rot(a,()=>ellipse(0,-27,2.8,5.5,WHT)))});
skin('Chocolate',BROWN,()=>{rot(-.3,()=>{rect(-28,-33,56,66,'#6b4332',INK,4,5);for(let y=-25;y<=10;y+=17)for(let x=-21;x<=4;x+=25)rect(x,y,17,12,'#a36b47',null,0,2)})});
skin('Bubble gum',PINK,()=>{path('M-48 9Q-17-28 48-11V-23Q-6-38-48-2Z','#f9cbd9');circle(12,8,23,'#e96da0');highlight(4,-1,'#ffd7e5')});
skin('Macaron',VIOLET,()=>{path('M-44-8Q0-49 44-8L36 1H-36Z','#c5a9e7',INK,4);path('M-40 7H40Q32 39 0 39Q-32 39-40 7Z','#b08bdb',INK,4);rect(-37,-2,74,12,CREAM,INK,4,5)});
skin('Peppermint',WHT,()=>{repeat(6,(i,a)=>rot(a,()=>path('M0 0Q-4-25-15-46L10-50Q23-23 0 0Z',RED)));circle(0,0,4,RED)});

category('Espacio');
skin('Moon craters','#d5d4d1',()=>{circle(-19,-19,12,'#999fa3');circle(18,-8,15,'#aeb3b6');circle(-8,23,11,'#a5a9ac');arc(-19,-19,12,Math.PI,2*Math.PI,WHT,3);arc(18,-8,15,Math.PI,2*Math.PI,WHT,3);circle(21,24,5,'#a9abad')});
skin('Earth',BLUE,()=>{path('M-27-41L-8-31-7-20 12-9 8 4-10 8-16 22-26 18-29-1-46-9-46-32Z M22 4L42 9 39 29 21 37 13 21Z',GREEN);path('M-31-42Q0-34 25-41M-26 40Q0 32 19 43',null,WHT,6)});
skin('Mars','#d96a49',()=>{path('M-48-10Q-10-37 48-13L48-24Q-2-47-48-25Z M-47 12Q8 40 46 25V38Q-3 57-48 27Z','#a83e33');circle(14,1,10,'#bc4c38');circle(-15,17,6,'#eb8962')});
skin('Saturn','#27334d',()=>{circle(0,0,28,'#e8bc7c',INK,4);path('M-25-7Q0-3 25-7M-24 8Q0 11 24 8',null,'#bf8d56',4);rot(-.4,()=>{ellipse(0,0,42,12,null,CREAM,6);path('M-36-6Q0-20 36-6',null,'#27334d',3)});star(-29,-29,5,WHT,null,4)});
skin('Jupiter',CREAM,()=>{path('M-50-21Q-7-7 50-22V-8Q0 4-50-8Z M-50 8Q-10 21 50 5V19Q-4 33-50 19Z',BROWN);ellipse(18,12,17,10,RED,CREAM,3);path('M-50-34H50M-50 33H50',null,ORANGE,6)});
skin('Neptune',BLUE,()=>{path('M-50-15Q-30-25-8-13T50-15M-50 6Q-11-6 12 5T50 3M-50 25Q-11 8 15 25T50 22',null,SKY,7);ellipse(-15,-8,12,5,'#2357aa')});
skin('Black hole',INK,()=>{rot(-.4,()=>{ellipse(0,0,43,21,null,YELLOW,7);ellipse(0,0,39,25,null,ORANGE,4);circle(0,0,21,INK);arc(0,0,21,0,Math.PI*2,'#f8c975',3);path('M-43 0Q0 29 43 0',null,WHT,4)})});
skin('Solar flare',RED,()=>{repeat(12,(i,a)=>rot(a,()=>path('M-5-25L4-49 11-31Z',YELLOW)));circle(0,0,31,ORANGE);circle(0,0,22,YELLOW);highlight(-9,-9,WHT)});
skin('Comet','#202b46',()=>{path('M-49-43L19-1-1 21-48 5Z',SKY);path('M-42-28L14 4-1 17Z',WHT);circle(13,12,19,CREAM,INK,3);circle(18,6,5,'#c3b4a4');star(29,-24,6,YELLOW,null,4)});
skin('Constellation','#232d4b',()=>{const pts=[[-28,-14],[-10,8],[8,-8],[22,20],[31,-19]];line(pts,SKY,3);pts.forEach(([x,y],i)=>star(x,y,i%2?7:5,WHT,null,4));circle(-26,23,2,YELLOW)});
skin('Nebula','#4e478d',()=>{path('M-50 26Q-13-31 50-17L50-35Q-21-43-50 10Z',PINK);path('M-50 45Q0-5 50 1V20Q4 13-50 54Z',SKY);star(8,-15,13,WHT,null,4);star(-28,12,5,YELLOW,null,4);circle(25,23,3,WHT)});
skin('Astronaut',WHT,()=>{rect(-39,-25,78,48,'#2b3d55',INK,5,21);path('M-28-13Q-8-20 16-12',null,SKY,6);rect(-16,31,32,17,GRAY,INK,4,4);circle(29,13,4,YELLOW)});
skin('UFO','#243652',()=>{ellipse(0,5,39,17,GRAY,INK,4);path('M-21 0Q-20-27 0-27Q20-27 21 0Q0 9-21 0Z',SKY,INK,4);for(const x of [-24,0,24])circle(x,12,4,YELLOW);path('M-11 23L-24 42H24L11 23Z','#91c89a')});
skin('Alien',GREEN,()=>{path('M0-34Q36-34 33-4Q29 24 0 39Q-29 24-33-4Q-36-34 0-34Z','#a8df77',INK,4);ellipse(-15,-3,9,16,INK,null,3,-.6);ellipse(15,-3,9,16,INK,null,3,.6);line([[-6,20],[6,20]],INK,3)});
skin('Satellite','#233b59',()=>{rot(.65,()=>{rect(-10,-23,20,46,GRAY,INK,4,3);for(const a of [-1,1]){rect(a*30-13,-15,26,30,BLUE,WHT,3);line([[a*30,-15],[a*30,15]],SKY,3)}circle(0,-8,7,YELLOW,INK,3)})});
skin('Meteor',BROWN,()=>{path('M-41-26L-5-39 29-28 44 4 28 30-5 44-33 20-44-4Z','#9d7460',INK,4);path('M-5-39L-12-10 29-28M-12-10L28 30-5 44M-12-10L-33 20',null,'#624737',4);circle(12,3,6,'#6b4a3d')});
skin('Eclipse','#172338',()=>{circle(0,0,32,YELLOW);circle(10,-6,32,'#172338');arc(0,0,34,Math.PI*.3,Math.PI*1.6,ORANGE,4);star(28,26,6,WHT,null,4)});
skin('Lunar phase',INK,()=>{circle(0,0,32,WHT);circle(13,-9,30,INK);circle(-16,18,4,'#d7d6cd');star(21,18,7,YELLOW,null,4)});
skin('Astro badge',SKY,()=>{circle(0,0,31,BLUE,INK,4);path('M0-25L15 19 0 11-15 19Z',WHT,INK,4);arc(0,0,36,.3,2.7,YELLOW,4);circle(-25,-26,4,YELLOW)});
skin('Planet garden','#d4d8f3',()=>{circle(0,8,31,TEAL,INK,4);ellipse(-17,9,11,15,GREEN);ellipse(15,-4,14,8,GREEN);path('M0-23V-37M0-34Q-8-47-15-37Q-10-27 0-34M0-34Q8-47 15-37Q10-27 0-34',GREEN,INK,3)});

category('Naturaleza');
skin('Sunflower',YELLOW,()=>{repeat(12,(i,a)=>rot(a,()=>ellipse(0,-29,7,15,ORANGE,INK,2)));circle(0,0,23,BROWN,INK,4);for(let y=-12;y<=12;y+=8)for(let x=-12;x<=12;x+=8)circle(x,y,2,INK)});
skin('Daisy',GREEN,()=>{repeat(8,(i,a)=>rot(a,()=>ellipse(0,-23,10,21,WHT,INK,2.5)));circle(0,0,13,YELLOW,INK,4)});
skin('Tulip',CREAM,()=>{path('M0 42V0M0 29Q-24 12-29 22Q-15 39 0 33M0 21Q21 3 28 12Q23 30 0 28',GREEN,INK,4);path('M-25-26L-11-13 0-29 11-13 25-26Q33 8 0 10Q-33 8-25-26Z',RED,INK,4)});
skin('Cactus','#f1d7ac',()=>{path('M-12 43V-21Q-12-34 0-34Q12-34 12-21V7H20V-10Q20-18 28-18Q36-18 36-10V15Q36 23 12 23V43ZM-12 23Q-36 23-36 13V-4Q-36-12-28-12Q-20-12-20-4V5H-12Z',GREEN,INK,4);line([[0,-24],[0,30]],'#438e56',4)});
skin('Monstera','#b7d8a5',()=>{path('M-5 35Q-23 27-36 7L-17 11-35-9-12-3-20-29 0-39 21-30 13-7 35-10 20 12 38 6Q28 28 5 34Z','#367b54',INK,3);line([[0,-25],[0,40]],CREAM,4)});
skin('Mushroom',CREAM,()=>{path('M-10 5H10L15 39Q0 47-15 39Z',WHT,INK,4);path('M-39 7Q-36-35 0-35Q36-35 39 7Q0 20-39 7Z',RED,INK,5);circle(-19,-5,8,WHT);circle(5,-22,7,WHT);circle(23,2,7,WHT)});
skin('Fern','#295949',()=>{path('M-12 39Q15 10 11-39',null,'#c2d98a',5);for(let i=0;i<5;i++){let y=23-i*12,x=4+i*1.3;ellipse(x-12,y-6,16-i*1.5,5,'#a1cf79',null,2,.55);ellipse(x+12,y-5,16-i*1.5,5,'#a1cf79',null,2,-.65)}});
skin('Oak tree',SKY,()=>{rect(-8,6,16,44,BROWN,INK,4);for(const [x,y,r] of [[-20,0,19],[0,-17,25],[22,0,18],[0,5,21]])circle(x,y,r,GREEN,INK,3)});
skin('Mountain',SKY,()=>{path('M-50 40L-14-28 6 0 25-20 50 40Z','#657e8e',INK,4);path('M-26-5L-14-28 3-3-12-9-17 2Z M14-3L25-20 35-3 26-7 21 1Z',WHT);path('M-50 40Q-10 23 50 39V50H-50Z',GREEN)});
skin('Ocean wave',BLUE,()=>{path('M-48 24Q-15 31-7 0Q1-34 38-23Q14-15 18 5Q24 24 48 14V50H-48Z',SKY);path('M-45 27Q-13 28-6-2Q5-35 37-23Q16-18 13-7Q3-11-2 5Q-11 35-45 35Z',WHT)});
skin('Rain cloud',SKY,()=>{path('M-30-2Q-43-13-29-23Q-23-35-10-29Q10-45 23-24Q43-22 40-6Q37 7-30 7Z',WHT,INK,4);for(const x of [-21,0,21])line([[x+5,17],[x-2,32]],BLUE,6)});
skin('Snowflake',BLUE,()=>{repeat(6,(i,a)=>rot(a,()=>{line([[0,0],[0,-37]],WHT,5);line([[-9,-23],[0,-15],[9,-23]],WHT,4);line([[-6,-33],[0,-27],[6,-33]],WHT,4)}))});
skin('Lightning', '#343962',()=>{path('M7-39L-24 4H-4L-14 38 27-11H7Z',YELLOW,INK,4);star(-27,-22,6,SKY,null,4)});
skin('Volcano','#e1bd9f',()=>{path('M-49 43L-20-18H16L49 43Z','#62545a',INK,4);path('M-20-18H16L24 0 8-5 0 12-9-7-25 0Z',RED);path('M-12-25Q-22-42-8-43Q-2-51 6-37Q23-41 19-24',ORANGE,INK,3)});
skin('Flame',INK,()=>{path('M-27 30Q-47 7-18-15L-15-2Q8-17 7-43Q48-8 28 28Q0 49-27 30Z',RED);path('M-14 31Q-21 14-5 3L-3 14Q12 7 12-7Q31 23 11 34Z',YELLOW)});
skin('Water drop',SKY,()=>{path('M0-38Q10-20 25-1Q45 26 14 37Q-18 50-31 26Q-41 9 0-38Z',BLUE,INK,4);path('M-20 13Q-22 24-9 29',null,WHT,6)});
skin('Butterfly',CREAM,()=>{for(const a of [-1,1]){ellipse(a*20,-14,17,23,ORANGE,INK,4,a*.5);ellipse(a*19,15,16,19,YELLOW,INK,4,-a*.5);circle(a*23,-18,6,INK);circle(a*19,16,4,INK)}ellipse(0,0,5,29,INK);line([[-2,-24],[-12,-37]],INK,4);line([[2,-24],[12,-37]],INK,4)});
skin('Shell',PINK,()=>{repeat(7,(i,a)=>{const angle=-Math.PI+Math.PI*i/6;rot(angle,()=>ellipse(0,17,7,29,CREAM,INK,3),0,-13)});path('M-14 24L0 38 14 24Z',ORANGE,INK,4)});
skin('Amethyst','#d6c4e6',()=>{path('M-33-7L-21-31-5-14 9-38 25-22 34 8 11 36-19 30Z',VIOLET,INK,4);path('M-21-31L-17 17-33-7M-5-14L-17 17 11 36M9-38L7 4 25-22M7 4L34 8 11 36Z',null,WHT,3.5)});
skin('Fossil',CREAM,()=>{circle(0,0,36,'#d7bd91',INK,4);path('M-28 7Q-37-24-7-29Q23-34 30-7Q39 19 10 27Q-14 34-20 10Q-24-5-7-12Q10-13 12 2Q16 13 4 16Q-6 17-6 6',null,BROWN,6)});

category('Objetos cotidianos');
skin('Vinyl record',INK,()=>{for(const r of [36,31,26,21])arc(0,0,r,-2.7,-.9,'#777',2.8);for(const r of [36,28,23])arc(0,0,r,.3,1.6,'#555',2.8);circle(0,0,15,RED);circle(0,0,4,WHT)});
skin('Compact disc','#c9d6e2',()=>{repeat(6,(i,a)=>rot(a,()=>path('M0 0L-12-46H7Z',[PINK,SKY,YELLOW,VIOLET,TEAL,WHT][i])));circle(0,0,17,null,INK,3);circle(0,0,8,INK);circle(0,0,5,WHT)});
skin('Clock face',CREAM,()=>{repeat(12,(i,a)=>rot(a,()=>line([[0,-37],[0,-32]],INK,i%3===0?5:3)));line([[0,-20],[0,0],[19,10]],INK,6);circle(0,0,5,RED)});
skin('Compass',CREAM,()=>{circle(0,0,35,null,INK,3);repeat(4,(i,a)=>rot(a,()=>line([[0,-34],[0,-29]],INK,4)));rot(.6,()=>{path('M0-31L11 0 0 31-11 0Z',WHT,INK,4);path('M0-31L11 0H-11Z',RED);circle(0,0,4,INK)})});
skin('Camera lens', '#5b6573',()=>{circle(0,0,35,INK);circle(0,0,29,BLUE,'#9bbcce',4);circle(0,0,19,'#203754',INK,4);ellipse(-9,-10,10,6,SKY,null,3,-.7);circle(10,12,4,VIOLET)});
skin('Alarm clock',RED,()=>{circle(0,0,33,WHT,INK,4);line([[0,-20],[0,0],[17,-5]],INK,5);circle(0,0,4,INK);ellipse(-28,-34,13,7,YELLOW,INK,3,-.5);ellipse(28,-34,13,7,YELLOW,INK,3,.5)});
skin('Keyhole',GRAY,()=>{circle(0,-10,13,INK);path('M-6-3L-13 23H13L6-3Z',INK);circle(0,0,34,null,'#757980',4);for(const a of [-1,1])circle(a*33,0,3,INK)});
skin('Button',TEAL,()=>{circle(0,0,33,null,'#227a74',5);for(const [x,y] of [[-11,-11],[11,-11],[-11,11],[11,11]])circle(x,y,6,INK);path('M-11-11L11 11M11-11L-11 11',null,CREAM,5)});
skin('Yarn',RED,()=>{for(let i=-40;i<=40;i+=9)path('M-50 '+i+'Q-9 '+(i-18)+' 50 '+(i+14),null,'#f5a29a',4);for(let i=-35;i<=35;i+=10)path('M'+i+' 51Q'+(i-23)+' 12 '+(i+18)+'-48',null,'#b63938',4);highlight(-22,-23,'#ffc2af')});
skin('Basket weave',CREAM,()=>{for(let i=-48;i<48;i+=18)for(let j=-48;j<48;j+=18){const flip=((i+j)/18)%2===0;rect(i+1,j+1,16,16,flip?BROWN:ORANGE);line(flip?[[i+4,j+7],[i+14,j+7]]:[[i+7,j+4],[i+7,j+14]],CREAM,2.5)}});
skin('Bell',YELLOW,()=>{path('M-29 16Q-17 9-17-13Q-17-34 0-34Q17-34 17-13Q17 9 29 16Z',ORANGE,INK,5);rect(-29,15,58,8,YELLOW,INK,4,4);circle(0,29,7,INK);highlight(-6,-15,WHT)});
skin('Light bulb', '#e9e4d7',()=>{circle(0,-9,26,YELLOW,INK,4);path('M-16 9L-10 23H10L16 9Z',YELLOW);rect(-11,23,22,17,GRAY,INK,4,4);line([[-8,30],[8,30]],INK,3);path('M-7 16V1L0 7 7 1V16',null,ORANGE,4)});
skin('Safety pin', '#e6c851',()=>{rot(-.6,()=>{rect(-14,-34,28,69,null,INK,6,14);rect(-18,-40,36,22,GRAY,INK,4,6);line([[0,-18],[0,17]],GRAY,6);circle(0,25,9,GRAY,INK,4)})});
skin('Pencil', '#e5dbcb',()=>{rot(.65,()=>{rect(-10,-38,20,62,YELLOW,INK,4,3);rect(-10,-45,20,16,PINK,INK,4,3);path('M-10 24H10L0 42Z',CREAM,INK,4);path('M-4 35H4L0 43Z',INK);line([[-3,-26],[-3,21]],ORANGE,3)})});
skin('Paint palette',CREAM,()=>{path('M-33 15Q-49-17-19-33Q7-50 29-28Q49-5 22 5Q2 9 13 24Q25 42-4 41Q-25 36-33 15Z',WHT,INK,4);for(const [x,y,f] of [[-22,-13,RED],[-7,-26,YELLOW],[12,-22,BLUE],[-25,9,GREEN],[-9,27,VIOLET]])circle(x,y,6,f)});
skin('Umbrella',SKY,()=>{path('M-38 0Q-38-36 0-36Q38-36 38 0Q20-9 13 0Q0-9-13 0Q-20-9-38 0Z',RED,INK,4);path('M0 0V27Q0 42 13 34',null,INK,6);path('M0-35Q-17-15-13 0M0-35Q17-15 13 0',null,CREAM,4)});
skin('Tea cup',CREAM,()=>{circle(0,0,40,WHT,INK,3);circle(0,0,32,'#a86a43');ellipse(-7,-9,17,9,'#c69061',null,3,-.4);path('M-32 9Q0 27 32 9',null,'#7a482e',4);ellipse(35,10,8,12,null,INK,4)});
skin('Thimble',SKY,()=>{path('M-24 26L-17-22Q0-41 17-22L24 26Z',GRAY,INK,5);ellipse(0,27,25,8,CREAM,INK,4);for(let y=-18;y<=15;y+=10)for(let x=-10;x<=10;x+=10)circle(x,y,3,'#65717c');path('M-12-23Q0-30 12-23',null,WHT,5)});
skin('Tiny globe',CREAM,()=>{circle(0,-4,29,TEAL,INK,4);path('M-23-15L-8-22 7-4 0 13-13 10-18-3Z M11 10L25 3 25 16 15 21Z',GREEN);rot(-.4,()=>arc(0,-4,36,0,Math.PI*1.07,INK,4));line([[0,29],[0,40]],INK,5);line([[-18,40],[18,40]],INK,5)});
skin('Postage stamp',SKY,()=>{rect(-27,-32,54,64,WHT,INK,4,3);rect(-20,-24,40,36,CREAM,INK,3);path('M-20 9L-9-8 1 3 10-10 20 9Z',TEAL);circle(10,-15,5,YELLOW);for(let x=-22;x<=22;x+=11)circle(x,27,3,INK)});

category('Robots y tecnología');
skin('Robot face',GRAY,()=>{rect(-35,-25,70,48,'#737b86',INK,5,12);rect(-25,-15,18,14,SKY,INK,3,3);rect(7,-15,18,14,SKY,INK,3,3);rect(-16,10,32,8,INK,null,3,3);line([[0,-25],[0,-38]],INK,5);circle(0,-39,5,RED)});
skin('CRT', '#858995',()=>{rect(-37,-31,74,57,INK,INK,4,11);rect(-29,-23,58,40,'#84be83',null,4,8);for(let y=-18;y<=13;y+=7)line([[-24,y],[24,y]],'#589b63',2);path('M-19-5L-7 4-19 13',null,INK,4);line([[0,13],[15,13]],INK,4);circle(24,33,4,RED)});
skin('Floppy disk',BLUE,()=>{rect(-29,-39,58,78,'#253a6a',INK,4,5);rect(-19,-37,38,24,GRAY,INK,3);rect(-6,-37,11,19,INK);rect(-20,0,40,29,WHT,INK,3,3);line([[-12,10],[12,10]],BLUE,4);line([[-12,20],[5,20]],GRAY,3)});
skin('Gamepad',CREAM,()=>{path('M-33-23H33Q42-11 39 12L31 28Q23 37 13 21H-13Q-23 37-31 28L-39 12Q-42-11-33-23Z','#586176',INK,4);rect(-28,-11,22,7,WHT,null,3,2);rect(-21,-18,8,22,WHT,null,3,2);circle(21,-8,7,RED);circle(28,7,6,YELLOW)});
skin('Arcade',BLUE,()=>{rect(-25,-36,50,53,INK,INK,5,5);rect(-17,-27,34,24,SKY,null,3,3);path('M-33 10H33L28 35H-28Z',RED,INK,4);circle(17,23,5,YELLOW);line([[-14,25],[-14,10]],INK,5);circle(-14,9,7,WHT,INK,3)});
skin('Battery',WHT,()=>{rot(-.3,()=>{rect(-21,-34,42,68,INK,INK,4,6);rect(-9,-43,18,9,GRAY,INK,3,2);rect(-14,-26,28,52,GREEN,null,3,2);path('M4-20L-12 3H0L-4 20 13-5H2Z',YELLOW)})});
skin('Circuit board','#2d855c',()=>{rect(-13,-13,26,26,INK,CREAM,3,3);for(let i=-27;i<=27;i+=18){line([[i,-45],[i,-18],[0,-18],[0,-13]],YELLOW,3);line([[i,45],[i,18],[0,18],[0,13]],YELLOW,3)}line([[-45,-3],[-24,-3],[-24,8],[-13,8]],YELLOW,3);line([[45,-3],[24,-3],[24,8],[13,8]],YELLOW,3);circle(0,0,4,WHT)});
skin('Pixel heart',INK,()=>{path('M-32-20H-8V-12H8V-20H32V7H24V16H16V24H8V32H-8V24H-16V16H-24V7H-32Z',RED);rect(-24,-12,9,9,PINK)});
skin('Cassette', '#e8bc6b',()=>{rect(-37,-22,74,44,CREAM,INK,4,6);rect(-25,-10,50,20,GRAY,INK,3,5);circle(-15,0,8,WHT,INK,3);circle(15,0,8,WHT,INK,3);path('M-20 20L-14 9H14L20 20Z',INK);rect(-8,-3,16,6,INK)});
skin('Boombox',RED,()=>{rect(-35,-25,70,53,GRAY,INK,4,5);rect(-13,-34,26,10,null,INK,4,4);circle(-21,9,12,INK);circle(21,9,12,INK);circle(-21,9,4,GRAY);circle(21,9,4,GRAY);rect(-8,-14,16,11,SKY,INK,3);line([[-21,-15],[-13,-15]],INK,4)});
skin('Headphones',BLUE,()=>{arc(0,-5,30,Math.PI,0,INK,9);rect(-36,-7,17,34,WHT,INK,5,6);rect(19,-7,17,34,WHT,INK,5,6);arc(0,-5,23,Math.PI,0,SKY,4)});
skin('Microphone',GRAY,()=>{rot(.45,()=>{rect(-11,-34,22,43,INK,INK,4,11);for(let y=-23;y<4;y+=7)line([[-7,y],[7,y]],GRAY,3);path('M-19-3V3Q-19 22 0 22Q19 22 19 3V-3M0 22V36M-14 36H14',null,INK,5)})});
skin('Speaker',INK,()=>{circle(0,0,37,GRAY);circle(0,0,31,'#4e535d',INK,4);circle(0,0,18,INK);circle(0,0,11,GRAY);arc(0,0,29,-2.7,-1.4,WHT,3)});
skin('Radar', '#213d3c',()=>{circle(0,0,35,null,GREEN,4);circle(0,0,23,null,GREEN,3);circle(0,0,10,null,GREEN,3);path('M0 0L0-35Q21-35 31-16Z','#b0df8e');line([[0,0],[29,-20]],WHT,4);circle(-12,15,4,YELLOW);circle(7,-22,4,WHT)});
skin('Steampunk gear',CREAM,()=>{repeat(10,(i,a)=>rot(a,()=>rect(-7,-39,14,17,BROWN,INK,3,2)));circle(0,0,31,'#c88d46',INK,4);circle(0,0,15,CREAM,INK,5);circle(0,0,5,INK)});
skin('Control knob',GRAY,()=>{repeat(9,(i,a)=>{rot(a*.8-.5,()=>line([[0,-43],[0,-36]],INK,3))});circle(0,0,29,'#4f5966',INK,4);rot(.6,()=>line([[0,-6],[0,-23]],WHT,6));circle(0,0,6,INK)});
skin('LED matrix',INK,()=>{for(let y=-24;y<=24;y+=12)for(let x=-24;x<=24;x+=12)circle(x,y,3.5,'#365644');for(const [x,y] of [[-12,-12],[12,-12],[-24,0],[24,0],[-12,12],[0,12],[12,12]])circle(x,y,5,'#a9ea80')});
skin('Magnet',CREAM,()=>{rot(.35,()=>{path('M-31-27V8Q-31 35 0 35Q31 35 31 8V-27H12V8Q12 16 0 16Q-12 16-12 8V-27Z',RED,INK,4);rect(-31,-27,19,13,GRAY,INK,3);rect(12,-27,19,13,GRAY,INK,3)})});
skin('Battery core',INK,()=>{circle(0,0,36,GRAY);circle(0,0,30,'#204f68',INK,3);circle(0,0,21,SKY);circle(0,0,13,WHT);repeat(6,(i,a)=>rot(a,()=>rect(-4,-36,8,12,INK)))});
skin('Pixel invader',VIOLET,()=>{path('M-27-16H-17V-25H-8V-16H8V-25H17V-16H27V-7H36V19H27V10H18V25H9V15H-9V25H-18V10H-27V19H-36V-7H-27Z',INK);rect(-19,-6,10,10,WHT);rect(9,-6,10,10,WHT)});

category('Caras y personajes');
skin('Happy',YELLOW,()=>{eyes(17,-7,INK,6);path('M-22 8Q0 17 22 8Q20 34 0 34Q-20 34-22 8Z',INK);path('M-11 27Q0 17 11 27Q0 37-11 27Z',PINK)});
skin('Sleepy',SKY,()=>{path('M-28-4Q-17 7-6-4M6-4Q17 7 28-4',null,INK,6);ellipse(0,17,7,10,INK);text('Z',25,-24,22,WHT)});
skin('Dizzy',CREAM,()=>{for(const x of [-17,17])path('M'+(x-9)+' -2q0-11 9-11q13 0 10 12q-3 10-12 6q-6-4-1-8',null,INK,4);path('M-12 17Q-6 9 0 17T12 17',null,INK,5)});
skin('Angry',RED,()=>{line([[-28,-16],[-7,-6]],INK,7);line([[28,-16],[7,-6]],INK,7);eyes(16,1,INK,5);path('M-14 25Q0 9 14 25',null,INK,6)});
skin('Surprised',CREAM,()=>{ellipse(-17,-10,8,12,INK);ellipse(17,-10,8,12,INK);ellipse(0,16,11,15,INK);ellipse(0,23,7,4,PINK)});
skin('Cool',YELLOW,()=>{rect(-36,-13,31,18,INK,null,4,4);rect(5,-13,31,18,INK,null,4,4);line([[-5,-6],[5,-6]],INK,5);line([[-29,-9],[-17,-9]],WHT,4);line([[12,-9],[24,-9]],WHT,4);path('M-13 16Q2 28 15 14',null,INK,5)});
skin('Wink',ORANGE,()=>{circle(-17,-6,6,INK);path('M6-4Q16-14 27-4M-12 14Q0 25 14 12',null,INK,6);cheek(28,12)});
skin('Love eyes',PINK,()=>{for(const x of [-17,17])path('M'+x+' 5Q'+(x-18)+'-8 '+(x-7)+'-16Q'+x+'-20 '+x+'-9Q'+(x+7)+'-20 '+(x+14)+'-9Q'+(x+19)+'-2 '+x+' 5Z',RED,INK,3);smile(14)});
skin('Teary',SKY,()=>{path('M-28-4Q-17-18-6-4M6-4Q17-18 28-4',null,INK,6);path('M-20 5Q-31 20-20 24Q-9 20-20 5Z',WHT);path('M-12 24Q0 12 12 24',null,INK,5)});
skin('Clown',WHT,()=>{path('M-40-30L-9-18 0-40 9-18 40-30 29-6H-29Z',BLUE,INK,4);eyes(17,0);circle(0,10,8,RED,INK,3);path('M-18 19Q0 34 18 19',null,RED,7);cheek(27,11)});
skin('Little devil',RED,()=>{path('M-35-11L-30-42-10-21M35-11L30-42 10-21',INK);path('M-26-9L-6-2M26-9L6-2',null,INK,6);eyes(15,2,INK,5);path('M-19 13Q0 26 19 13Q13 34 0 34Q-13 34-19 13Z',INK);path('M-15 15L-9 23-5 18M15 15L9 23 5 18',WHT)});
skin('Angel',SKY,()=>{ellipse(0,-31,23,8,null,YELLOW,6);circle(0,7,30,WHT,INK,4);eyes(13,4);cheek(22,13);smile(14)});
skin('Ghost', '#5e71a4',()=>{path('M-29 35V-8Q-29-36 0-36Q29-36 29-8V35L14 25 0 37-14 25Z',WHT,INK,4);ellipse(-12,-5,5,9,INK);ellipse(12,-5,5,9,INK);ellipse(0,13,6,8,INK)});
skin('Skeleton',CREAM,()=>{path('M-33-1Q-33-35 0-35Q33-35 33-1Q33 18 18 20V35H-18V20Q-33 18-33-1Z',WHT,INK,5);circle(-13,0,10,INK);circle(13,0,10,INK);path('M0 9L-5 18H5Z',INK);for(const x of [-8,0,8])line([[x,25],[x,35]],INK,3)});
skin('Mummy',CREAM,()=>{for(let y=-42;y<45;y+=13)line([[-50,y+4],[50,y-5]],BROWN,4);rot(-.3,()=>rect(-48,-14,96,26,INK));eyes(16,0,YELLOW,5)});
skin('Ninja',INK,()=>{path('M-45-15Q0-22 45-15V11Q0 4-45 11Z',CREAM);line([[-26,-9],[-8,-2]],INK,5);line([[26,-9],[8,-2]],INK,5);eyes(16,1,INK,4);path('M-44 32Q0 20 44 32',null,RED,7)});
skin('Wizard',VIOLET,()=>{path('M-32-8L0-40 26-8H38V2H-38Z',BLUE,INK,4);star(0,-17,8,YELLOW);ellipse(0,20,26,25,CREAM);eyes(13,12);path('M-24 22Q-2 10 24 22L0 43Z',WHT,INK,3)});
skin('Pirate',CREAM,()=>{path('M-45-12V-46H45V-12Z',INK);rect(-43,-18,86,10,RED);circle(-15,1,6,INK);circle(17,1,12,INK);line([[6,-11],[30,15]],INK,5);path('M-16 18Q0 27 16 18',null,INK,5);circle(-30,21,7,null,YELLOW,4)});
skin('Jester',PINK,()=>{path('M-43-19L-22-40 0-22 22-40 43-19 30 0H-30Z',RED,INK,4);path('M0-22L22-40 43-19 30 0H0Z',BLUE);circle(-22,-39,6,YELLOW,INK,3);circle(22,-39,6,YELLOW,INK,3);ellipse(0,19,33,26,CREAM);eyes(14,13);smile(22)});
skin('Knight',GRAY,()=>{path('M-33 29V-14Q-33-34 0-41Q33-34 33-14V29L0 42Z','#77818a',INK,5);path('M-28-8H28V14L0 20-28 14Z',INK);for(const x of [-18,-6,6,18])line([[x,-4],[x,9]],GRAY,4);path('M0-38V-12',null,WHT,5)});

category('Juegos y símbolos');
skin('Poker chip',RED,()=>{circle(0,0,31,WHT,INK,4);repeat(6,(i,a)=>rot(a,()=>rect(-6,-46,12,12,WHT)));circle(0,0,21,RED,INK,3);text('25',0,0,19,WHT)});
skin('Ace of spades',CREAM,()=>{path('M0-29Q-13-14-25-3Q-42 18-17 22Q-7 26 0 15Q7 26 17 22Q42 18 25-3Q13-14 0-29ZM-5 13L-12 34H12L5 13Z',INK)});
skin('Diamond card',WHT,()=>{path('M0-36L27 0 0 36-27 0Z',RED,INK,4)});
skin('Lucky clover',CREAM,()=>{for(const [x,y] of [[-13,-13],[13,-13],[-13,13],[13,13]])circle(x,y,15,GREEN,INK,3);circle(0,0,13,GREEN);path('M0 10Q11 28 2 40',null,INK,4)});
skin('Gold coin',YELLOW,()=>{circle(0,0,34,null,ORANGE,6);circle(0,0,26,null,INK,3);star(0,0,18,ORANGE,INK);arc(0,0,34,-2.5,-1,WHT,4)});
skin('Key',BLUE,()=>{rot(.6,()=>{circle(0,-18,17,YELLOW,INK,4);circle(0,-18,6,BLUE,INK,3);path('M-6-1H6V19H16V28H6V39H-6Z',YELLOW,INK,4)})});
skin('Lock',GRAY,()=>{path('M-19-5V-19Q-19-37 0-37Q19-37 19-19V-5',null,INK,9);rect(-28,-8,56,45,YELLOW,INK,5,7);circle(0,9,7,INK);rect(-3,10,6,14,INK)});
skin('Treasure map',CREAM,()=>{path('M-34-26L-10-33 13-22 34-30V29L13 36-10 25-34 33Z','#e6bf82',INK,4);path('M-10-33V25M13-22V36',null,BROWN,3);path('M-25 10Q-5-27 4 9Q8 27 22 8',null,INK,4);line([[15,1],[28,14]],RED,5);line([[28,1],[15,14]],RED,5)});
skin('Crown',YELLOW,()=>{path('M-34-23L-15-5 0-31 15-5 34-23 25 24H-25Z',ORANGE,INK,5);rect(-24,24,48,9,CREAM,INK,4,2);circle(0,11,7,RED,INK,3)});
skin('Shield',BLUE,()=>{path('M0-36L32-25V9Q23 29 0 40Q-23 29-32 9V-25Z',WHT,INK,5);path('M0-28L23-20V7Q16 22 0 30Z',RED);path('M0-28L-23-20V7Q-16 22 0 30Z',BLUE)});
skin('Sword', '#747e8d',()=>{rot(.65,()=>{path('M0-40L10-20V16H-10V-20Z',WHT,INK,4);line([[0,-29],[0,13]],GRAY,4);rect(-18,14,36,9,YELLOW,INK,3,3);rect(-6,23,12,18,BROWN,INK,3,2)})});
skin('Potion',VIOLET,()=>{path('M-12-27H12V-8Q35 3 30 25Q25 40 0 40Q-25 40-30 25Q-35 3-12-8Z',SKY,INK,5);path('M-27 11Q0 2 27 11V23Q23 36 0 37Q-23 36-27 23Z',TEAL);rect(-15,-35,30,13,BROWN,INK,4,3);circle(11,18,5,WHT);circle(-9,25,3,WHT)});
skin('Hourglass',BROWN,()=>{rect(-29,-34,58,8,YELLOW,INK,3,2);rect(-29,27,58,8,YELLOW,INK,3,2);path('M-21-26Q-20-13 0 0Q-20 13-21 27H21Q20 13 0 0Q20-13 21-26Z',WHT,INK,4);path('M-15-19H15L0-2Z M-15 26L0 11 15 26Z',ORANGE)});
skin('Bomb', '#60656a',()=>{circle(-4,7,29,INK);path('M5-20Q7-37 22-33',null,BROWN,6);star(26,-29,12,YELLOW,RED);highlight(-14,-2,GRAY)});
skin('Target',WHT,()=>{circle(0,0,36,RED);circle(0,0,25,WHT);circle(0,0,14,RED);circle(0,0,6,INK)});
skin('Achievement',BLUE,()=>{circle(0,0,32,YELLOW,INK,4);star(0,0,23,WHT,INK);path('M-15 29L-22 48-5 41 0 31 5 41 22 48 15 29Z',RED,INK,3)});
skin('Trophy',CREAM,()=>{path('M-22-30H22V-4Q22 19 0 19Q-22 19-22-4Z',YELLOW,INK,4);path('M-23-21H-36Q-36 8-20 9M23-21H36Q36 8 20 9',null,INK,4);line([[0,19],[0,32]],INK,7);rect(-19,31,38,8,ORANGE,INK,3,2)});
skin('Lucky seven',RED,()=>{circle(0,0,31,WHT,INK,4);text('7',0,0,43,RED);star(-30,-27,6,YELLOW,null,4);star(29,27,6,YELLOW,null,4)});
skin('Magic eye',VIOLET,()=>{path('M-39 0Q0-37 39 0Q0 37-39 0Z',WHT,INK,5);circle(0,0,17,TEAL,INK,4);circle(0,0,9,INK);circle(-4,-5,4,WHT)});
skin('Yin yang',WHT,()=>{path('M0-45A45 45 0 0 1 0 45A22.5 22.5 0 0 1 0 0A22.5 22.5 0 0 0 0-45Z',INK);circle(0,-22.5,6,INK);circle(0,22.5,6,WHT)});

category('Materiales y estampados');
skin('Terrazzo',CREAM,()=>{const bits=[[-31,-23,RED],[-9,-30,BLUE],[13,-28,TEAL],[31,-13,ORANGE],[-25,1,INK],[0,-7,PINK],[20,8,BLUE],[-15,20,TEAL],[5,30,RED],[-32,31,ORANGE],[32,30,INK]];bits.forEach(([x,y,f],i)=>rot(i*.9,()=>path('M-7-4L3-8 8 1 3 7-5 4Z',f),x,y))});
skin('Black checker',WHT,()=>{for(let y=-50;y<50;y+=20)for(let x=-50;x<50;x+=20)if(((x+y+100)/20)%2===0)rect(x,y,20,20,INK)});
skin('Houndstooth',CREAM,()=>{for(let y=-60;y<60;y+=24)for(let x=-60;x<60;x+=24)rot(0,()=>path('M0 0H12V6L24 6 12 18V12H6L-6 24V12H0Z',INK),x,y)});
skin('Gingham',WHT,()=>{for(let x=-50;x<50;x+=24)rect(x,-50,12,100,'rgba(220,53,51,.65)');for(let y=-50;y<50;y+=24)rect(-50,y,100,12,'rgba(220,53,51,.65)')});
skin('Polka dot',BLUE,()=>{for(let y=-36;y<=36;y+=24)for(let x=-36;x<=36;x+=24)circle(x+(y%48===-12?12:0),y,7,WHT)});
skin('Zebra',WHT,()=>{for(let y=-49;y<45;y+=17)path('M-50 '+y+'Q-20 '+(y+20)+' 2 '+(y-1)+'T50 '+(y-5)+'L50 '+(y+5)+'Q25 '+(y+4)+' 2 '+(y+10)+'T-50 '+(y+10)+'Z',INK)});
skin('Leopard','#e6b36e',()=>{for(const [x,y,i] of [[-24,-28,1],[14,-28,2],[-7,-5,3],[28,0,4],[-30,12,5],[11,26,6],[-17,36,7]])rot(i*.8,()=>{ellipse(0,0,10,8,BROWN,INK,4,.2);ellipse(7,-4,3,4,'#e6b36e')},x,y)});
skin('Giraffe',YELLOW,()=>{for(const [x,y,i] of [[-26,-24,1],[5,-33,2],[33,-17,3],[-9,0,4],[25,12,5],[-31,18,6],[-1,35,7]])rot(i*.7,()=>path('M-13-7L-4-14 12-9 14 4 4 13-10 9Z',BROWN),x,y)});
skin('Wood grain',BROWN,()=>{path('M-50-9Q-17-26-3-13Q22 6 50-9M-50 3Q-17-11-4 3Q20 25 50 4M-50 24Q-21 7-12 24T50 22M-50-31Q-12-40 8-27T50-29',null,'#72462f',6);ellipse(9,5,9,5,'#72462f')});
skin('Ceramic',WHT,()=>{repeat(8,(i,a)=>rot(a,()=>{path('M0-5Q-18-22 0-38Q18-22 0-5Z',BLUE);circle(0,-23,4,WHT)}));circle(0,0,7,YELLOW,BLUE,3)});
skin('Cobalt stripes',WHT,()=>{rot(-.45,()=>{for(let y=-50;y<50;y+=23)rect(-50,y,100,11,BLUE);circle(0,0,13,CREAM,INK,3);star(0,0,8,RED)})});
skin('Hologram',VIOLET,()=>{path('M-50-20L50-50V-10L-50 24Z',SKY);path('M-50 25L50-9V8L-50 43Z',PINK);path('M-50 38L50 4V22L-50 56Z',YELLOW);star(-14,-14,11,WHT,null,4);star(24,21,8,WHT,null,4)});
skin('Obsidian',INK,()=>{path('M-48-12L-17-35 9-11-1 15-39 26Z','#555661');path('M-17-35L25-43 9-11Z','#767788');path('M9-11L44-23 46 18 8 42-1 15Z','#373a45');path('M-17-35L9-11-1 15',null,'#b0b0be',3)});
skin('Gold foil',YELLOW,()=>{path('M-50-16L-10-45 19-13-10 11-50 16Z','#e9a733');path('M-10 11L19-13 50-6 17 39-50 40Z','#fbe49d');path('M19-13L24-42 50-30V-6Z','#b98230');path('M-10 11L17 39',null,ORANGE,4);highlight(-22,-18,WHT)});
skin('Copper oxide',TEAL,()=>{path('M-48-21Q-11-40-4-2T48 11V-50H-48Z','#b8784d');path('M-50 22Q-7 7 14 30T50 16V50H-50Z','#a87553');for(const [x,y] of [[-12,-16],[19,11],[4,27],[-27,12]])circle(x,y,5,'#659d8f')});
skin('Granite', '#888c92',()=>{for(const [x,y,f] of [[-27,-22,INK],[-2,-32,WHT],[22,-24,GRAY],[-15,-5,CREAM],[10,0,INK],[34,8,WHT],[-31,18,CREAM],[-7,29,INK],[19,30,WHT]])rot((x+y)*.2,()=>path('M-6-6L6-4 8 5-4 7Z',f),x,y)});
skin('Racing stripe',RED,()=>{rot(.37,()=>{rect(-18,-50,36,100,WHT);rect(-4,-50,8,100,INK)});circle(0,0,16,WHT,INK,4);text('1',0,0,23)});
skin('Dither',WHT,()=>{for(let y=-46;y<46;y+=8)for(let x=-46;x<46;x+=8){const n=(x+y+92)/184;if(n>.63||n>.36&&((x+y)/8)%2===0)rect(x,y,6,6,INK);else if(n>.16&&x%16===2&&y%16===2)rect(x,y,3,3,INK)}});
skin('Op art',WHT,()=>{for(let x=-45;x<=45;x+=11)path('M'+x+'-50Q'+(x+30)+' 0 '+x+' 50',null,INK,5)});
skin('Color blocks',CREAM,()=>{rect(-50,-50,43,60,RED);rect(-7,-50,57,27,YELLOW);rect(-7,-23,57,33,WHT);rect(-50,10,72,40,BLUE);rect(22,10,28,40,CREAM);line([[-7,-50],[-7,10]],INK,5);line([[-7,-23],[50,-23]],INK,5);line([[-50,10],[50,10]],INK,5);line([[22,10],[22,50]],INK,5)});
