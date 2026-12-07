// ---------- 11. HEAT SIGNATURE 3D (thermal camera shader) ----------
const HEAT=(h,o={})=>MT.lam('#202020',Object.assign({emissive:new T3.Color(h,h,h)},o));
G[10]=(Object.assign(ORIG[10],{
post:`vec3 pal(float t){t=clamp(t,0.,1.);vec3 a=vec3(.02,0.,.07),b=vec3(.3,.02,.42),c=vec3(.82,.08,.36),d=vec3(1.,.5,.04),e=vec3(1.,.93,.45);
 if(t<.22)return mix(a,b,t/.22);if(t<.46)return mix(b,c,(t-.22)/.24);if(t<.7)return mix(c,d,(t-.46)/.24);if(t<.88)return mix(d,e,(t-.7)/.18);return mix(e,vec3(1.),(t-.88)/.12);}
void main(){vec2 p=1.5*u0.x/res;vec3 c=tx(vUv)*.4+(tx(vUv+vec2(p.x,0.))+tx(vUv-vec2(p.x,0.))+tx(vUv+vec2(0.,p.y))+tx(vUv-vec2(0.,p.y)))*.15;float h=lum(c)+(h21(gl_FragCoord.xy+fract(time)*91.)-.5)*.05;
 vec3 col=pal(h);col*=.9+.1*sin(gl_FragCoord.y*3.14159/(1.5*u0.x));vec2 q=vUv-.5;col*=1.-dot(q,q)*1.1;col=mix(col,vec3(1.,.1,.1)*h,u0.y*.35*(.5+.5*sin(time*12.)));gl_FragColor=vec4(col,1.);}`,
postU(U){U.u0.value.set(R3.dpr,this.alarm||0,0,0)},
init(){this.level=0;this.alarm=0;this.next()},
next(){this.level++;const s=newScene(this,'#000',50,.5,120);s.add(new T3.AmbientLight('#ffffff',.25));const d=new T3.DirectionalLight('#ffffff',.25);d.position.set(3,10,4);s.add(d);
 const GW=this.GW=22,GH=this.GH=14;let m;for(let tries=0;tries<30;tries++){m=[...Array(GH)].map((_,j)=>[...Array(GW)].map((_,i)=>i==0||j==0||i==GW-1||j==GH-1?1:0));
  for(let k=0;k<14+this.level;k++){const hz=R()<.5,L=ri(3,7),x=ri(2,GW-3),y=ri(2,GH-3);for(let q=0;q<L;q++){const xx=hz?x+q:x,yy=hz?y:y+q;if(xx>0&&yy>0&&xx<GW-1&&yy<GH-1&&!(xx<4&&yy>GH-5)&&!(xx>GW-5&&yy<4))m[yy][xx]=1}}
  const seen=new Set(['1,'+(GH-2)]),st=[[1,GH-2]];while(st.length){const[x,y]=st.pop();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const k=(x+a)+','+(y+b);if(!m[y+b][x+a]&&!seen.has(k)){seen.add(k);st.push([x+a,y+b])}}}
  let tot=0;for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)if(!m[j][i])tot++;if(seen.size==tot)break}
 this.map=m;const wg=BOX(1,1.6,1),wm=HEAT(.2);let n=0;for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)if(m[j][i])n++;const im=new T3.InstancedMesh(wg,wm,n);n=0;const m4=new T3.Matrix4();
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)if(m[j][i]){m4.makeTranslation(i-GW/2+.5,.8,j-GH/2+.5);im.setMatrixAt(n++,m4)}s.add(im);
 const fl=mesh(PLN(GW,GH),HEAT(.08),s,0,0,0);fl.rotation.x=-Math.PI/2;for(let i=0;i<12;i++){const pipe=mesh(BOX(rnd(1,4),.02,.15),HEAT(rnd(.2,.4)),s,rnd(-GW/2,GW/2),.02,rnd(-GH/2,GH/2));pipe.rotation.y=R()<.5?0:Math.PI/2}
 const floors=[];for(let j=1;j<GH-1;j++)for(let i=1;i<GW-1;i++)if(!m[j][i])floors.push([i,j]);
 this.p={x:1.5-GW/2,z:GH/2-1.5};this.pm=grp(s);mesh(CAP(.25,.5,4,10),HEAT(.72),this.pm,0,.55,0);mesh(SPH(.2,12,8),HEAT(.92),this.pm,0,1.15,0);
 this.exit={x:GW-2,y:1};this.exM=mesh(BOX(.9,.05,.9),HEAT(.3),s,this.exit.x-GW/2+.5,.04,this.exit.y-GH/2+.5);this.exF=mesh(BOX(.9,2,.08),HEAT(.3),s,this.exit.x-GW/2+.5,1,this.exit.y-GH/2+.05);
 this.drives=[];const far=floors.filter(([i,j])=>i+(GH-j)>8);for(let k=0;k<Math.min(7,2+this.level);k++){const[i,j]=far.splice(ri(0,far.length-1),1)[0];const g=grp(s,i-GW/2+.5,0,j-GH/2+.5);mesh(BOX(.35,.12,.5),HEAT(.75),g,0,.3,0);mesh(CYL(.04,.04,.3,4),HEAT(.4),g,0,.15,0);this.drives.push({g,i,j})}
 this.guards=[];const gf=floors.filter(([i,j])=>i>6||j<GH-6);for(let k=0;k<Math.min(6,1+Math.ceil(this.level*.8));k++){const[i,j]=pick(gf),g=grp(s,i-GW/2+.5,0,j-GH/2+.5);mesh(CAP(.28,.6,4,10),HEAT(.82),g,0,.6,0);mesh(SPH(.22,12,8),HEAT(1),g,0,1.3,0);mesh(BOX(.12,.12,.4),HEAT(.55),g,.15,.9,.3);
  const cg=new T3.BufferGeometry();cg.setAttribute('position',new T3.Float32BufferAttribute(new Float32Array(28*3),3));{const ix=[];for(let i=1;i<=26;i++)ix.push(0,i,i+1);cg.setIndex(ix)}const cone=new T3.Mesh(cg,MT.bas('#909090',{transparent:true,opacity:.42,depthWrite:false,side:T3.DoubleSide}));cone.position.y=.05;s.add(cone);this.guards.push({g,x:g.position.x,z:g.position.z,a:R()*TAU,path:[],cone,wait:rnd(0,1.5),sp:1.5+this.level*.12,look:0})}
 this.got=0;this.alarm=0;this.camP=V3(this.p.x,13,this.p.z+7);if(this.level>1)banner(this,'Floor '+this.level,['','','more guards','tighter corridors','they move faster'][this.level]||'deeper inside')},
wall(x,z){const i=Math.floor(x+this.GW/2),j=Math.floor(z+this.GH/2);return!this.map[j]||this.map[j][i]!==0},
ray(x,z,a,maxd){for(let d=.1;d<maxd;d+=.12)if(this.wall(x+Math.sin(a)*d,z+Math.cos(a)*d))return d;return maxd},
bfs(sx,sy,tx,ty){const k=(x,y)=>y*this.GW+x,prev=new Map([[k(sx,sy),-1]]),q=[[sx,sy]];while(q.length){const[x,y]=q.shift();if(x==tx&&y==ty)break;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+a,ny=y+b;if(!this.map[ny][nx]&&!prev.has(k(nx,ny))){prev.set(k(nx,ny),k(x,y));q.push([nx,ny])}}}
 const out=[];let c=k(tx,ty);if(!prev.has(c))return out;while(c!=-1&&c!==undefined){out.unshift([c%this.GW,Math.floor(c/this.GW)]);c=prev.get(c)}return out},
update(dt){const p=this.p,sp=3*dt*(K('shift')?.5:1);let dx=ax()*sp,dz=ay()*sp;if(dx&&dz){dx*=.707;dz*=.707}const r=.28,ok=(x,z)=>!this.wall(x-r,z-r)&&!this.wall(x+r,z-r)&&!this.wall(x-r,z+r)&&!this.wall(x+r,z+r);
 if(ok(p.x+dx,p.z))p.x+=dx;if(ok(p.x,p.z+dz))p.z+=dz;if(dx||dz)this.face=Math.atan2(dx,dz);
 for(const d of this.drives){if(!d.got&&Math.hypot(d.g.position.x-p.x,d.g.position.z-p.z)<.6){d.got=1;this.got++;d.g.visible=false;const pts=100*this.level;this.score+=pts;this.fx.text(d.g.position.clone().add(V3(0,1,0)),'+'+pts,'#ffffff',24);arp([76,79,83],NOW(),.06,{d:.15,type:'sine',v:.06,bus:sfx});
  if(this.got==this.drives.length)tone({f:mf(64),slide:mf(76),d:.5,type:'triangle',v:.08,bus:sfx})}}
 const ex=this.exit;if(this.got==this.drives.length&&Math.hypot(ex.x-this.GW/2+.5-p.x,ex.y-this.GH/2+.5-p.z)<.7){const b=300*this.level;this.score+=b;arp([60,64,67,72,76],NOW(),.07,{d:.3,type:'triangle',v:.08,bus:sfx});this.next();return}
 let seen=0;for(const g of this.guards){if(g.wait>0){g.wait-=dt;g.look+=dt*1.6;g.a+=Math.sin(g.look)*dt*1.2}else{if(!g.path.length){const fx=Math.floor(g.x+this.GW/2),fz=Math.floor(g.z+this.GH/2);let t;for(let q=0;q<20;q++){t=[ri(1,this.GW-2),ri(1,this.GH-2)];if(!this.map[t[1]][t[0]]&&Math.abs(t[0]-fx)+Math.abs(t[1]-fz)>4)break}g.path=this.bfs(fx,fz,t[0],t[1]).slice(1,9);if(!g.path.length)g.wait=1}
   else{const[i,j]=g.path[0],tx=i-this.GW/2+.5,tz=j-this.GH/2+.5,ddx=tx-g.x,ddz=tz-g.z,dd=Math.hypot(ddx,ddz);if(dd<.05){g.path.shift();if(!g.path.length)g.wait=rnd(.8,2.2)}else{const s2=Math.min(dd,g.sp*dt);g.x+=ddx/dd*s2;g.z+=ddz/dd*s2;let da=Math.atan2(ddx,ddz)-g.a;da=Math.atan2(Math.sin(da),Math.cos(da));g.a+=da*Math.min(1,dt*6)}}}
  const vx=p.x-g.x,vz=p.z-g.z,vd=Math.hypot(vx,vz);let da=Math.atan2(vx,vz)-g.a;da=Math.atan2(Math.sin(da),Math.cos(da));if(vd<5.5&&Math.abs(da)<.62&&this.ray(g.x,g.z,Math.atan2(vx,vz),vd)>=vd-.05){seen=Math.max(seen,1.6-vd*.18);g.alert=1}else g.alert=0;
  if(vd<.55)seen=5}
 if(seen){this.alarm+=dt*seen*.75;if(!this._bp||NOW()>this._bp){this._bp=NOW()+.25;tone({f:1400,d:.04,type:'square',v:.03,bus:sfx})}}else this.alarm=Math.max(0,this.alarm-dt*.25);
 if(this.alarm>=1){this.alarm=1;tone({f:mf(70),slide:mf(58),d:.8,type:'sawtooth',lp:1500,v:.12,bus:sfx});over(this,'ALARM TRIPPED')}},
draw(dt){const p=this.p;this.pm.position.set(p.x,0,p.z);if(this.face!=null)this.pm.rotation.y=this.face;this.camP.lerp(V3(p.x*.45,16.5,p.z*.45+8.5),Math.min(1,dt*3));this.cam.position.copy(this.camP);this.cam.lookAt(this.camP.x,0,this.camP.z-8.5);
 for(const d of this.drives)if(!d.got){d.g.children[0].material.emissive.setScalar(.6+.3*Math.sin(T*5));d.g.rotation.y+=dt}const open=this.got==this.drives.length;this.exM.material.emissive.setScalar(open?.6+.3*Math.sin(T*6):.25);this.exF.material.emissive.setScalar(open?.7:.3);
 for(const g of this.guards){g.g.position.set(g.x,0,g.z);g.g.rotation.y=g.a;const N=26,pos=[g.x,0,g.z];for(let i=0;i<=N;i++){const a=g.a-.62+1.24*i/N,d=this.ray(g.x,g.z,a,5.5);pos.push(g.x+Math.sin(a)*d,0,g.z+Math.cos(a)*d)}
  const geo=g.cone.geometry,pa=geo.attributes.position;pa.array.set(pos);pa.needsUpdate=true;geo.computeBoundingSphere();g.cone.position.set(0,.05,0);g.cone.material.color.setScalar(g.alert?.95:.55)}
 this.fx.update(dt);const F="'Share Tech Mono',monospace";this.fx.hud(this.cam,F);ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=2;const c=26;for(const[x,y,sx,sy]of[[20,20,1,1],[W-20,20,-1,1],[20,H-20,1,-1],[W-20,H-20,-1,-1]]){ctx.beginPath();ctx.moveTo(x,y+sy*c);ctx.lineTo(x,y);ctx.lineTo(x+sx*c,y);ctx.stroke()}
 txt('FLIR·IR  FLOOR '+String(this.level).padStart(2,'0')+'   DRIVES '+this.got+'/'+this.drives.length+'   SCORE '+this.score,40,46,`18px ${F}`,'#f0f0f0');ctx.fillStyle=Math.floor(T*2)%2?'#ff3030':'rgba(255,48,48,.3)';ctx.beginPath();ctx.arc(W-56,40,7,0,TAU);ctx.fill();txt('REC',W-44,46,`16px ${F}`,'#f0f0f0','right');
 txt('ALARM',40,H-36,`16px ${F}`,'#f0f0f0');ctx.strokeStyle='#f0f0f0';ctx.strokeRect(100,H-50,220,16);ctx.fillStyle=this.alarm>.6?'#ff3030':'#ffb040';ctx.fillRect(102,H-48,216*this.alarm,12);
 txt(open?'ALL DRIVES — GET TO THE EXIT':'',W/2,H-36,`18px ${F}`,'#ffe060','center');txt('T+'+(this.t||0).toFixed(1).padStart(6,'0'),W-40,H-36,`16px ${F}`,'#f0f0f0','right')}
}));
