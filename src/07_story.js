/* ============ STORY: state helpers, companions, quests, echoes, area content ============ */
let G=null;const CH={};
const F=k=>!!(G.flags[k]);const setF=(k,v=1)=>{G.flags[k]=v};
function hero(){return CH[G.roster[0]]}
function inParty(id){return G.party.includes(id)&&!!CH[id]}
function recruited(id){return G.roster.includes(id)}
function heroAttr(k){return stats(hero()).attrs[k]}
function hasQ(q){return G.inv.some(i=>i.qid===q)}
function countQ(q){return G.inv.filter(i=>i.qid===q).length}
function takeQ(q,n=1){for(let i=0;i<n;i++){const ix=G.inv.findIndex(x=>x.qid===q);if(ix>=0)G.inv.splice(ix,1)}}
function give(it,quiet){if(it.q&&ibase(it).s==='use'){const ex=G.inv.find(i=>i.b===it.b&&!i.u&&ibase(i).s==='use');if(ex){ex.q+=it.q;if(!quiet)UI.toast('Received '+itemName(it)+(it.q>1?' ×'+it.q:''));return}}G.inv.push(it);if(!quiet)UI.toast('Received '+itemName(it));SND.play('coin',.5);UI.dirty=1}
function gold(n){if(n>0&&hero().bg==='drifter')n=Math.round(n*1.15);G.gold+=n;if(n>0)UI.toast(`+${n} gold`);SND.play('coin');UI.dirty=1}
function xp(n){gainXP(n)}
function approve(id,n){const c=CH[id];if(!c||!inParty(id))return;c.loyalty+=n;UI.toast(`${c.name} ${n>0?'approves':'disapproves'}${Math.abs(n)>1?' strongly':''}.`);SND.play(n>0?'buff':'ui',.4)}
function areaState(id){id=id||G.area;if(!G.areas[id])G.areas[id]={cleared:{},looted:{},ex:''};return G.areas[id]}
/* ---- Quests ---- */
const QUESTS={
 main:{n:'The Forgetting',s:['Reach the village of Thornwick and find help. Someone was taken from the wagon — you are sure of it.','Speak with Reeve Odda Marsh in Thornwick\'s hall.','Five children have vanished into the Gloamwood. The Reeve suspects the old Mossy Cairn, deep in the east of the wood.','The children are safe. Bring the news to Reeve Odda.','The Pale Choir answers to an Abbot in the Sunken Chapel. Find him, and learn what they are feeding.','The Abbot spoke of a crown beneath Cinderfall Mine. Find a way past the sealed Deep Gate — Factor Merrow holds its key.','The way below the mountain is open. Descend into the Hollow Throne and find Wren.','Decide the fate of the Hollow Crown.','The tale of the Hollow Crown is told.']},
 miller:{n:'A Name in the Flour',s:['Tobin the miller cannot remember his late wife\'s name. Perhaps an echo of her lingers somewhere she loved — the Gloamwood, he thinks.','You have heard Maren\'s echo. Return to Tobin.','Tobin remembers.']},
 wolves:{n:'Wolves at the Fold',s:['Ela the shepherd is losing sheep to the Gloamwood pack. Their den lies in the north of the wood. Kill the pack-mother.','Greymane is dead. Return to Ela with the pelt.','The fold is quiet.']},
 herbs:{n:'Glowcaps for Wenna',s:['Wenna the apothecary needs five glowcaps from the Gloamwood for her remedies.','You have enough glowcaps. Return to Wenna.','Wenna has her glowcaps.']},
 hammer:{n:'The Anvil-Hammer',s:['Garran the smith left his grandfather\'s hammer behind when he quit the Cinderfall Company. It should still be somewhere in the mine shafts.','You found the hammer. Return it to Garran.','The hammer is home.']},
 b_rook:{n:'Bounty: The Crow-King',s:['A bandit chief called Rook preys on the Gloamwood road from the old ruins. Bring proof of his end to the bounty board.','Rook is finished. Claim the bounty at Thornwick\'s board.','Bounty claimed.']},
 b_bog:{n:'Bounty: The Bog-Mother',s:['Something huge stirs in the Gloamwood\'s southern bog. Bring proof of its death to the bounty board.','The Bog-Mother is dead. Claim the bounty at Thornwick\'s board.','Bounty claimed.']},
 b_alpha:{n:'Bounty: Cinderjaw',s:['The Cinderfall Company posts a bounty on the alpha of the ash hounds that infest the deep kennels.','Cinderjaw is dead. Claim the bounty at Thornwick\'s board.','Bounty claimed.']},
 brannoc:{n:'Old Colours',s:['Brannoc recognised the Crow-King\'s voice. Whoever leads the bandits in the Gloamwood ruins, Brannoc knows him.','You have dealt with Captain Hale.']},
 ysolde:{n:'Maud\'s Rest',s:['Ysolde\'s teacher, Old Maud, lies in a grove grave south of the crossing. Something has disturbed her rest. Go there with Ysolde.','Maud\'s rest is settled.']},
 corvin:{n:'Two Lockets',s:['Corvin sold his sister Lissa\'s memories to pay his debts to the Company. She joined the Pale Choir. He thinks she is in the Sunken Chapel.','You found Lissa.']},
 tamsin:{n:'The Collegium\'s Question',s:['Tamsin\'s research notes were taken by the Choir. They should be in the Sunken Chapel\'s library.','You recovered Tamsin\'s notes. Give them to her.','Tamsin has her notes.']},
 hesk:{n:'The Barrow-King\'s Circlet',s:['Mother Hesk asks you to lay the restless Barrow-King Ulgrath down, and bring her his circlet.','Return the circlet to Mother Hesk.','Ulgrath sleeps.']},
 stair:{n:'The Unending Stair',s:['Somewhere in the eastern hills, a stair descends into the mountain with no bottom anyone has found. Each depth is deadlier, and richer.']}};
function qStage(id){return G.quests[id]?G.quests[id].s:-1}
function qStart(id){if(G.quests[id])return;G.quests[id]={s:0,done:false};UI.toast('New quest: '+QUESTS[id].n);SND.play('quest');UI.badge('journal')}
function qSet(id,s){if(!G.quests[id])G.quests[id]={s:0,done:false};if(G.quests[id].s>=s)return;G.quests[id].s=s;UI.toast('Journal updated: '+QUESTS[id].n);SND.play('quest',.6);UI.badge('journal')}
function qDone(id,s){if(!G.quests[id])G.quests[id]={s:0};G.quests[id].s=s!=null?s:QUESTS[id].s.length-1;G.quests[id].done=true;UI.toast('Quest complete: '+QUESTS[id].n);SND.play('quest')}
/* ---- Companions ---- */
const COMPANIONS={
 brannoc:{id:'brannoc',name:'Brannoc',cls:'warden',people:'ashborn',bg:'soldier',attrs:{bra:13,fin:9,vig:13,wit:9,ins:10,ner:12},gear:['mace','kite','mail'],
  look:{k:'human',skin:'#c08a6a',hair:'#8a8278',hs:'shaved',beard:'long',cloth:'#5a4030',cloak:'#4a3020',seed:11,old:1,scar:1,bgc:'#5a3a22'}},
 ysolde:{id:'ysolde',name:'Ysolde',cls:'grove',people:'vael',bg:'faithful',attrs:{bra:10,fin:10,vig:10,wit:14,ins:11,ner:11},gear:['sceptre',null,'hide'],
  look:{k:'human',skin:'#d8b8a0',hair:'#c8c0b0',hs:'braid',ears:1,fem:1,cloth:'#3a5a30',cloak:'#2a4024',seed:22,eyes:'#b0c8d8',bgc:'#2a4a2a',paint:'#4a7a3a'}},
 corvin:{id:'corvin',name:'Corvin',cls:'duelist',people:'hearthkin',bg:'drifter',attrs:{bra:11,fin:14,vig:10,wit:10,ins:12,ner:9},gear:['sword','dagger','leather'],
  look:{k:'human',skin:'#c89070',hair:'#8a3a1a',hs:'short',cloth:'#6a2a2a',cloak:'#2a1a1a',seed:33,smile:1,scale:.88,bgc:'#5a2a1a',eyes:'#5a8a4a'}},
 tamsin:{id:'tamsin',name:'Tamsin',cls:'ember',people:'ashborn',bg:'scholar',attrs:{bra:12,fin:10,vig:9,wit:13,ins:12,ner:10},gear:['wand',null,'robe'],
  look:{k:'human',skin:'#8a5a40',hair:'#1a1210',hs:'topknot',fem:1,cloth:'#6a3a5a',seed:44,eyes:'#3a2a1a',bgc:'#4a2a4a'}},
 hesk:{id:'hesk',name:'Mother Hesk',cls:'bonesinger',people:'hearthkin',bg:'faithful',attrs:{bra:10,fin:9,vig:12,wit:12,ins:11,ner:14},gear:['mace','buckler','leather'],
  look:{k:'human',skin:'#b89078',hair:'#e0e0d8',hs:'long',fem:1,old:1,cloth:'#4a4a3a',hood:'#5a5446',seed:55,scale:.86,bgc:'#3a3a2a',eyes:'#6a6a5a'}}};
function recruit(id){if(recruited(id))return;const d=COMPANIONS[id];const c=mkChar(Object.assign({comp:id,ai:'full'},d));const h=hero();
 while(c.lvl<Math.max(1,h.lvl-(h.lvl>3?1:0))){c.lvl++;c.xp=xpFor(c.lvl);if(c.lvl%2===0)c.pendingT++;else c.pendingA++}c.xp=Math.max(c.xp,xpFor(c.lvl));autoLevel(c);c.hp=stats(c).hpMax;
 CH[id]=c;G.roster.push(id);if(G.party.length<5){G.party.push(id);spawnPartyMember(c)}else UI.toast(`${c.name} waits for you at the Tallow Candle inn.`);
 UI.toast(`${c.name} has joined you.`);SND.play('quest');UI.dirty=1;W.actors=W.actors.filter(a=>a.npcId!==id)}
function autoLevel(c){const order=CLASSES[c.cls].key;while(c.pendingA>0){c.attrs[order[c.pendingA%order.length]]++;c.pendingA--}const prefs=['tough','keen','iron','quick','steel','focus','footing','herb','wind','brute','deadly','prodigy','fleet','blood'];
 while(c.pendingT>0){const t=prefs.find(x=>!c.talents.includes(x));if(!t)break;c.talents.push(t);c.pendingT--}c._sf=-1}
function spawnPartyMember(c){const h=W.party[0]||hero();const n=nearestWalk(W.map,h.x+rnd(-1,1),h.y+rnd(-1,1),5);if(n){c.x=n.x+.5;c.y=n.y+.5}if(!W.actors.includes(c))W.actors.push(c);if(!W.party.includes(c))W.party.push(c)}
/* ---- Echoes ---- */
const ECHOES={
 e_road:{n:'Your Own: The Road North',art:'memory',t:`*A cart-track at evening. Someone beside you on the driver's bench, kicking her heels against the boards, singing a song about a goose who married the moon. She keeps getting the third verse wrong on purpose because it makes you laugh.*\n\n"Wren," you hear yourself say. "Wren, you'll scare the horse."\n\n*Wren. Your sister. The name lands in your chest like a stone in still water. Then the fog closes over the rest.*`},
 e_well:{n:'The Well-Wife',art:'village',t:`*A woman in a coarse grey dress hauls a bucket. Three hundred years of rain have washed her face from the world, but the lantern remembers her hands: raw, red, sure.*\n\n"The priests came down from the mountain today," she tells a neighbour. "Carried lanterns no bigger than a fist, and wouldn't say why. Set one in every shrine from here to the river. Said, 'When the great quiet comes, keep these lit.'"\n\n*She laughs, because it sounds like nonsense. Within the year she will forget her own children's names.*`},
 e_priest:{n:'The Last Lantern-Keeper',art:'chapel',t:`*A priest kneels before this very shrine, back when it had a roof. Her name is Ilsabet. Her hands shake as she seals the lantern behind glass.*\n\n"The Crown takes what is given and what is not. But a lantern holds a memory the way a cup holds water. It does not drink. If ever the Crown wakes, someone must carry what it stole — and give it back."\n\n*She looks straight at you, though she cannot possibly see you.* "Don't drink it. Carry it."`},
 e_hunt:{n:'Hunters of Coramund',art:'forest',t:`*Two Vael hunters crouch at the crossing, silver-eyed and laughing. Banners flash on the mountain road above them.*\n\n"The coronation's tomorrow. Aurelle, they say, is clever enough to rule and sick enough not to do it long."\n\n"Hush. She'll hear you from the mountain."\n\n"She'll not hear anything. Her artificer, Osric, has her locked in a workshop with a circlet she won't let anyone touch."`},
 e_maren:{n:'Maren\'s Bread',art:'forest',t:`*A round woman with flour to her elbows sits on a fallen trunk, eating a heel of bread and watching the light come through the leaves.*\n\n"Tobin, you great ox," she says to someone who isn't there, fondly. "Forty years and you still can't knead. I'll teach you before I go. Then you'll have to remember me every morning, won't you?"\n\n*Her name is Maren. The memory is warm as a hearthstone, and it wants to go home.*`},
 e_promise:{n:'Your Own: The Promise',art:'memory',t:`*Rain on a roof. Wren is nine, and frightened of thunder, and you are holding her hand under the blanket.*\n\n"If I get lost," she whispers, "will you come find me?"\n\n"Always."\n\n"Even if I forget you?"\n\n"Then I'll remember for both of us."\n\n*The memory burns bright and then settles behind your ribs like a second heartbeat.*`},
 e_anselm:{n:'Brother Anselm\'s Grief',art:'chapel',t:`*A Lantern-priest in a plague-year cottage. A woman and a small boy lie very still on a straw pallet. The priest — younger, not yet pale — holds a candle and cannot make it stop shaking.*\n\n"I sat with three hundred dying and told them the light would keep them," he says to the empty room. "Where is mine? Where is my light?"\n\n*Years later he will hear a crown humming under the mountain, promising that grief can be set down like a stone. He will believe it.*`},
 e_osric:{n:'Osric\'s Workshop',art:'throne',t:`*A forge that burns cold blue. An old man with burn-scarred hands bends over a circlet of pale metal, threading it with veins of lumen glass.*\n\n"She asked me for a crown that would let her be remembered," he mutters. "Not one that would remember for everyone. There is a difference. There must be a difference."\n\n*He sets down the tools. On the bench beside him: seven small lanterns, waiting.*`},
 e_crown:{n:'The Coronation',art:'crown',t:`*The great hall beneath the mountain, every lamp lit. Aurelle is young and grey-faced and beautiful. Osric lowers the Hollow Crown onto her brow.*\n\n"Remember me," she says to her people. It is not a request.\n\n*A thousand Vael bow — and something in the room tilts, softly, like a ship turning in its sleep. Somewhere a child forgets the word for 'mother'.*`},
 e_oath:{n:'Ulgrath\'s Oath',art:'barrow',t:`*A huge man in bronze kneels on bare stone, the first king of the Reach, before there was a Coramund or a Crown.*\n\n"Mountain, I take your ash for my fields and your stone for my walls. When I am dead, let my bones guard your roots. Let no one dig where the old fire sleeps."\n\n*Far below his knees, something very old and very cold stirs, and agrees.*`},
 e_singers:{n:'The Barrow-Singers',art:'barrow',t:`*A line of short, broad women in grey hoods walk the barrows at dusk, singing to the dead. The song has no words. It doesn't need them.*\n\n"We sing so they know they're missed," says the eldest to a girl holding her hand. "The dead don't need much. Just to be missed, properly, by someone who knew their name."\n\n*The girl is very young. One day she will be called Mother Hesk.*`},
 e_shard:{n:'The First Shard',art:'mine',t:`*A miner in a tight shaft cracks open a seam and blue light spills over his face. He touches the crystal and goes very still.*\n\n"I— I can taste my nan's honey cakes," he whispers. "I can taste them. She's been dead twenty years."\n\n*He weeps. By the next week the Company has a name for it: lumen. By the next month, a price.*`},
 e_daughter:{n:'Merrow\'s Daughter',art:'mine',t:`*A clerk's office lit by a single shard. Factor Merrow sits with a sleeping girl's hand in his. She is pale and coughing.*\n\n"The physicians in Highmere cost more than the Reach is worth," he tells her softly, though she cannot hear. "So the Reach will pay. One memory at a time. They have so many, love. They won't miss a few."\n\n*Outside, a cart of glowing crates rattles south.*`},
 e_ambush:{n:'Your Own: The Ambush',art:'road',t:`*Fire. The wagon on its side. Masked figures with lumen blades that cut nothing and take everything.*\n\n*Wren screaming your name, and one of the masks bending to her, and you running, and a blade brushing your temple — cold, so cold — and suddenly you cannot remember why you are running, or who is screaming, or*\n\n*— a stone lantern, a shrine, your hand on the glass, light.*\n\n*They took her into the mountain. You know that now. You have always known.*`},
 e_fear:{n:'The Queen\'s Fear',art:'throne',t:`*Aurelle alone in her chamber, coughing blood into silk.*\n\n"My mother was forgotten in a generation. Her mother in half that. Kings are carved on stones and the stones are used for walls." *She stares at the circlet on its cushion.* "I will not be a wall. I will not be nothing. I will be held."\n\n*She does not know yet what the crown will cost. Perhaps she would have paid it anyway.*`},
 e_regret:{n:'Osric\'s Regret',art:'chapel',t:`*The artificer, older than old, sneaking from the mountain with a bag that clinks — seven lanterns.*\n\n"The crown cannot be unmade by force. Shatter it, and every stolen memory scatters like sparks; some will find home, most won't. But a lantern-bearer could take what she wants most — to be remembered — and give her that freely. Then the crown would have no reason to hold anything at all."\n\n*He hides the lanterns in seven shrines. Only one is ever found again.*`},
 e_hush:{n:'The Hushing',art:'dark',t:`*Night falls on Coramund, and doesn't lift.*\n\n*Not darkness — quiet. Vael wander the streets holding tools they no longer know how to use. A smith stares at his anvil. A mother stares at her child. Nobody screams; they have forgotten what screaming is for.*\n\n*In the throne room, Aurelle is perfectly, endlessly remembered — by a crown — and by no one else at all.*\n\n*The mountain closes its doors.*`}};
/* ---- NPC looks ---- */
const LOOK={
 odda:{k:'human',skin:'#c8a080',hair:'#9a9088',hs:'long',fem:1,old:1,cloth:'#4a4a6a',cloak:'#3a3a5a',seed:101,bgc:'#3a3a5a'},
 mabry:{k:'human',skin:'#d8a888',hair:'#6a3a1a',hs:'bald',beard:'short',cloth:'#7a6a4a',seed:102,smile:1,bgc:'#6a4a2a'},
 garran:{k:'human',skin:'#a87050',hair:'#2a1a10',hs:'short',beard:'long',cloth:'#4a3a2a',armor:'leather',seed:103,bgc:'#5a2a1a',scar:1},
 wenna:{k:'human',skin:'#e0c0a8',hair:'#a05a2a',hs:'braid',fem:1,cloth:'#5a6a3a',seed:104,bgc:'#3a4a2a'},
 tobin:{k:'human',skin:'#d0a888',hair:'#d0d0c8',hs:'bald',beard:'short',old:1,cloth:'#8a8070',seed:105,bgc:'#6a5a3a'},
 ela:{k:'human',skin:'#b08060',hair:'#3a2a1a',hs:'long',fem:1,cloth:'#6a5a3a',cloak:'#4a5a3a',seed:106,bgc:'#4a5a3a'},
 vell:{k:'human',skin:'#e8d8c8',hair:'#e8e4dc',hs:'shaved',fem:1,cloth:'#d8d4c8',hood:'#e8e4d8',seed:107,bgc:'#8a8a9a',eyes:'#a0b0c0'},
 pim:{k:'human',skin:'#e0b090',hair:'#c08040',hs:'short',cloth:'#5a6a8a',seed:108,scale:.7,smile:1,bgc:'#4a5a7a'},
 villager:{k:'human',skin:'#c89878',hair:'#5a3a1a',hs:'short',cloth:'#6a5a3a',seed:109},
 tess:{k:'human',skin:'#d8a888',hair:'#3a2a1a',hs:'braid',fem:1,cloth:'#6a4a3a',seed:110,scale:.75,bgc:'#4a3a2a'},
 hollis:{k:'human',skin:'#d8d0c0',hair:'#ddd',hs:'shaved',cloth:'#d8d4c8',hood:'#e8e4d8',seed:111,bgc:'#7a7a8a',eyes:'#8a9aaa'},
 lissa:{k:'human',skin:'#e0c0a0',hair:'#a84a20',hs:'long',fem:1,cloth:'#d8d4c8',hood:'#d8d4c8',seed:112,bgc:'#8a7a7a',eyes:'#6a9a5a'},
 abbot:{k:'human',skin:'#e8e0d8',hair:'#f0f0f0',hs:'bald',old:1,cloth:'#e8e4dc',armor:'plate',hood:'#f0ece4',seed:113,glow:'#b0d0ff',bgc:'#5a6a8a',eyes:'#b0d0ff'},
 dusk:{k:'human',skin:'#8a6048',hair:'#3a3a3a',hs:'short',cloth:'#7a3a22',armor:'mail',helm:1,seed:114,bgc:'#5a2a1a',scar:1},
 merrow:{k:'human',skin:'#d0b098',hair:'#5a5a5a',hs:'short',cloth:'#2a2a40',armor:'brigandine',hat:1,seed:115,bgc:'#2a2a4a',eyes:'#4a4a5a'},
 rook:{k:'human',skin:'#a08068',hair:'#5a5a5a',hs:'short',beard:'short',old:1,cloth:'#1a1a22',armor:'brigandine',mask:'#202028',beak:1,seed:116,bgc:'#1a1a2a',scar:1},
 queen:{k:'queen',col:'#e0e8ff',seed:117,bgc:'#2a2a5a'},
 wren:{k:'human',skin:'#d8b090',hair:'#6a4020',hs:'braid',fem:1,cloth:'#8a7a6a',seed:118,scale:.85,bgc:'#3a3a6a',glow:'#a0c0ff'},
 maud:{k:'shade',col:'#a0ffc0',seed:119,bgc:'#2a4a3a'},
 hale:{k:'human',skin:'#a08068',hair:'#5a5a5a',hs:'short',beard:'short',old:1,cloth:'#1a1a22',armor:'brigandine',seed:120,bgc:'#1a1a2a',scar:1}};
const AT=(poi,dx=0,dy=0)=>({poi,dx,dy});
/* ---- Area content ---- */
const CONTENT={
 road:{
  npcs:[],
  foes:[{id:'amb',at:AT('wreck',3,1),foes:['raider','raider'],aggro:1,cond:()=>F('introDone')},
   {id:'camp',at:AT('camp',0,1),foes:['bandit','bandit','bandit_archer']},
   {id:'gate',at:AT('gate',-4,1),foes:['raider','raider_archer','raider']}],
  chests:[{id:'wreck',at:AT('wreck',-2,-2),items:()=>[mkItem('draught',0,[],{q:2}),mkItem('campkit',0,[],{q:1})],gold:20,label:'Spilled cargo'},{id:'campc',at:AT('camp',2,-1),items:()=>[randomLoot(2,20),mkItem('draught',0,[],{q:1})],gold:45,label:'Bandit strongbox'}],
  echoes:[['e_road',AT('shrine',0,2)]],
  exits:[{at:AT('gate',1,0),to:'thornwick',label:'Road to Thornwick'}],
  enter(){if(!F('introDone'))later(.6,()=>storyIntro())}},
 thornwick:{
  npcs:[{id:'odda',n:'Reeve Odda Marsh',at:AT('hall',0,1.4),look:LOOK.odda,dlg:'odda',q:()=>[1,3].includes(qStage('main'))||(qStage('main')===4&&F('abbotDone')&&!F('reeveAfterChapel'))?'!':null},
   {id:'mabry',n:'Mabry the Innkeeper',at:AT('inn',0,1),look:LOOK.mabry,dlg:'mabry'},
   {id:'garran',n:'Garran the Smith',at:AT('smithy',0,1.2),look:LOOK.garran,dlg:'garran',q:()=>!G.quests.hammer?'!':hasQ('hammer')?'?':null},
   {id:'wenna',n:'Wenna the Apothecary',at:AT('apoth',1.5,0),look:LOOK.wenna,dlg:'wenna',q:()=>!G.quests.herbs?'!':(countQ('glowcap')>=5&&!G.quests.herbs.done)?'?':null},
   {id:'tobin',n:'Tobin the Miller',at:AT('mill',0,2),look:LOOK.tobin,dlg:'tobin',wander:1.5,q:()=>!G.quests.miller?'!':qStage('miller')===1?'?':null},
   {id:'ela',n:'Ela the Shepherd',at:AT('fold',-1,0),look:LOOK.ela,dlg:'ela',wander:2,q:()=>!G.quests.wolves?'!':qStage('wolves')===1?'?':null},
   {id:'vell',n:'Sister Vell',at:AT('square',2,2),look:LOOK.vell,dlg:'vell',barks:['Set down your grief. The Choir will carry it.','What would you give, to never hurt again?','The Hush is coming. It is gentle.'],cond:()=>!F('vellGone')},
   {id:'pim',n:'Pim',at:AT('square',-2,1),look:LOOK.pim,dlg:'pim',wander:3,barks:['Have you seen my mum? She was just here...','I drew a horse! I think it was a horse.','Do you know my name? I keep checking.']},
   {id:'corvin',n:'Corvin',at:AT('inn',3,1.5),look:COMPANIONS.corvin.look,dlg:'rec_corvin',cond:()=>!recruited('corvin'),barks:['Dice, friend? No? Wise.']},
   {id:'tamsin',n:'Tamsin',at:AT('shrine',1.5,2),look:COMPANIONS.tamsin.look,dlg:'rec_tamsin',cond:()=>!recruited('tamsin'),barks:['Fascinating. Absolutely fascinating.']},
   {id:'v1',n:'Villager',at:AT('square',-3,-3),look:Object.assign({},LOOK.villager,{seed:131,cloth:'#5a4a6a'}),dlg:'villager',wander:4,barks:['My husband keeps calling me by his sister\'s name.','Is it Firstday? It feels like Firstday.','The Reeve will sort it. She always does.']},
   {id:'v2',n:'Villager',at:AT('smithy',-3,3),look:Object.assign({},LOOK.villager,{seed:132,fem:1,hs:'long',hair:'#c09040',cloth:'#7a4a3a'}),dlg:'villager',wander:4,barks:['I found a letter in my own hand. I don\'t remember writing it.','Masks on the road again, they say.']},
   {id:'guardv',n:'Militia Guard',at:AT('exit_e',-3,0),look:{k:'human',skin:'#c09070',hair:'#4a3a2a',hs:'short',cloth:'#4a4a6a',armor:'leather',helm:1,seed:133},dlg:'villager',barks:['Keep your wits, traveller. Literally.']}],
  foes:[{id:'raid',at:AT('square',3,-2),foes:['raider','raider','zealot','raider_archer','cantor'],aggro:1,cond:()=>F('raidStart')&&!F('raidDone'),onClear:()=>{setF('raidDone');later(1,()=>talk('raidEnd'))}}],
  chests:[{id:'innbarrel',at:AT('inn',3,-1),items:()=>[mkItem('draught',0,[],{q:1})],gold:5,label:'Barrel',look:'crate'}],
  echoes:[['e_well',AT('square',-1,-2)],['e_priest',AT('shrine',-1,1.5)]],
  objs:[{k:'board',at:AT('board',0,0),label:'Bounty Board',use:()=>talk('board')}],
  exits:[{at:AT('exit_e',0,0),to:'world',label:'Travel'},{at:AT('exit_n',0,0),to:'world',label:'Travel'},{at:AT('entry',0,0),to:'world',label:'Travel'}],
  enter(){if(qStage('main')===0){qSet('main',1)}if(F('abbotKilled')&&!F('raidStart')&&!F('raidDone')){setF('raidStart');later(.5,()=>{talk('raidStart')})}}},
 gloamwood:{
  npcs:[{id:'ysolde',n:'Ysolde',at:AT('hut',1.5,1.5),look:COMPANIONS.ysolde.look,dlg:'rec_ysolde',cond:()=>!recruited('ysolde')},
   {id:'tess',n:'Tess Tanner',at:AT('cairn',2,-2),look:LOOK.tess,dlg:'tess',cond:()=>!F('kidsSaved')||!F('kidsHome'),q:()=>F('cairnClear')&&!F('kidsSaved')?'!':null},
   {id:'maud',n:'The Shade of Old Maud',at:AT('grave',0,-1.5),look:LOOK.maud,dlg:'maud',cond:()=>F('graveClear')&&!F('maudDone')}],
  foes:[{id:'wolves1',at:AT('crossing',6,-7),foes:['wolf','wolf','wolf']},
   {id:'den',at:AT('den',0,0),foes:['greymane','wolf','wolf'],onClear:()=>{dropLoot(W.map.pois.den[0]+.5,W.map.pois.den[1]+.5,[mkQuest('wolfpelt'),mkUnique('wolfcloak')],30);if(G.quests.wolves)qSet('wolves',1)}},
   {id:'rook',at:AT('ruins',1,1),foes:['rook','bandit','bandit','bandit_archer','bandit_archer'],cond:()=>!F('rookDone'),noAggroUntilTalk:1,
    onClear:()=>{setF('rookDone');dropLoot(W.map.pois.ruins[0]+.5,W.map.pois.ruins[1]+.5,[mkQuest('rookhead'),mkUnique('rookbow')],60);if(!G.quests.b_rook)qStart('b_rook');qSet('b_rook',1);if(G.quests.brannoc&&!G.quests.brannoc.done)qDone('brannoc')}},
   {id:'bog',at:AT('bog',0,0),foes:['bogmother','wight','wight'],onClear:()=>{dropLoot(W.map.pois.bog[0]+.5,W.map.pois.bog[1]+.5,[mkQuest('bogtooth'),mkUnique('bogcrown')],50);if(!G.quests.b_bog)qStart('b_bog');qSet('b_bog',1)}},
   {id:'wights',at:AT('bog',-6,-6),foes:['wight','wight']},
   {id:'cairn',at:AT('cairn',-2,0),foes:['zealot','zealot','cantor','raider','raider'],cond:()=>!F('cairnClear'),onSpot:()=>{if(!F('hollisTalk')){setF('hollisTalk');talk('hollis')}},onClear:()=>{setF('cairnClear');UI.toast('The cairn is clear. The children are here.')}},
   {id:'grave',at:AT('grave',0,1),foes:['shade','shade','shade'],cond:()=>!F('graveClear'),onClear:()=>{setF('graveClear');if(inParty('ysolde'))later(1,()=>talk('ysolde_grave'))}}],
  chests:[{id:'denc',at:AT('den',2,-2),items:()=>[randomLoot(3,10)],gold:25,label:'Gnawed satchel'},{id:'bogc',at:AT('bog',3,2),items:()=>[randomLoot(4,25),mkItem('greater',0,[],{q:1})],gold:40,label:'Drowned chest'},
   {id:'cairnc',at:AT('cairn',3,1),items:()=>[randomLoot(4,30),mkItem('firebomb',0,[],{q:2})],gold:60,label:'Choir coffer'},{id:'ruinc',at:AT('ruins',-2,-2),items:()=>[randomLoot(3,20)],gold:35,label:'Old chest'}],
  echoes:[['e_hunt',AT('crossing',1,-2)],['e_maren',AT('hut',6,6)],['e_promise',AT('cairn',3,-3)]],
  herbs:[[8,30],[20,12],[27,30],[38,14],[44,28],[14,40],[30,40]],
  exits:[{at:AT('entry',0,0),to:'world',label:'Leave the Gloamwood'}],
  triggers:[{id:'t_rook',at:AT('ruins',0,0),r:7,fn:()=>{if(!F('rookDone')&&!F('rookTalk')){setF('rookTalk');talk('rook')}}},{id:'t_wood',at:AT('crossing',0,0),r:4,fn:()=>{if(!F('woodBark')){setF('woodBark');const c=W.party.find(a=>a.comp);if(c)bark(c,'Too quiet. The birds have forgotten how to sing.')}}}]},
 chapel:{
  npcs:[{id:'lissa',n:'Lissa',at:AT('cells',2,1),look:LOOK.lissa,dlg:'lissa',cond:()=>!F('lissaDone'),q:()=>G.quests.corvin&&!G.quests.corvin.done?'!':null},
   {id:'abbot',n:'The Pale Abbot',at:AT('sanctum',0,-1),look:LOOK.abbot,dlg:'abbot',cond:()=>!F('abbotDone'),q:()=>'!'}],
  foes:[{id:'nave',at:AT('nave',0,1),foes:['zealot','zealot','cantor']},{id:'library',at:AT('library',1,1),foes:['shade','shade','shade']},
   {id:'cells',at:AT('cells',-2,0),foes:['zealot','zealot','raider']},{id:'ossuary',at:AT('ossuary',0,0),foes:['hollowknight','shade','shade']},
   {id:'crypt',at:AT('crypt',0,0),foes:['hollowknight','hollowknight']},
   {id:'sanctum',at:AT('sanctum',0,1),foes:['abbot','cantor','cantor'],cond:()=>F('abbotFight')&&!F('abbotDone'),aggro:1,onClear:()=>{setF('abbotDone');setF('abbotKilled');dropLoot(W.map.pois.sanctum[0]+.5,W.map.pois.sanctum[1]+.5,[mkUnique('abbotmace'),mkUnique('censer')],120);later(1,()=>talk('abbotAfter'))}}],
  chests:[{id:'libc',at:AT('library',-1,-1),items:()=>[mkQuest('notes'),randomLoot(5,30)],gold:30,label:'Locked lectern',lock:12},{id:'cryptc',at:AT('crypt',0,2),items:()=>[randomLoot(6,45),randomLoot(6,20)],gold:80,label:'Sealed sarcophagus',look:'sarc'},
   {id:'ossc',at:AT('ossuary',2,-2),items:()=>[mkItem('greater',0,[],{q:1}),randomLoot(5,15)],gold:30,label:'Reliquary'}],
  echoes:[['e_anselm',AT('nave',-1,-2)],['e_osric',AT('library',2,-1)],['e_crown',AT('crypt',-2,-1)]],
  exits:[{at:AT('entry',0,1),to:'world',label:'Leave the Chapel'}],
  triggers:[{id:'t_chap',at:AT('entry',0,0),r:3,fn:()=>{if(!F('chapelIn')){setF('chapelIn');const c=W.party.find(a=>a.comp==='tamsin')||W.party.find(a=>a.comp);if(c)bark(c,c.comp==='tamsin'?'Pre-Hushing stonework. Mind your feet — and your memories.':'Smells like candle-smoke and old regrets.')}}}]},
 barrow:{
  npcs:[{id:'hesk',n:'Mother Hesk',at:AT('entry',1.5,1),look:COMPANIONS.hesk.look,dlg:'rec_hesk',cond:()=>!recruited('hesk')||(G.quests.hesk&&qStage('hesk')===1&&!inParty('hesk')),q:()=>!G.quests.hesk?'!':qStage('hesk')===1?'?':null}],
  foes:[{id:'hall',at:AT('hall',0,0),foes:['barrowwight','barrowwight','barrowwight']},{id:'tombs',at:AT('tombs',0,0),foes:['barrowwight','barrowwight','shade','shade']},
   {id:'ring',at:AT('ring',0,0),foes:['hollowknight','barrowwight','barrowwight']},
   {id:'king',at:AT('throne',0,0),foes:['barrowking'],onClear:()=>{dropLoot(W.map.pois.throne[0]+.5,W.map.pois.throne[1]+1.5,[mkQuest('kingcrown'),mkUnique('kingsbane')],90);if(G.quests.hesk)qSet('hesk',1);if(inParty('hesk'))later(1,()=>talk('hesk_king'))}}],
  chests:[{id:'tombc1',at:AT('tombs',-2,-2),items:()=>[randomLoot(6,40)],gold:50,label:'Burial urn',look:'sarc'},{id:'tombc2',at:AT('ring',2,2),items:()=>[randomLoot(6,30),mkItem('elixir',0,[],{q:1})],gold:40,label:'Grave-goods',look:'sarc'}],
  echoes:[['e_oath',AT('throne',2,1)],['e_singers',AT('hall',-2,-1)]],
  exits:[{at:AT('entry',0,1),to:'world',label:'Leave the Barrows'}]},
 mine:{
  npcs:[{id:'dusk',n:'Foreman Dusk',at:AT('camp',1,1),look:LOOK.dusk,dlg:'dusk',cond:()=>!F('companyHostile')},
   {id:'cguard',n:'Company Guard',at:AT('camp',-2,1),look:{k:'human',skin:'#a07858',hair:'#3a2a1a',hs:'short',cloth:'#7a3a22',armor:'mail',helm:1,seed:150},dlg:'villager',cond:()=>!F('companyHostile'),barks:['Keep your hands where I can see them.','Lumen\'s Company property. All of it.']},
   {id:'merrow',n:'Factor Merrow',at:AT('office',0,0),look:LOOK.merrow,dlg:'merrow',cond:()=>!F('merrowDone'),q:()=>'!'}],
  foes:[{id:'shafts',at:AT('shafts',0,0),foes:['spider','spider','spider']},{id:'nest',at:AT('nest',0,0),foes:['spider','spider','spider','spider']},
   {id:'kennels',at:AT('kennels',0,0),foes:['alpha','hound','hound','hound'],onClear:()=>{dropLoot(W.map.pois.kennels[0]+.5,W.map.pois.kennels[1]+.5,[mkQuest('alphaeye'),mkUnique('alphafang')],80);if(!G.quests.b_alpha)qStart('b_alpha');qSet('b_alpha',1)}},
   {id:'vault',at:AT('vault',0,1),foes:['guard','guard','sharpshooter'],cond:()=>!F('merrowAlly')},
   {id:'campguard',at:AT('camp',0,0),foes:['guard','guard','sharpshooter'],aggro:1,cond:()=>F('companyHostile')},
   {id:'office',at:AT('office',0,1),foes:['merrow','guard','guard'],aggro:1,cond:()=>F('merrowFight')&&!F('merrowDone'),onClear:()=>{setF('merrowDone');setF('merrowKilled');dropLoot(W.map.pois.office[0]+.5,W.map.pois.office[1]+.5,[mkQuest('deepkey'),mkUnique('merrow_ring')],200);qSet('main',5)}},
   {id:'deeph',at:AT('deepgate',0,2),foes:['hound','hound','spider']}],
  chests:[{id:'hamc',at:AT('shafts',2,-1),items:()=>[mkQuest('hammer'),randomLoot(7,20)],gold:30,label:'Abandoned tool-chest',look:'crate'},
   {id:'vaultc',at:AT('vault',0,-1),items:()=>[mkQuest('ledger'),randomLoot(8,50),randomLoot(8,30)],gold:150,label:'Lumen strongbox',lock:15},
   {id:'nestc',at:AT('nest',2,2),items:()=>[randomLoot(7,35),mkItem('greater',0,[],{q:2})],gold:60,label:'Cocooned pack'}],
  echoes:[['e_shard',AT('shafts',-2,1)],['e_daughter',AT('office',-2,-1)],['e_ambush',AT('deepgate',0,-1)]],
  objs:[{k:'gate',at:AT('deepgate',0,-2.5),label:'The Deep Gate',use:()=>talk('deepgate')}],
  exits:[{at:AT('entry',0,1),to:'world',label:'Leave the mine'}],
  enter(){if(qStage('main')===4&&F('abbotDone'))qSet('main',5)}},
 throne:{
  npcs:[{id:'queen',n:'Aurelle',at:AT('throne',0,-1.5),look:LOOK.queen,dlg:'queen',cond:()=>!F('queenTalk'),q:()=>'!'},
   {id:'wren',n:'Wren',at:AT('throne',0,-3.2),look:LOOK.wren,dlg:'wren',cond:()=>!F('endingStart')}],
  foes:[{id:'gallery',at:AT('gallery',0,0),foes:['wraith','wraith']},{id:'names',at:AT('names',0,0),foes:['golem','golem']},
   {id:'loft',at:AT('loft',0,0),foes:['royalguard','royalguard','wraith']},{id:'vigil',at:AT('vigil',0,0),foes:['royalguard','royalguard','golem']},
   {id:'ante',at:AT('ante',0,0),foes:['wraith','wraith','wraith']},
   {id:'qfight',at:AT('throne',0,1),foes:['queen'],aggro:1,cond:()=>F('queenFight')&&!F('queenBeaten'),onClear:()=>{setF('queenBeaten');later(1.5,()=>talk('ending'))}}],
  chests:[{id:'thc1',at:AT('vigil',2,-2),items:()=>[mkUnique('aurelle_plate'),randomLoot(11,40)],gold:200,label:'Royal coffer'},{id:'thc2',at:AT('loft',-2,2),items:()=>[randomLoot(11,50),mkItem('greater',0,[],{q:2})],gold:120,label:'Choir chest'}],
  echoes:[['e_fear',AT('names',2,2)],['e_regret',AT('loft',-1,-2)],['e_hush',AT('ante',2,0)]],
  exits:[{at:AT('entry',0,1),to:'mine',label:'Climb back to the mine'}],
  enter(){if(qStage('main')<6)qSet('main',6);if(!F('throneIn')){setF('throneIn');later(.8,()=>talk('throneEnter'))}}},
 stair:{npcs:[],foes:[],chests:[],echoes:[],exits:[]}};
/* ---- world map ---- */
const WMAP={road:{n:'The Old Ash Road',open:()=>true},thornwick:{n:'Thornwick',open:()=>F('introDone')},gloamwood:{n:'The Gloamwood',open:()=>qStage('main')>=1},
 chapel:{n:'The Sunken Chapel',open:()=>qStage('main')>=3||F('chapelKnown')},barrow:{n:'The Greyfell Barrows',open:()=>F('barrowKnown')},
 mine:{n:'Cinderfall Mine',open:()=>qStage('main')>=4&&F('abbotDone')||F('mineKnown')},throne:{n:'The Hollow Throne',open:()=>F('throneIn')},stair:{n:'The Unending Stair',open:()=>F('stairKnown')}};
