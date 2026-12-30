// Tree species in impostor atlas order. r is the trunk radius at chest height for collision.
export const TREES = ['firA', 'firB', 'firC', 'snag', 'sapA', 'sapB', 'birchA', 'birchB', 'birchC', 'birchS', 'sallowA', 'sallowB', 'firD', 'birchD'];
export const TRUNK_R = { firA: .26, firB: .26, firC: .24, snag: .24, sapA: .1, sapB: .07, birchA: .2, birchB: .18, birchC: .34, firD: .28, birchD: .12, birchS: .06, sallowA: .25, sallowB: .15 };
// Impostor frames at the 2048 atlas size: FRAME.w wide, 256 high for TALL species and 128 for the rest; 6 azimuths by two elevations each.
export const TALL = ['firA', 'firB', 'firC', 'snag', 'firD', 'birchA', 'birchB', 'birchC', 'birchD'], FRAME = { w: 113, el: [6, 38] };
