import { Book } from './book.js';
import { loadAssets, P } from './pages.js';
import { CssStrips, CanvasFold } from './rivals.js';
const $ = (s) => document.querySelector(s);
export async function startLab(sources) {
  await loadAssets(sources);
  const A = 0.7, pages = [P.turban, P.kosiA, P.kosiB, P.gaze];
  const a = new CssStrips($('#a'), pages, A), b = new CanvasFold($('#b'), pages, A);
  const cv = document.createElement('canvas'); $('#c').append(cv);
  const book = new Book(cv, { sheets: [{ front: P.endpaper, back: P.gaze }, { front: pages[0], back: pages[1] }, { front: pages[2], back: P.endpaper }], grounds: ['#2B1030', '#2B1030', '#2B1030', '#2B1030'], margins: [0.1, 0.1] });
  const set = (t) => { a.set(t); b.set(t); book.update(1 + t); book.render(); };
  const r = $('#t'), play = $('#play'); let raf = 0;
  r.oninput = () => { cancelAnimationFrame(raf); raf = 0; play.textContent = 'Play'; set(+r.value); };
  play.onclick = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; play.textContent = 'Play'; return; } play.textContent = 'Pause'; const t0 = performance.now(); const f = (n) => { const t = 0.5 - 0.5 * Math.cos((n - t0) / 1300); r.value = t; set(t); raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
  set(+r.value); window.__lab = { set, a, b, book };
  document.documentElement.classList.add('ready');
}
