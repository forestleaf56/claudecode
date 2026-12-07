// ---------- 7. AESTHETIC DRIFT 3D ----------
G[6]=(Object.assign(ORIG[6],{
post:`void main(){vec2 o=(vUv-.5)*.006;vec3 c=vec3(tx(vUv+o).r,tx(vUv).g,tx(vUv-o).b);vec3 b=(tx(vUv+vec2(.004,0.))+tx(vUv-vec2(.004,0.))+tx(vUv+vec2(0.,.006))+tx(vUv-vec2(0.,.006)))*.25;
 c+=max(b-.55,0.)*.6;c*=.93+.07*sin(gl_FragCoord.y*3.14159/(2.*u0.x));c=mix(c,c*vec3(1.04,.94,1.12),.6);vec2 q=vUv-.5;c*=1.-dot(q,q)*.5;gl_FragColor=vec4(c,1.);}`,
postU(U){U.u0.value.x=R3.dpr},
init(){const s=newScene(this,null,60,.3,260);s.background=ctex('vaporSky',4,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#5a3aa8');gr.addColorStop(.45,'#ff8ad8');gr.addColorStop(.6,'#ffb8a0');gr.addColorStop(1,'#7ae8ff');g.fillStyle=gr;g.fillRect(0,0,w,h)});
 s.fog=new T3.Fog('#ff9ad8',50,150);lights(s,'#ffe0ff','#7ae8ff',.6,'#ffffff',.55,[4,10,6]);
 const sun=ctex('vaporSun',256,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#fff27a');gr.addColorStop(1,'#ff4aa8');g.fillStyle=gr;g.beginPath();g.arc(128,128,124,0,TAU);g.fill();g.globalCompositeOperation='destination-out';for(let i=0;i<8;i++)g.fillRect(0,150+i*14,w,3+i*1.2)});
 const sm=mesh(PLN(90,90),MT.bas('#ffffff',{map:sun,transparent:true,fog:false}),s,0,22,-200);this.sunM=sm;
 this.fl=ctex('marble',512,512,(g,w,h)=>{for(let j=0;j<4;j++)for(let i=0;i<4;i++){g.fillStyle=(i+j)%2?'#ffffff':'#b8f0ff';g.fillRect(i*128,j*128,128,128)}g.strokeStyle='rgba(160,120,200,.35)';for(let k=0;k<14;k++){g.lineWidth=rnd(.5,2);g.beginPath();let x=R()*w,y=R()*h;g.moveTo(x,y);for(let q=0;q<10;q++){x+=rnd(-30,50);y+=rnd(-20,30);g.lineTo(x,y)}g.stroke()}},{rep:[2,40]});
 const floor=mesh(PLN(9,320),MT.phong('#ffffff',{map:this.fl,shininess:80,specular:'#ffffff'}),s,0,0,-120);floor.rotation.x=-Math.PI/2;
 const gridT=ctex('vgrid',128,128,(g,w,h)=>{g.fillStyle='#2a1050';g.fillRect(0,0,w,h);g.strokeStyle='#ff4ad8';g.lineWidth=4;g.strokeRect(0,0,w,h)},{rep:[60,80]});this.gridT=gridT;
 const gp=mesh(PLN(240,320),MT.bas('#ffffff',{map:gridT}),s,0,-.05,-120);gp.rotation.x=-Math.PI/2;
 for(const sx of[-1,1]){const rail=mesh(BOX(.3,.4,320),MT.phong('#ff9ad8'),s,sx*4.65,.2,-120)}
 this.objs=[];this.deco=[];for(let i=0;i<16;i++)this.addPalm(-i*12);
 this.ball=mesh(SPH(.6,32,24),MT.std('#ffffff',{metalness:1,roughness:.08,envMap:ctex('vaporEnv',256,128,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#5a3aa8');gr.addColorStop(.48,'#ff8ad8');gr.addColorStop(.52,'#ffffff');gr.addColorStop(1,'#7ae8ff');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='#fff27a';g.beginPath();g.arc(w*.5,h*.4,14,0,TAU);g.fill()})}),s,0,.8,0);
 TX.vaporEnv.mapping=T3.EquirectangularReflectionMapping;this.shadowB=mesh(new T3.CircleGeometry(.55,24),MT.bas('#8a5aa8',{transparent:true,opacity:.35}),s,0,.02,0);this.shadowB.rotation.x=-Math.PI/2;
 this.p={lane:0,x:0,y:.8,vy:0,inv:0};this.lives=3;this.speed=16;this.dist=0;this.orbs=0;this.spT=1;this.level=1},
addPalm(z){const g=grp(this.scene,(R()<.5?-1:1)*rnd(7,13),0,z);const tr=mesh(CYL(.15,.25,5,8),MT.lam('#c87ab8'),g,0,2.5,0);tr.rotation.z=rnd(-.15,.15);
 for(let i=0;i<7;i++){const l=mesh(CONE(.35,3,4),MT.lam(i%2?'#4ae8b8':'#7affd8'),g,0,5,0);l.rotation.set(0,i*.9,1.9);l.translateY(1.3)}this.deco.push(g)},
spawnRow(z){const lanes=[0,1,2].sort(()=>R()-.5),k=R(),n=k<.45?1:k<.85?2:1;for(let i=0;i<n;i++){const L=lanes[i],t=R()<.55?'col':'ped';this.addObj(t,L,z)}
 const fl=lanes[2];if(R()<.7)for(let j=0;j<3;j++)this.addObj('orb',fl,z-j*3)},
addObj(t,L,z){const x=(L-1)*2.4,g=grp(this.scene,x,0,z);
 if(t=='col'){const m=MT.phong('#f4f0ff',{shininess:60});mesh(CYL(.55,.6,5.2,18),m,g,0,2.6,0);mesh(BOX(1.5,.35,1.5),m,g,0,5.35,0);mesh(BOX(1.5,.35,1.5),m,g,0,.17,0);mesh(TOR(.58,.08,6,18),MT.phong('#ff9ad8'),g,0,4.9,0).rotation.x=Math.PI/2}
 else if(t=='ped'){mesh(BOX(1.5,.8,1),MT.phong('#ffd0f0'),g,0,.4,0);const bust=grp(g,0,.8,0);mesh(SPH(.33,16,12),MT.phong('#ffffff'),bust,0,.55,0);mesh(CYL(.25,.4,.4,12),MT.phong('#ffffff'),bust,0,.2,0);bust.rotation.y=rnd(-.5,.5)}
 else{const c=pick(['#ff9ad8','#7ae8ff','#fff27a','#b89aff']);mesh(SPH(.35,16,12),MT.bas(c),g,0,1,0);mesh(SPH(.6,16,12),fxMat(c,'glow'),g,0,1,0).material.opacity=.35}
 this.objs.push({t,L,g})},
update(dt){const p=this.p;if(P('arrowleft','a'))p.lane=Math.max(-1,p.lane-1),tone({f:mf(70),d:.06,type:'sine',v:.04,bus:sfx});if(P('arrowright','d'))p.lane=Math.min(1,p.lane+1),tone({f:mf(74),d:.06,type:'sine',v:.04,bus:sfx});
 if(P('space','arrowup','w')&&p.y<=.81){p.vy=8.2;tone({f:mf(67),slide:mf(79),d:.15,type:'sine',v:.06,bus:sfx})}p.vy-=22*dt;p.y=Math.max(.8,p.y+p.vy*dt);if(p.y<=.8)p.vy=0;p.x=damp(p.x,p.lane*2.4,14,dt);p.inv=Math.max(0,p.inv-dt);
 this.speed=Math.min(34,16+this.dist/120);const dz=this.speed*dt;this.dist+=dz;this.score=Math.floor(this.dist*4)+this.orbs*50;const lv=1+Math.floor(this.dist/500);if(lv>this.level){this.level=lv;banner(this,'Floor '+lv,['','','the plaza quickens','more columns','dreamier and faster'][lv]||'endless aesthetic')}
 this.spT-=dz;if(this.spT<=0){this.spawnRow(-90);this.spT=Math.max(9,17-this.level)*rnd(.8,1.2)}
 for(const o of this.objs){o.g.position.z+=dz;const z=o.g.position.z;if(o.hit||Math.abs(z)>.9)continue;if(o.L-1!=p.lane)continue;
  if(o.t=='orb'){if(p.y<2.2){o.hit=1;this.orbs++;o.g.visible=false;this.fx.burst(V3(o.g.position.x,1,0),['#ff9ad8','#7ae8ff','#fff27a'],10,4,.1,{kind:'bas'});arp([76,83,88],NOW(),.05,{d:.2,type:'sine',v:.05,bus:sfx})}}
  else if(!p.inv&&(o.t=='col'||p.y<1.55)){o.hit=1;this.lives--;p.inv=1.6;this.fx.burst(V3(p.x,p.y,0),['#ffffff','#ff9ad8'],20,6,.14,{up:2});tone({f:mf(55),slide:mf(43),d:.5,type:'sine',v:.14,bus:sfx});if(this.lives<=0)over(this,'CONNECTION LOST')}}
 this.objs=this.objs.filter(o=>{if(o.g.position.z<12)return true;this.scene.remove(o.g);disposeObj(o.g);return false});for(const d of this.deco){d.position.z+=dz;if(d.position.z>14)d.position.z-=192}
 this.fl.offset.y=(this.fl.offset.y+dz/8)%1;this.gridT.offset.y=(this.gridT.offset.y+dz/4)%1},
draw(dt){const p=this.p;this.ball.position.set(p.x,p.y+Math.sin(T*3)*.06,0);this.ball.rotation.x-=this.speed*dt*.8;this.ball.visible=!(p.inv&&Math.floor(T*14)%2);this.shadowB.position.x=p.x;this.shadowB.scale.setScalar(1/(1+(p.y-.8)*.4));
 this.cam.position.set(p.x*.4,3.1,6.5);this.cam.lookAt(p.x*.2,1.4,-12);this.sunM.position.y=22+Math.sin(T*.2)*.5;this.fx.update(dt);const F="'VT323',monospace";this.fx.hud(this.cam,F);
 txt('ＳＣＯＲＥ '+this.score,24,40,`34px ${F}`,'#ffffff');txt('ｆｌｏｏｒ '+this.level+'   ｏｒｂｓ '+this.orbs,24,66,`24px ${F}`,'#fff2ff');hearts(W-120,34,this.lives,3,'#ffffff',26);
 txt('リサフランク420 / 現代のコンピュー',W-24,H-16,`20px ${F}`,'rgba(255,255,255,.7)','right')}
}));
