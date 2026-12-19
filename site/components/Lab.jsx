'use client';
import { useState } from 'react'; import { Art } from './bits';
export default function Lab({ name, views, palette }) {
  const [i, set] = useState(0), [said, say] = useState(''), hair = views.length > 1 && views.every((v) => v.kind === 'Hair');
  const copy = async (h) => { try { await navigator.clipboard.writeText(h); say(h); } catch { say(''); } };
  return <div className="lab"><div className="sheet"><div className="pose">{views.map((v, j) => <div key={j} hidden={j !== i}><Art m={v.media} alt={`${name}: ${v.label}`} eager={j === 0} sizes="(max-width:900px) 90vw, 560px" /></div>)}</div></div>
    <div className="kit">{views.length > 1 && <fieldset className="views"><legend>{hair ? 'Change the hair' : 'Change the view'}</legend>{views.map((v, j) => <label key={j}><input type="radio" name="view" checked={i === j} onChange={() => set(j)} /><span className="th"><Art m={v.media} alt="" eager sizes="112px" /></span><span>{v.label}</span></label>)}</fieldset>}
      {palette.length > 0 && <div className="pal"><h2>Colours</h2><ul>{palette.map((p) => <li key={p.name + p.hex}><button type="button" onClick={() => copy(p.hex)}><span className="sw" style={{ background: p.hex }} /><span>{p.name}</span><code>{said === p.hex ? 'Copied' : p.hex}</code></button></li>)}</ul><p className="sr" role="status">{said && `Copied ${said}`}</p></div>}</div></div>;
}
