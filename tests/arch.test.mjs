import test from 'node:test'; import assert from 'node:assert/strict'; import { archPieces } from '../src/game/arch.js';
const quad = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d], plank = (x0, x1, y0, y1, n = 1) => Array.from({ length: n }, (_, i) => { const y = (k) => y0 + (y1 - y0) * k / n; return quad([x0, y(i), 9.1], [x1, y(i), 9.1], [x1, y(i + 1), 9.1], [x0, y(i + 1), 9.1]); }).flat();
const box = { x0: 3.6, x1: 8.2, y: 1.2, z0: 8.7, z1: 9.98 };
test('the door arch is lifted out in whole pieces and the low wall stays whole', () => {
  const cap = plank(0.05, 4.85, 0.84, 0.95), post = plank(4.8, 5, 0.1, 2.55, 5), header = plank(4.62, 7.38, 2.5, 2.7), far = plank(9, 9.2, 0, 2.4), hill = plank(-6, 18, -0.2, 1.4), soup = new Float32Array([...cap, ...post, ...header, ...far, ...hill]), hit = archPieces(soup, box);
  assert.deepEqual(hit, Array.from({ length: 12 }, (_, i) => (2 + i) * 3), 'every segment of the post and the header, down to the ground; nothing of the cap, the far post or a long hill behind');
});
