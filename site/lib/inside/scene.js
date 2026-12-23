import { Renderer, Camera, Transform, Program, Mesh, Texture, Plane } from 'ogl';
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const FOV = 26, TAN = Math.tan((FOV * Math.PI) / 360), DEEP = [0, 0.045, 0.092, 0.14], SIZE = 14, GROW = 1.75;

const VS = `#version 300 es
in vec3 position; uniform mat4 modelViewMatrix, projectionMatrix; uniform vec2 uSize; out vec2 p;
void main(){ p = position.xy * uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0., 1.); }`;
/* One shader draws the table, the picture lying on it, and each sheet of the picture cut out and raised above it.
   Come closer than the scan allows and the picture turns into its own printed dots, which stay crisp at any distance. */
const FS = `#version 300 es
precision highp float; in vec2 p; out vec4 o;
uniform sampler2D tArt, tMask; uniform vec3 uTable; uniform vec4 uHole; uniform vec4 uDeep; uniform float uAr, uTex, uPx, uLift, uOpen, uTime; uniform int uLayer, uBlank;
const vec3 PAPER = vec3(.957,.925,.855), INK = vec3(.11,.043,.078);
const mat2 R = mat2(.7071,.7071,-.7071,.7071);
vec2 at(vec2 q){ return q / vec2(uAr, 1.) + .5; }
float box(vec2 q){ vec2 d = abs(q) - vec2(uAr, 1.) * .5; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
vec3 dots(vec2 q, float c){
  vec2 g = R * q / c, id = floor(g) + .5; vec3 a = textureLod(tArt, clamp(at((id * R) * c), 0.002, .998), 0.).rgb;
  float l = dot(a, vec3(.3,.59,.11)), r = mix(.66, .20, smoothstep(.05, .95, l)), aa = uPx / c * .8;
  return mix(mix(a, vec3(1.,.97,.9), .34), a * vec3(.66,.52,.62), smoothstep(r + aa, r - aa, length(fract(g) - .5)));
}
vec3 picture(vec2 q){
  vec3 c = texture(tArt, clamp(at(q), .001, .999)).rgb; float k = smoothstep(1.9, 4.6, 1. / (uPx * uTex));
  if (k > .001) { float L = log2(uPx * 9.), f = floor(L), w = smoothstep(.25, .75, L - f); vec3 d = w < .999 ? dots(q, exp2(f)) : vec3(0.); if (w > .001) d = mix(d, dots(q, exp2(f + 1.)), w); c = mix(c, d, k); }
  return c;
}
float hash(float n){ return fract(sin(n * 91.345) * 47453.545); }
float fray(float a, float f){ float x = (a / 6.28318 + .5) * f, i = floor(x), t = fract(x); return mix(hash(mod(i, f) + f), hash(mod(i + 1., f) + f), t * t * (3. - 2. * t)) - .5; }
float cutAt(vec2 q, vec3 sheet){ return (dot(texture(tMask, at(q)).rgb, sheet) * 255. - 128.) / 4. / 1024.; }
float under(vec2 q0, vec3 sheet, float up){ if (up < .0005) return 0.; vec2 q = q0 + vec2(-.40, .52) * up; if (box(q) > 0.) return 0.; float soft = .003 + up * .10; if (uOpen > .001) { float m = min(uHole.z, uHole.w); if ((length((q - uHole.xy) / uHole.zw) - uOpen) * m < 0.) return 0.; } return smoothstep(-soft, soft, cutAt(q, sheet)) * smoothstep(0., .012, up) * (1. - up * 1.6); }
void main(){
  // the way through: a hole torn along something she painted
  vec2 h = p - uHole.xy; float an = atan(h.y / uHole.w, h.x / uHole.z), rough = 1. + .07 * fray(an, 9.) + .05 * fray(an, 29.) + .028 * fray(an, 83.);
  float hr = min(uHole.z, uHole.w), k = length(h / uHole.zw), hd = (k - uOpen * rough) * hr, lip = hr * (.075 + .07 * fray(an, 23.)) * min(1., uOpen * 2.);
  float gone = uOpen > .001 ? smoothstep(uPx, -uPx, hd) : 0.;
  vec3 c; float a = 1.;
  if (uBlank == 1) c = PAPER;
  else if (uLayer == 0) {
    float e = box(p);
    c = e < uPx * 1.5 ? picture(p) : uTable;
    if (e > -uPx) { // the picture's own colours run off its edges into the table as dots
      float cell = .034; vec2 g = R * p / cell, id = (floor(g) + .5) * R * cell; float far = max(box(id), 0.), r = .95 * exp(-far / .15) * step(.0, .62 - far), aa = uPx / cell * .8;
      vec3 b = textureLod(tArt, clamp(at(id), .01, .99), 3.).rgb, t = mix(uTable, b, smoothstep(r + aa, r - aa, length(fract(g) - .5)) * step(.05, r)); c = mix(c, t, smoothstep(-uPx, uPx, e)); }
  } else {
    float d = cutAt(p, uLayer == 1 ? vec3(1.,0.,0.) : uLayer == 2 ? vec3(0.,1.,0.) : vec3(0.,0.,1.)), rim = min(.0036, uPx * 4.) * min(1., uLift * 4.), e = box(p); c = d > 0. ? picture(p) : PAPER; c = mix(PAPER, picture(p), smoothstep(-uPx, uPx, d));
    a = smoothstep(-uPx, uPx, d + rim) * smoothstep(uPx, -uPx, e); if (a < .004) discard;
  }
  // shadows of the sheets above, drawn as a comic would
  if (uBlank == 0 && uLift > .004 && (uLayer > 0 || box(p) < 0.)) {
    float me = uLayer == 0 ? 0. : uLayer == 1 ? uDeep.y : uLayer == 2 ? uDeep.z : uDeep.w; float s = max(under(p, vec3(1.,0.,0.), uDeep.y - me), max(under(p, vec3(0.,1.,0.), uDeep.z - me), under(p, vec3(0.,0.,1.), uDeep.w - me)));
    if (s > .01) { float cell = .0105; float r = sqrt(s) * .60, aa = uPx / cell; float t = smoothstep(r + aa, r - aa, length(fract(R * p / cell) - .5)); c *= mix(vec3(1.), vec3(.40,.31,.42), clamp(mix(t * .75 + s * .22, s * .8, smoothstep(14., 34., cell / uPx)), 0., 1.)); }
  }
  if (uOpen > .001) {
    float edge = smoothstep(lip + uPx, lip - uPx, hd); c = mix(c, PAPER * (.86 + .14 * smoothstep(0., lip, hd)), edge * (1. - gone));
    if (uLayer == 0) { // the torn edge throws its shadow down into the next world
      float sh = smoothstep(.0, 1., (length((h + vec2(-.16, .2) * hr * uOpen) / uHole.zw) - uOpen * .74) / (.42 * uOpen)) * (1. - smoothstep(1.2, 1.7, uOpen) * .8);
      a = mix(a, sh * .72, gone); c = mix(c, INK, gone); }
    else a *= 1. - gone;
  }
  o = vec4(c * a, a);
}`;

export class Scene {
  /** worlds: [{ar, table, hole:{x,y,rx,ry}, art, mask, blank}] with art and mask as loaded images. */
  constructor(canvas, worlds, dprCap = 2) {
    this.cap = dprCap; this.scale = 1; this.canvas = canvas;
    this.r = new Renderer({ canvas, dpr: Math.min(dprCap, devicePixelRatio || 1), antialias: false, alpha: false, depth: false, webgl: 2, powerPreference: 'high-performance' });
    const gl = (this.gl = this.r.gl); if (!this.r.isWebgl2) throw new Error('webgl2 needed');
    this.camera = new Camera(gl, { fov: FOV }); this.root = new Transform(); this.look = [0, 0];
    this.none = new Texture(gl, { image: new Uint8Array([244, 236, 218, 255]), width: 1, height: 1, generateMipmaps: false });
    const plane = new Plane(gl), u = {}; for (const [k, v] of Object.entries({ tArt: this.none, tMask: this.none, uTable: [0, 0, 0], uHole: [0, 0, 1, 1], uDeep: [0, 0, 0, 0], uSize: [1, 1], uAr: 1, uTex: 1000, uPx: 0.001, uLift: 0, uOpen: 0, uTime: 0, uLayer: 0, uBlank: 0 })) u[k] = { value: v };
    this.program = new Program(gl, { vertex: VS, fragment: FS, uniforms: u, transparent: true, depthTest: false, depthWrite: false, cullFace: false }); this.program.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.worlds = worlds.map((w) => {
      const g = new Transform(), hole = w.hole && [(w.hole.x - 0.5) * w.ar, 0.5 - w.hole.y, w.hole.rx, w.hole.ry], n = { ...w, g, hole: hole || [99, 99, 1, 1], lift: 0, open: 0, tableRgb: hex(w.table) };
      n.sheets = (w.blank ? [0] : [0, 1, 2, 3]).map((i) => { const m = new Mesh(gl, { geometry: plane, program: this.program, frustumCulled: false }); m.setParent(g); m.onBeforeRender(() => this.dress(n, i)); return m; });
      return n;
    });
    this.resize();
  }
  texture(image, mask) { return new Texture(this.gl, { image, flipY: !image.ready, generateMipmaps: !mask, minFilter: mask ? this.gl.LINEAR : this.gl.LINEAR_MIPMAP_LINEAR, anisotropy: mask ? 0 : 4 }); }
  give(i, art, mask) { const w = this.worlds[i]; w.tArt = this.texture(art); w.tex = art.naturalHeight || art.height; if (mask) w.tMask = this.texture(mask, true); w.tArt.update(0); w.tMask?.update(0); this.gl.flush(); }
  dress(w, i) {
    const u = this.program.uniforms, d = this.dist / w.unit - (DEEP[i] * w.lift);
    u.tArt.value = w.tArt || this.none; u.tMask.value = w.tMask || this.none; u.uTable.value = w.tableRgb; u.uHole.value = w.hole; u.uDeep.value = DEEP.map((q) => q * w.lift); u.uAr.value = w.ar; u.uTex.value = w.tex || 1000; u.uLift.value = w.lift; u.uOpen.value = w.open; u.uLayer.value = i; u.uBlank.value = w.blank ? 1 : 0;
    u.uSize.value = i ? [w.ar, 1] : [SIZE, SIZE]; u.uPx.value = Math.max(1e-7, (2 * TAN * Math.max(d, 1e-6)) / (this.vh * this.r.dpr));
  }
  resize() {
    const w = this.canvas.parentElement.clientWidth, h = this.canvas.parentElement.clientHeight, a = w / h; this.vw = w; this.vh = h; this.r.dpr = Math.min(this.cap, devicePixelRatio || 1) * this.scale; this.r.setSize(w, h);
    const tall = (this.tall = a < 0.95), foot = tall ? Math.min(268, h * 0.36) : 0, top = tall ? 64 : 0;
    for (const q of this.worlds) { // stand back far enough to see the whole picture, clear of the caption
      const high = tall ? (h - foot - top) / h : 0.84, wide = tall ? 0.88 : 0.56, need = Math.max(1 / high, q.ar / (wide * a)); q.home = need / (2 * TAN);
      q.shift = tall ? [0, need * ((top - foot) / h) * 0.5] : [-need * a * 0.13, 0]; if (q.blank) { q.shift = [0, tall ? q.shift[1] : 0]; }
    }
    this.worlds.forEach((q, i) => { const n = this.worlds[i + 1]; if (!n) return; const hh = n.home * TAN; q.q = (Math.min(q.hole[2], q.hole[3]) * GROW * 0.86) / (Math.hypot(hh * a, hh) + Math.hypot(...n.shift)); });
    this.camera.perspective({ aspect: a });
  }
  quality(k) { if (Math.abs(k - this.scale) < 0.02) return; this.scale = k; this.r.dpr = Math.min(this.cap, devicePixelRatio || 1) * k; this.r.setSize(this.vw, this.vh); }
  /** Where picture i lies on screen when you are standing in front of it, in css pixels. */
  frame(i) { const w = this.worlds[i], s = this.vh / (2 * TAN * w.home); return { s, x: this.vw / 2 + (-w.ar / 2 - w.shift[0]) * s, y: this.vh / 2 + (w.shift[1] - 0.5) * s, w: w.ar * s, h: s }; }
  render(p) {
    const n = this.worlds.length - 1, k = Math.min(Math.floor(clamp(p, 0, n)), n - 1), e = clamp(p - k), a = this.worlds[k], b = this.worlds[k + 1], D0 = a.home, D1 = b.home * a.q, D = D0 * (D1 / D0) ** e;
    const E = [a.hole[0] + b.shift[0] * a.q, a.hole[1] + b.shift[1] * a.q], f = clamp((D - D1) / (D0 - D1)) ** 1.8, cx = E[0] + (a.shift[0] - E[0]) * f, cy = E[1] + (a.shift[1] - E[1]) * f;
    a.open = ss(0.10, 0.42, e) * (1 + (GROW - 1) * ss(0.45, 0.95, e)); b.open = 0; a.unit = 1; b.unit = a.q; this.dist = D;
    const lx = this.look[0] * 0.11 * D, ly = this.look[1] * 0.08 * D; this.camera.near = D * 0.01; this.camera.far = D * 40 + 4; this.camera.perspective({ aspect: this.vw / this.vh, near: D * 0.01, far: D * 40 + 4 });
    this.camera.position.set(cx + lx, cy + ly, D); this.camera.up.set(0, 1, 0); this.camera.lookAt([cx + lx * 0.1, cy + ly * 0.1, 0]);
    this.root.children.length = 0;
    for (const [w, t] of [[b, a.open > 0.001], [a, e < 0.9995]]) { if (!t) continue; w.g.parent = null; w.g.setParent(this.root);
      if (w === a) { w.g.position.set(0, 0, 0); w.g.scale.set(1, 1, 1); } else { w.g.position.set(a.hole[0], a.hole[1], 0); w.g.scale.set(a.q, a.q, a.q); }
      w.sheets.forEach((m, i) => { m.position.z = DEEP[i] * w.lift; m.visible = !i || (w.lift > 0.004 && !!w.tMask && DEEP[i] * w.lift * w.unit < D * 0.985); }); }
    this.r.render({ scene: this.root, camera: this.camera, sort: false, frustumCull: false });
  }
}
