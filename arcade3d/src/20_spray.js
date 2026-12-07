// ---------- 20. SPRAY RUNNER 3D ----------
const brickTex=()=>ctex('brick',512,256,(g,w,h)=>{g.fillStyle='#4a2420';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=32)for(let x=-(y/32%2)*32;x<w;x+=64){g.fillStyle=`hsl(${8+R()*10},${35+R()*20}%,${28+R()*14}%)`;g.fillRect(x+2,y+2,60,28)}
 for(let i=0;i<300;i++){g.fillStyle=`rgba(0,0,0,${R()*.2})`;g.fillRect(R()*w,R()*h,rnd(2,8),rnd(2,8))}},{rep:[1,1]});
const tagTex=k=>ctex('tag'+k,512,320,(g,w,h)=>{const C=[['#ff3a8a','#ffd23a'],['#3ae0c8','#8a5ae8'],['#ffd23a','#ff7a2a'],['#8a5ae8','#3ae0c8'],['#ff7a2a','#ff3a8a'],['#40ff80','#2a6ad8']][k%6];g.fillStyle='#d8d0c0';g.fillRect(0,0,w,h);
 for(let i=0;i<12;i++){g.fillStyle=C[i%2]+'55';g.beginPath();g.arc(rnd(0,w),rnd(0,h),rnd(30,90),0,TAU);g.fill()}const word=['DUB','IRIE','BASS','SKANK','ECHO','RIDDIM','YARD','ROOTS'][k%8];g.font="150px 'Permanent Marker',cursive";g.textAlign='center';g.textBaseline='middle';
 g.save();g.translate(w/2,h/2);g.rotate(rnd(-.15,.1));g.lineJoin='round';g.lineWidth=26;g.strokeStyle='#111';g.strokeText(word,0,0);g.lineWidth=12;g.strokeStyle='#fff';g.strokeText(word,0,0);const gr=g.createLinearGradient(0,-60,0,60);gr.addColorStop(0,C[0]);gr.addColorStop(1,C[1]);g.fillStyle=gr;g.fillText(word,0,0);g.restore();
 for(let i=0;i<14;i++){const x=rnd(60,w-60),y=rnd(h*.55,h*.7);g.fillStyle=C[0];g.fillRect(x,y,5,rnd(20,70));g.beginPath();g.arc(x+2.5,y+60,4,0,TAU);g.fill()}g.font="40px 'Permanent Marker',cursive";g.fillStyle='#111';g.fillText('★',w-60,h-40)});
G[19]=(Object.assign(ORIG[19],{
init(){const s=newScene(this,'#1a1030',48,.3,120);s.fog=new T3.Fog('#1a1030',22,60);s.add(new T3.HemisphereLight('#8a7ad8','#2a1a20',.55));const d=new T3.DirectionalLight('#ffb070',.45);d.position.set(-6,10,8);s.add(d);
 this.lamps=[0,1,2].map(i=>{const l=new T3.PointLight('#ffb050',1.6,16,1.6);s.add(l);return l});this.siren=new T3.PointLight('#ff2040',0,30);s.add(this.siren);
 const road=mesh(PLN(400,14),MT.lam('#2a2a34'),s,150,0,2);road.rotation.x=-Math.PI/2;this.road=road;mesh(PLN(400,.2),MT.bas('#ffd23a'),s,150,.01,4.2).rotation.x=-Math.PI/2;
 this.walls=[];this.wx=-12;this.obs=[];this.cans=[];this.p={x:0,y:0,vy:0,slide:0,inv:0};this.hits=3;this.paint=3;this.tags=0;this.cansGot=0;this.dist=0;this.speed=8;this.ox=18;this.level=1;
 const pl=this.pl=grp(s);const hood=MT.toon('#ff3a8a'),pant=MT.toon('#2a3a6a'),skin=MT.toon('#c88a5a');this.body=mesh(CAP(.32,.6,4,10),hood,pl,0,1.15,0);this.head=mesh(SPH(.25,12,10),skin,pl,0,1.82,0);
 const cap=mesh(CYL(.27,.27,.12,12),MT.toon('#3ae0c8'),this.head,0,.18,0);mesh(BOX(.3,.04,.25),MT.toon('#3ae0c8'),this.head,.22,.14,0);
 this.legs=[0,1].map(i=>{const l=grp(pl,0,.75,i?.14:-.14);mesh(BOX(.18,.75,.18),pant,l,0,-.37,0);mesh(BOX(.32,.14,.2),MT.toon('#ffffff'),l,.07,-.75,0);return l});
 this.arms=[0,1].map(i=>{const a=grp(pl,0,1.45,i?.38:-.38);mesh(BOX(.15,.6,.15),hood,a,0,-.3,0);return a});const can=mesh(CYL(.07,.07,.28,8),MT.toon('#ffd23a'),this.arms[1],.05,-.62,0);
 ol(pl,'#111',.025);this.trailT=0;for(let i=0;i<5;i++)this.addWall()},
addWall(){const s=this.scene,x=this.wx,g=grp(s,x,0,-.5),blank=R()<.45&&x>10;const w=mesh(BOX(6,5,.6),MT.lam('#ffffff',{map:brickTex()}),g,3,2.5,0);
 const W={g,x,blank,tagged:false};if(blank){W.panel=mesh(PLN(4.4,2.75),MT.lam('#d8d0c0'),g,3,1.9,.31)}else if(R()<.5){mesh(PLN(3,1.9),MT.lam('#ffffff',{map:tagTex(ri(0,7))}),g,3,2.2,.31)}
 if(R()<.4){const pipe=mesh(CYL(.08,.08,5,6),MT.lam('#555'),g,rnd(.5,5.5),2.5,.4)}if(R()<.5){const win=mesh(PLN(1,.8),MT.bas(R()<.5?'#ffd080':'#2a2a3a'),g,rnd(1,5),4.2,.31)}
 this.walls.push(W);this.wx+=6},
spawn(){const x=this.ox,r=R(),lv=this.level;if(r<.4){const g=grp(this.scene,x,0,.6);mesh(BOX(1,1.1,1),MT.toon(pick(['#2a6a4a','#3a4a8a','#6a3a2a'])),g,0,.55,0);mesh(BOX(1.1,.12,1.1),MT.toon('#1a1a1a'),g,0,1.15,0);ol(g,'#111',.03);this.obs.push({g,x,type:'bin',y0:0,y1:1.2})}
 else if(r<.62){const g=grp(this.scene,x,0,.6);mesh(BOX(.1,3,.1),MT.toon('#888'),g,0,1.5,-.6);const sg=mesh(BOX(1.4,.8,.1),MT.toon('#e8302a'),g,0,2.1,0);mesh(PLN(1.1,.3),MT.bas('#ffffff'),g,0,2.1,.06);ol(g,'#111',.03);this.obs.push({g,x,type:'sign',y0:1.25,y1:2.6})}
 else if(r<.8&&lv>1){const g=grp(this.scene,x,1.75,.6);mesh(BOX(.8,.25,.8),MT.toon('#3a3a4a'),g);for(const[a,b]of[[-.45,-.45],[.45,-.45],[-.45,.45],[.45,.45]]){mesh(CYL(.25,.25,.03,10),MT.toon('#aaa',{transparent:true,opacity:.6}),g,a,.18,b)}mesh(SPH(.1,8,6),MT.bas('#ff2040'),g,0,-.15,.35);ol(g,'#111',.03);this.obs.push({g,x,type:'drone',y0:1.3,y1:2.3})}
 else{const g=grp(this.scene,x,rnd(.8,2.6),.6);const c=pick(['#ff3a8a','#3ae0c8','#ffd23a']);mesh(CYL(.18,.18,.55,12),MT.toon(c),g);mesh(CYL(.08,.1,.15,8),MT.toon('#ffffff'),g,0,.35,0);ol(g,'#111',.03);this.cans.push({g,x})}
 this.ox+=Math.max(4.2,rnd(6,10)-lv*.4)*(this.speed/9)},
update(dt){const p=this.p;this.speed=Math.min(17,8+this.dist/90);const dx=this.speed*dt;p.x+=dx;this.dist+=dx;p.inv=Math.max(0,p.inv-dt);
 if(P('arrowup','w','space')&&p.y<=0){p.vy=9.4;p.slide=0;tone({f:mf(62),slide:mf(74),d:.12,type:'square',lp:1200,v:.05,bus:sfx})}if(P('arrowdown','s')){p.slide=.65;if(p.y>0)p.vy=Math.min(p.vy,-12);nz({f:1500,ft:'bandpass',d:.2,v:.06,bus:sfx})}
 p.vy-=26*dt;p.y=Math.max(0,p.y+p.vy*dt);if(p.y<=0)p.vy=Math.max(0,p.vy);p.slide=Math.max(0,p.slide-dt);
 while(this.ox<p.x+40)this.spawn();while(this.wx<p.x+36)this.addWall();const ph=p.slide>0&&p.y<=0?.85:1.9;
 for(const o of this.obs){if(o.hit)continue;if(Math.abs(o.x-p.x)<.75){const top=p.y+ph;if(top>o.y0+.05&&p.y<o.y1-.05&&!p.inv){o.hit=1;this.hits--;p.inv=1.3;this.fx.burst(V3(p.x,p.y+1,.6),['#ff3a8a','#ffffff','#ffd23a'],16,5,.12,{up:2});tone({f:mf(40),slide:mf(28),d:.5,type:'sawtooth',lp:700,v:.14,bus:sfx});if(this.hits<=0){over(this,'BUSTED!');return}}}}
 for(const c of this.cans){if(!c.got&&Math.abs(c.x-p.x)<.7&&c.g.position.y>p.y-.2&&c.g.position.y<p.y+ph+.3){c.got=1;c.g.visible=false;this.paint=Math.min(9,this.paint+3);this.cansGot++;this.fx.burst(c.g.position,['#ff3a8a','#3ae0c8','#ffd23a'],12,3,.1,{kind:'toon'});arp([67,71,74],NOW(),.05,{d:.1,type:'square',lp:2000,v:.05,bus:sfx})}}
 for(const w of this.walls){if(w.blank&&!w.tagged&&this.paint>0&&p.x>w.x+1.5&&p.x<w.x+4.5){w.tagged=true;this.paint--;this.tags++;w.panel.material.map=tagTex(this.tags+ri(0,5));w.panel.material.color.set('#ffffff');w.panel.material.needsUpdate=true;this.tagAnim=w.panel;w.panel.scale.set(.01,.01,1);
  this.fx.burst(V3(w.x+3,1.9,0),['#ff3a8a','#3ae0c8','#ffd23a','#8a5ae8'],20,3,.1,{kind:'toon',g:2});this.fx.text(V3(w.x+3,3.6,0),'TAGGED! +100','#ffffff',28);nz({f:3000,ft:'highpass',d:.5,v:.12,bus:sfx});tone({f:mf(79),d:.2,type:'square',lp:2500,v:.05,bus:sfx})}}
 const cut=p.x-14;this.obs=this.obs.filter(o=>{if(o.x>cut)return true;this.scene.remove(o.g);disposeObj(o.g);return false});this.cans=this.cans.filter(c=>{if(c.x>cut&&!c.got)return true;this.scene.remove(c.g);disposeObj(c.g);return false});
 this.walls=this.walls.filter(w=>{if(w.x>cut-6)return true;this.scene.remove(w.g);disposeObj(w.g);return false});
 this.score=Math.floor(this.dist*2)+this.tags*100+this.cansGot*25;const lv=1+Math.floor(this.dist/180);if(lv>this.level){this.level=lv;banner(this,'Block '+lv,['','','drones overhead','faster feet','the heat is on'][lv]||'run, tagger, run!')}},
draw(dt){const p=this.p;this.pl.position.set(p.x,p.y,.6);const sl=p.slide>0&&p.y<=0,run=T*this.speed*1.6;this.pl.rotation.z=sl?.9:0;this.pl.position.y=p.y+(sl?.25:0);
 this.legs.forEach((l,i)=>l.rotation.z=p.y>0?(i?.6:-.5):Math.sin(run+i*Math.PI)*.8);this.arms.forEach((a,i)=>a.rotation.z=p.y>0?-2.4+i*.3:Math.sin(run+i*Math.PI+Math.PI)*.7);this.pl.visible=!(p.inv&&Math.floor(T*14)%2);
 for(const o of this.obs)if(o.type=='drone'){o.g.position.y=1.75+Math.sin(T*4+o.x)*.08;o.g.rotation.y+=dt*2}for(const c of this.cans)c.g.rotation.y+=dt*3;if(this.tagAnim){const s=Math.min(1,this.tagAnim.scale.x+dt*5);this.tagAnim.scale.set(s,s,1);if(s>=1)this.tagAnim=null}
 this.lamps.forEach((l,i)=>{const lx=Math.floor(p.x/12)*12+i*12;l.position.set(lx,4.5,1.5)});const sw=Math.sin(T*.3);this.siren.intensity=sw>.6?(Math.floor(T*6)%2?3:0):0;this.siren.color.set(Math.floor(T*3)%2?'#ff2040':'#2060ff');this.siren.position.set(p.x-10,3,4);
 this.road.position.x=p.x+100;this.cam.position.set(p.x+1.5,3.4,10.5);this.cam.lookAt(p.x+4.5,1.7,0);this.fx.update(dt);const F="'Permanent Marker',cursive";this.fx.hud(this.cam,F,'rgba(20,10,30,.8)');
 txt('SCORE '+this.score,24,42,`28px ${F}`,'#ffffff');txt('block '+this.level+'  ·  tags '+this.tags,24,70,`20px ${F}`,'#3ae0c8');hearts(W-120,36,this.hits,3,'#ff3a8a',24);
 txt('paint',W-250,74,`18px ${F}`,'#ffd23a');for(let i=0;i<9;i++){ctx.fillStyle=i<this.paint?['#ff3a8a','#3ae0c8','#ffd23a'][i%3]:'rgba(255,255,255,.15)';ctx.fillRect(W-190+i*18,62,12,16)}}
}));
