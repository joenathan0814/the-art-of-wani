import { share } from '@/lib/share'; import { artworks } from '@/lib/store'; import { src } from '@/lib/look'; import { WAY } from '@/lib/inside/worlds'; import { Cut, Art } from '@/components/bits'; import InsideStage from '@/components/InsideStage'; import './inside.css';
export const metadata = share({ title: 'Go inside', description: 'Fall through a mask, an eye, a star and a pencil ring: eight of Cassandra Mark’s pictures, one inside another.', path: '/inside' });
export default async function Inside() {
  const all = await artworks(), way = WAY.map((w) => ({ ...w, a: all.find((a) => a.id === w.id) })).filter((w) => w.a), first = way[0];
  return <><script dangerouslySetInnerHTML={{ __html: `try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&location.hash!=='#plain'&&window.WebGL2RenderingContext)document.documentElement.classList.add('inside')}catch(e){}` }} />
    {first && <><link rel="preload" as="image" href={src(first.a.media, 1200)} fetchPriority="high" /><link rel="preload" as="image" href={`/inside/${first.id}.png`} /></>}
    <div id="stage" aria-hidden="true"><canvas /></div>
    <a id="home" href="/"><img src="/seal.png" width="138" height="190" alt="" /><span>Back to the book</span></a>
    <button id="sound" type="button"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8v4h3l4 3.4V4.6L6 8zM13 7.5q2 2.5 0 5M15.3 5.5q3.4 4.500 0 9" /></svg><b>Sound off</b></button>
    <main className="way">
      <header className="intro"><Cut>Go inside</Cut><p>Eight pictures, one inside another. <a href="/">Back to the book</a></p></header>
      {way.map((w) => <section key={w.id} className="cap3" id={`at-${w.id}`}><Cut as="h2">{w.a.title}</Cut><p>{w.a.category}</p><a className="up" href={`/work/${w.id}`}>See the whole picture</a><figure><Art m={w.a.media} alt={w.a.alt} sizes="(max-width:900px) 92vw, 760px" /></figure></section>)}
      <section className="cap3 yours" id="at-your-page"><Cut as="h2">This one is yours.</Cut><p>Every world begins with a drawing.</p><p className="ctas"><a className="btn" href="/commission">Commission me</a><a className="btn line" href="/work">Explore my work</a><button id="again" className="btn line only" type="button">Go round again</button></p></section>
    </main>
    <div id="page"><canvas id="yours" aria-hidden="true" /><div id="pad"><p id="hint">Draw something.</p></div><div id="tools"><button id="save" type="button">Save my page</button><button id="clear" type="button">Rub it out</button></div></div>
    <nav id="hud" aria-label="Pictures"><button id="go" type="button"><span>{first?.go}</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v13M5 11l5 5 5-5" /></svg></button><span className="sp" /><span id="num" /><button type="button" id="prev" aria-label="Back out"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 12.500 6-6 6 6" /></svg></button><button type="button" id="next" aria-label="Go further in"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 7.500 6 6 6-6" /></svg></button></nav>
    <div id="track" aria-hidden="true" /><InsideStage worlds={way.map(({ a, ...w }) => ({ ...w, w: a.media.w, h: a.media.h, src: src(a.media, 1200) }))} /></>;
}
