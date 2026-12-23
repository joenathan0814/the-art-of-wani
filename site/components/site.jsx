import { settings } from '@/lib/store'; import { table, isDark } from '@/lib/look';
export const ROOMS = [['/inside', 'Go inside'], ['/work', 'Work'], ['/characters', 'Characters'], ['/worlds', 'Worlds'], ['/sketchbook', 'Sketchbook'], ['/journal', 'Journal'], ['/about', 'About'], ['/hire', 'Hire me']];
/** Every room is a coloured table with paper on it. */
export async function Room({ at, color, children, className = '' }) {
  const s = await settings(); const links = () => ROOMS.map(([h, n]) => <a key={h} href={h} aria-current={at === h ? 'page' : undefined}>{n}</a>);
  return <div className={`room ${isDark(color) ? 'dark' : ''} ${className}`} style={table(color)}>
    <a className="skip" href="#main">Skip to content</a>
    <header className="top"><a className="home" href="/"><img src="/seal.png" width="138" height="190" alt="" /><span>Back to the book</span></a><nav aria-label="Rooms" className="wide">{links()}</nav>
      <button className="burger" type="button" popoverTarget="rooms"><svg className="ic" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h9" /></svg>Rooms</button><nav id="rooms" popover="auto" aria-label="Rooms menu">{links()}</nav></header>
    <main id="main">{children}</main>
    <footer className="foot"><p>All artwork by Cassandra Mark unless a credit says otherwise. Please ask before using it.</p><p className="links">{s.email && <a href={`mailto:${s.email}`}>{s.email}</a>}{s.instagram && <a href={s.instagram} rel="me noopener">Instagram</a>}{s.x && <a href={s.x} rel="me noopener">X</a>}{s.linktree && <a href={s.linktree} rel="me noopener">More links</a>}</p></footer>
  </div>;
}
