// Sets the studio password. Run: npm run studio:password
import readline from 'node:readline'; import { setPassword } from '../lib/password.js';
const ask = (q) => new Promise((r) => { const i = readline.createInterface({ input: process.stdin, output: process.stdout }); i.question(q, (a) => { i.close(); r(a); }); });
const pw = process.env.NEW_STUDIO_PASSWORD || (await ask('New studio password (12 characters or more): '));
if (pw.length < 12) { console.log('Too short. Nothing was changed.'); process.exit(1); }
await setPassword(pw); console.log('Saved. Sign in at /studio. Anyone who was signed in is now signed out.');
