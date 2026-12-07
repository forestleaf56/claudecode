// ---------- 3. BLUEPRINT LANDER 3D ----------
G[2]=(Object.assign(ORIG[2],{
init(){const s=newScene(this,'#1f4f8f',45,.5,300);s.fog=new T3.Fog('#1f4f8f',40,110);this.level=1;this.fuel=100;this.newSheet(true)},
newSheet(first){const s=this.scene;if(this.world){s.remove(this.world);disposeObj(this.world)}const w=this.world=grp(s);const L=this.level,N=97,X0=-24,DX=.5;
 // terrain profile with pads
 const h=[];let y=rnd(2,6);for(let i=0;i<N;i++){y+=rnd(-1,1)*(.8+L*.08);y=clamp(y,.5,9);h.push(y)}for(let k=0;k<3;k++)for(let i=1;i<N-1;i++)h[i]=(h[i-1]+h[i]*2+h[i+1])/4;
 this.pads=[];const nP=L<3?3:2,used=[];for(let p=0;p<nP;p++){let wd=[10,7,5,4][Math.min(3,ri(0,1)+Math.floor(L/3))]-p*1,i0;for(let tries=0;tries<50;tries++){i0=ri(4,N-wd-4);if(!used.some(u=>Math.abs(u-i0)<wd+6))break}used.push(i0);
  const py=h[i0];for(let i=i0;i<=i0+wd;i++)h[i]=py;const mult=wd>=9?2:wd>=6?3:wd>=4?4:5;this.pads.push({x0:X0+i0*DX,x1:X0+(i0+wd)*DX,y:py,mult})}
 this.h=h;this.X0=X0;this.DX=DX;
 const zs=[-6,-4,-2,0,1.2,2.4],geo=new T3.BufferGeometry(),pos=[],idx=[];for(let j=0;j<zs.length;j++)for(let i=0;i<N;i++){const z=zs[j],f=Math.abs(z)/6,yy=h[i]*(1-f*.35)+(z<0?Math.sin(i*.7+j)*f*1.6:0)+(z>0?-z*.8:0);pos.push(X0+i*DX,yy,z)}
 for(let j=0;j<zs.length-1;j++)for(let i=0;i<N-1;i++){const a=j*N+i,b=a+1,c=a+N,d=c+1;idx.push(a,c,b,b,c,d)}geo.setIndex(idx);geo.setAttribute('position',new T3.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
 mesh(geo,MT.lam('#2a64a8',{polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}),w);w.add(new T3.LineSegments(new T3.WireframeGeometry(geo),MT.bas('#cfe6ff',{transparent:true,opacity:.28})));
 const front=[];for(let i=0;i<N;i++)front.push(V3(X0+i*DX,h[i],0));w.add(new T3.Line(new T3.BufferGeometry().setFromPoints(front),new T3.LineBasicMaterial({color:'#ffffff'})));
 for(const p of this.pads){const pg=mesh(BOX(p.x1-p.x0,.25,2),MT.bas('#eaf4ff',{transparent:true,opacity:.18}),w,(p.x0+p.x1)/2,p.y+.12,0);{const el=new T3.LineSegments(new T3.EdgesGeometry(pg.geometry),new T3.LineBasicMaterial({color:'#ffffff'}));el.position.copy(pg.position);w.add(el)}
  for(const sx of[p.x0,p.x1]){const l=mesh(CYL(.05,.05,1.2,6),MT.bas('#ffd86a'),w,sx,p.y+.6,0);mesh(SPH(.14,8,6),MT.bas('#ffd86a'),l,0,.65,0)}}
 const grid=new T3.GridHelper(200,100,'#9fc4ee','#5d8cc8');grid.rotation.x=Math.PI/2;grid.position.set(0,10,-30);grid.material.transparent=true;grid.material.opacity=.35;w.add(grid);
 const floor=new T3.GridHelper(200,100,'#7fa8dd','#4b7cbf');floor.position.y=-3;floor.material.transparent=true;floor.material.opacity=.3;w.add(floor);
 // lander (white technical drawing)
 const lg=this.lg=grp(w),E=(geo,x=0,y=0,z=0,r)=>{const m=mesh(geo,MT.bas('#2c68b0',{transparent:true,opacity:.55}),lg,x,y,z);if(r)m.rotation.set(...r);const e=new T3.LineSegments(new T3.EdgesGeometry(geo,20),new T3.LineBasicMaterial({color:'#ffffff'}));m.add(e);return m};
 E(CYL(.55,.7,.7,8),0,.15,0);E(new T3.SphereGeometry(.42,8,6,0,TAU,0,Math.PI/2),0,.5,0);E(CYL(.2,.38,.35,8),0,-.37,0);for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4,lx=Math.cos(a),lz=Math.sin(a);E(CYL(.04,.04,.9,4),lx*.68,-.35,lz*.68,[lz*.5,0,-lx*.5]);E(CYL(.16,.16,.05,6),lx*.9,-.78,lz*.9)}
 E(CYL(.02,.02,.6,4),.25,.95,0);this.flame=mesh(CONE(.25,1,10),MT.bas('#ffd86a',{transparent:true,opacity:.85,blending:T3.AdditiveBlending}),lg,0,-1.05,0);this.flame.rotation.x=Math.PI;
 this.p={x:rnd(-18,-8)*(R()<.5?-1:1),y:17,vx:0,vy:0,a:0,dead:false,landed:0};this.p.vx=-Math.sign(this.p.x)*rnd(1.5,3);this.wind=(this.level-1)*.18*(R()<.5?-1:1);this.camD=30;this.thr=0;if(!first)this.fuel=Math.min(100,this.fuel+40)},
ground(x){const f=(x-this.X0)/this.DX,i=clamp(Math.floor(f),0,this.h.length-2),t=clamp(f-i,0,1);return lerp(this.h[i],this.h[i+1],t)},
update(dt){const p=this.p;if(p.landed){p.landed+=dt;if(p.landed>2.2){this.level++;banner(this,'Sheet '+this.level,['','','a stiff breeze','narrower pads','gusty'][this.level]||'tougher terrain');this.newSheet(false)}return}
 const a=ax();p.a=clamp(p.a+a*2.4*dt,-1.5,1.5);const th=(K('arrowup','w','space')&&this.fuel>0);this.thr=th?1:0;
 if(th){this.fuel=Math.max(0,this.fuel-11*dt);p.vx+=Math.sin(-p.a)*5.4*dt;p.vy+=Math.cos(p.a)*5.4*dt;if(R()<.6)this.fx.burst(V3(p.x+Math.sin(p.a)*.9,p.y-Math.cos(p.a)*.9,0),'#eaf4ff',1,2,.08,{g:-1,shape:'box',kind:'bas',life:.6});
  if(!this._thS||NOW()>this._thS){this._thS=NOW()+.07;nz({f:500,ft:'lowpass',d:.08,v:.06,bus:sfx})}}
 const gust=this.wind*(1+Math.sin(T*.7)*.6);p.vy-=2.3*dt;p.vx+=gust*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.x<-23.5){p.x=-23.5;p.vx=Math.abs(p.vx)*.5}if(p.x>23.5){p.x=23.5;p.vx=-Math.abs(p.vx)*.5}
 if(p.y>26){p.y=26;p.vy=Math.min(0,p.vy)}
 const foot=p.y-.82,gy=Math.max(this.ground(p.x-.85),this.ground(p.x),this.ground(p.x+.85));
 if(foot<=gy){const pad=this.pads.find(q=>p.x-.7>=q.x0-.05&&p.x+.7<=q.x1+.05);const ok=pad&&Math.abs(p.a)<.28&&p.vy>-2.4&&Math.abs(p.vx)<1.3;
  if(ok){p.landed=.001;p.y=pad.y+.82;const pts=100*pad.mult+Math.floor(this.fuel)+Math.max(0,Math.floor((2.4+p.vy)*40));this.score+=pts;this.fx.text(V3(p.x,p.y+1.6,0),'×'+pad.mult+'  +'+pts,'#ffffff',26,2);
   arp([67,71,74,79],NOW(),.08,{d:.3,type:'triangle',v:.07,pl:1,bus:sfx});p.vx=p.vy=0;p.a=0}
  else{p.dead=true;this.lg.visible=false;this.fx.burst(V3(p.x,p.y,0),['#ffffff','#ffd86a','#9fc4ee'],40,8,.18,{up:4,shape:'box',kind:'bas',life:1.6});nz({f:200,ft:'lowpass',d:1,v:.4,bus:sfx});
   over(this,!pad?'OFF THE PAD':Math.abs(p.a)>=.28?'NOT LEVEL':'TOO FAST')}}},
draw(dt){const p=this.p;this.lg.position.set(p.x,p.y,0);this.lg.rotation.z=p.a;this.lg.rotation.y=T*.3;this.flame.visible=!!this.thr&&!p.landed;this.flame.scale.set(1,.7+R()*.6,1);
 const alt=p.y-this.ground(p.x),tD=clamp(14+alt*1.3,14,32);this.camD=damp(this.camD,tD,2,dt);const cx=clamp(p.x,-24+this.camD*.6,24-this.camD*.6),cy=clamp((p.y+this.ground(p.x))/2+2,4,22);
 this.cam.position.set(cx+this.camD*.22,cy+this.camD*.18,this.camD);this.cam.lookAt(cx,cy-1,0);this.fx.update(dt);const F="'Architects Daughter',cursive";
 ctx.strokeStyle='rgba(234,244,255,.85)';ctx.fillStyle='#eaf4ff';ctx.lineWidth=1.5;
 for(const pd of this.pads){const s=scr(V3((pd.x0+pd.x1)/2,pd.y+1.6,0),this.cam);txt('PAD ×'+pd.mult,s.x,s.y,`18px ${F}`,'#ffd86a','center')}
 if(!p.dead){const s=scr(V3(p.x,p.y,0),this.cam),R2=58;ctx.setLineDash([5,4]);ctx.beginPath();ctx.arc(s.x,s.y,R2,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(s.x+R2*.7,s.y-R2*.7);ctx.lineTo(s.x+R2+40,s.y-R2-20);ctx.lineTo(s.x+R2+150,s.y-R2-20);ctx.stroke();
  const ok=(v,lim)=>Math.abs(v)<lim?'#eaf4ff':'#ffb0a0';txt('VX '+p.vx.toFixed(1),s.x+R2+46,s.y-R2-26,`16px ${F}`,ok(p.vx,1.3));txt('VY '+p.vy.toFixed(1),s.x+R2+108,s.y-R2-26,`16px ${F}`,p.vy>-2.4?'#eaf4ff':'#ffb0a0');
  txt('∠ '+Math.round(p.a*57.3)+'°',s.x+R2+46,s.y-R2-4,`16px ${F}`,ok(p.a,.28));txt('ALT '+Math.max(0,(p.y-.82-this.ground(p.x))).toFixed(1),s.x+R2+108,s.y-R2-4,`16px ${F}`,'#eaf4ff')}
 hudBox(14,12,300,92,'rgba(12,40,80,.55)','rgba(234,244,255,.8)',2);txt('SHEET '+this.level+'   SCORE '+this.score,28,40,`22px ${F}`,'#eaf4ff');txt('FUEL',28,72,`18px ${F}`,'#eaf4ff');
 ctx.strokeStyle='#eaf4ff';ctx.strokeRect(80,58,210,16);ctx.fillStyle=this.fuel<20?'#ffb0a0':'#eaf4ff';ctx.fillRect(82,60,206*this.fuel/100,12);
 const wd=this.wind*(1+Math.sin(T*.7)*.6);txt('WIND',28,96,`16px ${F}`,'#eaf4ff');ctx.beginPath();ctx.moveTo(140,91);ctx.lineTo(140+wd*120,91);ctx.lineTo(140+wd*120-Math.sign(wd)*8,85);ctx.moveTo(140+wd*120,91);ctx.lineTo(140+wd*120-Math.sign(wd)*8,97);ctx.stroke();
 this.fx.hud(this.cam,F,'rgba(12,40,80,.8)')}
}));
