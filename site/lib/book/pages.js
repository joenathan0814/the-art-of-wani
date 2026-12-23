// Page compositions. Each is drawn at print size into a canvas and handed to the paper.
const C = { paper: '#F4ECDA', ink: '#1C0B14', straw: '#E8384F', plum: '#4A1840', lav: '#A78BFA', ox: '#5A0D20', ochre: '#F2AE30' };
export const art = {};
const D = '"Gasoek One"', B = '"Brygada 1918"', H = '"Caveat Brush"';

export async function loadAssets(sources, only) {
  await Promise.all([
    ...Object.entries(sources).filter(([k]) => !only || only.includes(k)).map(async ([k, src]) => { const i = new Image(); i.src = src; await i.decode(); art[k] = i; }),
    ...[`40px ${D}`, `40px ${B}`, `700 40px ${B}`, `italic 40px ${B}`, `40px ${H}`].map((f) => document.fonts.load(f)),
  ]);
}

let grainTile;
function grain(g, w, h, a = 0.5) {
  if (!grainTile) {
    grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 256;
    const c = grainTile.getContext('2d'), d = c.createImageData(256, 256);
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < d.data.length; i += 4) { const v = 226 + rnd() * 29; d.data[i] = v; d.data[i + 1] = v - 2; d.data[i + 2] = v - 5; d.data[i + 3] = 255; }
    c.putImageData(d, 0, 0);
    c.globalAlpha = 0.16; c.strokeStyle = '#8a6a4a'; c.lineWidth = 0.7;
    for (let i = 0; i < 26; i++) { const x = rnd() * 240, y = rnd() * 240, a2 = rnd() * 6.3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a2) * 6, y + Math.sin(a2) * 6, x + Math.cos(a2 + 0.6) * 12, y + Math.sin(a2 + 0.6) * 12); c.stroke(); }
  }
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = a; g.fillStyle = g.createPattern(grainTile, 'repeat'); g.fillRect(0, 0, w, h); g.restore();
}
/** Draw a crop of an artwork (fractions of the source) to fill a box, never distorting it. */
function crop(g, im, box, src = [0, 0, 1, 1], fx = 0.5, fy = 0.5) {
  const [x, y, w, h] = box; let sx = src[0] * im.naturalWidth, sy = src[1] * im.naturalHeight, sw = src[2] * im.naturalWidth, sh = src[3] * im.naturalHeight;
  const r = w / h; if (sw / sh > r) { const n = sh * r; sx += (sw - n) * fx; sw = n; } else { const n = sw / r; sy += (sh - n) * fy; sh = n; }
  g.imageSmoothingQuality = 'high'; g.drawImage(im, sx, sy, sw, sh, x, y, w, h);
}
function dots(g, x, y, w, h, color, cell, fn) {
  g.fillStyle = color; g.beginPath();
  for (let r = 0, yy = y; yy < y + h + cell; yy += cell * 0.5, r++) for (let xx = x + (r % 2 ? cell / 2 : 0); xx < x + w + cell; xx += cell) {
    const a = fn((xx - x) / w, (yy - y) / h) * cell * 0.52; if (a > 0.4) { g.moveTo(xx + a, yy); g.arc(xx, yy, a, 0, 6.2832); }
  }
  g.save(); g.clip(); g.restore(); g.fill();
}
/** Cut-paper lettering: each letter sits a little high, low or askew, as in Cassandra's own titles. */
function cut(g, text, x, y, size, color, { align = 'left', track = -0.015, bounce = 1, max } = {}) {
  g.save(); g.font = `${size}px ${D}`; g.textBaseline = 'alphabetic';
  const wOf = () => [...text].reduce((a, c) => a + g.measureText(c).width + track * size, 0);
  let w = wOf(); if (max && w > max) { size *= max / w; g.font = `${size}px ${D}`; w = wOf(); }
  let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; g.fillStyle = color;
  [...text].forEach((ch, i) => {
    const m = g.measureText(ch).width, k = Math.sin(i * 2.4 + text.length) * bounce;
    g.save(); g.translate(cx + m / 2, y + k * size * 0.022); g.rotate(k * 0.026); g.scale(1, 1 + Math.cos(i * 1.9) * 0.035 * bounce); g.fillText(ch, -m / 2, 0); g.restore();
    cx += m + track * size;
  });
  g.restore(); return size;
}
function para(g, text, x, y, width, size, { font = B, color = C.ink, lead = 1.42, style = '', align = 'left' } = {}) {
  g.font = `${style} ${size}px ${font}`.trim(); g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic';
  const lines = []; let l = '';
  for (const wd of text.split(' ')) { const t = l ? l + ' ' + wd : wd; if (g.measureText(t).width > width && l) { lines.push(l); l = wd; } else l = t; }
  lines.push(l); lines.forEach((s, i) => g.fillText(s, x, y + i * size * lead)); g.textAlign = 'left';
  return y + lines.length * size * lead;
}
function label(g, text, x, y, size, rot = -0.02, bg = C.ochre, fg = C.ink) {
  g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px ${H}`; const w = g.measureText(text).width;
  g.fillStyle = bg; g.fillRect(-size * 0.5, -size * 1.02, w + size, size * 1.5); g.fillStyle = fg; g.textBaseline = 'alphabetic'; g.fillText(text, 0, 0); g.restore();
}
function seal(g, x, y, h, light) {
  const im = art.seal, w = (h * im.naturalWidth) / im.naturalHeight;
  if (!light) { g.save(); g.globalCompositeOperation = 'multiply'; g.drawImage(im, x, y, w, h); g.restore(); return w; }
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const q = c.getContext('2d'); q.drawImage(im, 0, 0);
  const d = q.getImageData(0, 0, c.width, c.height), n = parseInt(light.slice(1), 16);
  for (let i = 0; i < d.data.length; i += 4) { const k = Math.min(1, Math.max(0, (245 - d.data[i + 1]) / 130)); d.data[i] = n >> 16; d.data[i + 1] = (n >> 8) & 255; d.data[i + 2] = n & 255; d.data[i + 3] = k * 255; }
  q.putImageData(d, 0, 0); g.drawImage(c, x, y, w, h); return w;
}
const folio = (g, w, h, n, side, color = C.ink) => { g.font = `${h * 0.0165}px ${H}`; g.fillStyle = color; g.textAlign = side === 'l' ? 'left' : 'right'; g.fillText(String(n), side === 'l' ? w * 0.065 : w * 0.935, h * 0.965); g.textAlign = 'left'; };
function page(fn, { bg = C.paper, tooth = 0.5 } = {}) {
  return (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { alpha: false }); g.fillStyle = bg; g.fillRect(0, 0, w, h); fn(g, w, h); if (tooth) grain(g, w, h, tooth); return c; };
}

/** Two pages Cassandra chooses herself: whatever she marks "Show in the book". Odd shapes sit whole on their own colour. */
export const features = [];
const feature = (i, side) => page((g, w, h) => {
  const f = features[i], im = art['feat' + i]; if (!f || !im) { dots(g, 0, 0, w, h, C.straw, w * 0.036, (x, y) => 0.3 + 0.5 * y); return; }
  const r = im.naturalWidth / im.naturalHeight, close = r > 0.6 && r < 0.86;
  if (close) crop(g, im, [0, 0, w, h], [0, 0, 1, 1], 0.5, 0.3);
  else { g.fillStyle = f.table; g.fillRect(0, 0, w, h); const m = w * 0.06, bw = w - m * 2, bh = h * 0.84, k = Math.min(bw / r, bh), iw = k * r; g.drawImage(im, (w - iw) / 2, m + (bh - k) / 2, iw, k); }
  label(g, f.title, side === 'l' ? w * 0.1 : w * 0.09, h * 0.925, h * 0.029, -0.016);
}, { tooth: 0.16 });

export const P = {
  cover: page((g, w, h) => {
    const s = w * 0.135;
    crop(g, art.masks, [s, 0, w - s, h], [0, 0, 1, 1], 0.5, 0.55);
    const gr = g.createLinearGradient(0, h * 0.62, 0, h); gr.addColorStop(0, 'rgba(40,4,20,0)'); gr.addColorStop(1, 'rgba(40,4,20,.86)'); g.fillStyle = gr; g.fillRect(s, h * 0.62, w, h * 0.38);
    g.fillStyle = C.straw; g.fillRect(0, 0, s, h);
    dots(g, 0, h * 0.5, s, h * 0.5, C.ox, w * 0.019, (_, y) => y * 0.95);
    g.save(); g.translate(s * 0.32, h * 0.04); g.rotate(Math.PI / 2); cut(g, 'CASSANDRA MARK', 0, 0, s * 0.5, C.paper, { bounce: 0.6 }); g.restore();
    seal(g, s * 0.22, h * 0.885, s * 0.78, C.paper);
    cut(g, 'THE', s + w * 0.05, h * 0.742, h * 0.05, C.paper);
    const z = cut(g, 'WANI-', s + w * 0.05, h * 0.855, h * 0.125, C.paper, { max: w * 0.79 });
    cut(g, 'VERSE', s + w * 0.05, h * 0.855 + z * 0.84, z * 1.1, C.paper, { max: w * 0.79 });
  }, { tooth: 0.18 }),
  endpaper: page((g, w, h) => {
    dots(g, 0, 0, w, h, C.straw, w * 0.036, (x, y) => 0.25 + 0.7 * Math.pow(Math.abs(Math.sin(x * 2.6 + y * 2.1)), 1.6));
  }, { bg: C.ox }),
  title: page((g, w, h) => {
    const ls = [['EVERY', C.ink], ['WORLD', C.ink], ['BEGINS', C.ink], ['WITH A', C.ink], ['DRAWING.', C.straw]]; let y = h * 0.215;
    ls.forEach(([t, c]) => { const z = cut(g, t, w * 0.09, y, h * 0.125, c, { max: w * 0.82 }); y += z * 0.12 + h * 0.104; });
    para(g, 'I draw characters. I build worlds. I tell stories.', w * 0.095, h * 0.79, w * 0.56, h * 0.0255, { lead: 1.36 });
    seal(g, w * 0.76, h * 0.765, h * 0.115); folio(g, w, h, 1, 'r');
  }),
  coral: page((g, w, h) => {
    const im = art.coral, ih = (w * im.naturalHeight) / im.naturalWidth; g.drawImage(im, 0, h - ih, w, ih);
    const gr = g.createLinearGradient(0, h - ih, 0, h - ih + h * 0.07); gr.addColorStop(0, '#1c150b'); gr.addColorStop(1, 'rgba(28,21,11,0)'); g.fillStyle = gr; g.fillRect(0, h - ih - 1, w, h * 0.07);
    label(g, 'The girl with the coral earring', w * 0.09, h * 0.075, h * 0.024, -0.015); folio(g, w, h, 2, 'l', C.paper);
  }, { bg: '#1c150b', tooth: 0.2 }),
  meet: page((g, w, h) => {
    cut(g, 'Hi, I’m', w * 0.1, h * 0.155, h * 0.07, C.ink); cut(g, 'Cassandra.', w * 0.1, h * 0.25, h * 0.105, C.straw, { max: w * 0.8 });
    const z = h * 0.0268;
    let y = para(g, 'Mangaka, illustrator and visual development artist in Lekki, Nigeria.', w * 0.1, h * 0.34, w * 0.76, z * 1.16, { style: '700', lead: 1.3 });
    y = para(g, 'I create, write and colour comics. I design characters down to their shell earrings, and I build the kingdoms they come from: the cloth, the kettles, the forest you should not walk into.', w * 0.1, y + h * 0.026, w * 0.76, z);
    g.save(); g.translate(w * 0.11, h * 0.79); g.rotate(-0.035); para(g, '“I’m cursed with whimsy. I can’t do anything for purely profit.”', 0, 0, w * 0.74, h * 0.041, { font: H, color: C.plum, lead: 1.12 }); g.restore(); folio(g, w, h, 3, 'r');
  }),
  gaze: page((g, w, h) => {
    const m = w * 0.055, gap = h * 0.012, rows = [[art.coral, [0.1, 0.285, 0.6, 0.12]], [art.kosi, [0.66, 0.285, 0.28, 0.11]], [art.masks, [0.16, 0.395, 0.68, 0.09]], [art.oldman, [0.3, 0.335, 0.5, 0.12]], [art.turban, [0.27, 0.425, 0.49, 0.1]]];
    const bh = (h - m * 2 - gap * 4) / 5, sk = h * 0.016;
    rows.forEach(([im, s], i) => { const y = m + i * (bh + gap), a = i ? (i % 2 ? sk : -sk) / 2 : 0, b = i < 4 ? (i % 2 ? -sk : sk) / 2 : 0;
      g.save(); g.beginPath(); g.moveTo(m, y - a); g.lineTo(w - m, y + a); g.lineTo(w - m, y + bh - b); g.lineTo(m, y + bh + b); g.closePath(); g.clip(); crop(g, im, [m, y - sk, w - m * 2, bh + sk * 2], s); g.restore(); g.lineWidth = h * 0.0035; g.strokeStyle = C.ink; g.lineJoin = 'miter'; g.stroke(); });
  }, { tooth: 0.25 }),
  turban: page((g, w, h) => {
    const im = art.turban, ih = h * 0.80, iw = (ih * im.naturalWidth) / im.naturalHeight; g.drawImage(im, (w - iw) / 2 - w * 0.012, h - ih, iw, ih);
    const gr = g.createLinearGradient(0, h - ih, 0, h - ih + h * 0.03); g.fillStyle = C.straw; g.fillRect(0, 0, w, h - ih); g.fillStyle = C.ink; g.fillRect(0, h - ih, w, h * 0.004);
    cut(g, 'Look at', w * 0.08, h * 0.088, h * 0.066, C.paper); cut(g, 'me.', w * 0.08, h * 0.168, h * 0.092, C.paper); folio(g, w, h, 5, 'r', C.paper);
  }, { tooth: 0.22 }),
  kosiA: page((g, w, h) => {
    const x = w * 0.30, y = h * 0.055, pw = w * 0.64, ph = h * 0.885; g.save(); g.beginPath(); g.rect(x, y, pw, ph); g.clip(); crop(g, art.kosi, [x, y, pw, ph], [0.015, 0.115, 0.46, 0.835], 0.3, 0.5); g.restore(); g.strokeStyle = C.ink; g.lineWidth = h * 0.0035; g.strokeRect(x, y, pw, ph);
    g.save(); g.translate(w * 0.245, h * 0.93); g.rotate(-Math.PI / 2); cut(g, 'KOSI', 0, 0, h * 0.2, C.straw, { max: h * 0.5 }); g.restore(); folio(g, w, h, 10, 'l');
  }),
  kosiB: page((g, w, h) => {
    const fr = (x, y, ww, hh, s, r) => { g.save(); g.translate(x + ww / 2, y + hh / 2); g.rotate(r); g.beginPath(); g.rect(-ww / 2, -hh / 2, ww, hh); g.save(); g.clip(); crop(g, art.kosi, [-ww / 2, -hh / 2, ww, hh], s); g.restore(); g.strokeStyle = C.ink; g.lineWidth = h * 0.0035; g.stroke(); g.restore(); };
    fr(w * 0.06, h * 0.055, w * 0.88, h * 0.43, [0.545, 0.13, 0.455, 0.42], 0); fr(w * 0.06, h * 0.505, w * 0.46, h * 0.335, [0.525, 0.585, 0.41, 0.35], -0.018);
    let y = para(g, 'Thirteen. Princess of Ala-Eze, where twins are forbidden.', w * 0.57, h * 0.55, w * 0.37, h * 0.0255, { style: '700', lead: 1.28 });
    para(g, 'So she lives in secret, while her brother Eze is crown prince. Then he is cursed.', w * 0.57, y + h * 0.014, w * 0.37, h * 0.0235, { lead: 1.36 });
    label(g, 'Journey to Eluigwe', w * 0.09, h * 0.905, h * 0.032, -0.02); folio(g, w, h, 11, 'r');
  }),
  tatashe: page((g, w, h) => { crop(g, art.sword, [0, 0, w, h], [0, 0, 1, 1], 0.52, 0.5); cut(g, 'Tatashe', w * 0.07, h * 0.1, h * 0.085, C.paper, { max: w * 0.7 }); folio(g, w, h, 12, 'l', C.paper); }, { tooth: 0.15 }),
  weeping: page((g, w, h) => { crop(g, art.weeping, [0, 0, w, h], [0, 0, 1, 0.985], 0.5, 0.35); folio(g, w, h, 13, 'r', C.paper); }, { tooth: 0.15 }),
  process: page((g, w, h) => {
    const x = w * 0.06, y = w * 0.06, pw = w * 0.88, ph = h * 0.765; crop(g, art.process, [x, y, pw, ph], [0.325, 0.1, 0.665, 0.82], 0.45, 0.1); g.strokeStyle = C.ink; g.lineWidth = h * 0.0035; g.strokeRect(x, y, pw, ph);
    cut(g, 'Still wet.', w * 0.06, h * 0.91, h * 0.066, C.ink); para(g, 'On the screen, mid-thought. No answers yet, only colour.', w * 0.61, h * 0.872, w * 0.33, h * 0.0215, { lead: 1.3 }); folio(g, w, h, 16, 'l');
  }),
  feat1: (w, h) => feature(0, 'l')(w, h),
  feat2: (w, h) => feature(1, 'r')(w, h),
  worldA: page((g, w, h) => {
    dots(g, 0, 0, w, h * 0.5, C.plum, w * 0.034, (_, y) => Math.pow(1 - y, 1.4));
    cut(g, 'JOURNEY', w * 0.09, h * 0.47, h * 0.12, C.paper, { max: w * 0.82 }); cut(g, 'TO', w * 0.09, h * 0.565, h * 0.085, C.ochre); cut(g, 'ELUIGWE', w * 0.09, h * 0.69, h * 0.13, C.paper, { max: w * 0.82 });
    para(g, 'Two twins, one curse, and the long road to the land of the gods.', w * 0.095, h * 0.775, w * 0.7, h * 0.029, { color: C.paper, style: '700', lead: 1.32 }); folio(g, w, h, 14, 'l', C.paper);
  }, { bg: '#2B1030', tooth: 0.3 }),
  worldB: page((g, w, h) => {
    cut(g, 'The sea gets', w * 0.09, h * 0.125, h * 0.062, C.ink, { max: w * 0.82 }); cut(g, 'into everything.', w * 0.09, h * 0.2, h * 0.07, C.straw, { max: w * 0.82 });
    const fr = (x, y, ww, hh, s, r) => { g.save(); g.translate(x + ww / 2, y + hh / 2); g.rotate(r); g.beginPath(); g.rect(-ww / 2, -hh / 2, ww, hh); g.save(); g.clip(); crop(g, art.kosi, [-ww / 2, -hh / 2, ww, hh], s); g.restore(); g.strokeStyle = C.ink; g.lineWidth = h * 0.0035; g.stroke(); g.restore(); };
    fr(w * 0.09, h * 0.25, w * 0.52, h * 0.235, [0.66, 0.405, 0.276, 0.16], -0.014); fr(w * 0.52, h * 0.455, w * 0.4, h * 0.2, [0.194, 0.528, 0.2, 0.14], 0.02);
    para(g, 'Ala-Eze sits close to the ocean, so shells, coral and tide patterns run through its clothes, its pots and its earrings.', w * 0.095, h * 0.735, w * 0.78, h * 0.0262);
    label(g, 'A city where twins are forbidden', w * 0.12, h * 0.9, h * 0.029, -0.018); folio(g, w, h, 15, 'r');
  }),
  process: page((g, w, h) => {
    const x = w * 0.06, y = w * 0.06, pw = w * 0.88, ph = h * 0.765; crop(g, art.process, [x, y, pw, ph], [0.325, 0.1, 0.665, 0.82], 0.45, 0.1); g.strokeStyle = C.ink; g.lineWidth = h * 0.0035; g.strokeRect(x, y, pw, ph);
    cut(g, 'Still wet.', w * 0.06, h * 0.91, h * 0.066, C.ink); para(g, 'On the screen, mid-thought. No answers yet, only colour.', w * 0.61, h * 0.872, w * 0.33, h * 0.0215, { lead: 1.3 }); folio(g, w, h, 10, 'l');
  }),
  pencil: page((g, w, h) => {
    const x = w * 0.08, y = h * 0.06, pw = w * 0.84, ph = h * 0.56; g.save(); g.translate(w / 2, y + ph / 2); g.rotate(0.012); g.globalCompositeOperation = 'multiply'; crop(g, art.kosi, [-pw / 2, -ph / 2, pw, ph], [0.525, 0.585, 0.41, 0.35]); g.restore();
    cut(g, 'It starts', w * 0.09, h * 0.74, h * 0.075, C.ink, { max: w * 0.8 }); cut(g, 'in pencil.', w * 0.09, h * 0.83, h * 0.075, C.straw, { max: w * 0.8 });
    para(g, 'Kosi, worried, before anybody gave her any colour.', w * 0.095, h * 0.885, w * 0.7, h * 0.0245, { lead: 1.3 }); folio(g, w, h, 17, 'r');
  }),
  studio: page((g, w, h) => {
    dots(g, 0, h * 0.55, w, h * 0.45, C.ochre, w * 0.034, (_, y) => Math.pow(y, 1.2)); cut(g, 'What shall', w * 0.09, h * 0.14, h * 0.075, C.ink, { max: w * 0.8 }); cut(g, 'we make?', w * 0.09, h * 0.235, h * 0.085, C.straw, { max: w * 0.8 });
    ['Comics', 'Characters', 'Covers and posters', 'Worlds', 'Illustration'].forEach((t, i) => { const y = h * (0.35 + i * 0.087); g.font = `${h * 0.05}px ${H}`; g.fillStyle = C.ink; g.textBaseline = 'alphabetic'; g.fillText(t, w * 0.095, y); g.fillStyle = C.ink; g.fillRect(w * 0.095, y + h * 0.018, w * 0.81, h * 0.0022); }); folio(g, w, h, 18, 'l');
  }),
  contact: page((g, w, h) => {
    dots(g, 0, h * 0.6, w, h * 0.4, C.plum, w * 0.034, (_, y) => Math.pow(y, 1.3));
    [['THE NEXT', C.paper], ['WORLD', C.paper], ['IS', C.paper], ['YOURS.', C.paper]].reduce((y, [t, c]) => y + cut(g, t, w * 0.09, y, h * 0.135, c, { max: w * 0.82 }) * 0.1 + h * 0.107, h * 0.2);
    para(g, 'Comics, characters, covers and whole kingdoms. Tell me what you are making.', w * 0.095, h * 0.665, w * 0.7, h * 0.027, { color: C.paper, style: '700', lead: 1.35 });
    label(g, 'theartofwani@gmail.com', w * 0.12, h * 0.85, h * 0.037, -0.02, C.paper);
  }, { bg: C.straw, tooth: 0.3 }),
  backcover: page((g, w, h) => {
    dots(g, 0, 0, w, h, C.straw, w * 0.036, (x, y) => Math.max(0, 1.05 - Math.hypot(x - 0.5, (y - 0.5) / 0.7) * 1.5)); const s = h * 0.17; g.fillStyle = C.paper; g.fillRect(w / 2 - s * 0.47, h / 2 - s * 0.62, s * 0.94, s * 1.24); seal(g, w / 2 - s * 0.364, h / 2 - s / 2, s);
  }, { bg: C.ox, tooth: 0.2 }),
};
/** Reverse of a single-sided page on phones: bare stock with a ghost of the print showing through. */
export const reverse = (fn) => (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { alpha: false }); g.fillStyle = C.paper; g.fillRect(0, 0, w, h); g.save(); g.globalAlpha = 0.1; g.translate(w, 0); g.scale(-1, 1); g.drawImage(fn(w >> 2, h >> 2), 0, 0, w, h); g.restore(); grain(g, w, h, 0.5); return c; };

const bk = (front, back, board) => ({ front: P[front], back: P[back], board });
export const spreads = [bk('cover', 'endpaper', true), bk('title', 'coral'), bk('meet', 'gaze'), bk('turban', 'feat1'), bk('feat2', 'kosiA'), bk('kosiB', 'tatashe'), bk('weeping', 'worldA'), bk('worldB', 'process'), bk('pencil', 'studio'), bk('contact', 'backcover', true)];
const work = ['/work', 'See all the work'], kosi = ['/characters/kosi', 'Meet Kosi'], tat = ['/projects/tatashe', 'Read about Tatashe'], world = ['/worlds', 'Enter the world'], sk = ['/sketchbook', 'Open the sketchbook'], hire = ['/hire', 'Start a project'], me = ['/about', 'About Cassandra'], inside = ['/inside', 'Go inside'];
// [name, table colour, doorway]
export const spreadStops = [['Cover', '#2B1030', inside], ['Title page', '#E8384F', work], ['Meet the artist', '#2F8F74', me], ['The gaze', '#E39A4B', work], ['Two paintings', '#5A0D20', work], ['Kosi', '#6C86AE', kosi], ['Tatashe', '#A78BFA', tat], ['Journey to Eluigwe', '#F2AE30', world], ['Sketchbook', '#4A1840', sk], ['Work with me', '#2F8F74', hire], ['Back cover', '#E8384F', hire]];
const singles = [['cover', '#2B1030', 'Cover', inside], ['title', '#E8384F', 'Title page', work], ['coral', '#2F8F74', 'Coral earring', work], ['meet', '#2F8F74', 'Meet the artist', me], ['gaze', '#E39A4B', 'The gaze', work], ['turban', '#2B1030', 'Red turban', work], ['feat1', '#5A0D20', 'A painting', work], ['feat2', '#5A0D20', 'Another painting', work], ['kosiA', '#6C86AE', 'Kosi', kosi], ['kosiB', '#6C86AE', 'Kosi, up close', kosi], ['tatashe', '#A78BFA', 'Tatashe', tat], ['weeping', '#4A1840', 'Weeping girl', tat], ['worldA', '#F2AE30', 'Journey to Eluigwe', world], ['worldB', '#F2AE30', 'The sea', world], ['process', '#E39A4B', 'Work in progress', sk], ['pencil', '#4A1840', 'In pencil', sk], ['studio', '#2F8F74', 'What shall we make?', hire], ['contact', '#4A1840', 'Get in touch', hire]];
export const singleSheets = singles.map(([k], i) => ({ front: P[k], back: i ? reverse(P[k]) : P.endpaper, board: i === 0 || i === singles.length - 1 }));
export const singleStops = singles.map(([, c, n, d]) => [n, c, d]);
