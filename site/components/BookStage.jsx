'use client';
import { useEffect } from 'react';
let begun = false;
export default function BookStage({ sources, features }) {
  useEffect(() => { if (begun) return; begun = true; import('@/lib/book/main').then((m) => m.start(sources, features)).catch((e) => { console.error(e); document.documentElement.classList.remove('book'); document.documentElement.classList.add('plain'); }); }, []);
  return null;
}
