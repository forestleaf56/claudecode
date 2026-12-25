# src/data: schemas and economy

Pure ES modules, no imports from other folders. `node src/data/validate.mjs` checks every cross reference; add `--economy` for the balance table.

`time.day` counts up from 1 and never resets. `SEASON_DAYS` is 14, so a year is 56 days; day of season is `(day - 1) % 14 + 1`.

## Schemas beyond ARCHITECTURE.md

```js
// economy.js: START, STATION_LEVEL, ZONE_UNLOCKS, HEART_POINTS, HEART_GAINS, MASTERY_XP, HOURS, EFFECTS, xpForServe(), customersPerDay(), menuSlots()
effect = { key /* in EFFECTS */, value, station?, role?, cat? }       // station/role/cat narrow the effect

// recipes.js unlock:
{type:'start'} {type:'level', level} {type:'hearts', regular, hearts} {type:'experiment', hint, level} {type:'quest', quest} {type:'festival', festival}
// `level` on experiments = when all ingredients are purchasable (computed). An experiment succeeds when the player's
// ingredient SET (ids, ignoring counts) equals the recipe's. RECIPE_ORDER = display order.
// season? = 0..3: only orderable in that season.

// ingredients.js: + level (first level the market sells it), stock? (daily market limit for rare goods), desc
// Everything is buyable at `cost`; source 'garden' can also be grown, 'forage'/'gift' are rare (stock-limited).

REGULARS[id] : + pronouns, age, unlock:{type:'start'|'level'|'project'|'quest', ...}, gifts:[ingredientId] (loved gifts), home, ties:{regularId:text}
  chapters[].requires? = { project } | { met: regularId }; chapters[].reward = REWARD; chatter[] = string | { text, season?, weather?, festival?, project?, hearts?, hour?:[from,to] }
STAFF[id]    : + pronouns, hire (cost), wage (per day), traits:[{id,name,desc,effect}], unlock:{type:'level',level} | {type:'hearts',regular,hearts}, lines:{hire,idle:[],tired,levelUp}, stats:{speed,skill,charm} 1..5

REWARD = { money?, gems?, xp?, recipe?:id, items?:{type:n}, ingredients?:{id:n}, staff?:id, pet?:{kind,name,colors}, points?:{regularId:n}, title?:string }

line = { who, text, face }   // who: regular id | staff id | 'hero' | 'odalys' | 'narrator'; face: neutral|happy|joy|sad|angry|surprised|sleepy|love|shy|smug
choice = { text, reply /* string, spoken by the scene's main speaker */, points? }

CROPS[id]    = { id, name, seedCost, days, yield:[min,max], regrow /*0 = replant*/, seasons:[0..3], level, color, desc }   // id === ingredient id; conservatory ignores seasons
PROJECTS[id] = { id, name, desc, level, requires?:projectId, stages:[{ name, cost, items?:{ingredientId:n}, beat:[line] }], bonus:[effect], bonusText, done:[line] }
QUESTS[id]   = { id, kind:'main', name, giver, desc, hint, requires:[questId], level, goals:[goal], reward:REWARD, start:[line], done:[line] }
MAIN_QUESTS  = [questId in order]
ORDER_TEMPLATES[] = { id, name, text /* {who} {recipe} {n} {tag} {item} {crop} */, goal, level, days, reward:{ mult, xpMult, gems? }, season?, thanks }
goal = { type, n?, label, recipe?, tag?, cat?, regular?, item?, itemCat?, crop?, zone?, project?, stage?, festival?, upgrade?, station? }
//  counted since the quest began: serve perfect earn buyItem buyIngredient openCafe endDay talk gift plant water harvest experiment upgrade festival cook
//  checked against current state:  own learn hearts friends level cozy stars menu hire zone project pet master decor

EVENTS[id]   = { id, name, when:'morning'|'open'|'evening', weight, cond?:{season?,weather?,level?,day?,zone?,project?,staff?,pet?,met?}, who, lines:[line], choices?:[{ text, reply, cost?, effects }], effects? }
effects      = { money?, gems?, xp?, ingredients?, items?, points?:{id:n}, hearts?:n /*all present*/, buff?:{ key, value, days }, customers?:n /* extra today */, special?:string }
FESTIVALS[id]= { id, name, season, day /* of season */, major, desc, greeting:[line], recipe, bonus:[effect], music, goal, reward, farewell }
UPGRADES[id] = { id, name, cat:'kitchen'|'service'|'garden'|'comfort'|'business', desc, level, costs:[...], gems?:[...], effect:{ key, per, station? }, notes:[text per level] }
ACHIEVEMENTS[id] = { id, name, desc, cat, stat, target, reward:{gems?,money?}, hidden? }   // unlocks when STATS value >= target
LEVELS[i]    = { level, xp /* to go from the previous level */, total, title?, text, unlocks:[{kind, id?, text?}], reward }
MOOD_LINES[mood] = [string]; mood: greet order orderVague waiting impatient angry leaveAngry eating delicious perfect ok bad pay tip goodbye full rain hot cold snow night cat festive kid elder
REVIEWS[] = { stars:1..5, text, about?:'food'|'service'|'cozy'|'price'|'cat'|'garden' }   // {cafe} {recipe} {hero} placeholders
```
