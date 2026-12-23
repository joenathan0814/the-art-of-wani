// The visitor's own line. It opens the book, and it is waiting on the last page of the journey.
const KEY = 'wani-line';
export const PAGE = 0.7; // strokes are kept in page units: x 0..0.7, y 0..1
export const recall = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(s) ? s : []; } catch { return []; } };
export const keep = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s.slice(-60).map((l) => l.slice(0, 900).map((v) => v.map((n) => +n.toFixed(4)))))); } catch {} };

/** Lay down one stretch of ink. place: [x, y, scale] of the page on this canvas. */
export function ink(c, a, b, [ox, oy, s]) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * s / 1.1));
  c.beginPath();
  for (let i = 0; i <= n; i++) { const t = i / n, x = ox + (a[0] + (b[0] - a[0]) * t) * s, y = oy + (a[1] + (b[1] - a[1]) * t) * s, r = Math.max(0.6, (a[2] + (b[2] - a[2]) * t) * s); c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); }
  c.fill();
}
export function all(c, strokes, place, colour = '#1C0B14') { c.fillStyle = colour; for (const l of strokes) for (let i = 0; i < l.length; i++) ink(c, l[Math.max(0, i - 1)], l[i], place); }

/** Turn a pointer into a brush: slow is thick, quick is thin. */
export function brush(el, place, { down, move, up }) {
  let line = null, id = null, last = 0;
  const at = (e) => { const r = el.getBoundingClientRect(), [ox, oy, s] = place(); return [(e.clientX - r.left - ox) / s, (e.clientY - r.top - oy) / s]; };
  const add = (e) => { const [x, y] = at(e), q = line.at(-1), d = q ? Math.hypot(x - q[0], y - q[1]) : 0; if (q && d < 0.0025) return; const dt = Math.max(4, e.timeStamp - last), v = (d / dt) * 1000, w = e.pointerType === 'pen' && e.pressure ? 0.002 + e.pressure * 0.008 : 0.0032 + 0.0052 / (1 + v * 1.4); last = e.timeStamp; const n = [x, y, q ? q[2] * 0.7 + w * 0.3 : 0.0045]; line.push(n); move?.(q || n, n, v, line); };
  const start = (e) => { if (e.button || id !== null) return; id = e.pointerId; line = []; last = e.timeStamp; try { el.setPointerCapture(id); } catch {} e.preventDefault(); down?.(); add(e); };
  const go = (e) => { if (e.pointerId === id) for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) add(q); };
  const end = (e) => { if (e.pointerId !== id) return; id = null; const l = line; line = null; up?.(l); };
  el.addEventListener('pointerdown', start); el.addEventListener('pointermove', go); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  return () => { el.removeEventListener('pointerdown', start); el.removeEventListener('pointermove', go); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end); };
}
/** How far every part of the page is from the line, 0 on it and 1 furthest away: the order in which the ink spreads. */
export function spread(strokes, w = 48, h = 68) {
  const pts = strokes.flat().filter((_, i, a) => a.length < 260 || i % Math.ceil(a.length / 260) === 0), d = new Float32Array(w * h); let max = 0.001;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 9; for (const q of pts) { const e = (q[0] - (x + 0.5) / w * PAGE) ** 2 + (q[1] - (y + 0.5) / h) ** 2; if (e < m) m = e; } m = Math.sqrt(m); d[y * w + x] = m; if (m > max) max = m; }
  const px = new Uint8Array(w * h * 4); d.forEach((v, i) => { const k = ((h - 1 - Math.floor(i / w)) * w + (i % w)) * 4; px[k] = px[k + 1] = px[k + 2] = (v / max) * 255; px[k + 3] = 255; });
  return { image: px, width: w, height: h };
}
