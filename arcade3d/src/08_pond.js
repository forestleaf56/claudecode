// ---------- 8. POINTILLIST POND 3D ----------
G[7]=(Object.assign(ORIG[7],{
post:`void main(){vec2 fc=gl_FragCoord.xy/u0.x;vec3 acc=vec3(.96,.93,.85);float cs=6.5;
 for(int k=0;k<3;k++){float fk=float(k);vec2 off=vec2(fk*2.3,fk*3.9);vec2 g=floor((fc+off)/cs);vec2 jit=vec2(h21(g+fk*7.1),h21(g*1.37+3.+fk))-.5;vec2 ctr=(g+.5+jit*.55)*cs-off;
  vec3 c=tx(ctr*u0.x/res);float hj=h21(g*2.3+fk*5.)-.5;c=clamp(c*1.1+vec3(hj*.16,hj*-.05,-hj*.12)*(1.+fk*.4),0.,1.);float d=length(fc-ctr);float r=cs*(.5+.12*fk);acc=mix(acc,c,smoothstep(r,r-1.3,d));}
 gl_FragColor=vec4(acc,1.);}`,
postU(U){U.u0.value.x=R3.dpr},
init(){const s=newScene(this,'#bfe0f0',42,.5,200);this.cam.position.set(0,-3.4,21);this.cam.lookAt(0,-3.6,0);lights(s,'#fff8e0','#2a5a9a',.7,'#fff0c0',.6,[5,12,8]);
 const wg=ctex('pondWater',4,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#6ab8d8');gr.addColorStop(.4,'#2a6aa8');gr.addColorStop(1,'#0e2a5a');g.fillStyle=gr;g.fillRect(0,0,w,h)});
 mesh(PLN(80,14),MT.bas('#ffffff',{map:wg}),s,0,-7,-6);const surf=mesh(PLN(80,12,40,6),MT.phong('#7ac8e8',{transparent:true,opacity:.55,shininess:90}),s,0,0,-1);surf.rotation.x=-Math.PI/2;this.surf=surf;
 const bed=mesh(PLN(80,10,30,4),MT.lam('#6a5a3a'),s,0,-14,-1);bed.rotation.x=-Math.PI/2;for(let i=0;i<26;i++){const w=mesh(CYL(.04,.06,rnd(1.5,5),5),MT.lam(pick(['#3a8a4a','#5aa85a','#2a6a3a'])),s,rnd(-20,20),-14,rnd(-5,0));w.geometry.translate(0,w.geometry.parameters.height/2,0);w.userData.ph=R()*6;w.userData.weed=1}
 for(let i=0;i<10;i++)mesh(SPH(rnd(.4,1.2),8,6),MT.lam(pick(['#8a7a6a','#a09080','#6a6a6a'])),s,rnd(-20,20),-14,rnd(-4,1)).scale.y=.6;
 const shore=mesh(BOX(80,1,10),MT.lam('#5aa84a'),s,0,.5,-14);for(let i=0;i<14;i++){const t=grp(s,rnd(-22,22),1,rnd(-18,-11));mesh(CYL(.2,.3,2.5,6),MT.lam('#7a5a3a'),t,0,1.2,0);mesh(SPH(rnd(1.2,2),12,8),MT.lam(pick(['#3a8a3a','#5aaa4a','#8ac860','#e8a040'])),t,0,3.2,0)}
 mesh(SPH(2,16,12),MT.bas('#fff4b0'),s,12,9,-30);
 const boat=this.boat=grp(s,0,0,0);mesh(CYL(1.1,.7,.7,16,false),MT.lam('#b85a3a'),boat,0,.15,0).scale.set(2,1,.8);const man=grp(boat,-.4,.5,0);mesh(CYL(.32,.4,1,10),MT.lam('#2a4a9a'),man,0,.5,0);mesh(SPH(.26,12,10),MT.lam('#f0c8a0'),man,0,1.25,0);
 const hat=mesh(CYL(.55,.55,.06,16),MT.lam('#f4e070'),man,0,1.45,0);mesh(CYL(.25,.28,.3,12),MT.lam('#f4e070'),man,0,1.6,0);const rod=mesh(CYL(.03,.05,3.2,6),MT.lam('#5a3a1a'),boat,.8,1.9,0);rod.rotation.z=-.7;this.tip=V3(2,3.2,0);
 this.line=new T3.Line(new T3.BufferGeometry().setFromPoints([V3(),V3()]),new T3.LineBasicMaterial({color:'#2a2a2a'}));s.add(this.line);
 this.hook=grp(s,2,-2,0);mesh(TOR(.15,.035,6,12,Math.PI*1.3),MT.lam('#c0c0c0'),this.hook,0,0,0);mesh(SPH(.14,10,8),MT.lam('#e8302a'),this.hook,0,.45,0);
 this.h={x:2,y:-2};this.fish=[];this.carry=null;this.lines=3;this.level=1;this.spawnT=0;this.inv=0;for(let i=0;i<6;i++)this.spawn(true)},
mkFish(kind){const g=new T3.Group(),C={pike:'#5a7a3a',jelly:'#e8a0e8'}[kind]||pick(['#ff8a3a','#ffd040','#e84a3a','#c0d0e0','#6ac86a']);
 if(kind=='jelly'){const b=mesh(new T3.SphereGeometry(.6,16,12,0,TAU,0,Math.PI/2),MT.phong(C,{transparent:true,opacity:.75,side:T3.DoubleSide,emissive:'#402040'}),g);for(let i=0;i<6;i++){const t=mesh(CYL(.03,.02,1.4,4),MT.lam('#f0c0f0'),g,Math.cos(i)*.35,-.7,Math.sin(i)*.35)}g.userData.r=.7;return g}
 const L=kind=='pike'?2.6:rnd(.9,1.4);const body=mesh(SPH(.5,16,12),MT.phong(C),g);body.scale.set(L,.7*(kind=='pike'?.6:1),.45);const tail=mesh(CONE(.4,.6,4),MT.phong(C),g,-L*.55,0,0);tail.rotation.z=Math.PI/2;tail.scale.set(1,1,.2);
 mesh(SPH(.08,8,6),MT.bas('#111'),g,L*.38,.12,.2);mesh(SPH(.08,8,6),MT.bas('#111'),g,L*.38,.12,-.2);const fin=mesh(CONE(.25,.5,3),MT.phong(C),g,0,.35,0);fin.scale.z=.2;if(kind=='pike')for(let i=0;i<4;i++)mesh(CONE(.05,.15,4),MT.bas('#fff'),g,L*.46,-.08,(i-1.5)*.06).rotation.z=Math.PI;
 g.userData.r=kind=='pike'?.6:.45*L;g.userData.tail=tail;return g},
spawn(any){const lv=this.level,r=R(),kind=r<Math.min(.22,.05+lv*.04)?'pike':r<Math.min(.35,.12+lv*.05)?'jelly':'fish';const g=this.mkFish(kind),dir=R()<.5?-1:1,y=kind=='jelly'?rnd(-11,-2):rnd(-12.5,-1);
 const x=any?rnd(-14,14):-dir*18;g.position.set(x,y,rnd(-2.5,1));this.scene.add(g);const depth=-y;this.fish.push({g,kind,dir,x,y,y0:y,sp:kind=='pike'?rnd(3,4.5+lv*.3):kind=='jelly'?rnd(.3,.6):rnd(1,2.2)+depth*.05,ph:R()*6,val:Math.round(5+depth*depth*.45),r:g.userData.r})},
loseLine(msg){this.lines--;this.inv=1.5;if(this.carry){this.carry.free=1;this.carry=null}this.fx.text(V3(this.h.x,this.h.y+1,0),msg,'#ffffff',28,1.2);tone({f:mf(48),slide:mf(36),d:.5,type:'triangle',v:.12,bus:sfx});if(this.lines<=0)over(this,'OUT OF LINE')},
update(dt){const t=mplane(this.cam,PLZ(0));if(t){const sp=14*dt;this.h.x+=clamp(t.x-this.h.x,-sp,sp);this.h.y+=clamp(clamp(t.y,-13.4,-.3)-this.h.y,-sp,sp)}this.h.x=clamp(this.h.x,-17,17);this.inv=Math.max(0,this.inv-dt);
 this.spawnT-=dt;if(this.spawnT<=0&&this.fish.length<9+this.level){this.spawn(false);this.spawnT=rnd(.6,1.6)}const hk=this.h;
 for(const f of this.fish){f.ph+=dt;if(f===this.carry){f.x=hk.x;f.y=hk.y-.6;continue}
  if(f.kind=='jelly'){f.x+=f.dir*f.sp*dt;f.y=f.y0+Math.sin(f.ph*.8)*1.2}else{f.x+=f.dir*f.sp*dt*(f.free?2.5:1);f.y=f.y0+Math.sin(f.ph*1.3)*.25}
  const d=Math.hypot(f.x-hk.x,f.y-hk.y);
  if(f.kind=='fish'&&!this.carry&&!f.free&&d<f.r+.3){this.carry=f;tone({f:mf(79),d:.15,type:'sine',v:.07,pl:1,bus:sfx});nz({f:1800,ft:'bandpass',d:.1,v:.06,bus:sfx})}
  if(f.kind=='jelly'&&!this.inv&&d<.9)this.loseLine('STUNG!');
  if(f.kind=='pike'&&!this.inv){if(this.carry&&Math.hypot(f.x-this.carry.x,f.y-this.carry.y)<1.3){const c=this.carry;this.carry=null;c.dead=1;this.fx.burst(V3(c.x,c.y,0),'#ff8a3a',12,3,.1,{g:1});this.fx.text(V3(c.x,c.y+1,0),'STOLEN!','#ffffff',26);tone({f:mf(40),d:.2,type:'sawtooth',lp:700,v:.08,bus:sfx})}
   const tp=this.tip,ld=psd(f.x,f.y,tp.x,0,hk.x,hk.y);if(ld<.5&&f.y<-.3)this.loseLine('LINE BITTEN!')}}
 if(this.carry&&hk.y>-.55){const c=this.carry,pts=c.val*(1+(this.level-1)*.25)|0;this.score+=pts;this.carry=null;c.dead=1;this.fx.burst(V3(hk.x,0,0),['#ffffff','#7ac8e8','#ffd86a'],16,5,.12,{up:4});this.fx.text(V3(hk.x,1.2,0),'+'+pts,'#fff8d0',30,1.2);
  arp([72,76,79,84],NOW(),.07,{d:.4,type:'triangle',v:.06,pl:1,bus:sfx});const lv=1+Math.floor(this.score/400);if(lv>this.level){this.level=lv;banner(this,'Afternoon '+lv,['','','the pike grow bold','jellyfish drift in','golden hour'][lv]||'the light softens')}}
 this.fish=this.fish.filter(f=>{if(!f.dead&&Math.abs(f.x)<20)return true;if(f===this.carry)return true;this.scene.remove(f.g);disposeObj(f.g);return false})},
draw(dt){const hk=this.h;this.hook.position.set(hk.x,hk.y,0);this.hook.visible=!(this.inv&&Math.floor(T*12)%2);this.boat.position.x=damp(this.boat.position.x,clamp(hk.x-2,-12,12),1.5,dt);this.boat.rotation.z=Math.sin(T*1.2)*.04;this.boat.position.y=Math.sin(T*1.5)*.08;
 const tip=this.tip.set(this.boat.position.x+2.2,3.1+this.boat.position.y,0);const pa=this.line.geometry.attributes.position;pa.setXYZ(0,tip.x,tip.y,0);pa.setXYZ(1,hk.x,hk.y+.55,0);pa.needsUpdate=true;
 for(const f of this.fish){f.g.position.set(f.x,f.y,f.g.position.z);if(f.kind!='jelly'){f.g.rotation.y=f.dir>0?0:Math.PI;if(f===this.carry){f.g.rotation.z=Math.sin(T*18)*.4+1.2*(f.dir>0?1:-1)}if(f.g.userData.tail)f.g.userData.tail.rotation.y=Math.sin(f.ph*10)*.5}else f.g.scale.y=1+Math.sin(f.ph*3)*.12}
 this.scene.traverse(o=>{if(o.userData.weed)o.rotation.z=Math.sin(T+o.userData.ph)*.15});const pa2=this.surf.geometry.attributes.position;for(let i=0;i<pa2.count;i++)pa2.setZ(i,Math.sin(pa2.getX(i)*.6+T*1.4)*.08+Math.cos(pa2.getY(i)*.9+T)*.06);pa2.needsUpdate=true;
 this.cam.position.x=damp(this.cam.position.x,hk.x*.2,2,dt);this.cam.lookAt(this.cam.position.x,-3.6,0);this.fx.update(dt);const F="'Playfair Display',serif";this.fx.hud(this.cam,'italic 700 '+F,'rgba(30,50,90,.7)');
 hudBox(14,12,280,66,'rgba(255,250,240,.82)','rgba(30,50,90,.5)',8);txt('Catch '+this.score,28,42,`700 24px ${F}`,'#1e325a');txt('afternoon '+this.level,28,66,`italic 17px ${F}`,'#3a5a8a');
 for(let i=0;i<3;i++){ctx.strokeStyle=i<this.lines?'#1e325a':'rgba(30,50,90,.25)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(220+i*24,52,8,0,Math.PI*1.4);ctx.stroke()}
 if(this.carry){const s=scr(V3(this.carry.x,this.carry.y-.9,0),this.cam);txt(this.carry.val+' pts — reel up!',s.x,s.y+24,`italic 18px ${F}`,'#fffaf0','center')}}
}));
