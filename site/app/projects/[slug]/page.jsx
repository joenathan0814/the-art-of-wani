import { share, cardFor } from '@/lib/share';
import { notFound, redirect } from 'next/navigation'; import { Room } from '@/components/site'; import Project from '@/components/Project'; import { projects, artworks } from '@/lib/store'; import { src } from '@/lib/look';
const get = async (params) => { const { slug } = await params; return (await projects()).find((x) => x.slug === slug) || notFound(); };
export async function generateMetadata({ params }) { const p = await get(params), c = (await artworks()).find((a) => a.id === p.cover); return share({ title: p.title, description: p.summary || p.line, path: `/projects/${p.slug}`, card: cardFor(c?.media), alt: c?.alt }); }
export default async function Page({ params }) { const p = await get(params); if (p.slug === 'journey-to-eluigwe') redirect('/worlds'); return <Room at="/work" color={p.table}><Project p={p} /></Room>; }
