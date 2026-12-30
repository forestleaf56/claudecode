// Dev views for every screen: dev.html?view=ui&screen=title|hud|recipes|... Uses the real simulation with a well played save.
import { createUI } from './index.js';
import { createInput } from '../input/index.js';
import { createGame } from '../game/index.js';
import { bus } from '../core/bus.js';
import { db } from './db.js';

export function seasoned(game, { level = 14, day = 18 } = {}) {
  const s = game.state; s.level = level; s.xp = Math.round((game.derived.xpPrev + game.derived.xpNext) / 2); s.money = 4280; s.gems = 17; s.stars = 4.3; s.time.day = day; s.time.season = Math.floor((day - 1) / 14) % 4; s.zones.garden = true;
  for (const r of Object.values(db.RECIPES)) if ((r.unlock?.type === 'level' && r.unlock.level <= level) || r.unlock?.type === 'start') s.recipes[r.id] ||= { known: true, mastery: (r.id.length * 13) % 160, stars: r.id.length % 5, onMenu: false };
  Object.values(s.recipes).forEach((r, i) => { r.onMenu = i % 6 === 0 && i < 50; }); Object.values(db.INGREDIENTS).forEach((i, k) => { if (i.level <= level && k % 4) s.pantry[i.id] = (k * 7) % 17; });
  Object.keys(db.REGULARS).slice(0, 13).forEach((id, i) => { s.regulars[id] = { met: true, points: db.eco.HEART_POINTS[i % 9] + 4, hearts: i % 9, chapter: Math.min(2, i % 3), gifts: 1, lastVisit: day - 1 }; });
  const crops = Object.values(db.CROPS).filter((c) => c.level <= level); for (let i = 0; i < 6; i++) if (i !== 4) s.garden[i] = { crop: crops[i % crops.length].id, growth: [1, 0.4, 0.75, 0.15, 0, 1][i], watered: i % 2 === 0 };
  Object.keys(db.STAFF).slice(0, 2).forEach((id, i) => { s.staff[id] = { hired: true, role: i ? 'server' : 'cook', level: 3 + i, xp: 0, mood: 0.8 }; }); s.projects.fountain = 1;
  s.reviews = [{ day, name: 'Bram Oakhollow', stars: 5, text: 'Good bread. Straight shelves. Will return.' }, { day, name: 'Pip', stars: 4, text: 'The cat sat on my book, which was the best part.' }]; s.history = Array.from({ length: 12 }, (_, i) => ({ day: i + 5, net: 90 + ((i * 57) % 210), served: 14, stars: 4 }));
  return game;
}
const REPORT = (d) => ({ day: d, served: 23, lost: 1, earned: 412, tips: 63, spent: 88, wages: 36, net: 351, stars: 4.4, bestRecipe: 'honeyToast', reviews: [{ name: 'Sunniva', stars: 5, text: 'I came for tea and stayed for the afternoon.' }, { name: 'Rafe', stars: 4, text: 'Good chairs.' }], xp: 164, levelUps: 0, regulars: ['bram', 'pip'], tomorrow: { weather: 'rain', festival: null, regulars: ['gus', 'maud'] } });

export async function ui({ engine, params, fx }) {
  const game = createGame({ bus }), input = createInput({ bus, canvas: document.getElementById('c') }); if (!params.fresh) seasoned(game);
  const ctx = { game, bus, input, engine, fx, audio: null, save: { read: () => null, write: () => true }, hasSave: !params.fresh, savedAt: Date.now() - 3.6e6, playing: false, noTitle: true, store() {} };
  const app = createUI(ctx); ctx.ui = app; const U = app.U; engine.rig.look(6, 5.5, { snap: true }); let env = null;
  if (params.world) { const { createEnvironment } = await import('../world/environment.js'); env = createEnvironment({ scene: engine.scene, engine, fx }); env.applyState(game.state); }
  app.loading(1, 'Door is open'); app.ready();
  /** switch screens without reloading: __show('recipes', {filter}) */
  const show = (name, o = {}) => {
    U.closeAll(); for (const e of document.querySelectorAll('.fest,.banner,.toast')) e.remove(); if (o.device) bus.emit('device', { device: (input.device = o.device) }); if (name === 'title' || name === 'creator' || name === 'credits') U.setPlaying(false); else U.setPlaying(true);
    game._G.sceneQueue.length = 0; game._G.scene = null; game._G.resume = null; U.scenes.hushed();
    const S = U.scenes; switch (name) {
      case 'hud': if (game.state.time.phase === 'prep') game.act.openCafe(); for (let i = 0; i < 30 * (o.sec || 40); i++) game.update(1 / 30); break;
      case 'early': { game.newGame({ seed: 3 }); const calm = () => { while (game.scene) game.act.endDialogue(); }, run = (n, f) => { for (let i = 0; i < n; i++) { calm(); game.update(1 / 20); if (f?.()) return; } }; run(5); U.closeAll(); if (o.step === 'prep') break; game.act.openCafe(); const L = () => game.query.objective(); run(900, () => L()?.kind === 'order'); U.closeAll(); if (o.step === 'cook' || o.step === 'news') { const q = L(), e = game.entities.customers.find((c) => c.id === q?.id); if (e) game.act.interact({ kind: 'customer', id: e.id, x: e.x, z: e.z }); run(500, () => L()?.kind === 'cook'); U.closeAll(); } if (o.step === 'news') { U.scenes.hushed(); U.toast('Bram Oakhollow came in for the first time', 'heart', 'good'); U.toast('A new page has been added to the almanac', 'quest', 'good'); S.banner('trophy', 'Adequate, Says Maud', 'Reach a 4 star rating.'); } break; }
      case 'title': S.title(); break; case 'creator': S.creator(false); break; case 'settings': S.settings(); break; case 'pause': S.pause(); break; case 'credits': S.credits(); break; case 'loading': app.loading(0.6, 'Setting the tables'); break;
      case 'dialogue': bus.emit('dialogue', { scene: { id: 'x', kind: 'chapter', title: 'Level', speaker: 'bram', lines: [{ who: 'bram', face: 'neutral', text: 'Built that shelf eleven years ago. It has not moved. I check.' }], choices: o.choices === false ? undefined : [{ text: 'They are beautiful shelves.', reply: 'They are straight. ... Thank you.' }, { text: 'Could you look at the door, too?', reply: 'Door is shy.' }] } }); break;
      case 'dialogue3': bus.emit('dialogue', { scene: { id: 'y', kind: 'chapter', title: 'The Long Way Round', speaker: 'maud', lines: [{ who: 'maud', face: 'happy', text: 'Forty-four years of letters, and not one of them lost. There was a goose, once, and a very long afternoon, and I would rather you did not ask the goose about it.' }], choices: [{ text: 'I would never ask the goose. You have my word on that.', reply: 'Good.' }, { text: 'What did the letter say?', reply: 'It said please.' }, { text: 'Shall I put the kettle on while you tell me?', reply: 'Now you are talking.' }] } }); break;
      case 'prompts': game.state.quests.active = [{ id: 'm03', progress: [0, 0], n: [0, 0] }]; for (let i = 0; i < 40; i++) { const st = game.state.items.find((q) => db.ITEMS[q.type].station === 'espresso'); game.entities.hero.x = st.x; game.entities.hero.z = st.z + 1; game.update(1 / 30); } break;
      case 'toasts': U.book.open('recipes'); U.toast('Oat Milk is running low in the pantry', 'warn', 'bad'); U.toast('A new page has been added to the almanac', 'quest', 'good'); S.banner('trophy', 'Adequate, Says Maud', 'Reach a 4 star rating.'); break;
      // five orders on the rail, a plank, a note and a readout for each corner: the fullest the HUD ever gets
      case 'rush': { if (game.state.time.phase === 'prep') game.act.openCafe(); for (let i = 0; i < 60; i++) game.update(1 / 30); const G = game._G; game.entities.customers.length = 0; G.parties.length = 0; for (let i = 0; i < 7; i++) game.entities.customers.push(G.agent({ kind: 'customer', name: ['Maud', 'Tilda', 'Percy', 'Oda', 'Sol', 'Rafe', 'Ida'][i], lookSeed: i + 1, x: 3 + i, z: 5, state: 'waiting', wants: [{ recipe: ['hollowCoffee', 'hillTea', 'honeyToast'][i % 3], got: null }], waitT: i * 9, waitMax: 100, tags: [], bubble: { kind: 'wait', patience: 1 } })); game.query.objective(); U.toast('Maud Pennywhistle came in for the first time', 'heart', 'good'); U.toast('Give it a moment', 'warn', 'bad'); S.banner('trophy', 'It’s Hot, It’s Here', 'Serve your first dish.'); break; }
      case 'festmorning': game.newGame({ seed: 3 }); game.state.time.day = 4; game.state.gems = 21; for (let i = 0; i < 120; i++) { while (game.scene) game.act.endDialogue(); game.update(1 / 20); } game._G.sceneQueue.length = 0; U.closeAll(); U.toast('The pantry is ready for today', 'box', 'good'); bus.emit('festival:start', { id: o.fest || Object.keys(db.FESTIVALS)[1] }); S.banner('quest', 'Somewhere to Sit', 'Quest complete'); break;
      case 'empty': game.newGame({ seed: 3 }); for (let i = 0; i < 120; i++) { while (game.scene) game.act.endDialogue(); game.update(1 / 20); } game._G.sceneQueue.length = 0; U.closeAll(); game.state.pantry = {}; U.book.opening(); break;
      case 'place': U.build.enter(); U.build.take('table_round'); break;
      case 'summary': bus.emit('day:summary', { report: { ...REPORT(17), ...(o.lost ? { lost: 9, lostDirty: 3, lostSeat: 2, lostSlow: 3, lostSold: 1 } : {}) } }); break; case 'level': S.levelup({ level: o.level || 14 }); break; case 'unlocked': bus.emit('recipe:learned', { id: Object.values(db.RECIPES).sort((x, y) => y.desc.length - x.desc.length)[0].id }); break; case 'confirm': U.confirm({ title: 'Start again?', text: 'Your café will be replaced the moment the new doors open. You can export it from the settings first.', yes: 'New café', icon: 'home', on() {} }); break; case 'festival': bus.emit('festival:start', { id: o.fest || Object.keys(db.FESTIVALS)[1] }); break;
      case 'minigame': U.mini.open({ kind: o.kind || 'pour', recipe: o.recipe || Object.values(db.RECIPES).find((r) => r.minigame === (o.kind || 'pour'))?.id, demo: true }); break;
      case 'build': U.build.enter(); if (o.take) U.build.take(o.take); break; case 'market': U.book.open('pantry'); break; case 'cook': U.book.cook({ stationUid: game.state.items.find((i) => db.ITEMS[i.type].station === (o.station || 'espresso'))?.uid, station: o.station || 'espresso' }); break; case 'zone': U.book.zone(o.id || 'terrace'); break; case 'plot': U.book.plot(4); break; case 'opening': case 'ledger': case 'display': U.book[name](); break;
      default: if (o.news) { game.newGame({ seed: 3 }); for (let i = 0; i < 120; i++) { while (game.scene) game.act.endDialogue(); game.update(1 / 20); } game._G.sceneQueue.length = 0; U.closeAll(); game.state.time.phase = 'prep'; } if (o.news) for (const k of Object.keys(game.state.pantry)) game.state.pantry[k] = 0; U.book.open(name, o);
    }
  };
  window.__show = show; window.__U = U; window.__game = game; show(params.screen || 'title', { kind: params.kind, filter: params.filter });
  return { update(dt) { input.update(dt); app.update(dt); if (ctx.playing && !app.paused) game.update(dt); env?.update(dt, engine.lighting.env); } };
}
export const views = { ui };
