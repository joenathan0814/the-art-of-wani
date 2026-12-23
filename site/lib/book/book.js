import { Renderer, Camera, Transform, Program, Mesh, Geometry, Texture, Plane } from 'ogl';
import { COLS, ROWS, PAPER, BOARD, sheetSection, makeSection, horizon } from './paper.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// Light comes from the upper left, above the reader's shoulder.
const L = (() => { const v = [-0.55, 0.36, 0.92], n = Math.hypot(...v); return v.map((c) => c / n); })();
const LIGHT_ELEV = Math.atan2(L[2], -L[0]);
const THICK = 0.07;       // total thickness of the book block, page height = 1
const OVERHANG = 0.016;    // how far the boards stand proud of the pages

// Everything is computed in display space, so a flat page at rest shows the artwork's exact pixel values.
const PAGE_VS = /* glsl */ `
attribute vec3 position; attribute vec3 normal; attribute vec2 uv; attribute vec3 shade; // x sky, y sun, z side
uniform mat4 modelViewMatrix, projectionMatrix;
varying vec2 vUv; varying vec3 vN; varying vec3 vShade;
void main(){ vUv=uv; vN=normal; vShade=shade; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;

const PAGE_FS = /* glsl */ `
precision highp float;
uniform sampler2D tFront, tBack, tSeed; uniform vec3 uLight, uEdge; uniform float uGloss, uThin, uInk;
varying vec2 vUv; varying vec3 vN; varying vec3 vShade;
void main(){
  vec3 n = normalize(vN);
  vec2 m = vec2(1.-vUv.x, vUv.y);
  vec3 col, behind = vec3(1.);
  if (vShade.z < .5) { col = texture2D(tFront, vUv).rgb; if (uThin > .5) behind = texture2D(tBack, m).rgb; }
  else if (vShade.z < 1.5) { col = texture2D(tBack, m).rgb; if (uThin > .5) behind = texture2D(tFront, vUv).rgb; }
  else col = uEdge;
  if (uInk < .999 && vShade.z < .5) {
    vec2 px = vec2(.0030, .0021), dn = vec2(0., texture2D(tSeed, vUv).r); // how far this spot is from the visitor's line
    vec3 lw = vec3(.3, .59, .11);
    float gx = dot(texture2D(tFront, vUv + vec2(px.x, 0.)).rgb - texture2D(tFront, vUv - vec2(px.x, 0.)).rgb, lw);
    float gy = dot(texture2D(tFront, vUv + vec2(0., px.y)).rgb - texture2D(tFront, vUv - vec2(0., px.y)).rgb, lw);
    float line = smoothstep(.07, .26, length(vec2(gx, gy)));
    float k1 = clamp(uInk * 4.2 - dn.y * 1.15, 0., 1.), k2 = clamp((uInk - .38) / .62 * 2. - dn.y, 0., 1.);
    vec3 sheet = mix(vec3(.957,.925,.855), vec3(.11,.043,.078), line * k1 * .92);
    vec2 g = mat2(.866,.5,-.5,.866) * vUv * vec2(.7, 1.) / .0135;
    float rr = k2 * .76, dd = length(fract(g) - .5);
    col = mix(sheet, col, step(.004, k2) * smoothstep(rr + .07, rr - .07, dd));
  }
  float d = dot(n, uLight);
  float sky = vShade.x * mix(.5, 1., .5 + .5 * n.z);
  float lit = .44 * sky + .56 * max(d, 0.) / uLight.z * vShade.y;
  // shade is never grey: it keeps a floor of warm bounce from the facing page
  lit = .20 + .80 * lit;
  vec3 c = col * mix(vec3(.92,.66,.70), vec3(1.), smoothstep(.15, .95, lit)) * lit;
  // light soaking through a lifted page, carrying a ghost of the print on the other side
  c += col * mix(vec3(1.), behind, .55) * vec3(1., .86, .70) * max(-d, 0.) * .46 * uThin;
  vec3 h = normalize(uLight + vec3(0.,0.,1.));
  c += uGloss * pow(max(dot(n, h), 0.), 42.) * vShade.y * step(vShade.z, 1.5);
  gl_FragColor = vec4(c, 1.);
}`;

// The table is a printed colour field. The book's shadow falls on it as halftone, the way a comic would draw it.
const GROUND_FS = /* glsl */ `
precision highp float;
uniform vec3 uA, uB; uniform float uMix, uPx; uniform vec4 uBook, uSheet; uniform float uLift;
varying vec2 vP;
float box(vec2 p, vec4 b, float r){ vec2 d = abs(p-b.xy)-b.zw+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
void main(){
  float s1 = 1.-smoothstep(-.03, .125, box(vP-vec2(.075,-.07), uBook, .05));
  float s2 = uLift*(1.-smoothstep(-.08, .34, box(vP-vec2(.20,-.15), uSheet, .12)));
  float contact = 1.-smoothstep(0., .030, box(vP-vec2(.008,-.008), uBook, .004));
  // one spread's colour prints over the last: dots swell and close up, following the page across
  vec2 gb = mat2(.7071,.7071,-.7071,.7071)*vP/.052;
  float reach = clamp(uMix*2.1 - (1.-(vP.x+1.2)/2.4), 0., 1.);
  float rb = length(fract(gb)-.5), ab = uPx/.052;
  vec3 base = mix(uA, uB, step(.002, reach)*smoothstep(reach*.74+ab, reach*.74-ab, rb));
  float sh = clamp(s1*.80 + s2*.34, 0., .92);
  float cell = .0135;
  vec2 g = mat2(.7071,-.7071,.7071,.7071)*vP/cell;
  float r = length(fract(g)-.5);
  float aa = uPx/cell*.75;
  float dotR = sqrt(sh)*.74;
  float ink = smoothstep(dotR+aa, dotR-aa, r)*step(.004, sh);
  vec3 dark = base*vec3(.46,.36,.46);
  vec3 c = mix(base, dark, ink*.92);
  c = mix(c, dark*.45, contact*.8);
  gl_FragColor = vec4(c,1.);
}`;
const GROUND_VS = /* glsl */ `
attribute vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; varying vec2 vP;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xy; gl_Position=projectionMatrix*viewMatrix*w; }`;

const BLOCK_FS = /* glsl */ `
precision highp float; varying vec2 vUv; varying vec3 vN; varying vec3 vShade; uniform vec3 uEdge;
void main(){
  float l = fract(vUv.y*9.+sin(vUv.x*37.)*.12);
  float line = smoothstep(.0,.35,l)*smoothstep(1.,.65,l);
  gl_FragColor = vec4(uEdge*mix(.62,.97,line)*mix(.70,1.,vUv.y)*vShade.x,1.);
}`;

/** Sheet geometry: printed front, printed back, and the cut edge between them. */
class Sheet {
  constructor(gl, i, opts) {
    this.i = i; this.mat = opts.board ? BOARD : PAPER; this.board = opts.board;
    this.w = opts.w + (opts.board ? OVERHANG : 0); this.h = 1 + (opts.board ? OVERHANG * 2 : 0);
    this.sec = makeSection(); this.t = -1;
    const C = COLS + 1, R = ROWS + 1, surf = C * R;
    const loop = []; // perimeter walked bottom, fore-edge, top
    for (let c = 0; c < C; c++) loop.push(c);
    for (let r = 1; r < R; r++) loop.push(r * C + COLS);
    for (let c = COLS - 1; c >= 0; c--) loop.push((R - 1) * C + c);
    this.loop = loop;
    const n = surf * 2 + loop.length * 2;
    this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2); this.shade = new Float32Array(n * 3).fill(1);
    const idx = [];
    for (let k = 0; k < 2; k++) for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const v = k * surf + r * C + c;
      uv[v * 2] = c / COLS; uv[v * 2 + 1] = r / ROWS; this.shade[v * 3 + 2] = k;
      if (r < ROWS && c < COLS) k ? idx.push(v, v + C, v + 1, v + 1, v + C, v + C + 1) : idx.push(v, v + 1, v + C, v + 1, v + C + 1, v + C);
    }
    loop.forEach((_, j) => {
      const v = surf * 2 + j * 2;
      this.shade[v * 3 + 2] = this.shade[v * 3 + 5] = 2;
      if (j < loop.length - 1) idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2, v, v + 2, v + 1, v + 1, v + 2, v + 3);
    });
    this.geo = new Geometry(gl, {
      position: { size: 3, data: this.pos, usage: gl.DYNAMIC_DRAW }, normal: { size: 3, data: this.nor, usage: gl.DYNAMIC_DRAW },
      uv: { size: 2, data: uv }, shade: { size: 3, data: this.shade, usage: gl.DYNAMIC_DRAW }, index: { data: new Uint16Array(idx) },
    });
    // One compiled shader serves every sheet; each sheet hands over its own values just before it is drawn.
    this.program = { uniforms: { tFront: { value: opts.blank }, tBack: { value: opts.blank }, uLight: { value: L }, uEdge: { value: opts.board ? opts.boardEdge : hex('#efe4cd') }, uGloss: { value: opts.board ? 0.2 : 0.085 }, uThin: { value: opts.board ? 0 : 1 }, uInk: { value: 1 }, tSeed: { value: opts.blank } } };
    const own = this.program.uniforms, shared = (opts.shader.it ??= new Program(gl, { vertex: PAGE_VS, fragment: PAGE_FS, cullFace: gl.BACK, uniforms: Object.fromEntries(Object.keys(own).map((k) => [k, { value: own[k].value }])) }));
    this.mesh = new Mesh(gl, { geometry: this.geo, program: shared, frustumCulled: false });
    this.mesh.onBeforeRender(() => { for (const k in own) shared.uniforms[k].value = own[k].value; });
  }

  root(t) { if (this.board && this.i) return lerp(this.zR, this.zL, ss(0.3, 0.56, t)); // the back cover climbs over the whole block before it falls
    return t < 0.5 ? this.zR : lerp(this.zR, this.zL, ss(0.5, 1, t)); }

  bend(t) {
    if (t === this.t) return false;
    this.t = t;
    const { sec, pos, nor, shade, mat, loop } = this;
    sheetSection(sec, t, this.w, mat);
    const C = COLS + 1, surf = C * (ROWS + 1), root = this.root(t);
    this.rootZ = root;
    for (let r = 0; r <= ROWS; r++) for (let c = 0; c < C; c++) {
      const j = r * C + c, a = sec.a[j], nx = -Math.sin(a), nz = Math.cos(a);
      const x = sec.x[j], z = sec.z[j] + root, y = (r / ROWS - 0.5) * this.h;
      const gut = this.board ? 1 : 1 - 0.42 * Math.exp(-(c / COLS) / 0.05);
      for (let k = 0; k < 2; k++) {
        const s = k ? -1 : 1, v = (k * surf + j) * 3;
        pos[v] = x + nx * mat.half * s; pos[v + 1] = y; pos[v + 2] = z + nz * mat.half * s;
        nor[v] = nx * s; nor[v + 1] = 0; nor[v + 2] = nz * s;
        shade[v] = gut; shade[v + 1] = 1;
      }
    }
    for (let q = 0; q < loop.length; q++) {
      const a = loop[q] * 3, b = (surf + loop[q]) * 3, v = (surf * 2 + q * 2) * 3;
      for (let e = 0; e < 3; e++) { pos[v + e] = pos[a + e]; pos[v + 3 + e] = pos[b + e]; nor[v + e] = nor[v + 3 + e] = e === 2 ? 0.75 : e === 0 ? -0.4 : 0; }
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = this.geo.attributes.shade.needsUpdate = true;
    this.shaded = false;
    return true;
  }

  /** Occlusion and cast shadow from `over`, a sheet in the air above this resting one. */
  shadeFrom(over) {
    if (!over && !this.shaded) return;
    const C = COLS + 1, surf = C * (ROWS + 1), { sec, shade } = this;
    const left = this.t >= 0.5, side = left ? -1 : 1, k = left ? 1 : 0;
    const rows = [0, ROWS / 2, ROWS], tmp = [[], [], []];
    for (let q = 0; q < 3; q++) for (let c = 0; c < C; c++) {
      let sky = 1, sun = 1;
      if (over) {
        const e = horizon(over.sec, rows[q], sec.x[c], sec.z[c] + this.rootZ - over.rootZ, side);
        sky = 0.5 + 0.5 * Math.cos(e);
        const at = left ? Math.PI - LIGHT_ELEV : LIGHT_ELEV;
        sun = 1 - ss(at - 0.20, at + 0.26, e);
      }
      tmp[q][c] = [sky, sun];
    }
    for (let r = 0; r <= ROWS; r++) {
      const f = (r / ROWS) * 2, a = Math.min(1, Math.floor(f)), b = f - a;
      for (let c = 0; c < C; c++) {
        const gut = this.board ? 1 : 1 - 0.42 * Math.exp(-(c / COLS) / 0.05);
        const v = (k * surf + r * C + c) * 3;
        shade[v] = gut * lerp(tmp[a][c][0], tmp[a + 1][c][0], b);
        shade[v + 1] = lerp(tmp[a][c][1], tmp[a + 1][c][1], b);
      }
    }
    this.geo.attributes.shade.needsUpdate = true;
    this.shaded = !!over;
  }
}

/** The stack of unseen pages. Its slanted fore-edge widens on whichever side holds more of them. */
class Block {
  constructor(gl, side, w, shared) {
    this.side = side; this.w = w;
    this.geo = new Geometry(gl, {
      position: { size: 3, data: (this.pos = new Float32Array(8 * 3)), usage: gl.DYNAMIC_DRAW }, normal: { size: 3, data: new Float32Array(24) },
      uv: { size: 2, data: new Float32Array([0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 1, 0, 0, 1, 0]) }, shade: { size: 3, data: new Float32Array(24).fill(1) },
      index: { data: new Uint16Array([0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6]) },
    });
    this.mesh = new Mesh(gl, { geometry: this.geo, program: shared });
  }
  set(top, bottom) {
    const d = top - bottom; this.mesh.visible = d > 0.003;
    if (!this.mesh.visible) return;
    const s = this.side, w = this.w, out = d * 0.16, p = this.pos, h = 0.5, e = 0.0012;
    const v = [[w, -h, top - e], [w, h, top - e], [w + out, -h, bottom], [w + out, h, bottom], [0, -h, top - e], [w, -h, top - e], [0, -h - d * 0.03, bottom], [w + out, -h - d * 0.03, bottom]];
    v.forEach((q, i) => { p[i * 3] = q[0] * s; p[i * 3 + 1] = q[1]; p[i * 3 + 2] = q[2]; });
    this.geo.attributes.position.needsUpdate = true;
  }
}

/**
 * sheets: [{front, back, board}] where front/back are functions (w,h) => canvas
 * grounds: one colour per resting state (sheets.length + 1)
 */
export class Book {
  constructor(canvas, { sheets, grounds, aspect = 0.7, single = false, texH, dprCap = 2, boardEdge = '#7c1428', margins = [0.06, 0.06], rise = 0, foot = 0 }) {
    Object.assign(this, { canvas, defs: sheets, aspect, single, texH, dprCap, margins, rise, foot });
    this.grounds = grounds.map(hex);
    this.renderer = new Renderer({ canvas, antialias: true, alpha: false, dpr: Math.min(dprCap, devicePixelRatio || 1), powerPreference: 'high-performance' });
    const gl = (this.gl = this.renderer.gl);
    this.scene = new Transform(); this.book = new Transform(); this.book.setParent(this.scene);
    this.camera = new Camera(gl, { fov: 17, near: 0.6, far: 12 });
    this.blank = new Texture(gl, { image: new Uint8Array([244, 236, 218, 255]), width: 1, height: 1, generateMipmaps: false });
    const n = sheets.length, shader = {};
    this.sheets = sheets.map((d, i) => {
      const s = new Sheet(gl, i, { w: aspect, board: d.board, shader, blank: this.blank, boardEdge: hex(boardEdge) });
      s.zR = -THICK * (i / (n - 1)); s.zL = -THICK * (1 - i / (n - 1));
      s.mesh.setParent(this.book); s.tex = {};
      return s;
    });
    const edge = new Program(gl, { vertex: PAGE_VS, fragment: BLOCK_FS, cullFace: false, uniforms: { uEdge: { value: hex('#efe4cd') } } });
    this.blocks = [new Block(gl, 1, aspect, edge), new Block(gl, -1, aspect, edge)];
    this.blocks.forEach((b) => b.mesh.setParent(this.book));
    this.ground = new Mesh(gl, {
      geometry: new Plane(gl, { width: 12, height: 12 }),
      program: new Program(gl, { vertex: GROUND_VS, fragment: GROUND_FS, uniforms: { uA: { value: this.grounds[0] }, uB: { value: this.grounds[0] }, uMix: { value: 0 }, uPx: { value: 0.001 }, uBook: { value: [0, 0, 1, 1] }, uSheet: { value: [0, 0, 1, 1] }, uLift: { value: 0 } } }),
    });
    this.ground.position.z = -THICK - 0.008; this.ground.setParent(this.scene);
    this.p = 0; this.spread = 0; this.look = [0, 0]; this.peek = 0; this.stats = { textures: 0, bytes: 0 };
    this.resize();
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement;
    this.renderer.dpr = Math.min(this.dprCap, devicePixelRatio || 1);
    this.renderer.setSize(w, h);
    this.vw = w; this.vh = h;
    const needW = (this.single ? this.aspect : this.aspect * 2) * (1 + this.margins[0] * 2), needH = this.foot ? Math.max(1 + this.margins[1] * 2, (1.032 * h) / (h - this.foot - 18)) : 1 + this.margins[1] * 2; // foot: pixels kept clear for the controls
    const tan = Math.tan((17 * Math.PI) / 360);
    this.dist = Math.max(needH / (2 * tan), needW / (2 * tan * (w / h)));
    this.camera.perspective({ aspect: w / h });
    this.unit = h / (2 * tan * this.dist); // css px per page height
    if (this.foot) this.rise = Math.max(0, 0.516 - (h / 2 - this.foot) / this.unit);
    this.ground.program.uniforms.uPx.value = 1 / (this.unit * this.renderer.dpr);
    const want = Math.ceil((this.unit * this.renderer.dpr) / 128) * 128;
    const th = this.texH || Math.min(2048, Math.max(1024, want));
    if (th !== this.th) { this.th = th; this.sheets.forEach((s) => this.drop(s)); }
    this.dirty = true;
  }

  quality(k) {
    const d = Math.min(this.dprCap, devicePixelRatio || 1) * k;
    if (Math.abs(d - this.renderer.dpr) < 0.01) return;
    this.renderer.dpr = d; this.renderer.setSize(this.vw, this.vh);
    this.ground.program.uniforms.uPx.value = 1 / (this.unit * d);
  }

  load(s, one = false) {
    if (s.tex.front && s.tex.back) return false;
    if (this.waiting && s.i > 0 && s.i < this.sheets.length - 1) return false; // art still on its way: show bare paper
    for (const f of ['front', 'back']) {
      if (s.tex[f]) continue;
      const h = this.single && f === 'back' && s.i ? this.th >> 1 : this.th, w = Math.round(h * this.aspect); // phones only glimpse the back
      const image = this.defs[s.i][f](w, h);
      const tex = new Texture(this.gl, { image, generateMipmaps: true, minFilter: this.gl.LINEAR_MIPMAP_LINEAR, anisotropy: 4, premultiplyAlpha: false });
      tex.update(0); s.tex[f] = tex;
      image.width = image.height = 1; // the GPU has it now; hand the CPU copy back
      tex.image = { width: w, height: h }; tex.store && (tex.store.image = tex.image);
      this.stats.textures++; this.stats.bytes += w * h * 4 * 1.333;
      s.program.uniforms[f === 'front' ? 'tFront' : 'tBack'].value = tex;
      if (one) break;
    }
    return true;
  }
  drop(s) {
    for (const f of Object.keys(s.tex)) { const t = s.tex[f]; this.stats.bytes -= t.image.width * t.image.height * 4 * 1.333; this.stats.textures--; this.gl.deleteTexture(t.texture); }
    s.tex = {}; s.program.uniforms.tFront.value = s.program.uniforms.tBack.value = this.blank;
  }
  /** Keep only pages near the reader in GPU memory. Returns true while there is more to prepare. */
  prepare(budget = 1) {
    const c = this.p, all = this.sheets.length * (this.single ? 1.25 : 2) * this.th * this.th * this.aspect * 5.33 < 130e6; // small enough: keep the whole book ready
    if (!all) this.sheets.forEach((s) => { if (Math.abs(s.i + 0.5 - c) > 4.6) this.drop(s); });
    const todo = this.sheets.filter((s) => !(s.tex.front && s.tex.back) && (all || Math.abs(s.i + 0.5 - c) <= 3.6)).sort((a, b) => Math.abs(a.i + 0.5 - c) - Math.abs(b.i + 0.5 - c));
    todo.slice(0, budget).forEach((s) => this.load(s, true)); if (budget) this.gl.flush(); // let the GPU take each page now, not all at once on the first turn
    return todo.length > 0;
  }

  /** p: 0 closed on the front cover … n closed on the back. overlap: 0 one at a time … 1 riffling. */
  update(p, overlap = 0) {
    const n = this.sheets.length;
    this.p = p = clamp(p, 0, n);
    const ov = overlap * 0.9, flying = [];
    for (const s of this.sheets) {
      let t = clamp((p - s.i + ov) / (1 + 2 * ov));
      if (s.i === Math.round(p) && Math.abs(p - Math.round(p)) < 0.02 && !s.board) t = Math.max(t, this.peek * 0.14);
      if (s.i === 0 && p < 0.02) t = Math.max(t, this.peek * 0.17);
      if (t < 1e-4) t = 0; if (t > 1 - 1e-4) t = 1;
      s.goal = t; if (t > 0 && t < 1) flying.push(s);
    }
    const right = this.sheets.find((s) => s.goal === 0), left = [...this.sheets].reverse().find((s) => s.goal === 1);
    const show = new Set([right, left, this.sheets[0], this.sheets[n - 1], ...flying]);
    for (const s of this.sheets) {
      s.mesh.visible = show.has(s);
      if (!s.mesh.visible) continue;
      this.load(s); s.bend(s.goal); s.program.uniforms.uThin.value = !s.board && s.goal > 0 && s.goal < 1 ? 1 : 0;
    }
    // A shut cover presses its neighbour flat; the paper springs up only as the board clears it.
    for (const [s, t] of [[this.sheets[1], this.sheets[0].goal], [this.sheets[n - 2], 1 - this.sheets[n - 1].goal]]) s.mesh.scale.z = lerp(0.1, 1, ss(0.12, 0.34, t));
    right && right.shadeFrom(flying[flying.length - 1]);
    left && left.shadeFrom(flying[0]);
    if (n > 1 && right && flying.length) this.sheets[n - 1] !== right && this.sheets[n - 1].shadeFrom(null);

    const z0 = -THICK + 0.0065;
    this.blocks[0].set(right && right.i < n - 1 ? right.zR : -THICK, z0);
    this.blocks[1].set(left && left.i > 0 ? left.zL : -THICK, z0);

    // closed book sits centred; opening it slides the spine to the middle
    const w = this.aspect, open = ss(0, 1, p), close = ss(n - 1, n, p);
    const x = this.single ? -w / 2 + close * w : lerp(-w / 2, 0, open) + close * (w / 2);
    this.book.position.x = x;

    let lift = 0, lo = 0, hi = 0;
    for (const s of flying) { const e = COLS; lift = Math.max(lift, s.sec.z[e]); lo = Math.min(lo, s.sec.x[e]); hi = Math.max(hi, s.sec.x[e]); }
    const air = clamp(lift / (w * 0.9));
    const l = -w * ss(0.5, 1, p) - 0.012, r = w * (1 - ss(n - 1, n - 0.5, p)) + 0.012;
    const gu = this.ground.program.uniforms;
    gu.uBook.value = [x + (l + r) / 2, 0, (r - l) / 2, 0.512];
    gu.uSheet.value = [x + (lo + hi) / 2, 0, (hi - lo) / 2 + 0.02, 0.5]; gu.uLift.value = air;
    const a = Math.floor(Math.min(p, n - 1e-6));
    gu.uA.value = this.grounds[a]; gu.uB.value = this.grounds[a + 1]; gu.uMix.value = ss(0.12, 0.92, p - a);

    // The camera looks straight down to read, and leans back to watch a page go over.
    const tilt = 0.05 + air * 0.24 + this.look[1] * 0.03, yaw = this.look[0] * 0.03, d = this.dist * (1 + air * 0.13);
    this.camera.position.set(Math.sin(yaw) * d, -Math.sin(tilt) * d - this.rise, Math.cos(tilt) * d + 0.0);
    this.camera.up.set(0, 1, 0); this.camera.lookAt([0, -this.rise, 0]);
    this.air = air;
  }
  /** Turn one page while nobody is looking, so the graphics card has met every kind of surface before the reader does. */
  rehearse() { for (const v of [0, 0.02, 0.5, 1, 1.5]) { this.update(v); this.render(); } this.update(this.p = 0); }
  /** Resolves once the card has really finished with what it was given. */
  landed() {
    const gl = this.gl; if (!gl.fenceSync) return new Promise((r) => setTimeout(r, 30));
    const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    return new Promise((r) => { const look = () => { const s = gl.isContextLost() ? gl.CONDITION_SATISFIED : gl.clientWaitSync(f, 0, 0); if (s === gl.TIMEOUT_EXPIRED) setTimeout(look, 12); else { gl.deleteSync(f); r(); } }; setTimeout(look, 4); });
  }
  seed(field) { const gl = this.gl; this.sheets[0].program.uniforms.tSeed.value = new Texture(gl, { ...field, generateMipmaps: false, minFilter: gl.LINEAR, magFilter: gl.LINEAR, flipY: false }); }
  /** Where the closed cover lies on screen, in css pixels. */
  cover() { const s = this.unit, h = 1.032 * s, w = (this.aspect + 0.016) * s; return { x: this.vw / 2 - (this.aspect / 2) * s, y: this.vh / 2 - (0.516 - this.rise) * s, w, h }; }
  set ink(v) { this.sheets[0].program.uniforms.uInk.value = v; }
  render() {
    // nearest first, so the depth test discards what the top page hides
    const near = (m) => (m === this.ground ? 9 : this.blocks.some((b) => b.mesh === m) ? 4 : 0);
    const rank = new Map(this.sheets.map((s) => [s.mesh, s.goal > 0 && s.goal < 1 ? 0 : s.board ? 5 : 2]));
    this.book.children.sort((a, b) => (rank.get(a) ?? near(a)) - (rank.get(b) ?? near(b)));
    this.renderer.render({ scene: this.scene, camera: this.camera, sort: false, frustumCull: false }); this.dirty = false; }
}
