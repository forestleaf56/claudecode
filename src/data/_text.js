// Tiny authoring helpers so story text stays readable in the source files.

/** "who face | text" per line -> [{ who, face, text }] */
export const say = (block) => block.trim().split('\n').map((s) => s.trim()).filter(Boolean).map((row) => {
  const cut = row.indexOf('|'), [who, face = 'neutral'] = row.slice(0, cut).trim().split(/\s+/);
  return { who, face, text: row.slice(cut + 1).trim() };
});

/** chapter(hearts, title, lines, [[text, reply, points]...] | null, reward) */
export const chapter = (hearts, title, block, choices, reward = {}) => ({
  hearts, title, lines: say(block), ...(choices ? { choices: choices.map(([text, reply, points = 0]) => ({ text, reply, points })) } : {}), reward,
});

/** One line per row: plain strings, or { text, ...conditions } for rows with a prefix. An optional [key:value,key:value] prefix adds conditions: season, weather, festival, project, hearts, from, to. */
export const chatter = (block) => block.trim().split('\n').map((s) => s.trim()).filter(Boolean).map((row) => {
  const m = row.match(/^\[([^\]]+)\]\s*(.*)$/); if (!m) return row;
  const o = { text: m[2] };
  for (const kv of m[1].split(',')) { const [k, v] = kv.split(':').map((q) => q.trim()); if (k === 'from' || k === 'to') { o.hour ||= [0, 24]; o.hour[k === 'from' ? 0 : 1] = +v; } else o[k] = k === 'season' || k === 'hearts' ? +v : v; }
  return o;
});

/** face('round', '#5a3a28', 'soft', 'button', 'smile', { beard, blush, glasses }) */
export const face = (eyes, eyeColor, brows, nose, mouth, extra = {}) => ({ eyes, eyeColor, brows, nose, mouth, beard: 'none', blush: 'soft', glasses: 'none', ...extra });
