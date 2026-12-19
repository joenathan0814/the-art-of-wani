import fs from 'node:fs/promises'; import path from 'node:path'; import crypto from 'node:crypto'; import { promisify } from 'node:util';
const scrypt = promisify(crypto.scrypt), FILE = path.join(process.env.CONTENT_DIR ? path.resolve(process.env.CONTENT_DIR) : path.join(/* turbopackIgnore: true */ process.cwd(), 'content'), 'private', 'studio.json');
export async function keys() { try { return JSON.parse(await fs.readFile(FILE, 'utf8')); } catch { return null; } }
export async function setPassword(pw) { const salt = crypto.randomBytes(16).toString('hex'), hash = (await scrypt(pw, salt, 64)).toString('hex'); await fs.mkdir(path.dirname(FILE), { recursive: true }); await fs.writeFile(FILE, JSON.stringify({ salt, hash, secret: crypto.randomBytes(32).toString('hex') }), { mode: 0o600 }); }
export async function checkPassword(pw) { const k = await keys(); if (!k) return false; return crypto.timingSafeEqual(await scrypt(String(pw), k.salt, 64), Buffer.from(k.hash, 'hex')); }
const sign = (v, s) => crypto.createHmac('sha256', s).update(v).digest('hex');
export async function token(days = 14) { const k = await keys(), exp = String(Date.now() + days * 864e5); return `${exp}.${sign(exp, k.secret)}`; }
export async function valid(t) { const k = await keys(), [exp, mac] = String(t || '').split('.'); if (!k || !mac || !(+exp > Date.now())) return false; const a = Buffer.from(mac), b = Buffer.from(sign(exp, k.secret)); return a.length === b.length && crypto.timingSafeEqual(a, b); }
