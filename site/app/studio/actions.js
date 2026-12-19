'use server';
import { cookies, headers } from 'next/headers'; import { redirect } from 'next/navigation'; import fs from 'node:fs/promises'; import path from 'node:path'; import crypto from 'node:crypto';
import { checkPassword, setPassword, token } from '@/lib/password'; import { requireStudio } from '@/lib/auth'; import { KINDS } from '@/lib/kinds'; import { read, change, slugify, ROOT } from '@/lib/store'; import { ingest } from '@/lib/media'; import { isHex } from '@/lib/look';

let misses = [];
const enter = async () => { const h = await headers(); (await cookies()).set('studio', await token(), { httpOnly: true, sameSite: 'lax', secure: h.get('x-forwarded-proto') === 'https', path: '/', maxAge: 14 * 86400 }); };
export async function login(_, fd) {
  misses = misses.filter((t) => Date.now() - t < 9e5); if (misses.length >= 10) return { error: 'Too many wrong tries. Wait fifteen minutes.' };
  if (!(await checkPassword(fd.get('password')))) { misses.push(Date.now()); return { error: 'That is not the password.' }; }
  misses = []; await enter(); redirect('/studio');
}
export async function logout() { (await cookies()).delete('studio'); redirect('/studio/login'); }
export async function newPassword(_, fd) { await requireStudio(); const a = String(fd.get('now')), b = String(fd.get('next')); if (!(await checkPassword(a))) return { error: 'The current password is not right.' }; if (b.length < 12) return { error: 'Use 12 characters or more.' }; await setPassword(b); await enter(); return { ok: 'Password changed. Other devices are signed out.' }; }

class Told extends Error {}
async function picture(file, base) {
  if (file.size > 40e6) throw new Told('That image is over 40 MB. Export a smaller one.');
  const b = Buffer.from(await file.arrayBuffer()), ext = (path.extname(file.name).toLowerCase().match(/^\.[a-z0-9]{2,5}$/) || [''])[0];
  try { return await ingest(ROOT, `${slugify(base).slice(0, 40)}-${crypto.randomBytes(4).toString('hex')}`, b, { original: ext || '.img' }); } catch { throw new Told(`${file.name} could not be read as an image. Try a JPG or PNG.`); }
}
const isFile = (f) => f && typeof f === 'object' && f.size > 0;
async function value(f, raw, file, old, base) {
  if (f.type === 'image') return isFile(file) ? picture(file, base) : raw === 'clear' ? undefined : old;
  if (f.type === 'check') return raw === 'on' || raw === true;
  const s = String(raw ?? '').trim().slice(0, 20000);
  if (f.type === 'list') return s.split(',').map((x) => x.trim()).filter(Boolean);
  if (f.type === 'color') return isHex(s) ? s : f.def;
  if (f.type === 'url' && s && !/^https:\/\//i.test(s)) throw new Told('Links must start with https://');
  if (f.type === 'date' && s && !/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Told('Pick a date.');
  return s;
}
const mediaBases = (x) => [...JSON.stringify(x ?? '').matchAll(/"base":"([a-z0-9-]+)"/g)].map((m) => m[1]);
/** Remove web copies nobody uses any more. Originals always stay. */
async function sweep(bases) { const all = new Set((await Promise.all(['artworks', 'projects', 'characters', 'journal'].map(read))).flatMap(mediaBases)), dir = path.join(ROOT, 'media'); for (const b of bases) if (!all.has(b)) for (const f of await fs.readdir(dir)) if (f.startsWith(b + '-') && /^\d+\.webp$/.test(f.slice(b.length + 1))) await fs.rm(path.join(dir, f), { force: true }); }

export async function save(kind, id, _, fd) {
  await requireStudio(); const K = Object.hasOwn(KINDS, kind) && KINDS[kind]; if (!K) return { error: 'Unknown section.' };
  const all = await read(kind), old = kind === 'settings' ? all : all.find((x) => x[K.key] === id), errors = {}, out = {}; if (kind !== 'settings' && id !== 'new' && !old) return { error: 'This was deleted in another window.' };
  const title = kind === 'settings' ? 'settings' : String(fd.get(K.name) || K.one);
  for (const f of K.fields) try {
    if (f.type === 'rows') { const rows = JSON.parse(String(fd.get(f.n) || '[]')).slice(0, 40), done = [];
      for (const [i, r] of rows.entries()) { const o = {}; for (const c of f.cols) { const prev = old?.[f.n]?.[r._i]?.[c.n]; o[c.n] = await value(c, r[c.n], fd.get(`${f.n}.${r._k}.${c.n}`), prev, `${title}-${r.label || f.n}`); if (c.need && !o[c.n]) throw new Told(`Row ${i + 1} needs “${c.label}”.`); } done.push(o); } out[f.n] = done; }
    else { out[f.n] = await value(f, fd.get(f.n), fd.get(`${f.n}.file`), old?.[f.n], title); if (f.need && !out[f.n]) errors[f.n] = f.type === 'image' ? 'Add an image.' : 'This one is needed.'; }
  } catch (e) { if (!(e instanceof Told)) throw e; errors[f.n] = e.message; }
  if (Object.keys(errors).length) { await sweep(mediaBases(out)); return { errors, error: 'Not saved yet. Look for the red notes.' }; }
  if (kind === 'settings') { await change('settings', (s) => ({ ...s, ...out })); return { ok: 'Saved. It is live now.' }; }
  let key = id;
  await change(kind, (l) => { if (id !== 'new') return l.map((x) => (x[K.key] === id ? { ...x, ...out } : x)); const base = slugify(out[K.name]); key = base; for (let n = 2; l.some((x) => x[K.key] === key) || key === 'new'; n++) key = `${base}-${n}`; return [{ [K.key]: key, ...out, order: Math.min(1, ...l.map((x) => x.order ?? 1)) - 1 }, ...l]; });
  await sweep(mediaBases(old)); if (id === 'new') redirect(`/studio/${kind}/${key}?saved`); return { ok: out.published === false ? 'Saved. Hidden from the site.' : 'Saved. It is live now.' };
}
export async function remove(kind, id) { await requireStudio(); const K = Object.hasOwn(KINDS, kind) && kind !== 'settings' && KINDS[kind]; if (!K) return; const gone = (await read(kind)).find((x) => x[K.key] === id); await change(kind, (l) => l.filter((x) => x[K.key] !== id)); await sweep(mediaBases(gone)); redirect(`/studio/${kind}`); }
export async function move(kind, id, by) { await requireStudio(); const K = Object.hasOwn(KINDS, kind) && KINDS[kind]; if (!K || kind === 'settings') return; await change(kind, (l) => { const s = [...l].sort((a, b) => (a.order ?? 99) - (b.order ?? 99)), i = s.findIndex((x) => x[K.key] === id), j = i + (by < 0 ? -1 : 1); if (i < 0 || j < 0 || j >= s.length) return l; [s[i], s[j]] = [s[j], s[i]]; return s.map((x, n) => ({ ...x, order: n + 1 })); }); redirect(`/studio/${kind}`); }
export async function mark(id, status) { await requireStudio(); if (!['new', 'replied', 'archived'].includes(status)) return; await change('inquiries', (l) => l.map((x) => (x.id === id ? { ...x, status } : x))); redirect('/studio'); }
export async function forget(id) { await requireStudio(); const q = (await read('inquiries')).find((x) => x.id === id); await change('inquiries', (l) => l.filter((x) => x.id !== id)); for (const f of q?.files || []) await fs.rm(path.join(ROOT, 'private', 'attachments', path.basename(f.file)), { force: true }); redirect('/studio'); }
