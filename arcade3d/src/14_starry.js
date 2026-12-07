// ---------- 14. STARRY SWIRL 3D ----------
const glowTex=()=>ctex('glow',128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)});
const starrySky=()=>ctex('starrySky',1024,512,(g,w,h)=>{g.fillStyle='#1a3478';g.fillRect(0,0,w,h);const sw=[[w*.35,h*.35,120],[w*.62,h*.4,90],[w*.15,h*.22,70],[w*.82,h*.18,60]];
 const flow=(x,y)=>{let a=-.15;for(const[cx,cy,r]of sw){const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy);if(d<r*1.8){a=Math.atan2(dy,dx)+Math.PI/2+(d/r)*.3}}return a};
 const C=['#2a5ab8','#1a3a8a','#4a7ad8','#7aa8e8','#f4d23a','#e8e0a0','#2a4aa0','#5a8ad0'];g.lineCap='round';
 for(let i=0;i<9000;i++){const x=R()*w,y=R()*h,a=flow(x,y),l=rnd(8,22);let c=pick(C);const near=sw.some(([cx,cy,r])=>Math.abs(Math.hypot(x-cx,y-cy)-r*.6)<12);if(near&&R()<.6)c=pick(['#f4d23a','#e8e0a0','#ffffff']);
  g.strokeStyle=c;g.lineWidth=rnd(2.5,5);g.globalAlpha=rnd(.6,1);g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
 g.globalAlpha=1;for(const[x,y,r]of[[w*.88,h*.16,34]]){for(let k=6;k>0;k--){g.strokeStyle=k%2?'#f4d23a':'#ffe880';g.lineWidth=5;g.beginPath();g.arc(x,y,r*.5+k*7,0,TAU);g.stroke()}g.fillStyle='#ffd040';g.beginPath();g.arc(x,y,r*.55,0,TAU);g.fill()}
 for(let i=0;i<10;i++){const x=rnd(40,w-40),y=rnd(30,h*.5);for(let k=4;k>0;k--){g.strokeStyle=k%2?'#f4d23a':'#ffffff';g.lineWidth=3;g.beginPath();g.arc(x,y,4+k*5,0,TAU);g.stroke()}}});
G[13]=(Object.assign(ORIG[13],{
post:`void main(){vec2 px=1.7*u0.x/res;vec3 best=vec3(0.);float bs=1e9;for(int q=0;q<4;q++){vec2 o=vec2(q==0||q==2?-1.:1.,q<2?-1.:1.);vec3 s=vec3(0.),s2=vec3(0.);
 for(int i=0;i<3;i++)for(int j=0;j<3;j++){vec3 c=tx(vUv+vec2(float(i),float(j))*o*px);s+=c;s2+=c*c;}s/=9.;s2=s2/9.-s*s;float v=s2.r+s2.g+s2.b;if(v<bs){bs=v;best=s;}}
 vec2 fc=gl_FragCoord.xy/u0.x;float a=h21(floor(fc/7.))*6.28;float st=sin(dot(fc,vec2(cos(a),sin(a)))*1.1)*.035;vec3 col=best+st;float l=lum(col);col=mix(vec3(l),col,1.25);gl_FragColor=vec4(col,1.);}`,
postU(U){U.u0.value.x=R3.dpr},
init(){const s=newScene(this,'#1a3478',45,.5,150);this.cam.position.set(0,0,19);s.add(new T3.AmbientLight('#8aa0e0',.55));const d=new T3.DirectionalLight('#ffe8a0',.35);d.position.set(5,8,10);s.add(d);
 mesh(PLN(80,40),MT.bas('#ffffff',{map:starrySky()}),s,0,3,-12);
 const hill=mesh(SPH(30,32,16),MT.lam('#2a4a3a'),s,4,-36,-6);hill.scale.y=.9;mesh(SPH(25,32,16),MT.lam('#1a3a4a'),s,-18,-31,-9);
 this.win=[];for(let i=0;i<14;i++){const h=grp(s,rnd(-16,16),-7.4,rnd(-4,-1)),w=rnd(.8,1.6),hh=rnd(.8,1.4);mesh(BOX(w,hh,.9),MT.lam(pick(['#3a4a6a','#4a5a7a','#2a3a5a'])),h,0,hh/2,0);const rf=mesh(CONE(w*.8,.7,4),MT.lam('#2a2a4a'),h,0,hh+.35,0);rf.rotation.y=Math.PI/4;
  const wi=mesh(PLN(.22,.25),MT.bas('#ffd040'),h,rnd(-w/4,w/4),hh*.5,.46);this.win.push(wi)}
 const church=grp(s,3,-7.4,-2);mesh(BOX(1.4,2.4,1),MT.lam('#3a4a6a'),church,0,1.2,0);mesh(CONE(.5,3,6),MT.lam('#2a2a4a'),church,0,3.9,0);
 this.cyp=grp(s,-11,-8,2);for(let i=0;i<9;i++){const c=mesh(CONE(1.3-i*.1,2.6,7),MT.lam(i%2?'#1a3a2a':'#2a4a2a'),this.cyp,Math.sin(i)*.2,1.3+i*1.4,0);c.scale.z=.7;c.rotation.y=i}
 this.ff=grp(s);mesh(SPH(.3,14,10),MT.bas('#fffbe0'),this.ff);this.halo=new T3.Sprite(new T3.SpriteMaterial({map:glowTex(),color:'#ffe060',blending:T3.AdditiveBlending,depthWrite:false,transparent:true}));this.ff.add(this.halo);
 this.wings=[mesh(PLN(.35,.18),MT.bas('#ffffff',{transparent:true,opacity:.6,side:T3.DoubleSide}),this.ff,-.15,.1,0),mesh(PLN(.35,.18),MT.bas('#ffffff',{transparent:true,opacity:.6,side:T3.DoubleSide}),this.ff,.15,.1,0)];
 this.light=new T3.PointLight('#ffe880',2,7);this.ff.add(this.light);
 this.sw=[];for(let i=0;i<4;i++)this.addSwirl(i);this.stars=[];for(let i=0;i<5;i++)this.addStar();this.crows=[];
 this.p={x:0,y:0,vx:0,vy:0};this.glow=1;this.got=0;this.level=1;this.inv=0;this.crowT=4},
addSwirl(i){const x=[-8,0,8,-3][i]+rnd(-2,2),y=[2,-2,3,4][i]+rnd(-1,1),r=rnd(2.6,3.8),g=grp(this.scene,x,y,-1),dir=R()<.5?1:-1;
 for(let k=0;k<3;k++){const pts=[];for(let q=0;q<=80;q++){const a=q/80*TAU*2.2+k*2.1,rr=.3+q/80*r;pts.push(V3(Math.cos(a)*rr,Math.sin(a)*rr*dir,Math.sin(q*.3)*.15))}
  mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts),160,.08-k*.02,5),MT.lam(['#9ac0f0','#4a7ad8','#e8e0a0'][k],{emissive:['#203050','#102040','#302a10'][k],transparent:true,opacity:.8}),g)}
 this.sw.push({x,y,r,g,dir,str:rnd(2.5,3.6)})},
addStar(){const g=grp(this.scene,rnd(-13,13),rnd(-5,6.5),0);mesh(extr(starShape(.55,.24),.14,.04),MT.bas('#fff070'),g);const h=new T3.Sprite(new T3.SpriteMaterial({map:glowTex(),color:'#ffd040',blending:T3.AdditiveBlending,depthWrite:false,transparent:true}));h.scale.setScalar(2.6);g.add(h);this.stars.push({g,ph:R()*6})},
addCrow(){const dir=R()<.5?1:-1,g=grp(this.scene,-dir*16,rnd(-5,6),.3),m=MT.lam('#101018');mesh(SPH(.28,10,8),m,g).scale.set(1.6,.8,.8);mesh(SPH(.16,8,6),m,g,.38*dir,.08,0);const bk=mesh(CONE(.06,.22,6),MT.lam('#4a4a30'),g,.58*dir,.05,0);bk.rotation.z=-dir*Math.PI/2;
 const wl=[mesh(PLN(.9,.32),MT.lam('#101018',{side:T3.DoubleSide}),g,0,.1,.35),mesh(PLN(.9,.32),MT.lam('#101018',{side:T3.DoubleSide}),g,0,.1,-.35)];wl.forEach(w=>w.rotation.x=Math.PI/2);this.crows.push({g,dir,sp:rnd(3,4.5)+this.level*.3,ph:R()*6,wl})},
update(dt){const p=this.p,a=ax(),b=-ay();p.vx+=a*11*dt;p.vy+=b*11*dt;for(const s of this.sw){const dx=p.x-s.x,dy=p.y-s.y,d=Math.hypot(dx,dy);if(d<s.r&&d>.1){const f=s.str*(1-d/s.r)*dt;p.vx+=(-dy/d)*f*s.dir;p.vy+=(dx/d)*f*s.dir}}
 p.vx*=Math.pow(.25,dt);p.vy*=Math.pow(.25,dt);const v=Math.hypot(p.vx,p.vy);if(v>6.5){p.vx*=6.5/v;p.vy*=6.5/v}p.x=clamp(p.x+p.vx*dt,-14,14);p.y=clamp(p.y+p.vy*dt,-6.4,7);
 this.glow-=dt*(.055+this.level*.008);this.inv=Math.max(0,this.inv-dt);
 for(const s of this.stars){s.ph+=dt;const sp=s.g.position;if(Math.hypot(sp.x-p.x,sp.y-p.y)<.7){this.got++;this.glow=Math.min(1,this.glow+.22);const pts=10*this.level;this.score+=pts;this.fx.burst(sp.clone(),['#fff4a0','#f4d23a','#ffffff'],12,3,.08,{kind:'glow',g:0,drag:2});this.fx.text(sp.clone().add(V3(0,.6,0)),'+'+pts,'#fff4c0',24);
  arp([pick([79,81,84,86,88])],NOW(),.1,{d:.8,type:'sine',v:.07,pl:1,bus:sfx});sp.set(rnd(-13,13),rnd(-5,6.5),0);if(this.got%15==0){this.level++;banner(this,'Night '+this.level,['','','the crows gather','your glow fades faster','a windy sky'][this.level]||'deeper into the night')}}}
 this.crowT-=dt;if(this.crowT<=0){this.addCrow();this.crowT=Math.max(1.2,5-this.level*.5)*rnd(.6,1.3)}
 for(const c of this.crows){c.ph+=dt;c.g.position.x+=c.dir*c.sp*dt;c.g.position.y+=Math.sin(c.ph*3)*dt;if(!this.inv&&Math.hypot(c.g.position.x-p.x,c.g.position.y-p.y)<.7){this.glow-=.3;this.inv=1.2;this.fx.burst(V3(p.x,p.y,0),'#101018',10,3,.1,{shape:'tet',g:2});tone({f:mf(50),slide:mf(40),d:.4,type:'sawtooth',lp:600,v:.1,bus:sfx})}}
 this.crows=this.crows.filter(c=>{if(Math.abs(c.g.position.x)<18)return true;this.scene.remove(c.g);disposeObj(c.g);return false});
 if(this.glow<=0){this.glow=0;over(this,'THE LIGHT FADES')}},
draw(dt){const p=this.p,gl=Math.max(.05,this.glow);this.ff.position.set(p.x,p.y,0);this.halo.scale.setScalar(2+gl*3.4+Math.sin(T*8)*.15);if(R()<.5)this.fx.burst(V3(p.x,p.y,.1),['#fff4a0','#ffd040'],1,.6,.06,{kind:'glow',g:-.5,life:.8});this.halo.material.opacity=.4+gl*.6;this.light.intensity=.5+gl*2.5;this.ff.visible=!(this.inv&&Math.floor(T*14)%2);
 this.wings.forEach((w,i)=>w.rotation.y=(i?1:-1)*(.5+Math.sin(T*40)*.5));for(const s of this.sw)s.g.rotation.z-=dt*.5*s.dir;for(const s of this.stars){s.g.rotation.y+=dt*2;s.g.scale.setScalar(1+Math.sin(s.ph*4)*.1)}
 for(const c of this.crows){c.wl.forEach((w,i)=>w.rotation.x=Math.PI/2+(i?-1:1)*Math.sin(c.ph*12)*.8)}for(const w of this.win)w.material.color.setScalar(.8+Math.sin(T*3+w.id)*.2).multiply(C3('#ffd040'));
 this.cam.position.set(p.x*.15,p.y*.12,19);this.cam.lookAt(p.x*.1,p.y*.08,0);this.cyp.rotation.z=Math.sin(T*.8)*.03;this.fx.update(dt);const F="'Kaushan Script',cursive";this.fx.hud(this.cam,F,'rgba(15,30,80,.7)');
 txt('Stars '+this.score,24,42,`28px ${F}`,'#fff4c0');txt('Night '+this.level,24,70,`20px ${F}`,'#f4d23a');const gw=Math.min(300,W*.25);ctx.fillStyle='rgba(15,30,80,.6)';rr(ctx,W-gw-30,24,gw+12,26,13);ctx.fill();
 const gr=ctx.createLinearGradient(W-gw-24,0,W-30,0);gr.addColorStop(0,'#f4a020');gr.addColorStop(1,'#fff8c0');ctx.fillStyle=gr;rr(ctx,W-gw-24,30,gw*this.glow,14,7);ctx.fill();txt('glow',W-gw-30,72,`18px ${F}`,'#fff4c0')}
}));
