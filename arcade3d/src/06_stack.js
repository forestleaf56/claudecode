// ---------- 6. BAUHAUS STACK 3D ----------
G[5]=(Object.assign(ORIG[5],{
init(){const s=newScene(this,'#efe8d8',32,.5,300);this.sun=lights(s,'#fffaf0','#8a8070',.5,'#ffffff',.55,[10,20,6],12);
 const ground=mesh(new T3.CircleGeometry(40,64),MT.lam('#e6dcc6'),s,0,-.01,0);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
 const ring=mesh(new T3.RingGeometry(6,6.5,64),MT.bas('#111'),s,0,0,0);ring.rotation.x=-Math.PI/2;
 // Bauhaus sculpture garden
 this.deco=grp(s);const d=this.deco;mesh(SPH(4,40,30),MT.lam('#d8322a'),d,-14,4,-16);const bar=mesh(BOX(1,26,1),MT.lam('#111'),d,12,13,-14);bar.rotation.z=.12;
 mesh(CONE(3,6,4),MT.lam('#f2c12e'),d,16,3,-6).rotation.y=.6;const tor=mesh(TOR(4,.8,16,48,Math.PI),MT.lam('#1f4fa0'),d,-10,0,8);tor.rotation.y=.8;
 mesh(BOX(10,1,1),MT.lam('#111'),d,-15,10,-10).rotation.z=-.4;mesh(CYL(2,2,1,40),MT.lam('#f2c12e'),d,6,.5,-18);shad(d,true,true);
 this.COL=['#d8322a','#f2c12e','#1f4fa0','#111111','#f4f0e6'];this.H=.55;
 this.stack=[];const base=mesh(BOX(4,4,4),MT.lam('#1f4fa0'),s,0,-2+this.H*0,0);shad(base);this.stack.push({x:0,z:0,w:4,d:4,y:0,m:base});base.position.y=-2;
 this.top={x:0,z:0,w:4,d:4,y:0};this.falls=[];this.streak=0;this.camY=0;this.level=1;this.spawn()},
spawn(){const n=this.stack.length,t=this.top,ax=n%2?'x':'z',col=this.COL[n%5],m=mesh(BOX(t.w,this.H,t.d),MT.lam(col),this.scene);shad(m);
 this.mv={ax,x:ax=='x'?-7:t.x,z:ax=='z'?-7:t.z,w:t.w,d:t.d,y:t.y+this.H/2,m,dir:1,sp:Math.min(11,4.2+n*.1)};m.position.set(this.mv.x,this.mv.y,this.mv.z)},
drop(){const mv=this.mv,t=this.top,ax=mv.ax,size=ax=='x'?t.w:t.d,off=ax=='x'?mv.x-t.x:mv.z-t.z,ov=size-Math.abs(off);
 if(ov<=0){this.falls.push({m:mv.m,v:V3(ax=='x'?mv.dir*2:0,0,ax=='z'?mv.dir*2:0),r:V3(ax=='z'?mv.dir*2:0,0,ax=='x'?-mv.dir*2:0)});this.mv=null;
  tone({f:mf(48),slide:mf(36),d:.6,type:'triangle',v:.12,bus:sfx});over(this,'TOPPLED');return}
 const n=this.stack.length;let perfect=Math.abs(off)<.12;let nw=ax=='x'?ov:mv.w,nd=ax=='z'?ov:mv.d,nx=ax=='x'?t.x+off/2:t.x,zz=ax=='z'?t.z+off/2:t.z;
 if(perfect){nw=t.w;nd=t.d;nx=t.x;zz=t.z;this.streak++;
  if(this.streak>=3){this.streak=0;if(ax=='x')nw=Math.min(4,nw+.35);else nd=Math.min(4,nd+.35);this.fx.text(V3(nx,mv.y+.8,zz),'WIDER!','#d8322a',30,1.2)}else this.fx.text(V3(nx,mv.y+.8,zz),'PERFECT','#111',26,1)
  this.fx.burst(V3(nx,mv.y,zz),this.COL,14,4,.12,{up:3,shape:'box'});[0,4,7,12].slice(0,1+this.streak).forEach((k,i)=>tone({t:NOW()+i*.06,f:mf(74+k),d:.4,type:'sine',v:.08,pl:1,bus:sfx}))}
 else{this.streak=0;const cutW=ax=='x'?Math.abs(off):mv.w,cutD=ax=='z'?Math.abs(off):mv.d,s=Math.sign(off),cx=ax=='x'?nx+s*(ov/2+cutW/2):nx,cz=ax=='z'?zz+s*(ov/2+cutD/2):zz;
  const c=mesh(BOX(cutW,this.H,cutD),mv.m.material,this.scene,cx,mv.y,cz);shad(c);this.falls.push({m:c,v:V3(ax=='x'?s*1.5:0,0,ax=='z'?s*1.5:0),r:V3(ax=='z'?s*2.5:0,0,ax=='x'?-s*2.5:0)});
  tone({f:mf(62+(n%7)),d:.25,type:'sine',v:.1,pl:1,bus:sfx});nz({f:3000,ft:'bandpass',q:3,d:.05,v:.1,bus:sfx})}
 mv.m.geometry.dispose();mv.m.geometry=BOX(nw,this.H,nd);mv.m.position.set(nx,mv.y,zz);this.stack.push({x:nx,z:zz,w:nw,d:nd,y:mv.y,m:mv.m});
 this.top={x:nx,z:zz,w:nw,d:nd,y:mv.y+this.H/2};this.score=this.stack.length-1;this.level=this.score;
 if(this.score%10==0)banner(this,'Storey '+this.score,['','','keep it steady','the pace picks up','into the clouds'][Math.min(4,this.score/10)]||'onwards and upwards');this.spawn()},
update(dt){const mv=this.mv;if(!mv)return;const k=mv.ax;mv[k]+=mv.dir*mv.sp*dt;if(mv[k]>7){mv[k]=7;mv.dir=-1}if(mv[k]<-7){mv[k]=-7;mv.dir=1}mv.m.position.set(mv.x,mv.y,mv.z);
 if(P('space','enter')||M.click)this.drop()},
draw(dt){for(const f of this.falls){f.v.y-=18*dt;f.m.position.addScaledVector(f.v,dt);f.m.rotation.x+=f.r.x*dt;f.m.rotation.z+=f.r.z*dt}
 this.falls=this.falls.filter(f=>{if(f.m.position.y>this.top.y-40)return true;this.scene.remove(f.m);f.m.geometry.dispose();return false});
 const ty=this.top.y;this.camY=damp(this.camY,ty,4,dt);const zoom=this.over?Math.min(1,this.overT)*Math.max(0,this.score*.25):0,cy=this.camY-zoom*.5;
 this.cam.position.set(14+zoom,cy+11+zoom,14+zoom);this.cam.lookAt(0,cy-1.2-zoom*.4,0);this.sun.position.set(10,cy+20,6);this.sun.target.position.set(0,cy,0);
 this.deco.rotation.y=Math.sin(T*.1)*.1;this.fx.update(dt);const F="'Josefin Sans',sans-serif";this.fx.hud(this.cam,'700 '+F,'rgba(239,232,216,.9)');
 txt(String(this.score),W/2,70,`700 64px ${F}`,'#111','center');ctx.fillStyle='#d8322a';ctx.beginPath();ctx.arc(W/2-80,52,10,0,TAU);ctx.fill();ctx.fillStyle='#1f4fa0';ctx.fillRect(W/2+70,42,20,20);
 for(let i=0;i<3;i++){ctx.fillStyle=i<this.streak?'#f2c12e':'rgba(0,0,0,.15)';ctx.beginPath();ctx.moveTo(W/2-24+i*20,96);ctx.lineTo(W/2-16+i*20,82);ctx.lineTo(W/2-8+i*20,96);ctx.fill()}}
}));
