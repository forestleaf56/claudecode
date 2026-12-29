export const ZONES = {
  hall: { x0: 0, x1: 12, z0: 0, z1: 9 }, conservatory: { x0: 12, x1: 18, z0: 0, z1: 9 },
  terrace: { x0: 0, x1: 12, z0: 9, z1: 14 }, garden: { x0: 12, x1: 18, z0: 9, z1: 14 },
};
export const DOOR = { x: 6, z: 9 }, STREET_W = { x: -9, z: 16 }, STREET_E = { x: 27, z: 16 }, WALL_H = 3.4;
export const PLOTS = Array.from({ length: 12 }, (_, i) => ({ x: 12.9 + 0.85 * (i % 6), z: i < 6 ? 10.6 : 12.6 }));
export const zoneAt = (x, z) => Object.keys(ZONES).find((k) => { const q = ZONES[k]; return x >= q.x0 && x < q.x1 && z >= q.z0 && z < q.z1; }) || null;
/** the hall's windows along each wall (centre, width in metres); src/world/hall.js builds them, the placement rules keep them clear */
export const WINDOWS = { north: [[5, 1.5], [9, 1.5]], west: [[2, 1.5], [7, 1.5]] };
