// ---------- 1. CLAY BOUNCE 3D ----------
const clayBump=()=>ctex('claybump',256,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);for(let i=0;i<160;i++){g.strokeStyle=R()<.5?'rgba(0,0,0,.25)':'rgba(255,255,255,.25)';g.lineWidth=rnd(1,3);g.beginPath();const a=rnd(0,6);g.arc(rnd(0,w),rnd(0,h),rnd(4,30),a,a+rnd(1,2.6));g.stroke()}
 for(let i=0;i<1500;i++){g.fillStyle=R()<.5?'rgba(0,0,0,.2)':'rgba(255,255,255,.2)';g.fillRect(R()*w,R()*h,2,2)}},{rep:[2,2]});
const CLM={};function clay(c,amp=.035){const k=c+amp;if(CLM[k])return CLM[k];const m=jitterMat(MT.std(c,{roughness:.88,bumpMap:clayBump(),bumpScale:.06}),amp,'clay');m._keep=1;return CLM[k]=m}
function clayBlob(par,x,y,z,r,c,sx=1,sy=1,sz=1){const m=mesh(SPH(r,22,16),clay(c),par,x,y,z);m.scale.set(sx,sy,sz);return m}
G[0]=(Object.assign(ORIG[0],{
init(){const s=newScene(this,'#8fcbe0',50,.1,200);this.cam.position.set(0,2,13);this.sun=lights(s,'#fff4e0','#6a8a50',.75,'#fff2d0',.75,[6,14,10],14);
 s.fog=new T3.Fog('#8fcbe0',24,60);this.hw=8;
 // backdrop: hills, sun, clouds, side pillars
 this.back=grp(s);clayBlob(this.back,-9,-5,-10,8,'#5aa94e',1.4,.8,1);clayBlob(this.back,8,-6,-12,9,'#4e9a44',1.5,.8,1);clayBlob(this.back,0,-7,-7,7,'#69b85a',2,.7,1);
 this.sunM=clayBlob(s,7,7,-20,2.2,'#ffcf4a');this.clouds=[];
 for(let i=0;i<9;i++){const c=grp(s,rnd(-14,14),i*5,rnd(-18,-8));for(let k=0;k<4;k++)clayBlob(c,(k-1.5)*.9,R()*.4,0,rnd(.7,1.1),'#fbf7ef',1.3,.9,.8);c.userData.s=rnd(.3,.8);this.clouds.push(c)}
 this.walls=[];for(const sx of[-1,1]){const w=grp(s,sx*10.5,0,-3);for(let k=0;k<6;k++){const b=clayBlob(w,0,k*2.6,0,.75,k%2?'#e8a05a':'#d88a48',1,1.5,1);b.userData.k=k}this.walls.push(w)}
 // player
 this.pg=grp(s);this.body=clayBlob(this.pg,0,0,0,.45,'#ff8a4c');shad(this.pg);
 for(const e of[-1,1]){const w=clayBlob(this.body,e*.17,.12,.36,.13,'#ffffff');w.material=clay('#ffffff',.01);const pu=mesh(SPH(.065,12,8),MT.bas('#1a1010'),w,0,0,.09);w.userData.pu=pu}
 this.feet=[clayBlob(this.pg,-.2,-.42,.05,.15,'#e06a30',1.2,.7,1.3),clayBlob(this.pg,.2,-.42,.05,.15,'#e06a30',1.2,.7,1.3)];this.mouth=mesh(TOR(.09,.03,8,16,Math.PI),clay('#5a1e10',.005),this.body,0,-.1,.42);this.mouth.rotation.z=Math.PI;
 this.p={x:0,y:-1,vx:0,vy:15,sq:0};this.camY=0;this.plats=[];this.items=[];this.bees=[];this.maxH=0;this.bonus=0;this.level=1;this.gy=-2.2;this.pid=0;
 this.addPlat(0,-2.2,2.8,'n');this.gen(12)},
addPlat(x,y,w,t){const g=grp(this.scene,x,y,0),col={n:'#6cbf5a',c:'#b07a45',m:'#4fa3d9',s:'#6cbf5a'}[t],m=mesh(CAP(.28,Math.max(.1,w-.56),6,12),clay(col),g,0,-.28,0);m.rotation.z=Math.PI/2;m.scale.set(1,1,2.2);
 if(t=='n'||t=='s')for(let i=0;i<w/.45;i++)clayBlob(g,-w/2+.25+i*.45,0,rnd(-.4,.4),.14,'#83d470',1,.55,1);
 if(t=='c')for(let i=0;i<4;i++){const cr=mesh(BOX(.05,.35,.05),MT.lam('#4a2a10'),g,rnd(-w/2.5,w/2.5),-.2,.62);cr.rotation.z=rnd(-.6,.6)}
 if(t=='m')for(const sx of[-1,1]){const a=mesh(CONE(.12,.25,8),MT.lam('#ffffff'),g,sx*.35,-.25,.65);a.rotation.z=-sx*Math.PI/2}
 let spring=null;if(t=='s'){const pts=[];for(let i=0;i<=60;i++){const a=i/60*TAU*4;pts.push(V3(Math.cos(a)*.22,i/60*.5,Math.sin(a)*.22))}
  spring=grp(g,0,0,0);mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts),120,.05,6),clay('#d8343a',.01),spring);mesh(CYL(.32,.32,.12,16),clay('#e84a4a'),spring,0,.55,0)}
 shad(g);const pl={g,x,y,w,t,id:this.pid++,dir:R()<.5?-1:1,sp:rnd(1,1.6+(this.maxH/30)*.24),br:0,spring,sprung:0};this.plats.push(pl);return pl},
gen(toY){while(this.gy<toY){const h=this.gy+2.2,z=h/30,gap=rnd(1,Math.min(3,1.36+h/50));this.gy+=gap;let t='n';const r=R();
  if(h>10&&r<Math.min(.28,.06+z*.05))t='c';else if(h>22&&r<Math.min(.55,.28+z*.05))t='m';else if(r>.92)t='s';
  const w=rnd(1.56,2.36)-Math.min(.56,z*.1),pl=this.addPlat(rnd(-this.hw+w/2+.3,this.hw-w/2-.3),this.gy,w,t);
  if(R()<.16&&t!='c'){const g=grp(this.scene,pl.x,pl.y+.6,0);clayBlob(g,-.14,0,0,.16,'#d8263a');clayBlob(g,.16,.02,0,.16,'#c81e32');const st=mesh(CYL(.025,.025,.5,5),clay('#3e7a2e',.005),g,0,.25,0);st.rotation.z=.3;clayBlob(g,.12,.48,0,.12,'#5cb84a',1.6,.5,.8);shad(g);this.items.push({g,pl:t=='m'?pl:null,dx:0,ph:R()*6})}
  if(h>16&&R()<Math.min(.13,.03+z*.025)){const g=grp(this.scene,rnd(-6,6),this.gy+rnd(.5,1.1),.3),b=clayBlob(g,0,0,0,.34,'#f2c230',1.35,1,1);
   for(const o of[-.13,.15]){const ring=mesh(TOR(.33,.06,8,20),clay('#2a1a0a',.005),g,o,0,0);ring.rotation.y=Math.PI/2;ring.scale.set(1,1.02,1.02)}
   const wings=[clayBlob(g,-.05,.36,.12,.2,'#eef8ff',1,.4,.7),clayBlob(g,-.05,.36,-.12,.2,'#eef8ff',1,.4,.7)];for(const w of wings){w.material=MT.std('#eef8ff',{transparent:true,opacity:.65})}
   const eye=clayBlob(g,.38,.08,.16,.09,'#ffffff');mesh(SPH(.045,8,6),MT.bas('#000'),eye,.05,0,.05);const sting=mesh(CONE(.07,.25,8),clay('#2a1a0a',.005),g,-.5,0,0);sting.rotation.z=Math.PI/2;shad(g);
   this.bees.push({g,x:g.position.x,y:g.position.y,dir:R()<.5?-1:1,sp:rnd(1.2,2+z*.24),ph:R()*6,dead:0,wings})}}},
puff(pos,col,n=8){this.fx.burst(pos,col,n,6,.16,{up:3,g:14,kind:'lam',shape:'ico'})},
rm(o){this.scene.remove(o);disposeObj(o)},
update(dt){const p=this.p,a=ax(),py=p.y;p.vx=lerp(p.vx,a*8.4,Math.min(1,dt*9));p.vy=Math.max(p.vy-30*dt,-22);p.x+=p.vx*dt;p.y+=p.vy*dt;p.sq=Math.max(0,p.sq-dt*4);
 if(p.x<-this.hw-.4)p.x+=2*this.hw+.8;else if(p.x>this.hw+.4)p.x-=2*this.hw+.8;
 for(const pl of this.plats){if(pl.t=='m'){pl.x+=pl.dir*pl.sp*dt;if(pl.x-pl.w/2<-this.hw+.2||pl.x+pl.w/2>this.hw-.2){pl.dir*=-1;pl.x=clamp(pl.x,-this.hw+.2+pl.w/2,this.hw-.2-pl.w/2)}}
  if(pl.br)pl.br+=dt;if(pl.sprung)pl.sprung=Math.max(0,pl.sprung-dt);
  if(!pl.br&&p.vy<0&&py-.45>=pl.y-.06&&p.y-.45<=pl.y&&Math.abs(p.x-pl.x)<pl.w/2+.24){p.y=pl.y+.45;p.sq=1;
   if(pl.t=='s'){p.vy=25.6;pl.sprung=.3;tone({f:220,slide:880,d:.25,type:'square',lp:1800,v:.07,bus:sfx})}else{p.vy=15.6;tone({f:mf(55+ri(0,4)),slide:mf(43),d:.12,type:'sine',v:.18,bus:sfx})}
   if(pl.t=='c'){pl.br=.001;this.puff(V3(p.x,pl.y,0),'#a0693a',10);nz({f:900,ft:'lowpass',d:.2,v:.15,bus:sfx})}}}
 for(const it of this.items){it.ph+=dt;if(it.pl)it.g.position.x=it.pl.x;const ip=it.g.position;if(!it.got&&Math.hypot(p.x-ip.x,p.y-ip.y)<.6){it.got=1;this.bonus+=100;this.puff(ip,'#d8263a',8);this.fx.text(ip,'+100','#fff2c0',24);arp([76,80,83],NOW(),.05,{d:.12,type:'triangle',v:.07,pl:1,bus:sfx})}}
 for(const b of this.bees){if(b.dead){b.dead+=dt;b.y-=6*dt;continue}b.ph+=dt;b.x+=b.dir*b.sp*dt;if(b.x<-this.hw+.5||b.x>this.hw-.5)b.dir*=-1;const by=b.y+Math.sin(b.ph*3)*.2;
  if(Math.hypot(p.x-b.x,p.y-by)<.62){if(p.vy<0&&p.y>by+.08){b.dead=.001;p.vy=16.4;p.sq=1;this.bonus+=150;this.puff(V3(b.x,by,0),'#f2c230',10);this.fx.text(V3(b.x,by+.5,0),'+150','#fff2c0',24);tone({f:mf(72),slide:mf(48),d:.2,type:'square',lp:1500,v:.08,bus:sfx})}
   else{this.puff(V3(p.x,p.y,0),'#ff8a4c',16);this.pg.visible=false;tone({f:mf(50),slide:mf(30),d:.5,type:'sawtooth',lp:600,v:.12,bus:sfx});over(this,'SQUISHED!');return}}}
 const tg=p.y-1;if(tg>this.camY)this.camY=lerp(this.camY,tg,Math.min(1,dt*10));
 this.maxH=Math.max(this.maxH,p.y+1.75);this.score=Math.floor(this.maxH*12.5)+this.bonus;const z=1+Math.floor(this.maxH/30);
 if(z>this.level){this.level=z;banner(this,'Zone '+z,['','','ledges start sliding','the bees get busy','sunset heights','into the night'][z]||'higher and higher!')}
 this.gen(this.camY+10);const cut=this.camY-9;
 this.plats=this.plats.filter(q=>{if(q.y>cut&&q.br<1)return true;this.rm(q.g);return false});this.items=this.items.filter(q=>{if(q.g.position.y>cut&&!q.got)return true;this.rm(q.g);return false});
 this.bees=this.bees.filter(q=>{if(q.y>cut&&q.dead<2)return true;this.rm(q.g);return false});
 if(p.y<this.camY-7.5){tone({f:mf(50),slide:mf(30),d:.6,type:'sawtooth',lp:500,v:.12,bus:sfx});over(this,'SPLAT!')}},
draw(dt){const p=this.p,z=this.maxH/30,SK=[[143,203,224],[120,190,235],[250,170,120],[150,110,170],[40,40,92]],zz=Math.min(3.999,z/1.3),i0=Math.floor(zz),c=mixc(SK[i0],SK[i0+1],zz-i0);
 this.scene.background.setRGB(c[0]/255,c[1]/255,c[2]/255);this.scene.fog.color.copy(this.scene.background);this.sunM.material=clay(z>4?'#f2eed6':'#ffcf4a');
 const cy=this.camY;this.cam.position.set(p.x*.12,cy+1.2,13);this.cam.lookAt(p.x*.08,cy,0);this.sun.position.set(6,cy+14,10);this.sun.target.position.set(0,cy,0);
 this.sunM.position.y=cy+7-Math.min(3,z*.8);this.back.position.y=cy*.55;
 for(const c of this.clouds){c.position.x+=c.userData.s*dt;if(c.position.x>16)c.position.x=-16;const ry=c.position.y-cy*.6;if(ry<-8)c.position.y+=45;if(ry>37)c.position.y-=45}
 for(const w of this.walls){w.position.y=Math.floor(cy/3)*3-6}
 for(const pl of this.plats){pl.g.position.x=pl.x;if(pl.br){pl.g.position.y=pl.y-pl.br*pl.br*8;pl.g.rotation.z=pl.br*1.5;pl.g.scale.setScalar(Math.max(.01,1-pl.br))}if(pl.spring)pl.spring.scale.y=pl.sprung?1.9:1}
 for(const it of this.items){it.g.position.y+=Math.sin(it.ph*3)*.004;it.g.rotation.y=Math.sin(it.ph*2)*.6}
 const fl=Math.floor(T*24)%2;for(const b of this.bees){const by=b.y+Math.sin(b.ph*3)*.2;b.g.position.set(b.x,by,.3);b.g.scale.x=b.dir;b.wings.forEach((w,i)=>w.rotation.x=(i?-1:1)*(fl?.6:-.2));if(b.dead)b.g.rotation.z+=dt*8}
 const st=clamp(p.vy/30,-.3,.4),sq=p.sq;this.pg.position.set(p.x,p.y,0);this.body.scale.set(1+sq*.35-st*.25,1-sq*.35+st*.3,1+sq*.3-st*.2);this.body.position.y=-sq*.08;
 this.pg.rotation.y=clamp(p.vx*.04,-.4,.4);this.pg.rotation.z=-p.vx*.02;this.mouth.rotation.z=p.vy>0?Math.PI:0;this.mouth.position.y=p.vy>0?-.12:-.08;
 for(const e of this.body.children)if(e.userData.pu)e.userData.pu.position.set(clamp(p.vx*.01,-.04,.04),clamp(p.vy*.003,-.04,.04),.09);
 this.fx.update(dt);const F="'Fredoka',sans-serif";this.fx.hud(this.cam,F,'rgba(96,52,28,.7)');
 hudBox(14,12,236,58,'rgba(244,230,204,.92)','rgba(106,58,26,.5)',16);txt('Score '+this.score,30,38,`600 22px ${F}`,'#6a3a1a');txt('Height '+Math.floor(this.maxH*5)+' m  ·  zone '+this.level,30,60,`500 16px ${F}`,'#8a5a3a')}
}));
