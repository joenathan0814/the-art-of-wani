'use client';
import { useEffect } from 'react';
let begun = false;
export default function InsideStage({ worlds }) {
  useEffect(() => { if (begun) return; begun = true; import('@/lib/inside/main').then((m) => m.start(worlds)).catch((e) => { console.error(e); document.documentElement.classList.remove('inside'); document.documentElement.classList.add('plain'); }); }, []);
  return null;
}
