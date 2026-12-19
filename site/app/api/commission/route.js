import fs from 'node:fs/promises'; import path from 'node:path'; import crypto from 'node:crypto'; import { ROOT, change } from '@/lib/store';
const hits = new Map(), KINDS = [['image/jpeg', '.jpg', (b) => b[0] === 0xff && b[1] === 0xd8], ['image/png', '.png', (b) => b.subarray(1, 4).toString() === 'PNG'], ['image/webp', '.webp', (b) => b.subarray(8, 12).toString() === 'WEBP'], ['image/gif', '.gif', (b) => b.subarray(0, 3).toString() === 'GIF'], ['application/pdf', '.pdf', (b) => b.subarray(0, 4).toString() === '%PDF']];
const bad = (errors, status = 400) => Response.json({ errors }, { status });
export async function POST(req) {
  const origin = req.headers.get('origin'); let from; try { from = origin && new URL(origin).host; } catch { from = 'x'; }
  if (from && from !== req.headers.get('host')) return bad({ form: 'This form can only be sent from the site.' }, 403);
  const size = +req.headers.get('content-length'); if (!size || size > 22e6) return bad({ files: 'Those files add up to more than 20 MB. Remove one, or share a link instead.' }, 413);
  const ip = req.headers.get('x-forwarded-for')?.split(',').at(-1).trim() || 'local', now = Date.now(), mine = (hits.get(ip) || []).filter((t) => now - t < 36e5);
  if (mine.length >= 8) return bad({ form: 'That is a lot of messages in one hour. Please email instead.' }, 429);
  let fd; try { fd = await req.formData(); } catch { return bad({ form: 'The message arrived damaged. Please try again.' }); }
  const t = (k, n) => String(fd.get(k) ?? '').trim().slice(0, n); if (t('website', 9)) return Response.json({ ok: true });
  const q = { service: t('service', 80), brief: t('brief', 8000), budget: t('budget', 120), deadline: t('deadline', 120), name: t('name', 120), email: t('email', 200) }, e = {};
  if (!q.service) e.service = 'Pick the closest one. “Something else” is fine.'; if (q.brief.length < 10) e.brief = 'Tell me a little more, even one sentence.'; if (!q.name) e.name = 'Add your name.'; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q.email)) e.email = 'Add an email address I can reply to, like name@example.com.';
  const files = fd.getAll('files').filter((f) => f?.size), ready = []; if (files.length > 5) e.files = 'Five files at most.';
  for (const f of files.slice(0, 5)) { const b = Buffer.from(await f.arrayBuffer()), k = KINDS.find((x) => x[2](b)); if (!k) { e.files = `${f.name} is not an image or PDF I can open.`; break; } ready.push({ b, ext: k[1], type: k[0], name: f.name.slice(0, 120) }); }
  if (Object.keys(e).length) return bad(e);
  hits.set(ip, [...mine, now]); if (hits.size > 5000) hits.clear();
  const id = crypto.randomUUID(), dir = path.join(ROOT, 'private', 'attachments'); await fs.mkdir(dir, { recursive: true }); const saved = [];
  for (const [i, f] of ready.entries()) { const file = `${id}-${i}${f.ext}`; await fs.writeFile(path.join(dir, file), f.b); saved.push({ file, name: f.name, type: f.type }); }
  await change('inquiries', (l) => [{ id, at: new Date().toISOString(), status: 'new', ...q, files: saved }, ...l]);
  return Response.json({ ok: true });
}
