import BookStage from '@/components/BookStage'; import { Cut, Art } from '@/components/bits'; import { ROOMS } from '@/components/site'; import { artworks, settings } from '@/lib/store'; import { src, SITE } from '@/lib/look'; import './book.css';
const B = (f) => `/book/${f}.webp`;
export default async function Home() {
  const all = await artworks(), s = await settings(), by = (id) => all.find((a) => a.id === id);
  const feats = [...all.filter((a) => a.featured), ...all.filter((a) => !a.featured && a.stage !== 'process')].slice(0, 2);
  const sources = { masks: B('crimson-masks'), coral: B('coral-earring'), kosi: B('kosi-sheet'), oldman: B('old-man'), turban: B('red-turban'), sword: B('tatashe-sword'), weeping: B('weeping-girl'), process: B('process-masked-figure'), seal: B('seal'), ...Object.fromEntries(feats.map((a, i) => [`feat${i}`, src(a.media, 1400)])) };
  const ld = { '@context': 'https://schema.org', '@type': 'Person', name: 'Cassandra Mark', alternateName: 'Cass Senpai Wani', url: SITE, jobTitle: 'Mangaka, illustrator and visual development artist', sameAs: [s.instagram, s.x, s.linktree].filter(Boolean) };
  const Fig = ({ id }) => { const a = by(id); return a ? <figure><a href={`/work/${id}`}><Art m={a.media} alt={a.alt} sizes="(max-width:900px) 92vw, 860px" /></a><figcaption>{a.title}</figcaption></figure> : null; };
  return <>
    {/* The cover cannot show without these, so ask for them before any script runs. */}
    {['crimson-masks', 'seal'].map((f) => <link key={f} rel="preload" as="image" href={B(f)} fetchPriority="high" />)}
    {['gasoek-one-latin-400-normal', 'brygada-1918-latin-400-normal', 'brygada-1918-latin-700-normal', 'brygada-1918-latin-400-italic', 'caveat-brush-latin-400-normal'].map((f) => <link key={f} rel="preload" as="font" type="font/woff2" href={`/fonts/${f}.woff2`} crossOrigin="anonymous" />)}
    <script dangerouslySetInnerHTML={{ __html: `try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&location.hash!=='#plain'&&window.WebGLRenderingContext)document.documentElement.classList.add('book')}catch(e){}` }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
    <div id="stage" aria-hidden="true"><canvas /></div>
    <div id="blank"><canvas aria-hidden="true" /><div className="words" aria-hidden="true"><Cut as="p">Every world begins with a drawing.</Cut><p>Draw a line.</p></div><button id="skip" type="button">Open it for me</button></div>
    <div id="hello"><p>Scroll to open the book. Or take a page by the corner and turn it yourself.</p><div className="ctas"><button id="open" className="btn" type="button">Open the book</button><a className="btn line" href="/work">Explore my work</a><a className="btn line" href="/commission">Commission me</a></div></div>
    <nav id="hud" aria-label="Book"><button type="button" popoverTarget="contents"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h9" /></svg><b>Contents</b></button><button type="button" id="sound"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8v4h3l4 3.4V4.6L6 8zM13 7.5q2 2.5 0 5M15.3 5.5q3.4 4.5 0 9" /></svg><b>Sound off</b></button>
      <span className="sp" /><a id="door" href="/work" hidden><span>See all the work</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13M11 5l5 5-5 5" /></svg></a><span className="sp" />
      <span id="where"><span id="name" aria-live="polite" /><span id="num" /></span>
      <button type="button" id="prev" aria-label="Previous page"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" /></svg></button><button type="button" id="next" aria-label="Next page"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7.5 4 6 6-6 6" /></svg></button></nav>
    <div id="contents" popover="auto"><div className="rooms"><h2>Rooms</h2><ul>{[...ROOMS, ['/commission', 'Commission me']].map(([h, n]) => <li key={h}><a href={h}>{n}</a></li>)}</ul></div><div><h2>In the book</h2><ol suppressHydrationWarning /></div></div>
    <main className="copy"><section><Cut>Every world begins with a drawing.</Cut><p>I draw characters. I build worlds. I tell stories.</p><p className="ctas"><a className="btn" href="/work">Explore my work</a> <a className="btn line" href="/commission">Commission me</a></p><Fig id="crimson-masks" /><p><a href="/inside">Go inside the pictures</a></p></section>
      <section><Cut as="h2">Hi, I’m Cassandra.</Cut><p>Mangaka, illustrator and visual development artist in Lekki, Nigeria. I create, write and colour comics. I design characters down to their shell earrings, and I build the kingdoms they come from.</p><p><a href="/about">About Cassandra</a></p><Fig id="coral-earring" /></section>
      <section><Cut as="h2">Look at me.</Cut><Fig id="red-turban" />{feats.map((a) => <Fig key={a.id} id={a.id} />)}<p><a href="/work">See all the work</a></p></section>
      <section><Cut as="h2">Kosi</Cut><p>Thirteen. Princess of Ala-Eze, where twins are forbidden. So she lives in secret, while her brother Eze is crown prince. Then he is cursed.</p><Fig id="kosi-sheet" /><p><a href="/characters/kosi">Meet Kosi</a></p></section>
      <section><Cut as="h2">Tatashe</Cut><Fig id="tatashe-sword" /><Fig id="weeping-girl" /><p><a href="/projects/tatashe">Read about Tatashe</a></p></section>
      <section><Cut as="h2">Journey to Eluigwe</Cut><p>Ala-Eze sits close to the ocean, so shells, coral and tide patterns run through its clothes, its pots and its earrings.</p><p><a href="/worlds">Enter the world</a></p></section>
      <section><Cut as="h2">It starts in pencil.</Cut><Fig id="masked-figure" /><p><a href="/sketchbook">Open the sketchbook</a></p></section>
      <section><Cut as="h2">The next world is yours.</Cut><p>Comics, characters, covers and whole kingdoms. Tell me what you are making.</p><p className="ctas"><a className="btn" href="/hire">Start a project</a></p></section></main>
    <div id="track" aria-hidden="true" /><BookStage sources={sources} features={feats.map((a) => ({ title: a.title, table: a.table }))} /></>;
}
