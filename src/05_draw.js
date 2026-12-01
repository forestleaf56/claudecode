/* ============ FRAME RENDERING ============ */
function worldToScreen(x,y){const p=iso(x,y);const z=CAM.z*R.dpr;return {x:(p.x-CAM.x)*z+R.W/2,y:(p.y-CAM.y)*z+R.H/2}}
function screenToWorld(sx,sy){const z=CAM.z*R.dpr;const wx=(sx*R.dpr-R.W/2)/z+CAM.x,wy=(sy*R.dpr-R.H/2)/z+CAM.y;return unIso(wx,wy)}
R.frame=function(dt){const c=this.ctx,Wd=this.W,Hd=this.H;this.t+=dt;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle='#050403';c.fillRect(0,0,Wd,Hd);
 if(!W.map)return;const m=W.map,z=CAM.z*this.dpr;CAM.shake*=Math.pow(.02,dt);if(CAM.shake<.3)CAM.shake=0;
 const shx=CAM.shake?rnd(-1,1)*CAM.shake:0,shy=CAM.shake?rnd(-1,1)*CAM.shake:0;const tx=Wd/2-CAM.x*z+shx,ty=Hd/2-CAM.y*z+shy;
 c.setTransform(z,0,0,z,tx,ty);
 const vx0=CAM.x-Wd/2/z-40,vy0=CAM.y-Hd/2/z-40,vw=Wd/z+80,vh=Hd/z+200;
 const sx0=Math.max(0,vx0+this.bgOff.x),sy0=Math.max(0,vy0+this.bgOff.y),sw=Math.min(this.bg.width-sx0,vw),sh=Math.min(this.bg.height-sy0,vh);
 if(sw>0&&sh>0)c.drawImage(this.bg,sx0,sy0,sw,sh,sx0-this.bgOff.x,sy0-this.bgOff.y,sw,sh);
 const inView=(x,y,pad=60)=>{const p=iso(x,y);return p.x>vx0-pad&&p.x<vx0+vw+pad&&p.y>vy0-pad&&p.y<vy0+vh+pad};
 // water shimmer
 c.globalAlpha=.18;c.strokeStyle='#bfe0e8';c.lineWidth=1;const tt=this.t;
 if(m.def.water)for(let i=0;i<40;i++){const x=Math.floor(h2(i,Math.floor(tt*.5+i*.13),5)*m.w),y=Math.floor(h2(i,Math.floor(tt*.5+i*.13),9)*m.h);if(m.s[y*m.w+x]===2&&inView(x,y)){const p=iso(x+.5,y+.5),ph=(tt*.5+i*.13)%1;c.globalAlpha=.25*Math.sin(ph*Math.PI);c.beginPath();c.moveTo(p.x-8,p.y);c.quadraticCurveTo(p.x,p.y-2,p.x+8,p.y);c.stroke()}}
 c.globalAlpha=1;
 // decals: selection & targets
 W.actors.forEach(a=>{if(a.dead&&a.team!=='party')return;if(!inView(a.x,a.y))return;const p=iso(a.x,a.y);
  if(a.team==='party'&&a.sel){ring(c,p.x,p.y,15*(a.big||1),'#9fe070',.9)}else if(a===UI.hover&&a.team==='enemy'&&!a.dead)ring(c,p.x,p.y,15*(a.big||1),'#e06040',.8);else if(a===UI.hover&&a.team==='neutral')ring(c,p.x,p.y,15,'#e5c27a',.7);
  if(a.team==='enemy'&&W.party.some(pm=>pm.sel&&pm.order&&pm.order.t==='attack'&&pm.order.target===a))ring(c,p.x,p.y,18*(a.big||1),'#ff4030',.5+Math.sin(tt*6)*.2)});
 if(W.moveMark&&W.moveMark.t>0){const p=iso(W.moveMark.x,W.moveMark.y);const k=W.moveMark.t;ring(c,p.x,p.y,6+(1-k)*10,'#e5c27a',k);W.moveMark.t-=dt*1.5}
 if(UI.targeting&&UI.cursorW){const ab=ABIL[UI.targeting.ab];const p=iso(UI.cursorW.x,UI.cursorW.y);if(ab.radius&&ab.tgt==='ground'){c.globalAlpha=.25;c.fillStyle='#e5c27a';c.beginPath();c.ellipse(p.x,p.y,ab.radius*wr(UI.targeting.c)*TW*.707,ab.radius*wr(UI.targeting.c)*TH*.707,0,0,7);c.fill();c.globalAlpha=.8;c.strokeStyle='#ffe0a0';c.lineWidth=1.5;c.stroke();c.globalAlpha=1}
  const cp=iso(UI.targeting.c.x,UI.targeting.c.y);c.globalAlpha=.25;c.strokeStyle='#9fd0ff';c.setLineDash([6,6]);c.beginPath();c.ellipse(cp.x,cp.y,ab.range*TW*.707,ab.range*TH*.707,0,0,7);c.stroke();c.setLineDash([]);c.globalAlpha=1}
 W.zones.forEach(zn=>{const p=iso(zn.x,zn.y);c.globalAlpha=.18+.06*Math.sin(tt*4);c.fillStyle=zn.col;c.beginPath();c.ellipse(p.x,p.y,zn.r*TW*.707,zn.r*TH*.707,0,0,7);c.fill();c.globalAlpha=1});
 // depth sorted list
 const L=[];const wsp=this.sprites['wall_'+(m.def.wall||'stone')];
 const ex=W.explored,mw=m.w;const seen=(x,y)=>{const i=Math.floor(y)*mw+Math.floor(x);return ex[i]||ex[i+1]||ex[i+mw]||ex[i-1]||ex[i-mw]};
 if(m.wallTiles)for(const w of m.wallTiles){if(inView(w.x,w.y,100)&&seen(w.x,w.y))L.push({d:w.x+w.y,k:0,o:w})}
 for(const p of m.props){if(p.t==='house'){if(inView(p.x+p.w/2,p.y+p.h/2,400))L.push({d:p.x+p.w/2+p.y+p.h/2+.5,k:1,o:p});continue}if(inView(p.x,p.y,120)&&(m.def.gen==='out'||seen(p.x,p.y)))L.push({d:p.x+p.y+(PROPDEF[p.t].b?0:-.6),k:1,o:p})}
 for(const o of W.objs){if(!o.hidden&&inView(o.x,o.y))L.push({d:o.x+o.y,k:2,o})}
 for(const a of W.actors){if(inView(a.x,a.y,80)&&(a.team==='party'||W.explored[Math.floor(a.y)*m.w+Math.floor(a.x)]))L.push({d:a.x+a.y+(a.dead||a.fallen?-.8:0),k:3,o:a})}
 L.sort((a,b)=>a.d-b.d);
 const pp=W.party.filter(a=>!a.dead).map(a=>({p:iso(a.x,a.y),d:a.x+a.y}));
 const occl=(bx,by,bw,bh,d)=>pp.some(q=>q.d<d+.6&&q.p.x>bx&&q.p.x<bx+bw&&q.p.y-30>by&&q.p.y-10<by+bh);
 for(const it of L){const o=it.o;
  if(it.k===0){const p=iso(o.x,o.y);const s=wsp[o.v];const bx=p.x-TW/2-1,by=p.y-TH/2-WALLH-1;c.globalAlpha=occl(bx,by,TW,TH+WALLH,it.d)?.35:1;c.drawImage(s,bx,by);c.globalAlpha=1}
  else if(it.k===1){if(o.t==='house'){const s=this.house(o);const p=iso(o.x,o.y);c.globalAlpha=occl(p.x-s.ax,p.y-s.ay,s.c.width,s.c.height-20,it.d+o.h/2)?.4:1;c.drawImage(s.c,p.x-s.ax,p.y-s.ay);c.globalAlpha=1;continue}
   const s=this.prop(o.t,o.v);if(!s)continue;const p=iso(o.x,o.y);const k=o.sc||1;const tall=s.c.height>60;
   c.globalAlpha=tall&&occl(p.x-s.ax*k,p.y-s.ay*k,s.c.width*k,s.c.height*k-12,it.d)?.38:1;
   if(['oak','pine','birch'].includes(o.t)){const sw=Math.sin(tt*1.1+o.x*.7)*.012;c.save();c.translate(p.x,p.y);c.transform(1,0,sw,1,0,0);c.drawImage(s.c,-s.ax*k,-s.ay*k,s.c.width*k,s.c.height*k);c.restore()}
   else c.drawImage(s.c,p.x-s.ax*k,p.y-s.ay*k,s.c.width*k,s.c.height*k);c.globalAlpha=1;
   if(o.t==='campfire'||o.t==='brazier'||o.t==='paleflame'||o.t==='anvil'){if(Math.random()<dt*14)addP({x:o.x+rnd(-.1,.1),y:o.y+rnd(-.1,.1),z:o.t==='campfire'?8:34,vz:rnd(20,40),vx:rnd(-.1,.1),vy:rnd(-.1,.1),life:rnd(.5,1),col:o.t==='paleflame'?'#b0d0ff':'#ffa040',size:rnd(1.5,3),add:1,k:'fire'})}}
  else if(it.k===2)drawObj(c,o,tt);
  else drawActor(c,o,tt)}
 // projectiles & particles
 c.globalCompositeOperation='lighter';
 for(const p of W.proj){const a=iso(p.x,p.y);const col=PROJCOL[p.k]||'#fff';const h=p.h||30;if(p.k==='arrow'){c.globalCompositeOperation='source-over';const ang=Math.atan2(iso(p.tx,p.ty).y-a.y,iso(p.tx,p.ty).x-a.x);c.strokeStyle='#d8c8a0';c.lineWidth=1.5;c.beginPath();c.moveTo(a.x,a.y-h);c.lineTo(a.x-Math.cos(ang)*12,a.y-h-Math.sin(ang)*12);c.stroke();c.globalCompositeOperation='lighter';continue}
  const g=c.createRadialGradient(a.x,a.y-h,0,a.x,a.y-h,10);g.addColorStop(0,'#fff');g.addColorStop(.3,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(a.x-10,a.y-h-10,20,20);
  if(Math.random()<.7)addP({x:p.x,y:p.y,z:h,vz:rnd(-5,5),life:.35,col,size:2.5,add:1,k:'spark'})}
 for(const p of W.parts){const a=iso(p.x,p.y);const k=p.life/p.max;c.globalCompositeOperation=p.add?'lighter':'source-over';
  if(p.k==='smoke'){c.globalAlpha=k*.4;c.fillStyle=p.col;c.beginPath();c.arc(a.x,a.y-p.z,p.size*(2-k),0,7);c.fill()}
  else if(p.k==='firefly'){const fl=.5+.5*Math.sin(tt*3+p.ph);c.globalAlpha=fl*Math.min(1,k*3);const g=c.createRadialGradient(a.x,a.y-p.z,0,a.x,a.y-p.z,7);g.addColorStop(0,'#fff8c0');g.addColorStop(.25,p.col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(a.x-7,a.y-p.z-7,14,14)}
  else{c.globalAlpha=Math.min(1,k*1.5);c.fillStyle=p.col;c.beginPath();c.arc(a.x,a.y-p.z,p.size*(p.k==='fire'?k+.3:1),0,7);c.fill()}}
 c.globalAlpha=1;c.globalCompositeOperation='source-over';
 // lightning bolts
 for(const b of W.bolts){c.strokeStyle=b.col;c.lineWidth=2;c.globalAlpha=b.t/.25;c.globalCompositeOperation='lighter';c.beginPath();const a=iso(b.a.x,b.a.y),e=iso(b.b.x,b.b.y);c.moveTo(a.x,a.y-30);for(let i=1;i<8;i++){const t=i/8;c.lineTo(lerp(a.x,e.x,t)+rnd(-8,8),lerp(a.y-30,e.y-26,t)+rnd(-6,6))}c.lineTo(e.x,e.y-26);c.stroke();c.globalAlpha=1;c.globalCompositeOperation='source-over'}
 // lighting
 this.drawLights(m,tt,tx,ty,z);
 // fog of war
 if(this.fogDirty){this.fctx.putImageData(this.fogData,0,0);this.fogDirty=false}
 c.setTransform(z*TW/2,z*TH/2,-z*TW/2,z*TH/2,tx,ty);c.imageSmoothingEnabled=true;c.drawImage(this.fog,0,0);
 // floating text (screen space-ish)
 c.setTransform(z,0,0,z,tx,ty);c.textAlign='center';
 for(const f of W.texts){const a=iso(f.x,f.y);const k=f.t/f.max;c.globalAlpha=Math.min(1,k*2.5);c.font=`${f.big?'bold 17':'15'}px Georgia,serif`;c.lineWidth=3;c.strokeStyle='#000';const yy=a.y-58-(1-k)*26;c.strokeText(f.s,a.x+f.ox,yy);c.fillStyle=f.col;c.fillText(f.s,a.x+f.ox,yy)}
 for(const b of W.barks){const a=iso(b.a.x,b.a.y);c.globalAlpha=Math.min(1,b.t);c.font='italic 13px Georgia,serif';const w=Math.min(260,c.measureText(b.s).width+16);const yy=a.y-70*(b.a.big||1);c.fillStyle='#120c08dd';c.fillRect(a.x-w/2,yy-16,w,22);c.strokeStyle='#8a6634';c.lineWidth=1;c.strokeRect(a.x-w/2,yy-16,w,22);c.fillStyle='#eadbbd';c.fillText(b.s,a.x,yy,w-10)}
 c.globalAlpha=1;
 // post
 c.setTransform(1,0,0,1,0,0);if(m.def.tint){c.globalCompositeOperation='soft-light';c.globalAlpha=.3;c.fillStyle=m.def.tint;c.fillRect(0,0,Wd,Hd);c.globalCompositeOperation='source-over'}
 if(W.flash>0){c.globalAlpha=W.flash*.5;c.fillStyle=W.flashCol||'#fff';c.fillRect(0,0,Wd,Hd);W.flash-=dt*2}
 c.globalAlpha=1;c.drawImage(this.vign,0,0);c.globalAlpha=.5;c.fillStyle=c.createPattern(this.grain,'repeat');c.fillRect(0,0,Wd,Hd);c.globalAlpha=1;
 this.drawMinimap()};
const PROJCOL={fire:'#ff8030',frost:'#a0e0ff',bolt:'#c0a0ff',shadow:'#a050e0',thorn:'#90d050',web:'#e0e0e0',arrow:'#fff'};
function ring(c,x,y,r,col,a){c.globalAlpha=a;c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.ellipse(x,y,r,r*.5,0,0,7);c.stroke();c.globalAlpha=a*.25;c.fillStyle=col;c.fill();c.globalAlpha=1}
R.drawLights=function(m,tt,tx,ty,z){const amb=m.def.amb||0;if(amb<.02&&!W.dynLights.length)return;const l=this.lctx,LW=this.light.width,LH=this.light.height;
 l.globalCompositeOperation='source-over';l.setTransform(1,0,0,1,0,0);l.clearRect(0,0,LW,LH);l.fillStyle=`rgba(6,4,14,${amb})`;l.fillRect(0,0,LW,LH);l.globalCompositeOperation='destination-out';
 const scr=(x,y)=>{const p=iso(x,y);return {x:(p.x*z+tx)/2,y:(p.y*z+ty)/2}};const lights=[];
 for(const L of m.lights)lights.push([L.x,L.y,L.r*(1+.06*Math.sin(tt*7+L.x*3)+.04*Math.sin(tt*13+L.y)),L.c,1]);
 W.party.forEach(a=>{if(!a.dead)lights.push([a.x,a.y,a.isHero?(amb>.4?6.5:4):(amb>.4?3.5:2.5),'#ffd8a0',.9])});
 W.dynLights.forEach(d=>lights.push([d.x,d.y,d.r*(d.t/d.max),d.c,1]));
 W.objs.forEach(o=>{if(o.k==='echo'&&!o.hidden)lights.push([o.x,o.y,3.5,'#a0d0ff',1])});
 W.proj.forEach(p=>{if(p.k!=='arrow')lights.push([p.x,p.y,2.5,PROJCOL[p.k],1])});
 W.actors.forEach(a=>{if(a.look&&(a.look.glow||a.look.k==='shade'||a.look.k==='queen'||a.look.ember)&&!a.dead)lights.push([a.x,a.y,a.look.k==='queen'?7:3,a.look.glow||a.look.col||'#ff6020',.8])});
 for(const [x,y,r,col,s] of lights){const p=scr(x,y);const rr=r*TW*.62*z/2;if(p.x<-rr||p.y<-rr||p.x>LW+rr||p.y>LH+rr)continue;const g=l.createRadialGradient(p.x,p.y,0,p.x,p.y,rr);g.addColorStop(0,`rgba(0,0,0,${s})`);g.addColorStop(.5,`rgba(0,0,0,${s*.65})`);g.addColorStop(1,'rgba(0,0,0,0)');l.fillStyle=g;l.save();l.translate(p.x,p.y);l.scale(1,.6);l.translate(-p.x,-p.y);l.fillRect(p.x-rr,p.y-rr,rr*2,rr*2);l.restore()}
 const c=this.ctx;c.setTransform(1,0,0,1,0,0);c.drawImage(this.light,0,0,this.W,this.H);
 c.globalCompositeOperation='lighter';for(const [x,y,r,col] of lights){if(col==='#ffd8a0')continue;const p=scr(x,y);const rr=r*TW*.32*z;const g=c.createRadialGradient(p.x*2,p.y*2,0,p.x*2,p.y*2,rr);g.addColorStop(0,hexA(col,.22));g.addColorStop(1,hexA(col,0));c.fillStyle=g;c.fillRect(p.x*2-rr,p.y*2-rr,rr*2,rr*2)}
 c.globalCompositeOperation='source-over'};
R.drawMinimap=function(){const mc=$('#minimap');if(!mc||!this.mini||mc.offsetParent===null)return;const m=W.map;if(!mc._ctx){mc._ctx=mc.getContext('2d')}const x=mc._ctx;
 const cw=mc.clientWidth*2,ch=mc.clientHeight*2;if(mc.width!==cw){mc.width=cw;mc.height=ch}if((this._mmT=(this._mmT||0)+1)%6)return;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cw,ch);
 const k=Math.min(cw/((m.w+m.h)*.5),ch/((m.w+m.h)*.25))*.95;x.setTransform(k*.5,k*.25,-k*.5,k*.25,cw/2+(m.h-m.w)*k*.25,(ch-(m.w+m.h)*k*.25)/2);x.imageSmoothingEnabled=false;x.drawImage(this.mini,0,0);x.drawImage(this.fog,0,0);
 W.objs.forEach(o=>{if(o.hidden||!W.explored[Math.floor(o.y)*m.w+Math.floor(o.x)])return;const col=o.k==='exit'?'#e5c27a':o.k==='echo'?'#a0d0ff':o.k==='npc'?'#e5c27a':null;if(col){x.fillStyle=col;x.fillRect(o.x-1,o.y-1,2.2,2.2)}});
 W.actors.forEach(a=>{if(a.dead)return;if(a.team!=='party'&&!W.explored[Math.floor(a.y)*m.w+Math.floor(a.x)])return;x.fillStyle=a.team==='party'?'#9fe070':a.team==='enemy'?(a.aggro?'#ff4030':'#c06040'):'#e5c27a';x.fillRect(a.x-.9,a.y-.9,1.8,1.8)})};
/* ---- objects ---- */
function drawObj(c,o,t){const p=iso(o.x,o.y);
 if(o.k==='echo'){const b=Math.sin(t*2+o.x)*4;c.globalCompositeOperation='lighter';const g=c.createRadialGradient(p.x,p.y-26+b,0,p.x,p.y-26+b,22);g.addColorStop(0,'#ffffff');g.addColorStop(.2,'#a0d0ff');g.addColorStop(1,'rgba(40,80,160,0)');c.fillStyle=g;c.fillRect(p.x-22,p.y-48+b,44,44);
  if(Math.random()<.15)addP({x:o.x+rnd(-.3,.3),y:o.y+rnd(-.3,.3),z:10,vz:rnd(10,24),life:1.2,col:'#a0d0ff',size:1.5,add:1,k:'spark'});c.globalCompositeOperation='source-over'}
 else if(o.k==='chest'){const s=R.prop(o.look==='sarc'?'sarcophagus':o.look==='crate'?'crate':'chest',0);if(o.look==='sarc'||o.look==='crate'){c.globalAlpha=o.opened?.7:1;c.drawImage(s.c,p.x-s.ax,p.y-s.ay)}else drawChest(c,p,o.opened);c.globalAlpha=1;
  if(!o.opened&&o===UI.hover){c.globalAlpha=.5+.3*Math.sin(t*5);ring(c,p.x,p.y,16,'#e5c27a',.8);c.globalAlpha=1}}
 else if(o.k==='herb'){c.globalCompositeOperation='lighter';c.globalAlpha=.6+.3*Math.sin(t*3+o.x);dab(c,p.x,p.y-4,8,4,'#c0ffe0',.5);c.globalCompositeOperation='source-over';c.globalAlpha=1;const s=R.prop('mushroom',1);c.drawImage(s.c,p.x-s.ax,p.y-s.ay)}
 else if(o.k==='exit'){c.globalAlpha=.35+.2*Math.sin(t*3);c.fillStyle='#e5c27a';c.beginPath();c.ellipse(p.x,p.y,24,12,0,0,7);c.fill();c.globalAlpha=1;c.font='12px Georgia';c.textAlign='center';c.fillStyle='#000';c.fillText('⟡',p.x+1,p.y+4);c.fillStyle='#ffe8b0';c.fillText('⟡',p.x,p.y+3)}
 else if(o.k==='loot'){c.fillStyle='#5a3a1e';c.beginPath();c.ellipse(p.x,p.y-4,8,6,0,0,7);c.fill();c.fillStyle='#e5c27a';c.globalAlpha=.6+.3*Math.sin(t*4);c.beginPath();c.arc(p.x,p.y-8,2,0,7);c.fill();c.globalAlpha=1}
 if(o===UI.hover&&o.label){c.font='13px Georgia';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#000';c.strokeText(o.label,p.x,p.y-40);c.fillStyle='#f0dca8';c.fillText(o.label,p.x,p.y-40)}}
function drawChest(c,p,open){c.fillStyle='#5a3a1e';c.beginPath();c.moveTo(p.x-14,p.y-6);c.lineTo(p.x,p.y-13);c.lineTo(p.x+14,p.y-6);c.lineTo(p.x,p.y+1);c.fill();c.fillStyle='#4a2e14';c.beginPath();c.moveTo(p.x-14,p.y-6);c.lineTo(p.x,p.y+1);c.lineTo(p.x,p.y+11);c.lineTo(p.x-14,p.y+4);c.fill();c.fillStyle='#3a220e';c.beginPath();c.moveTo(p.x+14,p.y-6);c.lineTo(p.x,p.y+1);c.lineTo(p.x,p.y+11);c.lineTo(p.x+14,p.y+4);c.fill();
 if(open){c.fillStyle='#2a1808';c.beginPath();c.moveTo(p.x-14,p.y-6);c.lineTo(p.x,p.y-13);c.lineTo(p.x+2,p.y-26);c.lineTo(p.x-12,p.y-20);c.fill()}else{c.fillStyle='#d0a040';c.fillRect(p.x-2,p.y-2,4,5)}
 c.strokeStyle='#b08a3a';c.lineWidth=1.5;c.beginPath();c.moveTo(p.x-14,p.y-6);c.lineTo(p.x,p.y+1);c.lineTo(p.x+14,p.y-6);c.stroke()}
/* ---- actors ---- */
function drawActor(c,a,t){const p=iso(a.x,a.y);const L=a.look||{};const s=(L.scale||1)*(a.summon?.95:1);
 let alpha=1;if(a.dead&&a.team!=='party')alpha=clamp(a.deadT>8?1-(a.deadT-8)/3:1,0,1);if(a.summon&&a.summonT<1)alpha=a.summonT;if(alpha<=0)return;
 c.save();c.translate(p.x,p.y);c.globalAlpha=alpha*.35;c.fillStyle='#000';c.beginPath();c.ellipse(0,0,13*s*(L.k==='wolf'?1.4:1),5*s,0,0,7);c.fill();c.globalAlpha=alpha;
 if(a.dead||a.fallen){c.rotate(a.face>0?-1.35:1.35);c.translate(a.face>0?-4:4,2)}
 const face=a.face||1;c.scale(face*s,s);const an=a.anim;
 if(a.hurtT>0){c.filter='brightness(2.2)'}
 const fn=DRAW[L.k]||DRAW.human;fn(c,a,L,an,t);c.filter='none';c.restore();
 // overhead UI
 if(!a.dead&&!a.fallen&&(a.team==='enemy'||a.team==='party')&&(a.hp<stats(a).hpMax||W.combat)){const hw=30*Math.max(1,(L.scale||1)*.9),y=p.y-62*s-(L.k==='queen'?40:0);const k=clamp(a.hp/stats(a).hpMax,0,1);
  c.fillStyle='#000a';c.fillRect(p.x-hw/2-1,y-1,hw+2,5);c.fillStyle=a.team==='party'?'#7ac050':'#d04030';c.fillRect(p.x-hw/2,y,hw*k,3);
  if(a.castT>0&&a.casting){c.fillStyle='#79b3d9';c.fillRect(p.x-hw/2,y+4,hw*(1-a.castT/a.castMax),2)}}
 if((a===UI.hover||a.boss&&a.aggro&&!a.dead)&&a.team!=='party'&&!a.dead){c.font=a.boss?'bold 13px Georgia':'12px Georgia';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#000';const y=p.y-72*s-(L.k==='queen'?40:0);c.strokeText(a.name,p.x,y);c.fillStyle=a.team==='enemy'?'#f0a080':'#f0dca8';c.fillText(a.name,p.x,y)}
 if(a.effects.some(e=>e.stun)&&!a.dead){c.fillStyle='#ffe080';for(let i=0;i<3;i++){const ang=t*4+i*2.1;c.beginPath();c.arc(p.x+Math.cos(ang)*9,p.y-52*s+Math.sin(ang)*3,1.8,0,7);c.fill()}}
 if(a.effects.some(e=>e.shield>0)&&!a.dead){c.globalAlpha=.25+.1*Math.sin(t*4);c.strokeStyle='#90c0ff';c.lineWidth=2;c.beginPath();c.ellipse(p.x,p.y-24*s,18*s,30*s,0,0,7);c.stroke();c.globalAlpha=1}
 if(a.quest&&a.team==='neutral'){const y=p.y-66+Math.sin(t*3)*2;c.font='bold 18px Georgia';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#000';c.strokeText(a.quest,p.x,y);c.fillStyle='#ffd860';c.fillText(a.quest,p.x,y)}}
const ARM={none:null,robe:'#5a4a7a',leather:'#6a4a2a',hide:'#7a6a4a',brigandine:'#5a3022',mail:'#7a7e86',plate:'#a0a4ac'};
function gradFill(c,x0,y0,x1,y1,col){const g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,shade(col,.22));g.addColorStop(1,shade(col,-.35));return g}
function drawWeapon(c,w,len=1){const metal='#c8ccd4',wood='#6a4a2a';c.lineCap='round';
 switch(w){case 'sword':case 'dagger':{const l=w==='dagger'?11:19;c.strokeStyle=wood;c.lineWidth=2.5;c.beginPath();c.moveTo(0,3);c.lineTo(0,-1);c.stroke();c.strokeStyle='#b09040';c.lineWidth=2;c.beginPath();c.moveTo(-3.5,-1);c.lineTo(3.5,-1);c.stroke();c.strokeStyle=metal;c.lineWidth=2.4;c.beginPath();c.moveTo(0,-1);c.lineTo(0,-1-l);c.stroke();c.strokeStyle='#fff8';c.lineWidth=.7;c.beginPath();c.moveTo(.6,-2);c.lineTo(.6,-l);c.stroke();break}
 case 'greatsword':c.strokeStyle=wood;c.lineWidth=3;c.beginPath();c.moveTo(0,6);c.lineTo(0,-1);c.stroke();c.strokeStyle='#b09040';c.lineWidth=2.5;c.beginPath();c.moveTo(-5,-1);c.lineTo(5,-1);c.stroke();c.strokeStyle=metal;c.lineWidth=3.4;c.beginPath();c.moveTo(0,-1);c.lineTo(0,-28);c.stroke();break;
 case 'axe':c.strokeStyle=wood;c.lineWidth=2.5;c.beginPath();c.moveTo(0,4);c.lineTo(0,-18);c.stroke();c.fillStyle=metal;c.beginPath();c.moveTo(0,-18);c.quadraticCurveTo(9,-20,8,-10);c.lineTo(0,-13);c.fill();break;
 case 'mace':c.strokeStyle=wood;c.lineWidth=2.5;c.beginPath();c.moveTo(0,4);c.lineTo(0,-15);c.stroke();c.fillStyle='#9a9ea6';c.beginPath();c.arc(0,-17,4.5,0,7);c.fill();c.strokeStyle='#666';c.lineWidth=1;c.stroke();break;
 case 'warhammer':c.strokeStyle=wood;c.lineWidth=3;c.beginPath();c.moveTo(0,6);c.lineTo(0,-24);c.stroke();c.fillStyle='#9a9ea6';c.fillRect(-6,-28,12,7);break;
 case 'spear':c.strokeStyle=wood;c.lineWidth=2.2;c.beginPath();c.moveTo(0,12);c.lineTo(0,-30);c.stroke();c.fillStyle=metal;c.beginPath();c.moveTo(-2.5,-30);c.lineTo(0,-39);c.lineTo(2.5,-30);c.fill();break;
 case 'staff':c.strokeStyle='#5a3e22';c.lineWidth=2.6;c.beginPath();c.moveTo(0,14);c.lineTo(0,-30);c.stroke();c.fillStyle='#90d0ff';c.shadowColor='#90d0ff';c.shadowBlur=8;c.beginPath();c.arc(0,-32,3,0,7);c.fill();c.shadowBlur=0;break;
 case 'wand':c.strokeStyle='#d8c8a8';c.lineWidth=1.8;c.beginPath();c.moveTo(0,2);c.lineTo(0,-12);c.stroke();c.fillStyle='#ff9050';c.beginPath();c.arc(0,-13,1.8,0,7);c.fill();break;
 case 'sceptre':c.strokeStyle='#4a3a5a';c.lineWidth=2.4;c.beginPath();c.moveTo(0,3);c.lineTo(0,-15);c.stroke();c.fillStyle='#b070f0';c.shadowColor='#b070f0';c.shadowBlur=6;c.beginPath();c.arc(0,-17,3.2,0,7);c.fill();c.shadowBlur=0;break;
 case 'bow':c.strokeStyle='#5a3e22';c.lineWidth=2;c.beginPath();c.arc(-8,0,15,-1.1,1.1);c.stroke();c.strokeStyle='#ddd8';c.lineWidth=.6;c.beginPath();c.moveTo(-8+15*Math.cos(-1.1),15*Math.sin(-1.1));c.lineTo(-8+15*Math.cos(1.1),15*Math.sin(1.1));c.stroke();break;
 case 'crossbow':c.strokeStyle=wood;c.lineWidth=3;c.beginPath();c.moveTo(-4,0);c.lineTo(12,0);c.stroke();c.strokeStyle='#8a8e96';c.lineWidth=2;c.beginPath();c.arc(8,0,8,-1.4,1.4);c.stroke();break}}
function drawShield(c,sh){if(!sh)return;c.save();if(sh==='buckler'){c.fillStyle='#6a4a2a';c.beginPath();c.arc(0,0,5.5,0,7);c.fill();c.fillStyle='#b0b4bc';c.beginPath();c.arc(0,0,2,0,7);c.fill()}
 else{const big=sh==='tower';c.fillStyle=big?'#3a4a6a':'#7a2a22';c.beginPath();c.moveTo(-6,-9*(big?1.3:1));c.lineTo(6,-9*(big?1.3:1));c.lineTo(6,2);c.quadraticCurveTo(5,big?14:9,0,big?16:12);c.quadraticCurveTo(-5,big?14:9,-6,2);c.closePath();c.fill();c.strokeStyle='#c0a050';c.lineWidth=1.2;c.stroke();c.fillStyle='#c0a050';c.beginPath();c.arc(0,-1,1.8,0,7);c.fill()}c.restore()}
const DRAW={
 human(c,a,L,an,t){const walk=an.walk,mv=a.moving?1:0,legA=Math.sin(walk)*5*mv,bob=mv?Math.abs(Math.sin(walk))*1.5:Math.sin(t*2+a.x)*.4;const skin=L.skin||'#c89878',cloth=L.cloth||'#5a4a3a';const arm=ARM[L.armor]||null;
  // cloak back
  if(L.cloak){c.fillStyle=shade(L.cloak,-.15);c.beginPath();c.moveTo(-6,-36+bob);c.quadraticCurveTo(-11-mv*2,-16,-10-mv*3-Math.sin(t*2)*1,-4);c.lineTo(5,-6);c.lineTo(5,-34+bob);c.fill()}
  // legs
  const boots='#2a1e14';c.lineCap='round';c.strokeStyle=shade(cloth,-.45);c.lineWidth=4.2;
  c.beginPath();c.moveTo(-2,-18+bob);c.lineTo(-2-legA,-3);c.stroke();c.beginPath();c.moveTo(2.5,-18+bob);c.lineTo(2.5+legA,-3);c.stroke();
  c.strokeStyle=boots;c.lineWidth=4.6;c.beginPath();c.moveTo(-2-legA,-5);c.lineTo(-1-legA,-.5);c.lineTo(1.5-legA,-.5);c.stroke();c.beginPath();c.moveTo(2.5+legA,-5);c.lineTo(3.5+legA,-.5);c.lineTo(6+legA,-.5);c.stroke();
  // back arm (shield)
  const ca=an.cast>0?an.cast:0;const backAng=ca?-2.3:.25+Math.sin(walk)*.35*mv;
  c.save();c.translate(-5,-33+bob);c.rotate(backAng);c.strokeStyle=shade(arm||cloth,-.25);c.lineWidth=3.6;c.beginPath();c.moveTo(0,0);c.lineTo(0,12);c.stroke();c.fillStyle=shade(skin,-.15);c.beginPath();c.arc(0,13,1.9,0,7);c.fill();if(a.sh)c.translate(0,11),c.rotate(-backAng),drawShield(c,a.sh);c.restore();
  // torso
  const robe=L.armor==='robe';c.fillStyle=gradFill(c,-8,-38,8,-10,cloth);c.beginPath();c.moveTo(-7,-37+bob);c.lineTo(7,-37+bob);c.lineTo(robe?9:6,robe?-4:-17+bob);c.lineTo(robe?-9:-6,robe?-4:-17+bob);c.closePath();c.fill();
  if(arm&&!robe){c.fillStyle=gradFill(c,-8,-38,8,-16,arm);c.beginPath();c.moveTo(-7.5,-37+bob);c.lineTo(7.5,-37+bob);c.lineTo(6.5,-19+bob);c.lineTo(-6.5,-19+bob);c.closePath();c.fill();
   if(L.armor==='mail'){c.fillStyle='#ffffff30';for(let i=0;i<10;i++)c.fillRect(-6+(i%5)*2.6,-34+bob+Math.floor(i/5)*7,1.2,1.2)}
   if(L.armor==='plate'){c.fillStyle='#ffffff40';c.fillRect(-5,-35+bob,2.4,14);c.fillStyle=arm;c.beginPath();c.ellipse(-7,-36+bob,4,3,0,0,7);c.ellipse(7,-36+bob,4,3,0,0,7);c.fill()}
   if(L.armor==='hide'){c.fillStyle='#9a8a6a';c.beginPath();c.ellipse(0,-37+bob,9,3.2,0,0,7);c.fill()}
   if(L.armor==='brigandine'){c.fillStyle='#d0b060';for(let i=0;i<6;i++)c.fillRect(-5+(i%3)*4.5,-33+bob+Math.floor(i/3)*7,1.3,1.3)}}
  c.fillStyle='#3a2414';c.fillRect(-6.5,-20+bob,13,2.4);
  if(robe){c.strokeStyle=shade(cloth,-.3);c.lineWidth=1;c.beginPath();c.moveTo(0,-30);c.lineTo(0,-5);c.stroke()}
  // head
  const hy=-43+bob;if(L.ears){c.fillStyle=skin;c.beginPath();c.moveTo(-5,hy);c.lineTo(-9,hy-5);c.lineTo(-4,hy+2);c.fill()}
  c.fillStyle=gradFill(c,-5,hy-6,5,hy+6,skin);c.beginPath();c.ellipse(0,hy,5.6,6.4,0,0,7);c.fill();
  c.fillStyle='#1a1008';c.fillRect(2,hy-1,1.4,1.4);
  if(L.beard){c.fillStyle=L.hair||'#3a2414';c.beginPath();c.moveTo(-1,hy+1);c.quadraticCurveTo(3,hy+(L.beard==='long'?11:8),6,hy+1);c.fill()}
  const hs=L.hs||'short';c.fillStyle=L.hair||'#3a2414';
  if(!L.hood&&!L.helm&&hs!=='bald'){c.beginPath();c.ellipse(-.5,hy-2.8,6,4.2,0,Math.PI*.95,Math.PI*2.05);c.fill();c.beginPath();c.moveTo(-6,hy-2);c.quadraticCurveTo(-7,hy+(hs==='long'||hs==='braid'?9:3),-3,hy+(hs==='long'||hs==='braid'?10:2));c.lineTo(-2,hy-3);c.fill();if(hs==='topknot'){c.beginPath();c.arc(-1,hy-8,2.6,0,7);c.fill()}}
  if(L.hood){c.fillStyle=L.hood;c.beginPath();c.moveTo(-7.5,hy+5);c.quadraticCurveTo(-8,hy-9,1,hy-8.5);c.quadraticCurveTo(7.5,hy-6,6.5,hy-1);c.lineTo(3,hy-2);c.quadraticCurveTo(0,hy-5,-3,hy+2);c.lineTo(-4,hy+8);c.fill()}
  if(L.helm){c.fillStyle='#8a8e96';c.beginPath();c.ellipse(0,hy-2,6.4,5.4,0,Math.PI,0);c.fill();c.fillRect(-6.4,hy-2,12.8,2.2);c.fillRect(1,hy-2,1.6,6)}
  if(L.hat){c.fillStyle='#1a1a24';c.beginPath();c.ellipse(0,hy-5,9,2.2,0,0,7);c.fill();c.fillRect(-5,hy-12,10,7)}
  if(L.mask){c.fillStyle=L.mask;c.beginPath();c.ellipse(1.5,hy+.5,4.5,5.2,0,-1.6,1.6);c.fill();c.fillStyle='#000';c.fillRect(2,hy-1.5,2,1.2);if(L.beak){c.fillStyle=L.mask;c.beginPath();c.moveTo(4,hy);c.lineTo(11,hy+3);c.lineTo(4,hy+3);c.fill()}}
  if(L.crown||L.circlet){c.fillStyle='#e0c060';c.beginPath();c.moveTo(-5,hy-5);c.lineTo(-4,hy-10);c.lineTo(-1.5,hy-6.5);c.lineTo(1,hy-11);c.lineTo(3.5,hy-6.5);c.lineTo(5.5,hy-10);c.lineTo(5.5,hy-5);c.fill()}
  // front arm + weapon
  let ang=.15+Math.sin(walk+Math.PI)*.35*mv;if(an.atk>0){const k=an.atk;ang=k<.6?lerp(.2,-2.4,k/.6):lerp(-2.4,1.1,(k-.6)/.4)}if(ca)ang=-2.6+Math.sin(t*10)*.1;
  const rng_=a.wpn&&ITEMB[a.wpn]&&ITEMB[a.wpn].ranged;if(rng_&&an.atk>0&&(a.wpn==='bow'||a.wpn==='crossbow'))ang=-1.5;
  c.save();c.translate(5,-33+bob);c.rotate(ang);c.strokeStyle=shade(arm||cloth,-.05);c.lineWidth=3.6;c.beginPath();c.moveTo(0,0);c.lineTo(0,12);c.stroke();c.fillStyle=skin;c.beginPath();c.arc(0,13,1.9,0,7);c.fill();
  if(a.wpn){c.translate(0,13);c.rotate(a.wpn==='bow'||a.wpn==='crossbow'?-ang:1.4);drawWeapon(c,a.wpn)}c.restore();
  if(a.off&&ITEMB[a.off]&&ITEMB[a.off].s==='weapon'&&!a.sh){c.save();c.translate(-5,-22+bob);c.rotate(.9);drawWeapon(c,a.off);c.restore()}
  if(ca){c.globalCompositeOperation='lighter';const g=c.createRadialGradient(0,-52,0,0,-52,10);g.addColorStop(0,'#fff');g.addColorStop(.3,a.castCol||'#90c0ff');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(-10,-62,20,20);c.globalCompositeOperation='source-over'}
  if(L.glow){c.globalCompositeOperation='lighter';c.globalAlpha=.25;const g=c.createRadialGradient(0,-26,0,0,-26,26);g.addColorStop(0,L.glow);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(-26,-52,52,52);c.globalAlpha=1;c.globalCompositeOperation='source-over'}},
 skeleton(c,a,L,an,t){const L2=Object.assign({},L,{skin:'#d8d0b8',cloth:'#3a3630',hair:'#d8d0b8',hs:'bald'});DRAW.human(c,a,L2,an,t);const hy=-43+(a.moving?Math.abs(Math.sin(an.walk))*1.5:0);
  c.fillStyle='#1a1410';c.fillRect(1.5,hy-1.5,2.2,2.2);c.fillRect(-2,hy-1.5,1.6,2);c.fillStyle='#d8d0b8';c.fillRect(-1,hy+3,5,2);
  if(L.armor==='none'){c.strokeStyle='#d8d0b8';c.lineWidth=1;for(let i=0;i<4;i++){c.beginPath();c.moveTo(-5,-34+i*4);c.lineTo(5,-34+i*4);c.stroke()}}
  c.globalCompositeOperation='lighter';c.fillStyle=L.glow||'#70ffb0';c.globalAlpha=.8;c.beginPath();c.arc(2.6,hy-.6,1.2,0,7);c.fill();c.globalAlpha=1;c.globalCompositeOperation='source-over'},
 wolf(c,a,L,an,t){const mv=a.moving?1:0,w=an.walk*1.3,fur=L.fur||'#5a5852',bob=mv?Math.sin(w*2)*1.2:Math.sin(t*3)*.4;const lunge=an.atk>0?Math.sin(an.atk*Math.PI)*8:0;c.translate(lunge,0);
  c.strokeStyle=shade(fur,-.35);c.lineWidth=3.2;c.lineCap='round';[[-9,0],[-6,Math.PI],[7,Math.PI*.5],[10,Math.PI*1.5]].forEach(([x,ph])=>{const s=Math.sin(w+ph)*5*mv;c.beginPath();c.moveTo(x,-14+bob);c.lineTo(x+s,-1);c.stroke()});
  c.fillStyle=gradFill(c,-14,-26,14,-8,fur);c.beginPath();c.ellipse(0,-17+bob,15,7.5,0,0,7);c.fill();
  c.strokeStyle=fur;c.lineWidth=4;c.beginPath();c.moveTo(-13,-19+bob);c.quadraticCurveTo(-22,-20+Math.sin(t*4)*3,-24,-12);c.stroke();
  c.fillStyle=shade(fur,.08);c.beginPath();c.ellipse(13,-23+bob,6,5.5,-.3,0,7);c.fill();c.beginPath();c.moveTo(16,-25+bob);c.lineTo(25,-21+bob+(an.atk>0?2:0));c.lineTo(17,-18+bob);c.fill();
  c.beginPath();c.moveTo(10,-27+bob);c.lineTo(11,-34+bob);c.lineTo(14,-28+bob);c.fill();
  c.fillStyle=L.ember?'#ff8020':'#e0c040';c.beginPath();c.arc(16,-24+bob,1.3,0,7);c.fill();
  if(L.ember){c.globalCompositeOperation='lighter';for(let i=0;i<5;i++){c.fillStyle='#ff6010';c.globalAlpha=.3+.3*Math.sin(t*8+i);c.beginPath();c.arc(-10+i*5,-22+bob+Math.sin(t*5+i)*2,2,0,7);c.fill()}c.globalAlpha=1;c.globalCompositeOperation='source-over';if(Math.random()<.2)addP({x:a.x,y:a.y,z:20,vz:20,life:.8,col:'#ff7020',size:1.5,add:1,k:'spark'})}},
 wight(c,a,L,an,t){const skin=L.skin||'#5a6a40',bob=Math.sin(t*2+a.x)*1.2,mv=a.moving?1:0,w=an.walk;c.lineCap='round';
  c.strokeStyle=shade(skin,-.4);c.lineWidth=4;c.beginPath();c.moveTo(-3,-16);c.lineTo(-4-Math.sin(w)*4*mv,-1);c.moveTo(3,-16);c.lineTo(4+Math.sin(w)*4*mv,-1);c.stroke();
  c.fillStyle=gradFill(c,-10,-40,10,-10,skin);c.beginPath();c.moveTo(-8,-34+bob);c.quadraticCurveTo(0,-42+bob,10,-32+bob);c.lineTo(7,-14);c.lineTo(-7,-14);c.fill();
  for(let i=0;i<6;i++){c.strokeStyle='#3a4a20';c.lineWidth=1.5;c.beginPath();const x=-6+i*2.4;c.moveTo(x,-16);c.lineTo(x+Math.sin(t*3+i)*1.5,-8+i%3*2);c.stroke()}
  const ang=an.atk>0?lerp(-2,1,an.atk):.6+Math.sin(t*2)*.1;c.save();c.translate(7,-32+bob);c.rotate(ang);c.strokeStyle=skin;c.lineWidth=3.4;c.beginPath();c.moveTo(0,0);c.lineTo(0,18);c.stroke();c.strokeStyle='#d0c8a0';c.lineWidth=1;for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(0,18);c.lineTo(i*3,23);c.stroke()}c.restore();
  c.fillStyle=shade(skin,.1);c.beginPath();c.ellipse(9,-36+bob,5,5.5,.3,0,7);c.fill();c.fillStyle='#c0ff60';c.beginPath();c.arc(11,-37+bob,1.3,0,7);c.fill();
  if(Math.random()<.05)addP({x:a.x,y:a.y,z:20,vz:-20,life:.6,col:'#4a6a20',size:1.5,k:'blood'})},
 shade(c,a,L,an,t){const col=L.col||'#80b0e0',bob=Math.sin(t*2.5+a.x*3)*3;c.globalCompositeOperation='lighter';
  const g=c.createRadialGradient(0,-30+bob,2,0,-26+bob,22);g.addColorStop(0,hexA(col,.85));g.addColorStop(.5,hexA(col,.35));g.addColorStop(1,hexA(col,0));c.fillStyle=g;
  c.beginPath();c.moveTo(-9,-36+bob);c.quadraticCurveTo(0,-52+bob,9,-36+bob);c.quadraticCurveTo(12,-16,4+Math.sin(t*4)*4,-2);c.quadraticCurveTo(0,-10,-4+Math.sin(t*4+1)*4,-2);c.quadraticCurveTo(-12,-16,-9,-36+bob);c.fill();
  c.globalAlpha=.9;c.fillStyle='#ffffff';c.beginPath();c.arc(-2.5,-38+bob,1.4,0,7);c.arc(3,-38+bob,1.4,0,7);c.fill();c.globalAlpha=1;
  const ang=an.atk>0?lerp(-1.8,1,an.atk):.5;c.strokeStyle=hexA(col,.6);c.lineWidth=3;c.beginPath();c.moveTo(6,-32+bob);c.lineTo(6+Math.sin(ang)*14,-32+bob+Math.cos(ang)*14);c.stroke();c.globalCompositeOperation='source-over'},
 golem(c,a,L,an,t){const col=L.col||'#7a7468',mv=a.moving?1:0,w=an.walk,bob=mv?Math.abs(Math.sin(w))*1.5:0;
  c.fillStyle=shade(col,-.3);c.fillRect(-9-Math.sin(w)*3*mv,-16,7,16);c.fillRect(3+Math.sin(w)*3*mv,-16,7,16);
  c.fillStyle=gradFill(c,-14,-48,14,-14,col);c.beginPath();c.moveTo(-14,-44+bob);c.lineTo(14,-46+bob);c.lineTo(11,-15);c.lineTo(-11,-15);c.fill();
  c.strokeStyle=shade(col,-.45);c.lineWidth=1;c.beginPath();c.moveTo(-6,-40+bob);c.lineTo(-2,-28+bob);c.lineTo(-8,-20);c.moveTo(6,-42+bob);c.lineTo(9,-30+bob);c.stroke();
  c.fillStyle=shade(col,.1);c.fillRect(-6,-56+bob,12,10);c.fillStyle='#ffb040';c.globalCompositeOperation='lighter';c.fillRect(-3.5,-52+bob,7,2);c.fillRect(-1,-38+bob,3,3);c.globalCompositeOperation='source-over';
  const ang=an.atk>0?lerp(-2.4,.8,an.atk):.2;c.save();c.translate(14,-42+bob);c.rotate(ang);c.fillStyle=col;c.fillRect(-4,0,8,20);c.fillStyle=shade(col,-.2);c.fillRect(-5.5,18,11,9);c.restore();c.fillStyle=shade(col,-.15);c.fillRect(-20,-42+bob,7,22)},
 spider(c,a,L,an,t){const col=L.col||'#3a3028',mv=a.moving?1:0,w=an.walk*2;c.strokeStyle=shade(col,-.2);c.lineWidth=1.8;
  for(let i=0;i<4;i++)for(const sd of [-1,1]){const ph=Math.sin(w+i*1.3+(sd>0?0:Math.PI))*3*mv;const bx=-4+i*3,by=-10;c.beginPath();c.moveTo(bx,by);c.lineTo(bx+sd*0+ph+(i-1.5)*5,by-9+sd*2);c.lineTo(bx+(i-1.5)*9+ph,-1);c.stroke()}
  c.fillStyle=gradFill(c,-14,-20,0,-2,col);c.beginPath();c.ellipse(-8,-11,9,7,0,0,7);c.fill();c.fillStyle=shade(col,.1);c.beginPath();c.ellipse(4,-11,5,4.5,0,0,7);c.fill();
  c.fillStyle='#c02020';for(let i=0;i<3;i++){c.beginPath();c.arc(6+i*1.4,-13+i%2,0.9,0,7);c.fill()}c.fillStyle='#a08060';c.beginPath();c.ellipse(-9,-14,3,2,0,0,7);c.fill()},
 queen(c,a,L,an,t){const col=L.col||'#e0e8ff',bob=Math.sin(t*1.5)*3;c.globalCompositeOperation='lighter';
  const g=c.createLinearGradient(0,-70,0,0);g.addColorStop(0,hexA(col,.85));g.addColorStop(1,hexA('#6080ff',0));c.fillStyle=g;
  c.beginPath();c.moveTo(-7,-56+bob);c.quadraticCurveTo(-16,-30,-20+Math.sin(t*2)*3,0);c.lineTo(20+Math.sin(t*2+1)*3,0);c.quadraticCurveTo(16,-30,7,-56+bob);c.fill();
  c.fillStyle=hexA(col,.9);c.beginPath();c.ellipse(0,-63+bob,5.5,6.5,0,0,7);c.fill();c.fillStyle=hexA('#ffffff',.6);c.beginPath();c.moveTo(-6,-60+bob);c.quadraticCurveTo(-12,-40,-9,-30);c.lineTo(-5,-56+bob);c.fill();
  c.globalCompositeOperation='source-over';c.fillStyle='#e0c060';c.beginPath();c.moveTo(-6,-68+bob);c.lineTo(-5,-76+bob);c.lineTo(-2,-71+bob);c.lineTo(0,-79+bob);c.lineTo(2,-71+bob);c.lineTo(5,-76+bob);c.lineTo(6,-68+bob);c.fill();
  c.fillStyle='#203060';c.fillRect(-3,-64+bob,2,1.5);c.fillRect(1.5,-64+bob,2,1.5);
  const ang=an.cast>0||an.atk>0?-2.2:.5;c.globalCompositeOperation='lighter';[-1,1].forEach(sd=>{c.save();c.translate(sd*6,-52+bob);c.rotate(sd*ang*-.6+(sd<0?.3:-.3));c.strokeStyle=hexA(col,.7);c.lineWidth=3;c.beginPath();c.moveTo(0,0);c.lineTo(0,18);c.stroke();c.restore()});c.globalCompositeOperation='source-over';
  if(Math.random()<.3)addP({x:a.x+rnd(-.4,.4),y:a.y+rnd(-.4,.4),z:rnd(10,60),vz:rnd(5,20),life:1.5,col:'#c0d8ff',size:1.6,add:1,k:'spark'})}};
/* ---- particles ---- */
function addP(p){p.max=p.life;p.vx=p.vx||0;p.vy=p.vy||0;p.vz=p.vz||0;p.z=p.z||0;if(W.parts.length<(isMobile?260:500))W.parts.push(p)}
function fxBurst(x,y,col,n,k){for(let i=0;i<n*(isMobile?.6:1);i++){const a=rnd(6.28),s=rnd(.5,2.5);
 if(k==='smoke')addP({x,y,z:rnd(5,30),vx:Math.cos(a)*s*.3,vy:Math.sin(a)*s*.3,vz:rnd(5,20),life:rnd(.8,1.6),col,size:rnd(4,9),k:'smoke'});
 else if(k==='dust')addP({x,y,z:rnd(0,8),vx:Math.cos(a)*s*.6,vy:Math.sin(a)*s*.6,vz:rnd(10,40),life:rnd(.5,1.1),col,size:rnd(3,7),k:'smoke'});
 else if(k==='heal')addP({x:x+rnd(-.4,.4),y:y+rnd(-.4,.4),z:rnd(0,20),vz:rnd(20,45),life:rnd(.7,1.3),col,size:rnd(1.5,3),add:1,k:'spark'});
 else if(k==='blood')addP({x,y,z:rnd(20,34),vx:Math.cos(a)*s*.5,vy:Math.sin(a)*s*.5,vz:rnd(20,60),g:1,life:rnd(.4,.8),col,size:rnd(1.2,2.4),k:'blood'});
 else addP({x,y,z:rnd(10,40),vx:Math.cos(a)*s*.8,vy:Math.sin(a)*s*.8,vz:rnd(10,70),g:k==='spark'?1:0,life:rnd(.4,1),col,size:rnd(1.5,4),add:1,k:k==='fire'?'fire':'spark'})}}
function fxRing(x,y,r,col){for(let i=0;i<(isMobile?24:40);i++){const a=i/40*6.28;addP({x:x+Math.cos(a)*r*.9,y:y+Math.sin(a)*r*.9,z:4,vz:rnd(15,35),life:rnd(.5,.9),col,size:2,add:1,k:'spark'})}}
function boltFx(a,b,col='#d0e8ff'){W.bolts.push({a:{x:a.x,y:a.y},b:{x:b.x,y:b.y},t:.25,col})}
function lightFlash(p,c,r){W.dynLights.push({x:p.x,y:p.y,r,c,t:.6,max:.6})}
function updateParts(dt){for(const p of W.parts){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.g)p.vz-=160*dt;if(p.k==='firefly'){p.vx+=rnd(-1,1)*dt;p.vy+=rnd(-1,1)*dt;p.vx*=.98;p.vy*=.98;p.vz=Math.sin(R.t+p.ph)*3}if(p.z<0&&p.g){p.z=0;p.vz=0;p.vx=p.vy=0}}
 W.parts=W.parts.filter(p=>p.life>0);W.texts=W.texts.filter(f=>(f.t-=dt)>0);W.barks=W.barks.filter(b=>(b.t-=dt)>0);W.bolts=W.bolts.filter(b=>(b.t-=dt)>0);W.dynLights=W.dynLights.filter(d=>(d.t-=dt)>0);
 // ambient
 const d=W.map.def;const amb=d.music==='forest'?'firefly':d.gen==='out'?'ember':d.wall==='deep'?'mote':d.wall==='cave'?'ash':'dust';
 if(Math.random()<dt*(isMobile?5:10)){const c=W.party[0]||{x:20,y:20};const x=c.x+rnd(-10,10),y=c.y+rnd(-10,10);
  if(amb==='firefly')addP({x,y,z:rnd(6,30),life:rnd(4,8),col:'#d0ff70',size:2,add:1,k:'firefly',ph:rnd(6)});
  else if(amb==='ember')addP({x,y,z:rnd(0,20),vx:rnd(-.2,.3),vy:rnd(-.3,.1),vz:rnd(6,16),life:rnd(3,5),col:'#ffb070',size:1.2,add:1,k:'spark'});
  else if(amb==='mote')addP({x,y,z:rnd(0,40),vz:rnd(3,10),life:rnd(3,6),col:'#b0a0ff',size:1.4,add:1,k:'spark'});
  else if(amb==='ash')addP({x,y,z:rnd(30,60),vx:rnd(-.1,.1),vz:-rnd(4,9),life:rnd(4,7),col:'#9a8a80',size:1.3,k:'spark'});
  else addP({x,y,z:rnd(0,40),vx:rnd(-.05,.05),vz:rnd(-2,2),life:rnd(3,6),col:'#d8c8a0',size:1,add:1,k:'spark'})}}
/* ---- painted vignettes for story panels ---- */
function paintScene(cv,kind,seed=1){const c=cv.getContext('2d'),w=cv.width,h=cv.height,r=RNG(seed*77+hashStr(kind));
 const P={road:{sky:['#2a1a2a','#a04a2a','#f0a050'],sun:[.7,.55,'#ffd080'],hills:['#3a2a2a','#2a1e1e','#1a1212'],fg:'trees'},
  village:{sky:['#2a2a3a','#7a5a4a','#e0a060'],sun:[.3,.5,'#ffe0a0'],hills:['#4a4a3a','#3a3a2a','#2a2418'],fg:'houses'},
  forest:{sky:['#0a1a14','#1a3a2a','#4a6a4a'],sun:[.6,.3,'#d0ffd0'],hills:['#1a2a1a','#122012','#0a140a'],fg:'trees'},
  chapel:{sky:['#0a0a14','#1a1a2a','#3a3a5a'],sun:[.5,.25,'#c0d0ff'],hills:['#1a1a24','#14141c','#0a0a10'],fg:'ruins'},
  mine:{sky:['#140a06','#3a1a0a','#8a3a14'],sun:[.5,.8,'#ff8030'],hills:['#2a1a12','#1a100a','#0a0604'],fg:'mine'},
  throne:{sky:['#06040e','#1a1030','#4a2a7a'],sun:[.5,.4,'#c0a0ff'],hills:['#140e20','#0e0a18','#06040c'],fg:'throne'},
  crown:{sky:['#04030a','#140e24','#2a1a4a'],sun:[.5,.45,'#ffe0a0'],hills:['#0a0812','#06050c','#000'],fg:'crown'},
  memory:{sky:['#0a1424','#2a4a6a','#a0c0e0'],sun:[.5,.5,'#ffffff'],hills:['#1a2a3a','#122030','#0a1420'],fg:'none'},
  camp:{sky:['#05060c','#10142a','#2a2a4a'],sun:[.8,.2,'#e0e0ff'],hills:['#0a0c14','#06080e','#020306'],fg:'camp'},
  barrow:{sky:['#0a100e','#1a2a24','#5a7a6a'],sun:[.3,.3,'#e0fff0'],hills:['#1a2420','#121a16','#0a0e0c'],fg:'barrow'},
  dawn:{sky:['#2a3a5a','#c08070','#ffe0b0'],sun:[.5,.65,'#fff0c0'],hills:['#4a4a5a','#3a3a48','#2a2834'],fg:'trees'},
  dark:{sky:['#000','#100a1a','#3a1a3a'],sun:[.5,.6,'#a040a0'],hills:['#0a060e','#06040a','#000'],fg:'crown'}}[kind]||{sky:['#111','#333','#666'],sun:[.5,.5,'#fff'],hills:['#222','#181818','#0e0e0e'],fg:'none'};
 const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,P.sky[0]);g.addColorStop(.6,P.sky[1]);g.addColorStop(1,P.sky[2]);c.fillStyle=g;c.fillRect(0,0,w,h);
 const sg=c.createRadialGradient(P.sun[0]*w,P.sun[1]*h,0,P.sun[0]*w,P.sun[1]*h,h*.8);sg.addColorStop(0,hexA(P.sun[2],.9));sg.addColorStop(.1,hexA(P.sun[2],.5));sg.addColorStop(1,hexA(P.sun[2],0));c.fillStyle=sg;c.fillRect(0,0,w,h);
 for(let i=0;i<260;i++)dab(c,r.range(0,w),r.range(0,h*.7),r.range(30,110),r.range(8,22),r.pick(P.sky),.035);
 if(kind==='camp'||kind==='chapel'||kind==='crown'||kind==='dark')for(let i=0;i<120;i++){c.globalAlpha=r.range(.2,.9);c.fillStyle='#fff';c.fillRect(r.range(0,w),r.range(0,h*.6),1.2,1.2)}
 P.hills.forEach((hc,li)=>{const base=h*(.5+li*.14),amp=h*(.22-li*.05);c.globalAlpha=1;c.fillStyle=hc;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w;x+=6){const n=fbm(x*.004*(li+1),li*10,seed+li*13,4);c.lineTo(x,base-n*amp*2+amp*.6)}c.lineTo(w,h);c.fill();
  for(let i=0;i<90;i++)dab(c,r.range(0,w),base+r.range(0,h*.3),r.range(14,50),r.range(3,8),shade(hc,r.range(-.15,.18)),.12);
  c.globalAlpha=.18;const mg=c.createLinearGradient(0,base-20,0,base+40);mg.addColorStop(0,'rgba(255,255,255,0)');mg.addColorStop(.5,hexA(P.sky[2],.6));mg.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=mg;c.fillRect(0,base-20,w,60);c.globalAlpha=1});
 const fgc='#050304';c.fillStyle=fgc;c.strokeStyle=fgc;
 if(P.fg==='trees')for(let i=0;i<14;i++){const x=r.range(0,w),hh=r.range(h*.25,h*.6),ww=hh*.22;if(x>w*.3&&x<w*.7&&r()<.7)continue;c.beginPath();c.moveTo(x,h-hh);c.lineTo(x+ww,h);c.lineTo(x-ww,h);c.fill()}
 if(P.fg==='houses'){for(let i=0;i<7;i++){const x=w*.1+i*w*.13+r.range(-20,20),y=h*.78,ww=r.range(50,90),hh=r.range(30,50);c.fillRect(x,y-hh,ww,hh+h);c.beginPath();c.moveTo(x-8,y-hh);c.lineTo(x+ww/2,y-hh-35);c.lineTo(x+ww+8,y-hh);c.fill();c.fillStyle='#ffc060';c.globalAlpha=.8;c.fillRect(x+ww*.3,y-hh*.6,7,7);c.globalAlpha=1;c.fillStyle=fgc}}
 if(P.fg==='ruins'){for(let i=0;i<5;i++){const x=w*.15+i*w*.18,hh=r.range(h*.3,h*.6);c.fillRect(x,h-hh,24,hh);if(i<4){c.lineWidth=18;c.beginPath();c.arc(x+w*.09+12,h-hh+20,w*.09,Math.PI,0);c.stroke()}}}
 if(P.fg==='mine'){c.lineWidth=14;c.beginPath();c.moveTo(w*.35,h);c.lineTo(w*.35,h*.45);c.lineTo(w*.65,h*.45);c.lineTo(w*.65,h);c.stroke();c.fillStyle='#ff6020';c.globalAlpha=.5;c.fillRect(w*.37,h*.48,w*.26,h);c.globalAlpha=1}
 if(P.fg==='camp'){const fx=w*.5,fy=h*.88;const fg2=c.createRadialGradient(fx,fy,0,fx,fy,h*.6);fg2.addColorStop(0,'rgba(255,160,60,.7)');fg2.addColorStop(1,'rgba(255,100,30,0)');c.fillStyle=fg2;c.fillRect(0,0,w,h);c.fillStyle=fgc;
  [[.3,1],[.68,.9],[.4,.85],[.6,1.1]].forEach(([x,s])=>{c.beginPath();c.ellipse(w*x,h*.84-30*s,12*s,14*s,0,0,7);c.fill();c.beginPath();c.ellipse(w*x,h,24*s,48*s,0,0,7);c.fill()})}
 if(P.fg==='barrow'){for(let i=0;i<4;i++){const x=w*(.15+i*.24);c.beginPath();c.ellipse(x,h*.95,w*.12,h*.25,0,Math.PI,0);c.fill()}for(let i=0;i<6;i++){const x=r.range(0,w);c.fillRect(x,h*.6,10,h)}}
 if(P.fg==='throne'||P.fg==='crown'){const cx=w*.5,cy=h*.55;c.fillStyle=fgc;c.beginPath();c.moveTo(cx-60,h);c.lineTo(cx-50,cy);c.lineTo(cx-30,cy-60);c.lineTo(cx,cy-30);c.lineTo(cx+30,cy-60);c.lineTo(cx+50,cy);c.lineTo(cx+60,h);c.fill();
  if(P.fg==='crown'){c.globalCompositeOperation='lighter';const cg=c.createRadialGradient(cx,cy-70,0,cx,cy-70,90);cg.addColorStop(0,'rgba(255,230,160,.9)');cg.addColorStop(1,'rgba(255,200,100,0)');c.fillStyle=cg;c.fillRect(cx-100,cy-170,200,200);c.globalCompositeOperation='source-over';
   c.fillStyle='#e0c060';c.beginPath();c.moveTo(cx-30,cy-60);c.lineTo(cx-26,cy-90);c.lineTo(cx-12,cy-72);c.lineTo(cx,cy-100);c.lineTo(cx+12,cy-72);c.lineTo(cx+26,cy-90);c.lineTo(cx+30,cy-60);c.closePath();c.fill()}}
 if(kind==='memory'){c.globalCompositeOperation='lighter';for(let i=0;i<70;i++){const x=r.range(0,w),y=r.range(0,h),rr=r.range(4,30);const mg=c.createRadialGradient(x,y,0,x,y,rr);mg.addColorStop(0,'rgba(200,230,255,.5)');mg.addColorStop(1,'rgba(100,150,255,0)');c.fillStyle=mg;c.fillRect(x-rr,y-rr,rr*2,rr*2)}c.globalCompositeOperation='source-over'}
 for(let i=0;i<500;i++)dab(c,r.range(0,w),r.range(0,h),r.range(2,9),r.range(1,4),r()<.5?'#000':'#fff',.03);
 const vg=c.createRadialGradient(w/2,h/2,h*.3,w/2,h/2,w*.7);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.7)');c.fillStyle=vg;c.fillRect(0,0,w,h);c.globalAlpha=1}
