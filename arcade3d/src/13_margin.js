// ---------- 13. MARGINALIA 3D ----------
const vellum=(key,left)=>ctex(key,512,640,(g,w,h)=>{const gr=g.createRadialGradient(w*.5,h*.5,50,w*.5,h*.5,w*.8);gr.addColorStop(0,'#f6e8c4');gr.addColorStop(1,'#d8c08a');g.fillStyle=gr;g.fillRect(0,0,w,h);
 for(let i=0;i<600;i++){g.fillStyle=`rgba(120,80,30,${rnd(.02,.06)})`;g.fillRect(R()*w,R()*h,rnd(1,4),rnd(1,4))}g.strokeStyle='#c8962a';g.lineWidth=10;g.strokeRect(26,26,w-52,h-52);g.strokeStyle='#2a4aa8';g.lineWidth=4;g.strokeRect(40,40,w-80,h-80);
 g.strokeStyle='rgba(58,26,10,.22)';g.lineWidth=2.5;for(let y=90;y<h-70;y+=22){let x=70+(y==90&&left?110:0);while(x<w-80){const l=rnd(14,46);g.beginPath();g.moveTo(x,y);for(let q=0;q<l;q+=5)g.lineTo(x+q,y+Math.sin(q*.8)*1.5);g.stroke();x+=l+8}}
 if(left){g.fillStyle='#b8302a';g.fillRect(64,70,100,110);g.strokeStyle='#c8962a';g.lineWidth=6;g.strokeRect(64,70,100,110);g.fillStyle='#f6e8c4';g.font="bold 96px MedievalSharp,serif";g.fillText('M',72,165)}
 g.strokeStyle='#3a7a3a';g.lineWidth=4;g.beginPath();for(let y=40;y<h-40;y+=6)g.lineTo(left?18+Math.sin(y*.05)*8:w-18+Math.sin(y*.05)*8,y);g.stroke();for(let y=60;y<h-40;y+=48){g.fillStyle=y%96?'#d8302a':'#2a4aa8';g.beginPath();g.arc(left?18:w-18,y,6,0,TAU);g.fill()}});
G[12]=(Object.assign(ORIG[12],{
init(){const s=newScene(this,'#2a1a10',42,.5,120);this.cam.position.set(0,13,9.5);this.cam.lookAt(0,0,.4);lights(s,'#fff0d0','#5a3a20',.55,'#ffe6b0',.6,[-6,14,8],12);
 const tb=mesh(PLN(80,60),MT.lam('#4a2a16'),s,0,-.4,0);tb.rotation.x=-Math.PI/2;tb.receiveShadow=true;const cover=mesh(BOX(21.5,.3,13.6),MT.lam('#6a1a1a'),s,0,-.3,0);cover.receiveShadow=true;
 for(const sx of[-1,1]){const g=new T3.PlaneGeometry(10.4,13,20,1);const pa=g.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),u=(x+5.2)/10.4,c=sx<0?1-u:u;pa.setZ(i,Math.sin(Math.min(1,c*4)*Math.PI/2)*.25-(c<.1?.25*(1-c/.1):0))}g.computeVertexNormals();
  const pg=mesh(g,MT.lam('#ffffff',{map:vellum(sx<0?'vellumL':'vellumR',sx<0)}),s,sx*5.25,-.1,0);pg.rotation.x=-Math.PI/2;pg.receiveShadow=true}
 for(let i=0;i<5;i++){const st=mesh(BOX(10.2,.02,.02),MT.bas('#b89a6a'),s,i<5?0:0,.16,(i-2)*2.3);st.scale.x=2}
 const cand=grp(s,-13,0,-5);mesh(CYL(.4,.45,2,12),MT.lam('#f4ead0'),cand,0,.6,0);this.flame=mesh(SPH(.18,8,6),MT.bas('#ffd060'),cand,0,1.8,0);this.flame.scale.y=1.8;this.cl=new T3.PointLight('#ffb050',1.2,16);this.cl.position.set(-13,3,-5);s.add(this.cl);
 const quill=mesh(CYL(.03,.06,5,6),MT.lam('#f8f0e0'),s,12.5,.2,3);quill.rotation.set(Math.PI/2,0,.6);
 this.k=grp(s);const bl=MT.toon('#2a4aa8'),gd=MT.toon('#c8962a');mesh(CYL(.35,.45,1,10),bl,this.k,0,.5,0);mesh(SPH(.3,12,10),MT.toon('#c0c0c8'),this.k,0,1.25,0);mesh(CYL(.31,.31,.3,10),MT.toon('#c0c0c8'),this.k,0,1.3,0);
 mesh(BOX(.3,.06,.06),MT.bas('#111'),this.k,0,1.32,.29);mesh(BOX(.12,.5,.05),gd,this.k,0,.65,.42);mesh(BOX(.4,.12,.05),gd,this.k,0,.75,.42);const shield=mesh(CYL(.4,.4,.08,12),MT.toon('#d8302a'),this.k,-.1,.6,.45);shield.rotation.x=Math.PI/2;
 const pl=mesh(CONE(.1,.5,8),MT.toon('#d8302a'),this.k,0,1.7,0);ol(this.k,'#3a1a0a',.03);shad(this.k);
 this.lane=2;this.kz=0;this.beasts=[];this.lances=[];this.esc=0;this.kills=0;this.level=1;this.spT=1.5;this.cool=0},
laneZ(l){return(l-2)*2.3},
spawn(){const lv=this.level,r=R(),type=lv>2&&r<.18?'drake':r<.5?'snail':'rabbit',g=grp(this.scene,11,0,this.laneZ(ri(0,4))),ink='#3a1a0a';
 if(type=='snail'){mesh(CAP(.22,.9,4,10),MT.toon('#a8b878'),g,0,.22,0).rotation.z=Math.PI/2;const sh=mesh(TOR(.32,.2,10,20),MT.toon('#d87a2a'),g,.1,.62,0);mesh(SPH(.22,12,10),MT.toon('#e8a040'),g,.1,.62,0);
  for(const sz of[-.1,.1]){const st=mesh(CYL(.025,.025,.4,4),MT.toon('#a8b878'),g,-.65,.55,sz);st.rotation.z=.4;mesh(SPH(.06,6,6),MT.bas('#111'),st,0,.22,0)}const sw=mesh(BOX(.04,.7,.04),MT.toon('#c0c0c8'),g,-.5,.5,.25);sw.rotation.z=.9}
 else if(type=='rabbit'){mesh(SPH(.38,14,10),MT.toon('#f4ead8'),g,0,.45,0).scale.set(1.1,1,1);mesh(SPH(.24,12,10),MT.toon('#f4ead8'),g,-.35,.85,0);for(const sz of[-.1,.1]){const e=mesh(CAP(.06,.5,4,8),MT.toon('#f4ead8'),g,-.3,1.3,sz);e.rotation.x=sz*2}
  mesh(SPH(.04,6,6),MT.bas('#d8302a'),g,-.55,.9,.1);const sw=grp(g,-.5,.6,.35);mesh(BOX(.06,.9,.03),MT.toon('#d8d8e0'),sw,0,.45,0);mesh(BOX(.3,.06,.06),MT.toon('#c8962a'),sw,0,0,0);sw.rotation.z=.7;g.userData.sw=sw}
 else{mesh(CAP(.3,1,4,10),MT.toon('#3a8a5a'),g,0,.45,0).rotation.z=Math.PI/2;mesh(SPH(.28,12,10),MT.toon('#3a8a5a'),g,-.8,.7,0);const wg=mesh(CONE(.6,1,3),MT.toon('#d8302a'),g,0,1,0);wg.scale.z=.15;const tl=mesh(CONE(.15,1,6),MT.toon('#3a8a5a'),g,.9,.35,0);tl.rotation.z=-Math.PI/2}
 ol(g,'#3a1a0a',.03);shad(g);const S={snail:[.55,2,30],rabbit:[1.15,1,20],drake:[.8,3,60]}[type];this.beasts.push({g,type,sp:S[0]*(1+lv*.07),hp:S[1],pts:S[2],z:g.position.z,ph:R()*6,hit:0})},
update(dt){if(P('arrowup','w'))this.lane=Math.max(0,this.lane-1);if(P('arrowdown','s'))this.lane=Math.min(4,this.lane+1);if((PAD.on||TOUCH)&&!this.lrep){if(K('arrowup'))this.lane=Math.max(0,this.lane-1),this.lrep=.22;if(K('arrowdown'))this.lane=Math.min(4,this.lane+1),this.lrep=.22}if(this.lrep)this.lrep=Math.max(0,this.lrep-dt);
 this.cool=Math.max(0,this.cool-dt);if(K('space')&&!this.cool){this.cool=.38;const l=grp(this.scene,-8.2,.9,this.laneZ(this.lane));const sh=mesh(CYL(.05,.05,2,6),MT.toon('#8a5a2a'),l,0,0,0);sh.rotation.z=Math.PI/2;mesh(CONE(.12,.4,8),MT.toon('#c0c0c8'),l,1.15,0,0).rotation.z=-Math.PI/2;
  const pen=mesh(PLN(.5,.3),MT.toon('#d8302a',{side:T3.DoubleSide}),l,-.7,.2,0);ol(l,'#3a1a0a',.025);this.lances.push({g:l,x:-8.2,lane:this.lane});nz({f:2000,f2:600,ft:'bandpass',d:.15,v:.12,bus:sfx})}
 for(const L of this.lances){L.x+=15*dt;L.g.position.x=L.x;for(const b of this.beasts){if(b.dead||L.dead)continue;if(Math.abs(b.z-this.laneZ(L.lane))<.3&&Math.abs(b.g.position.x-L.x-.6)<.7){L.dead=1;b.hp--;b.hit=.25;tone({f:mf(62),d:.08,type:'square',lp:1500,v:.07,bus:sfx});
    if(b.hp<=0){b.dead=1;this.kills++;const pts=b.pts*this.level;this.score+=pts;this.fx.burst(b.g.position.clone().add(V3(0,.5,0)),['#3a1a0a','#c8962a','#d8302a'],16,4,.1,{shape:'tet',up:2});this.fx.text(b.g.position.clone().add(V3(0,1.4,0)),'+'+pts,'#3a1a0a',26);
     arp([69,72,76],NOW(),.06,{d:.2,type:'triangle',v:.06,bus:sfx});if(this.kills%12==0){this.level++;banner(this,'Folio '+this.level,['','','dragonets appear','the beasts hurry','a great host'][this.level]||'more marginalia!')}}}}if(L.x>11)L.dead=1}
 this.lances=this.lances.filter(L=>{if(!L.dead)return true;this.scene.remove(L.g);disposeObj(L.g);return false});
 this.spT-=dt;if(this.spT<=0){this.spawn();this.spT=Math.max(.6,2.1-this.level*.15)*rnd(.6,1.3)}
 for(const b of this.beasts){if(b.dead)continue;b.ph+=dt;const hop=b.type=='rabbit'?Math.max(0,Math.sin(b.ph*8)):1;b.g.position.x-=b.sp*dt*(b.type=='rabbit'?hop*1.8:1);
  if(b.g.position.x<-9.5){b.dead=2;this.esc++;tone({f:mf(45),slide:mf(33),d:.6,type:'sawtooth',lp:700,v:.1,bus:sfx});this.fx.text(V3(-9,1,b.z),'ESCAPED!','#d8302a',24);if(this.esc>=5){over(this,'THE BOOK IS LOST');return}}}
 this.beasts=this.beasts.filter(b=>{if(!b.dead)return true;this.scene.remove(b.g);disposeObj(b.g);return false})},
draw(dt){this.kz=damp(this.kz,this.laneZ(this.lane),14,dt);this.k.position.set(-8.6,0,this.kz);this.k.rotation.z=this.cool>.25?-.2:0;
 for(const b of this.beasts){b.g.position.y=b.type=='rabbit'?Math.max(0,Math.sin(b.ph*8))*.35:b.type=='drake'?.3+Math.sin(b.ph*4)*.15:0;if(b.g.userData.sw)b.g.userData.sw.rotation.z=.7+Math.sin(b.ph*10)*.4;b.g.scale.setScalar(1+b.hit*.6);b.hit=Math.max(0,b.hit-dt)}
 this.flame.scale.x=1+Math.sin(T*20)*.1;this.cl.intensity=1.1+Math.sin(T*13)*.1;this.cam.position.set(Math.sin(T*.25)*.4,13,9.5);this.cam.lookAt(0,0,.4);
 this.fx.update(dt);const F="'MedievalSharp',serif";this.fx.hud(this.cam,F,'rgba(240,226,190,.9)');hudBox(14,12,300,64,'rgba(240,226,190,.92)','#c8962a',4);txt('Score '+this.score,30,42,`24px ${F}`,'#3a1a0a');txt('Folio '+this.level,30,66,`18px ${F}`,'#6a3a1a');
 txt('Escaped',W-200,40,`18px ${F}`,'#f0e2be');for(let i=0;i<5;i++){ctx.fillStyle=i<this.esc?'#b8302a':'rgba(240,226,190,.3)';ctx.beginPath();ctx.arc(W-190+i*30,60,10,0,TAU);ctx.fill()}}
}));
