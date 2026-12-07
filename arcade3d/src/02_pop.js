// ---------- 2. POP GALLERY 3D ----------
const POP_POST=`void main(){vec3 c=tx(vUv);c=floor(c*5.+.5)/5.;float l=lum(c);vec2 p=rot2(.785)*gl_FragCoord.xy/(7.*u0.x);vec2 f=fract(p)-.5;float r=sqrt(max(0.,.78-l))*.62;float d=smoothstep(r,r-.1,length(f));
 vec3 col=mix(c*1.06,c*.5,d*.9);float e=dEdge(vUv,1.6*u0.x);col=mix(col,vec3(.04),smoothstep(.03,.08,e));gl_FragColor=vec4(col,1.);}`;
G[1]=(Object.assign(ORIG[1],{post:POP_POST,postU(U){U.u0.value.x=R3.dpr},
init(){const s=newScene(this,'#ffd93a',42,.5,120);this.cam.position.set(0,2.4,12.5);this.cam.lookAt(0,2,0);lights(s,'#ffffff','#a0a0ff',.55,'#ffffff',.6,[-6,10,10]);
 const wallT=ctex('popwall',512,256,(g,w,h)=>{const C=['#ffd93a','#2a6fd8','#ff5fa8','#3ac46a','#e8303a','#7ad8ff'];for(let i=0;i<6;i++){g.fillStyle=C[i];g.fillRect(i*w/6,0,w/6,h);g.fillStyle='rgba(0,0,0,.2)';for(let y=4;y<h;y+=9)for(let x=4+(y%18?4:0);x<w/6;x+=9){g.beginPath();g.arc(i*w/6+x,y,2.2,0,TAU);g.fill()}
  g.strokeStyle='#111';g.lineWidth=8;g.strokeRect(i*w/6+4,4,w/6-8,h-8)}g.fillStyle='#fff';g.font="64px Bangers,sans-serif";g.textAlign='center';g.fillStyle='#111';},{rep:[2,1]});
 mesh(PLN(40,16),MT.toon('#ffffff',{map:wallT}),s,0,5,-8);const fl=mesh(PLN(40,30),MT.toon('#e8303a'),s,0,-1,0);fl.rotation.x=-Math.PI/2;
 const curtain=MT.toon('#e8303a');for(const sx of[-1,1]){const c=mesh(BOX(3,14,1),curtain,s,sx*10.5,5,-1);ol(c,'#111',.06);for(let i=0;i<5;i++)ol(mesh(CYL(.35,.35,14,10),curtain,s,sx*(9.4+i*.5),5,-.4),'#111',.05)}
 const top=mesh(BOX(24,2,1),MT.toon('#2a6fd8'),s,0,10.6,-1);ol(top,'#111',.06);
 this.rows=[];const RC=['#ff5fa8','#3ac46a','#2a6fd8'];for(let r=0;r<3;r++){const y=r*1.75-.4,z=-r*2.2,cnt=mesh(BOX(18,1.1+r*0,1.2),MT.toon(RC[r]),s,0,y,z);ol(cnt,'#111',.05);
  const rail=mesh(CYL(.08,.08,18,8),MT.toon('#ffd93a'),s,0,y+.62,z+.55);rail.rotation.z=Math.PI/2;this.rows.push({y:y+.55,z:z-.1,n:5+r})}
 this.T=[];this.hearts=3;this.combo=0;this.hits=0;this.spawnT=1;this.level=1;this.shot=0},
mk(type){const g=new T3.Group(),k={};const piv=new T3.Group();g.add(piv);
 if(type=='can'){const c=mesh(CYL(.45,.45,1.2,20),MT.toon('#e8303a'),piv,0,.6,0);mesh(CYL(.46,.46,.45,20),MT.toon('#ffffff'),piv,0,.6,0);mesh(CYL(.4,.45,.08,20),MT.toon('#c0c0c8'),piv,0,1.24,0)}
 else if(type=='banana'){const b=mesh(TOR(.7,.22,10,20,Math.PI*.85),MT.toon('#ffe23a'),piv,0,1,0);b.rotation.z=Math.PI*1.08;mesh(CYL(.08,.06,.25,6),MT.toon('#6a4a1a'),piv,-.62,1.18,0)}
 else if(type=='lips'){const L=new T3.Shape();L.moveTo(-1,0);L.bezierCurveTo(-.6,.55,-.2,.55,0,.32);L.bezierCurveTo(.2,.55,.6,.55,1,0);L.bezierCurveTo(.5,-.6,-.5,-.6,-1,0);mesh(extr(L,.25,.08),MT.toon('#ff2a5a'),piv,0,.85,0);mesh(BOX(1.4,.06,.3),MT.toon('#7a0020'),piv,0,.88,.12)}
 else if(type=='star'){mesh(extr(starShape(.8,.36),.22,.06),MT.toon('#ffd93a'),piv,0,.95,0)}
 else{mesh(SPH(.5,18,12),MT.toon('#ffe23a'),piv,0,.55,0).scale.set(1.25,.85,1);mesh(SPH(.33,16,12),MT.toon('#ffe23a'),piv,.42,1.1,0);const bk=mesh(CONE(.13,.35,10),MT.toon('#ff8a1a'),piv,.82,1.06,0);bk.rotation.z=-Math.PI/2;
  for(const e of[-1,1])mesh(SPH(.06,8,6),MT.bas('#111'),piv,.55,1.2,e*.22)}
 const post=mesh(CYL(.06,.06,.6,6),MT.toon('#666'),piv,0,-.2,0);ol(piv,'#111',.045);return g},
spawn(){const free=[];this.rows.forEach((r,ri)=>{for(let i=0;i<r.n;i++)if(!this.T.some(t=>t.r==ri&&t.i==i))free.push([ri,i])});if(!free.length)return;const[ri,i]=pick(free),r=this.rows[ri];
 const duck=R()<Math.min(.3,.12+this.level*.03),type=duck?'duck':pick(['can','banana','lips','star']),g=this.mk(type),x=(i-(r.n-1)/2)*(16/r.n);g.position.set(x,r.y,r.z);g.rotation.x=-Math.PI/2;this.scene.add(g);
 const life=Math.max(1.1,2.6-this.level*.14)*(duck?1.4:1)*(ri==2?1.15:1);this.T.push({g,r:ri,i,type,t:0,life,st:0,dir:R()<.5?-1:1,x,v:ri==1&&this.level>2?rnd(-1,1)*1.5:0});tone({f:mf(64+ri*5),d:.06,type:'square',lp:2000,v:.03,bus:sfx})},
lose(why,p){this.hearts--;this.combo=0;tone({f:mf(52),slide:mf(40),d:.35,type:'sawtooth',lp:900,v:.1,bus:sfx});this.fx.text(p,why,'#ffffff',30,1);if(this.hearts<=0)over(this,'GALLERY CLOSED')},
update(dt){this.spawnT-=dt;const cap=Math.min(7,2+Math.floor(this.level/1.5));if(this.spawnT<=0&&this.T.filter(t=>t.st<2).length<cap){this.spawn();this.spawnT=Math.max(.35,1.1-this.level*.08)*rnd(.6,1.3)}
 for(const t of this.T){t.t+=dt;if(t.st==0){t.g.rotation.x=Math.min(0,t.g.rotation.x+dt*9);if(t.g.rotation.x>=0)t.st=1}else if(t.st==1){if(t.v){t.x+=t.v*dt;if(Math.abs(t.x)>7)t.v*=-1;t.g.position.x=t.x}
   if(t.t>t.life){t.st=2;if(t.type!='duck'){this.lose('MISSED!',t.g.position.clone().add(V3(0,1.6,0)))}}}else if(t.st==2){t.g.rotation.x-=dt*8;if(t.g.rotation.x<-Math.PI/2)t.st=4}
  else if(t.st==3){t.g.rotation.x-=dt*14;t.g.position.y-=dt*2;if(t.g.rotation.x<-Math.PI*.9)t.st=4}}
 this.T=this.T.filter(t=>{if(t.st<4)return true;this.scene.remove(t.g);disposeObj(t.g);return false});
 if(M.click){this.shot=.12;nz({f:2500,f2:400,ft:'bandpass',d:.12,v:.25,bus:sfx});const hit=mpick(this.cam,this.T.filter(t=>t.st<2).map(t=>t.g));
  if(hit){let o=hit.object;const t=this.T.find(q=>{let f=false;q.g.traverse(n=>{if(n===o)f=true});return f});
   if(t){t.st=3;const p=hit.point;if(t.type=='duck'){this.fx.burst(p,['#ffe23a','#ffffff'],14,6,.12,{up:2});this.lose('NOT THE DUCK!',p.clone().add(V3(0,1,0)))}
    else{this.combo++;this.hits++;const mult=Math.min(8,1+Math.floor(this.combo/3)),pts=100*mult*(t.r+1);this.score+=pts;
     this.fx.burst(p,['#e8303a','#ffd93a','#2a6fd8','#ffffff'],18,7,.13,{up:2,kind:'toon'});this.fx.text(p.clone().add(V3(0,.6,0)),pick(['POW!','BAM!','ZAP!','WHAM!','POP!'])+' +'+pts,'#ffd93a',34,1);
     tone({f:mf(76+Math.min(12,this.combo)),d:.12,type:'square',lp:3000,v:.06,bus:sfx});if(this.hits%15==0){this.level++;banner(this,'Round '+this.level,['','','targets get quicker','the middle row slides','more at once'][this.level]||'faster and faster!')}}}}
  else this.combo=0}},
draw(dt){this.shot=Math.max(0,this.shot-dt);const k=this.shot*.6;this.cam.position.set(Math.sin(T*.4)*.3+(M.x/W-.5)*.6,2.4+k,12.5);this.cam.lookAt((M.x/W-.5)*.8,2,0);
 for(const t of this.T)if(t.st==1)t.g.children[0].rotation.y=Math.sin(t.t*5)*.25;this.fx.update(dt);const F="'Bangers',cursive";this.fx.hud(this.cam,F,'#111');
 hudBox(14,12,250,62,'#fff','#111',4);txt('SCORE '+this.score,28,44,`32px ${F}`,'#e8303a');hearts(156,58,this.hearts,3,'#e8303a',18);txt('x'+Math.min(8,1+Math.floor(this.combo/3)),28,68,`22px ${F}`,'#2a6fd8');
 txt('ROUND '+this.level,W-24,44,`30px ${F}`,'#111','right');if(!this.title&&!this.over){ctx.strokeStyle='#111';ctx.lineWidth=4;ctx.beginPath();ctx.arc(M.x,M.y,16,0,TAU);ctx.moveTo(M.x-26,M.y);ctx.lineTo(M.x-8,M.y);ctx.moveTo(M.x+8,M.y);ctx.lineTo(M.x+26,M.y);ctx.moveTo(M.x,M.y-26);ctx.lineTo(M.x,M.y-8);ctx.moveTo(M.x,M.y+8);ctx.lineTo(M.x,M.y+26);ctx.stroke();ctx.strokeStyle='#ffd93a';ctx.lineWidth=2;ctx.stroke()}}
}));
