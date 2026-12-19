// The paper itself. Pure maths, no rendering, so it can be tested in Node.
//
// A sheet is a strip of fixed-length segments hinged at the spine. We describe it by
// the ANGLE of each segment, never by position, then walk along the strip adding up
// segments. Arc length is therefore preserved exactly: paper bends, it never stretches.

export const COLS = 56;
export const ROWS = 12;

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const smooth = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };

export const PAPER = {
  lead: 0.42,    // how far the fore-edge runs ahead of the spine: the size of the curl
  corner: 0.085,  // how far the bottom corner runs ahead of the top one
  gutter: 0.85,  // steepness where a page climbs out of the binding (radians)
  gutterLen: 0.055,
  sag: 0.012,    // resting pages dip very slightly towards the fore-edge
  half: 0.0009,  // half thickness
};
export const BOARD = { lead: 0.006, corner: 0.0, gutter: 0, gutterLen: 0.05, sag: 0, half: 0.0065 };

/** Segment angle at distance s (0 spine, 1 fore-edge), row v (0 bottom, 1 top), turn t (0 right, 1 left). */
export function angle(s, v, t, m) {
  const rest = m.gutter * Math.exp(-s / m.gutterLen) - m.sag * s;
  const span = 1 + m.lead + m.corner;
  const local = t * span - m.lead * (1 - Math.pow(s, 0.85)) - m.corner * v;
  return rest + (Math.PI - 2 * rest) * smooth(local);
}

// The parts of angle() that depend only on s, tabulated once per material.
const tables = new Map();
function table(m) {
  let q = tables.get(m);
  if (!q) {
    q = { rest: new Float64Array(COLS + 1), lag: new Float64Array(COLS + 1) };
    for (let i = 0; i <= COLS; i++) { const s = i / COLS; q.rest[i] = m.gutter * Math.exp(-s / m.gutterLen) - m.sag * s; q.lag[i] = m.lead * (1 - Math.pow(s, 0.85)); }
    tables.set(m, q);
  }
  return q;
}

/** Cross-section of one row. Writes x, z and angle per column into `out` at `o`. */
export function section(out, o, v, t, width, m) {
  const { rest, lag } = table(m), ds = width / COLS, base = t * (1 + m.lead + m.corner) - m.corner * v;
  let x = 0, z = 0, prev = 0;
  for (let i = 0; i <= COLS; i++) {
    const a = rest[i] + (Math.PI - 2 * rest[i]) * smooth(base - lag[i]);
    if (i) { const mid = (prev + a) / 2; x += Math.cos(mid) * ds; z += Math.sin(mid) * ds; }
    out.x[o + i] = x; out.z[o + i] = z; out.a[o + i] = prev = a;
  }
}

export const makeSection = () => {
  const n = (COLS + 1) * (ROWS + 1);
  return { x: new Float32Array(n), z: new Float32Array(n), a: new Float32Array(n) };
};

export function sheetSection(out, t, width, m) {
  for (let r = 0; r <= ROWS; r++) section(out, r * (COLS + 1), r / ROWS, t, width, m);
}

/**
 * How high above the horizon a lifted sheet stands, seen from a point on a resting page.
 * side = +1: point on the right page looking back toward the spine; -1: the left page.
 * One number gives both sky occlusion and a shadow whose penumbra widens with distance.
 */
export function horizon(sec, row, px, pz, side) {
  const o = row * (COLS + 1);
  let cot = Infinity; // smallest cotangent = greatest elevation; one atan at the end
  for (let i = 3; i <= COLS; i += 3) {
    const dz = sec.z[o + i] - pz;
    if (dz > 0.0005) { const c = ((px - sec.x[o + i]) * side) / dz; if (c < cot) cot = c; }
  }
  return cot === Infinity ? 0 : Math.atan2(1, cot);
}
