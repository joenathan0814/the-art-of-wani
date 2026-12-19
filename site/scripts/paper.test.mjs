import assert from 'node:assert'; import { COLS, ROWS, PAPER, BOARD, sheetSection, makeSection } from '../lib/book/paper.js';
const C = COLS + 1, W = 0.7, s = makeSection(); let worstLen = 0, worstDip = 0, maxBend = 0, jump = 0, prev = null;
for (const m of [PAPER, BOARD]) for (let k = 0; k <= 400; k++) { const t = k / 400; sheetSection(s, t, W, m);
  for (let r = 0; r <= ROWS; r++) { let len = 0; for (let c = 1; c < C; c++) { const j = r * C + c; len += Math.hypot(s.x[j] - s.x[j - 1], s.z[j] - s.z[j - 1]); worstDip = Math.min(worstDip, s.z[j]); } worstLen = Math.max(worstLen, Math.abs(len - W)); maxBend = Math.max(maxBend, Math.abs(s.a[r * C + COLS] - s.a[r * C])); }
  if (prev && k) jump = Math.max(jump, Math.abs(s.x[COLS] - prev[0]) + Math.abs(s.z[COLS] - prev[1])); prev = [s.x[COLS], s.z[COLS]]; }
sheetSection(s, 0, W, PAPER); const x0 = s.x[COLS], z0 = s.z[COLS]; sheetSection(s, 1, W, PAPER);
assert(worstLen < 1e-5, 'paper stretched ' + worstLen); assert(worstDip > -0.012, 'paper passed through the book ' + worstDip); assert(Math.abs(s.x[COLS] + x0) < 1e-4 && Math.abs(s.z[COLS] - z0) < 1e-4, 'left rest must mirror right rest'); assert(jump < 0.03, 'motion must be continuous ' + jump);
console.log({ worstLen, worstDip, maxBendDeg: (maxBend * 180) / Math.PI, jump, ok: true });
