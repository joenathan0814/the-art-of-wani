const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export const PAPER = '#F4ECDA', INK = '#1C0B14';
export const isHex = (h) => /^#[0-9a-f]{6}$/i.test(h || '');
/** Whichever of paper or ink reads best on this colour. */
export const isDark = (h) => ratio(isHex(h) ? h : '#2B1030', PAPER) >= ratio(isHex(h) ? h : '#2B1030', INK);
export const table = (h) => ({ '--table': isHex(h) ? h : '#2B1030', '--on': isDark(h) ? PAPER : INK });
export const src = (m, w = 960) => m && `/media/${m.base}-${m.sizes.find((s) => s >= w) ?? m.sizes.at(-1)}.webp`;
export const SITE = process.env.SITE_URL || 'http://localhost:4310';
export const day = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const AVAIL = { open: 'Taking new projects', limited: 'A few spaces left', closed: 'Fully booked for now', ask: 'Ask me about dates' };
export const CATEGORIES = ['Comic page', 'Character design', 'Cover art', 'Poster', 'Illustration', 'Visual development', 'Animation', 'Work in progress'];
