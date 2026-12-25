// Runtime API reference for UI / audio / view authors (comments only; the contract is ARCHITECTURE.md, these are the details).
//
// game.state                saved JSON. Extra fields beyond the contract: display:[{recipe,quality,n}], jobs:[...], reviews:[{day,name,stars,text}],
//                           orders:[{id,name,text,thanks,goal,progress,days,reward}] (daily requests), offers:[order] (up to 3 to accept), buffs:[{key,value,until}],
//                           projects:{id: finished stages}, gifts:{projectId:{money,items}} handed over toward the current stage
//                           quests.active:[{id,progress:[n per goal],ready,announced}], history:[{day,money,served,stars}], today:{served,earned,tips,spent,...}
// game.entities             { hero, customers:[], staff:[], pets:[], passers:[] }
//   entity                  { id, kind:'hero'|'customer'|'regular'|'staff'|'pet'|'passer', name, look, x, z, heading(rad, 0=+z), anim, face, held:[serve], sit:{y}|null, bubble|null }
//   bubble                  { kind:'order' (wants to order) | 'wait' (recipe, patience 0..1) | 'eat' | 'chat' | 'heart' | 'angry' | 'pay' | 'zzz' | 'talk' (regular has a story) | 'happy', recipe?, patience? }
// game.jobs                 [{ uid (station), slot, recipe, progress 0..1, quality:'perfect'|'great'|'good'|'ok', state:'working'|'ready', count, by }]
// game.minigame             { stationUid, recipe, kind } while a minigame is open, else null
// game.scene                current dialogue scene or null: { id, title, speaker, lines:[{who,text,face}], choices?:[{text,reply}], kind:'chapter'|'chat'|'event'|'quest'|'festival'|'project' }
// game.nearest              { kind, id, label, x, z, verb } | null.  kinds: serve order register collect dish station display plot regular customer pet staff zone sign
// game.lastReport           evening summary: { day, served, lost, earned, tips, spent, wages, net, stars, bestRecipe, reviews, xp, levelUps, regulars, tomorrow:{weather, festival, regulars} }
//
// events beyond the contract
//   'panel' {panel, ...}    hero interacted with something that needs a screen: {panel:'cook', stationUid, station} {panel:'plot', plot} {panel:'zone', id}
//                           {panel:'regular', id} {panel:'staff', id} {panel:'pet', id} {panel:'menu'} {panel:'display', uid} {panel:'pantry', uid}
//   'style'                 wallpaper / floor / item style changed         'dirty:items' {}   furniture list changed
//   'order:taken' {entity}  'dish:clear' {x,z}  'dish:drop' {x,z}  'review' {review}  'time:closing'  'stock:low' {id}
//   'event:start' {event}   'staff:level' {id, level}  'quest:progress' {id}  'quest:ready' {id}  'pet:pat' {id}
//
// act extras beyond the contract
//   endDialogue()  acceptOrder(i)  declineOrder(i)  setCafeName(s)  setHero({name,look})  setItemStyle(uid,style)  restock()  cook(stationUid,recipeId,{auto:true})
//   buyIngredients({id:n})  releasePlot(i)  putAway() (held dishes -> display)  skipToEvening()  pat(petId)  startFestival()  upgradeStation(uid)
// game.query extras
//   cookable(stationId) -> [recipeId]   canCook(recipeId) -> {ok,reason}   price(recipeId)   menuSlots()  upgradeCost(id)  itemPrice(type)  marketList()
//   questList() -> [{id,quest,progress,goals:[{label,n,target,done}],ready}]   projectInfo(id)   staffPool()  regularInfo(id)  unlocksAt(level)  forecast(n)  demand()
export {};
