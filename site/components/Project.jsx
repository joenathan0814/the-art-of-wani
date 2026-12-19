import { Cut, Panels, Paras, Art } from './bits'; import { artworks, characters, projects } from '@/lib/store';
export default async function Project({ p, children }) { const art = (await artworks()).filter((a) => a.project === p.slug), cast = (await characters()).filter((c) => c.project === p.slug), others = (await projects()).filter((x) => x.slug !== p.slug);
  return <><div className="head"><Cut>{p.title}</Cut><p className="lead">{p.line}</p></div>
    <div className="paper story"><div><Paras text={p.body} /></div><dl>{p.roles?.length > 0 && <><dt>Cassandra’s part</dt><dd>{p.roles.join(', ')}</dd></>}{p.publisher && <><dt>Publisher</dt><dd>{p.publisher}</dd></>}{cast.length > 0 && <><dt>In the character laboratory</dt><dd>{cast.map((c) => <a key={c.slug} href={`/characters/${c.slug}`}>{c.name}</a>)}</dd></>}{p.credits && <><dt>Full credits</dt><dd>{p.credits}</dd></>}</dl></div>
    {children}
    {!children && cast.some((c) => c.views?.length > 1) && <section><Cut as="h2">Who lives here</Cut><ul className="cast">{cast.map((c) => <li key={c.slug}><a href={`/characters/${c.slug}`}><Art m={c.views?.[0]?.media} alt="" sizes="(max-width:700px) 92vw, 420px" /><strong>{c.name}</strong><span>{c.line}</span></a></li>)}</ul></section>}
    {art.length > (children ? 1 : 0) && <section><Cut as="h2">Pictures</Cut><Panels items={art} h={460} /></section>}
    <section className="projects"><Cut as="h2">Other projects</Cut><ul>{others.map((x) => <li key={x.slug}><a href={`/projects/${x.slug}`}><strong>{x.title}</strong><span>{x.line}</span></a></li>)}</ul></section></>; }
