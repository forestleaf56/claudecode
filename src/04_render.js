/* ============ RENDERER: painterly isometric ============ */
const CAM={x:0,y:0,z:1,tz:1,shake:0,follow:null};
const R={cv:null,ctx:null,W:0,H:0,dpr:1,bg:null,bgOff:{x:0,y:0},sprites:{},light:null,lctx:null,fog:null,fctx:null,fogData:null,fogDirty:false,vign:null,grain:null,t:0};
function shake(a){CAM.shake=Math.max(CAM.shake,a)}
R.init=function(){this.cv=$('#cv');this.ctx=this.cv.getContext('2d');this.resize();addEventListener('resize',()=>this.resize());
 this.grain=mkCanvas(256,256);const g=this.grain.getContext('2d'),id=g.createImageData(256,256);for(let i=0;i<id.data.length;i+=4){const v=Math.random()*255;id.data[i]=id.data[i+1]=id.data[i+2]=v;id.data[i+3]=18}g.putImageData(id,0,0)};
R.resize=function(){const lowPerf=isMobile;this.dpr=Math.min(window.devicePixelRatio||1,lowPerf?1.5:2)*(this.qual||1);
 this.W=Math.floor(innerWidth*this.dpr);this.H=Math.floor(innerHeight*this.dpr);this.cv.width=this.W;this.cv.height=this.H;
 this.light=mkCanvas(this.W/2,this.H/2);this.lctx=this.light.getContext('2d');
 this.vign=mkCanvas(this.W,this.H);const v=this.vign.getContext('2d'),gr=v.createRadialGradient(this.W/2,this.H/2,Math.min(this.W,this.H)*.35,this.W/2,this.H/2,Math.max(this.W,this.H)*.75);
 gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(8,4,2,.62)');v.fillStyle=gr;v.fillRect(0,0,this.W,this.H)};
/* ---- brush primitives ---- */
function dab(c,x,y,rx,ry,col,a,rot=0){c.globalAlpha=a;c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,rot,0,7);c.fill()}
function strokeDab(c,x,y,len,ang,col,a,w){c.globalAlpha=a;c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(ang)*len,y+Math.sin(ang)*len);c.stroke()}
function diamond(c,x,y,w,h){c.beginPath();c.moveTo(x,y-h/2);c.lineTo(x+w/2,y);c.lineTo(x,y+h/2);c.lineTo(x-w/2,y);c.closePath()}
/* ---- bake area background ---- */
R.bake=function(m){const w=m.w,h=m.h;const ox=h*TW/2+TW,oy=WALLH+TH;const cw=(w+h)*TW/2+TW*2,ch=(w+h)*TH/2+WALLH+TH*2;
 const bg=mkCanvas(cw,ch),c=bg.getContext('2d');this.bg=bg;this.bgOff={x:ox,y:oy};const rng=RNG(m.def.seed||7);
 c.fillStyle='#0a0807';c.fillRect(0,0,cw,ch);
 const P=(x,y)=>{const p=iso(x,y);return {x:p.x+ox,y:p.y+oy}};
 // base fill per tile
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=GK[m.g[y*w+x]];const pal=GROUND[k];const p=P(x+.5,y+.5);
  c.globalAlpha=1;c.fillStyle=pal[0];diamond(c,p.x,p.y,TW+2,TH+1);c.fill()}
 // painterly dabs
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=GK[m.g[y*w+x]];if(k==='void')continue;const pal=GROUND[k];const p=P(x+.5,y+.5);const n=k==='water'?6:14;
  for(let i=0;i<n;i++){const dx=rng.range(-.62,.62),dy=rng.range(-.62,.62);const q=iso(dx,dy);dab(c,p.x+q.x,p.y+q.y,rng.range(6,15),rng.range(3,7),jit(pal[rng.int(0,3)],.08,rng),rng.range(.25,.55),rng.range(-.3,.3))}}
 // detail strokes
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=GK[m.g[y*w+x]];const p=P(x+.5,y+.5);
  if(k==='grass'||k==='meadow'||k==='moss'){for(let i=0;i<7;i++){const q=iso(rng.range(-.5,.5),rng.range(-.5,.5));strokeDab(c,p.x+q.x,p.y+q.y,rng.range(3,7),-Math.PI/2+rng.range(-.5,.5),jit(k==='meadow'?'#9a9a50':'#7a8a40',.15,rng),.5,1.2)}
   if(k==='meadow'&&rng()<.3){const q=iso(rng.range(-.4,.4),rng.range(-.4,.4));dab(c,p.x+q.x,p.y+q.y,1.6,1.6,rng.pick(['#e8d070','#d07060','#c0c0f0','#f0f0e0']),.9)}}
  if(k==='road'||k==='dirt'||k==='ash'||k==='rock'){for(let i=0;i<4;i++){const q=iso(rng.range(-.5,.5),rng.range(-.5,.5));dab(c,p.x+q.x,p.y+q.y,rng.range(1,2.5),rng.range(.8,1.6),rng()<.5?'#2a2018':'#b0a080',.4)}}
  if(k==='tile'||k==='stone'||k==='marble'){c.globalAlpha=.35;c.strokeStyle=k==='marble'?'#20182a':'#221c16';c.lineWidth=1.2;diamond(c,p.x,p.y,TW-2,TH-1);c.stroke();
   c.globalAlpha=.12;c.strokeStyle='#fff';c.beginPath();c.moveTo(p.x-TW/2+4,p.y);c.lineTo(p.x,p.y-TH/2+2);c.stroke();
   if(rng()<.25){c.globalAlpha=.4;c.strokeStyle='#1a1410';c.beginPath();let a=iso(rng.range(-.4,.4),rng.range(-.4,.4));c.moveTo(p.x+a.x,p.y+a.y);for(let j=0;j<3;j++){a={x:a.x+rng.range(-8,8),y:a.y+rng.range(-4,4)};c.lineTo(p.x+a.x,p.y+a.y)}c.stroke()}}
  if(k==='water'){c.globalAlpha=.25;c.strokeStyle='#8ab0b8';c.lineWidth=1;for(let i=0;i<2;i++){const q=iso(rng.range(-.4,.4),rng.range(-.4,.4));c.beginPath();c.moveTo(p.x+q.x-6,p.y+q.y);c.quadraticCurveTo(p.x+q.x,p.y+q.y-2,p.x+q.x+6,p.y+q.y);c.stroke()}}
  if(k==='wood'){c.globalAlpha=.3;c.strokeStyle='#2a1a0a';for(let i=-2;i<=2;i++){const a=iso(-.5,i*.2),b=iso(.5,i*.2);c.beginPath();c.moveTo(p.x+a.x,p.y+a.y);c.lineTo(p.x+b.x,p.y+b.y);c.stroke()}}}
 // ambient occlusion near walls/buildings and water banks
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const s=m.s[y*w+x];if(s===0||s===3)continue;if(s===2){continue}
  const p=P(x+.5,y+.5);const gr=c.createRadialGradient(p.x,p.y,4,p.x,p.y,TW*.9);gr.addColorStop(0,'rgba(0,0,0,.5)');gr.addColorStop(1,'rgba(0,0,0,0)');c.globalAlpha=1;c.fillStyle=gr;c.fillRect(p.x-TW,p.y-TW,TW*2,TW*2)}
 // big color wash: large soft blotches
 for(let i=0;i<(w*h)/6;i++){const x=rng.range(0,w),y=rng.range(0,h);const p=P(x,y);dab(c,p.x,p.y,rng.range(30,70),rng.range(15,35),rng()<.5?'#000':'#ffe0a0',rng.range(.02,.06))}
 // shadows from tall props baked softly
 m.props.forEach(pr=>{if(pr.t==='house')return;const big=['oak','pine','deadtree','birch'].includes(pr.t);if(!big)return;const p=P(pr.x,pr.y);dab(c,p.x+10,p.y+4,26*(pr.sc||1),11*(pr.sc||1),'#000',.28)});
 m.props.filter(p=>p.t==='house').forEach(pr=>{const a=P(pr.x+pr.w/2,pr.y+pr.h);dab(c,a.x+20,a.y+6,(pr.w+pr.h)*16,(pr.w+pr.h)*6,'#000',.35)});
 c.globalAlpha=1;
 // wall list for dynamic draw
 m.wallTiles=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(m.s[y*w+x]!==1)continue;let edge=false;for(let dy=-1;dy<=1&&!edge;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(inb(m,X,Y)&&m.s[Y*w+X]!==1){edge=true;break}}
  if(edge&&!m.props.some(p=>Math.floor(p.x)===x&&Math.floor(p.y)===y&&PROPDEF[p.t].b===1))m.wallTiles.push({x:x+.5,y:y+.5,v:Math.floor(h2(x,y,3)*4)})}
 this.makeWallSprites(m.def.wall||'stone');this.initFog(m)};
R.makeWallSprites=function(style){const key='wall_'+style;if(this.sprites[key])return;const pal={stone:['#6a645a','#4a453e','#3a352f','#7a7468'],cave:['#4a4038','#352d27','#2a231e','#5a4e44'],
 barrow:['#5a5040','#40382c','#302a20','#6a604c'],deep:['#3a3448','#2a2436','#1e1a28','#4a4460']}[style]||['#6a645a','#4a453e','#3a352f','#7a7468'];
 const arr=[];for(let v=0;v<4;v++){const c=mkCanvas(TW+2,TH+WALLH+2),x=c.getContext('2d'),rng=RNG(v*91+style.length);const cx=TW/2+1,top=TH/2+1;
  // left face
  x.fillStyle=pal[1];x.beginPath();x.moveTo(cx-TW/2,top);x.lineTo(cx,top+TH/2);x.lineTo(cx,top+TH/2+WALLH);x.lineTo(cx-TW/2,top+WALLH);x.closePath();x.fill();
  x.fillStyle=pal[2];x.beginPath();x.moveTo(cx+TW/2,top);x.lineTo(cx,top+TH/2);x.lineTo(cx,top+TH/2+WALLH);x.lineTo(cx+TW/2,top+WALLH);x.closePath();x.fill();
  x.save();x.beginPath();x.moveTo(cx-TW/2,top);x.lineTo(cx,top+TH/2);x.lineTo(cx+TW/2,top);x.lineTo(cx+TW/2,top+WALLH);x.lineTo(cx,top+TH/2+WALLH);x.lineTo(cx-TW/2,top+WALLH);x.closePath();x.clip();
  for(let i=0;i<70;i++){const px=rng.range(0,TW),py=rng.range(top,top+WALLH+TH/2);dab(x,px,py,rng.range(3,9),rng.range(2,5),jit(px<cx?pal[1]:pal[2],.15,rng),.5)}
  if(style==='stone'||style==='deep'||style==='barrow'){x.globalAlpha=.45;x.strokeStyle=pal[2];x.lineWidth=1.2;for(let r=0;r<4;r++){const yy=top+8+r*11;
   x.beginPath();x.moveTo(cx-TW/2,yy);x.lineTo(cx,yy+TH/2);x.lineTo(cx+TW/2,yy);x.stroke();for(let k=0;k<3;k++){const t=(k+(r%2)*.5+.3)/3;x.beginPath();x.moveTo(cx-TW/2+t*TW/2,yy+t*TH/2);x.lineTo(cx-TW/2+t*TW/2,yy+t*TH/2+11);x.stroke();x.beginPath();x.moveTo(cx+t*TW/2,yy+TH/2-t*TH/2);x.lineTo(cx+t*TW/2,yy+TH/2-t*TH/2+11);x.stroke()}}}
  if(style==='deep'){for(let i=0;i<3;i++){x.globalAlpha=.7;x.strokeStyle='#a080ff';x.lineWidth=1;x.beginPath();let px=rng.range(4,TW-4),py=rng.range(top+10,top+WALLH);x.moveTo(px,py);for(let j=0;j<4;j++){px+=rng.range(-6,6);py+=rng.range(-8,2);x.lineTo(px,py)}x.stroke()}}
  if(style==='cave'){for(let i=0;i<4;i++){x.globalAlpha=.3;x.strokeStyle='#1a1410';x.beginPath();x.moveTo(rng.range(0,TW),top);x.lineTo(rng.range(0,TW),top+WALLH+TH/2);x.stroke()}}
  const sh=x.createLinearGradient(0,top+WALLH,0,top);sh.addColorStop(0,'rgba(0,0,0,.45)');sh.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=1;x.fillStyle=sh;x.fillRect(0,0,TW+2,TH+WALLH+2);x.restore();
  // top
  x.globalAlpha=1;x.fillStyle=pal[3];diamond(x,cx,top,TW,TH);x.fill();x.save();diamond(x,cx,top,TW,TH);x.clip();for(let i=0;i<20;i++)dab(x,cx+rng.range(-TW/2,TW/2),top+rng.range(-TH/2,TH/2),rng.range(3,8),rng.range(2,4),jit(pal[3],.12,rng),.5);x.restore();
  x.globalAlpha=.5;x.strokeStyle='#ffffff30';x.beginPath();x.moveTo(cx-TW/2,top);x.lineTo(cx,top-TH/2);x.lineTo(cx+TW/2,top);x.stroke();x.globalAlpha=1;arr.push(c)}
 this.sprites[key]=arr};
/* ---- props ---- */
R.prop=function(t,v,sc=1){const key=t+'_'+v;if(this.sprites[key])return this.sprites[key];const s=PROPS[t]?PROPS[t](v):null;this.sprites[key]=s;return s};
function spr(w,h,ax,ay,fn){const c=mkCanvas(w,h),x=c.getContext('2d');fn(x,RNG(w*7+h*13+ax));return {c,ax,ay}}
const PROPS={
 oak:v=>spr(130,170,65,160,(x,r)=>{const tr=['#3a2a1a','#4a3420'][v%2];x.fillStyle=tr;x.beginPath();x.moveTo(58,160);x.quadraticCurveTo(62,110,55,80);x.lineTo(75,80);x.quadraticCurveTo(68,110,72,160);x.fill();
  const cols=[['#2f4a22','#4a6a2a','#6a8a3a','#22361a'],['#3a4a1e','#5a6a28','#7a8a40','#26301a'],['#4a3a1e','#6a5a26','#9a7a30','#2a2214']][v%3];
  for(let i=0;i<90;i++){const a=r.range(0,6.28),d=Math.sqrt(r())*48;const px=65+Math.cos(a)*d*1.1,py=62+Math.sin(a)*d*.8;const light=(px-65)*-.01+(py-62)*-.012;dab(x,px,py,r.range(7,14),r.range(5,10),light>.1?cols[2]:light>-.2?cols[1]:cols[0],r.range(.5,.85))}
  for(let i=0;i<25;i++){const px=r.range(30,90),py=r.range(25,60);dab(x,px,py,r.range(3,6),r.range(2,4),cols[2],.5)}
  for(let i=0;i<20;i++){const px=r.range(30,100),py=r.range(70,100);dab(x,px,py,r.range(6,12),r.range(4,7),cols[3],.4)}}),
 birch:v=>spr(100,170,50,160,(x,r)=>{x.fillStyle='#d8d4c8';x.fillRect(46,70,7,92);x.fillStyle='#222';for(let i=0;i<8;i++)x.fillRect(46+r.range(0,4),r.range(75,155),r.range(2,6),1.5);
  const cols=['#7a8a3a','#a0a848','#c8b850','#5a6a2a'];for(let i=0;i<70;i++){const a=r.range(0,6.28),d=Math.sqrt(r())*34;dab(x,50+Math.cos(a)*d,58+Math.sin(a)*d*1.2,r.range(5,10),r.range(4,7),cols[r.int(0,3)],r.range(.5,.85))}}),
 pine:v=>spr(100,190,50,182,(x,r)=>{x.fillStyle='#3a2616';x.fillRect(46,140,8,44);const cols=['#1e3424','#2a4630','#3e5e3a','#14241a'];
  for(let l=0;l<6;l++){const y=40+l*22,w=18+l*7;for(let i=0;i<26;i++){const t=r();const px=50+(t*2-1)*w,py=y+r.range(-4,16)+Math.abs(t*2-1)*8;dab(x,px,py,r.range(5,10),r.range(3,6),(t<.45)?cols[2]:t<.8?cols[1]:cols[0],.8)}}
  for(let i=0;i<10;i++)dab(x,50+r.range(-6,6),20+r.range(0,25),r.range(3,7),r.range(3,6),cols[1],.8)}),
 deadtree:v=>spr(120,160,60,152,(x,r)=>{x.strokeStyle='#2e241c';x.lineCap='round';const br=(px,py,a,l,w)=>{if(l<6)return;const ex=px+Math.cos(a)*l,ey=py+Math.sin(a)*l;x.lineWidth=w;x.beginPath();x.moveTo(px,py);x.lineTo(ex,ey);x.stroke();br(ex,ey,a-r.range(.2,.6),l*.7,w*.65);if(r()<.8)br(ex,ey,a+r.range(.2,.6),l*.68,w*.65)};
  br(60,152,-Math.PI/2+r.range(-.1,.1),48,9);x.globalAlpha=.3;x.strokeStyle='#8a7a6a';x.lineWidth=2;x.beginPath();x.moveTo(57,150);x.lineTo(57,110);x.stroke()}),
 bush:v=>spr(50,40,25,34,(x,r)=>{for(let i=0;i<22;i++)dab(x,25+r.range(-14,14),24+r.range(-8,6),r.range(4,8),r.range(3,6),r.pick(['#3a5a26','#4a6a2e','#2a4020','#5a7a36']),.8)}),
 fern:v=>spr(40,30,20,26,(x,r)=>{for(let i=0;i<9;i++)strokeDab(x,20,26,r.range(10,16),-Math.PI/2+r.range(-1.2,1.2),r.pick(['#4a7a30','#3a6a28','#5a8a38']),.9,2)}),
 flowers:v=>spr(30,24,15,20,(x,r)=>{for(let i=0;i<7;i++){strokeDab(x,15+r.range(-8,8),20,r.range(4,8),-1.57,'#4a6a2a',.9,1);dab(x,15+r.range(-9,9),r.range(8,14),2,2,r.pick(['#f0d060','#e07080','#a0a0ff','#ffffff']),.9)}}),
 mushroom:v=>spr(30,26,15,22,(x,r)=>{for(let i=0;i<4;i++){const px=r.range(6,24),py=r.range(14,22);x.fillStyle='#d8d0b0';x.fillRect(px-1,py-6,2,6);dab(x,px,py-7,4,2.5,r.pick(['#c0a0e0','#e0e0c0','#d07040']),.95)}}),
 reeds:v=>spr(40,44,20,40,(x,r)=>{for(let i=0;i<10;i++){const px=r.range(8,32);strokeDab(x,px,40,r.range(18,34),-1.57+r.range(-.25,.25),r.pick(['#6a7a3a','#8a8a4a','#5a6a2a']),.9,1.5)}}),
 lily:v=>spr(30,16,15,10,(x,r)=>{dab(x,15,8,9,4,'#3a6a3a',.9);dab(x,17,7,2,2,'#f0d0e0',.9)}),
 rock:v=>spr(50,36,25,30,(x,r)=>{x.fillStyle='#5a564e';x.beginPath();x.moveTo(6,30);x.lineTo(12,14);x.lineTo(26,8);x.lineTo(40,14);x.lineTo(45,30);x.closePath();x.fill();for(let i=0;i<14;i++)dab(x,r.range(12,40),r.range(14,28),r.range(3,7),r.range(2,4),r.pick(['#7a756a','#4a463e','#6a665c']),.6);dab(x,22,14,8,3,'#9a958a',.35)}),
 boulder:v=>spr(80,60,40,52,(x,r)=>{x.fillStyle='#55514a';x.beginPath();x.ellipse(40,34,34,22,0,0,7);x.fill();for(let i=0;i<40;i++){const a=r.range(0,6.28),d=Math.sqrt(r())*28;dab(x,40+Math.cos(a)*d,34+Math.sin(a)*d*.6,r.range(4,9),r.range(3,6),(Math.sin(a)<0&&Math.cos(a)<.3)?'#8a857a':'#3e3a34',.55)}
  for(let i=0;i<8;i++)dab(x,r.range(20,60),r.range(18,30),r.range(3,6),2,'#4a6a2a',.5)}),
 stump:v=>spr(40,30,20,24,(x,r)=>{x.fillStyle='#4a3420';x.fillRect(10,10,20,14);dab(x,20,10,10,4,'#8a6a40',1);x.strokeStyle='#5a3e22';x.beginPath();x.ellipse(20,10,5,2,0,0,7);x.stroke()}),
 grave:v=>spr(40,50,20,44,(x,r)=>{x.fillStyle='#6a665c';x.beginPath();x.moveTo(10,44);x.lineTo(10,16);x.quadraticCurveTo(20,4,30,16);x.lineTo(30,44);x.fill();x.fillStyle='#4a463e';x.fillRect(26,14,4,30);for(let i=0;i<10;i++)dab(x,r.range(12,28),r.range(14,40),3,2,r.pick(['#7a766a','#4a6a2a']),.5);x.strokeStyle='#3a3630';x.beginPath();x.moveTo(20,20);x.lineTo(20,32);x.moveTo(15,25);x.lineTo(25,25);x.stroke()}),
 cairn:v=>spr(56,56,28,50,(x,r)=>{for(let i=0;i<10;i++){const y=48-i*4,w=20-i*1.6;dab(x,28+r.range(-3,3),y,w*.6,4.5,r.pick(['#7a756a','#5a564e','#6a665c']),1)}}),
 standing:v=>spr(50,110,25,102,(x,r)=>{x.fillStyle='#5e5a52';x.beginPath();x.moveTo(12,102);x.lineTo(14,20);x.lineTo(24,8);x.lineTo(36,16);x.lineTo(38,102);x.fill();x.fillStyle='#45413a';x.beginPath();x.moveTo(26,12);x.lineTo(36,16);x.lineTo(38,102);x.lineTo(26,106);x.fill();
  for(let i=0;i<30;i++)dab(x,r.range(15,36),r.range(20,100),r.range(2,5),r.range(2,4),r.pick(['#6e6a60','#3e5a2e','#4e4a42']),.5);x.strokeStyle='#8ab0d0';x.globalAlpha=.4;x.beginPath();x.arc(20,50,5,0,6.28);x.moveTo(20,58);x.lineTo(20,72);x.stroke()}),
 ruinwall:v=>spr(80,100,40,90,(x,r)=>{x.fillStyle='#5a554c';x.beginPath();x.moveTo(8,90);x.lineTo(8,40);x.lineTo(20,30);x.lineTo(30,44);x.lineTo(44,20);x.lineTo(56,36);x.lineTo(72,30);x.lineTo(72,90);x.fill();
  x.strokeStyle='#3a362f';x.lineWidth=1;for(let row=0;row<6;row++){x.beginPath();x.moveTo(8,85-row*10);x.lineTo(72,85-row*10);x.stroke()}for(let i=0;i<40;i++)dab(x,r.range(10,70),r.range(30,88),r.range(3,7),r.range(2,4),r.pick(['#6e6a60','#3e5a2e','#4a463e']),.5)}),
 fence:v=>spr(60,40,30,32,(x,r)=>{x.strokeStyle='#5a4028';x.lineWidth=3;[[8,30],[30,36],[52,30]].forEach(([a,b])=>{x.beginPath();x.moveTo(a,b);x.lineTo(a,b-22);x.stroke()});x.lineWidth=2.5;x.beginPath();x.moveTo(8,14);x.lineTo(30,20);x.lineTo(52,14);x.moveTo(8,22);x.lineTo(30,28);x.lineTo(52,22);x.stroke()}),
 well:v=>spr(70,80,35,66,(x,r)=>{x.fillStyle='#6a665c';x.beginPath();x.ellipse(35,58,24,11,0,0,7);x.fill();x.fillStyle='#4a463e';x.fillRect(11,46,48,12);x.fillStyle='#14100c';x.beginPath();x.ellipse(35,46,20,8,0,0,7);x.fill();x.fillStyle='#6a665c';x.beginPath();x.ellipse(35,46,24,10,0,0,7);x.lineWidth=4;x.strokeStyle='#7a766a';x.stroke();
  x.strokeStyle='#4a3420';x.lineWidth=4;x.beginPath();x.moveTo(14,48);x.lineTo(14,8);x.moveTo(56,48);x.lineTo(56,8);x.stroke();x.fillStyle='#6a3a22';x.beginPath();x.moveTo(6,12);x.lineTo(35,0);x.lineTo(64,12);x.lineTo(35,18);x.fill();x.strokeStyle='#ccc';x.lineWidth=1;x.beginPath();x.moveTo(35,14);x.lineTo(35,36);x.stroke()}),
 stall:v=>spr(80,80,40,66,(x,r)=>{x.fillStyle='#5a4028';x.fillRect(14,40,52,20);x.strokeStyle='#4a3420';x.lineWidth=3;x.beginPath();x.moveTo(14,60);x.lineTo(14,14);x.moveTo(66,60);x.lineTo(66,14);x.stroke();const c1=['#8a2a22','#2a4a7a','#6a5a22'][v%3];
  for(let i=0;i<5;i++){x.fillStyle=i%2?'#d8c8a0':c1;x.beginPath();x.moveTo(8+i*13,18);x.lineTo(21+i*13,18);x.lineTo(21+i*13,8);x.lineTo(8+i*13,6);x.fill()}for(let i=0;i<8;i++)dab(x,r.range(20,60),r.range(36,42),4,3,r.pick(['#c04030','#d0a030','#70a040','#a07040']),1)}),
 cart:v=>spr(80,56,40,46,(x,r)=>{x.fillStyle='#6a4a2a';x.beginPath();x.moveTo(10,26);x.lineTo(60,14);x.lineTo(70,24);x.lineTo(20,38);x.fill();x.fillStyle='#4a3420';x.beginPath();x.moveTo(20,38);x.lineTo(70,24);x.lineTo(70,30);x.lineTo(20,44);x.fill();
  x.strokeStyle='#2a1a0a';x.lineWidth=3;x.beginPath();x.arc(28,42,9,0,6.28);x.stroke();x.beginPath();x.arc(60,34,9,0,6.28);x.stroke();for(let i=0;i<6;i++)dab(x,r.range(25,60),r.range(18,28),5,3,'#c0a050',.9)}),
 wagon:v=>spr(130,90,65,74,(x,r)=>{x.fillStyle='#5a3e22';x.beginPath();x.moveTo(14,50);x.lineTo(90,26);x.lineTo(116,40);x.lineTo(40,66);x.fill();x.fillStyle='#3e2a16';x.beginPath();x.moveTo(40,66);x.lineTo(116,40);x.lineTo(116,48);x.lineTo(40,76);x.fill();
  x.fillStyle='#c8b890';x.globalAlpha=.9;x.beginPath();x.moveTo(24,48);x.quadraticCurveTo(50,6,96,28);x.lineTo(104,36);x.quadraticCurveTo(60,24,34,58);x.fill();x.fillStyle='#8a7a5a';x.beginPath();x.moveTo(60,22);x.lineTo(80,8);x.lineTo(84,30);x.fill();
  x.globalAlpha=1;x.strokeStyle='#2a1a0a';x.lineWidth=3;x.beginPath();x.arc(48,70,12,0,6.28);x.stroke();x.beginPath();x.ellipse(104,50,10,4,1.2,0,6.28);x.stroke();for(let i=0;i<12;i++)dab(x,r.range(20,110),r.range(30,70),r.range(3,7),r.range(2,4),'#1a1008',.3)}),
 barrel:v=>spr(30,40,15,36,(x,r)=>{x.fillStyle='#6a4a28';x.beginPath();x.ellipse(15,22,11,15,0,0,7);x.fill();x.fillStyle='#4a3218';x.fillRect(4,10,22,2);x.fillRect(4,30,22,2);dab(x,15,8,10,4,'#7a5a32',1);dab(x,10,20,3,10,'#8a6a40',.4)}),
 crate:v=>spr(40,44,20,38,(x,r)=>{x.fillStyle='#7a5a32';x.beginPath();x.moveTo(4,14);x.lineTo(20,6);x.lineTo(36,14);x.lineTo(20,22);x.fill();x.fillStyle='#5a4022';x.beginPath();x.moveTo(4,14);x.lineTo(20,22);x.lineTo(20,40);x.lineTo(4,32);x.fill();x.fillStyle='#4a3218';x.beginPath();x.moveTo(36,14);x.lineTo(20,22);x.lineTo(20,40);x.lineTo(36,32);x.fill();
  x.strokeStyle='#2a1a0a';x.lineWidth=1;x.beginPath();x.moveTo(4,14);x.lineTo(20,40);x.moveTo(36,14);x.lineTo(20,40);x.stroke()}),
 haybale:v=>spr(50,40,25,32,(x,r)=>{for(let i=0;i<30;i++)dab(x,25+r.range(-16,16),22+r.range(-10,8),r.range(4,8),r.range(2,4),r.pick(['#c8a850','#a88838','#e0c068']),.8)}),
 lamppost:v=>spr(30,90,15,84,(x,r)=>{x.fillStyle='#2a2420';x.fillRect(13,20,4,64);x.fillRect(8,82,14,3);x.fillStyle='#1a1410';x.fillRect(8,10,14,14);x.fillStyle='#ffc060';x.fillRect(10,12,10,10);x.fillStyle='#2a2420';x.beginPath();x.moveTo(6,10);x.lineTo(15,3);x.lineTo(24,10);x.fill()}),
 campfire:v=>spr(50,40,25,30,(x,r)=>{for(let i=0;i<8;i++){const a=i/8*6.28;dab(x,25+Math.cos(a)*14,28+Math.sin(a)*6,5,3,'#5a554c',1)}x.strokeStyle='#3a2414';x.lineWidth=4;x.beginPath();x.moveTo(15,30);x.lineTo(35,24);x.moveTo(15,24);x.lineTo(35,30);x.stroke()}),
 tent:v=>spr(90,80,45,66,(x,r)=>{const c=['#8a7a5a','#6a5a3a','#7a3a2a'][v%3];x.fillStyle=c;x.beginPath();x.moveTo(8,56);x.lineTo(45,8);x.lineTo(82,46);x.lineTo(50,66);x.fill();x.fillStyle=shade(c,-.3);x.beginPath();x.moveTo(45,8);x.lineTo(82,46);x.lineTo(50,66);x.lineTo(40,30);x.fill();x.fillStyle='#1a1008';x.beginPath();x.moveTo(26,60);x.lineTo(40,30);x.lineTo(42,62);x.fill();for(let i=0;i<20;i++)dab(x,r.range(15,75),r.range(20,60),4,2,shade(c,r.range(-.2,.2)),.4)}),
 shrine:v=>spr(70,110,35,98,(x,r)=>{x.fillStyle='#5a564e';x.fillRect(16,80,38,18);x.fillStyle='#6a665c';x.fillRect(24,40,22,42);x.fillStyle='#7a766a';x.beginPath();x.moveTo(14,42);x.lineTo(35,22);x.lineTo(56,42);x.fill();x.fillStyle='#1a1410';x.fillRect(29,50,12,16);
  x.fillStyle='#a0d0ff';x.globalAlpha=.9;x.beginPath();x.ellipse(35,58,4,6,0,0,7);x.fill();x.globalAlpha=1;for(let i=0;i<25;i++)dab(x,r.range(16,54),r.range(40,96),r.range(2,5),2,r.pick(['#7a766a','#3e5a2e','#4e4a42']),.5)}),
 board:v=>spr(56,80,28,72,(x,r)=>{x.strokeStyle='#4a3420';x.lineWidth=4;x.beginPath();x.moveTo(10,72);x.lineTo(10,16);x.moveTo(46,72);x.lineTo(46,16);x.stroke();x.fillStyle='#6a4a2a';x.fillRect(6,18,44,32);x.fillStyle='#e0d0a8';[[10,22],[26,24],[14,36],[32,36]].forEach(([a,b])=>{x.save();x.translate(a+6,b+5);x.rotate(r.range(-.2,.2));x.fillRect(-6,-5,12,10);x.restore()})}),
 pillar:v=>spr(50,140,25,128,(x,r)=>{x.fillStyle='#6a665c';x.fillRect(12,10,26,116);const g=x.createLinearGradient(12,0,38,0);g.addColorStop(0,'#8a857a');g.addColorStop(.4,'#6a665c');g.addColorStop(1,'#3a3630');x.fillStyle=g;x.fillRect(13,14,24,110);
  x.fillStyle='#7a766a';x.fillRect(8,4,34,10);x.fillRect(8,120,34,10);x.strokeStyle='#4a463e';for(let i=0;i<4;i++){x.beginPath();x.moveTo(17+i*5,16);x.lineTo(17+i*5,118);x.stroke()}for(let i=0;i<15;i++)dab(x,r.range(14,36),r.range(20,118),r.range(2,4),r.range(2,6),'#3e5a2e',.3)}),
 brokenpillar:v=>spr(50,80,25,70,(x,r)=>{const g=x.createLinearGradient(12,0,38,0);g.addColorStop(0,'#8a857a');g.addColorStop(1,'#3a3630');x.fillStyle=g;x.beginPath();x.moveTo(13,66);x.lineTo(13,30);x.lineTo(20,22);x.lineTo(28,32);x.lineTo(37,24);x.lineTo(37,66);x.fill();x.fillStyle='#7a766a';x.fillRect(8,62,34,8);dab(x,40,68,8,3,'#6a665c',1);dab(x,8,70,6,3,'#5a564e',1)}),
 statue:v=>spr(60,140,30,130,(x,r)=>{x.fillStyle='#5a564e';x.fillRect(10,110,40,22);x.fillStyle='#6a665c';x.fillRect(14,104,32,8);const g=x.createLinearGradient(16,0,44,0);g.addColorStop(0,'#9a958a');g.addColorStop(1,'#4a463e');x.fillStyle=g;
  x.beginPath();x.moveTo(18,104);x.lineTo(20,50);x.quadraticCurveTo(30,40,40,50);x.lineTo(42,104);x.fill();x.beginPath();x.arc(30,34,9,0,6.28);x.fill();x.beginPath();x.moveTo(20,26);x.lineTo(24,18);x.lineTo(30,24);x.lineTo(36,18);x.lineTo(40,26);x.fill();
  x.fillStyle='#3a3630';x.fillRect(29,56,2,40);x.strokeStyle='#8a857a';x.lineWidth=3;x.beginPath();x.moveTo(40,60);x.lineTo(48,30);x.stroke();for(let i=0;i<20;i++)dab(x,r.range(18,42),r.range(30,104),2,3,'#3e5a2e',.3)}),
 sarcophagus:v=>spr(80,60,40,46,(x,r)=>{x.fillStyle='#5a564e';x.beginPath();x.moveTo(6,30);x.lineTo(46,14);x.lineTo(74,26);x.lineTo(34,44);x.fill();x.fillStyle='#45413a';x.beginPath();x.moveTo(6,30);x.lineTo(34,44);x.lineTo(34,56);x.lineTo(6,42);x.fill();x.fillStyle='#3a3630';x.beginPath();x.moveTo(74,26);x.lineTo(34,44);x.lineTo(34,56);x.lineTo(74,38);x.fill();
  x.fillStyle='#7a766a';x.beginPath();x.ellipse(40,28,16,6,-.4,0,7);x.fill();dab(x,28,32,4,3,'#8a857a',.9)}),
 bookshelf:v=>spr(60,100,30,88,(x,r)=>{x.fillStyle='#4a3018';x.beginPath();x.moveTo(6,24);x.lineTo(40,8);x.lineTo(54,14);x.lineTo(54,74);x.lineTo(20,90);x.lineTo(6,84);x.fill();x.fillStyle='#2a1a0a';x.beginPath();x.moveTo(20,30);x.lineTo(54,14);x.lineTo(54,74);x.lineTo(20,90);x.fill();
  for(let s=0;s<4;s++)for(let b=0;b<8;b++){const bx=21+b*4,by=34+s*15-b*2+(s*0);x.fillStyle=r.pick(['#6a2a1a','#2a4a2a','#3a3a6a','#7a6a3a','#5a2a4a']);x.fillRect(bx,by,3,11)}}),
 altar:v=>spr(90,70,45,54,(x,r)=>{x.fillStyle='#d8d4c8';x.beginPath();x.moveTo(8,30);x.lineTo(50,14);x.lineTo(82,28);x.lineTo(40,46);x.fill();x.fillStyle='#a8a498';x.beginPath();x.moveTo(8,30);x.lineTo(40,46);x.lineTo(40,62);x.lineTo(8,46);x.fill();x.fillStyle='#8a867a';x.beginPath();x.moveTo(82,28);x.lineTo(40,46);x.lineTo(40,62);x.lineTo(82,44);x.fill();
  x.fillStyle='#c8c0a8';x.fillRect(42,18,8,8);x.fillStyle='#e8e0f0';x.globalAlpha=.6;x.beginPath();x.arc(46,16,6,0,6.28);x.fill()}),
 bench:v=>spr(60,36,30,28,(x,r)=>{x.fillStyle='#5a3e22';x.beginPath();x.moveTo(6,16);x.lineTo(40,6);x.lineTo(54,12);x.lineTo(20,22);x.fill();x.strokeStyle='#3a2614';x.lineWidth=3;x.beginPath();x.moveTo(10,18);x.lineTo(10,28);x.moveTo(48,12);x.lineTo(48,22);x.stroke()}),
 candles:v=>spr(30,30,15,24,(x,r)=>{for(let i=0;i<5;i++){const px=r.range(5,25),h=r.range(5,12);x.fillStyle='#e8e0c8';x.fillRect(px,24-h,3,h);dab(x,px+1.5,24-h-3,1.8,3,'#ffc040',1)}}),
 rubble:v=>spr(50,30,25,22,(x,r)=>{for(let i=0;i<9;i++)dab(x,25+r.range(-16,16),18+r.range(-6,5),r.range(2,6),r.range(1.5,4),r.pick(['#6a665c','#4a463e','#7a766a']),1)}),
 bones:v=>spr(40,24,20,16,(x,r)=>{x.strokeStyle='#d8d0b8';x.lineWidth=2;x.lineCap='round';for(let i=0;i<4;i++){const a=r.range(0,3.14),px=r.range(10,30),py=r.range(8,18);x.beginPath();x.moveTo(px-Math.cos(a)*6,py-Math.sin(a)*3);x.lineTo(px+Math.cos(a)*6,py+Math.sin(a)*3);x.stroke()}}),
 skull:v=>spr(24,20,12,16,(x,r)=>{dab(x,12,10,6,5,'#d8d0b8',1);dab(x,10,10,1.5,1.5,'#000',1);dab(x,14,10,1.5,1.5,'#000',1)}),
 chains:v=>spr(30,40,15,36,(x,r)=>{x.strokeStyle='#5a5a5a';x.lineWidth=1.5;for(let i=0;i<7;i++){x.beginPath();x.ellipse(15,4+i*5,2,3,i%2?0:1.5,0,6.28);x.stroke()}}),
 brazier:v=>spr(40,60,20,52,(x,r)=>{x.strokeStyle='#2a2420';x.lineWidth=3;x.beginPath();x.moveTo(10,52);x.lineTo(20,26);x.lineTo(30,52);x.stroke();x.fillStyle='#3a322a';x.beginPath();x.moveTo(6,18);x.lineTo(34,18);x.lineTo(28,30);x.lineTo(12,30);x.fill();dab(x,20,18,13,4,'#ff8030',.9)}),
 paleflame:v=>spr(40,60,20,52,(x,r)=>{x.fillStyle='#4a4660';x.beginPath();x.moveTo(12,52);x.lineTo(16,26);x.lineTo(24,26);x.lineTo(28,52);x.fill();x.fillStyle='#5a5670';x.beginPath();x.moveTo(6,18);x.lineTo(34,18);x.lineTo(28,28);x.lineTo(12,28);x.fill();dab(x,20,18,12,4,'#b0d0ff',.9)}),
 crystal:v=>spr(50,60,25,52,(x,r)=>{for(let i=0;i<5;i++){const px=25+r.range(-12,12),h=r.range(16,40),w=r.range(4,8),a=r.range(-.4,.4);x.save();x.translate(px,52);x.rotate(a);const g=x.createLinearGradient(-w,0,w,0);g.addColorStop(0,'#a0e0ff');g.addColorStop(1,'#2060a0');x.fillStyle=g;x.beginPath();x.moveTo(-w,0);x.lineTo(-w*.6,-h);x.lineTo(0,-h-8);x.lineTo(w*.6,-h);x.lineTo(w,0);x.fill();x.restore()}}),
 support:v=>spr(70,110,35,98,(x,r)=>{x.fillStyle='#5a3e22';x.fillRect(10,10,8,90);x.fillRect(52,10,8,90);x.fillStyle='#6a4a2a';x.fillRect(4,6,62,10);x.fillStyle='#3a2614';x.fillRect(16,10,2,90);x.fillRect(58,10,2,90)}),
 minecart:v=>spr(60,50,30,40,(x,r)=>{x.fillStyle='#4a3a2e';x.beginPath();x.moveTo(8,14);x.lineTo(52,14);x.lineTo(46,34);x.lineTo(14,34);x.fill();x.fillStyle='#2a2420';x.beginPath();x.arc(18,36,5,0,6.28);x.arc(42,36,5,0,6.28);x.fill();for(let i=0;i<8;i++)dab(x,r.range(14,46),r.range(10,16),4,3,r.pick(['#2a2420','#70c0ff']),.9)}),
 rails:v=>spr(64,32,32,16,(x,r)=>{x.strokeStyle='#5a4a3a';x.lineWidth=2;x.beginPath();x.moveTo(4,10);x.lineTo(48,32);x.moveTo(16,4);x.lineTo(60,26);x.stroke();x.strokeStyle='#3a2a1a';x.lineWidth=3;for(let i=0;i<5;i++){x.beginPath();x.moveTo(6+i*11,12+i*5);x.lineTo(18+i*11,6+i*5);x.stroke()}}),
 web:v=>spr(60,40,30,26,(x,r)=>{x.strokeStyle='#e0e0e0';x.globalAlpha=.45;x.lineWidth=.8;for(let i=0;i<8;i++){const a=i/8*6.28;x.beginPath();x.moveTo(30,20);x.lineTo(30+Math.cos(a)*26,20+Math.sin(a)*14);x.stroke()}for(let k=1;k<4;k++){x.beginPath();for(let i=0;i<=8;i++){const a=i/8*6.28;x.lineTo(30+Math.cos(a)*k*8,20+Math.sin(a)*k*4.5)}x.stroke()}}),
 stairs:v=>spr(80,50,40,30,(x,r)=>{for(let i=0;i<5;i++){x.fillStyle=i%2?'#3a3630':'#4a463e';x.beginPath();const o=i*5;x.moveTo(8+o,26+o*.5);x.lineTo(40,10+o);x.lineTo(72-o,26+o*.5);x.lineTo(40,42-o*.2);x.fill()}x.fillStyle='#000';x.globalAlpha=.7;diamond(x,40,32,30,12);x.fill()}),
 throne:v=>spr(110,170,55,150,(x,r)=>{x.fillStyle='#3a3448';x.fillRect(14,120,82,30);x.fillStyle='#4a4460';x.beginPath();x.moveTo(26,124);x.lineTo(26,30);x.lineTo(40,10);x.lineTo(55,26);x.lineTo(70,10);x.lineTo(84,30);x.lineTo(84,124);x.fill();
  x.fillStyle='#2a2436';x.fillRect(36,40,38,70);x.fillStyle='#e0c060';x.globalAlpha=.8;x.beginPath();x.moveTo(40,20);x.lineTo(46,8);x.lineTo(55,18);x.lineTo(64,8);x.lineTo(70,20);x.fill();x.globalAlpha=1;
  for(let i=0;i<30;i++)dab(x,r.range(28,82),r.range(20,140),r.range(2,4),r.range(2,6),'#a080ff',.2)}),
 banner:v=>spr(30,90,15,86,(x,r)=>{x.strokeStyle='#2a2420';x.lineWidth=2;x.beginPath();x.moveTo(4,6);x.lineTo(26,6);x.stroke();x.fillStyle=['#5a2a4a','#2a3a5a','#5a4a2a'][v%3];x.beginPath();x.moveTo(6,6);x.lineTo(24,6);x.lineTo(24,70);x.lineTo(15,62);x.lineTo(6,70);x.fill();x.strokeStyle='#e0c060';x.lineWidth=1;x.beginPath();x.arc(15,26,5,0,6.28);x.stroke()}),
 carpet:v=>spr(140,80,70,40,(x,r)=>{x.fillStyle='#4a1a2a';diamond(x,70,40,130,60);x.fill();x.strokeStyle='#c0a050';x.lineWidth=2;diamond(x,70,40,112,50);x.stroke()}),
 anvil:v=>spr(50,40,25,32,(x,r)=>{x.fillStyle='#2a2a2e';x.fillRect(14,20,22,10);x.beginPath();x.moveTo(6,12);x.lineTo(44,12);x.lineTo(38,20);x.lineTo(12,20);x.fill();dab(x,40,28,6,3,'#ff6020',.6)})};
/* ---- houses (painted on demand) ---- */
R.house=function(h){const key='house_'+h.kind+h.w+'_'+h.h+'_'+h.v;if(this.sprites[key])return this.sprites[key];
 const top=110;const L=iso(0,h.h),Rr=iso(h.w,0),B=iso(h.w,h.h);const minx=L.x-10,maxx=Rr.x+10;const cw=maxx-minx,chh=B.y+top+20;const ox=-minx,oy=top;
 const c=mkCanvas(cw,chh),x=c.getContext('2d'),r=RNG(h.w*31+h.h*7+h.v);const P=(a,b,z=0)=>{const p=iso(a,b);return [p.x+ox,p.y+oy-z]};
 const wallH=h.kind==='hall'?62:h.kind==='mill'?70:48,roofH=h.kind==='mill'?70:52;const wcol=h.kind==='smithy'?'#6a665c':h.kind==='hall'?'#7a6e5c':'#a8946e';
 const face=(pts,col)=>{x.fillStyle=col;x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill()};
 // walls: SW face (y=h) and SE face (x=w)
 face([P(0,h.h),P(h.w,h.h),P(h.w,h.h,wallH),P(0,h.h,wallH)],shade(wcol,-.08));face([P(h.w,0),P(h.w,h.h),P(h.w,h.h,wallH),P(h.w,0,wallH)],shade(wcol,-.32));
 // timber framing
 x.strokeStyle='#3a2616';x.lineWidth=3;const ln=(a,b)=>{x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()};
 if(h.kind!=='smithy'){for(let i=0;i<=h.w;i+=1.5)ln(P(i,h.h),P(i,h.h,wallH));for(let i=0;i<=h.h;i+=1.5)ln(P(h.w,i),P(h.w,i,wallH));ln(P(0,h.h,wallH*.5),P(h.w,h.h,wallH*.5));ln(P(h.w,0,wallH*.5),P(h.w,h.h,wallH*.5))}
 else{x.strokeStyle='#4a463e';x.lineWidth=1;for(let z=6;z<wallH;z+=8)ln(P(0,h.h,z),P(h.w,h.h,z))}
 for(let i=0;i<60;i++){const a=r.range(0,h.w),z=r.range(2,wallH);const p=P(a,h.h,z);dab(x,p[0],p[1],r.range(2,5),r.range(1,3),shade(wcol,r.range(-.25,.15)),.4)}
 // door & windows
 const dp=P(h.w/2,h.h);face([[dp[0]-9,dp[1]],[dp[0]+9,dp[1]],[dp[0]+9,dp[1]-30],[dp[0]-9,dp[1]-30]],'#2a1a0e');x.fillStyle='#5a3a1e';x.fillRect(dp[0]-7,dp[1]-28,14,28);
 const win=(p)=>{x.fillStyle='#ffcf70';x.globalAlpha=.85;x.fillRect(p[0]-5,p[1]-8,10,10);x.globalAlpha=1;x.strokeStyle='#2a1a0e';x.lineWidth=2;x.strokeRect(p[0]-5,p[1]-8,10,10)};
 win(P(h.w*.2,h.h,wallH*.6));win(P(h.w*.8,h.h,wallH*.6));win(P(h.w,h.h*.5,wallH*.6));
 // roof: gable along x
 const rc=h.roof||'#6a3a22';const ridgeA=P(0,h.h/2,wallH+roofH),ridgeB=P(h.w,h.h/2,wallH+roofH);
 face([P(-.3,h.h+.3,wallH-6),P(h.w+.3,h.h+.3,wallH-6),[ridgeB[0]+8,ridgeB[1]],[ridgeA[0],ridgeA[1]]],shade(rc,.05));
 face([P(h.w+.3,-.3,wallH-6),P(h.w+.3,h.h+.3,wallH-6),[ridgeB[0]+8,ridgeB[1]]],shade(rc,-.35));
 x.save();x.beginPath();[P(-.3,h.h+.3,wallH-6),P(h.w+.3,h.h+.3,wallH-6),[ridgeB[0]+8,ridgeB[1]],[ridgeA[0],ridgeA[1]]].forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.clip();
 for(let i=0;i<260;i++){const px=r.range(0,cw),py=r.range(0,chh);strokeDab(x,px,py,r.range(6,12),-.45+r.range(-.15,.15),shade(rc,r.range(-.25,.2)),.45,3)}x.restore();
 x.strokeStyle=shade(rc,-.5);x.lineWidth=3;ln([ridgeA[0],ridgeA[1]],[ridgeB[0]+8,ridgeB[1]]);
 if(h.kind!=='mill'){const ch=P(h.w*.75,h.h*.3,wallH+roofH*.7);face([[ch[0]-5,ch[1]],[ch[0]+5,ch[1]],[ch[0]+5,ch[1]-22],[ch[0]-5,ch[1]-22]],'#4a3e36')}
 if(h.kind==='mill'){const hub=P(h.w,h.h*.5,wallH+20);x.strokeStyle='#4a3420';x.lineWidth=4;for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;ln(hub,[hub[0]+Math.cos(a)*60,hub[1]+Math.sin(a)*60])}x.fillStyle='#d8c8a0';x.globalAlpha=.7;for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;x.beginPath();x.moveTo(hub[0]+Math.cos(a)*18,hub[1]+Math.sin(a)*18);x.lineTo(hub[0]+Math.cos(a)*58,hub[1]+Math.sin(a)*58);x.lineTo(hub[0]+Math.cos(a+.25)*55,hub[1]+Math.sin(a+.25)*55);x.lineTo(hub[0]+Math.cos(a+.4)*18,hub[1]+Math.sin(a+.4)*18);x.fill()}x.globalAlpha=1}
 if(h.sign){const sp=P(h.w*.35,h.h,wallH*.9);x.fillStyle='#4a2e18';x.fillRect(sp[0]-14,sp[1]-8,28,12);x.fillStyle='#ffd070';x.beginPath();x.arc(sp[0],sp[1]-2,3,0,6.28);x.fill()}
 const g=x.createLinearGradient(0,0,cw,0);g.addColorStop(0,'rgba(255,200,120,.12)');g.addColorStop(1,'rgba(0,0,0,.2)');x.globalCompositeOperation='source-atop';x.fillStyle=g;x.fillRect(0,0,cw,chh);x.globalCompositeOperation='source-over';
 const o={c,ax:ox,ay:oy};this.sprites[key]=o;return o};
/* ---- fog ---- */
R.initFog=function(m){this.fog=mkCanvas(m.w,m.h);this.fctx=this.fog.getContext('2d');this.fogData=this.fctx.createImageData(m.w,m.h);
 for(let i=0;i<m.w*m.h;i++){this.fogData.data[i*4+3]=W.explored[i]?0:255}this.fctx.putImageData(this.fogData,0,0);this.makeMinimap(m)};
R.reveal=function(cx,cy,r){const m=W.map;let ch=false;for(let y=Math.floor(cy-r);y<=cy+r;y++)for(let x=Math.floor(cx-r);x<=cx+r;x++){if(!inb(m,x,y))continue;const i=y*m.w+x;if(W.explored[i])continue;if((x+.5-cx)**2+(y+.5-cy)**2<=r*r){W.explored[i]=1;this.fogData.data[i*4+3]=0;ch=true}}
 if(ch){this.fogDirty=true}};
R.makeMinimap=function(m){const c=mkCanvas(m.w,m.h),x=c.getContext('2d'),id=x.createImageData(m.w,m.h);
 for(let i=0;i<m.w*m.h;i++){const s=m.s[i];const k=GK[m.g[i]];let col=s===1||s===4?[30,24,20]:s===2?[40,70,90]:s===3?[45,60,35]:k==='road'||k==='dirt'?[150,130,95]:[95,100,70];if(k==='void')col=[12,10,9];
  id.data[i*4]=col[0];id.data[i*4+1]=col[1];id.data[i*4+2]=col[2];id.data[i*4+3]=255}x.putImageData(id,0,0);this.mini=c};
/* ---- portraits ---- */
const PORT_CACHE={};
function portrait(look,w=120,h=150){const key=JSON.stringify(look)+w;if(PORT_CACHE[key])return PORT_CACHE[key];const c=mkCanvas(w,h),x=c.getContext('2d'),r=RNG(look.seed||7);x.scale(w/120,h/150);
 const bg=x.createRadialGradient(40,40,10,60,70,110);bg.addColorStop(0,look.bgc||'#6a4a2a');bg.addColorStop(1,'#120a06');x.fillStyle=bg;x.fillRect(0,0,120,150);
 for(let i=0;i<40;i++)dab(x,r.range(0,120),r.range(0,150),r.range(8,20),r.range(6,14),r.pick(['#000','#3a2414',look.bgc||'#6a4a2a']),.12);
 const skin=look.skin||'#c89878',hair=look.hair||'#3a2414',cloth=look.cloth||'#4a3a2a';const fem=look.fem;const old=look.old;
 if(look.k==='shade'||look.k==='queen'){const g=x.createRadialGradient(60,70,5,60,70,60);g.addColorStop(0,'#ffffff');g.addColorStop(.3,look.col||'#a0c0ff');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,120,150);
  x.fillStyle='#0a0a1a';x.globalAlpha=.6;x.beginPath();x.ellipse(50,66,5,3,0,0,7);x.ellipse(70,66,5,3,0,0,7);x.fill();x.globalAlpha=1;if(look.k==='queen'){x.fillStyle='#e0c060';x.beginPath();x.moveTo(36,36);x.lineTo(42,18);x.lineTo(50,30);x.lineTo(60,12);x.lineTo(70,30);x.lineTo(78,18);x.lineTo(84,36);x.fill()}return PORT_CACHE[key]=c.toDataURL()}
 // shoulders
 const sg=x.createLinearGradient(0,100,120,150);sg.addColorStop(0,shade(cloth,.2));sg.addColorStop(1,shade(cloth,-.4));x.fillStyle=sg;x.beginPath();x.moveTo(-5,150);x.quadraticCurveTo(10,104,40,100);x.lineTo(80,100);x.quadraticCurveTo(110,104,125,150);x.fill();
 if(look.armor==='mail'||look.armor==='plate'){x.fillStyle=look.armor==='plate'?'#8a8e96':'#6a6e72';x.beginPath();x.moveTo(10,150);x.quadraticCurveTo(14,112,36,106);x.lineTo(84,106);x.quadraticCurveTo(106,112,110,150);x.fill();for(let i=0;i<60;i++)dab(x,r.range(15,105),r.range(110,150),1.5,1,'#c0c4c8',.4)}
 if(look.armor==='hide'){for(let i=0;i<50;i++)dab(x,r.range(15,105),r.range(98,112),r.range(3,6),r.range(2,4),r.pick(['#8a7a60','#6a5a40','#a09070']),.8)}
 // neck
 x.fillStyle=shade(skin,-.2);x.fillRect(48,82,24,24);
 // hair back
 if(look.hs==='long'||look.hs==='braid'){x.fillStyle=shade(hair,-.15);x.beginPath();x.ellipse(60,74,32,44,0,0,7);x.fill()}
 // ears
 if(look.ears){x.fillStyle=shade(skin,-.1);x.beginPath();x.moveTo(34,62);x.lineTo(20,42);x.lineTo(38,70);x.fill();x.beginPath();x.moveTo(86,62);x.lineTo(100,42);x.lineTo(82,70);x.fill()}
 else{dab(x,35,66,5,8,shade(skin,-.15),1);dab(x,85,66,5,8,shade(skin,-.2),1)}
 // face
 const fw=fem?23:25,fg=x.createRadialGradient(52,54,4,60,64,34);fg.addColorStop(0,shade(skin,.18));fg.addColorStop(.7,skin);fg.addColorStop(1,shade(skin,-.35));x.fillStyle=fg;
 x.beginPath();x.moveTo(60-fw,56);x.quadraticCurveTo(60-fw,24,60,24);x.quadraticCurveTo(60+fw,24,60+fw,56);x.quadraticCurveTo(60+fw-2,82,60,fem?92:94);x.quadraticCurveTo(60-fw+2,82,60-fw,56);x.fill();
 // shading dabs
 for(let i=0;i<25;i++)dab(x,r.range(40,80),r.range(34,88),r.range(2,5),r.range(2,4),shade(skin,r.range(-.15,.1)),.3);
 dab(x,72,66,8,12,shade(skin,-.3),.25);
 // eyes
 const ey=58,ec=look.eyes||'#4a6a8a';[[50,1],[70,-1]].forEach(([ex])=>{x.fillStyle='#e8e0d0';x.beginPath();x.ellipse(ex,ey,5.5,2.6,0,0,7);x.fill();x.fillStyle=ec;x.beginPath();x.arc(ex,ey,2.3,0,7);x.fill();x.fillStyle='#000';x.beginPath();x.arc(ex,ey,1,0,7);x.fill();
  x.strokeStyle=shade(skin,-.5);x.lineWidth=1.2;x.beginPath();x.ellipse(ex,ey-.5,6,3,0,Math.PI,0);x.stroke();
  x.strokeStyle=shade(hair,-.1);x.lineWidth=fem?1.6:2.4;x.beginPath();x.moveTo(ex-6,ey-7+(ex<60?1:0));x.quadraticCurveTo(ex,ey-10,ex+6,ey-7+(ex>60?1:0));x.stroke()});
 if(look.glow){x.fillStyle=look.glow;x.globalAlpha=.8;x.beginPath();x.arc(50,ey,2.5,0,7);x.arc(70,ey,2.5,0,7);x.fill();x.globalAlpha=1}
 // nose & mouth
 x.strokeStyle=shade(skin,-.4);x.lineWidth=1.3;x.beginPath();x.moveTo(60,60);x.quadraticCurveTo(57,72,61,74);x.stroke();dab(x,63,72,4,2,shade(skin,-.3),.4);
 x.strokeStyle=shade(skin,-.45);x.lineWidth=fem?2:1.5;x.beginPath();x.moveTo(53,81);x.quadraticCurveTo(60,look.smile?84:82,67,81);x.stroke();if(fem)dab(x,60,82,5,1.6,'#a05050',.4);
 if(old){x.strokeStyle=shade(skin,-.3);x.lineWidth=.8;x.beginPath();x.moveTo(44,64);x.lineTo(40,66);x.moveTo(76,64);x.lineTo(80,66);x.moveTo(52,46);x.lineTo(68,46);x.moveTo(50,76);x.quadraticCurveTo(48,80,50,84);x.moveTo(70,76);x.quadraticCurveTo(72,80,70,84);x.stroke()}
 if(look.scar){x.strokeStyle='#8a4a3a';x.lineWidth=1.5;x.beginPath();x.moveTo(68,48);x.lineTo(76,72);x.stroke()}
 if(look.paint){x.fillStyle=look.paint;x.globalAlpha=.5;x.fillRect(44,56,32,4);x.globalAlpha=1}
 // beard
 if(look.beard){x.fillStyle=hair;x.beginPath();x.moveTo(37,62);x.quadraticCurveTo(38,98,60,look.beard==='long'?112:100);x.quadraticCurveTo(82,98,83,62);x.quadraticCurveTo(80,82,60,86);x.quadraticCurveTo(40,82,37,62);x.fill();
  for(let i=0;i<30;i++)strokeDab(x,r.range(40,80),r.range(70,100),r.range(4,8),1.4+r.range(-.3,.3),shade(hair,r.range(-.2,.25)),.6,1.2);x.fillStyle=skin;dab(x,60,82,6,2,shade(skin,-.3),.7)}
 // hair front
 x.fillStyle=hair;const hs=look.hs||'short';
 if(hs!=='bald'){x.beginPath();x.moveTo(34,58);x.quadraticCurveTo(30,18,60,16);x.quadraticCurveTo(90,18,86,58);x.quadraticCurveTo(84,36,72,32);x.quadraticCurveTo(60,40,44,34);x.quadraticCurveTo(36,42,34,58);x.fill();
  x.save();x.beginPath();x.moveTo(34,58);x.quadraticCurveTo(30,18,60,16);x.quadraticCurveTo(90,18,86,58);x.quadraticCurveTo(84,36,72,32);x.quadraticCurveTo(60,40,44,34);x.quadraticCurveTo(36,42,34,58);x.clip();for(let i=0;i<55;i++){const px=r.range(34,86),py=r.range(16,44);const a=Math.atan2(py-6,px-60);strokeDab(x,px,py,r.range(4,8),a,shade(hair,r.range(-.25,.3)),.45,2.2)}x.restore()}
 if(hs==='long'||hs==='braid'){x.beginPath();x.moveTo(34,50);x.quadraticCurveTo(26,90,34,118);x.lineTo(42,118);x.quadraticCurveTo(36,84,40,56);x.fill();x.beginPath();x.moveTo(86,50);x.quadraticCurveTo(94,90,86,118);x.lineTo(78,118);x.quadraticCurveTo(84,84,80,56);x.fill();for(let i=0;i<24;i++){const sd=i%2?1:-1;const px=60+sd*r.range(24,30),py=r.range(52,112);strokeDab(x,px,py,r.range(6,12),1.57+sd*.1,shade(hair,r.range(-.2,.25)),.4,1.6)}}
 if(hs==='braid'){for(let i=0;i<5;i++)dab(x,88,70+i*10,5,5,shade(hair,i%2?.15:-.1),1)}
 if(hs==='topknot'){dab(x,60,12,9,8,hair,1);dab(x,58,9,4,3,shade(hair,.3),.6)}
 if(hs==='shaved'){x.globalAlpha=.4;x.fillStyle=hair;x.beginPath();x.ellipse(60,32,24,14,0,Math.PI,0);x.fill();x.globalAlpha=1}
 if(look.hood){x.fillStyle=look.hood;x.beginPath();x.moveTo(26,110);x.quadraticCurveTo(20,30,60,10);x.quadraticCurveTo(100,30,94,110);x.lineTo(84,104);x.quadraticCurveTo(88,40,60,26);x.quadraticCurveTo(32,40,36,104);x.fill();for(let i=0;i<30;i++)dab(x,r.range(24,96),r.range(14,100),3,5,shade(look.hood,r.range(-.3,.15)),.4)}
 if(look.helm){x.fillStyle='#7a7e86';x.beginPath();x.moveTo(32,54);x.quadraticCurveTo(30,14,60,12);x.quadraticCurveTo(90,14,88,54);x.lineTo(82,50);x.quadraticCurveTo(80,30,60,28);x.quadraticCurveTo(40,30,38,50);x.fill();x.fillRect(57,26,6,30);dab(x,48,24,10,4,'#c0c4cc',.5)}
 if(look.mask){x.fillStyle=look.mask;x.beginPath();x.moveTo(36,48);x.quadraticCurveTo(60,40,84,48);x.lineTo(80,84);x.quadraticCurveTo(60,96,40,84);x.closePath();x.fill();x.fillStyle='#000';x.beginPath();x.ellipse(50,58,5,3,0,0,7);x.ellipse(70,58,5,3,0,0,7);x.fill()}
 if(look.hat){x.fillStyle='#1a1a24';x.beginPath();x.ellipse(60,24,40,8,0,0,7);x.fill();x.fillRect(40,2,40,22);x.fillStyle='#6a2a2a';x.fillRect(40,18,40,4)}
 if(look.circlet){x.strokeStyle='#e0c060';x.lineWidth=2.5;x.beginPath();x.moveTo(36,40);x.quadraticCurveTo(60,30,84,40);x.stroke();dab(x,60,34,2.5,2.5,'#a0e0ff',1)}
 // rim light + paint grain
 x.globalCompositeOperation='overlay';const lg=x.createLinearGradient(0,0,120,150);lg.addColorStop(0,'rgba(255,200,140,.45)');lg.addColorStop(1,'rgba(0,0,40,.5)');x.fillStyle=lg;x.fillRect(0,0,120,150);x.globalCompositeOperation='source-over';
 for(let i=0;i<120;i++)dab(x,r.range(0,120),r.range(0,150),r.range(1,3),r.range(1,3),r()<.5?'#000':'#fff',.04);
 const vg=x.createRadialGradient(60,70,40,60,75,95);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.65)');x.fillStyle=vg;x.fillRect(0,0,120,150);
 return PORT_CACHE[key]=c.toDataURL()}
/* ---- icons ---- */
const ICON_CACHE={};
function glyph(x,g,s){x.save();x.translate(s/2,s/2);const k=s/48;x.scale(k,k);x.lineWidth=3;x.lineCap='round';x.lineJoin='round';const L=(pts)=>{x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke()};
 switch(g){case 'shield':x.beginPath();x.moveTo(0,-14);x.lineTo(12,-9);x.quadraticCurveTo(12,8,0,15);x.quadraticCurveTo(-12,8,-12,-9);x.closePath();x.fill();break;
 case 'mouth':for(let i=0;i<3;i++){x.beginPath();x.arc(-6,0,6+i*6,-.7,.7);x.stroke()}break;
 case 'wall':for(let r=0;r<3;r++)for(let c=0;c<3;c++)x.fillRect(-13+c*9+(r%2)*3,-11+r*8,7,6);break;
 case 'arc':x.beginPath();x.arc(0,6,15,-2.8,-.3);x.stroke();L([[12,-4],[15,-8],[16,-1]]);break;
 case 'banner':L([[-8,16],[-8,-15]]);x.beginPath();x.moveTo(-8,-15);x.lineTo(12,-10);x.lineTo(5,-4);x.lineTo(12,2);x.lineTo(-8,2);x.fill();break;
 case 'heart':x.beginPath();x.moveTo(0,13);x.bezierCurveTo(-20,-2,-8,-16,0,-6);x.bezierCurveTo(8,-16,20,-2,0,13);x.fill();break;
 case 'quake':L([[-15,5],[-8,-3],[-2,6],[4,-6],[10,3],[15,-4]]);L([[-12,12],[12,12]]);break;
 case 'arrowr':L([[-14,0],[12,0]]);L([[4,-8],[12,0],[4,8]]);break;
 case 'blood':x.beginPath();x.moveTo(0,-14);x.quadraticCurveTo(12,4,0,13);x.quadraticCurveTo(-12,4,0,-14);x.fill();break;
 case 'swords':L([[-12,-12],[12,12]]);L([[12,-12],[-12,12]]);L([[-14,6],[-6,14]]);L([[14,6],[6,14]]);break;
 case 'claw':for(let i=-1;i<=1;i++)L([[-8+i*8,-13],[0+i*8,13]]);break;
 case 'eye':x.beginPath();x.ellipse(0,0,15,8,0,0,7);x.stroke();x.beginPath();x.arc(0,0,4,0,7);x.fill();break;
 case 'skull':x.beginPath();x.arc(0,-3,11,0,7);x.fill();x.fillRect(-6,4,12,8);x.globalCompositeOperation='destination-out';x.beginPath();x.arc(-4,-3,3,0,7);x.arc(4,-3,3,0,7);x.fill();x.globalCompositeOperation='source-over';break;
 case 'star':for(let i=0;i<8;i++){const a=i*Math.PI/4;L([[0,0],[Math.cos(a)*(i%2?9:15),Math.sin(a)*(i%2?9:15)]])}break;
 case 'flame':x.beginPath();x.moveTo(0,-15);x.quadraticCurveTo(13,0,7,12);x.quadraticCurveTo(0,16,-7,12);x.quadraticCurveTo(-12,2,-3,-4);x.quadraticCurveTo(0,4,2,2);x.quadraticCurveTo(4,-6,0,-15);x.fill();break;
 case 'snow':for(let i=0;i<3;i++){const a=i*Math.PI/3;L([[Math.cos(a)*15,Math.sin(a)*15],[-Math.cos(a)*15,-Math.sin(a)*15]])}break;
 case 'burst':for(let i=0;i<10;i++){const a=i*Math.PI/5;L([[Math.cos(a)*5,Math.sin(a)*5],[Math.cos(a)*15,Math.sin(a)*15]])}x.beginPath();x.arc(0,0,5,0,7);x.fill();break;
 case 'ward':x.beginPath();x.arc(0,0,13,0,7);x.stroke();x.beginPath();x.arc(0,0,7,0,7);x.stroke();L([[0,-15],[0,15]]);break;
 case 'bolt':x.beginPath();x.moveTo(4,-15);x.lineTo(-8,2);x.lineTo(0,2);x.lineTo(-4,15);x.lineTo(9,-3);x.lineTo(1,-3);x.closePath();x.fill();break;
 case 'meteor':x.beginPath();x.arc(5,5,8,0,7);x.fill();L([[-14,-14],[0,0]]);L([[-6,-15],[3,-4]]);L([[-15,-6],[-4,3]]);break;
 case 'hourglass':L([[-9,-14],[9,-14],[-9,14],[9,14],[-9,-14]]);break;
 case 'leaf':x.beginPath();x.moveTo(-12,12);x.quadraticCurveTo(-12,-12,13,-13);x.quadraticCurveTo(12,12,-12,12);x.fill();break;
 case 'thorn':x.beginPath();x.moveTo(-14,12);x.quadraticCurveTo(0,-6,14,-12);x.stroke();for(let i=0;i<4;i++){const px=-8+i*6,py=6-i*5;L([[px,py],[px+2,py-6]])}break;
 case 'root':L([[0,-14],[0,4]]);L([[0,4],[-10,14]]);L([[0,4],[10,14]]);L([[0,0],[-8,6]]);break;
 case 'flower':for(let i=0;i<5;i++){const a=i*1.256;x.beginPath();x.ellipse(Math.cos(a)*7,Math.sin(a)*7,6,3.5,a,0,7);x.fill()}break;
 case 'tree':x.beginPath();x.arc(0,-4,11,0,7);x.fill();x.fillRect(-2,4,4,12);break;
 case 'sun':x.beginPath();x.arc(0,0,7,0,7);x.fill();for(let i=0;i<8;i++){const a=i*Math.PI/4;L([[Math.cos(a)*10,Math.sin(a)*10],[Math.cos(a)*15,Math.sin(a)*15]])}break;
 case 'fang':x.beginPath();x.moveTo(-10,-12);x.lineTo(-2,14);x.lineTo(2,-12);x.fill();x.beginPath();x.moveTo(4,-12);x.lineTo(10,6);x.lineTo(13,-12);x.fill();break;
 case 'cloak':x.beginPath();x.moveTo(0,-14);x.quadraticCurveTo(14,0,12,14);x.lineTo(-12,14);x.quadraticCurveTo(-14,0,0,-14);x.fill();break;
 case 'drop':x.beginPath();x.moveTo(0,-14);x.quadraticCurveTo(12,4,0,13);x.quadraticCurveTo(-12,4,0,-14);x.stroke();break;
 case 'vortex':for(let i=0;i<3;i++){x.beginPath();x.arc(0,0,4+i*5,i,i+4);x.stroke()}break;
 case 'note':x.beginPath();x.ellipse(-5,10,5,4,-.4,0,7);x.fill();L([[0,9],[0,-13],[10,-9]]);break;
 case 'sword':L([[-12,12],[12,-12]]);L([[-12,4],[-4,12]]);break;
 case 'potion':x.beginPath();x.arc(0,5,9,0,7);x.fill();x.fillRect(-3,-12,6,10);break;
 default:x.beginPath();x.arc(0,0,8,0,7);x.fill()}x.restore()}
function abilityIcon(id){if(ICON_CACHE[id])return ICON_CACHE[id];const a=ABIL[id];const s=96,c=mkCanvas(s,s),x=c.getContext('2d');const col=a.ic[1];
 const g=x.createRadialGradient(s*.35,s*.3,4,s/2,s/2,s*.6);g.addColorStop(0,shade(col,-.2));g.addColorStop(1,shade(col,-.85));x.fillStyle=g;x.fillRect(0,0,s,s);
 const r=RNG(hashStr(id));for(let i=0;i<20;i++)dab(x,r.range(0,s),r.range(0,s),r.range(6,16),r.range(4,10),r()<.5?'#000':col,.12);
 x.globalAlpha=1;x.fillStyle=shade(col,.35);x.strokeStyle=shade(col,.35);x.shadowColor=col;x.shadowBlur=12;glyph(x,a.ic[0],s*.95);x.shadowBlur=0;
 x.strokeStyle='#e5c27a';x.globalAlpha=.6;x.lineWidth=3;x.beginPath();x.arc(s/2,s/2,s/2-3,0,7);x.stroke();return ICON_CACHE[id]=c.toDataURL()}
function itemIcon(it){const b=ibase(it);const key=(it.qid||it.u||it.b)+'_'+it.t;if(ICON_CACHE[key])return ICON_CACHE[key];const s=80,c=mkCanvas(s,s),x=c.getContext('2d');
 const tc=['#5a4a3a','#3a5a2a','#2a4a6a','#7a5a1a'][it.t];const g=x.createRadialGradient(40,36,4,40,40,50);g.addColorStop(0,shade(tc,.1));g.addColorStop(1,'#0a0806');x.fillStyle=g;x.fillRect(0,0,s,s);
 x.translate(40,40);x.lineCap='round';x.lineJoin='round';const metal='#c8ccd4',wood='#7a5a32',gold='#e0c060';
 const L=(pts,col,w)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke()};
 const t=it.qid?'quest':b.s==='use'?it.b:it.b;
 switch(t){case 'dagger':L([[-14,14],[-6,6]],wood,5);L([[-10,2],[-2,10]],gold,3);L([[-6,6],[14,-14]],metal,4);break;
 case 'sword':L([[-18,18],[-10,10]],wood,5);L([[-15,5],[-5,15]],gold,3);L([[-10,10],[18,-18]],metal,5);break;
 case 'axe':L([[-16,18],[12,-12]],wood,5);x.fillStyle=metal;x.beginPath();x.moveTo(4,-14);x.quadraticCurveTo(22,-12,18,6);x.lineTo(8,-4);x.fill();break;
 case 'mace':L([[-16,18],[8,-6]],wood,5);x.fillStyle=metal;x.beginPath();x.arc(10,-9,9,0,7);x.fill();L([[4,-15],[16,-3]],'#888',3);break;
 case 'spear':L([[-20,20],[14,-14]],wood,4);x.fillStyle=metal;x.beginPath();x.moveTo(12,-10);x.lineTo(22,-22);x.lineTo(10,-14);x.fill();break;
 case 'greatsword':L([[-22,22],[-12,12]],wood,6);L([[-20,8],[-8,20]],gold,4);L([[-12,12],[22,-22]],metal,7);break;
 case 'warhammer':L([[-20,20],[8,-8]],wood,5);x.fillStyle=metal;x.save();x.rotate(-.78);x.fillRect(-8,-20,24,14);x.restore();break;
 case 'bow':x.strokeStyle=wood;x.lineWidth=4;x.beginPath();x.arc(-12,12,30,-1.6,0);x.stroke();L([[-12,-18],[18,12]],'#ddd',1);break;
 case 'crossbow':L([[-16,16],[14,-14]],wood,6);x.strokeStyle=metal;x.lineWidth=3;x.beginPath();x.arc(8,-8,16,.8,2.4);x.stroke();break;
 case 'staff':L([[-20,20],[14,-14]],wood,5);x.fillStyle='#80c0ff';x.shadowColor='#80c0ff';x.shadowBlur=10;x.beginPath();x.arc(16,-16,6,0,7);x.fill();x.shadowBlur=0;break;
 case 'wand':L([[-14,14],[12,-12]],'#d8c8a8',4);x.fillStyle='#ff9050';x.beginPath();x.arc(13,-13,4,0,7);x.fill();break;
 case 'sceptre':L([[-14,14],[10,-10]],'#4a3a5a',5);x.fillStyle='#a060e0';x.beginPath();x.arc(12,-12,7,0,7);x.fill();break;
 case 'robe':case 'leather':case 'hide':case 'brigandine':case 'mail':case 'plate':{const col={robe:'#5a4a7a',leather:'#7a5a32',hide:'#8a7a5a',brigandine:'#6a3a2a',mail:'#8a8e96',plate:'#b0b4bc'}[t];
  x.fillStyle=col;x.beginPath();x.moveTo(-18,-14);x.lineTo(-8,-18);x.quadraticCurveTo(0,-12,8,-18);x.lineTo(18,-14);x.lineTo(14,-2);x.lineTo(12,20);x.lineTo(-12,20);x.lineTo(-14,-2);x.closePath();x.fill();
  x.fillStyle='#0003';x.fillRect(0,-14,12,34);if(t==='mail'||t==='plate'){for(let i=0;i<30;i++)dab(x,rnd(-12,12),rnd(-12,18),1.5,1,'#fff',.25)}break}
 case 'buckler':x.fillStyle=wood;x.beginPath();x.arc(0,0,16,0,7);x.fill();x.fillStyle=metal;x.beginPath();x.arc(0,0,6,0,7);x.fill();break;
 case 'kite':case 'tower':x.fillStyle=t==='kite'?'#6a2a2a':'#3a4a6a';x.beginPath();x.moveTo(0,-20);x.lineTo(16,-14);x.quadraticCurveTo(16,10,0,22);x.quadraticCurveTo(-16,10,-16,-14);x.closePath();x.fill();x.strokeStyle=gold;x.lineWidth=2;x.stroke();break;
 case 'ring':x.strokeStyle=gold;x.lineWidth=5;x.beginPath();x.arc(0,4,12,0,7);x.stroke();x.fillStyle='#c03050';x.beginPath();x.arc(0,-9,5,0,7);x.fill();break;
 case 'amulet':L([[-14,-18],[0,0],[14,-18]],gold,2);x.fillStyle='#40a0c0';x.beginPath();x.arc(0,6,9,0,7);x.fill();x.strokeStyle=gold;x.lineWidth=2;x.stroke();break;
 case 'charm':x.fillStyle=it.u==='lantern'?'#a0d0ff':'#c0a060';x.shadowColor=x.fillStyle;x.shadowBlur=it.u==='lantern'?14:0;x.beginPath();x.moveTo(0,-16);x.lineTo(12,0);x.lineTo(0,16);x.lineTo(-12,0);x.fill();x.shadowBlur=0;break;
 case 'draught':case 'greater':x.fillStyle=t==='draught'?'#c03030':'#e04080';x.beginPath();x.arc(0,6,12,0,7);x.fill();x.fillStyle='#d8d0c0';x.fillRect(-4,-16,8,12);x.fillStyle=wood;x.fillRect(-5,-20,10,5);dab(x,-4,2,3,4,'#fff',.4);break;
 case 'firebomb':x.fillStyle='#5a3a2a';x.beginPath();x.arc(0,6,12,0,7);x.fill();L([[0,-6],[0,-16]],'#d8c8a8',3);x.fillStyle='#ff9030';x.beginPath();x.arc(0,-18,4,0,7);x.fill();break;
 case 'swift':x.fillStyle='#c0d0e0';x.beginPath();x.arc(0,6,11,0,7);x.fill();x.fillStyle='#d8d0c0';x.fillRect(-3,-14,6,10);break;
 case 'elixir':x.fillStyle='#60c0e0';x.beginPath();x.moveTo(-10,18);x.lineTo(10,18);x.lineTo(4,-6);x.lineTo(-4,-6);x.fill();x.fillStyle='#d8d0c0';x.fillRect(-3,-14,6,8);break;
 case 'campkit':x.fillStyle='#7a6a4a';x.beginPath();x.moveTo(-18,14);x.lineTo(0,-14);x.lineTo(18,14);x.fill();L([[-6,14],[0,4],[6,14]],'#2a1a0a',2);break;
 case 'quest':x.fillStyle='#d8c8a0';x.fillRect(-14,-16,28,32);L([[-9,-8],[9,-8]],'#5a4a3a',2);L([[-9,0],[9,0]],'#5a4a3a',2);L([[-9,8],[4,8]],'#5a4a3a',2);x.fillStyle='#a03020';x.beginPath();x.arc(10,12,5,0,7);x.fill();break;
 default:x.fillStyle='#888';x.beginPath();x.arc(0,0,10,0,7);x.fill()}
 return ICON_CACHE[key]=c.toDataURL()}
