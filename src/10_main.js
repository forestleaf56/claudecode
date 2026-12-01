/* ============ GAME FLOW: areas, saves, loop ============ */
function newGame(h){_uid=1000;for(const k in CH)delete CH[k];
 G={v:1,diff:h.diff,roster:[],party:[],area:'road',pos:null,gold:30,inv:[],flags:{},quests:{},echoes:[],areas:{},playtime:0,stair:{floor:1,best:0,seed:rint(1,99999)},shops:{},restCount:0,endingDone:null};G.opt=OPT;
 const c=mkChar({id:'hero',name:h.name,isHero:true,cls:h.cls,people:h.people,bg:h.bg,attrs:h.attrs,look:h.look,ai:'auto'});c.equip.trinket=mkUnique('lantern');syncLook(c);c.hp=stats(c).hpMax;CH.hero=c;G.roster.push('hero');G.party.push('hero');
 G.inv.push(mkItem('draught',0,[],{q:2}));fade(()=>{$('#title').classList.add('hidden');loadArea('road','start');$('#hud').classList.remove('hidden')})}
function inCombatNow(){return W.actors.some(a=>a.team==='enemy'&&a.aggro&&!a.dead&&!a.summon)}
function travel(id){if(inCombatNow()){UI.toast('You cannot leave during combat');return}const from=G.area;
 if(id==='stair'&&from==='stair'){}else if(id==='stair'){G.stair.floor=1}
 const entry=id==='road'?(F('introDone')?'gate':'start'):id==='mine'&&from==='throne'?'deepgate':'entry';
 fade(()=>{saveExplored();loadArea(id,entry);setTimeout(()=>autoSave(),500)})}
function saveExplored(){if(W.map&&G.area!=='stair'&&W.explored)areaState().ex=encEx(W.explored)}
function encEx(a){let out=[],cur=0,n=0;for(let i=0;i<a.length;i++){if(a[i]===cur)n++;else{out.push(n);cur=a[i];n=1}}out.push(n);return out.join(',')}
function decEx(s,len){const a=new Uint8Array(len);if(!s)return a;let i=0,v=0;s.split(',').forEach(n=>{n=+n;a.fill(v,i,Math.min(len,i+n));i+=n;v=1-v});return a}
function loadArea(id,entry,pos){W.loading=true;closePanels(true);G.area=id;const st=areaState(id);let m;
 if(id==='stair')m=genArea('stair',G.stair.seed+G.stair.floor*7919);else m=genArea(id);
 Object.assign(W,{map:m,actors:[],party:[],objs:[],proj:[],parts:[],texts:[],barks:[],bolts:[],dynLights:[],zones:[],timers:[],encs:{},combat:false,trig:{}});
 W.explored=id==='stair'?new Uint8Array(m.w*m.h):decEx(st.ex,m.w*m.h);R.bake(m);
 const ep=m.pois[entry]||m.pois.entry||m.pois.start||Object.values(m.pois)[0];
 G.party=G.party.filter(x=>CH[x]);W.party=G.party.map(x=>CH[x]);
 W.party.forEach((a,i)=>{let p=pos&&pos[i]?{x:pos[i][0],y:pos[i][1]}:null;if(!p||!walk(m,Math.floor(p.x),Math.floor(p.y))){const n=nearestWalk(m,ep[0]+(i%3)-1,ep[1]+Math.floor(i/3),6)||nearestWalk(m,ep[0],ep[1],10);p={x:n.x+.5,y:n.y+.5}}
  a.x=p.x;a.y=p.y;a.path=null;a.order=null;a.casting=null;a.atkT=0;a.recT=0;a.moving=false;a.effects=a.effects.filter(e=>!e.bad);a.sel=true;if(a.fallen){a.fallen=false;a.hp=Math.max(1,a.hp)}W.actors.push(a)});
 W.party.forEach(a=>R.reveal(a.x,a.y,9));
 spawnNPCs();spawnEncounters();spawnObjects();
 const h=W.party[0];const hp=iso(h.x,h.y);CAM.x=hp.x;CAM.y=hp.y-20;CAM.follow=OPT.follow;CAM.followA=h;CAM.tz=CAM.z=innerHeight<500?.62:innerWidth<700?.7:isMobile?.85:1.1;
 SND.setMood(m.def.music);UI.dirty=1;UI.buildHUD();W.mode='play';setPause(false);W.loading=false;
 $('#areaLabel').textContent=id==='stair'?`${m.def.n} · ${G.stair.floor}`:m.def.n;UI.areaTitle(id==='stair'?`${m.def.n}`:m.def.n,id==='stair'?`Depth ${G.stair.floor}`:m.def.sub);
 const C=CONTENT[id];if(C&&C.enter)C.enter()}
function npcFS(){return {hp:60,acc:0,def:[60,60,60,60],dr:0,dmg:[1,2],ty:'crush',rec:2,rng:1,spd:2.4}}
function spawnNPCs(){const C=CONTENT[G.area];if(!C)return;C.npcs.forEach(d=>{if(d.cond&&!d.cond())return;if(W.actors.some(a=>a.npcId===d.id))return;const P=W.map.pois[d.at.poi];if(!P)return;
 const n=nearestWalk(W.map,P[0]+d.at.dx,P[1]+d.at.dy,4);if(!n)return;const a=baseActor({npcId:d.id,name:d.n,team:'neutral',look:Object.assign({},d.look),lvl:1,fs:npcFS(),hp:60,x:n.x+.5,y:n.y+.5,home:{x:n.x+.5,y:n.y+.5},wander:d.wander||0,barks:d.barks,npcDef:d,face:-1});
 a.wpn=null;a.use=()=>talk(d.dlg,a);if(d.look.k==='queen'||d.look.k==='shade')a.big=1.3;W.actors.push(a)})}
function foeLevel(type){const d=FOE[type];const avg=W.party.reduce((s,a)=>s+a.lvl,0)/Math.max(1,W.party.length);return Math.max(d.lvl,Math.floor(avg)-(d.boss?0:1))}
function spawnEncounters(){const C=CONTENT[G.area];if(G.area==='stair'){spawnStair();return}if(!C)return;const st=areaState();
 C.foes.forEach(d=>{if(st.cleared[d.id]||W.encs[d.id])return;if(d.cond&&!d.cond())return;const P=W.map.pois[d.at.poi];if(!P)return;W.encs[d.id]=d;
  d.foes.forEach((t,i)=>{const ang=i/d.foes.length*6.28,r=i?1.6:0;const n=nearestWalk(W.map,P[0]+d.at.dx+Math.cos(ang)*r,P[1]+d.at.dy+Math.sin(ang)*r,5);if(!n)return;
   const a=mkFoe(t,foeLevel(t));a.x=n.x+.5;a.y=n.y+.5;a.enc=d.id;a.guardPos={x:a.x,y:a.y};a.face=-1;if(d.noAggroUntilTalk||(d.id==='rook'&&F('rookPeace')))a.aggroR=0;if(d.onSpot&&i===0)a.onSpot=d.onSpot;W.actors.push(a)});
  if(d.aggro){const a=W.actors.find(x=>x.enc===d.id);if(a)later(.2,()=>aggroGroup(a))}})}
function spawnObjects(){const C=CONTENT[G.area];if(!C||G.area==='stair')return;const st=areaState();const at=(A)=>{const P=W.map.pois[A.poi];const n=nearestWalk(W.map,P[0]+A.dx,P[1]+A.dy,4);return n?{x:n.x+.5,y:n.y+.5}:{x:P[0]+.5,y:P[1]+.5}};
 (C.chests||[]).forEach(d=>{const p=at(d.at);const o={k:'chest',id:d.id,x:p.x,y:p.y,label:d.label,look:d.look,opened:!!st.looted[d.id],lock:d.lock,items:st.looted[d.id]?[]:d.items(),gold:st.looted[d.id]?0:d.gold};
  o.use=(c)=>{if(o.opened){UI.toast('Empty.');return}if(o.lock){const best=Math.max(...W.party.map(a=>stats(a).attrs.fin)),br=Math.max(...W.party.map(a=>stats(a).attrs.bra));if(best<o.lock-2&&br<o.lock){UI.toast(`Locked. Needs Finesse ${o.lock-2} or Brawn ${o.lock}.`);return}UI.toast(best>=o.lock-2?'You pick the lock.':'You force it open.')}openLoot(o)};W.objs.push(o)});
 (C.echoes||[]).forEach(([id,A])=>{if(G.echoes.includes(id))return;const p=at(A);const o={k:'echo',id,x:p.x,y:p.y,label:'An echo'};o.use=()=>collectEcho(o);W.objs.push(o)});
 (C.herbs||[]).forEach((h,i)=>{if(st.looted['herb'+i])return;const n=nearestWalk(W.map,h[0],h[1],3);if(!n)return;const o={k:'herb',x:n.x+.5,y:n.y+.5,label:'Glowcap'};o.use=()=>{st.looted['herb'+i]=1;W.objs=W.objs.filter(x=>x!==o);give(mkQuest('glowcap'),true);UI.toast(`Glowcap (${countQ('glowcap')}/5)`);SND.play('coin',.4);if(G.quests.herbs&&countQ('glowcap')>=5)qSet('herbs',1)};W.objs.push(o)});
 (C.exits||[]).forEach(d=>{const p=at(d.at);const o={k:'exit',x:p.x,y:p.y,label:d.label};o.use=()=>{if(d.to==='world')openWorldMap();else travel(d.to)};W.objs.push(o)});
 (C.objs||[]).forEach(d=>{const p=at(d.at);const o=Object.assign({},d,{x:p.x,y:p.y,k:d.k});W.objs.push(o)});
 (st.drops||[]).forEach(dr=>{const o={k:'loot',x:dr.x,y:dr.y,items:dr.items,gold:dr.gold,label:'Remains',dropId:dr.id};o.use=()=>openLoot(o);W.objs.push(o)});
 W.trig={};(C.triggers||[]).forEach(t=>{W.trig[t.id]=t})}
const _dropLoot=dropLoot;dropLoot=function(x,y,items,gold){const id='d'+(_uid++);const o={k:'loot',x,y,items,gold:gold||0,label:'Remains',dropId:id};o.use=()=>openLoot(o);W.objs.push(o);if(G.area!=='stair'){const st=areaState();st.drops=st.drops||[];st.drops.push({id,x,y,items,gold:gold||0})}};
function collectEcho(o){SND.play('echo');W.objs=W.objs.filter(x=>x!==o);const E=ECHOES[o.id];G.echoes.push(o.id);setF('echo_'+o.id);
 storyPanel(E.art,E.t,[{t:'Let the memory settle into the lantern.',fn:()=>{xp(150);UI.toast(`Echo gathered (${G.echoes.length}/${Object.keys(ECHOES).length})`);if(o.id==='e_maren'&&G.quests.miller)qSet('miller',1);if(o.id==='e_maren'&&!G.quests.miller){qStart('miller');qSet('miller',1)}}}],E.n)}
function checkTriggers(){if(W.frame%10)return;for(const k in W.trig){const t=W.trig[k];if(F('trig_'+t.id))continue;const P=W.map.pois[t.at.poi];if(!P)continue;if(W.party.some(a=>Math.hypot(a.x-P[0]-t.at.dx,a.y-P[1]-t.at.dy)<t.r)){setF('trig_'+t.id);t.fn()}}}
/* ---- the Unending Stair ---- */
const STAIR_POOL=[['raider','raider_archer','bandit','wolf'],['wight','zealot','cantor','shade','barrowwight'],['hollowknight','hound','spider','guard','sharpshooter'],['golem','wraith','royalguard','hound']];
const STAIR_BOSS=['greymane','rook','bogmother','abbot','barrowking','alpha','merrow'];
function spawnStair(){const m=W.map,f=G.stair.floor;const lvl=Math.min(18,2+f);const tier=Math.min(3,Math.floor((f-1)/4));const pool=STAIR_POOL[tier].concat(tier?STAIR_POOL[tier-1]:[]);const r=RNG(G.stair.seed+f);
 ['a','b','c','d'].forEach((k,gi)=>{const P=m.pois[k];if(!P)return;const n=3+Math.min(3,Math.floor(f/4))+(r()<.4?1:0);const id='s'+gi;W.encs[id]={id};
  for(let i=0;i<n;i++){const ang=i/n*6.28;const p=nearestWalk(m,P[0]+Math.cos(ang)*1.6,P[1]+Math.sin(ang)*1.6,4);if(!p)continue;const a=mkFoe(r.pick(pool),lvl);a.x=p.x+.5;a.y=p.y+.5;a.enc=id;a.guardPos={x:a.x,y:a.y};W.actors.push(a)}});
 const E=m.pois.exit;if(f%5===0){const p=nearestWalk(m,E[0],E[1]+1,4);const a=mkFoe(STAIR_BOSS[(f/5-1)%STAIR_BOSS.length],lvl+1);a.x=p.x+.5;a.y=p.y+.5;a.enc='sboss';a.guardPos={x:a.x,y:a.y};a.fs.hp=Math.round(a.fs.hp*(1+f*.04));a.hp=a.fs.hp;W.encs.sboss={id:'sboss'};W.actors.push(a)}
 const cp=nearestWalk(m,m.pois.d[0]+1,m.pois.d[1]-1,4);const ch={k:'chest',x:cp.x+.5,y:cp.y+.5,label:'Stair cache',items:[randomLoot(lvl,f*3),randomLoot(lvl,f*3),mkItem(chance(.5)?'greater':'draught',0,[],{q:2})],gold:20*f+rint(0,30)};
 if(f===20&&!F('stairBand')){setF('stairBand');ch.items.push(mkUnique('stair_band'))}ch.use=()=>{if(ch.opened){UI.toast('Empty.');return}openLoot(ch)};W.objs.push(ch);
 const ex={k:'exit',x:E[0]+.5,y:E[1]+.5,label:`Descend to depth ${f+1}`};ex.use=()=>talk('stairDown');W.objs.push(ex);
 const en=m.pois.entry;const up={k:'exit',x:en[0]+.5,y:en[1]+1.5,label:'Climb out'};up.use=()=>openWorldMap();W.objs.push(up)}
D('stairDown',{sp:'The Unending Stair',look:{k:'shade',col:'#e0c080',seed:5},n:{a:{t:()=>`*Steps spiral down into a dark that breathes. Somewhere far below, something is counting.* You are at depth ${G.stair.floor}. Your best is ${G.stair.best}.`,o:[
 {t:'Descend.',to:null,do:()=>{if(W.actors.some(a=>a.team==='enemy'&&a.aggro&&!a.dead)){UI.toast('Not while foes hunt you.');return}G.stair.floor++;G.stair.best=Math.max(G.stair.best,G.stair.floor);if(G.stair.floor%5===0)UI.toast('Something powerful waits on this landing.');xp(60*G.stair.floor);fade(()=>{loadArea('stair','entry');autoSave()})}},{t:'Not yet.',to:null}]}}});
/* ---- saving ---- */
function charData(c){const o={};['id','name','isHero','comp','cls','people','bg','lvl','xp','attrs','hp','wounds','equip','talents','look','ai','loyalty','pendingT','pendingA'].forEach(k=>o[k]=c[k]);return o}
function serialize(){saveExplored();G.pos=W.party.map(a=>[+a.x.toFixed(2),+a.y.toFixed(2)]);const chars={};G.roster.forEach(id=>chars[id]=charData(CH[id]));const g=Object.assign({},G);delete g.opt;return JSON.stringify({v:1,G:g,chars,uid:_uid})}
function saveGame(slot){if(!G||!W.map)return false;try{const data=serialize();localStorage.setItem('ehc_save_'+slot,data);localStorage.setItem('ehc_meta_'+slot,JSON.stringify({name:hero().name,lvl:hero().lvl,area:W.map.def.n+(G.area==='stair'?' '+G.stair.floor:''),date:Date.now()}));
 const si=$('#saveIcon');si.classList.add('on');setTimeout(()=>si.classList.remove('on'),1400);return true}catch(e){console.warn(e);UI.toast('Save failed — storage full?');return false}}
let autoIdx=0;function autoSave(){if(!G||!W.map||W.loading||W.mode==='title'||W.mode==='create')return;autoIdx=autoIdx%3+1;saveGame('auto'+autoIdx)}
function restore(data){const d=typeof data==='string'?JSON.parse(data):data;for(const k in CH)delete CH[k];G=d.G;G.opt=OPT;_uid=Math.max(d.uid||1000,1000);
 G.stair=G.stair||{floor:1,best:0,seed:rint(1,99999)};
 Object.values(d.chars).forEach(cd=>{const c=baseActor(Object.assign({team:'party'},cd));c.look=cd.look;syncLook(c);CH[cd.id]=c});
 fade(()=>{loadArea(G.area,null,G.pos);$('#hud').classList.remove('hidden');$('#title').classList.add('hidden')})}
function loadGame(slot){try{const s=localStorage.getItem('ehc_save_'+slot);if(!s){UI.toast('No save in that slot');return}restore(s)}catch(e){console.error(e);UI.toast('That save could not be loaded.')}}
function loadLatest(){const a=SLOTS.map(s=>({s,m:slotMeta(s)})).filter(x=>x.m).sort((a,b)=>b.m.date-a.m.date)[0];if(a)loadGame(a.s);else location.reload()}
function exportSave(){const blob=new Blob([serialize()],{type:'application/json'});const a=el('a');a.href=URL.createObjectURL(blob);a.download=`hollow-crown-${hero().name}-${Date.now()}.json`;document.body.appendChild(a);a.click();a.remove()}
function importSave(){const i=el('input');i.type='file';i.accept='.json,application/json';i.onchange=()=>{const f=i.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{closePanels(true);restore(r.result)}catch(e){UI.toast('Invalid save file')}};r.readAsText(f)};i.click()}
setInterval(()=>{if(G&&W.map&&W.mode!=='title'&&W.mode!=='create')autoSave()},30000);
addEventListener('pagehide',()=>autoSave());document.addEventListener('visibilitychange',()=>{if(document.hidden)autoSave();else SND.resume()});
/* ---- misc ---- */
function fade(mid,after){const f=$('#fade');f.classList.add('on');setTimeout(()=>{try{mid&&mid()}catch(e){console.error(e)}setTimeout(()=>{f.classList.remove('on');after&&after()},120)},620)}
function gameOver(){if(W.party.some(p=>!p.fallen&&!p.dead))return;setPause(false);storyPanel('dark',`*The last of your company falls. The lantern at your side gutters, and the dark comes in close and quiet.*\n\n*But a lantern-flame is stubborn. It remembers you, even now.*`,[{t:'Return to your last save.',fn:()=>loadLatest()},{t:'Return to the title.',fn:()=>location.reload()}],'Fallen')}
/* ---- loop ---- */
let lastT=performance.now(),fpsAcc=0,fpsN=0;
function loop(t){const rdt=Math.min(.05,(t-lastT)/1000);lastT=t;try{GP.poll(rdt);
 if(W.mode==='title'){drawTitle(rdt)}
 else if(G&&W.map){const playing=W.mode==='play'&&!W.paused;const dt=playing?rdt*W.speed:0;if(dt>0){updateActors(dt);checkTriggers();G.playtime+=rdt}if(!W.paused)updateParts(rdt*(W.mode==='play'?W.speed:1));updateCam(rdt);R.frame(rdt);UI.tick(rdt)}
 fpsAcc+=rdt;fpsN++;if(fpsAcc>3){const fps=fpsN/fpsAcc;if(fps<32&&(R.qual||1)>.6&&G){R.qual=Math.max(.6,(R.qual||1)-.15);R.resize()}fpsAcc=0;fpsN=0}}catch(e){console.error(e)}
 requestAnimationFrame(loop)}
function updateCam(dt){CAM.z+=(CAM.tz-CAM.z)*Math.min(1,dt*8);const pan=500*dt/CAM.z;let mv=false;
 if(W.mode==='play'){if(KEYS.has('w')||KEYS.has('arrowup')){CAM.y-=pan;mv=true}if(KEYS.has('s')||KEYS.has('arrowdown')){CAM.y+=pan;mv=true}if(KEYS.has('a')||KEYS.has('arrowleft')){CAM.x-=pan;mv=true}if(KEYS.has('d')||KEYS.has('arrowright')){CAM.x+=pan;mv=true}}
 if(mv)CAM.follow=false;
 if(CAM.follow&&OPT.follow){let f=CAM.followA&&W.party.includes(CAM.followA)&&!CAM.followA.fallen?CAM.followA:W.party.find(a=>a.sel&&!a.fallen)||W.party[0];if(f){const p=iso(f.x,f.y);CAM.x+=(p.x-CAM.x)*Math.min(1,dt*4);CAM.y+=(p.y-20-CAM.y)*Math.min(1,dt*4)}}
 const m=W.map;const minx=-m.h*TW/2,maxx=m.w*TW/2,maxy=(m.w+m.h)*TH/2;CAM.x=clamp(CAM.x,minx,maxx);CAM.y=clamp(CAM.y,0,maxy)}
function drawTitle(dt){const c=R.ctx;c.setTransform(1,0,0,1,0,0);const Wd=R.W,Hd=R.H;R.t+=dt;const s=Math.max(Wd/1600,Hd/900)*1.08;const ox=(Wd-1600*s)/2+Math.sin(R.t*.05)*20*s,oy=(Hd-900*s)/2;
 c.globalAlpha=1;c.drawImage(TITLE.cv,ox,oy,1600*s,900*s);if(TITLE.parts.length<120&&Math.random()<.6)TITLE.parts.push({x:Math.random()*Wd,y:Hd+10,vx:rnd(-15,15),vy:-rnd(20,60),l:rnd(5,10),m:10,s:rnd(1,2.5)*R.dpr});
 c.globalCompositeOperation='lighter';TITLE.parts.forEach(p=>{p.x+=p.vx*dt+Math.sin(R.t+p.l)*.3;p.y+=p.vy*dt;p.l-=dt;c.globalAlpha=clamp(p.l/4,0,1)*.8;c.fillStyle='#ffb070';c.beginPath();c.arc(p.x,p.y,p.s,0,7);c.fill()});TITLE.parts=TITLE.parts.filter(p=>p.l>0);c.globalCompositeOperation='source-over';c.globalAlpha=1;
 c.drawImage(R.vign,0,0)}
/* ---- boot ---- */
function boot(){R.qual=OPT.qual;R.init();SND.vol=OPT.vol;initInput();const T=$('#title');T.classList.remove('hidden');W.mode='title';TITLE.cv=mkCanvas(1600,900);paintScene(TITLE.cv,'crown',3);
 T.innerHTML=`<div class="logo"><small>A tale of the Ashen Reach</small>Embers of the<br>Hollow Crown</div><div class="rule"></div><div class="press">${isTouch?'Tap':'Press any key'} to begin</div>`;
 const start=()=>{removeEventListener('keydown',start);T.removeEventListener('pointerdown',start);SND.init();if(OPT.fs)goFS();showTitle()};addEventListener('keydown',start);T.addEventListener('pointerdown',start);
 const gpw=setInterval(()=>{const p=navigator.getGamepads&&[...navigator.getGamepads()].find(g=>g&&g.buttons.some(b=>b.pressed));if(p&&W.mode==='title'&&T.querySelector('.press')){clearInterval(gpw);start()}},150);
 requestAnimationFrame(loop)}
boot();
