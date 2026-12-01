/* ============ UI ============ */
const SVG={map:'<svg viewBox="0 0 24 24"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg>',
 journal:'<svg viewBox="0 0 24 24"><path d="M5 3h12a2 2 0 012 2v16H7a2 2 0 01-2-2z"/><path d="M5 19a2 2 0 012-2h12M9 7h6M9 11h6"/></svg>',
 inv:'<svg viewBox="0 0 24 24"><path d="M6 8h12l-1 13H7z"/><path d="M9 8V6a3 3 0 016 0v2"/></svg>',
 char:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 5-7 8-7s7 2 8 7"/></svg>',
 menu:'<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
 pause:'<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>',
 all:'<svg viewBox="0 0 24 24"><circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 20c.5-3 2.5-5 5-5s4.5 2 5 5M11 20c.5-3 2.5-5 5-5s4.5 2 5 5"/></svg>',
 speed:'<svg viewBox="0 0 24 24"><path d="M4 6l7 6-7 6zM12 6l7 6-7 6z"/></svg>',
 rest:'<svg viewBox="0 0 24 24"><path d="M12 3c-2 4-6 5-6 10a6 6 0 0012 0c0-5-4-6-6-10z"/></svg>'};
const OPT={vol:{master:.8,music:.5,sfx:.8},autopause:{combat:true,fall:true},qual:1,hints:true,fs:true,follow:true};
try{Object.assign(OPT,JSON.parse(localStorage.getItem('ehc_opt')||'{}'))}catch(e){}
function saveOpt(){try{localStorage.setItem('ehc_opt',JSON.stringify(OPT))}catch(e){}}
const UI={dirty:1,hover:null,targeting:null,cursorW:null,gpAb:0,_t:0,
 log(html){const L=$('#log');const d=el('div',null,html);L.appendChild(d);while(L.children.length>40)L.removeChild(L.firstChild)},
 toast(s){const T=$('#toasts');if(!T)return;const d=el('div','toast',esc(s));T.appendChild(d);while(T.children.length>(innerHeight<500?2:4))T.removeChild(T.firstChild);setTimeout(()=>{d.style.transition='opacity .6s';d.style.opacity=0;setTimeout(()=>d.remove(),700)},2600);this.log('<span class="gold">'+esc(s)+'</span>')},
 badge(k){const b=$('#hb_'+k);if(b&&!b.querySelector('.dot'))b.appendChild(el('div','dot'))},
 hint(){if(!OPT.hints)return;const t=isTouch?['Tap the ground to move · tap a foe to attack','Pinch to zoom · drag to pan · tap ⏸ to pause and plan','Tap a portrait to select · long-press ground to select all']:['Click to move · click a foe to attack · drag to select','Space pauses · 1–5 select · Q W E R T Y U use abilities','I inventory · C character · J journal · M map · F5 quicksave'];
  t.forEach((s,i)=>setTimeout(()=>this.toast(s),3500+i*3200))},
 areaTitle(a,b){const t=$('#bigTitle');t.querySelector('.a').textContent=a;t.querySelector('.b').textContent=b||'';t.classList.add('on');clearTimeout(this._at);this._at=setTimeout(()=>t.classList.remove('on'),3200)},
 buildHUD(){const tb=$('#topbar');tb.innerHTML='';[['map','Map (M)',()=>openWorldMap()],['journal','Journal (J)',()=>openJournal()],['inv','Inventory (I)',()=>openInventory()],['char','Character (C)',()=>openCharacter()],['menu','Menu (Esc)',()=>openMenu()]].forEach(([k,tt,fn])=>{const b=el('div','hb',SVG[k]);b.id='hb_'+k;b.title=tt;b.onclick=()=>{SND.play('ui');const d=b.querySelector('.dot');if(d)d.remove();fn()};tb.appendChild(b)});
  $('#pauseBtn').innerHTML=SVG.pause;$('#pauseBtn').onclick=()=>{SND.play('ui');setPause(!W.paused)};$('#allBtn').innerHTML=SVG.all;$('#allBtn').onclick=()=>{selectAll()};
  $('#speedBtn').innerHTML=SVG.speed;$('#speedBtn').onclick=()=>{W.speed=W.speed===1?.5:W.speed===.5?1.6:1;this.toast(W.speed===1?'Normal speed':W.speed<1?'Slow motion':'Fast');this.dirty=1}},
 refresh(){if(!G||!W.map)return;const P=$('#portraits');const list=W.party;if(P.children.length!==list.length||this.dirty){P.innerHTML='';list.forEach((a,i)=>{const d=el('div','por');d.innerHTML=`<img src="${portrait(a.look,120,150)}"><div class="hp"><i></i></div><div class="fx"></div>`;
   let lastTap=0;d.onclick=(e)=>{const now=Date.now();if(now-lastTap<350||a.sel&&W.party.filter(p=>p.sel).length===1){CAM.followA=a;CAM.follow=true}lastTap=now;if(e.shiftKey||e.ctrlKey)a.sel=!a.sel;else{W.party.forEach(p=>p.sel=p===a)}SND.play('ui');this.dirty=1};
   d.oncontextmenu=(e)=>{e.preventDefault();openCharacter(a)};d.title=a.name;P.appendChild(d)});this.dirty=0;this.buildAbilities()}
  list.forEach((a,i)=>{const d=P.children[i];if(!d)return;const S=stats(a);d.classList.toggle('sel',!!a.sel);d.classList.toggle('fallen',!!a.fallen);d.querySelector('.hp i').style.width=clamp(a.hp/S.hpMax*100,0,100)+'%';
   let lv=d.querySelector('.lv');const pend=a.pendingT+a.pendingA>0;if(pend&&!lv){lv=el('div','lv','+');lv.onclick=(e)=>{e.stopPropagation();openCharacter(a)};d.appendChild(lv)}else if(!pend&&lv)lv.remove();
   const fx=d.querySelector('.fx');const sig=a.effects.map(e=>e.id).join();if(fx._s!==sig){fx._s=sig;fx.innerHTML=a.effects.slice(0,8).map(e=>`<b style="background:${e.bad?'#c04040':'#4080c0'}" title="${esc(e.n||e.id)}"></b>`).join('')}
   let cb=d.querySelector('.cast');if(a.casting){if(!cb){cb=el('div','cast');d.appendChild(cb)}cb.style.width=(1-a.castT/a.castMax)*100+'%'}else if(cb)cb.remove()});
  const AB=$('#abilities');[...AB.querySelectorAll('.ab[data-id]')].forEach(b=>{const c=this.abChar();if(!c)return;const id=b.dataset.id;const cd=c.cds[id]||0;const o=b.querySelector('.cd');if(cd>0){o.style.setProperty('--p',(cd/(ABIL[id].cd*stats(c).cdMult)*100)+'%');o.textContent=Math.ceil(cd)}else{o.style.setProperty('--p','0%');o.textContent=''}
   b.classList.toggle('on',!!(this.targeting&&this.targeting.ab===id));});
  const pb=AB.querySelector('.ab[data-pot]');if(pb){const n=G.inv.filter(i=>i.b==='draught'||i.b==='greater').reduce((s,i)=>s+(i.q||1),0);pb.querySelector('.n').textContent=n}
  $('#gold').textContent=G.gold+' gold';$('#speedBtn').style.opacity=W.speed===1?.7:1},
 abChar(){return W.party.find(a=>a.sel&&!a.fallen)||null},
 buildAbilities(){const AB=$('#abilities');AB.innerHTML='';const c=this.abChar();if(!c){AB.innerHTML='<span class="dim" style="padding:0 10px;font-size:13px">Select a companion</span>';return}
  const keys='QWERTYU';knownAbils(c).forEach((id,i)=>{const b=el('div','ab');b.dataset.id=id;b.innerHTML=`<img src="${abilityIcon(id)}"><div class="cd"></div><div class="k">${isTouch?'':keys[i]||''}</div>`;if(i===this.gpAb&&GP.active)b.classList.add('gpsel');
   b.onclick=()=>beginAbility(c,id);b.onmouseenter=(e)=>tip(e,`<b>${ABIL[id].n}</b><br>${ABIL[id].d}<br><span class="dim">Cooldown ${ABIL[id].cd}s · Cast ${ABIL[id].cast}s</span>`);b.onmouseleave=untip;AB.appendChild(b)});
  const p=el('div','ab');p.dataset.pot=1;p.innerHTML=`<img src="${itemIcon({b:'draught',t:0})}"><div class="n">0</div>`;p.title='Drink a healing draught';p.onclick=()=>quickPotion(c);AB.appendChild(p)},
 tick(dt){this._t+=dt;if(this._t>.2){this._t=0;this.refresh();W.actors.forEach(a=>{if(a.npcDef&&a.npcDef.q)a.quest=a.npcDef.q()})}}};
function tip(e,html){const t=$('#tip');t.innerHTML=html;t.classList.remove('hidden');const r=e.currentTarget.getBoundingClientRect();t.style.left=clamp(r.left,8,innerWidth-310)+'px';t.style.top=Math.max(8,r.top-t.offsetHeight-8)+'px'}
function untip(){$('#tip').classList.add('hidden')}
function selectAll(){W.party.forEach(a=>a.sel=!a.fallen);UI.dirty=1;SND.play('ui')}
function quickPotion(c){const it=G.inv.find(i=>i.b==='draught')||G.inv.find(i=>i.b==='greater');if(!it){UI.toast('No healing draughts');return}useItem(c,it)}
function useItem(c,it){const b=ibase(it);if(b.s!=='use'||!c||c.fallen)return false;
 if(b.heal){healA(null,c,b.heal,false);fxBurst(c.x,c.y,'#ff8080',12,'heal')}
 else if(b.haste)buff(c,{id:'swift',n:'Quicksilver',dur:20,mods:{rec:-.3,spd:.2}});
 else if(b.elix){c.cds={};UI.toast(c.name+'\'s abilities are refreshed.');SND.play('buff')}
 else if(b.camp){if(W.combat||W.actors.some(a=>a.team==='enemy'&&!a.dead&&dist(a,c)<12)){UI.toast('You cannot rest with enemies nearby.');return false}it.q--;if(it.q<=0)G.inv.splice(G.inv.indexOf(it),1);closePanels();doRest(false);return true}
 else if(b.bomb){const f=foesOf(c).filter(x=>x.aggro).sort((p,q)=>dist(c,p)-dist(c,q))[0];if(!f){UI.toast('No target for the flask.');return false}
  proj(c,f,'fire',()=>{aoe(c,f,2,e=>dmg(c,e,{min:20,max:30,type:'fire',def:'ref',acc:10}));fxBurst(f.x,f.y,'#ff7020',30,'fire');lightFlash(f,'#ff8030',5);SND.play('fire')})}
 it.q=(it.q||1)-1;if(it.q<=0)G.inv.splice(G.inv.indexOf(it),1);c.recT=Math.max(c.recT,1);UI.dirty=1;return true}
function beginAbility(c,id){SND.play('ui');if(!canUse(c,id)){UI.toast(c.cds[id]>0?'Not ready yet':'Cannot act');return}const ab=ABIL[id];
 if(ab.tgt==='self'||ab.tgt==='none'){useAbilityNow(c,id);return}UI.targeting={c,ab:id};UI.toast('Choose a target for '+ab.n);UI.refresh()}
function resolveTarget(world,picked){const tg=UI.targeting;UI.targeting=null;const ab=ABIL[tg.ab];const c=tg.c;
 if(ab.tgt==='enemy'){if(picked&&picked.team&&picked.team!=='party'&&picked.team!=='neutral'&&!picked.dead){orderAbility(c,tg.ab,picked);return true}UI.toast('Choose an enemy');UI.targeting=tg;return false}
 if(ab.tgt==='ally'){const t=picked&&picked.team==='party'&&(!picked.fallen||ab.ai==='revive')?picked:null;if(t){orderAbility(c,tg.ab,t);return true}UI.toast('Choose an ally');UI.targeting=tg;return false}
 if(ab.tgt==='ground'){orderAbility(c,tg.ab,null,{x:world.x,y:world.y});return true}return false}
function autoTargetAbility(c,id){const ab=ABIL[id];if(!canUse(c,id))return;if(ab.tgt==='self'){useAbilityNow(c,id);return}
 const f=(UI.hover&&UI.hover.team==='enemy'&&!UI.hover.dead)?UI.hover:foesOf(c).sort((p,q)=>dist(c,p)-dist(c,q))[0];
 if(ab.tgt==='enemy'){if(f)orderAbility(c,id,f);else UI.toast('No enemy in sight')}
 else if(ab.tgt==='ally'){const w=W.party.filter(x=>ab.ai==='revive'?x.fallen:!x.fallen).sort((p,q)=>p.hp/stats(p).hpMax-q.hp/stats(q).hpMax)[0];if(w)orderAbility(c,id,w)}
 else if(ab.tgt==='ground'){const p=GP.cursorOn&&UI.cursorW?UI.cursorW:f?{x:f.x,y:f.y}:{x:c.x,y:c.y};orderAbility(c,id,null,p)}}
/* ---- dialogue ---- */
let DTOK=0;
function fmtT(s){if(typeof s==='function')s=s();return esc(s).replace(/\{n\}/g,esc(hero()?hero().name:'')).replace(/\*([^*]+)\*/g,'<i>$1</i>').replace(/\n\n/g,'<br><br>').replace(/\n/g,'<br>')}
function talk(id,npc){const d=DLG[id];if(!d)return;const st=typeof d.start==='function'?d.start():(d.start||Object.keys(d.n)[0]);DTOK++;W.mode='dlg';W.talkNpc=npc;if(npc){npc.talking=true;npc.path=null;npc.order=null;const h=W.party[0];if(h)npc.face=h.x>=npc.x?1:-1}showNode(d,st)}
function showNode(d,key){if(key==null){closeDlg();return}const n=d.n[key];if(!n){closeDlg();return}const tok=++DTOK;if(n.do)n.do();if(tok!==DTOK)return;
 const opts=(n.o||[]).filter(o=>(!o.if||o.if())&&(!o.comp||inParty(o.comp))&&(!o.bg||hero().bg===o.bg));
 const optObjs=opts.map(o=>{let ok=!o.lock;if(o.chk)ok=ok&&heroAttr(o.chk.a)>=o.chk.v;return {o,ok}});
 const art=n.art||d.art;
 if(art){$('#dlg').classList.add('hidden');storyPanel(art,typeof n.t==='function'?n.t():n.t,optObjs.map(({o,ok})=>({t:typeof o.t==='function'?o.t():o.t,dis:!ok,fn:()=>pickOpt(d,o)})),null,true);return}
 $('#story').classList.add('hidden');const D_=$('#dlg');D_.classList.remove('hidden');const look=n.look||d.look;$('#dlgPor').innerHTML=look?`<img src="${portrait(look,240,300)}">`:'';$('#dlgPor').style.display=look?'':'none';
 $('#dlgName').textContent=(n.sp||d.sp||'');$('#dlgText').innerHTML=fmtT(n.t);$('#dlgText').scrollTop=0;const O=$('#dlgOpts');O.innerHTML='';
 optObjs.forEach(({o,ok},i)=>{let t=typeof o.t==='function'?o.t():o.t;t=esc(t).replace(/\{n\}/g,esc(hero().name)).replace(/^\[([^\]]+)\]/,`<span class="chk${ok?'':' no'}">[$1]</span>`);
  const b=el('button','opt',`<span class="num">${i+1}.</span>${t}`);if(!ok){b.disabled=true;b.style.opacity=.5}b.onclick=()=>{if(!ok)return;SND.play('ui');pickOpt(d,o)};O.appendChild(b)});
 if(!optObjs.length){const b=el('button','opt','<span class="num">1.</span>Continue.');b.onclick=()=>closeDlg();O.appendChild(b)}
 GP.focusReset()}
function pickOpt(d,o){const tok=DTOK;if(o.do)o.do();if(tok!==DTOK)return;if(o.to==null)closeDlg();else showNode(d,o.to)}
function closeDlg(){$('#dlg').classList.add('hidden');if(W.talkNpc)W.talkNpc.talking=false;W.talkNpc=null;if($('#story').classList.contains('hidden')&&W.mode==='dlg')W.mode=document.querySelector('.panelwrap')?'panel':'play';UI.dirty=1}
let STOK=0;
function storyPanel(art,text,opts,title,fromDlg){const S=$('#story');S.classList.remove('hidden');$('#dlg').classList.add('hidden');W.mode='dlg';const tok=++STOK;
 paintScene($('#storyArt'),art,hashStr(String(text).slice(0,20)));$('#storyText').innerHTML=(title?`<div class="tt">${esc(title)}</div>`:'')+fmtT(text);$('#storyText').scrollTop=0;
 const O=$('#storyOpts');O.innerHTML='';opts.forEach((o,i)=>{let t=esc(o.t).replace(/\{n\}/g,esc(hero()?hero().name:'')).replace(/^\[([^\]]+)\]/,`<span class="chk${o.dis?' no':''}">[$1]</span>`);const b=el('button','opt',`<span class="num">${i+1}.</span>${t}`);if(o.dis){b.disabled=true;b.style.opacity=.5}
  b.onclick=()=>{if(o.dis)return;SND.play('ui');DTOK++;o.fn();if(STOK===tok&&!fromDlgActive()){S.classList.add('hidden');if(W.mode==='dlg'&&$('#dlg').classList.contains('hidden'))W.mode=document.querySelector('.panelwrap')?'panel':'play'}};O.appendChild(b)});GP.focusReset()}
function fromDlgActive(){return !$('#dlg').classList.contains('hidden')}
/* ---- panels ---- */
function openPanel(title,cls,build,onClose){closePanels(true);const wrap=el('div','panelwrap');const p=el('div','panel '+(cls||''));const h=el('div','ph',`<h2>${esc(title)}</h2>`);const x=el('button','x','✕');x.onclick=()=>{SND.play('ui');closePanels()};h.appendChild(x);
 const body=el('div','pb');p.appendChild(h);p.appendChild(body);wrap.appendChild(p);wrap.onclick=e=>{if(e.target===wrap)closePanels()};$('#panelRoot').appendChild(wrap);wrap._close=onClose;
 if(W.mode==='play')W.mode='panel';build(body,p);GP.focusReset();return {wrap,p,body}}
function closePanels(keep){document.querySelectorAll('.panelwrap').forEach(w=>{if(w._close)w._close();w.remove()});untip();if(!keep&&W.mode==='panel')W.mode='play';UI.dirty=1}
function charTabs(sel,onPick){const d=el('div','chartabs');G.roster.map(id=>CH[id]).forEach(c=>{const i=el('img');i.src=portrait(c.look,120,150);i.className=c===sel?'on':'';i.title=c.name;i.tabIndex=0;i.onclick=()=>{SND.play('ui');onPick(c)};d.appendChild(i)});return d}
function openInventory(c){c=c||UI.abChar()||hero();let filter='all',selIt=null,selSlot=null;
 openPanel('Inventory','inv',(B)=>{const draw=()=>{B.innerHTML='';const g=el('div','invgrid');const L=el('div'),Rr=el('div');g.appendChild(L);g.appendChild(Rr);B.appendChild(g);
  L.appendChild(charTabs(c,(n)=>{c=n;selIt=null;draw()}));L.appendChild(el('div','gold',`${esc(c.name)} — ${CLASSES[c.cls].n}, level ${c.lvl}`));
  const sl=el('div','slots');[['weapon','Weapon'],['offhand','Off-hand'],['armor','Armor'],['trinket','Trinket']].forEach(([k,n])=>{const it=c.equip[k];const s=el('div','slot'+(it?' t'+it.t:''),`<span class="lb">${n}</span>${it?`<img src="${itemIcon(it)}"><span class="t${it.t}n">${esc(itemName(it))}</span>`:'<span class="dim">— empty —</span>'}`);
   s.onclick=()=>{SND.play('ui');selIt=it;selSlot=it?k:null;draw()};sl.appendChild(s)});L.appendChild(sl);
  const S=stats(c);L.appendChild(el('div','',`<h3>Combat</h3>`+[['Health',`${Math.round(c.hp)}/${S.hpMax}`],['Damage',`${Math.round(S.wdmg[0]*S.dmgMult)}–${Math.round(S.wdmg[1]*S.dmgMult)} ${S.wty}`],['Accuracy',S.acc],['Guard',S.guard],['Fortitude / Reflex / Spirit',`${S.fort} / ${S.ref} / ${S.spi}`],['Armor',S.dr],['Recovery',`${(S.wrec*S.recMult).toFixed(1)}s`]].map(([a,b])=>`<div class="stat"><span>${a}</span><b>${b}</b></div>`).join('')));
  const tabs=el('div','tabs');tabs.style.padding='0 0 8px';[['all','All'],['gear','Gear'],['use','Consumables'],['quest','Quest']].forEach(([k,n])=>{const t=el('button','tab'+(filter===k?' on':''),n);t.onclick=()=>{filter=k;draw()};tabs.appendChild(t)});Rr.appendChild(tabs);
  const st=el('div','stash');const items=G.inv.filter(i=>{const s=ibase(i).s;return filter==='all'||(filter==='gear'&&['weapon','offhand','armor','trinket'].includes(s))||(filter==='use'&&s==='use')||(filter==='quest'&&s==='quest')});
  items.forEach(it=>{const d=el('div','cell t'+it.t,`<img src="${itemIcon(it)}">${it.q>1?`<span class="q">${it.q}</span>`:''}`);if(it===selIt)d.style.outline='2px solid #e5c27a';d.onclick=()=>{SND.play('ui');selIt=it;selSlot=null;draw()};
   d.onmouseenter=(e)=>tip(e,`<b class="t${it.t}n">${esc(itemName(it))}</b><br>${itemDesc(it)}${cmpText(c,it)}`);d.onmouseleave=untip;st.appendChild(d)});
  if(!items.length)st.appendChild(el('div','dim','Nothing here.'));Rr.appendChild(st);
  if(selIt){const card=el('div','itemcard',`<b class="t${selIt.t}n" style="font-size:16px">${esc(itemName(selIt))}</b><br>${itemDesc(selIt)}${selSlot?'':cmpText(c,selIt)}<br><span class="dim">Value ${itemValue(selIt)}</span><div class="row" style="margin-top:8px"></div>`);const row=card.querySelector('.row');
   const btn=(n,f)=>{const b=el('button','btn sm',n);b.onclick=()=>{SND.play('ui');f();draw();UI.dirty=1};row.appendChild(b)};const s=ibase(selIt).s;
   if(selSlot)btn('Unequip',()=>{c.equip[selSlot]=null;G.inv.push(selIt);syncLook(c);c._sf=-1;selIt=null});
   else{if(['weapon','offhand','armor','trinket'].includes(s)){btn('Equip',()=>{equipItem(c,selIt);selIt=null});if(s==='weapon'&&ibase(selIt).h===1&&(!c.equip.weapon||ibase(c.equip.weapon).h===1))btn('Equip off-hand',()=>{equipItem(c,selIt,'offhand');selIt=null})}
    if(s==='use')btn('Use on '+c.name,()=>{const ok=useItem(c,selIt);if(ok&&!G.inv.includes(selIt))selIt=null});
    if(s!=='quest'&&!(selIt.u&&UNIQUE[selIt.u].nodrop))btn('Discard',()=>{G.inv.splice(G.inv.indexOf(selIt),1);selIt=null})}
   Rr.appendChild(card)}};draw()})}
function cmpText(c,it){const s=ibase(it).s;if(!['weapon','armor','offhand','trinket'].includes(s))return '';const cur=c.equip[s];return cur?`<br><span class="dim">Equipped: ${esc(itemName(cur))}</span>`:''}
function equipItem(c,it,slot){const b=ibase(it);slot=slot||b.s;const ix=G.inv.indexOf(it);if(ix<0)return;G.inv.splice(ix,1);
 if(slot==='weapon'&&b.h===2&&c.equip.offhand){G.inv.push(c.equip.offhand);c.equip.offhand=null}
 if(slot==='offhand'&&c.equip.weapon&&ibase(c.equip.weapon).h===2){G.inv.push(c.equip.weapon);c.equip.weapon=null}
 if(c.equip[slot])G.inv.push(c.equip[slot]);c.equip[slot]=it;syncLook(c);c._sf=-1;c.hp=Math.min(c.hp,stats(c).hpMax);SND.play('open',.4)}
function openCharacter(c){c=c||UI.abChar()||hero();let tab='sheet';
 openPanel('Character','inv',(B)=>{const draw=()=>{B.innerHTML='';B.appendChild(charTabs(c,(n)=>{c=n;draw()}));const S=stats(c);const g=el('div','invgrid');const L=el('div'),Rr=el('div');g.appendChild(L);g.appendChild(Rr);B.appendChild(g);
  L.innerHTML=`<div class="row" style="align-items:flex-start"><img src="${portrait(c.look,120,150)}" style="width:96px;height:120px;border:2px solid #8a6634"><div><div class="gold" style="font-size:20px">${esc(c.name)}</div><div>${PEOPLES[c.people].n} ${CLASSES[c.cls].n}</div><div class="dim">${BACKGROUNDS[c.bg]?BACKGROUNDS[c.bg].n:''} · Level ${c.lvl}</div>
   <div class="dim" style="font-size:12px">XP ${c.xp} / ${c.lvl<MAXLVL?xpFor(c.lvl+1):'max'}</div><div style="height:6px;background:#000;margin-top:4px;width:150px"><div style="height:100%;background:#e5c27a;width:${c.lvl<MAXLVL?clamp((c.xp-xpFor(c.lvl))/(xpFor(c.lvl+1)-xpFor(c.lvl))*100,0,100):100}%"></div></div>${c.comp&&c.loyalty?`<div class="dim" style="font-size:12px;margin-top:4px">Regard: ${c.loyalty>=3?'Devoted':c.loyalty>=1?'Warm':c.loyalty<=-2?'Cold':'Neutral'}</div>`:''}</div></div>`;
  const at=el('div');at.innerHTML=`<h3>Attributes ${c.pendingA?`<span class="good">(+${c.pendingA} to spend)</span>`:''}</h3>`;ATTRS.forEach(k=>{const r=el('div','attrRow',`<span class="nm">${ATTR_N[k]}</span><span class="v">${S.attrs[k]}</span><span class="ds">${ATTR_D[k]}</span>`);
   if(c.pendingA){const b=el('button','btn pm','+');b.onclick=()=>{c.attrs[k]++;c.pendingA--;c._sf=-1;SND.play('buff');draw();UI.dirty=1};r.appendChild(b)}at.appendChild(r)});L.appendChild(at);
  L.appendChild(el('div','',`<h3>Defenses</h3>`+[['Health',`${Math.round(c.hp)}/${S.hpMax}${c.wounds?` <span class="bad">(${c.wounds} wound${c.wounds>1?'s':''})</span>`:''}`],['Accuracy',S.acc],['Guard',S.guard],['Fortitude',S.fort],['Reflex',S.ref],['Spirit',S.spi],['Armor',S.dr]].map(([a,b])=>`<div class="stat"><span>${a}</span><b>${b}</b></div>`).join('')));
  const ai=el('div','',`<h3>Tactics</h3>`);const row=el('div','choice');[['full','Use abilities'],['auto','Attack only'],['passive','Passive']].forEach(([k,n])=>{const b=el('div','ch'+(c.ai===k?' on':''),n);b.tabIndex=0;b.onclick=()=>{c.ai=k;draw()};row.appendChild(b)});ai.appendChild(row);L.appendChild(ai);
  Rr.appendChild(el('h3',null,'Abilities'));Object.values(ABIL).filter(a=>a.cls===c.cls).forEach(a=>{Rr.appendChild(el('div','abrow'+(a.lvl>c.lvl?' lock':''),`<img src="${abilityIcon(a.id)}"><div><b class="gold">${a.n}</b> <span class="dim">${a.lvl>c.lvl?'· Level '+a.lvl:''}</span><br><span class="desc">${a.d}</span></div>`))});
  Rr.appendChild(el('h3',null,`Talents ${c.pendingT?`<span class="good">(choose ${c.pendingT})</span>`:''}`));
  if(c.talents.length)Rr.appendChild(el('div','desc',c.talents.map(t=>`<b class="gold">${TALENTS[t].n}</b> — ${TALENTS[t].d}`).join('<br>')));
  if(c.pendingT){const ch=el('div','choice');ch.style.marginTop='8px';Object.keys(TALENTS).filter(t=>!c.talents.includes(t)).forEach(t=>{const b=el('div','ch',`${TALENTS[t].n}`);b.tabIndex=0;b.title=TALENTS[t].d;b.onmouseenter=(e)=>tip(e,`<b>${TALENTS[t].n}</b><br>${TALENTS[t].d}`);b.onmouseleave=untip;b.onclick=()=>{c.talents.push(t);c.pendingT--;c._sf=-1;untip();SND.play('level');draw();UI.dirty=1};ch.appendChild(b)});Rr.appendChild(ch)}};draw()})}
function openJournal(){let tab='q';openPanel('Journal','inv',(B,P)=>{const draw=()=>{B.innerHTML='';const tabs=el('div','tabs');tabs.style.padding='0 0 10px';[['q','Quests'],['done','Completed'],['e',`Echoes (${G.echoes.length}/${Object.keys(ECHOES).length})`],['c','Codex']].forEach(([k,n])=>{const t=el('button','tab'+(tab===k?' on':''),n);t.onclick=()=>{tab=k;draw()};tabs.appendChild(t)});B.appendChild(tabs);
  if(tab==='q'||tab==='done'){const ks=Object.keys(G.quests).filter(k=>!!G.quests[k].done===(tab==='done'));ks.sort((a,b)=>(a==='main'?-1:b==='main'?1:0));if(!ks.length)B.appendChild(el('div','dim','Nothing yet.'));
   ks.forEach(k=>{const q=G.quests[k],Qd=QUESTS[k];const d=el('div','qitem'+(q.done?' done':''),`<div class="qt">${k==='main'?'✦ ':''}${Qd.n}</div><div class="desc">${Qd.s[Math.min(q.s,Qd.s.length-1)].replace(/\{n\}/g,esc(hero().name))}</div>`);d.tabIndex=0;B.appendChild(d)})}
  if(tab==='e'){B.appendChild(el('div','desc','Echoes are memories caught in the lantern. Gather enough, and the lantern may be strong enough for something the Crown cannot do.'));B.appendChild(el('div','sep'));G.echoes.forEach(id=>{const d=el('div','qitem',`<div class="qt">${ECHOES[id].n}</div>`);d.tabIndex=0;d.onclick=()=>{closePanels();storyPanel(ECHOES[id].art,ECHOES[id].t,[{t:'Close.',fn:()=>{}}],ECHOES[id].n)};B.appendChild(d)});
   const left=Object.keys(ECHOES).length-G.echoes.length;if(left)B.appendChild(el('div','dim',`${left} echo${left>1?'es':''} not yet found.`))}
  if(tab==='c'){B.innerHTML+=`<div class="desc"><h3>The Ashen Reach</h3>A valley of rich black soil beneath Mount Corrow, where ash from fires older than memory makes the fields grow thick. Thornwick is its last village before the mountain.<h3>The Forgetting</h3>Two winters past, the people of the Reach began to lose their memories — small things first, then whole lives.<h3>The Pale Choir</h3>A faith that teaches grief may be set down like a stone, and that a sleeping Queen will one day lift every sorrow from the world.<h3>Peoples</h3>${Object.values(PEOPLES).map(p=>`<b class="gold">${p.n}</b> — ${p.d}`).join('<br>')}<h3>Combat</h3>Each attack rolls against a defense: <b>Guard</b> for weapons, <b>Fortitude</b>, <b>Reflex</b> or <b>Spirit</b> for abilities. Results are Miss, Glance (half damage), Hit, or Critical (150%). Armor subtracts from each hit. Fallen companions rise after battle with a wound; rest to heal wounds.</div>`}};draw()})}
function openMenu(){openPanel('Menu','',(B)=>{B.style.minWidth='min(420px,90vw)';const col=el('div','');col.style.cssText='display:flex;flex-direction:column;gap:8px';
 [['Resume',()=>closePanels()],['Save Game',()=>openSaves('save')],['Load Game',()=>openSaves('load')],['Options',()=>openOptions()],['Toggle Fullscreen',()=>toggleFS()],['Quit to Title',()=>{autoSave();location.reload()}]].forEach(([n,f])=>{const b=el('button','btn',n);b.onclick=()=>{SND.play('ui');f()};col.appendChild(b)});
 B.appendChild(col);B.appendChild(el('div','dim',`<div class="sep"></div>Playtime ${fmtTime(G.playtime)} · ${DIFF[G.diff].n} · Autosaves every 30 seconds`))})}
function fmtTime(s){s=Math.floor(s);return `${Math.floor(s/3600)}h ${Math.floor(s/60)%60}m`}
const SLOTS=['auto1','auto2','auto3','quick','s1','s2','s3','s4','s5'];
function slotMeta(s){try{const m=localStorage.getItem('ehc_meta_'+s);return m?JSON.parse(m):null}catch(e){return null}}
function openSaves(mode){openPanel(mode==='save'?'Save Game':'Load Game','',(B)=>{B.style.minWidth='min(560px,92vw)';const draw=()=>{B.innerHTML='';SLOTS.forEach(s=>{if(mode==='save'&&s.startsWith('auto'))return;const m=slotMeta(s);
  const d=el('div','qitem',`<div class="qt">${s.startsWith('auto')?'Autosave '+s.slice(4):s==='quick'?'Quicksave':'Slot '+s.slice(1)}</div><div class="desc">${m?`${esc(m.name)} · Level ${m.lvl} · ${esc(m.area)} · ${new Date(m.date).toLocaleString()}`:'<span class="dim">Empty</span>'}</div>`);d.tabIndex=0;
  d.onclick=()=>{SND.play('ui');if(mode==='save'){saveGame(s);UI.toast('Game saved.');draw()}else if(m){closePanels();loadGame(s)}};B.appendChild(d)});
  const row=el('div','row');row.style.marginTop='10px';if(mode==='save'&&G){const b=el('button','btn sm','Export save file');b.onclick=()=>exportSave();row.appendChild(b)}const bi=el('button','btn sm','Import save file');bi.onclick=()=>importSave();row.appendChild(bi);B.appendChild(row)};draw()})}
function openOptions(){openPanel('Options','',(B)=>{B.style.minWidth='min(520px,92vw)';const draw=()=>{B.innerHTML='';
 [['master','Master volume'],['music','Music'],['sfx','Effects']].forEach(([k,n])=>{const r=el('div','attrRow',`<span class="nm" style="width:130px">${n}</span>`);const i=el('input');i.type='range';i.min=0;i.max=1;i.step=.05;i.value=OPT.vol[k];i.style.flex=1;i.oninput=()=>{OPT.vol[k]=+i.value;SND.vol=OPT.vol;SND.applyVol();saveOpt()};r.appendChild(i);B.appendChild(r)});
 const tog=(n,get,set)=>{const r=el('div','attrRow',`<span class="nm" style="width:220px">${n}</span>`);const b=el('div','ch'+(get()?' on':''),get()?'On':'Off');b.tabIndex=0;b.onclick=()=>{set(!get());saveOpt();draw()};r.appendChild(b);B.appendChild(r)};
 tog('Auto-pause when combat starts',()=>OPT.autopause.combat,v=>OPT.autopause.combat=v);tog('Auto-pause when an ally falls',()=>OPT.autopause.fall,v=>OPT.autopause.fall=v);
 tog('Camera follows party',()=>OPT.follow,v=>{OPT.follow=v;CAM.follow=v});tog('Tutorial hints',()=>OPT.hints,v=>OPT.hints=v);tog('Start in fullscreen',()=>OPT.fs,v=>OPT.fs=v);
 tog('Reduced resolution (faster)',()=>OPT.qual<1,v=>{OPT.qual=v?.7:1;R.qual=OPT.qual;R.resize()});
 if(G){const r=el('div','attrRow','<span class="nm" style="width:130px">Difficulty</span>');const ch=el('div','choice');Object.keys(DIFF).forEach(k=>{const b=el('div','ch'+(G.diff===k?' on':''),DIFF[k].n);b.tabIndex=0;b.onclick=()=>{G.diff=k;draw()};ch.appendChild(b)});r.appendChild(ch);B.appendChild(r)}
 B.appendChild(el('div','dim',`<div class="sep"></div>Controls — Mouse: click move/attack, drag select, right-click cancel, wheel zoom. Keys: Space pause, 1–5 select, Q–U abilities, I/C/J/M panels, WASD pan, F5/F9 quicksave/load.<br>Touch: tap, pinch, drag; two-finger tap pauses; long-press ground selects all.<br>Gamepad: L-stick move, R-stick cursor, A act, B back, X pause, Y ability, LB/RB character, LT/RT or D-pad ←/→ choose ability, D-pad ↑ potion, ↓ select all, Start menu, Back inventory.`))};draw()})}
function toggleFS(){const d=document;if(!d.fullscreenElement&&!d.webkitFullscreenElement){goFS()}else{(d.exitFullscreen||d.webkitExitFullscreen).call(d)}}
function goFS(){const e=document.documentElement;const f=e.requestFullscreen||e.webkitRequestFullscreen;if(f){try{const p=f.call(e,{navigationUI:'hide'});if(p&&p.then)p.then(()=>{try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>{})}catch(e){}}}
function openLoot(o){const items=o.items||[];openPanel(o.label||'Loot','',(B)=>{B.style.minWidth='min(480px,92vw)';const draw=()=>{B.innerHTML='';if(o.gold)B.appendChild(el('div','gold',`${o.gold} gold`));
  items.forEach((it,i)=>{const d=el('div','mi',`<img src="${itemIcon(it)}"><span class="t${it.t}n">${esc(itemName(it))}${it.q>1?' ×'+it.q:''}</span><span class="pr">Take</span>`);d.tabIndex=0;d.onmouseenter=(e)=>tip(e,`<b>${esc(itemName(it))}</b><br>${itemDesc(it)}`);d.onmouseleave=untip;
   d.onclick=()=>{untip();items.splice(i,1);give(it,true);pickupHooks(it);draw();if(!items.length&&!o.gold)done()};B.appendChild(d)});
  if(!items.length&&!o.gold)B.appendChild(el('div','dim','Empty.'));const b=el('button','btn','Take all');b.style.marginTop='10px';b.onclick=()=>{untip();items.splice(0).forEach(it=>{give(it,true);pickupHooks(it)});if(o.gold){gold(o.gold);o.gold=0}done()};B.appendChild(b)};
  const done=()=>{o.items=[];o.gold=0;if(o.k==='loot'){W.objs=W.objs.filter(x=>x!==o);const st=areaState();if(st.drops)st.drops=st.drops.filter(d=>d.id!==o.dropId)}else{o.opened=true;areaState().looted[o.id]=1}SND.play('coin');closePanels()};draw();SND.play('open')})}
function pickupHooks(it){UI.toast('Took '+itemName(it));if(it.qid==='notes'&&G.quests.tamsin)qSet('tamsin',1);if(it.qid==='hammer'&&G.quests.hammer)qSet('hammer',1);if(it.qid==='hammer'&&!G.quests.hammer){qStart('hammer');qSet('hammer',1)}
 if(it.qid==='kingcrown'&&G.quests.hesk)qSet('hesk',1);if(it.qid==='wolfpelt'&&G.quests.wolves)qSet('wolves',1);if(it.qid==='ledger')UI.toast('Merrow\'s ledger — this could change things.')}
/* shops */
const SHOPS={garran:{n:'Garran\'s Smithy',kinds:['weapon','armor','offhand']},wenna:{n:'Wenna\'s Remedies',kinds:['use','trinket']},dusk:{n:'Company Stores',kinds:['use','weapon','armor']}};
function shopStock(id){G.shops=G.shops||{};const lv=hero().lvl;let s=G.shops[id];if(!s||s.lvl!==lv||s.rest!==G.restCount){const st=[];const want=SHOPS[id].kinds;let guard=0;
  if(want.includes('use')){st.push(mkItem('draught',0,[],{q:5}),mkItem('greater',0,[],{q:lv>3?3:1}),mkItem('firebomb',0,[],{q:3}),mkItem('campkit',0,[],{q:3}),mkItem('swift',0,[],{q:2}));if(lv>4)st.push(mkItem('elixir',0,[],{q:1}))}
  while(st.length<14&&guard++<200){const it=randomLoot(lv+1,10);if(want.includes(ibase(it).s)&&ibase(it).s!=='use')st.push(it)}s=G.shops[id]={lvl:lv,rest:G.restCount,stock:st}}return s.stock}
function priceBuy(it){return Math.max(1,Math.round(itemValue(it)*(F('garranDiscount')?.85:1.1)))}
function priceSell(it){return Math.max(1,Math.round(itemValue(it)*.3))}
UI.shop=function(id){const stock=shopStock(id);openPanel(SHOPS[id].n,'inv',(B)=>{const draw=()=>{B.innerHTML='';B.appendChild(el('div','gold',`Your gold: ${G.gold}`));const g=el('div','merch');const L=el('div',null,'<h3>For sale</h3>'),Rr=el('div',null,'<h3>Your goods</h3>');g.appendChild(L);g.appendChild(Rr);B.appendChild(g);
  stock.forEach((it,i)=>{const p=priceBuy(it);const one=it.q>1?mkItem(it.b,0,[],{q:1}):it;const d=el('div','mi',`<img src="${itemIcon(it)}"><span class="t${it.t}n">${esc(itemName(it))}${it.q>1?' ×'+it.q:''}</span><span class="pr">${p}g</span>`);d.tabIndex=0;
   d.onmouseenter=(e)=>tip(e,`<b>${esc(itemName(it))}</b><br>${itemDesc(it)}`);d.onmouseleave=untip;d.onclick=()=>{if(G.gold<p){UI.toast('Not enough gold');return}G.gold-=p;SND.play('coin');if(it.q>1){it.q--;give(mkItem(it.b,0,[],{q:1}),true)}else{stock.splice(i,1);give(it,true)}draw()};L.appendChild(d)});
  G.inv.filter(it=>ibase(it).s!=='quest'&&!(it.u&&UNIQUE[it.u].nodrop)).forEach(it=>{const p=priceSell(it);const d=el('div','mi',`<img src="${itemIcon(it)}"><span class="t${it.t}n">${esc(itemName(it))}${it.q>1?' ×'+it.q:''}</span><span class="pr">sell ${p}g</span>`);d.tabIndex=0;
   d.onmouseenter=(e)=>tip(e,`<b>${esc(itemName(it))}</b><br>${itemDesc(it)}`);d.onmouseleave=untip;d.onclick=()=>{untip();G.gold+=p;SND.play('coin');if(it.q>1){it.q--}else G.inv.splice(G.inv.indexOf(it),1);draw()};Rr.appendChild(d)})};draw()})};
UI.partyPanel=function(){openPanel('Your Company','',(B)=>{B.style.minWidth='min(520px,92vw)';const draw=()=>{B.innerHTML='<div class="desc">Up to five may travel together. The rest wait at the Tallow Candle.</div><div class="sep"></div>';
 G.roster.forEach(id=>{const c=CH[id];const inP=G.party.includes(id);const d=el('div','mi',`<img src="${portrait(c.look,120,150)}" style="width:44px;height:55px"><span>${esc(c.name)} <span class="dim">· ${CLASSES[c.cls].n} ${c.lvl}</span></span><span class="pr">${c.isHero?'Leader':inP?'Travelling':'Waiting'}</span>`);d.tabIndex=0;
  d.onclick=()=>{if(c.isHero)return;if(inP){G.party=G.party.filter(x=>x!==id);W.party=W.party.filter(x=>x!==c);W.actors=W.actors.filter(x=>x!==c)}else{if(G.party.length>=5){UI.toast('Your company is full');return}G.party.push(id);spawnPartyMember(c)}UI.dirty=1;draw()};B.appendChild(d)})};draw()})};
/* ---- world map ---- */
function openWorldMap(){if(inCombatNow()){UI.toast('You cannot travel during combat');return}openPanel('The Ashen Reach','',(B,P)=>{P.id='wm';B.style.padding='0';const cv=el('canvas');cv.id='wmc';B.appendChild(cv);
 const nodes=[];requestAnimationFrame(()=>{const w=cv.clientWidth,h=cv.clientHeight;const dpr=Math.min(2,devicePixelRatio||1);cv.width=w*dpr;cv.height=h*dpr;const c=cv.getContext('2d');c.scale(dpr,dpr);paintWorldMap(c,w,h,nodes);
  const btns=el('div');btns.style.cssText='position:absolute;inset:0;pointer-events:none';B.style.position='relative';B.appendChild(btns);
  nodes.forEach(n=>{const b=el('button','btn sm',esc(n.name));b.style.cssText=`position:absolute;left:${n.x}px;top:${n.y+16}px;transform:translateX(-50%);pointer-events:auto;font-size:12px;padding:4px 8px;${n.cur?'border-color:#fff;color:#fff':''}`;b.onclick=()=>{SND.play('ui');closePanels();if(n.id!==G.area||n.id==='stair')travel(n.id)};btns.appendChild(b)})})})}
function paintWorldMap(c,w,h,nodes){const r=RNG(77);const g=c.createRadialGradient(w/2,h/2,50,w/2,h/2,w*.7);g.addColorStop(0,'#d8c49a');g.addColorStop(1,'#8a7048');c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let i=0;i<300;i++)dab(c,r.range(0,w),r.range(0,h),r.range(10,50),r.range(5,25),r.pick(['#6a5030','#e8d8b0','#9a8058']),.06);
 c.globalAlpha=1;c.strokeStyle='#4a6a8a';c.lineWidth=5;c.globalAlpha=.6;c.beginPath();c.moveTo(0,h*.72);c.bezierCurveTo(w*.3,h*.65,w*.4,h*.9,w*.7,h*.8);c.bezierCurveTo(w*.85,h*.75,w*.9,h*.9,w,h*.85);c.stroke();c.globalAlpha=1;
 // mountain
 for(let i=0;i<26;i++){const x=w*(.45+r.range(-.25,.3)),y=h*(.05+r.range(0,.35)),s=r.range(20,55);c.fillStyle='#6a5a48';c.beginPath();c.moveTo(x-s,y+s*.8);c.lineTo(x,y-s*.4);c.lineTo(x+s,y+s*.8);c.fill();c.fillStyle='#4a3e30';c.beginPath();c.moveTo(x,y-s*.4);c.lineTo(x+s,y+s*.8);c.lineTo(x+s*.2,y+s*.8);c.fill();c.fillStyle='#e8e0d0';c.beginPath();c.moveTo(x-s*.25,y);c.lineTo(x,y-s*.4);c.lineTo(x+s*.25,y);c.fill()}
 c.font='italic 22px Georgia';c.fillStyle='#3a2a1a';c.textAlign='center';c.fillText('Mount Corrow',w*.55,h*.06+10);
 // forest
 for(let i=0;i<70;i++){const x=w*(.18+r.range(-.14,.12)),y=h*(.4+r.range(-.15,.15));c.fillStyle=r.pick(['#3a5a2a','#2a4a22','#4a6a32']);c.beginPath();c.arc(x,y,r.range(5,10),0,7);c.fill()}
 for(let i=0;i<30;i++){const x=w*(.82+r.range(-.08,.08)),y=h*(.72+r.range(-.08,.08));c.fillStyle='#6a6a50';c.beginPath();c.ellipse(x,y,r.range(6,12),r.range(3,6),0,Math.PI,0);c.fill()}
 // roads
 const P=id=>({x:AREAS[id].wm[0]*w,y:AREAS[id].wm[1]*h});const ro=[['road','thornwick'],['thornwick','gloamwood'],['thornwick','chapel'],['thornwick','mine'],['thornwick','barrow'],['mine','throne'],['thornwick','stair']];
 c.strokeStyle='#5a3a1a';c.lineWidth=2;c.setLineDash([6,5]);ro.forEach(([a,b])=>{if(!WMAP[a].open()||!WMAP[b].open())return;const A=P(a),Bb=P(b);c.beginPath();c.moveTo(A.x,A.y);c.quadraticCurveTo((A.x+Bb.x)/2+20,(A.y+Bb.y)/2-20,Bb.x,Bb.y);c.stroke()});c.setLineDash([]);
 Object.keys(WMAP).forEach(id=>{if(!WMAP[id].open())return;const p=P(id);const cur=id===G.area;c.fillStyle=cur?'#a02818':'#3a2a1a';c.beginPath();c.arc(p.x,p.y,cur?9:7,0,7);c.fill();c.strokeStyle='#e8d8b0';c.lineWidth=2;c.stroke();
  nodes.push({id,x:p.x,y:p.y,name:WMAP[id].n+(id==='stair'&&G.stair?` (best ${G.stair.best})`:''),cur})});
 // compass
 c.save();c.translate(w-60,h-60);c.strokeStyle='#3a2a1a';c.lineWidth=1.5;c.beginPath();c.arc(0,0,30,0,7);c.stroke();c.fillStyle='#3a2a1a';c.beginPath();c.moveTo(0,-34);c.lineTo(6,0);c.lineTo(0,34);c.lineTo(-6,0);c.fill();c.font='12px Georgia';c.fillText('N',0,-38);c.restore();
 const vg=c.createRadialGradient(w/2,h/2,w*.3,w/2,h/2,w*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(40,20,0,.5)');c.fillStyle=vg;c.fillRect(0,0,w,h)}
/* ---- title & creation ---- */
let TITLE={cv:null,parts:[]};
function showTitle(){W.mode='title';const T=$('#title');T.classList.remove('hidden');$('#hud').classList.add('hidden');SND.setMood('title');
 TITLE.cv=mkCanvas(1600,900);paintScene(TITLE.cv,'crown',3);
 const anyS=SLOTS.map(s=>({s,m:slotMeta(s)})).filter(x=>x.m).sort((a,b)=>b.m.date-a.m.date)[0];
 T.innerHTML=`<div class="logo"><small>A tale of the Ashen Reach</small>Embers of the<br>Hollow Crown</div><div class="rule"></div><div class="menu"></div><div class="ver">v1.0 · ${isTouch?'Touch':'Mouse & keyboard'} · Gamepad supported</div>`;const M=T.querySelector('.menu');
 const add=(n,f)=>{const b=el('button','btn',n);b.onclick=()=>{SND.init();SND.play('ui');if(OPT.fs)goFS();f()};M.appendChild(b)};
 if(anyS)add('Continue',()=>{T.classList.add('hidden');loadGame(anyS.s)});add('New Game',()=>{T.classList.add('hidden');openCreation()});add('Load Game',()=>openSaves('load'));add('Options',()=>openOptions());add('Fullscreen',()=>toggleFS());GP.focusReset()}
function openCreation(){W.mode='create';const S={name:'',people:'ashborn',bg:'soldier',cls:'warden',diff:'normal',attrs:{bra:10,fin:10,vig:10,wit:10,ins:10,ner:10},pool:6,look:{k:'human',skin:'#c89878',hair:'#3a2414',hs:'short',fem:0,beard:null,seed:rint(1,9999)}};
 const skins=['#f0d0b8','#d8a888','#c08a6a','#8a5a40','#5a3a28'],hairs=['#1a1210','#3a2414','#6a3a1a','#a05a2a','#c8b080','#8a8278','#d8d0c8'],hss=['short','long','braid','topknot','shaved','bald'];
 openPanel('Create Your Character','cc',(B,P)=>{P.querySelector('.x').style.display='none';const draw=()=>{B.innerHTML='';const g=el('div','ccgrid');const L=el('div'),Rr=el('div');g.appendChild(L);g.appendChild(Rr);B.appendChild(g);
  const look=Object.assign({},S.look,{ears:S.people==='vael'?1:0,cloth:CLASSES[S.cls].col,armor:CLASSES[S.cls].gear[2],bgc:shade(CLASSES[S.cls].col,-.3),eyes:S.people==='vael'?'#b8c8d8':'#4a6a8a'});
  L.innerHTML=`<img src="${portrait(look,240,300)}" style="width:100%;max-width:240px;border:2px solid #8a6634;display:block;margin:0 auto">`;
  const sw=(lab,arr,key,isCol)=>{const r=el('div','',`<h3>${lab}</h3>`);const ch=el('div','choice');arr.forEach(v=>{const b=el('div','ch'+(S.look[key]===v?' on':''),isCol?'':v);if(isCol){b.style.cssText=`background:${v};width:30px;height:30px;padding:0`}b.tabIndex=0;b.onclick=()=>{S.look[key]=v;draw()};ch.appendChild(b)});r.appendChild(ch);L.appendChild(r)};
  sw('Skin',skins,'skin',1);sw('Hair',hairs,'hair',1);sw('Hair style',hss,'hs');
  const fx=el('div','',`<h3>Features</h3>`);const fc=el('div','choice');[['Softer',()=>S.look.fem=1,()=>S.look.fem],['Harder',()=>S.look.fem=0,()=>!S.look.fem],['No beard',()=>S.look.beard=null,()=>!S.look.beard],['Beard',()=>S.look.beard='short',()=>S.look.beard==='short'],['Long beard',()=>S.look.beard='long',()=>S.look.beard==='long'],['Scar',()=>S.look.scar=!S.look.scar,()=>S.look.scar],['Reroll face',()=>S.look.seed=rint(1,9999),()=>0]].forEach(([n,f,on])=>{const b=el('div','ch'+(on()?' on':''),n);b.tabIndex=0;b.onclick=()=>{f();draw()};fc.appendChild(b)});fx.appendChild(fc);L.appendChild(fx);
  const nm=el('div','',`<h3>Name</h3>`);const inp=el('input','txt');inp.value=S.name;inp.placeholder='Your name';inp.maxLength=18;inp.oninput=()=>{S.name=inp.value};nm.appendChild(inp);Rr.appendChild(nm);
  const grp=(lab,obj,key,extra)=>{const r=el('div','',`<h3>${lab}</h3>`);const ch=el('div','choice');Object.keys(obj).forEach(k=>{const b=el('div','ch'+(S[key]===k?' on':''),obj[k].n);b.tabIndex=0;b.onclick=()=>{S[key]=k;draw()};ch.appendChild(b)});r.appendChild(ch);const o=obj[S[key]];r.appendChild(el('div','desc',`${o.d}${o.perk?` <span class="gold">${o.perk}.</span>`:''}${extra?extra(S[key]):''}`));Rr.appendChild(r)};
  grp('People',PEOPLES,'people',k=>` <span class="good">${Object.entries(PEOPLES[k].mods).map(([a,v])=>`+${v} ${ATTR_N[a]}`).join(', ')}</span>`);
  grp('Class',CLASSES,'cls',k=>`<br><span class="dim">Role: ${CLASSES[k].role}. Starts with: ${Object.values(ABIL).filter(a=>a.cls===k&&a.lvl===1).map(a=>a.n).join(', ')}. Key attributes: ${CLASSES[k].key.map(a=>ATTR_N[a]).join(', ')}.</span>`);
  grp('Background',BACKGROUNDS,'bg');
  const at=el('div','',`<h3>Attributes <span class="${S.pool?'good':'dim'}">(${S.pool} points left)</span></h3>`);ATTRS.forEach(k=>{const pm=PEOPLES[S.people].mods[k]||0;const r=el('div','attrRow');const m=el('button','btn pm','−'),p=el('button','btn pm','+');
   m.onclick=()=>{if(S.attrs[k]>7){S.attrs[k]--;S.pool++;draw()}};p.onclick=()=>{if(S.pool>0&&S.attrs[k]<17){S.attrs[k]++;S.pool--;draw()}};r.appendChild(el('span','nm',ATTR_N[k]));r.appendChild(m);r.appendChild(el('span','v',S.attrs[k]+pm));r.appendChild(p);r.appendChild(el('span','ds',ATTR_D[k]));at.appendChild(r)});Rr.appendChild(at);
  const df=el('div','',`<h3>Difficulty</h3>`);const dc=el('div','choice');Object.keys(DIFF).forEach(k=>{const b=el('div','ch'+(S.diff===k?' on':''),DIFF[k].n);b.tabIndex=0;b.onclick=()=>{S.diff=k;draw()};dc.appendChild(b)});df.appendChild(dc);Rr.appendChild(df);
  const go=el('button','btn','Begin the Journey');go.style.cssText='margin-top:16px;width:100%;font-size:18px;padding:12px';go.onclick=()=>{if(!S.name.trim())S.name=pick(['Aldric','Seren','Mira','Rowan','Kestrel','Tamar','Emry','Liesl']);
   const attrs={};ATTRS.forEach(k=>attrs[k]=S.attrs[k]+(PEOPLES[S.people].mods[k]||0));const lk=Object.assign({},look,{scale:S.people==='hearthkin'?.86:1,cloak:shade(CLASSES[S.cls].col,-.35)});closePanels(true);newGame({name:S.name.trim(),people:S.people,bg:S.bg,cls:S.cls,attrs,look:lk,diff:S.diff})};Rr.appendChild(go);
  const back=el('button','btn sm','Back to title');back.style.marginTop='8px';back.onclick=()=>{closePanels(true);showTitle()};Rr.appendChild(back)};draw()})}
/* ---- pointer input ---- */
const PT={ptrs:new Map(),drag:false,box:null,pinch:null,lp:null,down:null,twoTap:0};
function pickAt(sx,sy){const z=CAM.z;let best=null,bd=1e9;for(const a of W.actors){if(a.dead||a.summon&&a.team==='party')continue;if(a.team!=='party'&&!W.explored[Math.floor(a.y)*W.map.w+Math.floor(a.x)])continue;const p=worldToScreen(a.x,a.y);const s=(a.look&&a.look.scale||1)*z;
  const dx=sx-p.x/R.dpr,dy=sy-(p.y/R.dpr-24*s);const d=Math.hypot(dx,dy*.7);const rr=26*s;if(d<rr&&d<bd){bd=d;best=a}}
 for(const o of W.objs){if(o.hidden)continue;const p=worldToScreen(o.x,o.y);const d=Math.hypot(sx-p.x/R.dpr,sy-(p.y/R.dpr-14*z));if(d<24*z&&d<bd-6){bd=d;best=o}}return best}
function initInput(){const cv=$('#cv');cv.addEventListener('contextmenu',e=>e.preventDefault());
 cv.addEventListener('pointerdown',e=>{SND.init();if(W.mode!=='play'||!G)return;cv.setPointerCapture(e.pointerId);PT.ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,btn:e.button,type:e.pointerType});
  if(PT.ptrs.size===2){const [a,b]=[...PT.ptrs.values()];PT.pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z:CAM.z,mx:(a.x+b.x)/2,my:(a.y+b.y)/2,t:Date.now(),moved:false};clearTimeout(PT.lp);PT.drag=true;return}
  PT.drag=false;PT.down={x:e.clientX,y:e.clientY,btn:e.button,type:e.pointerType,t:Date.now()};
  if(e.pointerType!=='mouse'){clearTimeout(PT.lp);PT.lp=setTimeout(()=>{if(!PT.drag&&PT.ptrs.size===1){selectAll();UI.toast('All selected');PT.drag=true;PT.lpFired=true}},520)}});
 cv.addEventListener('pointermove',e=>{if(!G||!W.map)return;const pp=PT.ptrs.get(e.pointerId);
  if(e.pointerType==='mouse'&&W.mode==='play'){const h=pickAt(e.clientX,e.clientY);UI.hover=h;UI.cursorW=screenToWorld(e.clientX,e.clientY);cv.style.cursor=UI.targeting?'crosshair':h&&h.team==='enemy'?'crosshair':h&&(h.team==='neutral'||h.k)?'pointer':'default'}
  if(!pp)return;const dx=e.clientX-pp.x,dy=e.clientY-pp.y;pp.x=e.clientX;pp.y=e.clientY;
  if(PT.pinch&&PT.ptrs.size>=2){const [a,b]=[...PT.ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);CAM.tz=CAM.z=clamp(PT.pinch.z*d/PT.pinch.d,.45,2.2);const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;CAM.x-=(mx-PT.pinch.mx)/CAM.z;CAM.y-=(my-PT.pinch.my)/CAM.z;PT.pinch.mx=mx;PT.pinch.my=my;if(Math.abs(d-PT.pinch.d)>12||Math.hypot(mx-PT.pinch.mx,my-PT.pinch.my)>8)PT.pinch.moved=true;CAM.follow=false;return}
  const tot=Math.hypot(e.clientX-pp.sx,e.clientY-pp.sy);if(tot>10&&!PT.drag){PT.drag=true;clearTimeout(PT.lp);if(pp.type==='mouse'&&pp.btn===0&&!UI.targeting)PT.box={x0:pp.sx,y0:pp.sy}}
  if(PT.drag){if(PT.box){PT.box.x1=e.clientX;PT.box.y1=e.clientY;drawBox()}else{CAM.x-=dx/CAM.z;CAM.y-=dy/CAM.z;CAM.follow=false}}});
 const up=e=>{const pp=PT.ptrs.get(e.pointerId);PT.ptrs.delete(e.pointerId);clearTimeout(PT.lp);if(!pp)return;
  if(PT.pinch){if(PT.ptrs.size===0){if(!PT.pinch.moved&&Date.now()-PT.pinch.t<300){setPause(!W.paused)}PT.pinch=null}return}
  if(PT.lpFired){PT.lpFired=false;return}
  if(PT.box){const b=PT.box;PT.box=null;drawBox(true);const x0=Math.min(b.x0,b.x1),x1=Math.max(b.x0,b.x1),y0=Math.min(b.y0,b.y1),y1=Math.max(b.y0,b.y1);let any=false;
   W.party.forEach(a=>{const p=worldToScreen(a.x,a.y);const sx=p.x/R.dpr,sy=p.y/R.dpr-20;const inside=sx>=x0&&sx<=x1&&sy>=y0-20&&sy<=y1+20;if(!e.shiftKey)a.sel=inside&&!a.fallen;else if(inside)a.sel=true;if(inside)any=true});UI.dirty=1;PT.drag=false;return}
  if(!PT.drag&&W.mode==='play'){if(pp.btn===2){if(UI.targeting){UI.targeting=null;UI.refresh()}else worldClick(e.clientX,e.clientY,false,true)}else worldClick(e.clientX,e.clientY,e.shiftKey)}PT.drag=false};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>{PT.ptrs.delete(e.pointerId);PT.pinch=null;PT.box=null;drawBox(true)});
 cv.addEventListener('wheel',e=>{e.preventDefault();if(W.mode!=='play')return;const k=Math.exp(-e.deltaY*.0012);CAM.tz=clamp(CAM.tz*k,.45,2.2)},{passive:false});
 addEventListener('keydown',onKey);addEventListener('keyup',e=>KEYS.delete(e.key.toLowerCase()))}
let boxEl=null;function drawBox(clear){if(!boxEl){boxEl=el('div');boxEl.style.cssText='position:fixed;border:1px solid #9fe070;background:#9fe07022;pointer-events:none;z-index:15';document.body.appendChild(boxEl)}
 if(clear||!PT.box){boxEl.style.display='none';return}const b=PT.box;boxEl.style.display='block';boxEl.style.left=Math.min(b.x0,b.x1)+'px';boxEl.style.top=Math.min(b.y0,b.y1)+'px';boxEl.style.width=Math.abs(b.x1-b.x0)+'px';boxEl.style.height=Math.abs(b.y1-b.y0)+'px'}
function worldClick(sx,sy,shift,right){const w=screenToWorld(sx,sy);const picked=pickAt(sx,sy);UI.cursorW=w;
 if(UI.targeting){resolveTarget(w,picked);UI.refresh();return}
 const sel=W.party.filter(a=>a.sel&&!a.fallen);
 if(picked&&picked.team==='party'&&!picked.summon){if(shift)picked.sel=!picked.sel;else W.party.forEach(a=>a.sel=a===picked);UI.dirty=1;SND.play('ui');return}
 if(!sel.length){W.party.forEach(a=>a.sel=!a.fallen);UI.dirty=1;return worldClick(sx,sy,shift,right)}
 if(picked&&picked.team==='enemy'&&!picked.dead){sel.forEach(a=>orderAttack(a,picked));SND.play('ui');CAM.follow=OPT.follow;return}
 if(picked&&(picked.team==='neutral'||picked.k)){const L=sel[0];orderInteract(L,picked);sel.slice(1).forEach((a,i)=>orderMove(a,picked.x+rnd(-1.5,1.5),picked.y+rnd(-1.5,1.5)));CAM.follow=OPT.follow;return}
 if(!walk(W.map,Math.floor(w.x),Math.floor(w.y))&&!nearestWalk(W.map,w.x,w.y,2))return;groupMove(sel,w.x,w.y);CAM.follow=OPT.follow;if(!CAM.followA||!sel.includes(CAM.followA))CAM.followA=sel[0]}
const KEYS=new Set();
function onKey(e){const k=e.key.toLowerCase();SND.init();if(document.activeElement&&document.activeElement.tagName==='INPUT')return;KEYS.add(k);
 if(k==='escape'){if(UI.targeting){UI.targeting=null;return}if(document.querySelector('.panelwrap')&&W.mode!=='create'){closePanels();return}if(W.mode==='play')openMenu();return}
 if(W.mode==='dlg'&&/^[1-9]$/.test(k)){const host=!$('#dlg').classList.contains('hidden')?$('#dlgOpts'):$('#storyOpts');const b=host.querySelectorAll('.opt')[+k-1];if(b)b.click();return}
 if(W.mode!=='play')return;if(k===' '){e.preventDefault();setPause(!W.paused);return}
 if(/^[1-5]$/.test(k)){const a=W.party[+k-1];if(a){if(e.shiftKey)a.sel=!a.sel;else W.party.forEach(p=>p.sel=p===a);UI.dirty=1}return}
 const ai='qwertyu'.indexOf(k);if(ai>=0&&!e.ctrlKey){const c=UI.abChar();if(c){const id=knownAbils(c)[ai];if(id)beginAbility(c,id)}return}
 if(k==='a'&&e.ctrlKey){e.preventDefault();selectAll();return}
 if(k==='i')openInventory();if(k==='c')openCharacter();if(k==='j')openJournal();if(k==='m')openWorldMap();if(k==='f')CAM.follow=true;if(k==='h'){const c=UI.abChar();if(c)quickPotion(c)}
 if(k==='f5'){e.preventDefault();saveGame('quick');UI.toast('Quicksaved')}if(k==='f9'){e.preventDefault();if(slotMeta('quick'))loadGame('quick')}
 if(k==='+'||k==='=')CAM.tz=clamp(CAM.tz*1.15,.45,2.2);if(k==='-')CAM.tz=clamp(CAM.tz/1.15,.45,2.2)}
/* ---- gamepad ---- */
const GP={active:false,prev:[],idx:null,cursorOn:false,cx:0,cy:0,moveT:0,repT:0,focus:null,
 focusReset(){this.focus=null;document.querySelectorAll('.gpf').forEach(e=>e.classList.remove('gpf'));if(this.active)setTimeout(()=>this.nav(0,0),30)},
 layer(){if(!$('#story').classList.contains('hidden'))return $('#story');if(!$('#dlg').classList.contains('hidden'))return $('#dlg');const ws=document.querySelectorAll('.panelwrap');if(ws.length)return ws[ws.length-1];if(!$('#title').classList.contains('hidden'))return $('#title');return null},
 items(L){return [...L.querySelectorAll('button:not([disabled]),.opt,.ch,.cell,.slot,.tab,.mi,.qitem,input,.chartabs img,.abrow')].filter(e=>e.offsetParent!==null)},
 nav(dx,dy){const L=this.layer();if(!L)return;const it=this.items(L);if(!it.length)return;let cur=this.focus&&it.includes(this.focus)?this.focus:null;
  if(!cur||(!dx&&!dy)){cur=cur||it.find(e=>e.classList.contains('opt'))||it[0];this.set(cur);return}const r0=cur.getBoundingClientRect(),c0={x:r0.left+r0.width/2,y:r0.top+r0.height/2};let best=null,bs=1e9;
  for(const e of it){if(e===cur)continue;const r=e.getBoundingClientRect(),c={x:r.left+r.width/2,y:r.top+r.height/2};const vx=c.x-c0.x,vy=c.y-c0.y;const along=vx*dx+vy*dy;if(along<=2)continue;const perp=Math.abs(vx*dy-vy*dx);const s=along+perp*2.2;if(s<bs){bs=s;best=e}}
  if(best)this.set(best)},
 set(e){document.querySelectorAll('.gpf').forEach(x=>x.classList.remove('gpf'));this.focus=e;e.classList.add('gpf');e.scrollIntoView({block:'nearest'});if(e.tagName==='INPUT'&&e.type==='text')e.focus()},
 poll(dt){const pads=navigator.getGamepads?navigator.getGamepads():[];let p=null;for(const g of pads)if(g&&g.connected){p=g;break}if(!p){if(this.active){this.active=false;$('#gpCursor').style.display='none';$('#gpHint').classList.add('hidden')}return}
  const b=p.buttons.map(x=>x.pressed||x.value>.5),pr=(i)=>b[i]&&!this.prev[i];const ax=p.axes;const dz=v=>Math.abs(v)<.22?0:v;
  const lx=dz(ax[0]||0),ly=dz(ax[1]||0),rx=dz(ax[2]||0),ry=dz(ax[3]||0);if(b.some(x=>x)||lx||ly||rx||ry){if(!this.active){this.active=true;UI.toast('Gamepad connected');UI.dirty=1;this.focusReset()}SND.init()}
  if(!this.active){this.prev=b;return}const L=this.layer();
  if(L){// menu nav
   this.repT-=dt;let dx=0,dy=0;if(b[14]||lx<-.5)dx=-1;else if(b[15]||lx>.5)dx=1;else if(b[12]||ly<-.5)dy=-1;else if(b[13]||ly>.5)dy=1;
   if((dx||dy)&&this.repT<=0){this.nav(dx,dy);this.repT=this.repT<-.1?.28:.16;this.repT=.2}else if(!dx&&!dy)this.repT=0;
   if(pr(0)&&this.focus){this.focus.click();setTimeout(()=>{if(this.focus&&!document.body.contains(this.focus))this.focusReset();else if(!this.focus)this.focusReset()},40)}
   if(pr(1)){if(L.classList.contains('panelwrap')&&W.mode!=='create')closePanels()}
   if(pr(4)||pr(5)){const tabs=[...L.querySelectorAll('.tab')];const on=tabs.findIndex(t=>t.classList.contains('on'));const n=tabs[(on+(pr(5)?1:-1)+tabs.length)%tabs.length];if(n){n.click();this.focusReset()}}
   const sc=L.querySelector('.pb')||L.querySelector('#dlgText')||L.querySelector('.story');if(sc&&ry)sc.scrollTop+=ry*12;
   if(pr(9)&&L.classList.contains('panelwrap')&&W.mode!=='create')closePanels();if(!this.focus)this.nav(0,0)}
  else if(W.mode==='play'&&G&&W.map){const sel=W.party.filter(a=>a.sel&&!a.fallen);
   if(lx||ly){this.moveT-=dt;if(this.moveT<=0&&sel.length){const L0=sel[0];const vx=lx*TW,vy=ly*TH;const wx=vy/TH+vx/TW,wy=vy/TH-vx/TW;const n=Math.hypot(wx,wy)||1;const tx=L0.x+wx/n*2.2,ty=L0.y+wy/n*2.2;
     if(walk(W.map,Math.floor(tx),Math.floor(ty)))groupMove(sel,tx,ty);else orderMove(L0,tx,ty);W.moveMark=null;this.moveT=.18;CAM.follow=true;CAM.followA=L0}}else this.moveT=0;
   if(rx||ry){this.cursorOn=true;this.cursorT=4;this.cx=clamp((this.cx||innerWidth/2)+rx*dt*600,0,innerWidth);this.cy=clamp((this.cy||innerHeight/2)+ry*dt*600,0,innerHeight);UI.cursorW=screenToWorld(this.cx,this.cy);UI.hover=pickAt(this.cx,this.cy)}
   else if(this.cursorOn){this.cursorT-=dt;if(this.cursorT<=0)this.cursorOn=false}
   const gc=$('#gpCursor');gc.style.display=this.cursorOn?'block':'none';gc.style.left=this.cx+'px';gc.style.top=this.cy+'px';
   if(pr(0)){if(UI.targeting){const w=this.cursorOn?UI.cursorW:null;const pk=this.cursorOn?UI.hover:null;if(w)resolveTarget(w,pk);else{const tg=UI.targeting;UI.targeting=null;autoTargetAbility(tg.c,tg.ab)}}
    else if(this.cursorOn)worldClick(this.cx,this.cy,false);else{const L0=sel[0]||W.party[0];if(L0){let best=null,bd=6;W.actors.forEach(a=>{if(a.dead||a.team==='party')return;const d=dist(a,L0);if(d<bd&&(a.team==='neutral'||(a.team==='enemy'&&W.explored[Math.floor(a.y)*W.map.w+Math.floor(a.x)]))){bd=d;best=a}});
     W.objs.forEach(o=>{if(o.hidden)return;const d=dist(o,L0);if(d<bd){bd=d;best=o}});if(best){if(best.team==='enemy')(sel.length?sel:[L0]).forEach(a=>orderAttack(a,best));else orderInteract(L0,best)}}}}
   if(pr(1)){if(UI.targeting)UI.targeting=null;else this.cursorOn=false}
   if(pr(2))setPause(!W.paused);
   if(pr(4)||pr(5)){const alive=W.party.filter(a=>!a.fallen);const cur=alive.findIndex(a=>a.sel);const n=alive[(cur+(pr(5)?1:-1)+alive.length)%alive.length];if(n){W.party.forEach(a=>a.sel=a===n);CAM.followA=n;CAM.follow=true;this.cursorOn=false;UI.gpAb=0;UI.dirty=1}}
   const c=UI.abChar();if(c){const ks=knownAbils(c);if(pr(14)||pr(6)){UI.gpAb=(UI.gpAb-1+ks.length)%ks.length;UI.dirty=1}if(pr(15)||pr(7)){UI.gpAb=(UI.gpAb+1)%ks.length;UI.dirty=1}if(pr(3)&&ks[UI.gpAb]){const id=ks[UI.gpAb];if(ABIL[id].tgt==='ground'&&this.cursorOn)orderAbility(c,id,null,UI.cursorW);else autoTargetAbility(c,id)}if(pr(12))quickPotion(c)}
   if(pr(13))selectAll();if(pr(9))openMenu();if(pr(8))openInventory();if(pr(11)){CAM.follow=true}if(pr(10))openWorldMap()}
  else if(W.mode==='title'||W.mode==='create'){}
  const H=$('#gpHint');if(W.mode==='play'&&OPT.hints){H.classList.remove('hidden');H.innerHTML=`<span class="btnicon" style="background:#6c6">A</span>act <span class="btnicon" style="background:#c66">B</span>back <span class="btnicon" style="background:#69c">X</span>pause <span class="btnicon" style="background:#cc6">Y</span>ability · LB/RB hero · ◀▶ ability · ▲ potion`}else H.classList.add('hidden');
  this.prev=b}};
addEventListener('gamepadconnected',()=>{GP.active=true;UI.toast&&UI.toast('Gamepad connected');GP.focusReset()});
