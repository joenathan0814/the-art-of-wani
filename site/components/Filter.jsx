'use client';
import { useState, useEffect } from 'react'; import { flushSync } from 'react-dom'; import { Panels } from './bits';
export default function Filter({ items }) {
  const kinds = [...new Set(items.map((a) => a.category))], [on, set] = useState('');
  useEffect(() => { const k = new URLSearchParams(location.search).get('show'); if (kinds.includes(k)) set(k); }, []);
  const pick = (k) => { const run = () => flushSync(() => set(k)); history.replaceState(null, '', k ? `?show=${encodeURIComponent(k)}` : location.pathname); const root = document.documentElement; if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) { root.classList.add('sorting'); document.startViewTransition(run).finished.finally(() => root.classList.remove('sorting')); } else run(); };
  const shown = items.filter((a) => !on || a.category === on);
  return <><div className="filter" role="group" aria-label="Show">{['', ...kinds].map((k) => <button key={k} type="button" aria-pressed={on === k} onClick={() => pick(k)}>{k || 'Everything'}<span className="n">{k ? items.filter((a) => a.category === k).length : items.length}</span></button>)}</div>
    <p className="sr" role="status">{shown.length} pictures shown</p><Panels items={shown} /></>;
}
