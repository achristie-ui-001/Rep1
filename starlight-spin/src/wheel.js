/* Starlight Spin: the wheel. The face is drawn once per round on a canvas, then tipped back in 3D over
   a rendered stand, with rendered pegs, hub, glass shine and pointer layered on top. */
(function () {
  'use strict';
  // The stand was rendered with this camera, so everything drawn here uses the same numbers.
  const FRAME_W = 1820, FRAME_H = 1240, CX = 910, CY = 480, R = 520, DIST = 3.4, EL = 52 * Math.PI / 180, TILT = 38, HALF = .93, SLOTS = 20, SLOT = 360 / SLOTS, PEG = 9;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rad = d => d * Math.PI / 180;
  const project = (x, y, z) => { const d = DIST - (z * Math.sin(EL) - y * Math.cos(EL)); return [CX + R * DIST * x / d, CY - R * DIST * (y * Math.sin(EL) + z * Math.cos(EL)) / d]; };

  /* Distance travelled against time: a quick shove, then a long, natural slow-down. */
  const N = 900, CURVE = new Float64Array(N + 1); let PEAK = 0;
  (() => { let s = 0; for (let i = 1; i <= N; i++) { const u = (i - .5) / N, v = Math.pow(Math.min(1, u / .075), .9) * Math.pow(1 - u, 2.0); s += v; CURVE[i] = s; } for (let i = 0; i <= N; i++) CURVE[i] /= s; for (let i = 1; i <= N; i++) PEAK = Math.max(PEAK, (CURVE[i] - CURVE[i - 1]) * N); })();
  const curve = u => { const x = clamp(u, 0, 1) * N, i = Math.min(N - 1, x | 0); return CURVE[i] + (CURVE[i + 1] - CURVE[i]) * (x - i); };
  const slope = u => { const i = clamp(Math.ceil(u * N), 1, N); return (CURVE[i] - CURVE[i - 1]) * N; };

  class Wheel {
    constructor(root, assets, sound) {
      this.root = root; this.assets = assets; this.sound = sound; this.angle = 0; this.slots = null; this.k = .5;
      root.innerHTML = '<div class="wbg"><img alt=""></div><div class="cam"><div class="rig"><img class="base" alt=""><div class="plane"><canvas class="face"></canvas><canvas class="blur"></canvas><canvas class="glow"></canvas></div><img class="gloss" alt=""><canvas class="pegs"></canvas><img class="hub" alt=""><div class="sparkring"></div><img class="ptr" alt=""></div></div>';
      const q = s => root.querySelector(s);
      this.bg = q('.wbg img'); this.cam = q('.cam'); this.rig = q('.rig'); this.plane = q('.plane'); this.face = q('.face'); this.blur = q('.blur'); this.glow = q('.glow'); this.pegs = q('.pegs'); this.ptr = q('.ptr');
      this.face.width = this.face.height = 1600; this.blur.width = this.blur.height = 640; this.glow.width = this.glow.height = 800;
      const m = assets.wheel; for (const [cls, name, box] of [['.base', 'wheel_base', [0, 0, 1, 1]], ['.gloss', 'wheel_gloss', [0, 0, 1, 1]], ['.hub', 'wheel_hub', m.hub], ['.ptr', 'wheel_pointer', m.pointer]]) { const e = q(cls); e.src = assets.url(name); Object.assign(e.style, { left: box[0] * 100 + '%', top: box[1] * 100 + '%', width: box[2] * 100 + '%', height: box[3] * 100 + '%' }); }
      this.pegImg = assets.img('wheel_pegs');
    }

    /* Draw the twenty wedges, and a smeared copy to show at speed. */
    async build(slots) {
      this.slots = slots; const A = this.assets, names = [...new Set(slots.map(s => s.img).concat(slots.filter(s => s.t === 'prize').map(s => 'pr_' + s.prize)))];
      const pics = {}; await Promise.all(names.map(async n => { pics[n] = await A.ready(n); }));
      try { await document.fonts.load('80px "League Gothic"', 'PRIZE'); } catch (e) { /* the fallback face still reads well */ }
      if (this.slots !== slots) return;
      const c = this.face.getContext('2d'), S = this.face.width, u = S / 2 / HALF; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S); c.imageSmoothingQuality = 'high'; c.translate(S / 2, S / 2);
      c.fillStyle = '#0a0618'; c.beginPath(); c.arc(0, 0, u * .915, 0, 7); c.fill();
      slots.forEach((s, i) => {
        c.save(); c.rotate(rad(i * SLOT)); const im = pics[s.img]; if (im) c.drawImage(im, -.146 * u, .135 * u, .292 * u, .775 * u);
        if (s.t === 'prize') this.prize(c, u, pics['pr_' + s.prize], s.label || '');
        c.restore();
      });
      const b = this.blur.getContext('2d'), Z = this.blur.width; b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, Z, Z); b.translate(Z / 2, Z / 2); const M = 26;
      for (let j = 0; j < M; j++) { b.save(); b.globalAlpha = 1 / (j + 1); b.rotate(rad((j - M / 2) * .62)); b.drawImage(this.face, -Z / 2, -Z / 2, Z, Z); b.restore(); }
      this.set(this.angle);
    }
    prize(c, u, im, label) {
      const a = rad(7.35), r0 = .34 * u, r1 = .715 * u; c.save(); c.beginPath(); c.arc(0, 0, r1, Math.PI / 2 - a, Math.PI / 2 + a); c.arc(0, 0, r0, Math.PI / 2 + a, Math.PI / 2 - a, true); c.closePath();
      if (im) { c.save(); c.clip(); const h = r1 - r0 + .02 * u, w = h * im.width / im.height; c.drawImage(im, -w / 2, r0 - .01 * u, w, h); c.restore(); }
      const g = c.createLinearGradient(0, r0, 0, r1); g.addColorStop(0, '#fff0c8'); g.addColorStop(.5, '#d9a45e'); g.addColorStop(1, '#ffe6ae'); c.strokeStyle = g; c.lineWidth = .009 * u; c.lineJoin = 'round'; c.stroke(); c.restore();
      const words = label.split(' '); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      const fit = (t, size, width) => { c.font = `${size}px "League Gothic", "Arial Narrow", sans-serif`; const w = c.measureText(t).width; return w > width ? size * width / w : size; };
      const size = Math.min(...words.map(w => fit(w, .072 * u, .222 * u)), .072 * u), y0 = (.798 - (words.length - 1) * .031) * u;
      words.forEach((w, i) => { const y = y0 + i * .064 * u; c.font = `${size}px "League Gothic", "Arial Narrow", sans-serif`; c.lineWidth = .017 * u; c.strokeStyle = '#7a4a1c'; c.strokeText(w, 0, y + .003 * u); c.lineWidth = .011 * u; c.strokeStyle = '#e2b26c'; c.strokeText(w, 0, y); c.fillStyle = '#fff7e6'; c.fillText(w, 0, y); });
    }

    layout(W, H, dpr) {
      this.W = W; this.H = H; const land = W / H >= 1.12, k = this.k = land ? Math.min(W / 1240, H / 1010) : Math.min(W * 1.05 / 1224, H / 1010 * .82);
      const top = land ? Math.min(-62 * k + H * .015, (H - 1100 * k) / 2 - 20 * k) : H * .47 - 600 * k;
      Object.assign(this.rig.style, { width: FRAME_W * k + 'px', height: FRAME_H * k + 'px', left: W / 2 - CX * k + 'px', top: top + 'px' }); this.top = top;
      const s = 2 * HALF * R * k; Object.assign(this.plane.style, { width: s + 'px', height: s + 'px', left: CX * k - s / 2 + 'px', top: CY * k - s / 2 + 'px', perspective: DIST * R * k + 'px' });
      this.dpr = Math.min(2, dpr || 1); this.pegs.width = Math.round(FRAME_W * k * this.dpr); this.pegs.height = Math.round(FRAME_H * k * this.dpr); this.zoomed && this.zoom(true, true); this.set(this.angle);
    }
    set(angle, speed = 0) {
      this.angle = angle; const t = `rotateX(${TILT}deg) rotateZ(${angle % 360}deg)`; this.face.style.transform = this.blur.style.transform = this.glow.style.transform = t;
      this.blur.style.opacity = clamp((speed - 170) / 330, 0, .94); this.drawPegs(speed);
    }
    drawPegs(speed) {
      const c = this.pegs.getContext('2d'), im = this.pegImg, m = this.assets.wheel.peg, s = this.k * this.dpr; if (!im || !im.naturalWidth || !this.pegs.width) return;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.pegs.width, this.pegs.height); c.globalAlpha = speed > 420 ? .8 : 1;
      const list = []; for (let i = 0; i < 40; i++) { const a = rad(i * PEG - this.angle - 90); list.push([.952 * Math.cos(a), .952 * Math.sin(a), a]); }
      list.sort((p, q) => q[1] - p[1]);                                     // far pegs first
      for (const [x, y, a] of list) { const j = ((Math.round(a / rad(PEG)) % 40) + 40) % 40, [X, Y] = project(x, y, .03); c.drawImage(im, (j % 10) * m.sw, (j / 10 | 0) * m.sh, m.sw, m.sh, (X - m.sw / 2) * s, (Y - m.sh / 2 - m.dy) * s, m.sw * s, m.sh * s); }
    }
    zoom(on, now) {
      this.zoomed = on; const k = this.k, land = this.W / this.H >= 1.12, z = on ? (land ? 1.42 : 1.62) : 1, fx = this.W / 2, fy = this.top + 805 * k, ty = this.H * (land ? .60 : .56);
      this.cam.style.transition = now ? 'none' : ''; this.cam.style.transformOrigin = `${fx}px ${fy}px`; this.cam.style.transform = on ? `translate(0,${ty - fy}px) scale(${z})` : 'none';
    }
    light(slot) {
      const c = this.glow.getContext('2d'), S = this.glow.width, u = S / 2 / HALF; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S); this.glow.classList.toggle('on', slot >= 0); if (slot < 0) return;
      c.translate(S / 2, S / 2); c.fillStyle = 'rgba(6,2,24,.60)'; const a = rad(SLOT / 2), m = Math.PI / 2 + rad(slot * SLOT); c.beginPath(); c.arc(0, 0, .912 * u, m + a, m - a + Math.PI * 2); c.arc(0, 0, .16 * u, m - a + Math.PI * 2, m + a, true); c.closePath(); c.fill();
      c.shadowColor = '#ffd98a'; c.shadowBlur = 26; c.strokeStyle = '#fff3cf'; c.lineWidth = .012 * u; c.lineJoin = 'round'; c.beginPath(); c.arc(0, 0, .893 * u, m - a, m + a); c.arc(0, 0, .165 * u, m + a, m - a, true); c.closePath(); c.stroke(); c.stroke();
    }

    /* Turn so that wedge `slot` stops under the pointer, `off` degrees from its centre. */
    spin(slot, off, secs, alive) {
      const start = this.angle, want = -(slot * SLOT) + off; let travel = ((want - start) % 360 + 360) % 360; travel += 360 * (secs > 4 ? 3 : 2) + (travel < 120 ? 360 : 0);
      // Work out every peg crossing in advance, so sound, pointer and wheel can never drift apart.
      const hits = []; let next = Math.floor(start / PEG) + 1; for (let i = 1; i <= N; i++) { const a = start + travel * CURVE[i]; while (next * PEG <= a) { hits.push([i / N * secs, slope(i / N) / PEAK]); next++; } }
      const noise = this.sound && this.sound.wheel(hits); this.light(-1); this.root.classList.add('spinning');
      return new Promise(done => {
        const t0 = performance.now(); let h = -1; const step = now => {
          if (alive && !alive()) { noise && noise.stop(); this.root.classList.remove('spinning'); return; }
          const t = (now - t0) / 1000, u = Math.min(1, t / secs), speed = slope(u) * travel / secs;
          while (h + 1 < hits.length && hits[h + 1][0] <= t) h++;
          const since = h >= 0 ? t - hits[h][0] : 9, fast = clamp(speed / 420, 0, 1), flap = -(5 + 13 * fast) * Math.exp(-since / (.05 + .08 * fast)) * Math.cos(since * 38 * (1 - fast)); this.ptr.style.transform = `rotate(${(u < 1 ? flap : 0).toFixed(2)}deg)`;
          this.set(start + travel * curve(u), u < 1 ? speed : 0);
          if (u < 1) requestAnimationFrame(step); else { this.angle = ((want % 360) + 360) % 360; this.set(this.angle); this.root.classList.remove('spinning'); done(); }
        }; requestAnimationFrame(step);
      });
    }
    /* Which wedge is really under the pointer? Used to double-check every spin. */
    under() { return ((Math.round(-this.angle / SLOT) % SLOTS) + SLOTS) % SLOTS; }
  }
  window.Wheel = Wheel;
})();
