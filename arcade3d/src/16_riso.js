// ---------- 16. RISO RALLY 3D (two-ink risograph shader) ----------
G[15]=(Object.assign(ORIG[15],{
post:`float ht(float d,vec2 fc,float ang,float sz){vec2 p=rot2(ang)*fc/sz;vec2 f=fract(p)-.5;float r=sqrt(clamp(d,0.,1.))*.74;return smoothstep(r+.07,r-.07,length(f));}
void main(){vec2 fc=gl_FragCoord.xy/u0.x;vec3 c=tx(vUv),cb=tx(vUv+vec2(2.5,-1.5)*u0.x/res);float dp=clamp((1.-c.g-.06)*1.15,0.,1.),db=clamp((1.-cb.r-.06)*1.15,0.,1.);
 float ip=ht(dp,fc,.26,4.5),ib=ht(db,fc,1.31,4.5);vec3 paper=vec3(.965,.945,.905)*(1.-h21(floor(fc))*.06);ip*=.86+.14*h21(floor(fc/3.));ib*=.86+.14*h21(floor(fc/3.)+9.);
 vec3 col=paper*mix(vec3(1.),vec3(1.,.282,.69),ip)*mix(vec3(1.),vec3(0.,.47,.75),ib);gl_FragColor=vec4(col,1.);}`,
postU(U){U.u0.value.x=R3.dpr},
init(){const s=newScene(this,'#ffffff',38,.5,120);this.cam.position.set(0,17,11);this.cam.lookAt(0,0,.6);lights(s,'#ffffff','#c0c0c0',.6,'#ffffff',.5,[-4,14,6],12);
 const tb=mesh(BOX(19,.4,10.4),MT.lam('#e0fff0'),s,0,-.2,0);tb.receiveShadow=true;for(const[x,z,w,d]of[[0,5.1,19,.12],[0,-5.1,19,.12],[0,0,.08,10.2],[-9.45,0,.12,10.2],[9.45,0,.12,10.2]])mesh(BOX(w,.42,d),MT.lam('#ff2020'),s,x,-.19,z);
 const net=mesh(BOX(.1,.7,10.6),MT.lam('#00ffff',{transparent:true,opacity:.85}),s,0,.35,0);mesh(BOX(.12,.06,10.8),MT.lam('#000000'),s,0,.72,0);
 for(const sx of[-1,1])for(const sz of[-1,1])mesh(CYL(.2,.2,4,8),MT.lam('#00ffff'),s,sx*8.5,-2.4,sz*4.5);const fl=mesh(PLN(80,60),MT.lam('#ffffff'),s,0,-4.4,0);fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;
 for(let i=0;i<9;i++){const b=mesh(i%2?SPH(1.4,16,12):BOX(2,2,2),MT.lam(pick(['#ff40a0','#00ffff','#ff8080','#80ffff'])),s,rnd(-20,20),-3.4,rnd(-14,-8));b.rotation.y=R()*3}
 this.pp=mesh(BOX(.4,.5,2.4),MT.lam('#ff1060'),s,-8.6,.25,0);this.rp=mesh(BOX(.4,.5,2.4),MT.lam('#00e0ff'),s,8.6,.25,0);shad(this.pp);shad(this.rp);
 const bot=this.bot=grp(s,10.6,0,0);const bm=MT.lam('#00d0ff');mesh(BOX(1,1.6,1.4),bm,bot,0,.6,0);mesh(BOX(.9,.8,1),bm,bot,0,1.9,0);mesh(BOX(.08,.3,.6),MT.lam('#000'),bot,-.46,2,0);mesh(CYL(.04,.04,.6,6),bm,bot,0,2.6,0);mesh(SPH(.12,8,6),MT.lam('#ff2080'),bot,0,2.95,0);shad(bot);
 this.ball=mesh(SPH(.28,16,12),MT.lam('#202020'),s,0,.3,0);this.ball.castShadow=true;this.level=1;this.pz=0;this.rz=0;this.ps=0;this.rs=0;this.serve(1)},
serve(dir){this.b={x:0,z:rnd(-2,2),vx:dir*7.5*(1+(this.level-1)*.08),vz:rnd(-3,3),h:0};this.wait=1;this.speed=Math.hypot(this.b.vx,this.b.vz)},
update(dt){const t=mplane(this.cam,PLY(.3));if(t&&(M.mt>T-1||M.down))this.pz=clamp(t.z,-4.1,4.1);const kz=ay();if(kz)this.pz=clamp(this.pz+kz*9*dt,-4.1,4.1);
 const lv=this.level,rsp=4.2+lv*1.1,b=this.b;let target=b.vx>0?b.z+b.vz*Math.max(0,(8.4-b.x)/Math.max(1,b.vx))*(lv>2?1:.6):0;while(Math.abs(target)>4.7)target=Math.sign(target)*9.4-target;target+=Math.sin(T*1.3)*Math.max(.2,1.4-lv*.2);
 this.rz+=clamp(target-this.rz,-rsp*dt,rsp*dt);this.rz=clamp(this.rz,-4.1,4.1);if(this.wait>0){this.wait-=dt;return}
 b.x+=b.vx*dt;b.z+=b.vz*dt;if(Math.abs(b.z)>4.85){b.z=Math.sign(b.z)*4.85;b.vz*=-1;tone({f:mf(67),d:.05,type:'triangle',v:.05,bus:sfx})}
 const hit=(px,pz,sgn)=>{if((sgn<0?b.x<=px+.45&&b.x>px-.5:b.x>=px-.45&&b.x<px+.5)&&Math.abs(b.z-pz)<1.45&&Math.sign(b.vx)==sgn){const off=(b.z-pz)/1.45;this.speed=Math.min(22,this.speed+.55);const a=off*1.0;b.vx=-sgn*Math.cos(a)*this.speed;b.vz=Math.sin(a)*this.speed;b.x=px-sgn*.46;
   tone({f:mf(sgn<0?72:67),d:.08,type:'sine',v:.12,pl:1,bus:sfx});nz({f:4000,ft:'bandpass',d:.03,v:.1,bus:sfx});this.fx.burst(V3(b.x,.4,b.z),sgn<0?'#ff1060':'#00e0ff',6,3,.08,{g:3});return true}};
 hit(-8.6,this.pz,-1);hit(8.6,this.rz,1);
 if(b.x<-10){this.rs++;tone({f:mf(55),slide:mf(48),d:.3,type:'triangle',v:.1,bus:sfx});this.fx.text(V3(-6,1.5,0),'robot scores','#0078bf',26);if(this.rs>=5){over(this,'MATCH LOST');return}this.serve(1)}
 if(b.x>10){this.ps++;const pts=50*lv;this.score+=pts;this.fx.text(V3(6,1.5,0),'+'+pts,'#ff48b0',30);arp([72,76,79],NOW(),.06,{d:.2,type:'triangle',v:.07,bus:sfx});
  if(this.ps>=5){const bonus=300*lv;this.score+=bonus;this.level++;this.ps=this.rs=0;banner(this,'Match '+this.level,'match won +'+bonus+' · the robot sharpens up');}this.serve(-1)}},
draw(dt){const b=this.b;this.pp.position.z=damp(this.pp.position.z,this.pz,20,dt);this.rp.position.z=this.rz;this.bot.position.z=this.rz*.8;this.bot.rotation.y=Math.sin(T*3)*.1;
 const hop=Math.abs(Math.sin(b.x*.55))*1.1;this.ball.position.set(b.x,.3+(this.wait>0?.6+Math.sin(T*6)*.2:hop),b.z);this.cam.position.set(Math.sin(T*.2)*.6,17,11);this.cam.lookAt(0,0,.6);
 this.fx.update(dt);const F="'Space Grotesk',sans-serif";this.fx.hud(this.cam,'700 '+F,'rgba(246,241,231,.9)');
 txt(String(this.ps),W/2-70,70,`700 60px ${F}`,'#ff48b0','center');txt('—',W/2,64,`700 40px ${F}`,'#0a3a8a','center');txt(String(this.rs),W/2+70,70,`700 60px ${F}`,'#0078bf','center');
 txt('Score '+this.score,24,40,`700 22px ${F}`,'#0a3a8a');txt('Match '+this.level+' · first to 5',24,64,`500 17px ${F}`,'#0a3a8a')}
}));
