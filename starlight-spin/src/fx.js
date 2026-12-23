/* Starlight Spin: confetti, sparkles and flying stars on one canvas that never blocks a tap. */
(function () {
  'use strict';
  const rnd = (a, b) => a + Math.random() * (b - a), GOLD = ['#fff3c4', '#ffd36e', '#f7b23b', '#ffe9a8'], PARTY = ['#ffd36e', '#ff6f59', '#1fc3c0', '#9a6bff', '#fff3df', '#ff4f8b'];
  class FX {
    constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d'); this.p = []; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.run = false; }
    layout(W, H, dpr) { this.W = W; this.H = H; this.s = Math.min(2, dpr || 1); this.cv.width = W * this.s; this.cv.height = H * this.s; }
    add(o) { if (this.p.length < 900) this.p.push(o); if (!this.run) { this.run = true; this.last = performance.now(); requestAnimationFrame(t => this.frame(t)); } }
    clear() { this.p.length = 0; }
    sparkle(x, y, n = 14, size = 1) { if (this.calm) n = 3; for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(20, 190) * size; this.add({ k: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: 120, r: rnd(2.5, 7) * size, c: GOLD[i & 3], life: rnd(.4, .95), t: 0, spin: rnd(-4, 4), a: rnd(0, 3) }); } }
    trail(x0, y0, x1, y1, secs = .45) { if (this.calm) return; const n = 16, bend = rnd(-60, -120); for (let i = 0; i < n; i++) this.add({ k: 'fly', x0, y0, x1, y1, bend, delay: i * .012, dur: secs, r: 7 * (1 - i / n) + 1.5, c: GOLD[i & 3], life: secs + i * .012 + .05, t: 0, a: rnd(0, 3), spin: 3 }); }
    confetti(n = 150, secs = 1.1) { if (this.calm) n = 24; for (let i = 0; i < n; i++) this.add({ k: Math.random() < .16 ? 'star' : 'paper', x: rnd(0, this.W), y: rnd(-this.H * .25, -10), vx: rnd(-40, 40), vy: rnd(60, 220), g: 95, r: rnd(5, 10), c: PARTY[(Math.random() * PARTY.length) | 0], life: rnd(3, 5.2), t: -rnd(0, secs), a: rnd(0, 6), spin: rnd(-5, 5), sway: rnd(1, 3), drag: .985 }); }
    cannon(x, y, dir, n = 60) { if (this.calm) n = 10; for (let i = 0; i < n; i++) { const a = dir + rnd(-.42, .42), v = rnd(380, 980) * Math.min(1.2, this.H / 760); this.add({ k: Math.random() < .2 ? 'star' : 'paper', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 620, r: rnd(5, 10), c: PARTY[(Math.random() * PARTY.length) | 0], life: rnd(1.8, 3.4), t: 0, a: rnd(0, 6), spin: rnd(-7, 7), sway: rnd(1, 3), drag: .978 }); } }
    frame(now) {
      const c = this.c, dt = Math.min(.05, (now - this.last) / 1000); this.last = now; c.setTransform(this.s, 0, 0, this.s, 0, 0); c.clearRect(0, 0, this.W, this.H);
      this.p = this.p.filter(o => {
        o.t += dt; if (o.t < 0) return true; if (o.t > o.life || o.y > this.H + 30 && o.vy > 0) return false; o.a += o.spin * dt; let x, y;
        if (o.k === 'fly') { const u = Math.max(0, Math.min(1, (o.t - o.delay) / o.dur)), e = u * u * (3 - 2 * u); x = o.x0 + (o.x1 - o.x0) * e; y = o.y0 + (o.y1 - o.y0) * e + o.bend * 4 * e * (1 - e); if (u <= 0) return true; }
        else { o.vy += o.g * dt; if (o.drag) { const d = Math.pow(o.drag, dt * 60); o.vx *= d; o.vy *= d; } o.x += (o.vx + (o.sway ? Math.sin(o.t * o.sway * 2 + o.a) * 26 : 0)) * dt; o.y += o.vy * dt; x = o.x; y = o.y; }
        const left = o.life - o.t; c.globalAlpha = Math.min(1, left * 2.4); c.save(); c.translate(x, y); c.rotate(o.a); c.fillStyle = o.c;
        if (o.k === 'paper') { const f = Math.cos(o.t * 6 + o.a * 2); c.scale(1, f); c.fillStyle = o.c; c.fillRect(-o.r * .8, -o.r * .5, o.r * 1.6, o.r); if (f > .55) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-o.r * .8, -o.r * .5, o.r * 1.6, o.r * .35); } }
        else { const r = o.r * (o.k === 'star' ? .5 + .5 * Math.min(1, left * 2) : 1); c.beginPath(); for (let i = 0; i < 8; i++) { const q = i & 1 ? r * .32 : r, b = i * Math.PI / 4; c.lineTo(Math.cos(b) * q, Math.sin(b) * q); } c.closePath(); c.shadowColor = o.c; c.shadowBlur = 8; c.fill(); }
        c.restore(); return true;
      });
      c.globalAlpha = 1; if (this.p.length) requestAnimationFrame(t => this.frame(t)); else { this.run = false; c.clearRect(0, 0, this.W, this.H); }
    }
  }
  window.FX = FX;
})();
