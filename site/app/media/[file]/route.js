import fs from 'node:fs/promises'; import path from 'node:path'; import { ROOT } from '@/lib/store';
export async function GET(_, { params }) { const { file } = await params; if (!/^[a-z0-9-]+\.webp$/.test(file)) return new Response('Not found', { status: 404 });
  try { return new Response(await fs.readFile(path.join(ROOT, 'media', file)), { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' } }); } catch { return new Response('Not found', { status: 404 }); } }
