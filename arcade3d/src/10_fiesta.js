// ---------- 10. FIESTA FLING 3D ----------
const picadoTex=c=>ctex('picado'+c,128,160,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-out';for(let i=0;i<5;i++)for(let j=0;j<6;j++){const x=12+i*26,y=18+j*24;g.save();g.translate(x,y);g.rotate((i+j)%2?.785:0);
 if((i+j)%3==0){g.beginPath();g.arc(0,0,6,0,TAU);g.fill()}else if((i+j)%3==1)g.fillRect(-5,-5,10,10);else{g.beginPath();g.moveTo(0,-7);g.lineTo(6,5);g.lineTo(-6,5);g.fill()}g.restore()}
 g.beginPath();g.arc(w/2,h*.55,24,0,TAU);g.fill();for(let i=0;i<w;i+=16){g.beginPath();g.moveTo(i,h);g.lineTo(i+8,h-12);g.lineTo(i+16,h);g.fill()}});
G[9]=(Object.assign(ORIG[9],{
init(){const s=newScene(this,'#5a1a7a',55,.3,200);s.fog=new T3.Fog('#5a1a7a',30,70);this.cam.position.set(0,2.6,9);this.cam.lookAt(0,3.6,-8);lights(s,'#ffd0ff','#ff8a40',.6,'#ffe0b0',.55,[4,12,10]);
 const fl=mesh(PLN(60,60),MT.toon('#d87a4a'),s,0,0,-15);fl.rotation.x=-Math.PI/2;const tiles=ctex('fiestaTile',256,256,(g,w,h)=>{g.fillStyle='#c86a3a';g.fillRect(0,0,w,h);g.strokeStyle='#8a3a1a';g.lineWidth=4;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,h);g.moveTo(0,i*64);g.lineTo(w,i*64);g.stroke()}},{rep:[15,15]});fl.material.map=tiles;
 const wallC=['#ff3a8a','#ffd23a','#2ac8b8','#ff7a2a'];for(let i=0;i<5;i++){const w=mesh(BOX(8,9,1),MT.toon(wallC[i%4]),s,-16+i*8,4.5,-26);const arch=mesh(BOX(3,5,1.2),MT.bas('#2a0a3a'),s,-16+i*8,2.5,-25.9)}
 for(const sx of[-1,1]){mesh(BOX(1,9,30),MT.toon(sx<0?'#2ac8b8':'#ffd23a'),s,sx*14,4.5,-12)}
 this.flags=[];const PC=['#ff3a8a','#ffd23a','#2ac8b8','#ff7a2a','#8a5ae8','#3ae060'];for(let r=0;r<4;r++){const z=-3-r*6,y=9-r*.2;for(let i=0;i<14;i++){const f=mesh(PLN(1.3,1.6),MT.toon('#ffffff',{map:picadoTex(PC[(i+r)%6]),alphaTest:.5,side:T3.DoubleSide}),s,-12+i*1.85,y-Math.sin(i/13*Math.PI)*1.2,z);f.userData.ph=i*.5+r;this.flags.push(f)}}
 for(let i=0;i<30;i++)mesh(SPH(.12,8,6),MT.bas(pick(['#fff2a0','#ffb0e0','#a0fff0'])),s,rnd(-13,13),rnd(9.4,10),rnd(-26,0));
 this.sling=grp(s,0,0,5.2);const wd=MT.toon('#8a5a2a');mesh(CYL(.12,.14,1.6,8),wd,this.sling,0,.8,0);for(const sx of[-1,1]){const a=mesh(CYL(.09,.1,1,8),wd,this.sling,sx*.3,1.95,0);a.rotation.z=-sx*.45}
 this.band=new T3.Line(new T3.BufferGeometry().setFromPoints([V3(),V3(),V3()]),new T3.LineBasicMaterial({color:'#3a1a0a'}));s.add(this.band);
 this.candyG=SPH(.22,14,10);this.ammo=null;this.shots=[];this.pin=[];this.mari=[];this.level=0;this.drag=null;this.reload=0;this.next()},
next(){this.level++;const n=Math.min(7,1+this.level);for(let i=0;i<n;i++)this.addPin(i,n);this.candy=n*2+2;for(let i=0;i<Math.min(3,Math.floor(this.level/2));i++)this.addMari();if(this.level>1)banner(this,'Fiesta '+this.level,['','','they swing wider','tougher piñatas','faster swings'][this.level]||'¡olé!');this.load()},
addPin(i,n){const g=grp(this.scene),type=i%3,C=['#ff3a8a','#ffd23a','#2ac8b8','#ff7a2a','#8a5ae8'];const body=grp(g);
 if(type==0){mesh(SPH(.8,16,12),MT.toon(pick(C)),body);for(let k=0;k<6;k++){const c=mesh(CONE(.25,1.1,10),MT.toon(C[k%5]),body);const a=k/6*TAU;c.position.set(Math.cos(a)*.95,Math.sin(a)*.95,0);c.rotation.z=a-Math.PI/2;
  const tas=mesh(CYL(.02,.02,.8,4),MT.toon(C[(k+2)%5]),c,0,.9,0)}}
 else if(type==1){const c=pick(C);mesh(BOX(1.6,.9,.8),MT.toon(c),body);mesh(BOX(.6,.9,.6),MT.toon(c),body,.9,.6,0);for(const[x,z]of[[-.6,-.25],[-.6,.25],[.6,-.25],[.6,.25]])mesh(BOX(.2,.7,.2),MT.toon(c),body,x,-.75,z);
  for(const sx of[-.15,.15])mesh(CONE(.1,.4,6),MT.toon(c),body,1,1.2,sx);for(let k=0;k<4;k++)mesh(BOX(1.62,.12,.82),MT.toon(C[(k+1)%5]),body,0,-.3+k*.2,0)}
 else{mesh(CYL(.6,.6,1.4,12),MT.toon(pick(C)),body).rotation.z=Math.PI/2;mesh(CONE(.6,.8,12),MT.toon('#ffd23a'),body,1.1,0,0).rotation.z=-Math.PI/2;const tl=mesh(CONE(.6,.6,4),MT.toon('#ff3a8a'),body,-1,0,0);tl.rotation.z=Math.PI/2;tl.scale.z=.3}
 ol(body,'#2a0a3a',.04);const rope=mesh(CYL(.02,.02,1,4),MT.bas('#f4e0c0'),g);const L=rnd(3,4.5),x=(i-(n-1)/2)*rnd(2.2,2.8),z=-rnd(7,17);
 this.pin.push({g,body,rope,ax:x,ay:9.5,z,L,A:rnd(.2,.35)+this.level*.04,w:rnd(1.2,1.8)+this.level*.08,ph:R()*6,hp:1+(type==1?1:0)+(this.level>3?1:0),r:1.1})},
addMari(){const g=grp(this.scene,rnd(-7,7),rnd(4,7),-rnd(5,12));for(let k=0;k<10;k++)mesh(SPH(.16,8,6),MT.toon(k%2?'#ff9a1a':'#ffb83a'),g,rnd(-.2,.2),rnd(-.2,.2),rnd(-.2,.2));mesh(CYL(.03,.03,.8,4),MT.toon('#3a8a3a'),g,0,-.5,0);this.mari.push({g,ph:R()*6,y0:g.position.y})},
load(){if(this.ammo||this.candy<=0)return;this.ammo=mesh(this.candyG,MT.toon(pick(['#ff3a8a','#ffd23a','#2ac8b8','#ff7a2a'])),this.scene,0,2.1,5.2);ol(this.ammo,'#2a0a3a',.03)},
pinPos(p){const th=p.A*Math.sin(T*p.w+p.ph);return V3(p.ax+Math.sin(th)*p.L,p.ay-Math.cos(th)*p.L,p.z)},
launchV(dx,dy){const l=Math.min(160,Math.hypot(dx,dy));const k=l/Math.max(1,Math.hypot(dx,dy));dx*=k;dy*=k;return V3(-dx*.06,4+dy*.07,-(6+l*.09))},
update(dt){if(this.reload>0){this.reload-=dt;if(this.reload<=0)this.load()}if(M.click&&this.ammo){this.drag={x:M.x,y:M.y}}
 if(this.drag&&!M.down){const dx=M.x-this.drag.x,dy=M.y-this.drag.y;if(Math.hypot(dx,dy)>15&&this.ammo){const v=this.launchV(dx,dy);this.shots.push({m:this.ammo,v});this.ammo=null;this.candy--;tone({f:mf(60),slide:mf(84),d:.18,type:'triangle',v:.08,bus:sfx});nz({f:1500,ft:'bandpass',d:.1,v:.1,bus:sfx});this.reload=.35}this.drag=null}
 for(const s of this.shots){s.v.y-=9.8*dt;s.m.position.addScaledVector(s.v,dt);s.m.rotation.x+=dt*8;const p=s.m.position;
  for(const q of this.pin){if(q.dead)continue;const c=this.pinPos(q);if(p.distanceTo(c)<q.r+.25){s.dead=1;q.hp--;q.hit=.4;this.score+=50;this.fx.burst(p,['#ff3a8a','#ffd23a','#2ac8b8','#ffffff'],10,4,.1,{kind:'toon',shape:'pl'});tone({f:mf(55),d:.12,type:'square',lp:900,v:.1,bus:sfx});
   if(q.hp<=0){q.dead=1;const pts=200*this.level;this.score+=pts;this.fx.burst(c,['#ff3a8a','#ffd23a','#2ac8b8','#ff7a2a','#8a5ae8','#ffffff'],50,7,.14,{kind:'toon',shape:'pl',up:3,g:5,life:2});this.fx.burst(c,['#ff3a8a','#ffd23a','#fff'],14,4,.2,{shape:'sph',kind:'toon',g:10,life:1.5});
    this.fx.text(c,'¡PIÑATA! +'+pts,'#fff5d0',32,1.5);this.scene.remove(q.g);disposeObj(q.g);arp([67,71,74,79,83],NOW(),.06,{d:.2,type:'triangle',v:.07,bus:sfx})}break}}
  for(const m of this.mari){if(!m.dead&&p.distanceTo(m.g.position)<.7){m.dead=1;s.dead=1;this.candy++;this.fx.burst(m.g.position,['#ff9a1a','#ffb83a'],14,3,.1,{kind:'toon',g:3});this.fx.text(m.g.position,'+1 candy','#ffd23a',24);this.scene.remove(m.g);disposeObj(m.g);arp([79,84],NOW(),.05,{d:.15,type:'sine',v:.06,bus:sfx})}}
  if(p.y<-1||p.z<-30)s.dead=1}
 this.shots=this.shots.filter(s=>{if(!s.dead)return true;this.scene.remove(s.m);s.m.material.dispose();return false});this.pin=this.pin.filter(q=>!q.dead);this.mari=this.mari.filter(m=>!m.dead);
 if(!this.pin.length&&!this.shots.length){const b=this.candy*50;if(b){this.score+=b;this.fx.text(V3(0,5,-4),'leftover candy +'+b,'#fff5d0',26,2)}if(this.ammo){this.scene.remove(this.ammo);this.ammo=null}this.next()}
 else if(this.candy<=0&&!this.ammo&&!this.shots.length)over(this,'OUT OF CANDY')},
draw(dt){for(const q of this.pin){const c=this.pinPos(q);q.g.position.copy(c);q.body.rotation.z=Math.sin(T*q.w+q.ph)*q.A*.6;q.body.rotation.y=Math.sin(T*.7+q.ph)*.6;if(q.hit>0){q.hit-=dt;q.body.scale.setScalar(1+q.hit*.4)}
  const d=V3(q.ax,q.ay,q.z).sub(c),len=d.length();q.rope.position.copy(d).multiplyScalar(.5);q.rope.scale.y=len;q.rope.quaternion.setFromUnitVectors(V3(0,1,0),d.normalize())}
 for(const m of this.mari){m.g.position.y=m.y0+Math.sin(T*1.5+m.ph)*.3;m.g.rotation.y+=dt}for(const f of this.flags)f.rotation.x=Math.sin(T*2+f.userData.ph)*.25;
 const L=V3(-.42,2.4,5.2),Rr=V3(.42,2.4,5.2);let pp=V3(0,2.1,5.2);if(this.drag&&this.ammo){const dx=M.x-this.drag.x,dy=M.y-this.drag.y,l=Math.min(160,Math.hypot(dx,dy)),k=l/Math.max(1,Math.hypot(dx,dy));pp=V3(dx*k*.006,2.1-dy*k*.006,5.2+l*.008)}
 if(this.ammo)this.ammo.position.copy(pp);const ba=this.band.geometry.attributes.position;ba.setXYZ(0,L.x,L.y,L.z);ba.setXYZ(1,pp.x,pp.y,pp.z);ba.setXYZ(2,Rr.x,Rr.y,Rr.z);ba.needsUpdate=true;
 this.cam.position.set(Math.sin(T*.3)*.3,2.6,9);this.cam.lookAt(0,3.6,-8);this.fx.update(dt);const F="'Lobster',cursive";this.fx.hud(this.cam,F,'rgba(70,10,80,.8)');
 if(this.drag&&this.ammo){const dx=M.x-this.drag.x,dy=M.y-this.drag.y,v=this.launchV(dx,dy),p=pp.clone();ctx.fillStyle='#fff5d0';for(let i=0;i<18;i++){for(let k=0;k<3;k++){v.y-=9.8*.025;p.addScaledVector(v,.025)}const s=scr(p,this.cam);ctx.globalAlpha=1-i/18;ctx.beginPath();ctx.arc(s.x,s.y,4,0,TAU);ctx.fill()}ctx.globalAlpha=1}
 hudBox(14,12,280,64,'rgba(70,10,80,.75)','#ffd23a',12);txt('Score '+this.score,28,42,`26px ${F}`,'#fff5d0');txt('Fiesta '+this.level+'  ·  piñatas '+this.pin.length,28,66,`18px ${F}`,'#ffd23a');
 for(let i=0;i<this.candy;i++){ctx.fillStyle=['#ff3a8a','#ffd23a','#2ac8b8','#ff7a2a'][i%4];ctx.beginPath();ctx.arc(W-30-i*22,38,8,0,TAU);ctx.fill();ctx.strokeStyle='#2a0a3a';ctx.lineWidth=2;ctx.stroke()}txt('candy',W-24,66,`18px ${F}`,'#fff5d0','right')}
}));
