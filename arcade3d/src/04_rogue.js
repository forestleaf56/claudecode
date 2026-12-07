// ---------- 4. ROGUE TERMINAL 3D (rendered through an ASCII shader) ----------
const ASCII_RAMP=' .`:-=+*cxoahkO#%8@';
const asciiAtlas=()=>ctex('asciiAtlas',ASCII_RAMP.length*16,28,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font="600 22px 'IBM Plex Mono',monospace";g.textAlign='center';g.textBaseline='middle';
 [...ASCII_RAMP].forEach((c,i)=>g.fillText(c,i*16+8,15))});
G[3]=(Object.assign(ORIG[3],{
post:`void main(){vec2 cs=vec2(8.,14.)*u0.x;vec2 fc=gl_FragCoord.xy;vec2 cell=floor(fc/cs);vec2 cuv=(cell+.5)*cs/res;vec3 c=tx(cuv);c=max(c,(tx(cuv+vec2(cs.x*.3,0.)/res)+tx(cuv-vec2(cs.x*.3,0.)/res))*.5);
 float l=clamp(lum(c)*1.5,0.,.999);float n=${ASCII_RAMP.length}.;float idx=floor(l*n);vec2 f=fract(fc/cs);float m=texture2D(tA,vec2((idx+f.x)/n,f.y)).r;
 vec3 hue=c/max(.001,max(c.r,max(c.g,c.b)));vec3 col=mix(vec3(.45,1.,.55),hue,.65)*(.35+l*.9)*m;col+=vec3(0.,.025,.01);col*=.85+.15*sin(fc.y*3.14159/(2.*u0.x));
 vec2 q=vUv-.5;col*=1.-dot(q,q)*.9;gl_FragColor=vec4(col,1.);}`,
postU(U){U.u0.value.x=R3.dpr;U.tA.value=asciiAtlas()},
MON:{r:{n:'rat',hp:1,d:1,c:'#d8b080',p:5},k:{n:'kobold',hp:2,d:1,c:'#7aff7a',p:10},g:{n:'goblin',hp:4,d:2,c:'#d8ff40',p:20},s:{n:'snake',hp:5,d:2,c:'#40e0ff',p:25},o:{n:'orc',hp:8,d:3,c:'#ff7040',p:40},D:{n:'dragon',hp:16,d:5,c:'#ff2050',p:120}},
init(){this.depth=1;this.level=1;this.hp=10;this.mhp=10;this.atk=1;this.log=['You enter the dungeon.'];this.gold=0;this.build()},
say(s){this.log.push(s);if(this.log.length>3)this.log.shift()},
build(){const s=newScene(this,'#000',50,.5,100);this.cam.position.set(0,15,8);s.add(new T3.AmbientLight('#ffffff',.18));this.torch=new T3.PointLight('#fff0c0',2.2,11,1.4);s.add(this.torch);
 const GW=this.GW=40,GH=this.GH=24,m=this.map=[...Array(GH)].map(()=>Array(GW).fill(0)),rooms=[];
 for(let t=0;t<80&&rooms.length<9;t++){const w=ri(4,9),h=ri(3,6),x=ri(1,GW-w-2),y=ri(1,GH-h-2);if(rooms.some(r=>x<r.x+r.w+1&&x+w+1>r.x&&y<r.y+r.h+1&&y+h+1>r.y))continue;rooms.push({x,y,w,h});for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)m[j][i]=1}
 const cen=r=>[r.x+(r.w>>1),r.y+(r.h>>1)];for(let i=1;i<rooms.length;i++){let[ax,ay]=cen(rooms[i-1]);const[bx,by]=cen(rooms[i]);while(ax!=bx){m[ay][ax]=1;ax+=Math.sign(bx-ax)}while(ay!=by){m[ay][ax]=1;ay+=Math.sign(by-ay)}m[ay][ax]=1}
 this.rooms=rooms;const walls=[],floors=[];for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){if(m[j][i])floors.push([i,j]);else{let nb=false;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const q=m[j+dy]&&m[j+dy][i+dx];if(q)nb=true}if(nb)walls.push([i,j])}}
 const mk=(list,geo,col,y)=>{const im=new T3.InstancedMesh(geo,MT.lam(col),list.length);im.userData.list=list;im.userData.y=y;const c=C3('#000');list.forEach((p,k)=>{im.setMatrixAt(k,new T3.Matrix4().makeScale(0,0,0));im.setColorAt(k,c)});s.add(im);return im};
 this.wallM=mk(walls,BOX(1,1.4,1),'#ffffff',.7);this.floorM=mk(floors,BOX(.96,.1,.96),'#ffffff',-.05);this.seen=new Set();
 const free=floors.filter(([i,j])=>!(i>=rooms[0].x&&i<rooms[0].x+rooms[0].w&&j>=rooms[0].y&&j<rooms[0].y+rooms[0].h));const take=()=>free.splice(ri(0,free.length-1),1)[0];
 const[px,py]=cen(rooms[0]);this.p={x:px,y:py};this.pm=grp(s);mesh(CAP(.28,.5,4,10),MT.lam('#ffffff',{emissive:'#606060'}),this.pm,0,.55,0);mesh(SPH(.2,10,8),MT.lam('#ffffff',{emissive:'#808080'}),this.pm,0,1.15,0);
 this.ents=[];const lr=rooms[rooms.length-1],[sx,sy]=cen(lr);this.addEnt('>',sx,sy);
 const D=this.depth,pool=D<2?'rrkk':D<3?'rkkg':D<5?'kgsgo':D<7?'gsoo':'soooD';for(let i=0;i<4+Math.floor(D*1.6);i++){const[x,y]=take();this.addEnt('m',x,y,pool[ri(0,pool.length-1)])}
 for(let i=0;i<6+D;i++){const[x,y]=take();this.addEnt('$',x,y)}for(let i=0;i<ri(1,2);i++){const[x,y]=take();this.addEnt('!',x,y)}if(R()<.55){const[x,y]=take();this.addEnt('/',x,y)}
 this.mt=1;this.rep=0;this.fov();this.camP=V3(px-20,15,py-12+8)},
addEnt(t,x,y,k){const g=grp(this.scene,x-20,0,y-12),e={t,x,y,g,k};
 if(t=='>'){for(let i=0;i<4;i++)mesh(BOX(.9-i*.2,.12,.9-i*.2),MT.lam('#60e0ff',{emissive:'#104050'}),g,0,.3-i*.08,0);e.c='#60e0ff'}
 else if(t=='$'){for(let i=0;i<3;i++)mesh(CYL(.18,.18,.07,12),MT.lam('#ffd040',{emissive:'#403000'}),g,rnd(-.15,.15),.05+i*.08,rnd(-.15,.15));e.c='#ffd040'}
 else if(t=='!'){mesh(SPH(.22,12,8),MT.lam('#ff40ff',{emissive:'#401040'}),g,0,.25,0);mesh(CYL(.06,.08,.22,8),MT.lam('#ff90ff'),g,0,.52,0);e.c='#ff60ff'}
 else if(t=='/'){const b=mesh(BOX(.08,.9,.08),MT.lam('#80ffff',{emissive:'#205050'}),g,0,.5,0);b.rotation.z=.6;e.c='#80ffff'}
 else{const M0=this.MON[k];e.hp=M0.hp;e.c=M0.c;const mat=MT.lam(M0.c,{emissive:new T3.Color(M0.c).multiplyScalar(.25)});
  if(k=='r')mesh(SPH(.22,10,8),mat,g,0,.22,0).scale.set(1.4,.8,.9);else if(k=='k')mesh(CONE(.25,.7,8),mat,g,0,.35,0);else if(k=='g')mesh(BOX(.45,.75,.35),mat,g,0,.38,0);
  else if(k=='s')mesh(TOR(.25,.09,8,16),mat,g,0,.12,0).rotation.x=Math.PI/2;else if(k=='o')mesh(BOX(.7,1,.5),mat,g,0,.5,0);else{mesh(CONE(.45,1.4,4),mat,g,0,.7,0);mesh(BOX(1.4,.08,.4),mat,g,0,.9,0)}}
 this.ents.push(e);return e},
los(x0,y0,x1,y1){let dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1,e=dx+dy;while(true){if(x0==x1&&y0==y1)return true;if(!this.map[y0][x0])return false;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}},
fov(){const p=this.p,R0=7;this.vis=new Set();for(let j=p.y-R0;j<=p.y+R0;j++)for(let i=p.x-R0;i<=p.x+R0;i++){if(j<0||i<0||j>=this.GH||i>=this.GW)continue;if((i-p.x)**2+(j-p.y)**2>R0*R0)continue;if(this.los(p.x,p.y,i,j)){this.vis.add(j*this.GW+i);this.seen.add(j*this.GW+i)}}
 const m4=new T3.Matrix4(),c=C3('#fff');for(const im of[this.wallM,this.floorM]){const L=im.userData.list,isW=im===this.wallM;L.forEach(([i,j],k)=>{const key=j*this.GW+i;if(!this.seen.has(key))return;m4.makeTranslation(i-20,im.userData.y,j-12);im.setMatrixAt(k,m4);
  const v=this.vis.has(key)||(isW&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>this.vis.has((j+b)*this.GW+i+a)));c.set(isW?(v?'#70b070':'#305a38'):(v?'#4a5a4a':'#1a241c'));im.setColorAt(k,c)});im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true}},
at(x,y){return this.ents.find(e=>e.x==x&&e.y==y)},
rmEnt(e){this.ents.splice(this.ents.indexOf(e),1);this.scene.remove(e.g);disposeObj(e.g)},
move(dx,dy){const p=this.p,nx=p.x+dx,ny=p.y+dy;if(!this.map[ny]||!this.map[ny][nx]){tone({f:110,d:.03,type:'square',v:.03,bus:sfx});return}const e=this.at(nx,ny);
 if(e&&e.t=='m'){const M0=this.MON[e.k],d=ri(1,this.atk+1);e.hp-=d;this.fx.burst(e.g.position.clone().add(V3(0,.5,0)),[e.c,'#ffffff'],8,4,.08,{kind:'bas',shape:'box'});tone({f:mf(60),slide:mf(40),d:.08,type:'square',v:.06,bus:sfx});
  if(e.hp<=0){this.score+=M0.p*this.depth;this.say('You slay the '+M0.n+'. +'+M0.p*this.depth);this.fx.burst(e.g.position,e.c,16,5,.12,{kind:'bas',shape:'box',up:2});this.rmEnt(e)}else this.say('You hit the '+M0.n+' for '+d+'.');return}
 p.x=nx;p.y=ny;tone({f:mf(84+ri(0,3)),d:.015,type:'square',v:.015,bus:sfx});
 if(e){if(e.t=='$'){const v=ri(5,15)*this.depth;this.score+=v;this.say('You pick up '+v+' gold.');arp([84,88],NOW(),.04,{d:.05,type:'square',v:.04,bus:sfx});this.rmEnt(e)}
  else if(e.t=='!'){this.hp=Math.min(this.mhp,this.hp+6);this.say('You quaff a potion. Warmth spreads.');arp([72,76,79,84],NOW(),.05,{d:.1,type:'triangle',v:.05,bus:sfx});this.rmEnt(e)}
  else if(e.t=='/'){this.atk++;this.say('A finer sword! Attack '+this.atk+'.');arp([67,74,79],NOW(),.06,{d:.12,type:'sawtooth',lp:2000,v:.05,bus:sfx});this.rmEnt(e)}
  else if(e.t=='>'){this.depth++;this.level=this.depth;this.mhp+=2;this.hp=Math.min(this.mhp,this.hp+3);this.score+=100;banner(this,'Depth '+this.depth,['','','goblins stir','snakes in the dark','orcs patrol','fire in the deep'][Math.min(5,this.depth)]||'dragons dwell here');this.build();return}}
 this.fov()},
update(dt){const dirs={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};let moved=false;
 for(const k in dirs)if(prs[k]){this.move(...dirs[k]);this.rep=T+.28;moved=true;break}
 if(!moved&&T>this.rep)for(const k in dirs)if(keys[k]){this.move(...dirs[k]);this.rep=T+.12;break}
 this.mt-=dt;if(this.mt<=0){this.mt=Math.max(.32,.68-this.depth*.04);const p=this.p;
  for(const e of this.ents){if(e.t!='m')continue;const d=Math.max(Math.abs(e.x-p.x),Math.abs(e.y-p.y)),M0=this.MON[e.k];
   if(d==1&&(e.x==p.x||e.y==p.y||true)){if(R()<.8){const dm=ri(1,M0.d);this.hp-=dm;this.say('The '+M0.n+' hits you for '+dm+'.');this.hurt=.3;tone({f:mf(45),d:.1,type:'sawtooth',lp:800,v:.08,bus:sfx});if(this.hp<=0){this.hp=0;over(this,'YOU DIED');return}}else this.say('The '+M0.n+' misses.');continue}
   let tx=0,ty=0;if(d<9&&this.los(e.x,e.y,p.x,p.y)){tx=Math.sign(p.x-e.x);ty=Math.sign(p.y-e.y)}else if(R()<.4){[tx,ty]=pick([[1,0],[-1,0],[0,1],[0,-1]])}
   for(const[a,b]of[[tx,ty],[tx,0],[0,ty]]){if(!a&&!b)continue;const nx=e.x+a,ny=e.y+b;if(this.map[ny]&&this.map[ny][nx]&&!this.at(nx,ny)&&!(nx==p.x&&ny==p.y)){e.x=nx;e.y=ny;break}}}}},
draw(dt){const p=this.p;this.pm.position.lerp(V3(p.x-20,0,p.y-12),Math.min(1,dt*16));const pp=this.pm.position;this.torch.position.set(pp.x,2.2,pp.z);this.torch.intensity=2.1+Math.sin(T*13)*.15+Math.sin(T*7.3)*.1;
 this.camP.lerp(V3(pp.x,13,pp.z+7.5),Math.min(1,dt*5));this.cam.position.copy(this.camP);this.cam.lookAt(this.camP.x,0,this.camP.z-7.5);
 for(const e of this.ents){e.g.position.lerp(V3(e.x-20,0,e.y-12),Math.min(1,dt*12));const v=this.vis.has(e.y*this.GW+e.x);e.g.visible=v||(e.t!='m'&&this.seen.has(e.y*this.GW+e.x));if(e.t!='m')e.g.rotation.y+=dt;else e.g.position.y=Math.abs(Math.sin(T*6+e.x))*.08}
 this.fx.update(dt);const F="'IBM Plex Mono',monospace";ctx.textAlign='center';
 const lab=(pos,ch,col)=>{const s=scr(pos,this.cam);ctx.font=`700 22px ${F}`;ctx.lineWidth=4;ctx.strokeStyle='#000';ctx.strokeText(ch,s.x,s.y);ctx.fillStyle=col;ctx.fillText(ch,s.x,s.y)};
 for(const e of this.ents)if(e.g.visible&&this.vis.has(e.y*this.GW+e.x))lab(e.g.position.clone().add(V3(0,1.6,0)),e.t=='m'?e.k:e.t,e.c);lab(pp.clone().add(V3(0,1.9,0)),'@','#ffffff');ctx.textAlign='left';
 this.hurt=Math.max(0,(this.hurt||0)-dt);if(this.hurt){ctx.fillStyle=`rgba(255,0,0,${this.hurt*.5})`;ctx.fillRect(0,0,W,H)}
 ctx.fillStyle='rgba(0,0,0,.75)';ctx.fillRect(0,0,W,34);ctx.fillRect(0,H-70,W,70);
 txt(`HP:${this.hp}(${this.mhp})  Atk:${this.atk}  Depth:${this.depth}  $:${this.score}`,14,23,`600 17px ${F}`,this.hp<=3?'#ff8080':'#b8ffb8');
 const bw=180;ctx.fillStyle='#103010';ctx.fillRect(W-bw-14,10,bw,14);ctx.fillStyle=this.hp<=3?'#ff6060':'#60ff80';ctx.fillRect(W-bw-14,10,bw*this.hp/this.mhp,14);
 this.log.forEach((l,i)=>txt(l,14,H-48+i*20,`500 15px ${F}`,`rgba(184,255,184,${.45+i*.27})`));this.fx.hud(this.cam,F)}
}));
