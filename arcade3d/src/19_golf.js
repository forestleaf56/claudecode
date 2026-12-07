// ---------- 19. FOLD GOLF 3D ----------
G[18]=(Object.assign(ORIG[18],{
init(){const s=newScene(this,'#e8efe4',40,.5,200);s.fog=new T3.Fog('#e8efe4',40,110);lights(s,'#ffffff','#b8c8b0',.55,'#fffaf0',.6,[-8,16,10],18);
 for(let i=0;i<10;i++){const a=i/10*TAU,m=mesh(CONE(rnd(5,10),rnd(6,14),4+ri(0,2)),MT.lam(pick(['#cfe2c8','#b8d4b0','#dde9d6','#f0d8d0','#d8e0f0']),{flatShading:true}),s,Math.cos(a)*38,0,Math.sin(a)*30-10);m.rotation.y=R()*3}
 const base=mesh(PLN(200,200),MT.lam('#f4f2ea'),s,0,-.3,0);base.rotation.x=-Math.PI/2;base.receiveShadow=true;
 this.cranes=[];for(let i=0;i<6;i++){const c=this.mkCrane(pick(['#e86a5a','#5a9ae8','#f4c040','#ffffff','#a070d8']));c.position.set(rnd(-20,20),rnd(5,10),rnd(-30,0));c.userData.ph=R()*6;s.add(c);this.cranes.push(c)}
 this.hole=0;this.balls=3;this.newHole()},
mkCrane(col){const g=new T3.Group(),geo=new T3.BufferGeometry(),v=[0,0,0,-1.2,.2,0,0,.15,.35, 0,0,0,0,.15,.35,1.2,.2,0, 0,0,0,0,.15,-.35,-1.2,.2,0, 0,0,0,1.2,.2,0,0,.15,-.35, 0,0,0,-.2,.9,0,-.1,.1,0, 0,0,0,.1,.1,0,.2,.7,0];
 geo.setAttribute('position',new T3.Float32BufferAttribute(v,3));geo.computeVertexNormals();mesh(geo,MT.lam(col,{side:T3.DoubleSide,flatShading:true}),g);g.scale.setScalar(.8);return g},
newHole(){this.hole++;this.level=this.hole;const s=this.scene;if(this.course){s.remove(this.course);disposeObj(this.course)}const c=this.course=grp(s);const h=this.hole,Wd=8,Ln=rnd(15,20)+Math.min(6,h*.6);this.Wd=Wd;this.Ln=Ln;
 const gg=new T3.PlaneGeometry(Wd,Ln,8,Math.round(Ln)),pa=gg.attributes.position;for(let i=0;i<pa.count;i++)pa.setZ(i,(hr(i*3.7+h)-.5)*.12);gg.computeVertexNormals();
 const gm=mesh(gg,MT.lam(pick(['#a8d8a0','#b8e0b0','#98d0a8']),{flatShading:true}),c,0,0,0);gm.rotation.x=-Math.PI/2;gm.receiveShadow=true;
 this.segs=[];this.posts=[];const wall=(x1,z1,x2,z2,col='#fdfbf4')=>{const L=Math.hypot(x2-x1,z2-z1),sh=new T3.Shape();sh.moveTo(-.25,0);sh.lineTo(0,.55);sh.lineTo(.25,0);
  const g2=new T3.ExtrudeGeometry(sh,{depth:L,bevelEnabled:false});const m=mesh(g2,MT.lam(col,{flatShading:true}),c,x1,0,z1);m.lookAt(x2,0,z2);m.castShadow=true;m.receiveShadow=true;this.segs.push([x1,z1,x2,z2])};
 const hw=Wd/2,hl=Ln/2;wall(-hw,-hl,hw,-hl,'#f8d8d0');wall(hw,-hl,hw,hl);wall(hw,hl,-hw,hl,'#f8d8d0');wall(-hw,hl,-hw,-hl);
 const nb=Math.min(3,Math.floor((h+1)/2));for(let i=0;i<nb;i++){const z=hl-(i+1)*Ln/(nb+1),left=(i+h)%2==0,gap=rnd(2.4,3.2);if(left)wall(-hw,z,hw-gap,z,'#f4e8c0');else wall(hw,z,-hw+gap,z,'#d8e8f8')}
 const np=Math.min(4,Math.floor(h/2));for(let i=0;i<np;i++){const x=rnd(-hw+1.2,hw-1.2),z=rnd(-hl+3,hl-3),r=rnd(.35,.6);this.posts.push([x,z,r]);const m=mesh(CONE(r,1.3,5),MT.lam(pick(['#e86a5a','#5a9ae8','#f4c040','#a070d8']),{flatShading:true}),c,x,.65,z);m.castShadow=true}
 this.mill=null;if(h>=4&&R()<.6){const z=rnd(-hl/3,hl/3),g=grp(c,0,0,z);mesh(CYL(.2,.25,1.4,6),MT.lam('#f4f2ea',{flatShading:true}),g,0,.7,0);const arm=grp(g,0,.35,0);for(const sx of[-1,1]){const b=mesh(BOX(1.5,.3,.12),MT.lam(sx<0?'#e86a5a':'#5a9ae8',{flatShading:true}),arm,sx*.85,0,0);b.castShadow=true}this.mill={g:arm,z,a:0,sp:rnd(1,1.8)*(R()<.5?-1:1)}}
 this.tee=V3(rnd(-hw+1,hw-1),0,hl-1.5);this.cup=V3(rnd(-hw+1.2,hw-1.2),0,-hl+1.8);mesh(new T3.CircleGeometry(.32,24),MT.bas('#2a3a2a'),c,this.cup.x,.08,this.cup.z).rotation.x=-Math.PI/2;
 const fl=grp(c,this.cup.x,0,this.cup.z);mesh(CYL(.03,.03,2.2,6),MT.lam('#7a6a5a'),fl,0,1.1,0);const fg=new T3.BufferGeometry();fg.setAttribute('position',new T3.Float32BufferAttribute([0,2.2,0,0,1.6,0,.9,1.95,.1],3));fg.computeVertexNormals();mesh(fg,MT.lam('#ff6f8a',{side:T3.DoubleSide,flatShading:true}),fl);this.flag=fl;
 mesh(new T3.RingGeometry(.25,.45,6),MT.bas('#ffffff'),c,this.tee.x,.07,this.tee.z).rotation.x=-Math.PI/2;
 this.par=2+nb+(Ln>21?1:0)+(this.mill?1:0)-(nb>=3?1:0);this.strokes=0;this.b={x:this.tee.x,z:this.tee.z,vx:0,vz:0,sunk:0,y:.2};
 if(!this.ball){this.ball=mesh(ICO(.2,1),MT.lam('#ffffff',{flatShading:true}),s);this.ball.castShadow=true}this.ball.visible=true;this.drag=null;this.camC=V3(0,0,0);
 if(h>1)banner(this,'Hole '+h,'par '+this.par)},
update(dt){const b=this.b;if(this.mill){this.mill.a+=this.mill.sp*dt;this.mill.g.rotation.y=this.mill.a}
 if(b.sunk){b.sunk+=dt;if(b.sunk>1.6)this.newHole();return}if(this.lost){this.lost-=dt;if(this.lost<=0){this.lost=0;if(this.balls<=0){over(this,'OUT OF BALLS');return}this.newHole()}return}
 const moving=Math.hypot(b.vx,b.vz)>.05;
 if(!moving){if(M.click){this.drag={x:M.x,y:M.y}}if(this.drag&&!M.down){const p0=mplane(this.cam,PLY(0),this.drag.x,this.drag.y),p1=mplane(this.cam,PLY(0));if(p0&&p1){const dx=p0.x-p1.x,dz=p0.z-p1.z,l=Math.hypot(dx,dz);
    if(l>.25){const pw=Math.min(1,l/7)*15;b.vx=dx/l*pw;b.vz=dz/l*pw;this.strokes++;tone({f:mf(84),d:.6,type:'sine',v:.08,pl:1,bus:sfx});tone({f:mf(91),d:.4,type:'sine',v:.04,pl:1,bus:sfx})}}this.drag=null}
  const kd=ax(),ku=ay();if(kd||ku){this.kaim=(this.kaim||0)+kd*2*dt;this.kpow=clamp((this.kpow||.4)-ku*.8*dt,.05,1)}if(P('space','enter')&&this.kaim!=null){b.vx=Math.sin(this.kaim)*this.kpow*15;b.vz=-Math.cos(this.kaim)*this.kpow*15;this.strokes++;tone({f:mf(84),d:.6,type:'sine',v:.08,pl:1,bus:sfx})}}
 const sub=4,h=dt/sub;for(let k=0;k<sub;k++){b.x+=b.vx*h;b.z+=b.vz*h;const sp=Math.hypot(b.vx,b.vz);if(sp>0){const ns=Math.max(0,sp*Math.exp(-1.05*h)-.55*h);b.vx*=ns/sp;b.vz*=ns/sp}
  const segs=this.segs.slice();if(this.mill){const a=this.mill.a,z=this.mill.z;segs.push([-Math.cos(a)*1.6,z+Math.sin(a)*1.6,Math.cos(a)*1.6,z-Math.sin(a)*1.6])}
  for(const[x1,z1,x2,z2]of segs){const dx=x2-x1,dz=z2-z1,l2=dx*dx+dz*dz;let t=((b.x-x1)*dx+(b.z-z1)*dz)/l2;t=clamp(t,0,1);const cx=x1+t*dx,cz=z1+t*dz,ex=b.x-cx,ez=b.z-cz,d=Math.hypot(ex,ez),r=.2+.22;
   if(d<r&&d>1e-4){const nx=ex/d,nz=ez/d;b.x=cx+nx*r;b.z=cz+nz*r;const vn=b.vx*nx+b.vz*nz;if(vn<0){b.vx-=1.75*vn*nx;b.vz-=1.75*vn*nz;if(-vn>1)tone({f:mf(76+ri(0,5)),d:.3,type:'sine',v:Math.min(.08,-vn*.01),pl:1,bus:sfx})}}}
  for(const[px,pz,pr]of this.posts){const ex=b.x-px,ez=b.z-pz,d=Math.hypot(ex,ez),r=pr+.2;if(d<r){const nx=ex/d,nz=ez/d;b.x=px+nx*r;b.z=pz+nz*r;const vn=b.vx*nx+b.vz*nz;if(vn<0){b.vx-=1.8*vn*nx;b.vz-=1.8*vn*nz;tone({f:mf(88),d:.3,type:'sine',v:.05,pl:1,bus:sfx})}}}
  const cd=Math.hypot(b.x-this.cup.x,b.z-this.cup.z),spd=Math.hypot(b.vx,b.vz);if(cd<.3&&spd<6.5){b.sunk=.001;b.vx=b.vz=0;const diff=this.strokes-this.par,pts=Math.max(50,100+(-diff)*150)+(this.strokes==1?500:0);this.score+=pts;
   const nm=this.strokes==1?'HOLE IN ONE!':diff<=-2?'EAGLE!':diff==-1?'BIRDIE!':diff==0?'PAR':diff==1?'BOGEY':'+'+diff;this.fx.text(V3(this.cup.x,1.5,this.cup.z),nm+'  +'+pts,'#2a3a4a',30,1.6);this.fx.burst(V3(this.cup.x,.3,this.cup.z),['#ff6f8a','#f4c040','#5a9ae8','#ffffff'],30,5,.12,{shape:'tet',up:4,kind:'lam'});
   [0,4,7,12,16].forEach((n,i)=>tone({t:NOW()+i*.09,f:mf(72+n),d:.9,type:'sine',v:.05,pl:1,bus:sfx}));break}
  else if(cd<.24&&spd>=6.5){b.vx+=(b.x-this.cup.x)*3;b.vz+=(b.z-this.cup.z)*3}}
 if(!b.sunk&&!moving&&this.strokes>=this.par+4&&Math.hypot(b.vx,b.vz)<.05){this.balls--;this.lost=1.6;this.fx.text(V3(b.x,1.2,b.z),'BALL LOST','#e86a5a',30,1.5);tone({f:mf(55),slide:mf(43),d:.6,type:'sine',v:.1,bus:sfx})}},
draw(dt){const b=this.b;this.ball.position.set(b.x,b.sunk?Math.max(-.4,.2-b.sunk*2):.2,b.z);if(b.sunk)this.ball.position.x=lerp(b.x,this.cup.x,Math.min(1,b.sunk*4)),this.ball.position.z=lerp(b.z,this.cup.z,Math.min(1,b.sunk*4));
 this.ball.rotation.x+=b.vz*dt*2;this.ball.rotation.z-=b.vx*dt*2;this.flag.rotation.y=Math.sin(T*1.5)*.3;
 for(const c of this.cranes){c.userData.ph+=dt;c.position.x+=dt*.8;if(c.position.x>24)c.position.x=-24;c.position.y+=Math.sin(c.userData.ph*2)*dt*.3;c.children[0].scale.y=1+Math.sin(c.userData.ph*6)*.3}
 const L=this.Ln,tz=clamp(b.z,-L/2+4,L/2-4)*.35;this.camC.lerp(V3(b.x*.25,0,tz),Math.min(1,dt*2));const cc=this.camC;this.cam.position.set(cc.x+Math.sin(T*.1)*.5,L*.66+6,cc.z+L*.5+6);this.cam.lookAt(cc.x,0,cc.z+.8);
 this.fx.update(dt);const F="'Quicksand',sans-serif";this.fx.hud(this.cam,'700 '+F,'rgba(240,244,236,.9)');
 const moving=Math.hypot(b.vx,b.vz)>.05;if(!moving&&!b.sunk&&!this.lost){const bs=scr(this.ball.position,this.cam);if(this.drag&&M.down){const p0=mplane(this.cam,PLY(0),this.drag.x,this.drag.y),p1=mplane(this.cam,PLY(0));if(p0&&p1){const dx=p0.x-p1.x,dz=p0.z-p1.z,l=Math.hypot(dx,dz),pw=Math.min(1,l/7);
    const e=scr(V3(b.x+dx/Math.max(l,.01)*(1+pw*4),.2,b.z+dz/Math.max(l,.01)*(1+pw*4)),this.cam);ctx.strokeStyle=`hsl(${120-pw*120},70%,45%)`;ctx.lineWidth=5;ctx.setLineDash([10,7]);ctx.beginPath();ctx.moveTo(bs.x,bs.y);ctx.lineTo(e.x,e.y);ctx.stroke();ctx.setLineDash([]);
    txt(Math.round(pw*100)+'%',bs.x,bs.y-24,`700 18px ${F}`,'#2a3a4a','center')}}
  else if(this.kaim!=null){const e=scr(V3(b.x+Math.sin(this.kaim)*(1+this.kpow*4),.2,b.z-Math.cos(this.kaim)*(1+this.kpow*4)),this.cam);ctx.strokeStyle='#2a3a4a';ctx.lineWidth=3;ctx.setLineDash([6,6]);ctx.beginPath();ctx.moveTo(bs.x,bs.y);ctx.lineTo(e.x,e.y);ctx.stroke();ctx.setLineDash([])}
  else{ctx.globalAlpha=.5+.5*Math.sin(T*4);ctx.strokeStyle='#2a3a4a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(bs.x,bs.y,16,0,TAU);ctx.stroke();ctx.globalAlpha=1}}
 hudBox(14,12,330,64,'rgba(240,244,236,.92)','rgba(42,58,74,.35)',14);txt('Hole '+this.hole+'  ·  par '+this.par+'  ·  stroke '+this.strokes+'/'+(this.par+4),28,40,`700 19px ${F}`,'#2a3a4a');txt('Score '+this.score,28,64,`700 17px ${F}`,'#5a6a7a');
 for(let i=0;i<3;i++){ctx.fillStyle=i<this.balls?'#ffffff':'rgba(42,58,74,.15)';ctx.strokeStyle='#2a3a4a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(W-90+i*28,40,10,0,TAU);ctx.fill();ctx.stroke()}}
}));
