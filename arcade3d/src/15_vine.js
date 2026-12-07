// ---------- 15. VINE WEAVER 3D ----------
const nouveauPanel=()=>ctex('nouveau',1024,560,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#efe4c8');gr.addColorStop(1,'#d8cba4');g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.strokeStyle='rgba(138,154,106,.35)';g.lineWidth=3;for(let r=60;r<420;r+=34){g.beginPath();g.arc(w/2,h*.52,r,0,TAU);g.stroke()}g.fillStyle='rgba(200,160,72,.18)';g.beginPath();g.arc(w/2,h*.52,150,0,TAU);g.fill();
 g.strokeStyle='rgba(90,110,80,.3)';g.lineWidth=5;for(let k=0;k<8;k++){g.beginPath();let x=k<4?0:w,y=rnd(40,h-40);g.moveTo(x,y);for(let q=0;q<6;q++){x+=(k<4?1:-1)*rnd(30,70);y+=rnd(-50,50);g.quadraticCurveTo(x+rnd(-40,40),y+rnd(-40,40),x,y)}g.stroke()}
 for(let i=0;i<40;i++){g.fillStyle=`rgba(${pick(['200,120,120','160,140,190','200,170,90'])},.18)`;g.beginPath();g.ellipse(R()*w,R()*h,rnd(6,16),rnd(3,7),R()*3,0,TAU);g.fill()}});
G[14]=(Object.assign(ORIG[14],{
init(){const s=newScene(this,'#2a3a3a',40,.5,120);this.cam.position.set(0,-2,19);this.cam.lookAt(0,0,0);lights(s,'#fff6e0','#4a5a4a',.6,'#fff0d0',.6,[-6,8,14]);
 mesh(PLN(24,14),MT.lam('#ffffff',{map:nouveauPanel()}),s,0,0,-.3);const gold=MT.phong('#d8a840',{specular:'#fff0b0',shininess:70,emissive:'#3a2a08'});
 const fr=[];const X=11.2,Y=6.2;for(let i=0;i<=200;i++){const t=i/200;let x,y;if(t<.25){x=lerp(-X,X,t*4);y=Y}else if(t<.5){x=X;y=lerp(Y,-Y,(t-.25)*4)}else if(t<.75){x=lerp(X,-X,(t-.5)*4);y=-Y}else{x=-X;y=lerp(-Y,Y,(t-.75)*4)}fr.push(V3(x,y,0))}
 mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(fr,true),400,.35,10,true),gold,s);mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(fr.map(p=>p.clone().multiplyScalar(1.05)),true),400,.18,8,true),gold,s);
 for(const[sx,sy]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const pts=[];for(let i=0;i<=60;i++){const a=i/60*TAU*1.6,r=1.6-i/60*1.4;pts.push(V3(sx*(X+.2-Math.cos(a)*r*.9-.8),sy*(Y+.2-Math.sin(a)*r*.9-.8),.1))}mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts),80,.16,8),gold,s)}
 for(let i=0;i<7;i++){const sx=-9+i*3;const lf=mesh(SPH(.5,12,8),MT.lam('#8a9a6a'),s,sx,Y+.75,.2);lf.scale.set(1.4,.5,.3)}
 this.stemG=CYL(1,1,1,8);this.stemG.rotateX(Math.PI/2);this.stem=new T3.InstancedMesh(this.stemG,MT.phong('#5a7a4a',{shininess:30}),900);this.stem.count=0;s.add(this.stem);
 this.leafG=SPH(1,10,6);this.leaves=new T3.InstancedMesh(this.leafG,MT.phong('#7a9a5a',{shininess:20}),200);this.leaves.count=0;s.add(this.leaves);
 this.bud=mesh(CONE(.2,.6,10),MT.phong('#9ab870'),s);this.p={x:-8,y:-3,a:.3};this.pts=[{x:-8,y:-3,id:0}];this.nid=1;this.len=6;this.acc=0;this.bl=[];this.got=0;this.level=1;this.dist=0;this.bscore=0;for(let i=0;i<3;i++)this.addBlossom()},
addBlossom(){let x,y;for(let t=0;t<40;t++){x=rnd(-9.5,9.5);y=rnd(-4.8,4.8);if(Math.hypot(x-this.p.x,y-this.p.y)>3&&!this.pts.some(q=>Math.hypot(q.x-x,q.y-y)<1))break}
 const g=grp(this.scene,x,y,.3),c=pick(['#d88a98','#a890c8','#e8b84a','#e8907a']),cm=MT.phong(c,{shininess:20});for(let i=0;i<6;i++){const p=mesh(SPH(.3,10,8),cm,g,Math.cos(i*1.047)*.32,Math.sin(i*1.047)*.32,0);p.scale.set(1.2,.6,.35);p.rotation.z=i*1.047}
 mesh(SPH(.16,10,8),MT.phong('#f4d060',{emissive:'#403000'}),g,0,0,.1);g.scale.setScalar(.01);this.bl.push({g,x,y,ph:R()*6})},
update(dt){const p=this.p,sp=2.6+this.level*.25;p.a+=-ax()*2.7*dt;p.x+=Math.cos(p.a)*sp*dt;p.y+=Math.sin(p.a)*sp*dt;this.dist+=sp*dt;this.acc+=sp*dt;
 while(this.acc>=.14){this.acc-=.14;this.pts.push({x:p.x,y:p.y,id:this.nid++})}const maxN=Math.floor(this.len/.14);if(this.pts.length>maxN)this.pts.splice(0,this.pts.length-maxN);
 this.score=Math.floor(this.dist)+this.bscore;
 const die=m=>{this.fx.burst(V3(p.x,p.y,.3),['#5a7a4a','#d8a840','#d88a98'],20,4,.12,{g:3});tone({f:mf(55),slide:mf(43),d:.6,type:'triangle',v:.1,bus:sfx});over(this,m)};
 if(Math.abs(p.x)>10.6||Math.abs(p.y)>5.6)return die('TOUCHED THE FRAME');const hid=this.nid;for(const q of this.pts)if(q.id<hid-14&&Math.hypot(q.x-p.x,q.y-p.y)<.3)return die('CROSSED THE VINE');
 for(const b of this.bl){if(!b.got&&Math.hypot(b.x-p.x,b.y-p.y)<.75){b.got=1;this.got++;this.len+=1.5;const pts=10*this.level;this.bscore+=pts;this.fx.burst(V3(b.x,b.y,.4),['#d88a98','#f4d060','#ffffff'],14,3,.1,{g:1});this.fx.text(V3(b.x,b.y+.8,.4),'+'+pts,'#2a3a3a',24);
  arp([69,73,76,81],NOW(),.08,{d:.5,type:'sine',v:.05,pl:1,bus:sfx});if(this.got%8==0){this.level++;banner(this,'Panel '+this.level,['','','the vine quickens','longer and longer','a flourish'][this.level]||'ever more ornate')}}}
 const n=this.bl.length;this.bl=this.bl.filter(b=>{if(!b.got)return true;this.scene.remove(b.g);disposeObj(b.g);return false});for(let i=this.bl.length;i<n;i++)this.addBlossom()},
draw(dt){const P2=this.pts,n=P2.length,m4=new T3.Matrix4(),q=new T3.Quaternion(),sc=V3(),ps=V3(),fw=V3(0,0,1);let c=0;
 for(let i=1;i<n;i++){const a=P2[i-1],b=P2[i],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)+.02;const t=i/n,r=.07+.1*Math.sin(Math.min(1,t*1.15)*Math.PI*.9);q.setFromUnitVectors(fw,V3(dx/L,dy/L,0));ps.set((a.x+b.x)/2,(a.y+b.y)/2,.15);sc.set(r,r,L);m4.compose(ps,q,sc);this.stem.setMatrixAt(c++,m4)}
 this.stem.count=c;this.stem.instanceMatrix.needsUpdate=true;let lc=0;
 for(let i=2;i<n-3;i++){const pt=P2[i];if(pt.id%8)continue;const side=(pt.id/8)%2?1:-1,a=P2[i-1],dx=pt.x-a.x,dy=pt.y-a.y,L=Math.hypot(dx,dy)||1,nx=-dy/L*side,ny=dx/L*side,grow=Math.min(1,(this.nid-pt.id)/20);
  q.setFromAxisAngle(V3(0,0,1),Math.atan2(ny,nx)+side*.4);ps.set(pt.x+nx*.38*grow,pt.y+ny*.38*grow,.2);sc.set(.42*grow,.16*grow,.07);m4.compose(ps,q,sc);this.leaves.setMatrixAt(lc++,m4)}
 this.leaves.count=lc;this.leaves.instanceMatrix.needsUpdate=true;const p=this.p;this.bud.position.set(p.x,p.y,.15);this.bud.rotation.set(0,0,p.a-Math.PI/2);
 for(const b of this.bl){b.ph+=dt;b.g.scale.setScalar(Math.min(1,b.g.scale.x+dt*2)*(1+Math.sin(b.ph*2)*.04));b.g.rotation.z+=dt*.3}
 this.cam.position.set(p.x*.06,-2+p.y*.04,19);this.cam.lookAt(0,0,0);this.fx.update(dt);const F="'Poiret One',cursive";this.fx.hud(this.cam,F,'rgba(240,230,205,.9)');
 ctx.fillStyle='rgba(42,58,58,.82)';rr(ctx,W/2-260,H-44,520,36,18);ctx.fill();txt('Score '+this.score+'   ·   panel '+this.level+'   ·   blossoms '+this.got,W/2,H-19,`700 21px ${F}`,'#f0e6cd','center')}
}));
