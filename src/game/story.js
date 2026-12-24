// Ground the story stands on. No imports with side effects: the world loads this file before the game does.
import { near } from './sites.js';
export const places = {
  landing: [97, 250], farBank: [14, 268], belfry: [-255, 427], bell: [-292, 404], weir: [-66, -154], thrush: [-64, -152],
  shrine: [330, -560], cart: [786, 93], farm: [-567, 247], lampkeeper: [141, 703], lamps: [[207, 927], [16, 796], [-43, 691]],
};
// Ground the story needs open. Vegetation can keep trees and shrubs out of these: [x, z, radius].
export const clearings = [[-62, -152, 14], [-40, -136, 6], [262, -199, 6], [786, 93, 9], [-567, 247, 9], [-255, 427, 12], [207, 927, 7]];
export const waypoints = [
  { id: 'harrowmere', name: 'Harrowmere', at: [134, 204] }, { id: 'belfry', name: 'The Sunken Belfry', at: [-254, 386] },
  { id: 'weir', name: 'Thrush Weir', at: [-40, -136] }, { id: 'northroad', name: 'Birch Gate', at: [262, -199] },
  { id: 'shrine', name: 'Crag Shrine', at: [318, -536] }, { id: 'eastroad', name: 'Salt Road End', at: [750, 100] },
  { id: 'west', name: 'Oxbow Farm', at: [-528, 268] }, { id: 'south', name: 'Low Reach', at: [156, 690] },
];
