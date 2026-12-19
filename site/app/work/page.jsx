import { share } from '@/lib/share';
import { Room } from '@/components/site'; import { Cut } from '@/components/bits'; import Filter from '@/components/Filter'; import { artworks, projects } from '@/lib/store';
export const metadata = share({ title: 'Work', description: 'Covers, characters, comics and paintings by Cassandra Mark.', path: '/work' });
export default async function Work() { const a = await artworks(), p = await projects();
  return <Room at="/work" color="#2B1030"><div className="head"><Cut>Go on, look back.</Cut><p>Every picture opens up close.</p></div><Filter items={a} />
    <section className="projects"><Cut as="h2">By project</Cut><ul>{p.map((x) => <li key={x.slug}><a href={`/projects/${x.slug}`}><strong>{x.title}</strong><span>{x.line}</span></a></li>)}</ul></section></Room>; }
