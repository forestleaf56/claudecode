// ---------- 9. WHALE ROAD 3D ----------
G[8]=(Object.assign(ORIG[8],{
post:`void main(){vec3 c=tx(vUv);float l=lum(c);vec2 fc=gl_FragCoord.xy/u0.x;float n=(h21(floor(fc/2.5))-.5)*.08+(h21(floor(fc.yy/9.))-.5)*.05;float v=l+n;
 float s1=abs(fract((fc.x+fc.y*.45)/5.)-.5)*2.,s2=abs(fract((fc.x*.35-fc.y)/4.)-.5)*2.,s3=abs(fract(fc.y/3.5)-.5)*2.;
 float ink=step(v,.16);ink=max(ink,step(s1,.6)*step(v,.42));ink=max(ink,step(s2,.45)*step(v,.3));ink=max(ink,step(s3,.25)*step(v,.62));ink=max(ink,smoothstep(.015,.04,dEdge(vUv,1.4*u0.x)));
 vec3 paper=vec3(.94,.89,.8)*(1.-h21(floor(fc*.5))*.06);vec3 col=mix(paper,vec3(.1,.08,.06),ink);float red=step(.25,c.r-c.g)*step(.35,c.r);col=mix(col,vec3(.72,.16,.1),red*(1.-ink*.7));gl_FragColor=vec4(col,1.);}`,
postU(U){U.u0.value.x=R3.dpr},
init(){const s=newScene(this,'#e8e0d0',40,.5,300);this.cam.position.set(0,6,33);this.cam.lookAt(0,2,0);lights(s,'#ffffff','#404040',.45,'#ffffff',.75,[-10,14,12]);
 const g=PLN(140,50,100,30);g.rotateX(-Math.PI/2);this.sea=mesh(g,MT.lam('#8a8a8a',{flatShading:true}),s,0,0,-8);
 this.cloud=[];for(let i=0;i<6;i++){const c=grp(s,rnd(-40,40),rnd(12,20),-40);for(let k=0;k<4;k++)mesh(SPH(rnd(2,3.5),10,8),MT.lam('#ffffff'),c,k*2.6-4,R(),0).scale.y=.6;this.cloud.push(c)}
 const isl=grp(s,-30,0,-45);mesh(CONE(10,7,7),MT.lam('#6a6a6a',{flatShading:true}),isl,0,2,0);mesh(CONE(6,5,6),MT.lam('#7a7a7a',{flatShading:true}),isl,14,1.5,4);
 this.player=this.mkShip('#c8a070',true);this.player.position.x=-14;this.px=-14;this.enemies=[];this.balls=[];this.BG=null;this.hull=3;this.ang=.6;this.chg=0;this.level=0;this.wind=0;this.cool=0;this.nextWave()},
mkShip(col,me){const g=grp(this.scene);const hs=new T3.Shape();hs.moveTo(-2.6,.6);hs.lineTo(2.9,.6);hs.lineTo(2.2,-.7);hs.quadraticCurveTo(0,-1.1,-2.2,-.7);hs.lineTo(-2.6,.6);
 const hull=mesh(extr(hs,1.5,.12),MT.lam(col),g,0,0,0);mesh(BOX(1.2,.6,1.3),MT.lam(col),g,-2,.85,0);
 const mast=mesh(CYL(.08,.1,5,6),MT.lam('#5a4030'),g,0,3,0);const sm=MT.lam(me?'#f4ecd8':'#3a3a3a',{side:T3.DoubleSide});
 for(const[y,w,h]of[[3.9,2.2,1.4],[2.2,3,1.6]]){const sg=PLN(w,h,8,2),pa=sg.attributes.position;for(let i=0;i<pa.count;i++)pa.setZ(i,Math.sin((pa.getX(i)/w+.5)*Math.PI)*.35);sg.computeVertexNormals();const sail=mesh(sg,sm,g,-(w/2+.1),y,.1)}
 const flag=mesh(PLN(.9,.5),MT.lam(me?'#c8302a':'#111111',{side:T3.DoubleSide}),g,.45,5.3,0);g.userData.flag=flag;
 const can=grp(g,2,.8,.8);mesh(CYL(.18,.22,1.2,8),MT.lam('#2a2a2a'),can,0,.5,0).rotation.z=Math.PI/2;g.userData.can=can;if(!me)g.scale.x=-1;return g},
nextWave(){this.level++;const n=Math.min(4,1+Math.floor((this.level+1)/2));this.wind=(R()-.5)*(.5+this.level*.5);for(let i=0;i<n;i++){const e=this.mkShip('#7a7a7a',false);const x=22+i*7;e.position.x=x;this.enemies.push({g:e,x,tx:rnd(4,17),hp:this.level>3&&R()<.3?2:1,fire:rnd(2.5,4.5),sink:0})}
 if(this.level>1)banner(this,'Wave '+this.level,this.wind>0?'wind to the east':'wind to the west')},
wave(x,t){return Math.sin(x*.35+t*1.3)*.45+Math.sin(x*.8-t*1.9)*.2+Math.cos(x*.15+t*.6)*.3},
fire(x,y,vx,vy,me){if(!this.BG){this.BG=SPH(.25,10,8);this.BM=MT.lam('#111')}const b=mesh(this.BG,this.BM,this.scene,x,y,.8);this.balls.push({b,x,y,vx,vy,me});nz({f:300,ft:'lowpass',d:.35,v:.35,bus:sfx});tone({f:60,slide:30,d:.3,type:'sine',v:.3,bus:sfx});this.fx.burst(V3(x,y,.8),['#ffffff','#cccccc'],8,2,.3,{g:-1,life:.8})},
update(dt){const ay2=ay();this.ang=clamp(this.ang-ay2*1.2*dt,.08,1.35);this.px=clamp(this.px+ax()*4*dt,-19,-5);this.cool=Math.max(0,this.cool-dt);
 if(K('space')&&!this.cool)this.chg=Math.min(1,this.chg+dt*.85);else if(this.chg>0){const p=.25+this.chg*.75,v=lerp(7,21,p),cx=this.px+2+Math.cos(this.ang)*.8,cy=this.wave(this.px,T)+1.2+Math.sin(this.ang)*.8;this.fire(cx,cy,Math.cos(this.ang)*v,Math.sin(this.ang)*v,true);this.chg=0;this.cool=.6}
 for(const e of this.enemies){if(e.sink){e.sink+=dt;continue}e.x=damp(e.x,e.tx,.6,dt);if(R()<dt*.15)e.tx=rnd(4,18);e.fire-=dt;if(e.fire<=0&&e.x<20){e.fire=Math.max(1.8,rnd(3.5,5.5)-this.level*.3);
   const dx=this.px-(e.x-2),v=rnd(13,16),gg=9.8,disc=v**4-gg*(gg*dx*dx);let a=disc>0?Math.atan((v*v-Math.sqrt(disc))/(gg*Math.abs(dx))):.7;a+=rnd(-1,1)*Math.max(.03,.16-this.level*.015);this.fire(e.x-2,this.wave(e.x,T)+1.2,-Math.cos(a)*v,Math.sin(a)*v,false)}}
 for(const b of this.balls){b.vy-=9.8*dt;b.vx+=this.wind*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.b.position.set(b.x,b.y,.8);
  if(b.me){for(const e of this.enemies){if(e.sink||b.dead)continue;const wy=this.wave(e.x,T);if(Math.abs(b.x-e.x)<2.7&&b.y<wy+3&&b.y>wy-1){b.dead=1;e.hp--;this.fx.burst(V3(b.x,b.y,.8),['#ffffff','#888888','#c8302a'],18,6,.2,{up:2});nz({f:400,ft:'lowpass',d:.4,v:.4,bus:sfx});
    if(e.hp<=0){e.sink=.001;const pts=100*this.level;this.score+=pts;this.fx.text(V3(e.x,wy+4,0),'+'+pts,'#1a1410',30,1.5);if(this.hull<3){this.hull++;this.fx.text(V3(this.px,4,0),'PLANK MENDED','#1a1410',22,1.5)}arp([62,66,69,74],NOW(),.1,{d:.3,type:'sawtooth',lp:1500,v:.05,bus:sfx})}}}}
  else{const wy=this.wave(this.px,T);if(Math.abs(b.x-this.px)<2.7&&b.y<wy+3&&b.y>wy-1){b.dead=1;this.hull--;this.hurt=.5;this.fx.burst(V3(b.x,b.y,.8),['#ffffff','#888888'],18,6,.2,{up:2});tone({f:50,slide:30,d:.5,type:'sawtooth',lp:500,v:.2,bus:sfx});if(this.hull<=0){over(this,'SUNK!');return}}}
  if(b.y<this.wave(b.x,T)-.3&&!b.dead){b.dead=1;this.fx.burst(V3(b.x,0,.8),['#ffffff','#dddddd'],10,4,.15,{up:5,g:12})}}
 this.balls=this.balls.filter(b=>{if(!b.dead&&b.x>-40&&b.x<40)return true;this.scene.remove(b.b);return false});
 this.enemies=this.enemies.filter(e=>{if(e.sink<3)return true;this.scene.remove(e.g);disposeObj(e.g);return false});if(!this.enemies.length)this.nextWave()},
draw(dt){const pa=this.sea.geometry.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i);pa.setY(i,this.wave(x,T)*(1-Math.min(1,Math.abs(z+8+8)/40)*.3)+Math.sin(z*.7+T)*.15)}pa.needsUpdate=true;this.sea.geometry.computeVertexNormals();
 const sh=(g,x,s)=>{const y=this.wave(x,T),sl=(this.wave(x+1,T)-this.wave(x-1,T))/2;g.position.set(x,y+.3-s*1.5,0);g.rotation.z=Math.atan(sl)+s*(g===this.player?-.6:.6);g.userData.flag.rotation.y=Math.sin(T*6)*.4+(this.wind>0?0:Math.PI)};
 sh(this.player,this.px,0);this.player.userData.can.rotation.z=this.ang;for(const e of this.enemies){sh(e.g,e.x,Math.min(1,e.sink));e.g.userData.can.rotation.z=.5}
 for(const c of this.cloud){c.position.x+=this.wind*dt*.8+dt*.3;if(c.position.x>50)c.position.x=-50;if(c.position.x<-50)c.position.x=50}
 this.cam.position.set(Math.sin(T*.2)*1.5,6+Math.sin(T*.5)*.3,33);this.cam.lookAt(0,2,0);this.fx.update(dt);const F="'IM Fell English SC',serif";this.fx.hud(this.cam,F,'rgba(239,228,204,.9)');
 if(this.chg>0||K('space')){const v=lerp(7,21,.25+this.chg*.75);let x=this.px+2,y=this.wave(this.px,T)+1.2,vx=Math.cos(this.ang)*v,vy=Math.sin(this.ang)*v;ctx.fillStyle='#1a1410';for(let i=0;i<14;i++){for(let k=0;k<4;k++){vy-=9.8*.02;vx+=this.wind*.02;x+=vx*.02;y+=vy*.02}const s=scr(V3(x,y,.8),this.cam);ctx.beginPath();ctx.arc(s.x,s.y,3,0,TAU);ctx.fill()}}
 hudBox(14,12,300,78,'rgba(239,228,204,.9)','#1a1410',3);txt('Plunder '+this.score+'   wave '+this.level,28,40,`22px ${F}`,'#1a1410');txt('Hull',28,72,`20px ${F}`,'#1a1410');for(let i=0;i<3;i++){ctx.fillStyle=i<this.hull?'#6a4a2a':'rgba(26,20,16,.15)';ctx.fillRect(80+i*36,58,30,16);ctx.strokeStyle='#1a1410';ctx.strokeRect(80+i*36,58,30,16)}
 ctx.strokeStyle='#1a1410';ctx.lineWidth=2;ctx.strokeRect(200,58,100,16);ctx.fillStyle='#c8302a';ctx.fillRect(202,60,96*this.chg,12);txt('Wind '+(this.wind>0?'→':'←')+' '+Math.abs(this.wind).toFixed(1),W-24,40,`22px ${F}`,'#1a1410','right');
 if(this.hurt>0){this.hurt-=dt;ctx.fillStyle=`rgba(120,20,10,${this.hurt*.4})`;ctx.fillRect(0,0,W,H)}}
}));
