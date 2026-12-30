import test from 'node:test'; import assert from 'node:assert/strict'; import { simulate } from './simulate.mjs';
const runs = [1, 2, 3].map((s) => simulate({ days: 5, staff: false, skill: 0.7, rate: 1.5, seed: s * 13 + 5 }));
test('the first festival is no cliff: a steady player without staff loses next to nobody on days 1 to 5', () => {
  for (const r of runs) for (const q of r.rows) assert.ok(q.lost <= 3, `day ${q.day}: ${q.lost} lost of ${q.served + q.lost}`);
});
test('every lost guest has a reason for the evening board', () => {
  for (const r of runs) { const q = r.game.lastReport; assert.equal(q.lostSeat + q.lostDirty + q.lostSlow + q.lostSold, q.lost); }
});
test('nobody starts talking while a served guest says thanks', () => {
  const G = runs[0].game._G; G.scene = null; G.minigame = null; G.sceneQueue.length = 0; G.pushScene({ any: true, lines: [{ who: 'maud', text: 'Hm.' }] }); G.thanksT = 1.3;
  G.tickScenes(0.5); assert.equal(G.scene, null); G.tickScenes(0.5); assert.equal(G.scene, null); G.tickScenes(0.5); assert.ok(G.scene);
});
