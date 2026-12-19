// The two techniques that lost, built honestly so the comparison means something.

/** A. CSS 3D. The page is cut into vertical strips, each hinged to the one before it. */
export class CssStrips {
  constructor(host, pages, aspect, N = 14) {
    this.N = N; this.host = host;
    host.innerHTML = `<div class="cs-book"><div class="cs-p r"></div><div class="cs-p l"></div><div class="cs-sh"></div></div>`;
    const b = (this.b = host.firstChild), H = host.clientHeight * 0.82, W = H * aspect, w = W / N;
    b.style.cssText = `width:${W * 2}px;height:${H}px`;
    const url = pages.map((f) => f(Math.round(900 * aspect), 900).toDataURL('image/jpeg', 0.9));
    b.querySelector('.r').style.backgroundImage = `url(${url[2]})`; b.querySelector('.l').style.backgroundImage = `url(${url[3]})`;
    this.sh = b.querySelector('.cs-sh'); let parent = b; this.s = [];
    for (let i = 0; i < N; i++) {
      const d = document.createElement('div'); d.className = 'cs-s'; d.style.cssText = `width:${w + 0.6}px;height:${H}px;left:${i ? w : W}px`;
      d.innerHTML = `<i style="background:url(${url[0]}) ${-i * w}px 0/${W}px ${H}px"></i><i class="b" style="background:url(${url[1]}) ${-(N - 1 - i) * w}px 0/${W}px ${H}px"></i>`;
      parent.append(d); parent = d; this.s.push(d);
    }
  }
  set(t) {
    const e = t * t * (3 - 2 * t), curl = Math.sin(t * Math.PI) * 62;
    this.s.forEach((d, i) => { const a = i ? -curl / this.N : -e * (180 - curl) ; d.style.transform = `rotateY(${a}deg)`; const l = Math.abs(Math.cos((e * 180 + (curl * i) / this.N) * Math.PI / 180)); d.style.setProperty('--d', (1 - l) * 0.5); });
    this.sh.style.opacity = Math.sin(t * Math.PI) * 0.45; this.sh.style.transform = `scaleX(${1 - e})`;
  }
}

/** B. Canvas 2D. The classic flipbook fold: the page is reflected across a moving straight crease. */
export class CanvasFold {
  constructor(host, pages, aspect) {
    host.innerHTML = '<canvas></canvas>'; this.c = host.firstChild; const dpr = Math.min(2, devicePixelRatio || 1);
    this.c.width = host.clientWidth * dpr; this.c.height = host.clientHeight * dpr; this.c.style.cssText = 'width:100%;height:100%';
    this.H = this.c.height * 0.82; this.W = this.H * aspect; this.im = pages.map((f) => f(Math.round(this.W), Math.round(this.H)));
  }
  set(t) {
    const g = this.c.getContext('2d'), { W, H, im, c } = this, e = t * t * (3 - 2 * t);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.translate(c.width / 2, (c.height - H) / 2);
    g.drawImage(im[3], -W, 0, W, H); g.drawImage(im[2], 0, 0, W, H);
    const px = W - 2 * W * e, py = H - Math.sin(t * Math.PI) * H * 0.2; // where the dragged corner is now
    const mx = (W + px) / 2, my = (H + py) / 2, ang = Math.atan2(H - py, W - px) ; // crease: perpendicular bisector
    if (t <= 0.001) { g.drawImage(im[0], 0, 0, W, H); return; }
    const side = (sgn) => { g.beginPath(); g.save(); g.translate(mx, my); g.rotate(ang); g.rect(sgn > 0 ? 0 : -4 * W, -4 * H, 4 * W, 8 * H); g.restore(); g.clip(); };
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); side(-1); g.drawImage(im[0], 0, 0, W, H); g.restore();
    g.save(); g.beginPath(); g.rect(-W, -H, W * 2, H * 3); g.clip(); side(-1); g.translate(mx, my); g.rotate(ang); g.scale(-1, 1); g.rotate(-ang); g.translate(-mx, -my); g.translate(W, 0); g.scale(-1, 1); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.drawImage(im[1], 0, 0, W, H); g.restore();
    const shade = (sgn, w, a) => { g.save(); g.beginPath(); g.rect(-W, 0, 2 * W, H); g.clip(); g.translate(mx, my); g.rotate(ang); const k = g.createLinearGradient(0, 0, sgn * w, 0); k.addColorStop(0, `rgba(20,5,15,${a})`); k.addColorStop(1, 'rgba(20,5,15,0)'); g.fillStyle = k; g.fillRect(sgn > 0 ? 0 : -w, -2 * H, w, 4 * H); g.restore(); };
    const a = Math.sin(t * Math.PI); shade(1, W * 0.16, 0.5 * a); shade(-1, W * 0.1, 0.3 * a);
  }
}
