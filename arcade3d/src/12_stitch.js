// ---------- 12. STITCH MATCH 3D ----------
const STITCH=[['heart','#d8304a'],['star','#e8a820'],['flower','#e870a8'],['diamond','#2a6ab8'],['leaf','#3a9a4a'],['moon','#7a4ab8']];
function stitchTex(k){const[name,col]=STITCH[k];return ctex('stitch'+k,192,192,(g,w,h)=>{g.fillStyle='#f4eedd';g.fillRect(0,0,w,h);g.fillStyle='rgba(120,100,70,.18)';for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8)g.fillRect(x,y,2,2);
 const N=12,[mc,mg]=mk(N,N);mg.fillStyle='#000';mg.save();mg.translate(N/2,N/2);mg.scale(N/24,N/24);mg.translate(-12,-12);const ic=ICONS[name=='leaf'?'umbrella':name=='moon'?'clock':name=='flower'?'flower':name=='diamond'?'diamond':name];
 if(name=='leaf'){mg.beginPath();mg.ellipse(12,12,10,5.5,-.7,0,TAU);mg.fill()}else if(name=='moon'){mg.beginPath();mg.arc(12,12,9.5,0,TAU);mg.fill();mg.globalCompositeOperation='destination-out';mg.beginPath();mg.arc(16.5,9,8,0,TAU);mg.fill()}else for(const L of ic)if(L.fill)mg.fill(new Path2D(L.d),L.eo?'evenodd':'nonzero');mg.restore();
 const d=mg.getImageData(0,0,N,N).data,cs=w/(N+2),dk=new T3.Color(col).multiplyScalar(.6).getStyle(),lt=new T3.Color(col).lerp(new T3.Color('#fff'),.35).getStyle();g.lineCap='round';
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){if(d[(j*N+i)*4+3]<100)continue;const x=(i+1)*cs,y=(j+1)*cs;g.lineWidth=cs*.32;g.strokeStyle=dk;g.beginPath();g.moveTo(x+2,y+2);g.lineTo(x+cs-2,y+cs-2);g.stroke();g.strokeStyle=col;g.beginPath();g.moveTo(x+cs-2,y+2);g.lineTo(x+2,y+cs-2);g.stroke();
  g.lineWidth=cs*.1;g.strokeStyle=lt;g.beginPath();g.moveTo(x+cs*.35,y+cs*.25);g.lineTo(x+cs*.7,y+cs*.25);g.stroke()}
 g.strokeStyle=col;g.setLineDash([6,5]);g.lineWidth=3;g.strokeRect(5,5,w-10,h-10)})}
G[11]=(Object.assign(ORIG[11],{
init(){const s=newScene(this,'#3a2a1a',40,.5,120);this.cam.position.set(0,14,6.4);this.cam.lookAt(0,0,.3);lights(s,'#fff6e8','#6a5a4a',.6,'#fff0d8',.55,[-5,12,6],9);
 const wood=ctex('tableWood',512,512,(g,w,h)=>{g.fillStyle='#8a5a32';g.fillRect(0,0,w,h);for(let i=0;i<140;i++){g.strokeStyle=`rgba(${R()<.5?'60,30,10':'200,140,80'},${rnd(.05,.2)})`;g.lineWidth=rnd(1,4);const y=R()*h;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+rnd(-20,20),w*.6,y+rnd(-20,20),w,y+rnd(-10,10));g.stroke()}},{rep:[3,3]});
 const tb=mesh(PLN(60,40),MT.lam('#ffffff',{map:wood}),s,0,-.35,0);tb.rotation.x=-Math.PI/2;tb.receiveShadow=true;
 const aida=ctex('aida',256,256,(g,w,h)=>{g.fillStyle='#f4eedd';g.fillRect(0,0,w,h);g.fillStyle='rgba(150,130,100,.35)';for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){g.fillRect(x,y,3,3)}},{rep:[6,6]});
 this.hoop=grp(s);const cloth=mesh(new T3.CircleGeometry(6.4,64),MT.lam('#ffffff',{map:aida}),this.hoop,0,-.2,0);cloth.rotation.x=-Math.PI/2;cloth.receiveShadow=true;
 const hw=MT.std('#c89058',{roughness:.5});const ring=mesh(TOR(6.5,.28,12,96),hw,this.hoop,0,-.1,0);ring.rotation.x=Math.PI/2;mesh(TOR(6.85,.2,12,96),hw,this.hoop,0,-.15,0).rotation.x=Math.PI/2;
 const clamp1=grp(this.hoop,0,0,-6.9);mesh(BOX(.5,.5,.6),hw,clamp1);const sc=mesh(CYL(.08,.08,1.4,8),MT.std('#c0c0c0',{metalness:.8,roughness:.3}),clamp1,0,0,-.3);sc.rotation.z=Math.PI/2;shad(this.hoop);
 for(let i=0;i<5;i++){const sp=grp(s,-11+i*.1,0,-3+i*1.6);mesh(CYL(.6,.6,1.2,16),MT.lam(STITCH[i][1]),sp,0,.3,0);mesh(CYL(.7,.7,.15,16),MT.lam('#e8d8b8'),sp,0,.95,0);mesh(CYL(.7,.7,.15,16),MT.lam('#e8d8b8'),sp,0,-.3,0);sp.rotation.x=Math.PI/2*(i%2);shad(sp)}
 const ns=mesh(CYL(.03,.01,3,6),MT.std('#d0d0d0',{metalness:.9,roughness:.2}),s,10,0,2);ns.rotation.set(Math.PI/2,0,.4);
 this.tileG=BOX(1,.22,1);this.side=MT.lam('#e8dcc0');this.mats=STITCH.map((_,k)=>[this.side,this.side,MT.lam('#ffffff',{map:stitchTex(k)}),this.side,this.side,this.side]);
 this.N=8;this.grid=[];this.tiles=[];for(let r=0;r<8;r++){this.grid.push([]);for(let c=0;c<8;c++){let k;do{k=ri(0,5)}while((c>1&&this.grid[r][c-1].k==k&&this.grid[r][c-2].k==k)||(r>1&&this.grid[r-1][c].k==k&&this.grid[r-2][c].k==k));this.grid[r].push(this.newTile(k,r,c,r*.3+4))}}
 this.sel=null;this.time=60;this.level=1;this.target=1000;this.busy=0;this.chain=0;this.swapBack=null;this.drag=null;
 this.selM=mesh(TOR(.62,.06,8,32),MT.bas('#ffd040'),s,0,.2,0);this.selM.rotation.x=Math.PI/2;this.selM.visible=false},
pos(r,c){return V3((c-3.5)*1.12,0,(r-3.5)*1.12)},
newTile(k,r,c,drop=0){const m=new T3.Mesh(this.tileG,this.mats[k]);m.castShadow=true;const p=this.pos(r,c);m.position.set(p.x,drop,p.z);this.hoop.add(m);const t={k,m,r,c,die:0};this.tiles.push(t);return t},
cellAt(x,y){const p=mplane(this.cam,PLY(0),x,y);if(!p)return null;const c=Math.round(p.x/1.12+3.5),r=Math.round(p.z/1.12+3.5);return r>=0&&c>=0&&r<8&&c<8?[r,c]:null},
swap(a,b){const g=this.grid,t=g[a[0]][a[1]];g[a[0]][a[1]]=g[b[0]][b[1]];g[b[0]][b[1]]=t;g[a[0]][a[1]].r=a[0];g[a[0]][a[1]].c=a[1];g[b[0]][b[1]].r=b[0];g[b[0]][b[1]].c=b[1]},
find(){const g=this.grid,out=new Set();for(let r=0;r<8;r++)for(let c=0;c<8;c++){const k=g[r][c]&&g[r][c].k;if(k==null)continue;
  if(c<6&&g[r][c+1].k==k&&g[r][c+2].k==k){let e=c;while(e<8&&g[r][e].k==k){out.add(r*8+e);e++}}if(r<6&&g[r+1][c].k==k&&g[r+2][c].k==k){let e=r;while(e<8&&g[e][c].k==k){out.add(e*8+c);e++}}}return[...out]},
trySwap(a,b){if(Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])!=1)return;this.swap(a,b);this.chain=0;tone({f:mf(72),d:.08,type:'sine',v:.05,pl:1,bus:sfx});if(!this.find().length){this.swapBack=[a,b];this.busy=.25}else this.busy=.22},
resolve(){const m=this.find();if(!m.length){this.chain=0;return false}this.chain++;const g=this.grid;
 for(const id of m){const r=id/8|0,c=id%8,t=g[r][c];t.die=.001;this.fx.burst(t.m.position.clone().applyMatrix4(this.hoop.matrixWorld).add(V3(0,.3,0)),[STITCH[t.k][1],'#ffffff'],5,3,.06,{shape:'box',up:2,life:.7});g[r][c]=null}
 const pts=m.length*10*this.chain*this.level;this.score+=pts;this.time=Math.min(60,this.time+m.length*.45);const p0=this.pos(m[0]/8|0,m[0]%8);this.fx.text(p0.add(V3(0,.8,0)),'+'+pts+(this.chain>1?' ×'+this.chain:''),'#3a2a1a',26);
 [0,4,7,12].slice(0,Math.min(4,1+this.chain)).forEach((n,i)=>tone({t:NOW()+i*.05,f:mf(76+n),d:.5,type:'sine',v:.06,pl:1,bus:sfx}));
 for(let c=0;c<8;c++){let w=7;for(let r=7;r>=0;r--)if(g[r][c]){if(r!=w){g[w][c]=g[r][c];g[w][c].r=w;g[r][c]=null}w--}for(let r=w;r>=0;r--){g[r][c]=this.newTile(ri(0,5),r,c,3+(w-r)*.5)}}
 if(this.score>=this.target){this.level++;this.target+=1000*this.level;this.time=Math.min(60,this.time+15);banner(this,'Pattern '+this.level,'+15s of thread')}return true},
update(dt){if(this.busy>0){this.busy-=dt;if(this.busy<=0){if(this.swapBack){this.swap(...this.swapBack);this.swapBack=null;this.busy=.2;tone({f:mf(60),d:.1,type:'sine',v:.04,bus:sfx})}else if(this.resolve())this.busy=.3}}
 this.time-=dt*(1+this.level*.08);if(this.time<=0){this.time=0;over(this,'OUT OF THREAD');return}if(this.busy>0)return;
 if(M.click){const c=this.cellAt(M.x,M.y);if(c){if(this.sel&&Math.abs(this.sel[0]-c[0])+Math.abs(this.sel[1]-c[1])==1){this.trySwap(this.sel,c);this.sel=null}else{this.sel=c;this.drag={c,x:M.x,y:M.y}}}}
 if(this.drag&&M.down&&this.sel){const dx=M.x-this.drag.x,dy=M.y-this.drag.y;if(Math.hypot(dx,dy)>26){const a=this.drag.c,b=Math.abs(dx)>Math.abs(dy)?[a[0],a[1]+Math.sign(dx)]:[a[0]+Math.sign(dy),a[1]];this.drag=null;this.sel=null;if(b[0]>=0&&b[1]>=0&&b[0]<8&&b[1]<8)this.trySwap(a,b)}}
 if(!M.down)this.drag=null;
 const kd={arrowup:[-1,0],arrowdown:[1,0],arrowleft:[0,-1],arrowright:[0,1]};if(!this.cur)this.cur=[3,3];for(const k in kd)if(prs[k]){const d=kd[k];if(this.sel&&this.ksel){const b=[this.sel[0]+d[0],this.sel[1]+d[1]];if(b[0]>=0&&b[1]>=0&&b[0]<8&&b[1]<8)this.trySwap(this.sel,b);this.sel=null;this.ksel=0}else{this.cur=[clamp(this.cur[0]+d[0],0,7),clamp(this.cur[1]+d[1],0,7)];this.kc=1}}
 if(P('space','enter')&&this.kc){this.sel=this.sel?null:[...this.cur];this.ksel=!!this.sel}},
draw(dt){for(const t of this.tiles){if(t.die){t.die+=dt;t.m.scale.setScalar(Math.max(.01,1-t.die*4));t.m.rotation.y+=dt*10;continue}const p=this.pos(t.r,t.c),m=t.m.position;m.x=damp(m.x,p.x,16,dt);m.z=damp(m.z,p.z,16,dt);m.y=m.y>0?Math.max(0,m.y-dt*12):0}
 this.tiles=this.tiles.filter(t=>{if(t.die<.3)return true;this.hoop.remove(t.m);return false});
 const sc=this.sel||(this.kc?this.cur:null);this.selM.visible=!!sc;if(sc){const p=this.pos(...sc);this.selM.position.set(p.x,.25,p.z);this.selM.material.color.set(this.sel?'#ffd040':'#ffffff');this.selM.scale.setScalar(1+Math.sin(T*8)*.05)}
 if(this.sel){const t=this.grid[this.sel[0]][this.sel[1]];if(t)t.m.position.y=.15+Math.sin(T*10)*.05}
 this.hoop.rotation.z=Math.sin(T*.4)*.012;this.hoop.rotation.x=Math.sin(T*.3)*.012;this.fx.update(dt);const F="'Pixelify Sans',sans-serif";this.fx.hud(this.cam,F,'rgba(244,238,221,.9)');
 hudBox(14,12,290,70,'rgba(244,238,221,.92)','#d8304a',6);txt('Score '+this.score,28,42,`24px ${F}`,'#3a2a1a');txt('pattern '+this.level+' · next at '+this.target,28,68,`16px ${F}`,'#6a4a2a');
 const tw=Math.min(420,W*.38),tx0=W-tw-30;txt('thread',tx0,36,`16px ${F}`,'#f4eedd');ctx.strokeStyle='rgba(244,238,221,.4)';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(tx0,50);ctx.lineTo(tx0+tw,50);ctx.stroke();
 ctx.strokeStyle=this.time<10?'#ff6060':'#d8304a';ctx.setLineDash([10,6]);ctx.beginPath();ctx.moveTo(tx0,50);ctx.lineTo(tx0+tw*this.time/60,50);ctx.stroke();ctx.setLineDash([]);ctx.lineCap='butt'}
}));
