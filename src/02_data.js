/* ============ RULES DATA ============ */
const ATTRS=['bra','fin','vig','wit','ins','ner'];
const ATTR_N={bra:'Brawn',fin:'Finesse',vig:'Vigor',wit:'Wit',ins:'Insight',ner:'Nerve'};
const ATTR_D={bra:'+3% damage and healing per point',fin:'Faster recovery between actions, +Reflex',vig:'+5% health per point, +Fortitude',
 wit:'Longer effects and wider areas, +Spirit',ins:'+1 Accuracy per point, sees hidden things',ner:'+1 Guard per point, +Spirit, steady in talk'};
const PEOPLES={
 ashborn:{n:'Ashborn',d:'Hardy folk of the valley, born under smoke and grain. Stubborn, practical, long of memory.',mods:{bra:1,vig:1},perk:'+10% maximum health'},
 vael:{n:'Vael',d:'Tall, silver-eyed remnants of the old mountain kingdom. Most have forgotten what their ancestors built.',mods:{wit:1,ins:1},perk:'+8 Spirit; ears that hear old echoes clearly'},
 hearthkin:{n:'Hearthkin',d:'Short, broad wanderers who carry their homes in songs. Quick hands, quicker tempers.',mods:{fin:1,ner:1},perk:'+8 Fortitude; small and hard to pin down'}};
const BACKGROUNDS={
 soldier:{n:'Soldier',d:'You marched in the River Wars and came home lighter by a few friends.',perk:'+5 Guard'},
 scholar:{n:'Scholar',d:'You copied manuscripts in a cold tower until the words began to talk back.',perk:'+10% ability damage'},
 drifter:{n:'Drifter',d:'Roads, borrowed beds, and a talent for leaving before the bill arrives.',perk:'+15% gold found'},
 faithful:{n:'Faithful',d:'You kept a candle burning at the Lantern Shrines, even when the gods stayed quiet.',perk:'+15% healing received'}};
const CLASSES={
 warden:{n:'Warden',role:'Defender',d:'Shield-bearers who hold the line. Wardens bash, taunt, and protect their companions.',hp:60,hpl:13,acc:28,def:[32,30,20,20],gear:['sword','kite','mail'],key:['bra','vig','ner'],col:'#a07a40'},
 duelist:{n:'Duelist',role:'Striker',d:'Swift blades who dart in, cripple, and vanish. Fragile, deadly, and impossible to pin.',hp:46,hpl:10,acc:34,def:[26,20,30,20],gear:['sword','dagger','leather'],key:['fin','bra','ins'],col:'#8a3a3a'},
 ember:{n:'Ember Adept',role:'Caster',d:'Scholars of fire and frost who shape raw heat into ruin. Powerful, but soft as parchment.',hp:38,hpl:8,acc:30,def:[18,18,24,30],gear:['staff',null,'robe'],key:['wit','bra','ins'],col:'#c25a24'},
 grove:{n:'Grovekeeper',role:'Healer',d:'Keepers of the old green rites. They mend wounds, call thorns, and bind foes in root.',hp:44,hpl:9,acc:28,def:[22,24,22,28],gear:['sceptre',null,'hide'],key:['wit','vig','ner'],col:'#5a8a3a'},
 hexblade:{n:'Hexblade',role:'Bruiser',d:'Oath-breakers who bargain with shadow. They curse, drain, and fight on stolen life.',hp:52,hpl:11,acc:30,def:[26,26,22,26],gear:['axe',null,'brigandine'],key:['bra','vig','wit'],col:'#5a3a7a'},
 bonesinger:{n:'Bonesinger',role:'Support',d:'Singers of dirges who command the bones of the willing dead. They weaken, ward, and summon.',hp:44,hpl:9,acc:28,def:[22,26,20,30],gear:['mace','buckler','leather'],key:['ner','wit','vig'],col:'#9a9a80'}};

const ABIL={};
function A(id,o){o.id=id;ABIL[id]=o}
const sc=(c)=>1+.1*(c.lvl-1);
/* ---- Warden ---- */
A('shieldbash',{n:'Shield Bash',cls:'warden',lvl:1,tgt:'enemy',range:1.7,cast:.3,cd:12,ai:'cc',ic:['shield','#d1a24f'],d:'Slam a foe: 8–14 crush vs Fortitude. On hit, stuns for 2s.',
 run(c,t){const r=dmg(c,t,{min:8,max:14,type:'crush',def:'fort'});if(r.res>=2)buff(t,{id:'stun',n:'Stunned',dur:2,stun:1,bad:1});SND.play('hit')}});
A('roar',{n:'Challenging Roar',cls:'warden',lvl:1,tgt:'self',radius:4,cast:.2,cd:20,ai:'taunt',ic:['mouth','#d86a3a'],d:'Foes within 4m must attack you for 6s. You gain +10 Guard.',
 run(c){foesNear(c,c,4*wr(c)).forEach(e=>buff(e,{id:'taunt',n:'Taunted',dur:6,taunt:c,bad:1}));buff(c,{id:'roar',n:'Defiant',dur:6,mods:{guard:10}});fxRing(c.x,c.y,4,'#ffb060');SND.play('boom',.5)}});
A('bulwark',{n:'Bulwark',cls:'warden',lvl:3,tgt:'self',cast:.2,cd:30,ai:'def',ic:['wall','#9ab0c8'],d:'Brace yourself: +25 Guard and +4 Armor for 10s.',
 run(c){buff(c,{id:'bulwark',n:'Bulwark',dur:10,mods:{guard:25,dr:4}});SND.play('block')}});
A('cleave',{n:'Sweeping Cleave',cls:'warden',lvl:5,tgt:'self',radius:2.2,cast:.4,cd:14,ai:'aoe',ic:['arc','#e0c070'],d:'Strike every adjacent foe for 90% weapon damage.',
 run(c){foesNear(c,c,2.2).forEach(e=>wdmg(c,e,{mult:.9}));fxRing(c.x,c.y,2.2,'#fff0c0');SND.play('swing')}});
A('rally',{n:'Rallying Banner',cls:'warden',lvl:7,tgt:'self',radius:8,cast:.5,cd:40,ai:'buff',ic:['banner','#e5c27a'],d:'Allies within 8m gain +10 Accuracy and +15% damage for 12s.',
 run(c){alliesNear(c,c,8).forEach(a=>buff(a,{id:'rally',n:'Rallied',dur:12,mods:{acc:10,dmg:.15}}));fxRing(c.x,c.y,8,'#ffe08a');SND.play('quest',.6)}});
A('laststand',{n:'Last Stand',cls:'warden',lvl:9,tgt:'self',cast:.1,cd:60,ai:'selfheal',ic:['heart','#d04040'],d:'Recover 40% of your health and gain +5 Armor for 8s.',
 run(c){healA(c,c,stats(c).hpMax*.4,true);buff(c,{id:'laststand',n:'Last Stand',dur:8,mods:{dr:5}})}});
A('earthshake',{n:'Earthshaker',cls:'warden',lvl:11,tgt:'ground',range:4,radius:3,cast:.6,cd:45,ai:'aoe',ic:['quake','#b08050'],d:'Smash the ground: 20–30 crush vs Fortitude in 3m, stunning for 3s.',
 run(c,t,p){aoe(c,p,3,e=>{const r=dmg(c,e,{min:20,max:30,type:'crush',def:'fort'});if(r.res>=1)buff(e,{id:'stun',n:'Stunned',dur:r.res>=2?3:1.5,stun:1,bad:1})});fxBurst(p.x,p.y,'#b08050',40,'dust');shake(8);SND.play('boom')}});
/* ---- Duelist ---- */
A('lunge',{n:'Lunge',cls:'duelist',lvl:1,tgt:'enemy',range:6,cast:.1,cd:10,ai:'dmg',ic:['arrowr','#e0d0b0'],d:'Dash to a foe and strike for 150% weapon damage with +20 Accuracy.',
 run(c,t){dashTo(c,t);wdmg(c,t,{mult:1.5,acc:20})}});
A('cripple',{n:'Crippling Cut',cls:'duelist',lvl:1,tgt:'enemy',range:1.7,cast:.2,cd:14,ai:'cc',ic:['blood','#c03030'],d:'Weapon strike that hobbles: -50% speed and -10 Reflex for 8s.',
 run(c,t){const r=wdmg(c,t,{});if(r.res>=1)buff(t,{id:'slow',n:'Hobbled',dur:8,mods:{spd:-.5,ref:-10},bad:1})}});
A('riposte',{n:'Riposte Stance',cls:'duelist',lvl:3,tgt:'self',cast:0,cd:25,ai:'def',ic:['swords','#d0d8e0'],d:'+30 Guard for 6s. Foes who miss you are struck back.',
 run(c){buff(c,{id:'riposte',n:'Riposte',dur:6,mods:{guard:30},riposte:1});SND.play('block')}});
A('flurry',{n:'Flurry',cls:'duelist',lvl:5,tgt:'enemy',range:1.7,cast:.2,cd:16,ai:'dmg',ic:['claw','#f0e0c0'],d:'Three rapid strikes at 70% weapon damage.',
 run(c,t){for(let i=0;i<3;i++)later(i*.18,()=>{if(t.hp>0)wdmg(c,t,{mult:.7})})}});
A('shadowstep',{n:'Shadowstep',cls:'duelist',lvl:7,tgt:'enemy',range:9,cast:0,cd:20,ai:'dmg',ic:['eye','#7a6aa8'],d:'Vanish and reappear behind a foe. Your next hit is a guaranteed critical.',
 run(c,t){fxBurst(c.x,c.y,'#302040',20,'smoke');dashTo(c,t,true);buff(c,{id:'ambush',n:'Ambush',dur:6,ambush:1});SND.play('shadow',.6)}});
A('deathmark',{n:'Death Mark',cls:'duelist',lvl:9,tgt:'enemy',range:8,cast:.2,cd:30,ai:'debuff',ic:['skull','#e04030'],d:'Mark a foe. It takes +30% damage from all sources for 12s.',
 run(c,t){buff(t,{id:'mark',n:'Marked',dur:12,mark:.3,bad:1});SND.play('shadow',.4)}});
A('thousandcuts',{n:'Thousand Cuts',cls:'duelist',lvl:11,tgt:'self',radius:3.5,cast:.2,cd:40,ai:'aoe',ic:['star','#ffffff'],d:'Six blinding strikes against random nearby foes.',
 run(c){for(let i=0;i<6;i++)later(i*.14,()=>{const f=foesNear(c,c,3.5);if(f.length)wdmg(c,pick(f),{mult:.85})})}});
/* ---- Ember Adept ---- */
A('emberbolt',{n:'Ember Bolt',cls:'ember',lvl:1,tgt:'enemy',range:9,cast:.5,cd:4,ai:'dmg',ic:['flame','#ff8030'],d:'Hurl a coal of living fire: 10–16 fire vs Reflex.',
 run(c,t){proj(c,t,'fire',()=>{dmg(c,t,{min:10,max:16,type:'fire',def:'ref'});fxBurst(t.x,t.y,'#ff9040',12,'spark')});SND.play('fire',.5)}});
A('frostlance',{n:'Frost Lance',cls:'ember',lvl:1,tgt:'enemy',range:9,cast:.6,cd:10,ai:'cc',ic:['snow','#9fd8ff'],d:'8–12 frost vs Fortitude and slow the target by 40% for 6s.',
 run(c,t){proj(c,t,'frost',()=>{const r=dmg(c,t,{min:8,max:12,type:'frost',def:'fort'});if(r.res>=1)buff(t,{id:'chill',n:'Chilled',dur:6,mods:{spd:-.4,rec:.2},bad:1})});SND.play('frost')}});
A('flameburst',{n:'Flame Burst',cls:'ember',lvl:3,tgt:'ground',range:9,radius:2.2,cast:.8,cd:16,ai:'aoe',ic:['burst','#ff6020'],d:'Detonate fire in a 2.2m area: 12–20 fire vs Reflex and burning 3/s for 4s.',
 run(c,t,p){aoe(c,p,2.2,e=>{const r=dmg(c,e,{min:12,max:20,type:'fire',def:'ref'});if(r.res>=1)buff(e,{id:'burn',n:'Burning',dur:4,dot:{a:3,type:'fire'},bad:1})});fxBurst(p.x,p.y,'#ff7020',50,'fire');lightFlash(p,'#ff8030',6);SND.play('fire')}});
A('arcaneward',{n:'Arcane Ward',cls:'ember',lvl:5,tgt:'ally',range:9,cast:.4,cd:24,ai:'shield',ic:['ward','#80b0ff'],d:'Shield an ally, absorbing 30 + 5/level damage for 15s.',
 run(c,t){buff(t,{id:'ward',n:'Warded',dur:15,shield:30+5*c.lvl});SND.play('cast')}});
A('chainspark',{n:'Chain Spark',cls:'ember',lvl:7,tgt:'enemy',range:9,cast:.6,cd:18,ai:'dmg',ic:['bolt','#c0e0ff'],d:'Lightning arcs to 4 foes: 14–20 shock vs Reflex each.',
 run(c,t){let cur=t,hit=[t];const go=(n)=>{boltFx(n?hit[n-1]:c,cur);dmg(c,cur,{min:14,max:20,type:'shock',def:'ref'});if(n<3){const nx=foesNear(c,cur,4).filter(e=>!hit.includes(e))[0];if(nx){hit.push(nx);cur=nx;later(.12,()=>go(n+1))}}};go(0);SND.play('shock')}});
A('cinderrain',{n:'Cinder Rain',cls:'ember',lvl:9,tgt:'ground',range:10,radius:3.2,cast:1,cd:40,ai:'aoe',ic:['meteor','#ff5010'],d:'Call down burning stone: 25–35 fire vs Reflex in 3.2m, burning 5/s for 5s.',
 run(c,t,p){for(let i=0;i<6;i++)later(i*.12,()=>fxBurst(p.x+rnd(-2,2),p.y+rnd(-2,2),'#ff7020',14,'fire'));aoe(c,p,3.2,e=>{const r=dmg(c,e,{min:25,max:35,type:'fire',def:'ref'});if(r.res>=1)buff(e,{id:'burn',n:'Burning',dur:5,dot:{a:5,type:'fire'},bad:1})});lightFlash(p,'#ff6020',9);shake(10);SND.play('boom')}});
A('quicken',{n:'Quickening',cls:'ember',lvl:11,tgt:'self',radius:10,cast:.4,cd:50,ai:'buff',ic:['hourglass','#e0d090'],d:'Bend time: allies act 40% faster for 10s.',
 run(c){alliesNear(c,c,10).forEach(a=>buff(a,{id:'haste',n:'Quickened',dur:10,mods:{rec:-.4,spd:.25}}));fxRing(c.x,c.y,10,'#e0d090');SND.play('buff')}});
/* ---- Grovekeeper ---- */
A('mend',{n:'Mending Light',cls:'grove',lvl:1,tgt:'ally',range:9,cast:.6,cd:6,ai:'heal',ic:['leaf','#90e070'],d:'Restore 14–20 health (+4 per level) to an ally.',
 run(c,t){healA(c,t,rint(14,20)+4*c.lvl);fxBurst(t.x,t.y,'#a0ff80',16,'heal')}});
A('thornlash',{n:'Thornlash',cls:'grove',lvl:1,tgt:'enemy',range:8,cast:.4,cd:5,ai:'dmg',ic:['thorn','#70a040'],d:'A whip of thorns: 9–14 nature vs Reflex, bleeding 2/s for 4s.',
 run(c,t){proj(c,t,'thorn',()=>{const r=dmg(c,t,{min:9,max:14,type:'nature',def:'ref'});if(r.res>=1)buff(t,{id:'bleed',n:'Bleeding',dur:4,dot:{a:2,type:'slash'},bad:1})});SND.play('nature')}});
A('rootgrasp',{n:'Rootgrasp',cls:'grove',lvl:3,tgt:'ground',range:9,radius:2.5,cast:.7,cd:18,ai:'cc',ic:['root','#8a6a30'],d:'Roots erupt in 2.5m: 5–8 nature vs Reflex and rooted for 5s.',
 run(c,t,p){aoe(c,p,2.5,e=>{const r=dmg(c,e,{min:5,max:8,type:'nature',def:'ref'});if(r.res>=1)buff(e,{id:'root',n:'Rooted',dur:r.res>=2?5:2.5,root:1,bad:1})});fxBurst(p.x,p.y,'#7a5a20',30,'dust');SND.play('nature')}});
A('bloom',{n:'Verdant Bloom',cls:'grove',lvl:5,tgt:'self',radius:7,cast:.6,cd:26,ai:'groupheal',ic:['flower','#f090c0'],d:'Allies within 7m regenerate 3 + 0.6/level health per second for 8s.',
 run(c){alliesNear(c,c,7).forEach(a=>buff(a,{id:'bloom',n:'Blooming',dur:8,hot:3+.6*c.lvl}));fxRing(c.x,c.y,7,'#a0ff80');SND.play('heal')}});
A('barkskin',{n:'Barkskin',cls:'grove',lvl:7,tgt:'ally',range:9,cast:.4,cd:20,ai:'shield',ic:['tree','#a07a40'],d:'Toughen an ally: +6 Armor and +10 Fortitude for 15s.',
 run(c,t){buff(t,{id:'bark',n:'Barkskin',dur:15,mods:{dr:6,fort:10}});SND.play('nature')}});
A('stormcall',{n:'Stormcall',cls:'grove',lvl:9,tgt:'ground',range:10,radius:3,cast:1,cd:35,ai:'aoe',ic:['bolt','#e0f0ff'],d:'Lightning strikes a 3m area: 22–34 shock vs Reflex, stunning 1.5s.',
 run(c,t,p){aoe(c,p,3,e=>{boltFx({x:e.x,y:e.y-6},e);const r=dmg(c,e,{min:22,max:34,type:'shock',def:'ref'});if(r.res>=2)buff(e,{id:'stun',n:'Stunned',dur:1.5,stun:1,bad:1})});lightFlash(p,'#d0e8ff',10);shake(6);SND.play('shock')}});
A('renewal',{n:'Renewal',cls:'grove',lvl:11,tgt:'self',radius:20,cast:1.2,cd:90,ai:'revive',ic:['sun','#fff0a0'],d:'Raise fallen allies with 40% health and heal everyone for 30%.',
 run(c){W.actors.filter(a=>a.team===c.team&&!a.summon).forEach(a=>{if(a.fallen){a.fallen=false;a.hp=stats(a).hpMax*.4;a.state='idle'}else healA(c,a,stats(a).hpMax*.3)});fxRing(c.x,c.y,8,'#fff0a0');SND.play('heal')}});
/* ---- Hexblade ---- */
A('hex',{n:'Hex',cls:'hexblade',lvl:1,tgt:'enemy',range:8,cast:.4,cd:12,ai:'debuff',ic:['eye','#a050e0'],d:'Curse a foe (vs Spirit): -15 to all defenses for 10s.',
 run(c,t){const r=dmg(c,t,{min:2,max:4,type:'shadow',def:'spi'});if(r.res>=1)buff(t,{id:'hex',n:'Hexed',dur:r.res>=2?10:5,mods:{guard:-15,fort:-15,ref:-15,spi:-15},bad:1});SND.play('shadow',.6)}});
A('lifedrinker',{n:'Lifedrinker',cls:'hexblade',lvl:1,tgt:'enemy',range:1.7,cast:.2,cd:10,ai:'dmg',ic:['fang','#c03050'],d:'Weapon strike plus 6–10 shadow damage. Heal for the shadow damage dealt.',
 run(c,t){wdmg(c,t,{});const r=dmg(c,t,{min:6,max:10,type:'shadow',def:'fort',nofloat:0});if(r.amt>0)healA(c,c,r.amt,true)}});
A('shroud',{n:'Shadow Shroud',cls:'hexblade',lvl:3,tgt:'self',cast:.2,cd:25,ai:'def',ic:['cloak','#504070'],d:'Wrap yourself in dusk: +20 Guard, and attackers take 4 shadow damage. 10s.',
 run(c){buff(c,{id:'shroud',n:'Shrouded',dur:10,mods:{guard:20},thorns:4});SND.play('shadow',.5)}});
A('frailty',{n:'Curse of Frailty',cls:'hexblade',lvl:5,tgt:'ground',range:9,radius:2.5,cast:.6,cd:20,ai:'debuff',ic:['skull','#80a060'],d:'Foes in 2.5m (vs Spirit) deal 25% less damage and lose 10 Fortitude for 10s.',
 run(c,t,p){aoe(c,p,2.5,e=>{const r=dmg(c,e,{min:1,max:3,type:'shadow',def:'spi'});if(r.res>=1)buff(e,{id:'frail',n:'Frail',dur:10,mods:{dmg:-.25,fort:-10},bad:1})});fxBurst(p.x,p.y,'#506040',30,'smoke');SND.play('shadow')}});
A('siphon',{n:'Essence Siphon',cls:'hexblade',lvl:7,tgt:'enemy',range:7,cast:.5,cd:16,ai:'dmg',ic:['drop','#d03060'],d:'Drain 14–20 shadow vs Fortitude; the stolen life heals your whole party.',
 run(c,t){proj(t,c,'shadow',()=>{});const r=dmg(c,t,{min:14,max:20,type:'shadow',def:'fort'});if(r.amt>0){const al=alliesNear(c,c,12);al.forEach(a=>healA(c,a,r.amt/al.length+2,true))}SND.play('shadow')}});
A('doom',{n:'Doom',cls:'hexblade',lvl:9,tgt:'enemy',range:9,cast:.6,cd:45,ai:'dmg',ic:['hourglass','#802040'],d:'Pronounce doom. After 6s the target suffers 40–60 shadow damage.',
 run(c,t){buff(t,{id:'doom',n:'Doomed',dur:6,bad:1,onEnd:(a)=>{if(a.hp>0){dmg(c,a,{min:40,max:60,type:'shadow',def:'spi',acc:15});fxBurst(a.x,a.y,'#601030',30,'smoke');SND.play('shadow')}}})}});
A('voidrend',{n:'Void Rend',cls:'hexblade',lvl:11,tgt:'self',radius:3,cast:.5,cd:35,ai:'aoe',ic:['vortex','#6040a0'],d:'Tear the dark open: 25–35 shadow vs Spirit to foes in 3m, terrifying them for 2s.',
 run(c){foesNear(c,c,3).forEach(e=>{const r=dmg(c,e,{min:25,max:35,type:'shadow',def:'spi'});if(r.res>=1)buff(e,{id:'stun',n:'Terrified',dur:2,stun:1,bad:1})});fxBurst(c.x,c.y,'#402060',50,'smoke');shake(6);SND.play('shadow')}});
/* ---- Bonesinger ---- */
A('dirge',{n:'Dirge of Dread',cls:'bonesinger',lvl:1,tgt:'self',radius:6,cast:.4,cd:18,ai:'debuff',ic:['note','#c0c0a0'],d:'Foes within 6m (vs Spirit) suffer -12 Accuracy for 10s.',
 run(c){foesNear(c,c,6*wr(c)).forEach(e=>{const r=dmg(c,e,{min:0,max:0,type:'shadow',def:'spi',nofloat:1});if(r.res>=1)buff(e,{id:'dirge',n:'Dread',dur:10,mods:{acc:-12},bad:1})});fxRing(c.x,c.y,6,'#c0c0a0');SND.play('shadow',.4)}});
A('thrall',{n:'Raise Thrall',cls:'bonesinger',lvl:1,tgt:'ground',range:6,cast:1,cd:40,ai:'summon',ic:['skull','#e0e0d0'],d:'Call a bone thrall to fight for you for 30s.',
 run(c,t,p){summon(c,'bonethrall',p,30);SND.play('summon')}});
A('hymn',{n:'Hymn of Iron',cls:'bonesinger',lvl:3,tgt:'self',radius:8,cast:.4,cd:22,ai:'buff',ic:['wall','#c0a060'],d:'Allies within 8m gain +3 Armor and +10 Fortitude for 15s.',
 run(c){alliesNear(c,c,8).forEach(a=>buff(a,{id:'hymn',n:'Iron Hymn',dur:15,mods:{dr:3,fort:10}}));fxRing(c.x,c.y,8,'#c0a060');SND.play('buff')}});
A('wail',{n:'Banshee Wail',cls:'bonesinger',lvl:5,tgt:'self',radius:4,cast:.5,cd:26,ai:'aoe',ic:['mouth','#a0c0ff'],d:'10–16 shadow vs Spirit to foes in 4m; on hit they are stunned 2.5s.',
 run(c){foesNear(c,c,4).forEach(e=>{const r=dmg(c,e,{min:10,max:16,type:'shadow',def:'spi'});if(r.res>=2)buff(e,{id:'stun',n:'Stunned',dur:2.5,stun:1,bad:1})});fxRing(c.x,c.y,4,'#a0c0ff');SND.play('shadow')}});
A('chorus',{n:'Ossuary Chorus',cls:'bonesinger',lvl:7,tgt:'self',radius:9,cast:.8,cd:30,ai:'groupheal',ic:['heart','#e0e0b0'],d:'Heal all allies within 9m for 20 + 3/level.',
 run(c){alliesNear(c,c,9).forEach(a=>healA(c,a,20+3*c.lvl));fxRing(c.x,c.y,9,'#e0e0b0');SND.play('heal')}});
A('legion',{n:'Grave Legion',cls:'bonesinger',lvl:9,tgt:'ground',range:6,cast:1.2,cd:60,ai:'summon',ic:['swords','#d0d0c0'],d:'Raise two armored bone knights for 30s.',
 run(c,t,p){summon(c,'boneknight',{x:p.x-.7,y:p.y},30);summon(c,'boneknight',{x:p.x+.7,y:p.y},30);SND.play('summon')}});
A('requiem',{n:'Requiem',cls:'bonesinger',lvl:11,tgt:'self',radius:10,cast:1,cd:50,ai:'aoe',ic:['note','#ff6060'],d:'Foes within 10m take 6 shadow/s for 8s; allies deal +15% damage.',
 run(c){foesNear(c,c,10).forEach(e=>buff(e,{id:'requiem',n:'Requiem',dur:8,dot:{a:6,type:'shadow'},bad:1}));alliesNear(c,c,10).forEach(a=>buff(a,{id:'req2',n:'Exalted',dur:8,mods:{dmg:.15}}));fxRing(c.x,c.y,10,'#ff6060');SND.play('shadow')}});
/* ---- Enemy-only ---- */
A('e_heal',{n:'Dark Mending',tgt:'ally',range:8,cast:1,cd:12,ai:'heal',ic:['leaf','#806080'],run(c,t){healA(c,t,18+4*c.lvl);fxBurst(t.x,t.y,'#a080c0',12,'heal')}});
A('e_bolt',{n:'Shadow Bolt',tgt:'enemy',range:9,cast:.8,cd:6,ai:'dmg',ic:['drop','#6040a0'],run(c,t){proj(c,t,'shadow',()=>dmg(c,t,{min:8+c.lvl*2,max:13+c.lvl*2,type:'shadow',def:'spi'}));SND.play('shadow',.5)}});
A('e_fire',{n:'Cinder Spit',tgt:'enemy',range:7,cast:.7,cd:8,ai:'dmg',ic:['flame','#ff6020'],run(c,t){proj(c,t,'fire',()=>{const r=dmg(c,t,{min:7+c.lvl*2,max:11+c.lvl*2,type:'fire',def:'ref'});if(r.res>=2)buff(t,{id:'burn',n:'Burning',dur:3,dot:{a:2+c.lvl*.4,type:'fire'},bad:1})});SND.play('fire',.4)}});
A('e_howl',{n:'Pack Howl',tgt:'self',radius:8,cast:.6,cd:25,ai:'buff',ic:['mouth','#a08060'],run(c){alliesNear(c,c,8).forEach(a=>buff(a,{id:'howl',n:'Frenzy',dur:10,mods:{acc:8,dmg:.2}}));SND.play('boom',.3)}});
A('e_slam',{n:'Crushing Slam',tgt:'self',radius:2.6,cast:1.1,cd:14,ai:'aoe',ic:['quake','#808080'],run(c){foesNear(c,c,2.6).forEach(e=>{const r=dmg(c,e,{min:10+c.lvl*2.5,max:16+c.lvl*3,type:'crush',def:'fort'});if(r.res>=2)buff(e,{id:'stun',n:'Stunned',dur:2,stun:1,bad:1})});fxBurst(c.x,c.y,'#9a8a70',30,'dust');shake(7);SND.play('boom')}});
A('e_web',{n:'Webbing',tgt:'enemy',range:7,cast:.6,cd:16,ai:'cc',ic:['root','#d0d0d0'],run(c,t){proj(c,t,'web',()=>{const r=dmg(c,t,{min:1,max:3,type:'pierce',def:'ref'});if(r.res>=1)buff(t,{id:'root',n:'Webbed',dur:4,root:1,bad:1})})}});
A('e_drain',{n:'Memory Drain',tgt:'enemy',range:7,cast:.9,cd:10,ai:'dmg',ic:['vortex','#80c0ff'],run(c,t){const r=dmg(c,t,{min:9+c.lvl*2,max:14+c.lvl*2,type:'shadow',def:'spi'});if(r.res>=2)buff(t,{id:'daze',n:'Forgetful',dur:5,mods:{acc:-10,rec:.25},bad:1});healA(c,c,r.amt,true);boltFx(c,t,'#80c0ff');SND.play('echo',.4)}});
A('e_summon',{n:'Call the Lost',tgt:'self',cast:1.4,cd:22,ai:'summon',ic:['skull','#80c0ff'],run(c){summon(c,'shade',{x:c.x+1.2,y:c.y+.5},40);summon(c,'shade',{x:c.x-1.2,y:c.y-.5},40);SND.play('summon')}});
A('e_wail',{n:'Crowned Lament',tgt:'self',radius:6,cast:1.2,cd:18,ai:'aoe',ic:['mouth','#c0e0ff'],run(c){foesNear(c,c,6).forEach(e=>{const r=dmg(c,e,{min:14+c.lvl*2,max:20+c.lvl*2,type:'shadow',def:'spi'});if(r.res>=2)buff(e,{id:'stun',n:'Grief-struck',dur:2,stun:1,bad:1})});fxRing(c.x,c.y,6,'#c0e0ff');shake(8);SND.play('echo')}});
A('e_volley',{n:'Volley',tgt:'enemy',range:9,cast:.8,cd:12,ai:'aoe',ic:['arrowr','#c0a070'],run(c,t){foesNear(c,t,2.5).forEach(e=>proj(c,e,'arrow',()=>dmg(c,e,{min:6+c.lvl*1.5,max:10+c.lvl*2,type:'pierce',def:'ref'})));SND.play('arrow')}});

const TALENTS={
 tough:{n:'Toughness',d:'+15% maximum health.'},keen:{n:'Keen Eye',d:'+6 Accuracy.'},quick:{n:'Quick Hands',d:'Recover 10% faster.'},
 iron:{n:'Iron Skin',d:'+2 Armor.'},blood:{n:'Bloodlust',d:'Heal 8% of maximum health on each kill.'},focus:{n:'Arcane Focus',d:'+15% ability damage and healing.'},
 footing:{n:'Sure Footing',d:'+8 Guard and +5 Reflex.'},herb:{n:'Herbalist',d:'+30% healing received.'},wind:{n:'Second Wind',d:'Once per fight, recover 25% health when below a quarter.'},
 steel:{n:'Steeled Mind',d:'+12 Spirit and +6 Fortitude.'},brute:{n:'Brute Force',d:'+2 armor penetration and +10% weapon damage.'},fleet:{n:'Fleet-footed',d:'+15% movement speed.'},
 prodigy:{n:'Prodigy',d:'Ability cooldowns are 15% shorter.'},deadly:{n:'Deadly Precision',d:'Hits become critical 8% more often.'}};

/* ---- Items ---- */
const ITEMB={
 dagger:{n:'Dagger',s:'weapon',h:1,dmg:[5,9],ty:'pierce',rec:1.5,rng:1.3,pen:1,v:18},
 sword:{n:'Arming Sword',s:'weapon',h:1,dmg:[8,12],ty:'slash',rec:2.1,rng:1.4,v:40},
 axe:{n:'Bearded Axe',s:'weapon',h:1,dmg:[9,13],ty:'slash',rec:2.3,rng:1.4,pen:1,v:38},
 mace:{n:'Flanged Mace',s:'weapon',h:1,dmg:[8,12],ty:'crush',rec:2.2,rng:1.4,pen:3,v:38},
 spear:{n:'War Spear',s:'weapon',h:2,dmg:[11,16],ty:'pierce',rec:2.4,rng:2,acc:5,v:42},
 greatsword:{n:'Greatsword',s:'weapon',h:2,dmg:[15,22],ty:'slash',rec:3,rng:1.6,v:70},
 warhammer:{n:'Warhammer',s:'weapon',h:2,dmg:[14,20],ty:'crush',rec:3,rng:1.5,pen:5,v:70},
 bow:{n:'Hunting Bow',s:'weapon',h:2,dmg:[9,14],ty:'pierce',rec:2.5,rng:9,ranged:'arrow',v:45},
 crossbow:{n:'Crossbow',s:'weapon',h:2,dmg:[14,21],ty:'pierce',rec:3.6,rng:9,pen:4,ranged:'arrow',v:60},
 staff:{n:'Quarterstaff',s:'weapon',h:2,dmg:[8,13],ty:'arcane',rec:2.6,rng:7,ranged:'bolt',pw:.1,v:40},
 wand:{n:'Wand',s:'weapon',h:1,dmg:[6,10],ty:'arcane',rec:1.9,rng:7,ranged:'bolt',v:35},
 sceptre:{n:'Sceptre',s:'weapon',h:1,dmg:[7,11],ty:'shadow',rec:2.2,rng:7,ranged:'shadow',pw:.05,v:38},
 robe:{n:"Traveler's Robe",s:'armor',dr:1,rp:0,v:15},leather:{n:'Leather Jerkin',s:'armor',dr:3,rp:.05,v:30},hide:{n:'Hide Coat',s:'armor',dr:4,rp:.1,v:35},
 brigandine:{n:'Brigandine',s:'armor',dr:6,rp:.18,v:55},mail:{n:'Mail Hauberk',s:'armor',dr:7,rp:.22,v:65},plate:{n:'Plate Harness',s:'armor',dr:9,rp:.33,v:110},
 buckler:{n:'Buckler',s:'offhand',guard:6,v:15},kite:{n:'Kite Shield',s:'offhand',guard:12,ref:4,acc:-2,v:30},tower:{n:'Tower Shield',s:'offhand',guard:20,ref:8,acc:-8,v:50},
 ring:{n:'Ring',s:'trinket',v:30},amulet:{n:'Amulet',s:'trinket',v:40},charm:{n:'Charm',s:'trinket',v:25},
 draught:{n:'Healing Draught',s:'use',heal:45,v:22,d:'Restores 45 health.'},greater:{n:'Greater Draught',s:'use',heal:110,v:60,d:'Restores 110 health.'},
 firebomb:{n:'Fire Flask',s:'use',bomb:1,v:30,d:'Hurl at foes: 20–30 fire in a 2m burst.'},swift:{n:'Quicksilver Tonic',s:'use',haste:1,v:40,d:'Act 30% faster for 20s.'},
 elixir:{n:'Elixir of Clarity',s:'use',elix:1,v:80,d:'Resets all ability cooldowns of the drinker.'},
 campkit:{n:'Camping Supplies',s:'use',camp:1,v:30,d:'Rest anywhere safe: heals wounds and restores the party.'},
 quest:{n:'Curio',s:'quest',v:0}};
const TIERS=[{n:'',acc:0,dm:0},{n:'Fine',acc:4,dm:.15},{n:'Masterwork',acc:8,dm:.3},{n:'Legendary',acc:12,dm:.45}];
const AFFIX={
 keen:{n:'Keen',on:'weapon',m:{acc:6}},swift:{n:'Swift',on:'weapon',m:{rec:-.1}},vamp:{n:'Vampiric',on:'weapon',m:{leech:.1}},
 ember:{n:'of Embers',suf:1,on:'weapon',m:{proc:'fire'}},frost:{n:'of Hoarfrost',suf:1,on:'weapon',m:{proc:'frost'}},rending:{n:'Rending',on:'weapon',m:{pen:3}},
 warding:{n:'Warding',on:'armor offhand trinket',m:{guard:6}},stout:{n:'Stout',on:'armor trinket',m:{hpP:.1}},hallowed:{n:'Hallowed',on:'armor trinket offhand',m:{spi:10}},
 iron:{n:'of Iron',suf:1,on:'armor offhand',m:{dr:1}},nimble:{n:'Nimble',on:'armor trinket',m:{ref:8}},hardy:{n:'Hardy',on:'armor trinket',m:{fort:8}},
 bra:{n:'of Brawn',suf:1,on:'trinket weapon',m:{bra:1}},fin:{n:'of Grace',suf:1,on:'trinket armor',m:{fin:1}},vig:{n:'of Vigor',suf:1,on:'trinket armor',m:{vig:1}},
 wit:{n:'of Wit',suf:1,on:'trinket',m:{wit:1}},ins:{n:'of Insight',suf:1,on:'trinket weapon',m:{ins:1}},ner:{n:'of Nerve',suf:1,on:'trinket offhand',m:{ner:1}}};
const UNIQUE={
 lantern:{b:'charm',t:3,n:'The Waystone Lantern',m:{spi:10,ins:1},d:'A shrine-lantern no bigger than a fist. Its flame is cold and never goes out. Since it found you, the dead have been talking.',nodrop:1},
 hale_blade:{b:'sword',t:2,n:'Captain Hale\'s Sabre',m:{acc:5,guard:5},d:'A cavalry sabre notched along its spine. Somebody kept it oiled for nine years.'},
 thornheart:{b:'staff',t:3,n:'Thornheart',m:{wit:2,hpP:.1,pw:.15},d:'Old Maud\'s staff, still budding green after her death.'},
 censer:{b:'amulet',t:3,n:'Censer of the Pale Choir',m:{spi:12,wit:1,ner:1},d:'It smokes faintly of forgotten things: cradle songs, old arguments, the smell of a house long burned.'},
 merrow_ring:{b:'ring',t:2,n:'Factor\'s Signet',m:{ins:1,fin:1},d:'The Cinderfall Company crest: a pick crossed with a quill. Opens doors and ledgers alike.'},
 kingsbane:{b:'greatsword',t:3,n:'Kingsbane',m:{bra:2,pen:3},d:'Pulled from the barrow-king\'s ribs. It sings faintly when it is cold.'},
 wolfcloak:{b:'hide',t:2,n:'Greymane Cloak',m:{fin:1,fort:8},d:'The pelt of the Gloamwood pack-mother. Still smells of rain.'},
 bogcrown:{b:'charm',t:2,n:'Bog-Mother\'s Teeth',m:{vig:2,fort:6},d:'A loop of yellowed teeth on gut string. Disgusting, and oddly warm.'},
 rookbow:{b:'bow',t:2,n:'Rook\'s Longbow',m:{acc:8,ins:1},d:'Black yew, black fletching, and a tally of notches someone stopped counting.'},
 alphafang:{b:'dagger',t:3,n:'Cinderfang',m:{proc:'fire',fin:1},d:'A tooth from the alpha of the ash hounds. It never stops smouldering.'},
 abbotmace:{b:'mace',t:3,n:'Hush',m:{spi:10,pen:2,proc:'frost'},d:'The Pale Abbot\'s mace. Strikes from it fall oddly quiet.'},
 crownshard:{b:'amulet',t:3,n:'Shard of the Hollow Crown',m:{wit:2,ins:2,ner:1},d:'A sliver of the crown, cool and humming with a hundred thousand whispers.'},
 aurelle_plate:{b:'plate',t:3,n:'Aurelle\'s Vigil',m:{vig:2,spi:12},d:'The ceremonial armor of the queen\'s last guard. It remembers every blow it turned.'},
 stair_band:{b:'ring',t:3,n:'Band of the Unending Stair',m:{bra:1,fin:1,vig:1,wit:1,ins:1,ner:1},d:'Found at the bottom of a stair that has no bottom.'}};
const QITEMS={
 ledger:{n:'Merrow\'s Ledger',d:'Columns of numbers that add up to stolen memories. Enough to hang a man, or make him pay.'},
 deepkey:{n:'Deep Gate Key',d:'An iron key as long as a forearm, cold to the touch.'},
 notes:{n:'Tamsin\'s Notes',d:'A bundle of water-stained papers in a cramped, brilliant hand.'},
 hammer:{n:'Garran\'s Anvil-Hammer',d:'A smith\'s hammer, worn smooth where a grandfather\'s hand held it.'},
 glowcap:{n:'Glowcap',d:'A pale mushroom that shines faintly. The apothecary wants these.'},
 wolfpelt:{n:'Greymane Pelt',d:'Proof the pack-mother is dead.'},
 rookhead:{n:'Rook\'s Mask',d:'The bandit chief\'s carved crow mask.'},
 bogtooth:{n:'Bog-Mother\'s Heart',d:'Still damp. Still, somehow, beating faintly.'},
 alphaeye:{n:'Alpha\'s Ember-Eye',d:'A glowing coal-eye from the ash hound alpha.'},
 locket:{n:'Lissa\'s Locket',d:'A tin locket with a lock of copper hair. Corvin carried its twin.'},
 kingcrown:{n:'Barrow-King\'s Circlet',d:'Tarnished bronze. Hesk wants it laid back on the right skull.'}};
let _uid=1;
function mkItem(b,t=0,af=[],extra={}){return Object.assign({id:_uid++,b,t,af},extra)}
function mkUnique(u){const d=UNIQUE[u];return mkItem(d.b,d.t,[],{u})}
function mkQuest(q){return mkItem('quest',0,[],{qid:q})}
function ibase(it){return ITEMB[it.b]}
function itemName(it){if(it.qid)return QITEMS[it.qid].n;if(it.u)return UNIQUE[it.u].n;const b=ibase(it);let n=b.n;
 const pre=it.af.filter(a=>!AFFIX[a].suf).map(a=>AFFIX[a].n),suf=it.af.filter(a=>AFFIX[a].suf).map(a=>AFFIX[a].n);
 if(pre.length)n=pre.join(' ')+' '+n;else if(it.t&&b.s!=='use')n=TIERS[it.t].n+' '+n;if(suf.length)n+=' '+suf[0];return n}
function itemMods(it){const b=ibase(it),m={};const add=(o)=>{for(const k in o){if(typeof o[k]==='number')m[k]=(m[k]||0)+o[k];else m[k]=o[k]}};
 if(b.s==='weapon'||b.s==='offhand'||b.s==='armor')add({acc:TIERS[it.t].acc*(b.s==='weapon'?1:0)});
 if(b.s==='armor'&&it.t)add({dr:it.t});if(b.s==='offhand'&&it.t)add({guard:it.t*3});
 if(b.s==='trinket'&&!it.u)add({spi:2+it.t*3});
 it.af.forEach(a=>add(AFFIX[a].m));if(it.u)add(UNIQUE[it.u].m);return m}
function itemValue(it){if(it.qid)return 0;const b=ibase(it);return Math.round(b.v*(1+it.t*1.2)*(1+it.af.length*.5)*(it.u?3:1))}
function itemDesc(it){const b=ibase(it),m=itemMods(it),L=[];
 if(it.qid)return `<i>${QITEMS[it.qid].d}</i><br><span class="dim">Quest item</span>`;
 if(b.s==='weapon'){const dm=1+TIERS[it.t].dm;L.push(`Damage <b>${Math.round(b.dmg[0]*dm)}–${Math.round(b.dmg[1]*dm)}</b> ${b.ty}`);L.push(`Recovery ${b.rec}s · Reach ${b.rng}m${b.h===2?' · Two-handed':''}`);if(b.pen)L.push(`Penetration ${b.pen}`)}
 if(b.s==='armor')L.push(`Armor <b>${b.dr}</b> · Recovery penalty ${Math.round(b.rp*100)}%`);
 if(b.s==='offhand')L.push(`Guard <b>+${b.guard}</b>${b.ref?' · Reflex +'+b.ref:''}${b.acc?' · Accuracy '+b.acc:''}`);
 if(b.d)L.push(b.d);
 const nm={acc:'Accuracy',guard:'Guard',fort:'Fortitude',ref:'Reflex',spi:'Spirit',dr:'Armor',pen:'Penetration',bra:'Brawn',fin:'Finesse',vig:'Vigor',wit:'Wit',ins:'Insight',ner:'Nerve'};
 for(const k in m){if(nm[k]&&m[k])L.push(`<span class="good">${m[k]>0?'+':''}${m[k]} ${nm[k]}</span>`)}
 if(m.rec)L.push(`<span class="good">${Math.round(-m.rec*100)}% faster recovery</span>`);if(m.hpP)L.push(`<span class="good">+${Math.round(m.hpP*100)}% health</span>`);
 if(m.leech)L.push(`<span class="good">Heals ${m.leech*100}% of damage dealt</span>`);if(m.pw)L.push(`<span class="good">+${Math.round(m.pw*100)}% ability power</span>`);
 if(m.proc)L.push(`<span class="good">Hits deal bonus ${m.proc} damage</span>`);
 if(it.u)L.push(`<i class="dim">${UNIQUE[it.u].d}</i>`);
 return L.join('<br>')}
function randomLoot(lvl,luck=0){const r=Math.random();let b;
 if(r<.3)b=pick(['draught','draught','draught','greater','firebomb','swift','campkit','elixir'].filter(x=>x!=='greater'||lvl>4));
 else if(r<.62)b=pick(['dagger','sword','axe','mace','spear','greatsword','warhammer','bow','crossbow','staff','wand','sceptre']);
 else if(r<.82)b=pick(['robe','leather','hide','brigandine','mail','plate','buckler','kite','tower']);else b=pick(['ring','amulet','charm']);
 if(ITEMB[b].s==='use')return mkItem(b,0,[],{q:1});
 const tr=Math.random()*100+lvl*4+luck;let t=tr>115?3:tr>75?2:tr>40?1:0;if(ITEMB[b].s==='trinket')t=Math.max(1,t);
 const ok=Object.keys(AFFIX).filter(a=>AFFIX[a].on.includes(ITEMB[b].s));const af=[];const na=t===3?2:t===2?1:(t===1&&chance(.4))?1:0;
 for(let i=0;i<na;i++){const a=pick(ok);if(!af.includes(a)&&!(af.length&&AFFIX[a].suf&&af.some(x=>AFFIX[x].suf)))af.push(a)}
 return mkItem(b,t,af)}

/* ---- Enemies ---- */
const FOE={
 raider:{n:'Unremembered Raider',lvl:1,hp:34,acc:26,def:[22,22,20,16],dr:2,dmg:[6,10],ty:'slash',rec:2.2,xp:35,look:{k:'human',cloth:'#4a4a48',armor:'leather',mask:'#d8d0c0',hood:'#3a3834',w:'axe'}},
 raider_archer:{n:'Unremembered Archer',lvl:1,hp:26,acc:28,def:[18,18,22,16],dr:1,dmg:[6,10],ty:'pierce',rec:2.6,rng:8,proj:'arrow',xp:35,look:{k:'human',cloth:'#3e443a',armor:'leather',mask:'#d8d0c0',hood:'#2e342a',w:'bow'}},
 bandit:{n:'Hollow Road Bandit',lvl:2,hp:40,acc:28,def:[24,22,22,18],dr:3,dmg:[7,11],ty:'slash',rec:2.2,xp:45,look:{k:'human',cloth:'#6a4a2a',armor:'leather',hood:'#4a2a1a',w:'sword'}},
 bandit_archer:{n:'Bandit Bowman',lvl:2,hp:30,acc:30,def:[20,20,24,18],dr:1,dmg:[7,11],ty:'pierce',rec:2.6,rng:8,proj:'arrow',xp:45,look:{k:'human',cloth:'#5a5a2a',armor:'leather',hood:'#3a3a1a',w:'bow'},ab:['e_volley']},
 rook:{n:'Rook, the Crow-King',lvl:4,hp:120,acc:36,def:[34,30,32,26],dr:5,dmg:[10,16],ty:'pierce',rec:2.2,rng:8,proj:'arrow',xp:300,boss:1,look:{k:'human',cloth:'#1a1a22',armor:'brigandine',mask:'#202028',beak:1,w:'bow',scale:1.1},ab:['e_volley']},
 wolf:{n:'Gloamwood Wolf',lvl:2,hp:30,acc:30,def:[22,22,30,16],dr:1,dmg:[6,10],ty:'pierce',rec:1.8,spd:1.35,xp:30,look:{k:'wolf',fur:'#5a5852'}},
 greymane:{n:'Greymane, Pack-Mother',lvl:4,hp:140,acc:36,def:[30,32,34,22],dr:3,dmg:[10,15],ty:'pierce',rec:1.8,spd:1.35,xp:280,boss:1,look:{k:'wolf',fur:'#9a9890',scale:1.45},ab:['e_howl']},
 wight:{n:'Bog Wight',lvl:3,hp:44,acc:28,def:[22,30,16,22],dr:2,dmg:[7,12],ty:'crush',rec:2.5,spd:.8,xp:50,res:{fire:1.5,frost:.7},look:{k:'wight',skin:'#5a6a40'}},
 bogmother:{n:'The Bog-Mother',lvl:5,hp:220,acc:36,def:[30,40,22,30],dr:4,dmg:[12,18],ty:'crush',rec:2.6,spd:.8,xp:420,boss:1,res:{fire:1.5,frost:.6},look:{k:'wight',skin:'#4a5a30',scale:1.7},ab:['e_slam','e_web']},
 zealot:{n:'Choir Zealot',lvl:3,hp:46,acc:32,def:[26,24,24,28],dr:4,dmg:[8,13],ty:'slash',rec:2.2,xp:55,look:{k:'human',cloth:'#c8c4b8',armor:'brigandine',hood:'#e0dcd0',w:'sword',sh:'buckler'}},
 cantor:{n:'Choir Cantor',lvl:3,hp:34,acc:30,def:[20,20,22,32],dr:1,dmg:[6,10],ty:'shadow',rec:2.4,rng:7,proj:'shadow',xp:60,look:{k:'human',cloth:'#d8d4c8',armor:'robe',hood:'#e8e4d8',w:'sceptre'},ab:['e_heal','e_bolt']},
 shade:{n:'Lost Shade',lvl:3,hp:28,acc:30,def:[30,20,30,20],dr:0,dmg:[6,10],ty:'shadow',rec:2,spd:1.1,xp:40,res:{slash:.6,pierce:.6,crush:.7,shadow:.3,arcane:1.3,fire:1.2},look:{k:'shade',col:'#80b0e0'}},
 hollowknight:{n:'Hollow Knight',lvl:5,hp:80,acc:36,def:[36,34,22,26],dr:7,dmg:[12,18],ty:'slash',rec:2.6,spd:.85,xp:110,res:{pierce:.7,crush:1.3,shadow:.5},look:{k:'skeleton',armor:'plate',w:'greatsword'}},
 abbot:{n:'The Pale Abbot',lvl:6,hp:300,acc:40,def:[36,36,30,44],dr:6,dmg:[12,18],ty:'crush',rec:2.3,xp:900,boss:1,look:{k:'human',cloth:'#e8e4dc',armor:'plate',hood:'#f0ece4',w:'mace',scale:1.15,glow:'#b0d0ff'},ab:['e_drain','e_summon','e_heal']},
 hound:{n:'Ash Hound',lvl:6,hp:56,acc:38,def:[28,30,34,22],dr:2,dmg:[10,15],ty:'fire',rec:1.9,spd:1.3,xp:90,res:{fire:.3,frost:1.5},look:{k:'wolf',fur:'#3a2a22',ember:1}},
 alpha:{n:'Cinderjaw, the Alpha',lvl:8,hp:260,acc:44,def:[34,36,38,28],dr:4,dmg:[15,22],ty:'fire',rec:1.9,spd:1.3,xp:800,boss:1,res:{fire:.2,frost:1.5},look:{k:'wolf',fur:'#2a1a12',ember:1,scale:1.6},ab:['e_fire','e_howl']},
 guard:{n:'Company Guard',lvl:6,hp:70,acc:38,def:[34,30,28,26],dr:6,dmg:[11,17],ty:'pierce',rec:2.4,rng:2,xp:100,look:{k:'human',cloth:'#7a3a22',armor:'mail',helm:1,w:'spear'}},
 sharpshooter:{n:'Company Sharpshooter',lvl:6,hp:50,acc:42,def:[26,26,30,24],dr:3,dmg:[14,20],ty:'pierce',rec:3.4,rng:9,proj:'arrow',xp:100,look:{k:'human',cloth:'#7a3a22',armor:'leather',helm:1,w:'crossbow'}},
 merrow:{n:'Factor Merrow',lvl:8,hp:220,acc:44,def:[36,32,36,34],dr:5,dmg:[13,19],ty:'pierce',rec:2,xp:700,boss:1,look:{k:'human',cloth:'#2a2a40',armor:'brigandine',w:'sword',hat:1,scale:1.05},ab:['e_volley']},
 spider:{n:'Shaft Spider',lvl:6,hp:48,acc:38,def:[28,28,34,20],dr:3,dmg:[10,15],ty:'pierce',rec:2,spd:1.2,xp:85,look:{k:'spider',col:'#3a3028'},ab:['e_web']},
 golem:{n:'Stone Sentinel',lvl:9,hp:180,acc:44,def:[44,46,20,40],dr:10,dmg:[18,26],ty:'crush',rec:3.2,spd:.7,xp:260,res:{slash:.7,pierce:.6,crush:1.3,shock:1.4},look:{k:'golem',col:'#7a7468'},ab:['e_slam']},
 wraith:{n:'Memory Wraith',lvl:9,hp:90,acc:44,def:[38,30,40,36],dr:2,dmg:[14,20],ty:'shadow',rec:2.2,spd:1.1,xp:190,res:{slash:.7,pierce:.7,shadow:.3,arcane:1.4,fire:1.2},look:{k:'shade',col:'#c0a0ff',scale:1.25},ab:['e_drain']},
 royalguard:{n:'Crowned Revenant',lvl:10,hp:130,acc:46,def:[42,40,30,34],dr:8,dmg:[18,25],ty:'slash',rec:2.6,xp:240,res:{pierce:.7,crush:1.3,shadow:.5},look:{k:'skeleton',armor:'plate',w:'spear',crown:1,glow:'#e0c060'}},
 queen:{n:'Aurelle, the Hollow Queen',lvl:12,hp:900,acc:50,def:[44,44,40,50],dr:8,dmg:[20,30],ty:'shadow',rec:2.2,rng:7,proj:'shadow',xp:3000,boss:1,res:{shadow:.4},look:{k:'queen',col:'#e0e8ff',scale:1.6},ab:['e_wail','e_summon','e_drain']},
 barrowwight:{n:'Barrow Wight',lvl:5,hp:64,acc:34,def:[30,30,24,28],dr:4,dmg:[10,15],ty:'slash',rec:2.3,xp:80,res:{shadow:.5,crush:1.3},look:{k:'skeleton',armor:'mail',w:'sword',sh:'kite'}},
 barrowking:{n:'Ulgrath, the Barrow-King',lvl:7,hp:360,acc:42,def:[40,40,28,34],dr:8,dmg:[16,24],ty:'slash',rec:2.8,xp:1000,boss:1,res:{shadow:.4,crush:1.3},look:{k:'skeleton',armor:'plate',w:'greatsword',crown:1,scale:1.4,glow:'#80ffb0'},ab:['e_slam','e_summon']},
 bonethrall:{n:'Bone Thrall',lvl:1,hp:40,acc:30,def:[24,24,18,30],dr:3,dmg:[7,11],ty:'slash',rec:2.3,xp:0,look:{k:'skeleton',armor:'none',w:'sword'}},
 boneknight:{n:'Bone Knight',lvl:5,hp:80,acc:38,def:[34,30,20,30],dr:6,dmg:[12,17],ty:'slash',rec:2.5,xp:0,look:{k:'skeleton',armor:'plate',w:'sword',sh:'kite'}}};
