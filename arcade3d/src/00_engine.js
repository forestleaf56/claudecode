// ================= 3D ENGINE (three.js) =================
const NOW=()=>AC?AC.currentTime:0;
function arp(notes,t,step,o){notes.forEach((n,i)=>tone(Object.assign({t:t+i*step,f:mf(n)},o)))}
const T3=THREE;T3.ColorManagement.enabled=false;
const V3=(x=0,y=0,z=0)=>new T3.Vector3(x,y,z),C3=c=>new T3.Color(c);
const POSTV='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const POSTH=`precision highp float;uniform sampler2D tD,tZ,tA;uniform vec2 res;uniform float time,cn,cf;uniform vec4 u0,u1;varying vec2 vUv;
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 tx(vec2 uv){return texture2D(tD,uv).rgb;}
float lz(vec2 uv){float z=texture2D(tZ,uv).x*2.-1.;return 2.*cn*cf/(cf+cn-z*(cf-cn));}
float dEdge(vec2 uv,float s){vec2 p=s/res;float c=lz(uv);float e=abs(lz(uv+vec2(p.x,0.))+lz(uv-vec2(p.x,0.))-2.*c)+abs(lz(uv+vec2(0.,p.y))+lz(uv-vec2(0.,p.y))-2.*c);return e/c;}
float cEdge(vec2 uv,float s){vec2 p=s/res;float a=lum(tx(uv+vec2(-p.x,p.y))),b=lum(tx(uv+vec2(0.,p.y))),c=lum(tx(uv+p)),d=lum(tx(uv-vec2(p.x,0.))),f=lum(tx(uv+vec2(p.x,0.))),g=lum(tx(uv-p)),h=lum(tx(uv-vec2(0.,p.y))),i=lum(tx(uv+vec2(p.x,-p.y)));
 float gx=-a-2.*d-g+c+2.*f+i,gy=-a-2.*b-c+g+2.*h+i;return sqrt(gx*gx+gy*gy);}
mat2 rot2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
`;
const R3={r:null,
 init(){if(this.r)return;const c=document.getElementById('c3');
  this.r=new T3.WebGLRenderer({canvas:c,antialias:true,powerPreference:'high-performance'});const r=this.r;
  r.outputColorSpace=T3.LinearSRGBColorSpace;r.useLegacyLights=true;r.shadowMap.enabled=true;r.shadowMap.type=T3.PCFSoftShadowMap;
  this.rt=new T3.WebGLRenderTarget(4,4,{type:T3.HalfFloatType,samples:4});this.rt.depthTexture=new T3.DepthTexture(4,4);this.rt.depthTexture.type=T3.UnsignedIntType;
  this.qs=new T3.Scene();this.qc=new T3.OrthographicCamera(-1,1,1,-1,0,1);this.quad=new T3.Mesh(new T3.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.qs.add(this.quad)},
 size(){const dpr=Math.min(TOUCH?1.5:1.75,devicePixelRatio||1),w=innerWidth,h=innerHeight;if(w===this.w&&h===this.h&&dpr===this.dpr)return;
  this.w=w;this.h=h;this.dpr=dpr;this.r.setPixelRatio(dpr);this.r.setSize(w,h,false);this.rw=Math.round(w*dpr);this.rh=Math.round(h*dpr);this.rt.setSize(this.rw,this.rh)},
 render(g){if(!g.scene||!g.cam)return;this.init();SHU.uStep.value=Math.floor(T*12);SHU.uTime.value=T;this.size();const r=this.r,cam=g.cam,asp=this.w/this.h;
  if(cam.isPerspectiveCamera&&cam.aspect!==asp){cam.aspect=asp;cam.updateProjectionMatrix()}
  if(g.post){let pm=g._pm;if(!pm){pm=g._pm=new T3.ShaderMaterial({uniforms:{tD:{value:null},tZ:{value:null},tA:{value:null},res:{value:new T3.Vector2()},time:{value:0},cn:{value:.1},cf:{value:100},u0:{value:new T3.Vector4()},u1:{value:new T3.Vector4()}},vertexShader:POSTV,fragmentShader:POSTH+g.post,depthTest:false,depthWrite:false})}
   r.setRenderTarget(this.rt);r.render(g.scene,cam);r.setRenderTarget(null);const U=pm.uniforms;U.tD.value=this.rt.texture;U.tZ.value=this.rt.depthTexture;U.res.value.set(this.rw,this.rh);U.time.value=T;U.cn.value=cam.near;U.cf.value=cam.far;
   if(g.postU)g.postU(U);this.quad.material=pm;r.render(this.qs,this.qc)}
  else{r.setRenderTarget(null);r.render(g.scene,cam)}}};
function disposeObj(o){o.traverse(n=>{if(n.geometry&&!n.geometry._keep)n.geometry.dispose();const m=n.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>{if(!x._keep)x.dispose()})})}
function newScene(g,bg,fov=50,near=.1,far=400){if(g.scene)disposeObj(g.scene);const s=g.scene=new T3.Scene();if(bg!=null)s.background=C3(bg);
 g.cam=new T3.PerspectiveCamera(fov,innerWidth/Math.max(1,innerHeight),near,far);g.fx=new FX(s);return s}
// geometry + material shorthands
const BOX=(w,h,d)=>new T3.BoxGeometry(w,h,d),SPH=(r,a=24,b=16)=>new T3.SphereGeometry(r,a,b),CYL=(a,b,h,s=20,o)=>new T3.CylinderGeometry(a,b,h,s,1,o),
 CONE=(r,h,s=20)=>new T3.ConeGeometry(r,h,s),TOR=(r,t,a=12,b=32,arc)=>new T3.TorusGeometry(r,t,a,b,arc),PLN=(w,h,a=1,b=1)=>new T3.PlaneGeometry(w,h,a,b),ICO=(r,d=0)=>new T3.IcosahedronGeometry(r,d),
 CAP=(r,l,a=8,b=16)=>new T3.CapsuleGeometry(r,l,a,b);
const GT={};function gradTex(n=3){if(GT[n])return GT[n];const d=new Uint8Array(n*4);for(let i=0;i<n;i++){const v=Math.round(70+185*i/(n-1));d.set([v,v,v,255],i*4)}
 const t=new T3.DataTexture(d,n,1,T3.RGBAFormat);t.minFilter=t.magFilter=T3.NearestFilter;t.needsUpdate=true;return GT[n]=t}
const MT={toon:(c,o)=>new T3.MeshToonMaterial(Object.assign({color:c,gradientMap:gradTex(3)},o)),lam:(c,o)=>new T3.MeshLambertMaterial(Object.assign({color:c},o)),
 std:(c,o)=>new T3.MeshStandardMaterial(Object.assign({color:c,roughness:.7,metalness:0},o)),bas:(c,o)=>new T3.MeshBasicMaterial(Object.assign({color:c},o)),
 phong:(c,o)=>new T3.MeshPhongMaterial(Object.assign({color:c,shininess:40},o))};
function mesh(g,m,par,x=0,y=0,z=0){const o=new T3.Mesh(g,m);o.position.set(x,y,z);if(par)par.add(o);return o}
function grp(par,x=0,y=0,z=0){const o=new T3.Group();o.position.set(x,y,z);if(par)par.add(o);return o}
function shad(o,c=true,r=true){o.traverse(n=>{if(n.isMesh&&!n.material._ol){n.castShadow=c;n.receiveShadow=r}});return o}
// inverted-hull outline
const OLM={};function olMat(col,t){const k=col+'|'+t;if(OLM[k])return OLM[k];const m=new T3.MeshBasicMaterial({color:col,side:T3.BackSide});
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normal*'+t.toFixed(4)+';')};m.customProgramCacheKey=()=>'ol'+k;m._keep=1;m._ol=1;return OLM[k]=m}
function ol(m,col='#111',t=.04){m.traverse(n=>{if(n.isMesh&&!n.material._ol&&!n._noOl){const o=new T3.Mesh(n.geometry,olMat(col,t));o._noOl=1;n.add(o)}});return m}
// lights
function lights(s,sky='#fff',gnd='#777',hi=.7,dir='#fff',di=.8,pos=[6,12,8],shadow=0,ms=2048){s.add(new T3.HemisphereLight(sky,gnd,hi));const d=new T3.DirectionalLight(dir,di);d.position.set(...pos);s.add(d);s.add(d.target);
 if(shadow){d.castShadow=true;d.shadow.mapSize.set(ms,ms);const c=d.shadow.camera;c.left=c.bottom=-shadow;c.right=c.top=shadow;c.near=.5;c.far=300;d.shadow.bias=-.0006;d.shadow.normalBias=.02}return d}
// canvas textures (cached by key)
const TX={};function ctex(key,w,h,fn,o={}){if(TX[key])return TX[key];const[c,g]=mk(w,h);fn(g,w,h,c);const t=new T3.CanvasTexture(c);
 if(o.rep){t.wrapS=t.wrapT=T3.RepeatWrapping;t.repeat.set(o.rep[0],o.rep[1])}if(o.near){t.magFilter=T3.NearestFilter;t.minFilter=T3.NearestFilter;t.generateMipmaps=false}t.anisotropy=4;return TX[key]=t}
function dynTex(w,h){const[c,g]=mk(w,h);const t=new T3.CanvasTexture(c);t.anisotropy=4;return{c,g,t}}
// picking & projection (mouse lives in HUD coords W×H)
const RC=new T3.Raycaster(),_m2=new T3.Vector2();
function mray(cam,x=M.x,y=M.y){_m2.set(x/W*2-1,-(y/H*2-1));RC.setFromCamera(_m2,cam);return RC}
function mpick(cam,objs){return mray(cam).intersectObjects(objs,true)[0]}
function mplane(cam,plane,x,y){const p=V3();return mray(cam,x,y).ray.intersectPlane(plane,p)?p:null}
const PLZ=z=>new T3.Plane(V3(0,0,1),-z),PLY=y=>new T3.Plane(V3(0,1,0),-y);
const _pv=V3();function scr(v,cam){_pv.copy(v).project(cam);return{x:(_pv.x+1)/2*W,y:(1-_pv.y)/2*H,z:_pv.z}}
// particles + floating text
const FXG={ico:ICO(1,0),box:BOX(1,1,1),sph:SPH(1,8,6),tet:new T3.TetrahedronGeometry(1),pl:PLN(1,1)};for(const k in FXG)FXG[k]._keep=1;
const FXM={};function fxMat(c,kind='lam'){const k=kind+c;if(FXM[k])return FXM[k];const m=kind=='bas'?MT.bas(c,{side:T3.DoubleSide,transparent:true}):kind=='glow'?MT.bas(c,{transparent:true,blending:T3.AdditiveBlending,depthWrite:false}):kind=='toon'?MT.toon(c,{side:T3.DoubleSide}):MT.lam(c,{side:T3.DoubleSide});m._keep=1;return FXM[k]=m}
class FX{constructor(s){this.s=s;this.p=[];this.tx=[]}
 burst(pos,col,n=10,sp=4,sz=.15,o={}){const cols=Array.isArray(col)?col:[col];for(let i=0;i<n&&this.p.length<500;i++){const m=new T3.Mesh(FXG[o.shape||'ico'],fxMat(pick(cols),o.kind||'lam'));m.position.copy(pos);
   const s=sz*rnd(.6,1.3);m.scale.setScalar(s);const v=V3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(sp*rnd(.3,1));v.y+=o.up||0;if(o.flat)v.z*=.2;
   m.rotation.set(rnd(0,6),rnd(0,6),0);this.s.add(m);this.p.push({m,v,l:rnd(.6,1.1)*(o.life||1),t:0,g:o.g??9,s,dr:o.drag||0,sp:rnd(-8,8)})}}
 text(pos,str,col='#fff',sz=26,life=1){this.tx.push({p:pos.clone(),s:str,c:col,z:sz,t:0,l:life})}
 update(dt){for(const q of this.p){q.t+=dt;q.v.y-=q.g*dt;if(q.dr)q.v.multiplyScalar(Math.max(0,1-q.dr*dt));q.m.position.addScaledVector(q.v,dt);q.m.rotation.x+=q.sp*dt;q.m.rotation.y+=q.sp*.7*dt;q.m.scale.setScalar(q.s*Math.min(1,2*(1-q.t/q.l)))}
  this.p=this.p.filter(q=>{if(q.t<q.l)return true;this.s.remove(q.m);return false});for(const q of this.tx){q.t+=dt;q.p.y+=dt*1.2}this.tx=this.tx.filter(q=>q.t<q.l)}
 hud(cam,font,stroke='rgba(0,0,0,.6)'){for(const q of this.tx){const p=scr(q.p,cam);if(p.z>1)continue;ctx.globalAlpha=Math.min(1,2*(1-q.t/q.l));ctx.font=`${q.z}px ${font}`;ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle=stroke;ctx.strokeText(q.s,p.x,p.y);ctx.fillStyle=q.c;ctx.fillText(q.s,p.x,p.y)}ctx.globalAlpha=1;ctx.textAlign='left'}
 clear(){for(const q of this.p)this.s.remove(q.m);this.p=[];this.tx=[]}}
// HUD helpers
function hudBox(x,y,w,h,fill,stroke,r=10){ctx.fillStyle=fill;rr(ctx,x,y,w,h,r);ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}}
function hearts(x,y,n,max,col,size=22,full='heart',empty='heartO'){for(let i=0;i<max;i++)drawIcon(ctx,i<n?full:empty,x+i*(size+4),y,size,col)}
// tiny shapes reused by several games
function starShape(r1,r2,n=5){const s=new T3.Shape();for(let i=0;i<n*2;i++){const r=i%2?r2:r1,a=Math.PI/2+i*Math.PI/n;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r)}return s}
function extr(shape,depth=.2,bevel=.04,seg=2){const g=new T3.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:seg,curveSegments:10});g.center();return g}
function heartShape(s=1){const h=new T3.Shape();h.moveTo(0,-.9*s);h.bezierCurveTo(-.2*s,-.6*s,-1*s,-.2*s,-1*s,.25*s);h.bezierCurveTo(-1*s,.75*s,-.35*s,1*s,0,.55*s);h.bezierCurveTo(.35*s,1*s,1*s,.75*s,1*s,.25*s);h.bezierCurveTo(1*s,-.2*s,.2*s,-.6*s,0,-.9*s);return h}
const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
// shared animated uniform (stop-motion steps etc.)
const SHU={uStep:{value:0},uTime:{value:0}};
function jitterMat(m,amp=.05,key='j'){m.onBeforeCompile=s=>{s.uniforms.uStep=SHU.uStep;s.vertexShader='uniform float uStep;\n'+s.vertexShader.replace('#include <begin_vertex>',
 `vec3 transformed=position;vec3 wp=(modelMatrix*vec4(position,1.)).xyz*.0+position*3.1;float jj=sin(wp.x*2.3+uStep*1.7)*sin(wp.y*2.9+uStep*2.3)*sin(wp.z*2.1+uStep*1.1)+.5*sin(wp.x*5.+wp.z*4.+uStep*3.);transformed+=normal*jj*${amp.toFixed(3)};`)};m.customProgramCacheKey=()=>key+amp;return m}
