import { REGULARS_A } from './regulars_a.js';
import { REGULARS_B } from './regulars_b.js';

const all = { ...REGULARS_A, ...REGULARS_B };
// Order in which people first turn up; also the order of the friendship album.
export const REGULAR_ORDER = ['maud', 'bram', 'ines', 'gus', 'pip', 'lenka', 'tobias', 'hazel', 'henrik', 'ottoline', 'jasper', 'elowen', 'noor', 'saffi', 'fitz', 'aurelio', 'cosmo', 'wren', 'rook', 'linus', 'marisol', 'sunniva', 'ambrose', 'crumb'];
export const REGULARS = Object.fromEntries(REGULAR_ORDER.map((id) => [id, all[id]]));

// A few chapters also wait for something in town: chapter.requires = { project } (finished) or { met } (that regular has turned up).
const WAITS = [['tobias', 9, 'lamps'], ['gus', 9, 'windmill'], ['noor', 9, 'library'], ['aurelio', 9, 'bandstand'], ['cosmo', 9, 'bandstand'], ['wren', 9, 'mural'], ['saffi', 9, 'bridge'], ['linus', 9, 'bridge'], ['sunniva', 9, 'bridge'], ['maud', 10, 'bridge'], ['fitz', 9, 'bridge'], ['marisol', 9, 'market'], ['rook', 7, 'windmill'], ['rook', 9, 'windmill']];
for (const [id, hearts, project] of WAITS) REGULARS[id].chapters.find((c) => c.hearts === hearts).requires = { project };
for (const [id, hearts, met] of [['bram', 6, 'sunniva'], ['pip', 5, 'sunniva'], ['henrik', 6, 'linus'], ['tobias', 6, 'wren'], ['jasper', 9, 'ambrose'], ['fitz', 6, 'saffi'], ['gus', 4, 'rook'], ['gus', 6, 'rook'], ['aurelio', 6, 'rook'], ['linus', 6, 'sunniva']]) REGULARS[id].chapters.find((c) => c.hearts === hearts).requires = { met };

// Someone who appears in scenes but is never a customer.
export const ODALYS = {
  id: 'odalys', name: 'Odalys Thistlewood', pronouns: 'she/her',
  look: { body: 'elder', skin: '#f4c19a', hair: { style: 'bun', color: '#f4f0ea' }, outfit: { style: 'pinafore', colors: ['#2f8f86', '#fbf1dc', '#c9472f'] }, accessories: ['necklace'], face: { eyes: 'calm', eyeColor: '#3f7a5a', brows: 'arched', nose: 'long', mouth: 'smirk', beard: 'none', blush: 'rosy', glasses: 'none' }, seed: 100 },
};
