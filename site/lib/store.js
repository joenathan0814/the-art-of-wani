// The whole content layer lives here: JSON files plus a media folder.
// To move to a hosted database later, replace read/write/saveMedia and nothing else changes.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

export const ROOT = process.env.CONTENT_DIR ? path.resolve(process.env.CONTENT_DIR) : path.join(/* turbopackIgnore: true */ process.cwd(), 'content');
const COLLECTIONS = ['artworks', 'projects', 'characters', 'journal', 'settings', 'inquiries'];
const file = (name) => { if (!COLLECTIONS.includes(name)) throw new Error('Unknown collection'); return path.join(ROOT, name === 'inquiries' ? 'private' : '', `${name}.json`); };

export async function read(name) {
  try { return JSON.parse(await fs.readFile(file(name), 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return name === 'settings' ? {} : []; throw e; }
}
let queue = Promise.resolve();
/** Change a collection safely: one writer at a time, and the file is swapped in whole. */
export function change(name, fn) {
  const job = queue.then(async () => {
    const next = await fn(await read(name)), f = file(name), tmp = `${f}.${crypto.randomUUID()}.tmp`;
    await fs.mkdir(path.dirname(f), { recursive: true }); await fs.writeFile(tmp, JSON.stringify(next, null, 1)); await fs.rename(tmp, f); return next;
  });
  queue = job.catch(() => {}); return job;
}

const live = (x) => x.published !== false;
const byOrder = (a, b) => (a.order ?? 99) - (b.order ?? 99);
export const artworks = async () => (await read('artworks')).filter(live).sort(byOrder);
export const projects = async () => (await read('projects')).filter(live).sort(byOrder);
export const characters = async () => (await read('characters')).filter(live).sort(byOrder);
export const journal = async () => (await read('journal')).filter(live).sort((a, b) => b.date.localeCompare(a.date));
export const settings = () => read('settings');

export const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'untitled';
