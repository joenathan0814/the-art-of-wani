import path from 'node:path'; import fs from 'node:fs/promises'; import sharp from 'sharp'; import { ImageResponse } from 'next/og'; import { ROOT, read } from '@/lib/store'; import { isHex, isDark } from '@/lib/look';
const W = 1200, H = 630, kept = new Map(); let fonts;
const loadFonts = () => (fonts ??= Promise.all([['Gasoek', 'gasoek-one.ttf'], ['Brygada', 'brygada-1918-bold.ttf']].map(async ([name, f]) => ({ name, data: await fs.readFile(path.join(process.cwd(), 'lib/fonts', f)), style: 'normal', weight: 400 }))));
/** A 1200 x 630 JPEG: the whole picture, never cropped, beside its title on its own table colour. Small enough for WhatsApp. */
export async function GET(_, { params }) {
  const base = (await params).file.match(/^([a-z0-9-]+)\.jpg$/)?.[1], none = () => new Response('Not found', { status: 404 }); if (!base) return none();
  const [arts, cast, projects, posts] = await Promise.all(['artworks', 'characters', 'projects', 'journal'].map(read)), on = (x) => x.published !== false; let m, color, title;
  const a = arts.filter(on).find((x) => x.media?.base === base); if (a) { m = a.media; color = a.table; title = a.title; }
  if (!m) for (const c of cast.filter(on)) { const v = c.views?.find((x) => x.media?.base === base); if (v) { m = v.media; color = projects.find((p) => p.slug === c.project)?.table || '#E39A4B'; title = c.name; } }
  if (!m) { const p = posts.filter(on).find((x) => x.media?.base === base); m = p?.media; color = '#A78BFA'; title = p?.title; }
  if (!m) return none(); if (!isHex(color)) color = '#2B1030';
  const key = `${base}|${color}|${title}`;
  if (!kept.has(key)) {
    const art = await sharp(path.join(ROOT, 'media', `${base}-${m.sizes.at(-1)}.webp`)).resize({ width: 640, height: 562, fit: 'inside' }).jpeg({ quality: 92 }).toBuffer({ resolveWithObject: true }), { width: w, height: h } = art.info;
    const ink = isDark(color) ? '#F4ECDA' : '#1C0B14', room = W - w - 60 * 2 - 44, words = title.split(/\s+/), longest = Math.max(...words.map((x) => x.length)); let size = Math.min(132, room / (longest * 0.74));
    const lines = () => { let n = 1, x = 0; for (const q of words) { const l = (q.length + 1) * size * 0.72; if (x && x + l > room + size * 0.3) { n++; x = 0; } x += l; } return n; }; while (size > 40 && lines() * size > 370) size -= 4;
    let n = 0; const png = await new ImageResponse(<div style={{ display: 'flex', width: W, height: H, background: color, color: ink, alignItems: 'center', justifyContent: 'space-between', padding: '0 44px 0 60px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', width: room }}><div style={{ display: 'flex', flexWrap: 'wrap', fontFamily: 'Gasoek', fontSize: size, lineHeight: 1 }}>{words.map((q, i) => <div key={i} style={{ display: 'flex', marginRight: size * 0.26 }}>{[...q].map((c, j) => { const k = Math.sin(n++ * 2.4 + title.length); return <span key={j} style={{ transform: `translateY(${k * size * 0.022}px) rotate(${k * 1.5}deg)` }}>{c}</span>; })}</div>)}</div>
        <div style={{ display: 'flex', fontFamily: 'Brygada', fontSize: 32, marginTop: 30 }}>Cassandra Mark</div></div>
      <img src={`data:image/jpeg;base64,${art.data.toString('base64')}`} width={w} height={h} style={{ border: `6px solid ${ink}`, transform: 'rotate(1.6deg)' }} /></div>, { width: W, height: H, fonts: await loadFonts() }).arrayBuffer();
    if (kept.size > 80) kept.clear(); kept.set(key, await sharp(Buffer.from(png)).flatten({ background: color }).jpeg({ quality: 84, mozjpeg: true }).toBuffer());
  }
  return new Response(kept.get(key), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400' } });
}
