// ---------- 18. LCD MAILROOM 3D (a handheld on your desk) ----------
G[17]=(Object.assign(ORIG[17],{
init(){const s=newScene(this,'#1a1210',36,.3,100);this.cam.position.set(0,7,14);this.cam.lookAt(0,0,0);s.add(new T3.HemisphereLight('#ffe8d0','#3a2a20',.5));
 const lamp=new T3.SpotLight('#fff0d0',1.6,60,.7,.5);lamp.position.set(-6,14,6);lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);s.add(lamp);s.add(lamp.target);
 const desk=mesh(PLN(60,40),MT.lam('#ffffff',{map:TX.tableWood||ctex('tableWood',512,512,(g,w,h)=>{g.fillStyle='#8a5a32';g.fillRect(0,0,w,h);for(let i=0;i<140;i++){g.strokeStyle=`rgba(${R()<.5?'60,30,10':'200,140,80'},${rnd(.05,.2)})`;g.lineWidth=rnd(1,4);const y=R()*h;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+rnd(-20,20),w*.6,y+rnd(-20,20),w,y+rnd(-10,10));g.stroke()}},{rep:[3,3]})}),s,0,-.5,0);desk.rotation.x=-Math.PI/2;desk.receiveShadow=true;
 const dev=this.dev=grp(s);const body=new T3.Shape(),bw=7.4,bh=4.4,r=.5;body.moveTo(-bw/2+r,-bh/2);body.lineTo(bw/2-r,-bh/2);body.quadraticCurveTo(bw/2,-bh/2,bw/2,-bh/2+r);body.lineTo(bw/2,bh/2-r);body.quadraticCurveTo(bw/2,bh/2,bw/2-r,bh/2);body.lineTo(-bw/2+r,bh/2);body.quadraticCurveTo(-bw/2,bh/2,-bw/2,bh/2-r);body.lineTo(-bw/2,-bh/2+r);body.quadraticCurveTo(-bw/2,-bh/2,-bw/2+r,-bh/2);
 const bm=mesh(extr(body,.5,.15,3),MT.phong('#7a1e22',{shininess:60,specular:'#663333'}),dev);bm.rotation.x=-Math.PI/2;bm.castShadow=true;
 mesh(BOX(5.4,.06,3.1),MT.phong('#d8b860',{shininess:80}),dev,0,.4,-.15);mesh(BOX(5,.08,2.7),MT.phong('#2a2a2a'),dev,0,.42,-.15);
 this.lcd=dynTex(760,360);this.lcd.t.anisotropy=8;const scr=mesh(PLN(4.6,2.18),MT.bas('#ffffff',{map:this.lcd.t}),dev,0,.47,-.15);scr.rotation.x=-Math.PI/2;
 const glass=mesh(PLN(4.6,2.18),MT.phong('#ffffff',{transparent:true,opacity:.12,shininess:120,specular:'#ffffff'}),dev,0,.48,-.15);glass.rotation.x=-Math.PI/2;
 this.btn={};const bmat=MT.phong('#e8d8a0',{shininess:50});for(const[k,x,z]of[['l',-3.05,.9],['r',-2.35,.9],['u',2.7,.6],['d',2.7,1.25]]){const b=mesh(CYL(.26,.26,.2,20),bmat,dev,x,.38,z);b.castShadow=true;this.btn[k]=b}
 const lab=ctex('lcdLabel',512,64,(g,w,h)=>{g.fillStyle='#d8b860';g.font="bold 30px Silkscreen,monospace";g.textAlign='center';g.fillText('POCKET · LCD · MAILROOM',w/2,42)});const lb=mesh(PLN(3.6,.45),MT.bas('#ffffff',{map:lab,transparent:true}),dev,0,.28,-1.95);lb.rotation.x=-Math.PI/2;
 for(let i=0;i<5;i++){const sp=mesh(BOX(.08,.02,.5),MT.bas('#3a0a0a'),dev,2.4+i*.2,.27,-1.4)}const pen=grp(s,-6,-.35,2);mesh(CYL(.08,.08,4,8),MT.phong('#2a4a9a'),pen).rotation.set(0,.4,Math.PI/2);const mug=grp(s,6.5,-.5,-2.5);mesh(CYL(.9,.8,2,20),MT.phong('#e8e0d0'),mug,0,1,0);mesh(TOR(.5,.12,8,16),MT.phong('#e8e0d0'),mug,.95,1,0);shad(mug);
 this.side=-1;this.hi=1;this.ps=[];this.tick=0;this.miss=0;this.broken=[];this.caught=0;this.level=1;this.lw=760;this.lh=360;this.lx=0;this.ly=0},
end(ch){const cx=this.lx+this.lw/2,y0=this.ly;return{x:cx+(ch<2?-1:1)*92,y:y0+(ch%2?250:150)}},
start(ch){const y0=this.ly;return{x:this.lx+(ch<2?40:this.lw-40),y:y0+(ch%2?160:50)}},
ppos(ch,k){const a=this.start(ch),b=this.end(ch);return{x:lerp(a.x,b.x,k/4.6),y:lerp(a.y,b.y,k/4.6)-12}},
step(){for(const q of this.ps)q.k++;const arr=this.ps.filter(q=>q.k>=5);this.ps=this.ps.filter(q=>q.k<5);
 for(const q of arr){const pose=(this.side>0?2:0)+(this.hi?0:1);if(pose==q.ch){this.caught++;this.score=this.caught;tone({f:2400,d:.05,type:'square',v:.05,bus:sfx});tone({t:NOW()+.06,f:3200,d:.05,type:'square',v:.05,bus:sfx});
   if(this.caught%100==0){this.miss=0;banner(this,'BONUS!','misses cleared',1.2)}if(this.caught%25==0){this.level++;banner(this,'SHIFT '+this.level,'faster!',1)}}
  else{this.miss++;this.broken.push({ch:q.ch,t:1.2});tone({f:180,d:.5,type:'square',v:.06,bus:sfx});if(this.miss>=3){over(this,"YOU'RE FIRED!");return}}}
 const maxP=Math.min(6,1+Math.floor(this.caught/12));if(this.ps.length<maxP&&(R()<.5||!this.ps.length)){const ch=ri(0,3);if(!this.ps.some(q=>q.ch==ch&&q.k<2))this.ps.push({ch,k:0})}
 for(const q of this.ps)tone({f:[1200,1000,1500,1300][q.ch],d:.02,type:'square',v:.02,bus:sfx})},
update(dt){if(P('arrowleft','a'))this.side=-1;if(P('arrowright','d'))this.side=1;if(P('arrowup','w'))this.hi=1;if(P('arrowdown','s'))this.hi=0;
 if(PAD.on||TOUCH){if(K('arrowleft'))this.side=-1;if(K('arrowright'))this.side=1}
 if(M.click){const h=mpick(this.cam,Object.values(this.btn));if(h){const k=Object.keys(this.btn).find(q=>this.btn[q]===h.object);if(k=='l')this.side=-1;if(k=='r')this.side=1;if(k=='u')this.hi=1;if(k=='d')this.hi=0}}
 this.tick+=dt;const iv=Math.max(.26,.7-this.caught*.0045);if(this.tick>=iv){this.tick=0;this.step()}for(const b of this.broken)b.t-=dt;this.broken=this.broken.filter(b=>b.t>0)},
seg(c,x,y,s,str,on,off){const S={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'},w=s,h=s*2,t=s*.22;
 const sg={a:[0,0,1,0],b:[1,0,1,1],c:[1,1,1,2],d:[0,2,1,2],e:[0,1,0,2],f:[0,0,0,1],g:[0,1,1,1]};[...str].forEach((ch,i)=>{const ox=x+i*(w+s*.6);for(const k in sg){const[a,b,cc,d]=sg[k],lit=S[ch]&&S[ch].includes(k);c.fillStyle=lit?on:off;
  const x1=ox+a*w,y1=y+b*h/2,x2=ox+cc*w,y2=y+d*h/2;if(y1==y2)c.fillRect(x1+t,y1-t/2,x2-x1-t*2,t);else c.fillRect(x1-t/2,y1+t,t,y2-y1-t*2)}})},
lcdScene(c,ON,GH,sh){const lx=0,ly=0,lw=this.lw,lh=this.lh,cx=lw/2;if(!sh){c.fillStyle='rgba(255,255,255,.06)';c.fillRect(0,0,lw,lh*.4)}
 this.seg(c,lw-130,18,14,String(this.caught%1000).padStart(3,'0'),ON,GH);c.font="11px Silkscreen,monospace";c.fillStyle=ON;c.fillText('MISS',18,28);for(let i=0;i<3;i++){c.fillStyle=i<this.miss?ON:GH;c.beginPath();c.moveTo(70+i*24,16);c.lineTo(82+i*24,30);c.lineTo(76+i*24,30);c.fill();c.fillRect(70+i*24,30,14,4)}
 for(let ch=0;ch<4;ch++){const a=this.start(ch),b=this.end(ch);c.strokeStyle=ON;c.lineWidth=3;c.beginPath();c.moveTo(a.x,a.y+8);c.lineTo(b.x+(ch<2?-14:14),b.y+8);c.stroke();
  for(let k=0;k<5;k++){const p=this.ppos(ch,k),lit=this.ps.some(q=>q.ch==ch&&q.k==k);c.fillStyle=lit?ON:GH;c.save();c.translate(p.x,p.y);c.rotate((ch<2?1:-1)*.38);c.fillRect(-11,-9,22,16);if(lit){c.fillStyle='#b8c4a0';c.fillRect(-1,-9,2,16);c.fillRect(-11,-2,22,2)}c.restore()}}
 for(let ch=0;ch<4;ch++){const bx=cx+(ch<2?-1:1)*(150+(ch%2)*40),by=lh-34,lit=this.broken.some(b=>b.ch==ch&&Math.floor(b.t*6)%2==0);c.fillStyle=lit?ON:GH;c.beginPath();c.moveTo(bx-16,by+10);c.lineTo(bx-10,by-4);c.lineTo(bx-3,by+2);c.lineTo(bx+4,by-6);c.lineTo(bx+16,by+10);c.fill();c.fillRect(bx-18,by+10,36,4)}
 const fy=lh-40;for(const sd of[-1,1])for(const hi of[1,0]){const lit=this.side==sd&&this.hi==hi;c.fillStyle=lit?ON:GH;c.strokeStyle=lit?ON:GH;c.lineWidth=5;c.lineCap='round';
  const e=this.end((sd>0?2:0)+(hi?0:1)),hx=e.x-sd*8,hy=e.y+2;c.beginPath();c.moveTo(cx+sd*14,fy-120);c.lineTo(hx,hy);c.stroke();c.fillRect(hx-16,hy,32,10);c.fillRect(hx-16,hy-8,4,10);c.fillRect(hx+12,hy-8,4,10)}
 c.lineCap='butt';c.fillStyle=ON;c.beginPath();c.arc(cx,fy-160,20,0,TAU);c.fill();c.fillStyle='#b8c4a0';c.fillRect(cx+(this.side*6)-3,fy-166,4,4);c.fillStyle=ON;c.fillRect(cx-24,fy-180,48,6);c.fillRect(cx-16,fy-190,32,12);
 c.fillRect(cx-18,fy-138,36,64);c.fillRect(cx-18,fy-74,14,60);c.fillRect(cx+4,fy-74,14,60);c.fillRect(cx-26,fy-16,22,8);c.fillRect(cx+4,fy-16,22,8);c.fillRect(10,lh-8,lw-20,3)},
draw(dt){const c=this.lcd.g,lw=this.lw,lh=this.lh;const lg=c.createLinearGradient(0,0,lw,lh);lg.addColorStop(0,'#c4cfae');lg.addColorStop(1,'#a8b48e');c.fillStyle=lg;c.fillRect(0,0,lw,lh);
 c.save();c.translate(3,3);c.globalAlpha=.22;this.lcdScene(c,'#4a5040','rgba(26,30,20,.0)',true);c.restore();c.globalAlpha=1;this.lcdScene(c,'#1a1e14','rgba(26,30,20,.07)',false);this.lcd.t.needsUpdate=true;
 const pr={l:K('arrowleft','a'),r:K('arrowright','d'),u:K('arrowup','w'),d:K('arrowdown','s')};for(const k in this.btn)this.btn[k].position.y=damp(this.btn[k].position.y,pr[k]||(M.down&&this._pk==k)?.3:.38,30,dt);
 this.dev.rotation.y=damp(this.dev.rotation.y,this.side*.05,3,dt);this.dev.rotation.x=Math.sin(T*.5)*.01;this.cam.position.set(Math.sin(T*.15)*1.2,7.4,7.6);this.cam.lookAt(0,0,-.1);
 const F="'Silkscreen',monospace";txt('LEVEL '+this.level+'  ·  CAUGHT '+this.caught,W/2,H-20,`15px ${F}`,'#e8d8a0','center')}
}));
