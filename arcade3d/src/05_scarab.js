// ---------- 5. SCARAB ROAD 3D ----------
const papyrusTex=()=>ctex('papyrus',512,512,(g,w,h)=>{g.fillStyle='#e6cf98';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.strokeStyle=`rgba(${R()<.5?'120,80,30':'255,240,200'},${rnd(.05,.18)})`;g.lineWidth=rnd(1,3);const y=R()*h;g.beginPath();g.moveTo(0,y);g.lineTo(w,y+rnd(-4,4));g.stroke()}
 for(let i=0;i<500;i++){g.strokeStyle=`rgba(120,80,30,${rnd(.04,.12)})`;const x=R()*w;g.beginPath();g.moveTo(x,0);g.lineTo(x+rnd(-4,4),h);g.stroke()}},{rep:[3,2]});
const hieroTex=()=>ctex('hiero',512,64,(g,w,h)=>{g.fillStyle='#d6b46e';g.fillRect(0,0,w,h);g.strokeStyle='#2a6fa0';g.fillStyle='#2a6fa0';g.lineWidth=3;g.fillStyle='#b8402a';g.fillRect(0,0,w,6);g.fillRect(0,h-6,w,6);g.fillStyle='#2a6fa0';
 for(let i=0;i<16;i++){const x=i*32+16,y=32,k=i%6;g.save();g.translate(x,y);g.beginPath();
  if(k==0){g.arc(0,-10,6,0,TAU);g.moveTo(0,-4);g.lineTo(0,14);g.moveTo(-8,2);g.lineTo(8,2)}else if(k==1){g.ellipse(0,0,10,6,0,0,TAU);g.moveTo(-3,0);g.arc(0,0,3,0,TAU);g.moveTo(-4,6);g.lineTo(-8,14)}
  else if(k==2){for(let j=0;j<4;j++){g.moveTo(-12,-8+j*5);for(let q=-12;q<=12;q+=4)g.lineTo(q,-8+j*5+((q/4)%2?2:-2))}}else if(k==3){g.moveTo(-8,12);g.quadraticCurveTo(-10,-6,4,-10);g.lineTo(10,-6);g.lineTo(2,-4);g.lineTo(4,12)}
  else if(k==4){g.rect(-8,-12,16,24)}else{g.arc(0,0,9,0,TAU);g.moveTo(-14,0);g.lineTo(14,0)}g.stroke();g.restore()}},{rep:[6,1]});
G[4]=(Object.assign(ORIG[4],{
init(){const s=newScene(this,'#2a1a08',40,.5,200);s.fog=new T3.Fog('#3a2410',40,80);this.cam.position.set(0,19,13);this.cam.lookAt(0,0,1.2);
 lights(s,'#ffe8c0','#6a4a2a',.55,'#fff0d0',.6,[-8,16,6],16);const GW=this.GW=24,GH=this.GH=14;
 const board=mesh(BOX(GW+.2,.4,GH+.2),MT.lam('#ffffff',{map:papyrusTex()}),s,0,-.2,0);board.receiveShadow=true;
 const wm=MT.lam('#ffffff',{map:hieroTex()});for(const[x,z,w,d]of[[0,-GH/2-.5,GW+2,1],[0,GH/2+.5,GW+2,1],[-GW/2-.5,0,1,GH],[GW/2+.5,0,1,GH]]){const b=mesh(BOX(w,1,d),wm,s,x,.3,z);shad(b)}
 const sand=mesh(PLN(200,200),MT.lam('#c8a060'),s,0,-.45,0);sand.rotation.x=-Math.PI/2;sand.receiveShadow=true;
 for(const[x,z,h]of[[-26,-22,12],[-10,-34,16],[18,-30,14]]){const py=mesh(CONE(h*.8,h,4),MT.lam('#d8b070',{flatShading:true}),s,x,h/2-.4,z);py.rotation.y=Math.PI/4}
 this.sunD=mesh(SPH(3,24,16),MT.bas('#ffcf5a'),s,14,22,-60);
 this.pil=[];this.sn=[{x:6,y:7},{x:5,y:7},{x:4,y:7},{x:3,y:7}];this.dir=[1,0];this.q=[];this.st=0;this.grow=0;this.eaten=0;this.level=1;
 this.head=grp(s);const hm=MT.std('#1a4a4a',{metalness:.5,roughness:.35});mesh(SPH(.45,20,14),hm,this.head,0,.25,0).scale.set(1,.6,1.2);mesh(SPH(.22,14,10),hm,this.head,0,.25,.55).scale.set(1.2,.7,.8);
 mesh(BOX(.04,.04,.9),MT.lam('#0a2020'),this.head,0,.52,0);for(let i=0;i<3;i++)for(const sx of[-1,1]){const l=mesh(CYL(.03,.03,.5,4),MT.lam('#0a2020'),this.head,sx*.4,.12,-.25+i*.25);l.rotation.z=sx*1.2}
 mesh(SPH(.25,16,12),MT.std('#e8402a',{emissive:'#601808'}),this.head,0,.65,.65);shad(this.head);
 this.beadG=SPH(.36,16,12);this.beadM=['#d8a830','#1f4fa0','#c8502a','#3ab8a8'].map((c,i)=>MT.std(c,{metalness:i?0:.7,roughness:i?.4:.3}));this.beads=[];
 this.lotus=this.mkLotus();this.ankh=null;this.place(this.lotus);this.prev=this.sn.map(q=>({...q}))},
mkLotus(){const g=grp(this.scene);mesh(CYL(.45,.45,.05,20),MT.lam('#4a8a3a'),g,0,.03,0);for(let i=0;i<8;i++){const p=mesh(SPH(.2,10,8),MT.lam(i%2?'#ff9ac0':'#fff0f4'),g,Math.cos(i*.785)*.18,.25,Math.sin(i*.785)*.18);p.scale.set(.6,1.6,.6);p.rotation.set(Math.sin(i*.785)*.6,0,-Math.cos(i*.785)*.6)}
 mesh(SPH(.1,8,6),MT.lam('#ffd040'),g,0,.3,0);shad(g);return g},
mkAnkh(){const g=grp(this.scene),m=MT.std('#ffcf40',{metalness:.85,roughness:.25,emissive:'#402800'});mesh(TOR(.22,.07,8,20),m,g,0,.85,0);mesh(BOX(.14,.6,.14),m,g,0,.35,0);mesh(BOX(.6,.12,.14),m,g,0,.62,0);shad(g);return g},
free(){for(let t=0;t<200;t++){const x=ri(0,this.GW-1),y=ri(0,this.GH-1);if(this.sn.some(q=>q.x==x&&q.y==y)||this.pil.some(q=>q.x==x&&q.y==y)||(this.lotus&&this.lotus.userData.x==x&&this.lotus.userData.y==y))continue;if(Math.abs(x-this.sn[0].x)+Math.abs(y-this.sn[0].y)<3)continue;return{x,y}}return{x:0,y:0}},
place(o){const f=this.free();o.userData.x=f.x;o.userData.y=f.y;o.position.set(f.x-this.GW/2+.5,0,f.y-this.GH/2+.5)},
addPillar(){const f=this.free(),g=grp(this.scene,f.x-this.GW/2+.5,0,f.y-this.GH/2+.5);const pt=ctex('pillarTex',128,256,(c,w,h)=>{c.fillStyle='#e8d4a8';c.fillRect(0,0,w,h);const C=['#2a6fa0','#b8402a','#3a8a5a','#d8a830'];for(let i=0;i<h;i+=24){c.fillStyle=C[(i/24)%4];c.fillRect(0,i,w,6)}c.strokeStyle='#5a3a1a';c.lineWidth=2;for(let x=0;x<w;x+=16){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}});
 mesh(CYL(.38,.42,2.4,16),MT.lam('#ffffff',{map:pt}),g,0,1.2,0);mesh(CYL(.55,.3,.4,16),MT.lam('#3a8a5a'),g,0,2.55,0);mesh(BOX(1,.15,1),MT.lam('#d8b878'),g,0,2.8,0);shad(g);this.pil.push({x:f.x,y:f.y,g});g.scale.y=.01;g.userData.grow=1},
update(dt){const K2={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};for(const k in K2)if(prs[k]&&this.q.length<3){const d=K2[k],l=this.q.length?this.q[this.q.length-1]:this.dir;if(d[0]!=-l[0]||d[1]!=-l[1])if(d[0]!=l[0]||d[1]!=l[1])this.q.push(d)}
 if((PAD.on||TOUCH)&&!this.q.length)for(const k of['arrowup','arrowdown','arrowleft','arrowright'])if(keys[k]){const d=K2[k];if((d[0]!=-this.dir[0]||d[1]!=-this.dir[1])&&(d[0]!=this.dir[0]||d[1]!=this.dir[1]))this.q.push(d)}
 const iv=Math.max(.075,.16-this.level*.012);this.st+=dt;if(this.st<iv)return;this.st-=iv;if(this.q.length)this.dir=this.q.shift();
 this.prev=this.sn.map(q=>({...q}));const h=this.sn[0],nh={x:h.x+this.dir[0],y:h.y+this.dir[1]};
 const die=m=>{this.fx.burst(this.head.position,['#d8a830','#1f4fa0','#c8502a'],24,6,.15,{up:3});tone({f:mf(50),slide:mf(36),d:.6,type:'sawtooth',lp:700,v:.12,bus:sfx});over(this,m)};
 if(nh.x<0||nh.y<0||nh.x>=this.GW||nh.y>=this.GH)return die('INTO THE WALL');if(this.pil.some(q=>q.x==nh.x&&q.y==nh.y))return die('STRUCK A PILLAR');
 if(this.sn.slice(0,this.grow>0?this.sn.length:this.sn.length-1).some(q=>q.x==nh.x&&q.y==nh.y))return die('TANGLED');
 this.sn.unshift(nh);if(this.grow>0){this.grow--;this.prev.push({...this.prev[this.prev.length-1]})}else this.sn.pop();
 const L=this.lotus.userData;if(nh.x==L.x&&nh.y==L.y){this.score+=10;this.grow+=1;this.eaten++;this.fx.burst(this.lotus.position.clone().add(V3(0,.3,0)),['#ff9ac0','#fff0f4','#ffd040'],12,4,.1,{up:3});this.fx.text(this.lotus.position.clone().add(V3(0,1,0)),'+10','#2a1a08',22);
  arp([62,66,69],NOW(),.06,{d:.2,type:'triangle',v:.06,pl:1,bus:sfx});this.place(this.lotus);
  if(this.eaten%5==0){this.level++;for(let i=0;i<2;i++)this.addPillar();banner(this,'Dynasty '+this.level,['','','pillars rise','the road narrows','the Nile quickens'][this.level]||'glory to the scarab')}
  if(!this.ankh&&R()<.3){this.ankh=this.mkAnkh();this.place(this.ankh);this.ankh.userData.t=7}}
 if(this.ankh){const A=this.ankh.userData;if(nh.x==A.x&&nh.y==A.y){this.score+=50;this.grow+=2;this.fx.burst(this.ankh.position.clone().add(V3(0,.5,0)),'#ffcf40',20,5,.12,{up:3});this.fx.text(this.ankh.position.clone().add(V3(0,1.2,0)),'+50 ×5','#7a4a00',26);
   arp([69,73,76,81],NOW(),.06,{d:.25,type:'triangle',v:.07,pl:1,bus:sfx});this.scene.remove(this.ankh);disposeObj(this.ankh);this.ankh=null}}
 if(!this.sn.length)return;tone({f:mf(this.score%2?38:45),d:.03,type:'sine',v:.04,pl:1,bus:sfx})},
draw(dt){const iv=Math.max(.075,.16-this.level*.012),f=this.over?1:clamp(this.st/iv,0,1),GX=this.GW/2-.5,GY=this.GH/2-.5,pos=i=>{const a=this.prev[i]||this.sn[i],b=this.sn[i];return[lerp(a.x,b.x,f)-GX,lerp(a.y,b.y,f)-GY]};
 while(this.beads.length<this.sn.length-1){const b=mesh(this.beadG,this.beadM[this.beads.length%4],this.scene);b.castShadow=true;this.beads.push(b)}
 while(this.beads.length>this.sn.length-1){this.scene.remove(this.beads.pop())}
 const[hx,hz]=pos(0);this.head.position.set(hx,0,hz);const ta=Math.atan2(this.dir[0],this.dir[1]);let da=ta-this.head.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));this.head.rotation.y+=da*Math.min(1,dt*14);
 this.beads.forEach((b,i)=>{const[x,z]=pos(i+1);b.position.set(x,.32+Math.sin(T*6-i*.6)*.04,z)});
 this.lotus.rotation.y+=dt*.6;this.lotus.position.y=Math.sin(T*2)*.05;if(this.ankh){this.ankh.rotation.y+=dt*2;this.ankh.position.y=.2+Math.sin(T*3)*.1;if(!this.over){this.ankh.userData.t-=dt;if(this.ankh.userData.t<=0){this.scene.remove(this.ankh);disposeObj(this.ankh);this.ankh=null}}}
 for(const p of this.pil)if(p.g.userData.grow){p.g.scale.y=Math.min(1,p.g.scale.y+dt*1.5);if(p.g.scale.y>=1)p.g.userData.grow=0}
 this.cam.position.set(hx*.12,19,13+hz*.1);this.cam.lookAt(hx*.1,0,1.2+hz*.08);this.fx.update(dt);const F="'Marcellus',serif";this.fx.hud(this.cam,F,'rgba(233,211,156,.9)');
 hudBox(14,10,300,40,'rgba(233,211,156,.9)','#8a5a2a',6);txt('Lotus '+this.score+'  ·  dynasty '+this.level+'  ·  beads '+(this.sn.length-1),28,37,`20px ${F}`,'#2a1a08')}
}));
