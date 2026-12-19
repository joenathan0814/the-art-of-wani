import { src } from '@/lib/look';
/** Cut-paper lettering. Screen readers get the plain words. */
export function Cut({ as: T = 'h1', children, className = '' }) {
  const text = String(children); let n = 0;
  return <T className={`cut ${className}`}><span className="sr">{text}</span><span aria-hidden="true">{text.split(' ').map((w, i) => <span key={i}>{i > 0 && ' '}<span className="w">{[...w].map((c, j) => { const k = Math.sin(n++ * 2.4 + text.length); return <i key={j} style={{ transform: `translateY(${(k * 0.022).toFixed(3)}em) rotate(${(k * 1.5).toFixed(2)}deg)` }}>{c}</i>; })}</span></span>)}</span></T>;
}
export function Art({ m, alt = '', sizes = '100vw', eager, ...p }) {
  if (!m) return null;
  return <img src={src(m)} srcSet={m.sizes.map((s) => `/media/${m.base}-${s}.webp ${s}w`).join(', ')} sizes={sizes} width={m.w} height={m.h} alt={alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" {...p} />;
}
/** A comic page of panels: every picture whole, every row flush. */
export function Panels({ items, h = 380 }) {
  return <ul className="panels" style={{ '--rh': `${h}px` }}>{items.map((a, i) => { const r = a.media.w / a.media.h; return (
    <li key={a.id} style={{ '--r': r.toFixed(4) }}><a href={`/work/${a.id}`}><Art m={a.media} alt={a.alt} eager={i < 3} sizes={`(max-width:640px) 92vw, ${Math.round(h * r * 1.4)}px`} style={{ viewTransitionName: `art-${a.id}` }} /><span className="cap">{a.title}</span></a></li>); })}
    <li className="pad" aria-hidden="true" /></ul>;
}
export const Paras = ({ text }) => (text || '').split(/\n\s*\n/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>);
export const Arrow = ({ back }) => <svg className="ic" viewBox="0 0 20 20" aria-hidden="true"><path d={back ? 'M12.5 4 6.5 10l6 6' : 'm7.5 4 6 6-6 6'} /></svg>;
