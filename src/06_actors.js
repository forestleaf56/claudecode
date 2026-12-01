/* ============ ACTORS, STATS & COMBAT ============ */
const W={map:null,actors:[],party:[],objs:[],proj:[],parts:[],texts:[],barks:[],bolts:[],dynLights:[],zones:[],timers:[],explored:null,combat:false,paused:false,speed:1,frame:0,moveMark:null,flash:0};
const DIFF={story:{n:'Story',hp:.6,dmg:.55,acc:-10},normal:{n:'Normal',hp:1,dmg:1,acc:0},hard:{n:'Hard',hp:1.3,dmg:1.2,acc:6},nightmare:{n:'Nightmare',hp:1.7,dmg:1.45,acc:12}};
const xpFor=l=>300*l*(l-1);
const MAXLVL=16;
function baseActor(o){return Object.assign({x:0,y:0,face:1,anim:{walk:0,atk:0,cast:0},path:null,order:null,effects:[],cds:{},recT:0,atkT:0,castT:0,hurtT:0,dead:false,fallen:false,moving:false,sel:false,talents:[],deadT:0,repath:0},o)}
function mkChar(d){const a=baseActor({id:d.id,name:d.name,team:'party',isHero:!!d.isHero,comp:d.comp||null,cls:d.cls,people:d.people,bg:d.bg,lvl:1,xp:0,attrs:Object.assign({},d.attrs),
 look:d.look,ai:d.ai||'auto',equip:{weapon:null,offhand:null,armor:null,trinket:null},wounds:0,pendingT:0,pendingA:0,loyalty:0});
 const g=CLASSES[d.cls].gear;const eq=d.gear||g;if(eq[0])a.equip.weapon=mkItem(eq[0]);if(eq[1])a.equip.offhand=mkItem(eq[1]);if(eq[2])a.equip.armor=mkItem(eq[2]);
 syncLook(a);a.hp=stats(a).hpMax;return a}
function syncLook(a){a.wpn=a.equip.weapon?a.equip.weapon.b:null;const o=a.equip.offhand;a.sh=o&&ibase(o).s==='offhand'?o.b:null;a.off=o&&ibase(o).s==='weapon'?o.b:null;if(a.equip.armor)a.look.armor=a.equip.armor.b;else a.look.armor='none'}
function mkFoe(type,lvl){const d=FOE[type];const L=lvl||d.lvl;const df=DIFF[G.diff]||DIFF.normal;const k=L-d.lvl;
 const a=baseActor({id:'f'+(_uid++),foe:type,name:d.n,team:'enemy',lvl:L,look:Object.assign({},d.look),boss:d.boss,big:d.look.scale||1,abil:d.ab||[],res:d.res||{},
  fs:{hp:Math.round(d.hp*(1+.16*k)*df.hp),acc:d.acc+3*k+df.acc,def:d.def.map(v=>v+3*k),dr:d.dr+Math.floor(k/2),dmg:d.dmg.map(v=>v*(1+.1*k)*df.dmg),ty:d.ty,rec:d.rec,rng:d.rng||1.5,proj:d.proj,spd:3.2*(d.spd||1)},xp:Math.round(d.xp*(1+.15*k))});
 a.wpn=d.look.w;a.sh=d.look.sh;a.hp=a.fs.hp;return a}
function talent(a,t){return a.talents&&a.talents.includes(t)}
function effMods(a){const m={};for(const e of a.effects)if(e.mods)for(const k in e.mods)m[k]=(m[k]||0)+e.mods[k];return m}
function stats(a){if(a._sf===W.frame&&a._st)return a._st;let S;const em=effMods(a);
 if(a.team==='party'&&a.cls){const cl=CLASSES[a.cls],im={};for(const s in a.equip){const it=a.equip[s];if(it){const m=itemMods(it);for(const k in m){if(typeof m[k]==='number')im[k]=(im[k]||0)+m[k];else im[k]=m[k]}}}
  const at={};ATTRS.forEach(k=>at[k]=a.attrs[k]+(im[k]||0));const L=a.lvl-1;const w=a.equip.weapon?ibase(a.equip.weapon):{dmg:[3,6],ty:'crush',rec:1.8,rng:1.2};const sh=a.equip.offhand&&ibase(a.equip.offhand).s==='offhand'?ibase(a.equip.offhand):null;const ar=a.equip.armor?ibase(a.equip.armor):{dr:0,rp:0};
  const pe=a.people,bg=a.bg;
  S={attrs:at,acc:cl.acc+(at.ins-10)+3*L+(im.acc||0)+(em.acc||0)+(w.acc||0)+(sh&&sh.acc||0)+(talent(a,'keen')?6:0),
   guard:cl.def[0]+(at.ner-10)+3*L+(sh?sh.guard:0)+(im.guard||0)+(em.guard||0)+(talent(a,'footing')?8:0)+(bg==='soldier'?5:0),
   fort:cl.def[1]+2*(at.vig-10)+(at.bra-10)+3*L+(im.fort||0)+(em.fort||0)+(pe==='hearthkin'?8:0)+(talent(a,'steel')?6:0),
   ref:cl.def[2]+2*(at.fin-10)+3*L+(sh&&sh.ref||0)+(im.ref||0)+(em.ref||0)+(talent(a,'footing')?5:0),
   spi:cl.def[3]+(at.wit-10)+(at.ner-10)+3*L+(im.spi||0)+(em.spi||0)+(pe==='vael'?8:0)+(talent(a,'steel')?12:0),
   hpMax:Math.round((cl.hp+cl.hpl*L)*(1+.05*(at.vig-10))*(1+(im.hpP||0)+(pe==='ashborn'?.1:0)+(talent(a,'tough')?.15:0))*(1-.1*Math.min(a.wounds||0,5))),
   dr:ar.dr+(im.dr||0)+(em.dr||0)+(talent(a,'iron')?2:0),
   dmgMult:(1+.03*(at.bra-10))*(1+(em.dmg||0))*(talent(a,'brute')?1.1:1),abilPow:(1+.03*(at.bra-10))*(1+(em.dmg||0))*(1+(im.pw||0)+(w.pw||0)+(talent(a,'focus')?.15:0)+(bg==='scholar'?.1:0))*sc(a),
   recMult:clamp((1-.03*(at.fin-10))*(1+ar.rp)*(1+(im.rec||0)+(em.rec||0))*(talent(a,'quick')?.9:1),.3,3),
   spd:3.4*(1+(em.spd||0))*(talent(a,'fleet')?1.15:1),pen:(w.pen||0)+(im.pen||0)+(talent(a,'brute')?2:0),leech:im.leech||0,proc:im.proc,
   wdmg:w.dmg.map(v=>v*(1+(a.equip.weapon?TIERS[a.equip.weapon.t].dm:0))),wty:w.ty,wrec:w.rec,rng:w.rng||1.3,ranged:w.ranged,wit:at.wit,
   healMult:(1+(talent(a,'herb')?.3:0)+(bg==='faithful'?.15:0)),crit:talent(a,'deadly')?8:0,cdMult:talent(a,'prodigy')?.85:1}}
 else{const f=a.fs;S={attrs:{wit:10},acc:f.acc+(em.acc||0),guard:f.def[0]+(em.guard||0),fort:f.def[1]+(em.fort||0),ref:f.def[2]+(em.ref||0),spi:f.def[3]+(em.spi||0),hpMax:f.hp,dr:f.dr+(em.dr||0),
  dmgMult:1+(em.dmg||0),abilPow:(1+(em.dmg||0))*(1+.08*(a.lvl-1))*(DIFF[G.diff]||DIFF.normal).dmg,recMult:clamp(1+(em.rec||0),.3,3),spd:f.spd*(1+(em.spd||0)),pen:1,leech:0,wdmg:f.dmg,wty:f.ty,wrec:f.rec,rng:f.rng,ranged:f.proj,wit:10,healMult:1,crit:0,cdMult:1}}
 if(a.effects.some(e=>e.root))S.spd=0;a._st=S;a._sf=W.frame;return S}
const wr=c=>1+.03*((stats(c).wit||10)-10);
const foesOf=c=>W.actors.filter(a=>!a.dead&&!a.fallen&&a.team!=='neutral'&&a.team!==c.team);
const alliesOf=c=>W.actors.filter(a=>!a.dead&&!a.fallen&&a.team===c.team);
const foesNear=(c,p,r)=>foesOf(c).filter(a=>dist(a,p)<=r+.3*(a.big||1));
const alliesNear=(c,p,r)=>alliesOf(c).filter(a=>dist(a,p)<=r);
function aoe(c,p,r,fn){foesNear(c,p,r*wr(c)).forEach(fn)}
function later(t,fn){W.timers.push({t,fn})}
function floatText(a,s,col,big){W.texts.push({x:a.x,y:a.y,s,col,t:1.3,max:1.3,big,ox:rnd(-10,10)})}
function bark(a,s,t=3.5){W.barks=W.barks.filter(b=>b.a!==a);W.barks.push({a,s,t});UI.log(`<span class="gold">${esc(a.name)}:</span> <i>${esc(s)}</i>`)}
function buff(t,o){if(t.dead)return;const dur=o.dur?o.dur*(o.bad?1:1):0;const ex=t.effects.find(e=>e.id===o.id);if(ex){ex.dur=Math.max(ex.dur,dur);Object.assign(ex,o,{dur:Math.max(ex.dur,dur)});return}
 t.effects.push(Object.assign({},o,{dur,max:dur}));t._sf=-1;if(o.stun){t.casting=null;t.castT=0;t.atkT=0}if(o.taunt&&t.team!=='party')t.target=o.taunt;
 if(o.bad&&o.n)floatText(t,o.n,'#c0a0ff');else if(o.n&&!o.bad)floatText(t,o.n,'#a0e0ff')}
function healA(src,t,amt,quiet){if(t.dead||t.fallen)return;const S=stats(t);const k=src&&src!==t?stats(src).abilPow:1;amt=Math.round(amt*(quiet?1:k)*S.healMult);const before=t.hp;t.hp=Math.min(S.hpMax,t.hp+amt);const got=Math.round(t.hp-before);
 if(got>0){floatText(t,'+'+got,'#8fe070');if(!quiet)SND.play('heal',.6)}}
function dmg(src,tgt,o){if(!tgt||tgt.dead||tgt.fallen)return {res:0,amt:0};const S=stats(src),T=stats(tgt);const def=o.def||'guard';
 let res;const amb=src.effects.find(e=>e.ambush);const roll=rnd(1,100)+S.acc+(o.acc||0)-T[def];
 if(amb&&o.weapon){res=3;src.effects=src.effects.filter(e=>e!==amb)}else res=roll<15?0:roll<50?1:roll<100-S.crit?2:3;
 aggroOn(tgt,src);
 if(res===0){if(!o.nofloat)floatText(tgt,'Miss','#c8c0b0');SND.play('miss',.5);if(tgt.effects.some(e=>e.riposte)&&o.weapon&&dist(src,tgt)<2.2){later(.15,()=>wdmg(tgt,src,{noRip:1}))}return {res,amt:0}}
 if(!o.max){return {res,amt:0}}
 let amt=rnd(o.min,o.max)*(o.mult||1)*(o.weapon?S.dmgMult:S.abilPow)*[0,.5,1,1.5][res];
 const ty=o.type||'slash';if(tgt.res&&tgt.res[ty])amt*=tgt.res[ty];const mk=tgt.effects.find(e=>e.mark);if(mk)amt*=1+mk.mark;
 const phys=['slash','pierce','crush'].includes(ty);const effDR=Math.max(0,T.dr*(phys?1:.5)-S.pen-(o.pen||0));amt=Math.max(amt*.25,amt-effDR);amt=Math.round(amt);
 const sh=tgt.effects.find(e=>e.shield>0);if(sh){const ab=Math.min(sh.shield,amt);sh.shield-=ab;amt-=ab;if(sh.shield<=0)tgt.effects=tgt.effects.filter(e=>e!==sh);if(ab)floatText(tgt,'('+ab+')','#90c0ff')}
 tgt.hp-=amt;tgt.hurtT=.12;
 const col=tgt.team==='party'?'#ff7060':res===3?'#ffd040':'#f0e0c0';floatText(tgt,(res===1?'·':'')+amt+(res===3?'!':''),col,res===3);
 if(res===3){shake(4);SND.play('crit')}else if(o.weapon)SND.play(res===1?'block':'hit',.8);
 if(phys&&amt>0)fxBurst(tgt.x,tgt.y,tgt.look&&(tgt.look.k==='shade'||tgt.look.k==='queen')?'#a0c0ff':tgt.look&&tgt.look.k==='golem'?'#9a9488':tgt.look&&tgt.look.k==='skeleton'?'#d8d0b8':'#8a1a10',6,'blood');
 if(S.leech&&o.weapon&&amt>0)healA(src,src,amt*S.leech,true);
 const th=tgt.effects.find(e=>e.thorns);if(th&&o.weapon&&dist(src,tgt)<2.5){src.hp-=th.thorns;floatText(src,th.thorns+'','#c080ff');checkDeath(src,tgt)}
 if(tgt.isHero||tgt.comp){W.lastHurt=W.t}
 checkDeath(tgt,src);return {res,amt}}
function wdmg(src,tgt,o={}){const S=stats(src);const r=dmg(src,tgt,{min:S.wdmg[0],max:S.wdmg[1],type:S.wty,def:'guard',mult:o.mult||1,acc:o.acc||0,weapon:1,nofloat:0});
 if(r.res>=1&&S.proc&&!tgt.dead){const pt=S.proc;later(.05,()=>{if(tgt.dead||tgt.fallen)return;const v=Math.round(rnd(3,6)*(1+.08*src.lvl));tgt.hp-=v;floatText(tgt,v+'',pt==='fire'?'#ff9040':'#a0e0ff');if(pt==='frost')buff(tgt,{id:'chill',n:'',dur:3,mods:{spd:-.2},bad:1});checkDeath(tgt,src)})}return r}
function checkDeath(a,killer){if(a.hp>0||a.dead||a.fallen)return;a.hp=0;a.casting=null;a.atkT=0;a.path=null;a.order=null;a.moving=false;
 if(a.team==='party'&&!a.summon){if(talent(a,'wind')&&!a.windUsed){}a.fallen=true;a.effects=[];SND.play('death');floatText(a,'Falls!','#ff6040',true);UI.log(`<span class="bad">${esc(a.name)} has fallen.</span>`);
  if(G.opt.autopause.fall)setPause(true);if(W.party.every(p=>p.fallen||p.dead))later(1.2,()=>gameOver());UI.dirty=1;return}
 a.dead=true;a.effects=[];SND.play('death',.6);
 if(a.team==='enemy'&&!a.summon){fxBurst(a.x,a.y,a.look.k==='shade'||a.look.k==='queen'?'#a0c0ff':'#5a1a10',14,a.look.k==='shade'?'spark':'blood');
  const xp=a.xp;if(xp)gainXP(xp,true);if(killer&&talent(killer,'blood'))healA(killer,killer,stats(killer).hpMax*.08,true);
  if(a.onDeath)a.onDeath(a);if(a.loot!==false&&!a.boss&&chance(.22)){dropLoot(a.x,a.y,[chance(.5)?mkItem('draught',0,[],{q:1}):randomLoot(a.lvl)],rint(2,8)*a.lvl)}
  if(a.enc)checkEnc(a.enc)}}
function dropLoot(x,y,items,gold){const o={k:'loot',x,y,items,gold:gold||0,label:'Remains',use:(c)=>openLoot(o)};W.objs.push(o)}
function checkEnc(id){const left=W.actors.filter(a=>a.enc===id&&!a.dead);if(!left.length){areaState().cleared[id]=1;const e=W.encs[id];if(e&&e.onClear)e.onClear()}}
function aggroOn(t,src){if(t.team==='enemy'&&!t.aggro){aggroGroup(t)}if(src&&src.team==='enemy'&&!src.aggro)aggroGroup(src)}
function aggroGroup(a){const grp=a.enc?W.actors.filter(x=>x.enc===a.enc&&!x.dead):[a];grp.forEach(x=>{if(!x.aggro){x.aggro=true;if(x.onAggro)x.onAggro(x)}});W.actors.filter(x=>x.team==='enemy'&&!x.dead&&!x.aggro&&dist(x,a)<5).forEach(x=>x.aggro=true)}
function gainXP(n,quiet){const roster=G.roster.map(id=>CH[id]);roster.forEach(a=>{a.xp+=n;while(a.lvl<MAXLVL&&a.xp>=xpFor(a.lvl+1))levelUp(a)});if(!quiet)UI.toast(`+${n} experience`)}
function levelUp(a){a.lvl++;a._sf=-1;if(a.lvl%2===0)a.pendingT++;else a.pendingA++;a.hp=stats(a).hpMax;const nu=Object.values(ABIL).filter(b=>b.cls===a.cls&&b.lvl===a.lvl);
 if(W.party.includes(a)){floatText(a,'Level '+a.lvl+'!','#ffe080',true);fxRing(a.x,a.y,1.5,'#ffe080')}SND.play('level');UI.toast(`${a.name} reached level ${a.lvl}${nu.length?' · New: '+nu.map(b=>b.n).join(', '):''}`);UI.dirty=1}
function knownAbils(a){if(a.team==='party')return Object.values(ABIL).filter(b=>b.cls===a.cls&&b.lvl<=a.lvl).map(b=>b.id);return a.abil||[]}
/* ---- orders ---- */
function orderMove(a,x,y){a.order={t:'move',x,y};a.path=findPath(W.map,a.x,a.y,x,y);if(!a.path)a.order=null}
function orderAttack(a,t){a.order={t:'attack',target:t};a.path=null;a.repath=0}
function orderAbility(a,ab,target,point){a.order={t:'ab',ab,target,point};a.path=null;a.repath=0}
function orderInteract(a,o){a.order={t:'interact',obj:o};a.path=findPath(W.map,a.x,a.y,o.x,o.y)}
function groupMove(list,x,y){const spots=[];const m=W.map;const cx=Math.floor(x),cy=Math.floor(y);
 for(let r=0;r<5&&spots.length<list.length;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;if(walk(m,cx+dx,cy+dy)&&(r===0||(dx+dy)%2===0||r>1))spots.push({x:cx+dx+.5,y:cy+dy+.5,d:Math.hypot(dx,dy)})}
 spots.sort((a,b)=>a.d-b.d);const fx=x-Math.floor(x),fy=y-Math.floor(y);
 list.forEach((a,i)=>{const s=spots[i]||spots[0];if(!s)return;orderMove(a,i===0?x:s.x,i===0?y:s.y)});W.moveMark={x,y,t:1}}
function dashTo(c,t,behind){const ang=Math.atan2(c.y-t.y,c.x-t.x)+(behind?Math.PI:0);const d=.9+(t.big||1)*.3;let p={x:t.x+Math.cos(ang)*d,y:t.y+Math.sin(ang)*d};
 if(!walk(W.map,Math.floor(p.x),Math.floor(p.y))){const n=nearestWalk(W.map,p.x,p.y,3);if(!n)return;p={x:n.x+.5,y:n.y+.5}}fxBurst(c.x,c.y,'#d8c8a0',8,'dust');c.x=p.x;c.y=p.y;c.path=null;c.face=t.x>c.x?1:-1}
function summon(c,type,p,dur){const a=mkFoe(type,Math.max(1,c.lvl));a.team=c.team;a.summon=true;a.summonT=0;a.life=dur;a.owner=c;a.name=FOE[type].n;
 const n=nearestWalk(W.map,p.x,p.y,4);if(!n)return;a.x=n.x+.5;a.y=n.y+.5;a.aggro=true;if(c.team==='party'){a.fs.hp=Math.round(a.fs.hp*(1+.12*c.lvl));a.hp=a.fs.hp;a.fs.acc+=2*c.lvl;a.fs.dmg=a.fs.dmg.map(v=>v*(1+.08*c.lvl))}
 W.actors.push(a);fxBurst(a.x,a.y,'#a0ffc0',20,'smoke')}
function proj(src,tgt,k,onHit){const p={x:src.x,y:src.y,tx:tgt.x,ty:tgt.y,target:tgt.x!==undefined&&tgt.hp!==undefined?tgt:null,k,onHit,spd:k==='arrow'?16:11,h:30};W.proj.push(p)}
function canUse(a,id){const ab=ABIL[id];return !(a.cds[id]>0)&&!a.dead&&!a.fallen&&!a.effects.some(e=>e.stun)}
function startCast(a,id,target,point){const ab=ABIL[id];a.casting={ab:id,target,point};a.castMax=a.castT=Math.max(.05,ab.cast*stats(a).recMult);a.anim.cast=1;a.castCol=ab.ic[1];a.path=null;a.moving=false;
 if(target)a.face=target.x>=a.x?1:-1;else if(point)a.face=point.x>=a.x?1:-1;if(ab.cast>.3)SND.play('cast',.4)}
function finishCast(a){const c=a.casting;a.casting=null;a.anim.cast=0;const ab=ABIL[c.ab];if(c.target&&(c.target.dead||(c.target.fallen&&ab.ai!=='revive')))return;
 ab.run(a,c.target,c.point||c.target||a);a.cds[c.ab]=ab.cd*stats(a).cdMult;a.recT=Math.max(a.recT,.6*stats(a).recMult);if(a.team==='party')UI.dirty=1}
function useAbilityNow(a,id,target,point){const ab=ABIL[id];if(!canUse(a,id))return false;if(ab.tgt==='self'||ab.tgt==='none'){startCast(a,id,null,{x:a.x,y:a.y});a.order=null;return true}
 orderAbility(a,id,target,point);return true}
/* ---- update ---- */
function updateActors(dt){W.frame++;W.t=(W.t||0)+dt;
 W.timers=W.timers.filter(t=>{t.t-=dt;if(t.t<=0){t.fn();return false}return true});
 for(const p of W.proj){if(p.target){p.tx=p.target.x;p.ty=p.target.y}const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy);if(d<.35||p.dead){p.dead=true;p.onHit&&p.onHit();continue}const s=Math.min(d,p.spd*dt);p.x+=dx/d*s;p.y+=dy/d*s}
 W.proj=W.proj.filter(p=>!p.dead);
 W.zones=W.zones.filter(z=>{z.t-=dt;return z.t>0});
 for(const a of W.actors)updateActor(a,dt);
 // separation
 const al=W.actors.filter(a=>!a.dead&&!a.fallen);for(let i=0;i<al.length;i++)for(let j=i+1;j<al.length;j++){const a=al[i],b=al[j];const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),min=.55*((a.big||1)+(b.big||1))/2+.05;
  if(d<min&&d>.001){const push=(min-d)*.5;const ux=dx/d,uy=dy/d;const wa=a.moving?.7:a.team===b.team?.5:.3,wb=b.moving?.7:a.team===b.team?.5:.3;
   const na={x:a.x-ux*push*wa,y:a.y-uy*push*wa},nb={x:b.x+ux*push*wb,y:b.y+uy*push*wb};if(walk(W.map,Math.floor(na.x),Math.floor(na.y))){a.x=na.x;a.y=na.y}if(walk(W.map,Math.floor(nb.x),Math.floor(nb.y))){b.x=nb.x;b.y=nb.y}}}
 W.actors=W.actors.filter(a=>!(a.dead&&(a.summon||a.deadT>11)&&a.team!=='party'));
 // combat state
 const inC=W.actors.some(a=>a.team==='enemy'&&a.aggro&&!a.dead&&!a.summon);if(inC&&!W.combat)enterCombat();else if(!inC&&W.combat)leaveCombat();
 // vision
 for(const a of W.party)if(!a.dead&&(W.frame%4===0))R.reveal(a.x,a.y,a.isHero?8.5:7.5)}
function enterCombat(){W.combat=true;const boss=W.actors.some(a=>a.boss&&a.aggro&&!a.dead);SND.setMood(boss?'boss':'combat');UI.toast(boss?'A deadly foe!':'Combat!');if(G.opt.autopause.combat)setPause(true);UI.dirty=1}
function leaveCombat(){W.combat=false;SND.setMood(W.map.def.music);W.party.forEach(a=>{if(a.fallen){a.fallen=false;a.wounds=(a.wounds||0)+1;a._sf=-1;a.hp=Math.max(1,stats(a).hpMax*.15);floatText(a,'Wounded','#e0a060');UI.log(`${esc(a.name)} rises, wounded.`)}a.windUsed=false;a.effects=a.effects.filter(e=>!e.bad)});
 W.actors.filter(a=>a.summon&&a.team==='party').forEach(a=>a.life=Math.min(a.life,3));UI.dirty=1;setTimeout(()=>autoSave(),400)}
function updateActor(a,dt){if(a.dead){a.deadT+=dt;return}
 if(a.summon){a.summonT=Math.min(1,a.summonT+dt*2);a.life-=dt;if(a.life<=0){a.dead=true;a.deadT=99;fxBurst(a.x,a.y,'#d8d0b8',10,'dust');return}}
 // effects
 for(const e of a.effects){e.dur-=dt;if(e.dot){e.acc=(e.acc||0)+dt;if(e.acc>=1){e.acc-=1;const v=Math.round(e.dot.a);a.hp-=v;floatText(a,v+'','#e09060');checkDeath(a,null);if(a.dead||a.fallen)return}}
  if(e.hot){e.acc=(e.acc||0)+dt;if(e.acc>=1){e.acc-=1;healA(null,a,e.hot,true)}}}
 const ended=a.effects.filter(e=>e.dur<=0&&!(e.shield>0&&e.dur>-999&&false));if(ended.length){a.effects=a.effects.filter(e=>e.dur>0);a._sf=-1;ended.forEach(e=>e.onEnd&&e.onEnd(a));if(a.team==='party')UI.dirty=1}
 if(a.fallen)return;
 if(talent(a,'wind')&&!a.windUsed&&W.combat&&a.hp<stats(a).hpMax*.25){a.windUsed=true;healA(a,a,stats(a).hpMax*.25,true);floatText(a,'Second Wind','#a0ff80')}
 a.hurtT-=dt;for(const k in a.cds)if(a.cds[k]>0)a.cds[k]-=dt;a.recT-=dt;
 const S=stats(a);
 if(a.effects.some(e=>e.stun)){a.moving=false;a.anim.atk=0;return}
 if(a.casting){a.castT-=dt;if(a.casting.target&&a.casting.target.dead){a.casting=null;a.anim.cast=0}else if(a.castT<=0)finishCast(a);return}
 if(a.atkT>0){a.atkT-=dt;a.anim.atk=1-a.atkT/a.atkMax;if(!a.struck&&a.anim.atk>=.62){a.struck=true;strike(a)}if(a.atkT<=0){a.anim.atk=0}return}
 // AI
 if(a.team==='enemy')enemyAI(a,dt);else if(a.team==='party')partyAI(a,dt);else if(a.team==='neutral')npcAI(a,dt);
 const o=a.order;a.moving=false;
 if(o){if(o.t==='move'){if(!a.path||!a.path.length){a.order=null}else stepPath(a,dt,S)}
  else if(o.t==='attack'){const t=o.target;if(!t||t.dead||t.fallen||t.team===a.team){a.order=null}else{const reach=S.rng+.25*((t.big||1)+1);const d=dist(a,t);
    if(d<=reach&&(S.rng<3||los(W.map,a,t))){a.path=null;a.face=t.x>=a.x?1:-1;if(a.recT<=0){a.atkMax=a.atkT=.38*Math.min(1.2,S.recMult);a.struck=false;a.atkTarget=t;if(!S.ranged)SND.play('swing',.4)}}
    else{a.repath-=dt;if(!a.path||a.repath<=0){a.path=findPath(W.map,a.x,a.y,t.x,t.y);a.repath=.6;if(a.path&&a.path.length)a.path[a.path.length-1]={x:t.x,y:t.y}}if(a.path&&a.path.length)stepPath(a,dt,S,reach*.85,t);else if(!a.path)a.order=null}}}
  else if(o.t==='ab'){const ab=ABIL[o.ab];if(!canUse(a,o.ab)){a.order=null}else{const tp=o.target||o.point;if(o.target&&(o.target.dead||(o.target.fallen&&ab.ai!=='revive'))){a.order=null}else{const d=dist(a,tp),range=(ab.range||1.5)+(o.target?.25*(o.target.big||1):0);
    if(d<=range){startCast(a,o.ab,o.target,o.point||(o.target?{x:o.target.x,y:o.target.y}:null));a.order=null;if(a.team==='party'&&W.combat&&!a.isHero){}}
    else{a.repath-=dt;if(!a.path||a.repath<=0){a.path=findPath(W.map,a.x,a.y,tp.x,tp.y);a.repath=.6}if(a.path&&a.path.length)stepPath(a,dt,S,range*.9,tp);else a.order=null}}}}
  else if(o.t==='interact'){const ob=o.obj;if(dist(a,ob)<1.6){a.order=null;a.path=null;a.face=ob.x>=a.x?1:-1;ob.use(a)}else if(a.path&&a.path.length)stepPath(a,dt,S);else{a.path=findPath(W.map,a.x,a.y,ob.x,ob.y);if(!a.path)a.order=null}}}
 if(a.moving)a.anim.walk+=dt*S.spd*3.2}
function stepPath(a,dt,S,stopAt,tgt){if(S.spd<=0){a.moving=false;return}const n=a.path[0];const dx=n.x-a.x,dy=n.y-a.y,d=Math.hypot(dx,dy);
 if(stopAt&&tgt&&dist(a,tgt)<=stopAt){a.path=null;return}
 const st=S.spd*dt*(a.team==='party'&&!W.combat?1.08:1);if(d<=st){a.x=n.x;a.y=n.y;a.path.shift();if(!a.path.length)a.path=null}else{a.x+=dx/d*st;a.y+=dy/d*st}a.moving=true;if(Math.abs(dx)>.01)a.face=(dx-dy)>=0?1:-1;
 if(a.team==='party'&&a.isHero&&Math.random()<dt*2.5)SND.play('step',.5)}
function strike(a){const t=a.atkTarget;const S=stats(a);a.recT=S.wrec*S.recMult;if(!t||t.dead||t.fallen)return;
 if(S.ranged){proj(a,t,S.ranged,()=>wdmg(a,t,{}));if(S.ranged==='arrow')SND.play('arrow');else SND.play('cast',.3)}else wdmg(a,t,{})}
function enemyAI(a,dt){if(!a.aggro){if(W.frame%8===0){for(const p of W.party){if(p.fallen||p.dead)continue;const d=dist(a,p);if(d<(a.aggroR||7.5)&&los(W.map,a,p)){aggroGroup(a);if(a.onSpot)a.onSpot(a);break}}}
  if(a.guardPos&&!a.order&&dist(a,a.guardPos)>.5&&Math.random()<dt)orderMove(a,a.guardPos.x,a.guardPos.y);return}
 const taunt=a.effects.find(e=>e.taunt&&!e.taunt.dead&&!e.taunt.fallen);let tg=taunt?taunt.taunt:a.target;
 a.retarget=(a.retarget||0)-dt;if(!tg||tg.dead||tg.fallen||a.retarget<=0){const fs=foesOf(a);if(!fs.length){a.order=null;return}
  fs.sort((p,q)=>(dist(a,p)-(p.hp<stats(p).hpMax*.3?2:0))-(dist(a,q)-(q.hp<stats(q).hpMax*.3?2:0)));if(!tg||tg.dead||tg.fallen||chance(.35))tg=fs[0];a.retarget=rnd(3,6)}a.target=tg;
 if(a.abil.length&&!a.casting&&a.recT<=0&&Math.random()<dt*.8){for(const id of a.abil){if(!canUse(a,id))continue;const ab=ABIL[id];
   if(ab.ai==='heal'){const w=alliesOf(a).filter(x=>x.hp<stats(x).hpMax*.6).sort((p,q)=>p.hp/stats(p).hpMax-q.hp/stats(q).hpMax)[0];if(w){orderAbility(a,id,w,null);return}continue}
   if(ab.ai==='summon'){if(W.actors.filter(x=>x.owner===a&&!x.dead).length<2){startCast(a,id,null,{x:a.x,y:a.y});return}continue}
   if(ab.tgt==='self'){if(ab.ai==='buff'||foesNear(a,a,ab.radius||3).length){startCast(a,id,null,{x:a.x,y:a.y});return}continue}
   orderAbility(a,id,tg,null);return}}
 if(!a.order||a.order.t!=='attack'||a.order.target!==tg){if(!a.order||a.order.t!=='ab')orderAttack(a,tg)}}
function partyAI(a,dt){if(a.summon){if(!a.order||a.order.t!=='attack'){const f=foesOf(a).sort((p,q)=>dist(a,p)-dist(a,q))[0];if(f&&dist(a,f)<12)orderAttack(a,f);else if(a.owner&&dist(a,a.owner)>3)orderMove(a,a.owner.x+rnd(-1,1),a.owner.y+rnd(-1,1))}return}
 if(W.combat){if(a.order||a.casting)return;if(a.ai==='passive')return;
  if(a.ai==='full'&&a.recT<=0&&Math.random()<dt*1.5){const k=knownAbils(a).filter(id=>canUse(a,id));for(const id of k){const ab=ABIL[id];
    if(ab.ai==='heal'){const w=W.party.filter(x=>!x.fallen&&x.hp<stats(x).hpMax*.55)[0];if(w){orderAbility(a,id,w);return}continue}
    if(ab.ai==='groupheal'){if(W.party.filter(x=>!x.fallen&&x.hp<stats(x).hpMax*.6).length>=2){useAbilityNow(a,id);return}continue}
    if(ab.ai==='revive'){if(W.party.some(x=>x.fallen)){useAbilityNow(a,id);return}continue}
    if(ab.ai==='selfheal'){if(a.hp<stats(a).hpMax*.4){useAbilityNow(a,id);return}continue}
    if(ab.ai==='def'){if(a.hp<stats(a).hpMax*.6&&foesNear(a,a,3).length){useAbilityNow(a,id);return}continue}
    if(ab.ai==='shield'){const w=W.party.filter(x=>!x.fallen&&x.hp<stats(x).hpMax*.6)[0];if(w){orderAbility(a,id,w);return}continue}
    if(ab.ai==='taunt'){if(foesNear(a,a,4).length>=2){useAbilityNow(a,id);return}continue}
    if(ab.ai==='summon'){const f=foesOf(a)[0];if(f){orderAbility(a,id,null,{x:a.x+rnd(-1,1),y:a.y+rnd(-1,1)});return}continue}
    if(ab.ai==='buff'){if(foesOf(a).length>=2&&chance(.5)){useAbilityNow(a,id);return}continue}
    const f=foesOf(a).filter(x=>x.aggro).sort((p,q)=>dist(a,p)-dist(a,q))[0];if(!f)break;
    if(ab.tgt==='self'){if(foesNear(a,a,ab.radius||3).length>=(ab.ai==='aoe'?2:1)){useAbilityNow(a,id);return}continue}
    if(ab.tgt==='ground'){const n=foesNear(a,f,ab.radius||2).length;if(n>=2||f.boss){orderAbility(a,id,null,{x:f.x,y:f.y});return}continue}
    if(ab.tgt==='enemy'&&chance(.5)){orderAbility(a,id,f.boss?f:f);return}}}
  const f=foesOf(a).filter(x=>x.aggro||dist(a,x)<6).sort((p,q)=>dist(a,p)-dist(a,q))[0];if(f)orderAttack(a,f);return}
 // follow leader out of combat
 if(!a.order&&!a.sel){const L=W.party.find(p=>p.sel&&!p.fallen)||W.party[0];if(L&&L!==a&&dist(a,L)>3.2){const idx=W.party.indexOf(a);const ang=idx*1.9;orderMove(a,L.x+Math.cos(ang)*1.4,L.y+Math.sin(ang)*1.4)}}}
function npcAI(a,dt){if(a.home&&!a.order&&!a.talking&&a.wander&&Math.random()<dt*.08){const p={x:a.home.x+rnd(-a.wander,a.wander),y:a.home.y+rnd(-a.wander,a.wander)};if(walk(W.map,Math.floor(p.x),Math.floor(p.y)))orderMove(a,p.x,p.y)}
 if(a.barks&&Math.random()<dt*.025&&W.party[0]&&dist(a,W.party[0])<7&&!W.combat)bark(a,pick(a.barks))}
function setPause(p){W.paused=p;UI.dirty=1;$('#pausedTag').classList.toggle('hidden',!p);$('#pauseFrame').classList.toggle('hidden',!p);$('#pauseBtn').classList.toggle('on',p)}
function restParty(){G.roster.forEach(id=>{const a=CH[id];a.wounds=0;a._sf=-1;a.fallen=false;a.hp=stats(a).hpMax;a.cds={};a.effects=[]});UI.dirty=1}
