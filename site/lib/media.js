import sharp from 'sharp'; import fs from 'node:fs/promises'; import path from 'node:path';
export const WIDTHS = [480, 960, 1600];
/** Store web sizes beside an untouched original. `input` is a buffer or path. Returns the media record. */
export async function ingest(root, base, input, { crop, original } = {}) {
  const dir = path.join(root, 'media'); await fs.mkdir(dir, { recursive: true });
  let im = sharp(input, { limitInputPixels: 120e6 }).rotate(); if (crop) im = im.extract(crop);
  const { data, info } = await im.flatten({ background: '#ffffff' }).toColourspace('srgb').png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height, max = Math.min(3200, w), sizes = [...WIDTHS.filter((x) => x < max * 0.92), max];
  for (const s of sizes) await sharp(data).resize({ width: s, withoutEnlargement: true }).webp({ quality: s === max ? 90 : 84, effort: 5 }).toFile(path.join(dir, `${base}-${s}.webp`));
  if (original) { const o = path.join(root, 'originals'); await fs.mkdir(o, { recursive: true }); await fs.writeFile(path.join(o, base + original), input); }
  return { base, w: max, h: Math.round((h * max) / w), sizes };
}
