import { Book } from './book.js'; import * as pencil from '../pencil.js'; import * as sound from '../sound.js';
import { loadAssets, features, spreads, spreadStops, singleSheets, singleStops } from './pages.js';

const $ = (s) => document.querySelector(s), root = document.documentElement;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const DWELL = 0.16; // share of each scroll step, at both ends, where the page lies still

export async function start(sources, feats) {
  features.push(...feats);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const plain = (why) => { root.classList.remove('book'); root.classList.add('plain'); document.querySelectorAll('main.copy a').forEach((x) => x.removeAttribute('tabindex')); root.dataset.why = why; };
  if (reduce.matches || location.hash === '#plain') return plain('reduced motion');
  history.scrollRestoration = 'manual';
  const probe = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
  if (!probe) return plain('no webgl');
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  reduce.addEventListener('change', () => location.reload());
  const seen = sessionStorage.getItem('wani-printed') || /^#page-/.test(location.hash) || scrollY > 40;
  let ink = seen ? 1 : 0, inkRate = 1 / 2.9, begun = !!seen, seed = null;

  root.classList.add('book');
  // Keyboard users travel by the contents list and doorways; the hidden copy stays readable but out of the tab order.
  const copy = document.querySelectorAll('main.copy a'); copy.forEach((x) => (x.tabIndex = -1));
  // The cover needs two pictures. Show it at once and fetch the rest behind it.
  const first = ['masks', 'seal'], deep = /^#page-/.test(location.hash); let waiting = !deep;
  try { await loadAssets(sources, deep ? undefined : first); } catch (e) { return plain('assets'); }
  const rest = deep ? null : loadAssets(sources, Object.keys(sources).filter((k) => !first.includes(k)));
  const canvas = $('#stage canvas'), track = $('#track'), nav = $('#contents ol'), num = $('#num'), name = $('#name'), door = $('#door'); let ready = false;
  let book, last, stops, single, p = 0, vel = 0, ov = 0, settle = 1, lastScroll = 0, lastY = -1, dir = 1, drag = null, override = null, raf = 0, prev = 0, shown = -1;

  function build() {
    single = innerWidth / innerHeight < 0.95;
    const stopsNow = single ? singleStops : spreadStops, names = stopsNow.map((s) => s[0]);
    book && book.gl.getExtension('WEBGL_lose_context')?.loseContext();
    let cv = canvas; if (book) { cv = document.createElement('canvas'); $('#stage canvas').replaceWith(cv); }
    try { book = new Book(cv, { sheets: single ? singleSheets : spreads, grounds: (single ? [...singleStops, singleStops.at(-1)] : spreadStops).map((s) => s[1]), single, aspect: single ? 0.64 : 0.7, dprCap: single ? 2 : 2, margins: single ? [0.06, 0.06] : [0.07, 0.095], rise: single ? 0 : 0.034, foot: single ? 152 : 0 }); }
    catch (e) { console.error(e); return plain('webgl error'); }
    cv.addEventListener('webglcontextlost', (e) => { if (cv.isConnected) { e.preventDefault(); plain('context lost'); } });
    last = single ? singleSheets.length - 1 : spreads.length; stops = stopsNow; if (seed) book.seed(seed); book.ink = ink; book.waiting = true; book.rehearse(); book.waiting = waiting;
    track.style.height = `calc(${last} * var(--step) + 100lvh)`;
    nav.innerHTML = ''; names.forEach((n, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => { $('#contents').hidePopover?.(); go(i, Math.abs(i - at()) < 4); }; li.append(b); nav.append(li); });
    shown = -1;
  }
  const step = () => (track.offsetHeight - innerHeight) / last;
  const yOf = (i) => Math.round(i * step());
  const raw = () => clamp(scrollY / step(), 0, last);
  const turned = (r) => { const i = Math.floor(r), u = r - i; return i + clamp((u - DWELL) / (1 - DWELL * 2)); };
  // Keys and buttons count from the page you can see, or the one you are already heading to.
  let aim = null; const from = () => aim ?? at();
  function go(i, smooth = true) { i = clamp(i, 0, last); aim = i; lastScroll = performance.now(); scrollTo({ top: yOf(i), behavior: smooth ? 'smooth' : 'instant' }); wake(); }
  const at = () => Math.round(p);

  function frame(now) {
    raf = 0; const dt = Math.min(0.05, (now - prev) / 1000 || 0.016); prev = now;
    if (scrollY !== lastY) { if (lastY >= 0) dir = Math.sign(scrollY - lastY) || dir; lastY = scrollY; lastScroll = now; }
    // Gravity. Stop scrolling mid-turn and the page falls the way you were going.
    // The scrollbar is never touched, so the visitor is never moved against their will.
    const idle = now - lastScroll > 170 && !drag;
    settle += ((idle ? 1 : 0) - settle) * (1 - Math.exp(-dt * (idle ? 7 : 16)));
    const r = turned(raw()), f = r - Math.floor(r), bias = dir > 0 ? 0.3 : 0.7, fall = Math.floor(r) + (f > bias ? 1 : 0);
    let goal = r + (fall - r) * settle;
    if (override !== null) goal = override;
    // critically damped spring: no bounce, natural ease at both ends
    const k = drag ? 900 : 150, c = 2 * Math.sqrt(k);
    for (let n = 0; n < 3; n++) { const h = dt / 3; vel += ((goal - p) * k - vel * c) * h; p += vel * h; }
    p = clamp(p, 0, last);
    ov += (clamp((Math.abs(vel) - 2.4) / 9) - ov) * (1 - Math.exp(-dt * 10));
    book.peek += (peekGoal - book.peek) * (1 - Math.exp(-dt * 9));
    for (const q of [0, 1]) book.look[q] += (lookGoal[q] - book.look[q]) * (1 - Math.exp(-dt * 4));
    if (ink < 1 && begun) { ink = Math.min(1, ink + dt * inkRate); book.ink = ink < 1 ? ink : 1; if (ink === 1) { sessionStorage.setItem('wani-printed', '1'); root.classList.remove('printing'); } }
    const still = (ink === 1 || !begun) && Math.abs(goal - p) < 4e-4 && Math.abs(vel) < 4e-3 && idle && settle > 0.995 && Math.abs(peekGoal - book.peek) < 0.004 && Math.hypot(lookGoal[0] - book.look[0], lookGoal[1] - book.look[1]) < 0.004;
    if (still) { p = Math.round(p); vel = 0; ov = 0; aim = null; }
    tune(dt, still);
    book.update(p, ov); book.render();
    const leaf = dir > 0 ? Math.floor(p + 0.82) : Math.ceil(p - 0.82); if (leaf !== heard) { if (heard !== null && Math.abs(vel) > 0.1) sound.page(Math.abs(vel)); heard = leaf; }
    const s = at(); if (s !== shown) { shown = s; num.textContent = `${s + 1}/${last + 1}`; name.textContent = stops[s][0]; const d = stops[s][2]; door.hidden = !d; if (d) { door.href = d[0]; door.querySelector('span').textContent = d[1]; } if (ready) History.prototype.replaceState.call(history, history.state, '', s ? `#page-${s + 1}` : location.pathname); [...nav.querySelectorAll('button')].forEach((b, i) => b.toggleAttribute('aria-current', i === s)); $('#prev').disabled = s === 0; $('#next').disabled = s === last; const where = s === 0 ? 'cover' : s === last ? 'end' : 'mid'; if (root.dataset.at !== where) root.dataset.at = where; }
    if (!still) wake(); else idlePrepare();
  }
  let heard = null;
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const idlePrepare = () => (window.requestIdleCallback || ((f) => setTimeout(f, 60)))(() => { if (raf || waiting) return; const more = book.prepare(1); if (more) { const b = book; b.landed().then(() => b === book && idlePrepare()); } });
  // If this device cannot hold its frame rate, soften only the moving frames; a page at rest is always full resolution.
  let slow = 0, scale = 1;
  function tune(dt, still) {
    if (still) { if (scale < 1 && book.renderer.dpr !== fullDpr()) { book.quality(1); book.update(p, 0); book.render(); } slow = 0; return; }
    slow = slow * 0.92 + (dt > 0.021 ? 0.08 : 0);
    if (slow > 0.45 && scale > 0.55) { scale *= 0.82; slow = 0; }
    if (scale < 1) book.quality(scale);
  }
  const fullDpr = () => Math.min(book.dprCap, devicePixelRatio || 1);

  let peekGoal = 0; const lookGoal = [0, 0];
  build(); if (!book) return;
  const h = location.hash.match(/^#page-(\d+)$/); if (h) { go(+h[1] - 1, false); p = clamp(+h[1] - 1, 0, last); }
  // The first page is blank until somebody draws on it. Their line is where the ink starts.
  const blank = $('#blank'), pad = $('#blank canvas'); let ends = null, idleDraw = 0;
  const begin = (lines, rate) => { if (begun) return; begun = true; clearTimeout(idleDraw); ends?.(); seed = pencil.spread(lines); book.seed(seed); if (rate) inkRate = rate; root.classList.remove('drawing'); root.classList.add('printing'); wake(); };
  const lineOf = (t) => [0.10 + 0.50 * t + 0.075 * Math.sin(t * 17), 0.60 - 0.10 * t + 0.075 * Math.cos(t * 17), 0.003 + 0.003 * Math.abs(Math.sin(t * 17 + 0.6))];
  const own = Array.from({ length: 60 }, (_, i) => lineOf(i / 59));
  if (!begun) {
    const c = pad.getContext('2d'); let f, k; const place = () => [0.008 * f.h, 0, f.h];
    const lay = () => { f = book.cover(); k = Math.min(2, devicePixelRatio || 1); for (const [n, v] of [['--cx', f.x], ['--cy', f.y], ['--cw', f.w], ['--ch', f.h]]) root.style.setProperty(n, `${v}px`); pad.width = f.w * k; pad.height = f.h * k; c.scale(k, k); c.fillStyle = '#1C0B14'; };
    lay(); addEventListener('resize', () => { if (!begun) setTimeout(lay, 140); }); root.classList.add('drawing');
    ends = pencil.brush(pad, place, { down() { clearTimeout(idleDraw); blank.classList.add('inked'); }, move(a, b, v) { pencil.ink(c, a, b, place()); sound.scratch(v); }, up(l) { if (l.length < 2) l.push([l[0][0] + 0.004, l[0][1], 0.006]); pencil.keep([l]); begin([l]); } });
    idleDraw = setTimeout(() => { blank.classList.add('inked'); let i = 1; const t = setInterval(() => { if (begun) return clearInterval(t); pencil.ink(c, own[i - 1], own[i], place()); if (++i === own.length) { clearInterval(t); begin([own]); } }, 16); }, 7000);
    $('#skip').onclick = () => begin([own], 3.2);
  }
  const hurry = (e) => { if (ink < 1) { if (!begun) { if (e.type === 'pointerdown' || e.type === 'touchstart' || e.key === 'Tab' || blank.contains(e.target) && e.type === 'keydown') return; begin([own]); } inkRate = 3.2; wake(); } };
  for (const ev of ['wheel', 'keydown', 'pointerdown', 'touchstart']) addEventListener(ev, hurry, { passive: true });
  ready = true; addEventListener('scroll', wake, { passive: true });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const s = at(); if (innerWidth / innerHeight < 0.95 !== single) { build(); p = 0; go(0, false); } else { book.resize(); if (Math.abs(raw() - s) > 0.4) go(s, false); } wake(); }, 120); });
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('input,textarea,[popover]') || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = from();
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey && !e.target.closest('button,a'))) { e.preventDefault(); go(t + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey && !e.target.closest('button,a'))) { e.preventDefault(); go(t - 1); }
  });
  $('#prev').onclick = () => go(from() - 1); $('#next').onclick = () => go(from() + 1); $('#open').onclick = () => go(1);

  // Pick a page up by hand. Vertical swipes stay native (touch-action: pan-y); horizontal ones take the paper.
  const stage = $('#stage');
  stage.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, p, id: e.pointerId, moved: 0, t: performance.now() }; });
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { lookGoal[0] = (e.clientX / innerWidth - 0.5) * 2; lookGoal[1] = (e.clientY / innerHeight - 0.5) * 2; const edge = innerWidth / 2 + book.unit * book.aspect * (p < 0.5 ? 0.5 : 1); peekGoal = !drag && e.clientX > edge - 110 && e.clientX < edge + 40 && e.clientY > innerHeight * 0.3 ? 1 : 0; wake(); }
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(dx));
    if (drag.moved > 6) { if (override === null) { stage.setPointerCapture?.(drag.id); stage.classList.add('held'); } override = clamp(drag.p - dx / (book.unit * book.aspect * (single ? 1 : 1.7)), Math.max(0, Math.round(drag.p) - 1), Math.min(last, Math.round(drag.p) + 1)); wake(); }
  });
  const release = (e) => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; stage.classList.remove('held');
    if (override !== null) { const way = override - d.p, quick = performance.now() - d.t < 260, n = Math.abs(way) > (quick ? 0.04 : 0.26) ? Math.round(d.p) + Math.sign(way) : Math.round(d.p); go(n, false); lastY = scrollY; settle = 1; override = null; }
    else if (e.type === 'pointerup' && e.target.closest('#stage')) { const right = e.clientX > innerWidth / 2; if (performance.now() - d.t < 350) go(at() + (right ? 1 : -1)); }
    wake();
  };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);

  // "Go inside": the camera drops towards the hole in the mask, and the next page picks up from there.
  addEventListener('pageswap', (e) => { if (root.classList.contains('diving')) e.viewTransition?.skipTransition(); }); addEventListener('pageshow', (e) => { if (e.persisted) root.classList.remove('diving'); });
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href="/inside"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || p > 0.02 || ink < 1) return; e.preventDefault(); const f = book.cover(); root.style.setProperty('--dx', `${f.x + f.w * 0.385}px`); root.style.setProperty('--dy', `${f.y + f.h * 0.285}px`); root.classList.add('diving'); setTimeout(() => (location.href = a.href), 620); });
  sound.button($('#sound'));
  root.classList.add('ready');
  rest?.then(() => { waiting = book.waiting = false; wake(); idlePrepare(); }, () => plain('assets'));
  window.__book = { get book() { return book; }, go, show(v, o = 0) { cancelAnimationFrame(raf); raf = 1; book.update(v, o); book.render(); }, get p() { return p; }, get last() { return last; }, free() { raf = 0; wake(); } };
  wake(); idlePrepare();
}
