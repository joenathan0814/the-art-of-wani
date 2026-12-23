// Two sounds only: pencil on paper, and a page going over. Both are made here as you go. Off until asked for.
let ctx, out, hiss; const KEY = 'wani-sound';
export const wanted = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export const live = () => ctx?.state === 'running' && out.gain.value > 0;
function begin() {
  ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0; const lim = ctx.createDynamicsCompressor(); out.connect(lim).connect(ctx.destination);
  const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = last * 0.6 + w * 0.4; d[i] = last; } hiss = b;
}
export async function toggle(on = !live()) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {} if (on) { if (!ctx) begin(); await ctx.resume(); out.gain.setTargetAtTime(0.8, ctx.currentTime, 0.25); } else if (ctx) { out.gain.setTargetAtTime(0, ctx.currentTime, 0.08); setTimeout(() => !wanted() && ctx.suspend(), 500); } return on; }
const noise = (type, freq, q) => { const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(0, Math.random() * 1.8); return { s, f, g: g.gain }; };
/** A page going over. */
export function page(speed = 1) { if (!live()) return; const n = noise('bandpass', 900, 0.7), t = ctx.currentTime, d = 0.42 / Math.max(0.7, Math.min(1.8, speed)); n.f.frequency.exponentialRampToValueAtTime(3400, t + d * 0.6); n.f.frequency.exponentialRampToValueAtTime(700, t + d); n.g.linearRampToValueAtTime(0.22, t + d * 0.45); n.g.linearRampToValueAtTime(0.05, t + d * 0.8); n.g.linearRampToValueAtTime(0.3, t + d * 0.92); n.g.linearRampToValueAtTime(0, t + d * 1.15); n.s.stop(t + d * 1.2); }
let lead; /** Pencil on paper: louder with speed. */
export function scratch(v) { if (!live()) return; lead ??= noise('bandpass', 2600, 1.1); const t = ctx.currentTime; lead.g.cancelScheduledValues(t); lead.g.setTargetAtTime(Math.min(0.2, v * 0.09), t, 0.015); lead.f.frequency.setTargetAtTime(1900 + Math.min(2400, v * 900), t, 0.03); lead.g.setTargetAtTime(0, t + 0.05, 0.03); }
/** Wire up a sound button, and pick up where the last page left off once the visitor touches anything. */
export function button(el) {
  const show = () => { el.setAttribute('aria-pressed', wanted()); el.querySelector('b').textContent = wanted() ? 'Sound on' : 'Sound off'; }; show(); el.onclick = (e) => { e.stopPropagation(); toggle(!wanted()); show(); };
  if (wanted()) { const wake = (e) => { removeEventListener('pointerdown', wake); removeEventListener('keydown', wake); if (!el.contains(e.target) && wanted()) toggle(true); }; addEventListener('pointerdown', wake); addEventListener('keydown', wake); }
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : wanted() && ctx.resume(); });
}
