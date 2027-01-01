import { brews } from '../game/tinctures.js';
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
  latchbell: '<path d="M16 29c0-9 0-14-5-20M16 18c1-5 3-7 7-8"/><path d="M7 10c0-4 2-5 4-5s4 1 4 5l-2 2-2-2-2 2zM20 14c0-3 1-5 3-5s4 2 4 5l-2 1-2-1-1 1z"/>',
  owlpenny: '<path d="M16 29V14M16 24c-4 0-6-2-7-5M16 26c4 0 6-2 7-5"/><circle cx="16" cy="9" r="6"/><circle cx="16" cy="9" r="2"/>',
  mistthread: '<path d="M4 27h24M7 27c0-6 4-7 3-12M13 27c0-7 4-9 2-16M19 27c0-6 4-8 3-14M25 27c0-4 2-5 2-9"/>',
  cragleek: '<path d="M16 29c-3-4-3-9-3-14M16 29c3-4 3-9 3-14M16 29c-6-3-9-8-9-14M16 29c6-3 9-8 9-14"/><circle cx="16" cy="7" r="4"/><path d="M16 11v18"/>',
  saltroot: '<path d="M16 13c-6 0-8-3-9-8 5 0 8 2 9 8zM16 13c6 0 8-3 9-8-5 0-8 2-9 8z"/><path d="M13 14h6l-1 8-2 7-2-7zM13 19l-4 3M19 20l4 3"/>',
  redrush: '<path d="M9 29c1-9 1-15-1-24M15 29V4M21 29c0-10 1-15 4-22"/><path d="M7 5c0-2 2-2 2 0v5M14 4c0-2 2-2 2 0v6M4 23h24"/>',
  sloeknot: '<path d="M8 29c1-8 12-8 11-15 0-4-5-4-5 0 0 5 9 4 11-9"/><circle cx="9" cy="17" r="3"/><circle cx="24" cy="19" r="3"/>',
  ashlily: '<path d="M16 29V17M16 25c-4 0-6-2-7-4"/><path d="M16 17c-5-1-8-5-8-10 4 0 7 2 8 6 1-4 4-6 8-6 0 5-3 9-8 10z"/><path d="M16 13V5"/>',
  tallow: '<path d="M7 13h18v13c-6 3-12 3-18 0z"/><path d="M7 13c5-4 13-4 18 0M11 17v4c0 2 3 2 3 0v-4"/>',
  gland: '<path d="M16 5c-2 6-9 8-9 14a7 7 0 0 0 9 7 7 7 0 0 0 9-7c0-6-7-8-9-14z"/><path d="M12 19c1 2 3 2 4 0s3-2 4 0M16 5V2"/>',
  silk: '<path d="M10 4h12M10 28h12M12 4v24M20 4v24"/><path d="m12 9 8 3-8 3 8 3-8 3 8 3"/>',
  eellamp: '<circle cx="16" cy="18" r="8"/><circle cx="16" cy="18" r="3"/><path d="M16 10c0-4 3-6 7-6M5 9l2 2M27 9l-2 2"/>',
  oil: '<path d="M12 4h8v5h-8zM12 9c-5 2-6 6-6 10v9h20v-9c0-4-1-8-6-10"/><path d="M6 19h20"/>',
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
const OF = { wardenaxe: 'axe', callowaxe: 'axe', marrowaxe: 'axe', quiltcoat: 'coat', hidecoat: 'coat', scalecoat: 'coat', tallystick: 'charm', whistletooth: 'tooth', houndtooth: 'tooth', lampglass: 'glass', reedcord: 'cord', tine: 'tine', ironscrap: 'scrap', bogtallow: 'tallow', galegland: 'gland', widowsilk: 'silk', clapper: 'clapper', namestone: 'names', perrinnote: 'note' };
const TINT = { redthread: '#d65a3c', longwind: '#8fb09a', coldedge: '#9fb7c6', belldrops: '#d3a352', marrowaxe: '#d3a352', scalecoat: '#9fb7c6',
  deepthread: '#c43a58', tollwater: '#8fb7ae', coalmilk: '#e08a4a', hushwater: '#9aa6d0', eelease: '#6f9c94', owleye: '#e8d98a', hushfoot: '#8a94a8', cordial: '#b98a5a', slipwater: '#c9d2d6', honeytongue: '#e0b04a', slateblood: '#7f8c94', rootwine: '#9a6b8c', secondwick: '#f0a860', scour: '#dcd6c4', mistsalt: '#b9c2c4', fairsalt: '#8fb8dc',
  reedpitch: '#c9a65a', whistlegrease: '#c9c4a0', quenchoil: '#7ab0c0', bellrub: '#7fae8c', slatebite: '#a7adb2', stilloil: '#9fcbb4', silkoil: '#d8cfe0', latchbell: '#9a9ce0', owlpenny: '#ece8d2', mistthread: '#c0c8c4', cragleek: '#b48ab0', saltroot: '#dcd4bc', redrush: '#cc6648', sloeknot: '#7c80b8', ashlily: '#f0dcd0' };
// What a bottle is for, drawn in it: 16 units square, heavy enough to read at a thumb's size. The same signs stand beside the lantern while the brew is at work.
const FLAME = 'M8 1c4 5 5 7.500 4 10.500-1.500 3.500-6.500 3.500-8 0C3 8.500 6 7 8 1z', EYE = '<path d="M1 8c4-6.500 10-6.500 14 0-4 6.500-10 6.500-14 0z"/>';
const SIGN = {
  redthread: '<path fill="currentColor" d="M8 1c3.500 5 5 7 5 9a5 5 0 0 1-10 0c0-2 1.500-4 5-9z"/>', deepthread: '<path fill="currentColor" d="M5 0c2.500 4 4 5.500 4 7.500a4 4 0 0 1-8 0C1 5.500 2.500 4 5 0zM12 8c2 2.500 2.800 3.500 2.800 5a2.800 2.800 0 0 1-5.600 0c0-1.500.8-2.500 2.800-5z"/>',
  longwind: '<path d="M1 5h8.500a2.500 2.500 0 1 0-2.500-2.500M1 9h12M1 13h7"/>', belldrops: '<path d="M3 6v5M8 1v13M13 4v8"/>', tollwater: '<path d="M1 13h14M4 8h8M6.500 3h3"/>', coalmilk: `<path fill="currentColor" d="${FLAME}"/>`, hushwater: '<circle cx="8" cy="8" r="6.500"/><circle cx="8" cy="8" r="1.500" fill="currentColor"/>',
  eelease: '<path d="M0 5c3-4 5 4 8 0s5 4 8 0M0 11.500c3-4 5 4 8 0s5 4 8 0"/>', owleye: EYE + '<circle cx="8" cy="8" r="2" fill="currentColor"/>', slipwater: EYE + '<path d="M2 15 14 1"/>', hushfoot: '<path fill="currentColor" d="M5 1c4-1 6 3 4.500 8h-4C4 6 3 3 5 1zM5.500 11.500h4c.5 4-4 4-4 0z"/>',
  cordial: '<path d="M4 14C0 7 3 1 8 1s8 6 4 13M2 14h4M10 14h4"/>', honeytongue: '<path d="M1 2h14v8.500H8L4 15v-4.500H1z"/>', slateblood: '<path fill="currentColor" d="M8 1l6 2v5c0 4-3 6-6 7-3-1-6-3-6-7V3z"/>', rootwine: '<path d="M8 0v15M8 6l-6 8M8 6l6 8"/>', secondwick: '<path d="M5 15V9h6v6z"/><path fill="currentColor" d="M8 0c2.500 3 2.500 6 0 6S5.500 3 8 0z"/>', scour: '<path d="m2 2 12 12M14 2 2 14"/>',
  coldedge: '<path fill="currentColor" d="M1 15 13 1c3 7-2 12-9 11z"/>', reedpitch: '<path d="M4 15V7M8 15V4M12 15V8"/><path stroke-width="3.500" d="M4 7V4M8 4V1M12 8V5"/>', whistlegrease: '<path fill="currentColor" d="M3 1c4 2 8 2 11 0 0 7-3 11-7 14 1-6-4-8-4-14z"/>', quenchoil: `<path d="${FLAME}"/><path d="M1 14 15 3"/>`,
  bellrub: '<path fill="currentColor" d="M2 12c3-3 1-10 6-11 5 1 3 8 6 11z"/><path d="M8 13v2"/>', slatebite: '<path fill="currentColor" d="M0 14 6 2l3 6 2-3 5 9z"/>', stilloil: '<path d="M3 1h10M3 15h10M4 1c0 6 8 8 8 14M12 1c0 6-8 8-8 14"/>', silkoil: '<path d="M8 0v16M1 4l14 8M15 4 1 12M8 4l3.500 2v4L8 12l-3.500-2V6z"/>',
  mistsalt: '<path d="M1 3c3-3 5 2 8 0s4 0 6-1M1 9c3-3 5 2 8 0s4 0 6-1"/>', fairsalt: '<circle cx="8" cy="7" r="3" fill="currentColor"/><path d="M8 0v1M8 13v1M1 7h1M14 7h1M3 2l1 1M12 11l1 1M13 2l-1 1M4 11l-1 1"/>',
};
const VESSEL = { tincture: ['<path fill="currentColor" fill-opacity=".34" d="M13.500 3v5.300a11 11 0 1 0 5 0V3"/><path d="M11.500 3h9"/>', 'translate(9.300 12.500) scale(.84)'], oil: ['<path fill="currentColor" fill-opacity=".34" d="M12 7c-5 1-7.500 3-7.500 6.500V29h23V13.500C27.500 10 25 8 20 7z"/><path d="M12 3h8v4h-8z"/>', 'translate(8.600 12.500) scale(.92)'], sky: ['<path fill="currentColor" fill-opacity=".34" d="M3 21h26c-1 5-6 8-13 8S4 26 3 21z"/>', 'translate(8 3) scale(1)'] };
const bottle = id => { const b = brews[id], [v, at] = VESSEL[b.use === 'sky' ? 'sky' : b.kind]; return `${v}<g transform="${at}" color="#f8f0dd" stroke="currentColor" stroke-width="2">${SIGN[id] ?? ''}</g>`; };
export const sign = id => `<svg viewBox="-1 -1 18 18" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SIGN[id] ?? ''}</svg>`, tint = id => TINT[id] ?? '#e4dbc6';
export const icon = (id, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${TINT[id] ? ` style="color:${TINT[id]}"` : ''}>${brews[id] ? bottle(id) : P[OF[id] ?? id] ?? P.scrap}</svg>`;
