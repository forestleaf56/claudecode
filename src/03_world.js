/* ============ WORLD: maps, generation, pathing ============ */
const TW=64,TH=32,WALLH=46;
const iso=(x,y)=>({x:(x-y)*TW/2,y:(x+y)*TH/2});
const unIso=(sx,sy)=>({x:sy/TH+sx/TW,y:sy/TH-sx/TW});
const GROUND={
 grass:['#4d5a2c','#5b6931','#435026','#677238'],meadow:['#6b7438','#7d8442','#5e6a30','#8a8a4a'],
 dirt:['#6a5236','#7a6040','#5a4430','#73583a'],road:['#7c6c52','#8b7a5c','#6c5c44','#968466'],
 moss:['#3a4a2a','#2f3d22','#455732','#33452a'],mud:['#3e3828','#4a4230','#33301f','#423a26'],
 stone:['#5a5650','#4e4a44','#66625a','#55514a'],tile:['#6a6258','#5c554c','#766e62','#625a50'],
 rock:['#3e3a35','#48433c','#34302b','#423d36'],ash:['#4a4440','#3a3430','#5a504a','#443e3a'],
 wood:['#6a4a2a','#5a3e22','#77552f','#634427'],water:['#1c3036','#22404a','#182a30','#264650'],
 marble:['#4a4658','#3e3a4c','#565266','#45415a'],earth:['#4a3c2c','#3e3226','#564634','#44382a'],void:['#0c0a09','#0c0a09','#0c0a09','#0c0a09']};
const GK=Object.keys(GROUND);const gi=k=>GK.indexOf(k);
/* solid codes: 0 free, 1 wall, 2 water, 3 prop, 4 building */
function newMap(w,h){return {w,h,g:new Uint8Array(w*h),s:new Uint8Array(w*h),props:[],lights:[],pois:{},clear:new Uint8Array(w*h)}}
const inb=(m,x,y)=>x>=0&&y>=0&&x<m.w&&y<m.h;
const walk=(m,x,y)=>inb(m,x,y)&&m.s[y*m.w+x]===0;
const sightBlock=(m,x,y)=>!inb(m,x,y)||m.s[y*m.w+x]===1||m.s[y*m.w+x]===4;
function setG(m,x,y,k){if(inb(m,x,y))m.g[y*m.w+x]=gi(k)}
function addProp(m,t,x,y,o={}){const p=Object.assign({t,x:x+.5,y:y+.5,v:o.v!=null?o.v:Math.floor(h2(x,y,7)*3)},o);m.props.push(p);
 const blocks=PROPDEF[t]&&PROPDEF[t].b;if(blocks&&inb(m,x,y)&&!o.nb)m.s[y*m.w+x]=blocks;if(PROPDEF[t]&&PROPDEF[t].light)m.lights.push({x:p.x,y:p.y,r:PROPDEF[t].light[0],c:PROPDEF[t].light[1],fl:1});return p}
const PROPDEF={oak:{b:3},pine:{b:3},deadtree:{b:3},birch:{b:3},bush:{b:0},rock:{b:3},boulder:{b:3},fern:{b:0},reeds:{b:0},stump:{b:3},
 mushroom:{b:0},flowers:{b:0},grave:{b:3},cairn:{b:3},fence:{b:3},well:{b:3},stall:{b:3},cart:{b:3},barrel:{b:3},crate:{b:3},
 lamppost:{b:3,light:[5,'#ffb060']},campfire:{b:3,light:[7,'#ff9040']},tent:{b:3},wagon:{b:3},shrine:{b:3,light:[4,'#a0d0ff']},board:{b:3},
 pillar:{b:1},brokenpillar:{b:3},brazier:{b:3,light:[6,'#ff9a40']},paleflame:{b:3,light:[6,'#a0c0ff']},statue:{b:1},sarcophagus:{b:3},bookshelf:{b:3},
 altar:{b:3},bench:{b:3},candles:{b:0,light:[3.5,'#ffc070']},rubble:{b:0},bones:{b:0},crystal:{b:3,light:[5,'#70c0ff']},support:{b:3},minecart:{b:3},
 rails:{b:0},throne:{b:1},banner:{b:0},carpet:{b:0},web:{b:0},stairs:{b:0,light:[3,'#e0c080']},house:{b:4},anvil:{b:3,light:[4,'#ff7020']},haybale:{b:3},
 standing:{b:1},ruinwall:{b:1},lily:{b:0},skull:{b:0},chains:{b:0}};
function carveDisc(m,cx,cy,r,gk){for(let y=Math.floor(cy-r);y<=cy+r;y++)for(let x=Math.floor(cx-r);x<=cx+r;x++){if(!inb(m,x,y))continue;const d=Math.hypot(x-cx,y-cy);if(d<=r){const i=y*m.w+x;m.clear[i]=1;if(m.s[i]!==4)m.s[i]=0;if(gk&&d<=r-.3)m.g[i]=gi(gk)}}}
function carvePath(m,a,b,r,gk,rng){let x=a[0],y=a[1];const tx=b[0],ty=b[1];let wob=0,guard=0;
 while(Math.hypot(tx-x,ty-y)>.8&&guard++<2000){const ang=Math.atan2(ty-y,tx-x);wob+=(rng()-.5)*.5;wob=clamp(wob,-.8,.8);
  x+=Math.cos(ang+wob)*.5;y+=Math.sin(ang+wob)*.5;carveDisc(m,x,y,r,gk)}}
function genOutdoor(d){const m=newMap(d.w,d.h),rng=RNG(d.seed),{w,h}=d;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const n=fbm(x*.09,y*.09,d.seed);const k=n>.62?(d.alt2||d.alt||d.ground):n>.5?(d.alt||d.ground):d.ground;m.g[y*w+x]=gi(k)}
 if(d.water)for(let y=0;y<h;y++)for(let x=0;x<w;x++){const n=fbm(x*.07+50,y*.07,d.seed+9);const ok=!d.waterBox||(x>=d.waterBox[0]&&y>=d.waterBox[1]&&x<=d.waterBox[2]&&y<=d.waterBox[3]);
  if(ok&&n>1-d.water){m.s[y*w+x]=2;m.g[y*w+x]=gi('water')}else if(ok&&n>1-d.water-.05)m.g[y*w+x]=gi('mud')}
 m.pois=Object.assign({},d.pois);
 for(const k in d.pois){const p=d.pois[k];carveDisc(m,p[0],p[1],d.clearR||2.6,d.poiG)}
 (d.paths||[]).forEach(([a,b])=>carvePath(m,d.pois[a],d.pois[b],d.pathR||1.4,d.pathG,rng));
 (d.clears||[]).forEach(c=>carveDisc(m,c[0],c[1],c[2],c[3]));
 (d.houses||[]).forEach(hs=>{for(let y=hs.y;y<hs.y+hs.h;y++)for(let x=hs.x;x<hs.x+hs.w;x++)if(inb(m,x,y)){m.s[y*w+x]=4;m.clear[y*w+x]=1}
  carveDisc(m,hs.x+hs.w/2,hs.y+hs.h+.8,1.2,d.pathG);m.props.push({t:'house',x:hs.x,y:hs.y,w:hs.w,h:hs.h,kind:hs.kind||'house',roof:hs.roof,v:hs.v||0,sign:hs.sign})});
 // vegetation
 const trees=d.treeT||['oak','pine'];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(m.s[i]||m.clear[i])continue;
  const edge=Math.min(x,y,w-1-x,h-1-y);const dens=(edge<2?.95:edge<4?.55:d.trees*(.4+fbm(x*.13,y*.13,d.seed+3)*1.2));
  if(rng()<dens){addProp(m,rng.pick(trees),x,y,{v:rng.int(0,3),sc:rng.range(.85,1.2)});continue}
  if(edge<2){m.s[i]=3;continue}
  const r=rng();if(r<(d.rocks||.012))addProp(m,rng()<.3?'boulder':'rock',x,y);else if(r<.05)addProp(m,rng.pick(d.under||['bush','fern','flowers']),x,y);
  else if(d.reeds&&m.g[i]===gi('mud')&&r<.25)addProp(m,'reeds',x,y)}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(x<1||y<1||x>w-2||y>h-2){const i=y*w+x;if(!m.s[i])m.s[i]=3}}
 (d.props||[]).forEach(p=>addProp(m,p[0],p[1],p[2],p[3]||{}));
 return m}
function genDungeon(d){const m=newMap(d.w,d.h),rng=RNG(d.seed),{w,h}=d;m.s.fill(1);m.g.fill(gi('void'));
 const rooms=[];let tries=0;const n=d.rooms||9;
 while(rooms.length<n&&tries++<600){const rw=rng.int(d.rmin||6,d.rmax||11),rh=rng.int(d.rmin||6,d.rmax||10),rx=rng.int(2,w-rw-3),ry=rng.int(2,h-rh-3);
  if(rooms.some(r=>rx<r.x+r.w+3&&rx+rw+3>r.x&&ry<r.y+r.h+3&&ry+rh+3>r.y))continue;rooms.push({x:rx,y:ry,w:rw,h:rh,cx:rx+rw/2,cy:ry+rh/2})}
 // order rooms: start nearest (0,0), greedy chain
 let cur=rooms.reduce((a,b)=>(a.cx+a.cy<b.cx+b.cy?a:b));const chain=[cur];const left=rooms.filter(r=>r!==cur);
 while(left.length){left.sort((a,b)=>Math.hypot(a.cx-cur.cx,a.cy-cur.cy)-Math.hypot(b.cx-cur.cx,b.cy-cur.cy));cur=left.shift();chain.push(cur)}
 const fl=d.floor||'stone',fl2=d.floor2||fl;
 chain.forEach((r,i)=>{const rk=(i%3===1)?fl2:fl;for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++){m.s[y*w+x]=0;m.g[y*w+x]=gi(rk)}});
 const corr=(a,b)=>{let x=Math.floor(a.cx),y=Math.floor(a.cy);const tx=Math.floor(b.cx),ty=Math.floor(b.cy);const hf=rng()<.5;
  const cv=(x,y)=>{for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const i=(y+dy)*w+x+dx;if(inb(m,x+dx,y+dy)&&m.s[i]===1){m.s[i]=0;m.g[i]=gi(fl)}}};
  if(hf){while(x!==tx){cv(x,y);x+=Math.sign(tx-x)}while(y!==ty){cv(x,y);y+=Math.sign(ty-y)}}else{while(y!==ty){cv(x,y);y+=Math.sign(ty-y)}while(x!==tx){cv(x,y);x+=Math.sign(tx-x)}}cv(x,y)};
 for(let i=1;i<chain.length;i++)corr(chain[i-1],chain[i]);
 for(let i=0;i<(d.loops||2);i++){const a=rng.pick(chain),b=rng.pick(chain);if(a!==b)corr(a,b)}
 const names=d.pois;m.rooms=chain;
 names.forEach((nm,i)=>{const r=chain[Math.round(i*(chain.length-1)/Math.max(1,names.length-1))];m.pois[nm]=[Math.floor(r.cx),Math.floor(r.cy)];r.name=nm});
 decorateDungeon(m,d,rng,chain);return m}
function decorateDungeon(m,d,rng,chain){const w=m.w;const st=d.deco||{};
 chain.forEach((r,ri)=>{
  if(r.w>=8&&r.h>=8&&rng()<.75){[[2,2],[r.w-3,2],[2,r.h-3],[r.w-3,r.h-3]].forEach(([dx,dy])=>{const x=r.x+dx,y=r.y+dy;if(m.s[y*w+x]===0&&!nearPoi(m,x,y,2))addProp(m,rng()<.25?'brokenpillar':'pillar',x,y)})}
  // wall lights
  const lt=st.light||'brazier';const lc=rng.int(1,2);for(let i=0;i<lc;i++){const x=r.x+rng.int(1,r.w-2),y=r.y+(rng()<.5?0:r.h-1);if(m.s[y*w+x]===0&&!nearPoi(m,x,y,1.5))addProp(m,lt,x,y)}
  const nd=rng.int(2,5);for(let i=0;i<nd;i++){const x=r.x+rng.int(0,r.w-1),y=r.y+rng.int(0,r.h-1);if(m.s[y*w+x]===0&&!nearPoi(m,x,y,1.6))addProp(m,rng.pick(st.clutter||['rubble','bones','candles']),x,y)}
  if(st.room&&rng()<.6){const pt=rng.pick(st.room);for(let i=0;i<rng.int(1,3);i++){const x=r.x+1+rng.int(0,r.w-3),y=r.y+(i%2?r.h-1:0);if(m.s[y*w+x]===0&&!nearPoi(m,x,y,2))addProp(m,pt,x,y)}}});
 (d.props||[]).forEach(p=>{const base=m.pois[p[1]];if(base)addProp(m,p[0],base[0]+p[2],base[1]+p[3],p[4]||{})})}
function nearPoi(m,x,y,r){for(const k in m.pois){const p=m.pois[k];if(Math.hypot(p[0]-x,p[1]-y)<r)return true}return false}
function genCave(d){const m=newMap(d.w,d.h),rng=RNG(d.seed),{w,h}=d;let g=new Uint8Array(w*h);
 for(let i=0;i<w*h;i++)g[i]=rng()<(d.fill||.44)?1:0;
 for(let it=0;it<5;it++){const ng=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let c=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<1||Y<1||X>=w-1||Y>=h-1||g[Y*w+X])c++}ng[y*w+x]=c>=5?1:0}g=ng}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x<2||y<2||x>w-3||y>h-3)g[y*w+x]=1;
 // largest region
 const reg=new Int32Array(w*h).fill(-1);let best=-1,bestN=0,id=0;
 for(let i=0;i<w*h;i++){if(g[i]||reg[i]>=0)continue;let n=0;const q=[i];reg[i]=id;while(q.length){const c=q.pop();n++;const cx=c%w,cy=(c/w)|0;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const j=(cy+dy)*w+cx+dx;if(!g[j]&&reg[j]<0){reg[j]=id;q.push(j)}})}if(n>bestN){bestN=n;best=id}id++}
 for(let i=0;i<w*h;i++){m.s[i]=(g[i]||reg[i]!==best)?1:0;const x=i%w,y=(i/w)|0;m.g[i]=m.s[i]?gi('void'):gi(fbm(x*.1,y*.1,d.seed)>.55?(d.floor2||'ash'):(d.floor||'rock'))}
 // pois by BFS distance from entry
 let ent=null,bd=1e9;for(let i=0;i<w*h;i++)if(!m.s[i]){const x=i%w,y=(i/w)|0;const dd=x+y;if(dd<bd){bd=dd;ent=[x,y]}}
 const dist=bfs(m,ent[0],ent[1]);let maxd=0;for(let i=0;i<w*h;i++)if(dist[i]>maxd)maxd=dist[i];
 const used=[];d.pois.forEach((nm,i)=>{if(i===0){m.pois[nm]=ent;used.push(ent);return}const target=maxd*(i/(d.pois.length-1))*.95;let bp=null,bs=-1e9;
  for(let j=0;j<w*h;j++){if(dist[j]<0)continue;const x=j%w,y=(j/w)|0;let open=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(walk(m,x+dx,y+dy))open++;
   const sp=Math.min(...used.map(u=>Math.hypot(u[0]-x,u[1]-y)));const s=-Math.abs(dist[j]-target)*1.5+open*.8+Math.min(sp,14)*1.2+rng()*2;if(s>bs){bs=s;bp=[x,y]}}
  m.pois[nm]=bp;used.push(bp)});
 for(const k in m.pois){const p=m.pois[k];for(let y=p[1]-2;y<=p[1]+2;y++)for(let x=p[0]-2;x<=p[0]+2;x++)if(x>1&&y>1&&x<w-2&&y<h-2&&Math.hypot(x-p[0],y-p[1])<2.6){m.s[y*w+x]=0;if(m.g[y*w+x]===gi('void'))m.g[y*w+x]=gi(d.floor||'rock')}}
 const st=d.deco||{};
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){const i=y*w+x;if(m.s[i]||nearPoi(m,x,y,2.2))continue;let wn=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(m.s[(y+dy)*w+x+dx]===1)wn++;
  const r=rng();if(wn>=3&&r<(st.wallp||.05))addProp(m,rng.pick(st.wall||['crystal','support']),x,y);else if(r<.03)addProp(m,rng.pick(st.clutter||['rubble','bones','rock']),x,y)}
 (d.props||[]).forEach(p=>{const base=m.pois[p[1]];if(base)addProp(m,p[0],base[0]+p[2],base[1]+p[3],p[4]||{})});
 return m}
function bfs(m,sx,sy){const d=new Int32Array(m.w*m.h).fill(-1);const q=[sy*m.w+sx];d[q[0]]=0;let h=0;while(h<q.length){const c=q[h++];const x=c%m.w,y=(c/m.w)|0;
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(walk(m,X,Y)&&d[Y*m.w+X]<0){d[Y*m.w+X]=d[c]+1;q.push(Y*m.w+X)}}}return d}
function nearestWalk(m,x,y,maxR=8){x=Math.floor(x);y=Math.floor(y);if(walk(m,x,y))return {x,y};for(let r=1;r<=maxR;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.abs(dx)!==r&&Math.abs(dy)!==r)continue;if(walk(m,x+dx,y+dy))return {x:x+dx,y:y+dy}}return null}
function findPath(m,sx,sy,tx,ty){sx=Math.floor(sx);sy=Math.floor(sy);let t=nearestWalk(m,tx,ty);if(!t)return null;tx=t.x;ty=t.y;
 if(!walk(m,sx,sy)){const s=nearestWalk(m,sx,sy);if(!s)return null;sx=s.x;sy=s.y}
 const W=m.w,N=W*m.h,g=new Float32Array(N).fill(1e9),from=new Int32Array(N).fill(-1),closed=new Uint8Array(N);
 const heap=[],push=(i,f)=>{heap.push([f,i]);let k=heap.length-1;while(k>0){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}},
 pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let k=0;for(;;){const l=2*k+1,r=l+1;let s=k;if(l<heap.length&&heap[l][0]<heap[s][0])s=l;if(r<heap.length&&heap[r][0]<heap[s][0])s=r;if(s===k)break;[heap[s],heap[k]]=[heap[k],heap[s]];k=s}}return top};
 const H=(x,y)=>{const dx=Math.abs(x-tx),dy=Math.abs(y-ty);return Math.max(dx,dy)+.414*Math.min(dx,dy)};
 const si=sy*W+sx,ti=ty*W+tx;g[si]=0;push(si,H(sx,sy));let n=0;
 while(heap.length&&n++<6000){const [,c]=pop();if(c===ti)break;if(closed[c])continue;closed[c]=1;const cx=c%W,cy=(c/W)|0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const X=cx+dx,Y=cy+dy;if(!walk(m,X,Y))continue;if(dx&&dy&&(!walk(m,cx+dx,cy)||!walk(m,cx,cy+dy)))continue;
   const j=Y*W+X,ng=g[c]+(dx&&dy?1.414:1);if(ng<g[j]){g[j]=ng;from[j]=c;push(j,ng+H(X,Y))}}}
 if(from[ti]<0&&ti!==si)return null;const pts=[];let c=ti;while(c!==si&&c>=0){pts.push({x:c%W+.5,y:((c/W)|0)+.5});c=from[c]}pts.reverse();
 // string pull
 const out=[];let a={x:sx+.5,y:sy+.5},i=0;while(i<pts.length){let j=pts.length-1;while(j>i&&!clearLine(m,a,pts[j]))j--;out.push(pts[j]);a=pts[j];i=j+1}return out}
function clearLine(m,a,b){const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.ceil(d/.25);for(let k=1;k<=n;k++){const t=k/n,x=lerp(a.x,b.x,t),y=lerp(a.y,b.y,t);
 for(const [ox,oy] of [[.28,.28],[-.28,.28],[.28,-.28],[-.28,-.28]])if(!walk(m,Math.floor(x+ox),Math.floor(y+oy)))return false}return true}
function los(m,a,b){const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.ceil(d/.4);for(let k=1;k<n;k++){const t=k/n;if(sightBlock(m,Math.floor(lerp(a.x,b.x,t)),Math.floor(lerp(a.y,b.y,t))))return false}return true}

/* ============ AREA LAYOUTS ============ */
const AREAS={
 road:{n:'The Old Ash Road',sub:'Southern approach to the Reach',gen:'out',w:40,h:30,seed:101,ground:'grass',alt:'meadow',alt2:'dirt',pathG:'road',poiG:'dirt',trees:.13,treeT:['pine','oak','deadtree','pine'],
  amb:.22,tint:'#ff9a50',music:'forest',wm:[.2,.82],
  pois:{start:[6,15],wreck:[10,15],shrine:[18,7],bend:[22,17],camp:[31,23],gate:[37,13]},paths:[['start','wreck'],['wreck','bend'],['bend','gate'],['bend','shrine'],['bend','camp']],
  props:[['wagon',11,13],['crate',9,13],['barrel',12,17],['crate',8,17],['shrine',18,6],['standing',16,6],['standing',20,6],['campfire',31,23],['tent',33,21],['tent',29,21],['crate',33,25],['deadtree',14,11],['cairn',36,11]]},
 thornwick:{n:'Thornwick',sub:'Last village beneath Mount Corrow',gen:'out',w:46,h:40,seed:202,ground:'grass',alt:'meadow',alt2:'grass',pathG:'road',poiG:'road',trees:.05,treeT:['oak','birch','oak'],under:['flowers','bush','fern'],
  amb:.06,tint:'#ffc070',music:'village',wm:[.42,.6],clearR:3.2,pathR:1.6,
  pois:{entry:[3,22],square:[22,20],inn:[16,13],hall:[30,13],smithy:[31,27],apoth:[14,28],mill:[39,9],shrine:[8,8],board:[25,17],fold:[38,32],exit_e:[44,20],exit_n:[22,2]},
  paths:[['entry','square'],['square','inn'],['square','hall'],['square','smithy'],['square','apoth'],['hall','mill'],['inn','shrine'],['smithy','fold'],['square','exit_e'],['square','exit_n']],
  clears:[[22,20,4.5,'road']],
  houses:[{x:13,y:7,w:6,h:4,kind:'inn',roof:'#6a3a22',sign:'The Tallow Candle'},{x:28,y:7,w:5,h:4,kind:'hall',roof:'#4a3a5a'},{x:29,y:22,w:4,h:3,kind:'smithy',roof:'#3a3a3a'},
   {x:11,y:24,w:4,h:3,kind:'house',roof:'#5a4a2a'},{x:37,y:4,w:4,h:3,kind:'mill',roof:'#7a5a32'},{x:20,y:26,w:3,h:3,kind:'house',roof:'#6a3a2a',v:1},{x:6,y:16,w:3,h:3,kind:'house',roof:'#5a3a22',v:2},
   {x:33,y:15,w:3,h:3,kind:'house',roof:'#4a4a32',v:1},{x:23,y:9,w:3,h:3,kind:'house',roof:'#6a4a2a',v:2},{x:40,y:25,w:3,h:3,kind:'house',roof:'#5a3a2a'}],
  props:[['well',22,20],['stall',19,22],['stall',25,22],['lamppost',19,18],['lamppost',26,18],['lamppost',16,14],['lamppost',30,14],['board',25,16],['shrine',8,7],['ruinwall',6,6],['ruinwall',10,6],['brokenpillar',6,9],
   ['anvil',32,26],['barrel',28,26],['haybale',36,30],['haybale',40,31],['fence',35,33],['fence',36,34],['fence',41,33],['cart',24,24],['barrel',18,12],['crate',13,27],['lamppost',14,27],['campfire',38,32]]},
 gloamwood:{n:'The Gloamwood',sub:'Where the old trees keep their secrets',gen:'out',w:54,h:48,seed:303,ground:'moss',alt:'grass',alt2:'mud',pathG:'dirt',poiG:'moss',trees:.3,treeT:['oak','pine','deadtree','birch','pine'],under:['fern','mushroom','bush'],
  amb:.42,tint:'#70a070',music:'forest',wm:[.18,.4],water:.3,waterBox:[30,28,53,47],reeds:1,clearR:3.4,
  pois:{entry:[3,24],crossing:[16,24],hut:[12,10],den:[31,8],bog:[41,37],cairn:[47,19],grave:[23,39],ruins:[33,22]},
  paths:[['entry','crossing'],['crossing','ruins'],['ruins','cairn'],['crossing','hut'],['crossing','grave'],['ruins','den'],['ruins','bog']],
  props:[['campfire',13,12],['haybale',10,9],['grave',23,38],['grave',22,40],['grave',25,40],['cairn',48,18],['standing',45,17],['standing',49,21],['standing',45,22],['ruinwall',32,20],['ruinwall',35,21],['brokenpillar',31,24],['bones',30,8],['bones',33,9],['tent',35,24],['campfire',33,23]]},
 chapel:{n:'The Sunken Chapel',sub:'House of the Pale Choir',gen:'dun',w:50,h:50,seed:404,rooms:10,floor:'tile',floor2:'stone',wall:'stone',amb:.74,tint:'#8090c0',music:'dungeon',wm:[.62,.3],
  pois:['entry','nave','library','cells','ossuary','crypt','sanctum'],deco:{light:'candles',clutter:['rubble','bones','candles','bench'],room:['bench','bookshelf','statue','sarcophagus']},
  props:[['altar','sanctum',0,-2],['paleflame','sanctum',-2,-2],['paleflame','sanctum',2,-2],['bookshelf','library',-2,-2],['bookshelf','library',0,-3],['sarcophagus','crypt',-2,1],['sarcophagus','crypt',2,1],['statue','nave',-3,0],['statue','nave',3,0],['stairs','entry',0,-2]]},
 barrow:{n:'The Greyfell Barrows',sub:'Tombs of the first kings of the Reach',gen:'dun',w:42,h:42,seed:505,rooms:8,floor:'earth',floor2:'stone',wall:'barrow',amb:.72,tint:'#80c0a0',music:'dungeon',wm:[.82,.72],
  pois:['entry','hall','tombs','ring','throne'],deco:{light:'brazier',clutter:['bones','skull','rubble'],room:['sarcophagus','standing','cairn']},
  props:[['throne','throne',0,-3],['paleflame','throne',-2,-2],['paleflame','throne',2,-2],['stairs','entry',0,-2]]},
 mine:{n:'Cinderfall Mine',sub:'Property of the Cinderfall Company',gen:'cave',w:58,h:52,seed:606,fill:.43,floor:'rock',floor2:'ash',wall:'cave',amb:.68,tint:'#ff9050',music:'mine',wm:[.66,.52],
  pois:['entry','camp','shafts','office','nest','kennels','vault','deepgate'],deco:{wall:['crystal','support','support'],wallp:.06,clutter:['rubble','rails','rock','bones']},
  props:[['campfire','camp',0,0],['tent','camp',-2,-2],['tent','camp',2,-2],['crate','camp',2,1],['minecart','shafts',1,1],['crate','office',2,-1],['lamppost','office',-1,-2],['web','nest',1,1],['web','nest',-1,0],['bones','kennels',1,0],['crystal','vault',-2,-1],['crystal','vault',2,-1],['standing','deepgate',-1,-2],['standing','deepgate',1,-2],['lamppost','entry',1,0]]},
 throne:{n:'The Hollow Throne',sub:'Beneath the roots of Mount Corrow',gen:'dun',w:56,h:56,seed:707,rooms:11,rmin:7,rmax:12,floor:'marble',floor2:'tile',wall:'deep',amb:.8,tint:'#a080ff',music:'deep',wm:[.6,.12],
  pois:['entry','gallery','names','loft','vigil','ante','throne'],deco:{light:'paleflame',clutter:['rubble','bones','chains','candles'],room:['statue','banner','standing']},
  props:[['throne','throne',0,-3],['paleflame','throne',-3,-1],['paleflame','throne',3,-1],['carpet','throne',0,0],['statue','names',-2,-2],['statue','names',2,-2],['stairs','entry',0,-2]]},
 stair:{n:'The Unending Stair',sub:'Depth',gen:'stair',w:44,h:44,amb:.75,tint:'#c0a070',music:'dungeon',wm:[.88,.38]}};
function genArea(id,seedOverride){const d=Object.assign({},AREAS[id]);if(seedOverride)d.seed=seedOverride;let m;
 if(d.gen==='stair'){const r=RNG(d.seed);const cave=r()<.4;Object.assign(d,cave?{gen:'cave',fill:.44,floor:'rock',floor2:pick(['ash','earth']),wall:'cave',deco:{wall:['crystal','support'],wallp:.05}}:
  {gen:'dun',rooms:9,floor:r.pick(['stone','tile','marble']),floor2:'stone',wall:r.pick(['stone','barrow','deep']),deco:{light:r.pick(['brazier','paleflame','candles']),clutter:['rubble','bones','skull','chains'],room:['pillar','statue','sarcophagus','standing']}});
  d.pois=['entry','a','b','c','d','exit'];d.props=[['stairs','entry',0,-2],['stairs','exit',0,0]];}
 m=d.gen==='out'?genOutdoor(d):d.gen==='cave'?genCave(d):genDungeon(d);m.def=d;m.id=id;return m}
