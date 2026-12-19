import { build } from 'esbuild'; import fs from 'node:fs';
const A = '../assets/', b64 = (f, t) => `data:${t};base64,${fs.readFileSync(A + f).toString('base64')}`;
const art = { masks: 'crimson-masks', coral: 'coral-earring', turban: 'red-turban', kosi: 'kosi-sheet', sword: 'tatashe-sword', weeping: 'weeping-girl', oldman: 'old-man', process: 'process-masked-figure', seal: 'seal' };
const fonts = [['Gasoek One', 'gasoek-one-latin-400-normal', 400], ['Brygada 1918', 'brygada-1918-latin-400-normal', 400], ['Brygada 1918', 'brygada-1918-latin-400-italic', 400, 'italic'], ['Brygada 1918', 'brygada-1918-latin-700-normal', 700], ['Caveat Brush', 'caveat-brush-latin-400-normal', 400]]
  .map(([n, f, w, s = 'normal']) => `@font-face{font-family:"${n}";font-weight:${w};font-style:${s};font-display:swap;src:url(${b64('fonts/' + f + '.woff2', 'font/woff2')}) format("woff2")}`).join('\n');
const sources = JSON.stringify(Object.fromEntries(Object.entries(art).map(([k, f]) => [k, b64(`art/${f}.webp`, 'image/webp')])));
for (const [html, entry, fn, out] of [['index.html', 'main', 'start', '2-page-turn-prototype.html'], ['lab.html', 'lab', 'startLab', '2b-page-turn-comparison.html']]) {
  const r = await build({ stdin: { contents: `import {${fn}} from './src/${entry}.js'; const S=${sources}; document.querySelectorAll('[data-art]').forEach(i=>i.src=S[i.dataset.art]); ${fn}(S);`, resolveDir: '.' }, bundle: true, minify: true, format: 'iife', target: 'es2020', write: false });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  const page = fs.readFileSync(html, 'utf8').replace('/*FONTS*/', () => fonts).replace('/*SCRIPT*/', () => js);
  fs.writeFileSync('../' + out, page); console.log(out, (page.length / 1e6).toFixed(2), 'MB, code', ((js.length - sources.length) / 1024).toFixed(0), 'KB');
}
