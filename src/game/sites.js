// Named ground. Positions come from layout.json as the terrain builder adds sites; until then the planned coordinates stand in.
import layout from '../world/layout.json';
const plan = {
  harrowmere: ['Harrowmere', 130, 170], 'sunken-belfry': ['The Sunken Belfry', -300, 400], 'crag-shrine': ['Crag Shrine', 330, -560],
  saltmarket: ['Saltmarket', 730, 210], oxbow: ['Oxbow Farm', -560, 250], lowreach: ['Low Reach', 121, 763], tarnhold: ['Tarnhold', -570, -340],
  glassquarry: ['The Glass Quarry', 660, -280], rookery: ['The Rookery', -470, -20], parish: ['Nether Sallow', -460, 570], windstair: ['The Windstair', 120, -720],
  eelweirs: ['Eelweirs', 400, 600], blackmere: ['Blackmere', -740, -140], kilns: ['The Kilns', 500, -50],
};
const built = new Map((layout.sites ?? []).map(s => [s.id, s]));
export const siteIds = Object.keys(plan);
export const site = id => { const b = built.get(id), p = plan[id]; if (!b && !p) throw new Error(`no site ${id}`); return { id, name: p?.[0] ?? b.name, x: b?.x ?? p[1], z: b?.z ?? p[2], radius: b?.radius ?? 30, built: !!b }; };
/** A point given as metres east and south of a site's middle. */
export const near = (id, dx = 0, dz = 0) => { const s = site(id); return [s.x + dx, s.z + dz]; };
