// What Tarnhold gives back once a room is raised. The story of it is in quests/hold.js; which rooms stand is kept in the save's flags.
export const ROOMS = ['hall', 'garden', 'forge', 'beds', 'maproom', 'belloft', 'walls'];
const GATE = [-556.6, -315.4, 2.6], CROP = [['bogbean', 2], ['sallowbark', 2], ['kindlecap', 1], ['stillmoss', 1]], GROW = 900, REST = 1200; // seconds of play
export function createHold(ctx, { E, S, spot, fade, sfx, settle, forget, npc }) {
  const { g } = E, up = r => !!S.data.flags['hold-' + r], post = { id: 'hold', name: 'Tarnhold', at: [-569.6, -331.6] };
  const pos = (x, z) => () => { const o = settle([x, z]); o.y ??= ctx.ground.heightAt(o.x, o.z); return o; };
  // Rooms change one after another, because each one swaps the whole place. Loads and new games put back the ruin as well as the house.
  let queue = Promise.resolve(); const place = () => ctx.village?.places?.tarnhold;
  const set = r => { queue = queue.then(async () => { const on = up(r); if (place() && !!place().rooms[r] !== on) await ctx.village.restore('tarnhold', r, on); forget(); }).catch(e => console.error('[tarnhold]', e)); return queue; };
  function sync() { S.refresh(); return Promise.all(ROOMS.map(set)); }
  const ready = () => S.data.played - (S.data.flags.gardenAt ?? -1e9) > GROW;
  spot(pos(-576, -326), 4, () => up('garden') && ready() ? 'Gather from the garden' : '', () => { S.data.flags.gardenAt = Math.round(S.data.played); for (const [k, n] of CROP) S.give(k, n + (Math.random() < 0.4 ? 1 : 0)); sfx('gather'); });
  spot(pos(-560, -340), 3.4, () => up('forge') ? 'Work at the forge' : '', () => ctx.events.emit('bench', 'forge'));
  spot(pos(-583, -331.5), 3.4, () => up('beds') ? 'Sleep in a bed' : '', () => fade(() => { ctx.time.hour = ctx.time.hour < 7 || ctx.time.hour >= 19 ? 7 : 19; S.data.flags.restedTill = Math.round(S.data.played + REST); S.refresh(); ctx.player.health = S.stats.maxHealth; ctx.player.stamina = S.stats.maxStamina; S.save(); }, 'You sleep with your boots off.'));
  let home = null, was = false;
  return {
    sync, post: () => up('hall') ? post : null,
    raise(r) { sfx('craft'); return fade(() => { S.refresh(); return set(r); }, 'It takes some days.'); },
    tick() {
      const rested = S.data.flags.restedTill > S.data.played; if (rested !== was) { was = rested; S.refresh(); }
      const n = npc('corrin'); if (!n?.motion || n.talking) return; home ??= [n.position.x, n.position.z, n.home]; // the porter goes down to his gate for the one night
      const s = g.stage('hold'), [x, z, yaw] = !g.done('hold') && (s === 'gate' || s === 'morning') ? GATE : home; if (Math.hypot(n.position.x - x, n.position.z - z) < 0.5 || Math.hypot(ctx.player.position.x - n.position.x, ctx.player.position.z - n.position.z) < 9 && s !== 'gate') return;
      if (n.moveTo) { n.moveTo(x, z, yaw); return; } n.position.set(x, ctx.ground.heightAt(x, z), z); n.yaw = n.home = n.motion.yaw = yaw; if (n.col) { n.col.x = x; n.col.z = z; }
    },
  };
}
