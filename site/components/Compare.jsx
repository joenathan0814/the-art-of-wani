'use client';
import { useRef } from 'react'; import { Art } from './bits';
export default function Compare({ before, after, a, b, alt }) {
  const box = useRef(); const set = (v) => box.current.style.setProperty('--cut', `${v}%`);
  return <div className="compare" ref={box} style={{ '--cut': '50%', aspectRatio: `${after.w}/${after.h}` }}><Art m={before} alt={alt} sizes="(max-width:900px) 92vw, 600px" /><div className="over" aria-hidden="true"><Art m={after} sizes="(max-width:900px) 92vw, 600px" /></div><span className="edge" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M15 13 8 20l7 7M25 13l7 7-7 7" /></svg></span>
    <span className="l">{b}</span><span className="r">{a}</span><input type="range" min="0" max="100" step="1" defaultValue="50" aria-label={`Slide between ${a} and ${b}`} onInput={(e) => set(e.target.value)} /></div>;
}
