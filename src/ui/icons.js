// Line icons drawn for Thornwake, 32 units square, stroke follows the text colour.
const P = {
  axe: '<path d="M9 28 20 7"/><path d="M18 5c5-2 9 1 10 5-3 0-4 2-4 6-4 0-7-2-8-5z"/>',
  coat: '<path d="M11 4 5 9l3 6 2-1-1 14h14l-1-14 2 1 3-6-6-5"/><path d="M11 4c1 4 9 4 10 0M16 8v20M12 14l8 6M20 14l-8 6"/>',
  charm: '<path d="M8 4c0 7 16 7 16 0M16 9v5"/><path d="M12 15h8l-1 12h-6zM13 19h6M13 23h6"/>',
  tooth: '<path d="M9 5c5 3 12 3 14 0 0 10-4 18-9 22 1-7-5-12-5-22z"/><path d="M13 9c1 5 1 8 2 12"/>',
  glass: '<path d="M11 6h10l2 18H9zM13 3h6M9 28h14"/><path d="M16 12c3 4 3 8 0 9-3-1-3-5 0-9z"/>',
  bogbean: '<path d="M16 29V15"/><path d="M16 15c-7 1-9-4-8-8 5 0 8 3 8 8zM16 15c7 1 9-4 8-8-5 0-8 3-8 8z"/><path d="M16 14c-3-4-2-8 0-11 2 3 3 7 0 11z"/>',
  sallowbark: '<path d="M9 27c3-9 3-15 1-23M15 28c3-9 3-16 1-24M22 27c2-8 2-14 0-21"/><path d="M11 12c3-1 4-4 4-6M17 18c4-1 5-4 6-6"/>',
  kindlecap: '<path d="M4 15c2-8 22-8 24 0-6 4-18 4-24 0z"/><path d="M13 18c0 5-1 7-3 10h12c-2-3-3-5-3-10M10 11l2 1M17 9l2 2"/>',
  stillmoss: '<path d="M4 26c2-5 5-6 7-3 1-6 6-7 8-2 3-3 7-1 9 5z"/><path d="M9 20v-6M15 17V9M21 18v-7"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="7" r="1.4"/><circle cx="21" cy="9" r="1.4"/>',
  cord: '<path d="M8 6c10 0 10 6 2 8s-6 8 4 7 12 5 4 7"/><path d="M11 6c10 1 9 8 2 10s-3 5 4 4"/>',
  tine: '<path d="M10 29c0-9 2-14 8-25M12 20c-5-1-7-5-7-9M14 14c4 1 9-1 11-6"/>',
  scrap: '<path d="m5 20 9-9 5 5-9 9zM18 8l3-4 6 5-3 4z"/><path d="M20 21h7v5h-7z"/>',
  vial: '<path d="M13 4h6M14 4v8l-6 11c-1 3 1 5 3 5h10c2 0 4-2 3-5l-6-11V4"/><path d="M11 20h10"/>',
  clapper: '<path d="M14 3h4l1 17h-6z"/><circle cx="16" cy="24" r="5"/>',
  names: '<path d="M6 5h20v20c-3-2-4 2-7 1s-4 2-7 1-4 1-6-1z"/><path d="M10 10h12M10 14h9M10 18h11"/>',
  note: '<path d="M7 5h13l5 5v17H7z"/><path d="M20 5v5h5M11 15h9M11 19h6"/>',
  heavy: '<path d="M16 29V13"/><path d="M9 4h14l3 8c-6 3-14 3-20 0z"/>',
  shield: '<circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="3.5"/><path d="M16 4v8M16 20v8M4 16h8M20 16h8"/>',
  dodge: '<path d="M21 6c-9-1-14 4-14 10s5 10 13 9"/><path d="m16 21 5 4-5 4"/><path d="M24 12v7"/>',
  lock: '<path d="M16 3v6M16 23v6M3 16h6M23 16h6"/><circle cx="16" cy="16" r="6"/>',
  map: '<path d="m4 8 8-3 8 3 8-3v19l-8 3-8-3-8 3z"/><path d="M12 5v19M20 8v19"/>',
  pause: '<path d="M11 6v20M21 6v20"/>',
  bell: '<path d="M16 3v3M8 23c3-3 2-11 4-14 2-4 6-4 8 0 2 3 1 11 4 14z"/><path d="M14 26c1 3 3 3 4 0"/>',
  hand: '<path d="M10 28c-4-6-6-9-5-11 2-1 4 1 6 4V7c0-3 4-3 4 0v8-10c0-3 4-3 4 0v11-8c0-3 4-3 4 0v12c0 4-2 6-3 8z"/>',
};
const OF = { wardenaxe: 'axe', callowaxe: 'axe', marrowaxe: 'axe', quiltcoat: 'coat', hidecoat: 'coat', scalecoat: 'coat', tallystick: 'charm', whistletooth: 'tooth', houndtooth: 'tooth', lampglass: 'glass', reedcord: 'cord', tine: 'tine', ironscrap: 'scrap', redthread: 'vial', longwind: 'vial', coldedge: 'vial', belldrops: 'vial', clapper: 'clapper', namestone: 'names', perrinnote: 'note' };
const TINT = { redthread: '#c0573c', longwind: '#8fb09a', coldedge: '#9fb7c6', belldrops: '#d3a352', marrowaxe: '#d3a352', scalecoat: '#9fb7c6' };
export const icon = (id, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${TINT[id] ? ` style="color:${TINT[id]}"` : ''}>${P[OF[id] ?? id] ?? P.scrap}</svg>`;
