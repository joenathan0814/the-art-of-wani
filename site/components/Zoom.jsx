'use client';
import { useRef, useState, useEffect } from 'react'; import { Art } from './bits';
export default function Zoom({ media, alt, id }) {
  const dlg = useRef(), img = useRef(), v = useRef({ k: 1, x: 0, y: 0 }), pts = useRef(new Map()), [k, setK] = useState(1), big = `/media/${media.base}-${media.sizes.at(-1)}.webp`;
  const paint = (glide) => { const { k, x, y } = v.current; img.current.style.transition = glide ? 'transform .28s cubic-bezier(.2,.7,.2,1)' : 'none'; img.current.style.transform = `translate(${x}px,${y}px) scale(${k})`; setK(k); };
  const fit = () => { const o = v.current, vw = innerWidth, vh = innerHeight, s = Math.min(vw / media.w, vh / media.h) * o.k, mx = Math.max(0, (media.w * s - vw) / 2), my = Math.max(0, (media.h * s - vh) / 2), c = (n, m) => Math.min(m, Math.max(-m, n)); o.x = c(o.x, mx); o.y = c(o.y, my); };
  const zoom = (to, cx = innerWidth / 2, cy = innerHeight / 2, glide = true) => { const o = v.current, n = Math.min(5, Math.max(1, to)), px = cx - innerWidth / 2, py = cy - innerHeight / 2, r = n / o.k; o.x = px - (px - o.x) * r; o.y = py - (py - o.y) * r; o.k = n; fit(); paint(glide); };
  const open = () => { v.current = { k: 1, x: 0, y: 0 }; dlg.current.showModal(); paint(); };
  useEffect(() => { const d = dlg.current, w = (e) => { e.preventDefault(); zoom(v.current.k * Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY, false); }; d.addEventListener('wheel', w, { passive: false }); return () => d.removeEventListener('wheel', w); }, []);
  const gap = () => { const [a, b] = [...pts.current.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  const down = (e) => { if (e.target.closest('button')) return; dlg.current.setPointerCapture(e.pointerId); pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
  const move = (e) => { const p = pts.current.get(e.pointerId); if (!p) return; if (pts.current.size === 2) { const a = gap(); p.x = e.clientX; p.y = e.clientY; const b = gap(); v.current.x += b.x - a.x; v.current.y += b.y - a.y; zoom(v.current.k * b.d / (a.d || 1), b.x, b.y, false); } else { v.current.x += e.clientX - p.x; v.current.y += e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; fit(); paint(); } };
  const up = (e) => pts.current.delete(e.pointerId);
  const key = (e) => { const s = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key]; if (s) { e.preventDefault(); v.current.x += s[0]; v.current.y += s[1]; fit(); paint(true); } if (e.key === '+' || e.key === '=') zoom(v.current.k * 1.5); if (e.key === '-') zoom(v.current.k / 1.5); };
  return <><button type="button" className="look" onClick={open} aria-label="Look closer"><Art m={media} alt={alt} eager sizes="(max-width:900px) 100vw, 62vw" style={{ viewTransitionName: `art-${id}` }} /><span className="tag">Look closer</span></button>
    <dialog ref={dlg} className="viewer" aria-label="Close view" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} onDoubleClick={(e) => !e.target.closest('button') && zoom(v.current.k > 1.2 ? 1 : 2.5, e.clientX, e.clientY)}>
      <img ref={img} src={big} width={media.w} height={media.h} alt={alt} draggable="false" loading="lazy" />
      <div className="vbar"><button type="button" onClick={() => zoom(v.current.k / 1.5)} disabled={k <= 1}>Smaller</button><button type="button" onClick={() => zoom(v.current.k * 1.5)} disabled={k >= 5}>Bigger</button><button type="button" onClick={() => dlg.current.close()}>Close</button></div></dialog></>;
}
