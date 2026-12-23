import { Scene } from './scene.js'; import * as pencil from '../pencil.js'; import * as sound from '../sound.js';
const $ = (s) => document.querySelector(s), root = document.documentElement, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), REST = 0.13;
/** Decoded away from the main thread, already the right way up for the graphics card. */
async function bitmap(src) { try { const r = await fetch(src); if (!r.ok) throw new Error(src); return Object.assign(await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), { ready: true }); } catch { return load(src); } }
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = no; i.src = src; });
const PAPER = '#F4ECDA', INK = '#1C0B14';

export async function start(list) {
  const plain = (why) => { root.classList.remove('inside'); root.classList.add('plain'); root.dataset.why = why; }, reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches || location.hash === '#plain') return plain('reduced motion'); reduce.addEventListener('change', () => location.reload());
  if (new URLSearchParams(location.search).has('new')) history.replaceState(null, '', location.pathname);
  history.scrollRestoration = 'manual'; const last = list.length, page = { ar: 0.7, table: PAPER, blank: true }, names = [...list.map((w) => w.id), 'your-page'];
  let from = Math.max(0, names.indexOf(location.hash.slice(1))), scene;
  try { scene = new Scene($('#stage canvas'), [...list.map((w) => ({ ar: w.w / w.h, table: w.table, hole: w })), page]); } catch (e) { console.warn(e); return plain('no webgl2'); }
  $('#stage canvas').addEventListener('webglcontextlost', (e) => { e.preventDefault(); plain('context lost'); });
  let nudge = () => {}, busy = false, p = from; const got = new Set(), fetchOne = async (i) => { if (i < 0 || i >= last || got.has(i)) return; got.add(i); const [a, m] = await Promise.all([bitmap(list[i].src), bitmap(`/inside/${list[i].id}.png`)]); while (busy && Math.abs(i - p) > 1.05) await new Promise((r) => setTimeout(r, 120)); scene.give(i, a, m); scene.worlds[i].here = true; nudge(); };
  try { await fetchOne(Math.min(from, last - 1)); } catch (e) { console.error(e); return plain('assets'); }

  const track = $('#track'), step = () => (track.offsetHeight - innerHeight) / last, caps = [...document.querySelectorAll('.cap3')], go = $('#go'), num = $('#num');
  caps.forEach((c) => (c.inert = true));
  track.style.height = `calc(${last} * var(--step) + 100lvh)`;
  let v = 0, raf = 0, prev = 0, shown = -1, aim = null, lookGoal = [0, 0], slow = 0, q = 1, t0 = 0;
  const turned = (r) => { const i = Math.min(last - 1, Math.floor(r)), u = r - i; return i + clamp((u - REST) / (1 - REST * 2)); }, raw = () => clamp(scrollY / step(), 0, last);
  const reach = (i) => (i <= 0 ? 0 : i * step()), to = (i, smooth = true) => { i = clamp(i, 0, last); aim = i; const gap = Math.abs(i - p); if (!smooth || gap > 1.6) { if (smooth) { root.classList.add('blink'); setTimeout(() => { scrollTo({ top: reach(i), behavior: 'instant' }); p = i; v = 0; wake(); setTimeout(() => root.classList.remove('blink'), 90); }, 200); } else { scrollTo({ top: reach(i), behavior: 'instant' }); p = i; v = 0; } wake(); } else glide(i); };
  // A press takes you the whole way through in one breath. Touch the wheel and it lets go at once.
  let ride = null; const glide = (i) => { ride = { a: scrollY, b: reach(i), t: performance.now(), d: 2300 * Math.max(0.6, Math.abs(i - p)) }; wake(); }, drop = () => { ride = null; aim = null; };
  for (const e of ['wheel', 'touchstart']) addEventListener(e, drop, { passive: true });

  function frame(now) {
    raf = 0; const dt = Math.min(0.05, (now - prev) / 1000 || 0.016); prev = now; t0 += dt;
    if (ride) { const t = clamp((now - ride.t) / ride.d), k = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2; scrollTo({ top: ride.a + (ride.b - ride.a) * k, behavior: 'instant' }); if (t === 1) { ride = null; aim = null; } }
    const goal = turned(raw()); for (let n = 0; n < 3; n++) { const h = dt / 3, k = 70; v += ((goal - p) * k - v * 2 * Math.sqrt(k)) * h; p += v * h; } p = clamp(p, 0, last);
    for (const i of [0, 1]) scene.look[i] += (lookGoal[i] - scene.look[i]) * (1 - Math.exp(-dt * 4));
    const near = Math.round(p), at = Math.floor(p + 0.06); let moving = Math.abs(goal - p) > 2e-4 || Math.abs(v) > 2e-3 || !!ride;
    scene.worlds.forEach((w, i) => { if (w.blank) return; const g = w.here && i === at ? 1 : 0; w.lv = w.lv || 0; w.lv += ((g - w.lift) * 60 - w.lv * 10.5) * dt; w.lift = Math.max(0, w.lift + w.lv * dt); if (Math.abs(g - w.lift) > 1e-3 || Math.abs(w.lv) > 1e-3) moving = true; else { w.lift = g; w.lv = 0; } });
    if (Math.hypot(lookGoal[0] - scene.look[0], lookGoal[1] - scene.look[1]) > 0.003) moving = true;
    slow = slow * 0.93 + (dt > 0.024 ? 0.07 : 0); if (!moving) { if (scene.scale < 1) scene.quality(1); slow = 0; } else if (slow > 0.45 && q > 0.5) { q *= 0.8; slow = 0; scene.quality(q); } else if (q < 1) scene.quality(q);
    scene.render(p);
    if (near !== shown) { shown = near; History.prototype.replaceState.call(history, history.state, '', near ? '#' + names[near] : location.pathname + location.search); num.textContent = `${near + 1}/${last + 1}`; $('#prev').disabled = !near; $('#next').disabled = near === last; go.hidden = near === last; if (near < last) go.querySelector('span').textContent = list[near].go; for (const d of [0, 1]) fetchOne(near + d).catch(() => {}); }
    const rest = Math.abs(p - near) < 0.035; caps.forEach((c, i) => { const on = rest && i === near; if (c.classList.contains('on') !== on) { c.classList.toggle('on', on); c.inert = !on; } });
    root.classList.toggle('moving', !rest && near !== last); root.classList.toggle('blank', p > last - 0.35);
    const end = p > last - 0.004; if (end !== root.classList.contains('end')) { root.classList.toggle('end', end); if (end) paper.open(); }
    busy = moving;
    if (moving || !document.hidden && scene.worlds[near].here === undefined && near < last) wake();
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
  nudge = wake; const paper = lastPage(scene, last, wake);
  addEventListener('scroll', wake, { passive: true }); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const i = Math.round(p); scene.resize(); to(i, false); paper.size(); }, 120); });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { lookGoal = [(e.clientX / innerWidth - 0.5) * 2, -(e.clientY / innerHeight - 0.5) * 2]; wake(); } });
  // on a phone, tilting the finger's drag sideways looks around the layers
  let tx = null; const stage = $('#stage'); stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') tx = e.clientX; }); addEventListener('pointermove', (e) => { if (tx !== null && e.pointerType !== 'mouse') { lookGoal = [clamp((tx - e.clientX) / 90, -1.3, 1.3), 0]; wake(); } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (tx !== null) { tx = null; lookGoal = [0, 0]; wake(); } });
  const cur = () => aim ?? Math.round(p);
  addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea')) return; const on = e.target.closest?.('a,button'); if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !e.shiftKey && !on)) { e.preventDefault(); to(cur() + 1); } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && !on)) { e.preventDefault(); to(cur() - 1); } else if (e.key === 'Home') { e.preventDefault(); to(0); } else if (e.key === 'End') { e.preventDefault(); to(last); } });
  $('#prev').onclick = () => to(cur() - 1); $('#next').onclick = go.onclick = () => to(cur() + 1); $('#again').onclick = () => to(0); sound.button($('#sound'));
  addEventListener('hashchange', () => { const i = names.indexOf(location.hash.slice(1)); if (i >= 0 && i !== Math.round(p)) to(i, false); });
  root.classList.add('inside', 'ready'); scrollTo({ top: reach(from), behavior: 'instant' }); scene.resize();
  window.__inside = { scene, to, get p() { return p; }, last, show(x) { cancelAnimationFrame(raf); raf = 1; scene.render(x); } }; wake();
  // the rest arrive one at a time, while the visitor is standing still
  for (const i of list.map((_, i) => i).sort((a, b) => Math.abs(a - from) - Math.abs(b - from))) { await fetchOne(i).catch(() => {}); await new Promise((r) => setTimeout(r, 40)); }
}

/** The last world is a blank page, and whatever the visitor draws on it. */
function lastPage(scene, i, wake) {
  const cv = $('#yours'), c = cv.getContext('2d'), save = $('#save'), clear = $('#clear'), hint = $('#hint'); let lines = pencil.recall(), f, k = 1;
  const place = () => [f.x, f.y, f.s], tell = () => { save.disabled = clear.disabled = !lines.length; hint.hidden = lines.length > 0; };
  const redraw = () => { c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, cv.width, cv.height); pencil.all(c, lines, place()); tell(); };
  const size = () => { f = scene.frame(i); k = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * k; cv.height = innerHeight * k; for (const [n, x] of [['--fx', f.x], ['--fy', f.y], ['--fw', f.w], ['--fh', f.h]]) root.style.setProperty(n, `${x}px`); redraw(); };
  size(); pencil.brush($('#pad'), () => [0, 0, f.s], { down() { root.classList.add('inking'); hint.hidden = true; c.fillStyle = INK; }, move(a, b, v) { pencil.ink(c, a, b, place()); sound.scratch(v); }, up(l) { root.classList.remove('inking'); lines.push(l); pencil.keep(lines); tell(); } });
  clear.onclick = () => { lines = []; pencil.keep(lines); redraw(); $('#pad').focus?.(); };
  save.onclick = async () => { const b = await plate(lines), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'my-page-in-the-wani-verse.png'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
  return { size, open() { lines = pencil.recall(); size(); } };
}
/** A keepsake of the visitor's own drawing. Only their line and the name of the place, never her art. */
async function plate(lines) {
  await Promise.all(['400 90px "Gasoek One"', '700 40px "Brygada 1918"'].map((s) => document.fonts.load(s))); const w = 1080, h = 1350, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
  c.fillStyle = '#E8384F'; c.fillRect(0, 0, w, h); c.fillStyle = '#B31D36'; for (let y = 0; y < h / 18 + 1; y++) for (let x = 0; x < w / 18 + 1; x++) { const r = 8.4 * clamp((y * 18 - 500) / 850); if (r > 0.4) { c.beginPath(); c.arc(x * 18 + (y % 2) * 9, y * 18, r, 0, 7); c.fill(); } }
  c.fillStyle = 'rgba(28,11,20,.35)'; c.fillRect(226, 84, 672, 960); c.fillStyle = PAPER; c.fillRect(204, 60, 672, 960); c.save(); c.beginPath(); c.rect(204, 60, 672, 960); c.clip(); pencil.all(c, lines, [204, 60, 960]); c.restore();
  c.fillStyle = PAPER; c.textAlign = 'center'; c.font = '400 74px "Gasoek One"'; c.fillText('My world begins here', w / 2, 1150); c.font = '700 38px "Brygada 1918"'; c.fillText('Drawn on the last page of The Wani-Verse', w / 2, 1222); return new Promise((r) => cv.toBlob(r, 'image/png'));
}
