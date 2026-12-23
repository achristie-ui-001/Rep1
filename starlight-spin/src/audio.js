/* Starlight Spin: every sound is made here, live, with the Web Audio API. No recordings are used.
   The music is original to this game. */
(function () {
  'use strict';
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a);

  class Sound {
    constructor() {
      this.ctx = null; this.on = true; this.musicOn = true; this.voiceOn = true; this.level = .85; this.tune = null; this.live = new Set(); this.voices = []; this.speaking = 0;
      try { const s = window.speechSynthesis; if (s) { const f = () => { this.voices = s.getVoices() || []; this.chosen = null; }; f(); s.addEventListener ? s.addEventListener('voiceschanged', f) : s.onvoiceschanged = f; } } catch (e) { /* no voice on this device */ }
    }

    /* Browsers only allow sound after a tap, so this is called from the first button press. */
    unlock() {
      try {
        if (!this.ctx) this.build();
        if (this.ctx.state !== 'running') this.ctx.resume().catch(() => { });
      } catch (e) { this.ctx = null; }
      return !!this.ctx;
    }
    build() {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* only on newer iPhones and iPads: play even with the silent switch on */ }
      const c = this.ctx = new C(), sr = c.sampleRate;
      this.master = c.createGain(); this.master.gain.value = this.on ? this.level : 0;
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -15; comp.knee.value = 18; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .22;
      const cap = c.createDynamicsCompressor(); cap.threshold.value = -5; cap.knee.value = 2; cap.ratio.value = 20; cap.attack.value = .001; cap.release.value = .09;
      const soft = c.createWaveShaper(), curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < .8 ? a : .8 + .17 * Math.tanh((a - .8) / .17)); } soft.curve = curve;
      this.master.connect(comp); comp.connect(cap); cap.connect(soft); soft.connect(c.destination);
      this.fx = c.createGain(); this.fx.connect(this.master); this.music = c.createGain(); this.music.gain.value = this.musicOn ? .5 : 0; this.music.connect(this.master);
      // A small theatre: noise that dies away, darker as it goes.
      const n = Math.floor(sr * 2.1), ir = c.createBuffer(2, n, sr);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n, k = .55 - .47 * t; lp += k * ((Math.random() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - t, 3.2) * (i < sr * .012 ? i / (sr * .012) : 1); } }
      this.room = c.createConvolver(); this.room.buffer = ir; const wet = c.createGain(); wet.gain.value = .9; this.room.connect(wet); wet.connect(this.master);
      const nb = c.createBuffer(1, sr * 2, sr), q = nb.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1; this.noise = nb;
      this.clicks = [0, 1, 2, 3].map(k => this.makeClick(k)); this.clapBuf = [this.makeApplause(3.4, 210), this.makeApplause(3.4, 70)];
    }
    makeClick(k) {
      const sr = this.ctx.sampleRate, n = Math.floor(sr * .055), b = this.ctx.createBuffer(1, n, sr), d = b.getChannelData(0), f1 = 2350 + k * 90, f2 = 1010 + k * 34, f3 = 430 + k * 12;
      for (let i = 0; i < n; i++) { const t = i / sr; d[i] = (Math.random() * 2 - 1) * Math.exp(-t / .0011) * .75 + Math.sin(6.2832 * f1 * t) * Math.exp(-t / .0042) * .42 + Math.sin(6.2832 * f2 * t) * Math.exp(-t / .0095) * .5 + Math.sin(6.2832 * f3 * t) * Math.exp(-t / .014) * .3; }
      return b;
    }
    makeApplause(secs, rate) {
      const sr = this.ctx.sampleRate, n = Math.floor(sr * secs), b = this.ctx.createBuffer(2, n, sr), L = b.getChannelData(0), R = b.getChannelData(1), people = Math.max(10, rate / 5);
      for (let p = 0; p < people; p++) {
        const f = rnd(780, 2100), pan = Math.random(), g = rnd(.10, .32), beat = rnd(.17, .27), w = 6.2832 * f / sr, r = Math.exp(-1 / (sr * rnd(.0022, .0052)));
        for (let t = rnd(0, beat); t < secs - .06; t += beat * rnd(.86, 1.16)) {
          const s = Math.floor(t * sr), len = Math.min(n - s, Math.floor(sr * .045)); let y1 = 0, y2 = 0; const a1 = 2 * r * Math.cos(w), a2 = -r * r, gg = g * rnd(.7, 1.1);
          for (let i = 0; i < len; i++) { const x = i < sr * .004 ? (Math.random() * 2 - 1) : (Math.random() * 2 - 1) * .10 * Math.exp(-i / (sr * .008)), y = x + a1 * y1 + a2 * y2; y2 = y1; y1 = y; const v = y * gg * .33; L[s + i] += v * (1 - pan * .8); R[s + i] += v * (.2 + pan * .8); }
        }
      }
      return b;
    }

    /* ---- building blocks ---- */
    get t() { return this.ctx.currentTime; }
    track(node, end) { this.live.add(node); node.onended = () => this.live.delete(node); if (end) node.stop(end); return node; }
    gain(v, to) { const g = this.ctx.createGain(); g.gain.value = v; g.connect(to); return g; }
    env(at, peak, attack, decay, to, wet = 0) {
      const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(peak, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + attack + decay); g.connect(to || this.fx);
      if (wet) { const w = this.gain(wet, this.room); g.connect(w); } return g;
    }
    osc(type, f, at, end, to, glide) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at); if (glide) for (const [t, v] of glide) o.frequency.exponentialRampToValueAtTime(Math.max(1, v), at + t); o.connect(to); o.start(at); return this.track(o, end); }
    hiss(at, dur, type, f, q, to, sweep) { const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true; const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, at); b.Q.value = q; if (sweep) for (const [t, v] of sweep) b.frequency.exponentialRampToValueAtTime(v, at + t); s.connect(b); b.connect(to); s.start(at, Math.random()); return this.track(s, at + dur); }
    buf(b, at, g, rate = 1, to, wet = 0) { const s = this.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; const v = this.gain(g, to || this.fx); s.connect(v); if (wet) v.connect(this.gain(wet, this.room)); s.start(at); return this.track(s); }
    play(fn) { if (!this.ctx || !this.on) return; try { return fn(this.t + .004); } catch (e) { /* a missed sound must never stop the game */ } }
    hush() { for (const n of this.live) { try { n.stop(); } catch (e) { /* already over */ } } this.live.clear(); this.shutUp(); }

    /* ---- game sounds ---- */
    chime(at, f, g = .2, long = 1, wet = .5) { for (const [r, a, d] of [[1, 1, 1.15], [2.005, .42, .75], [3.01, .16, .42], [4.23, .10, .22], [6.8, .05, .09]]) this.osc('sine', f * r, at, at + d * long + .1, this.env(at, g * a, .002, d * long, null, wet)); }
    ding(i = 0) { this.play(t => { const s = [84, 86, 88, 91, 93, 96, 98, 100], m = s[Math.min(i, s.length - 1)]; this.chime(t, mtof(m), .38, 1.25, .5); this.chime(t + .012, mtof(m - 12), .10, .9, .3); this.buf(this.clicks[1], t, .10, 1.5); }); }
    turn() { this.play(t => { this.hiss(t, .16, 'bandpass', 900, 1.1, this.env(t, .50, .02, .13), [[.12, 3200]]); this.osc('sine', 330, t, t + .12, this.env(t, .30, .003, .1), [[.08, 520]]); }); }
    tap() { this.play(t => { this.buf(this.clicks[1], t, .24, 1.25); this.osc('sine', 740, t, t + .09, this.env(t, .09, .002, .07)); }); }
    type() { this.play(t => { this.buf(this.clicks[3], t, .36, rnd(.95, 1.1)); }); }
    /* Peg clicks, planned ahead so that they line up exactly with the turning wheel. */
    wheel(times) { return this.play(t => { const all = times.map(([dt, speed], i) => this.buf(this.clicks[i & 3], t + dt, .30 + .30 * Math.max(0, 1 - speed), .92 + speed * .22 + rnd(-.02, .02), null, .10)); const w = this.hiss(t, times.length ? times[times.length - 1][0] : 1, 'bandpass', 420, .7, this.env(t, .06, .4, Math.max(1, (times.length ? times[times.length - 1][0] : 2) - .8)), [[.5, 900], [3, 160]]); all.push(w); return { stop: () => all.forEach(n => { try { n.stop(); } catch (e) { /* done */ } }) }; }); }
    brass(at, m, dur, g = .1, bright = 2600) { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .8; f.frequency.setValueAtTime(420, at); f.frequency.linearRampToValueAtTime(bright, at + .05); f.frequency.exponentialRampToValueAtTime(700, at + dur + .1); const e = this.ctx.createGain(); e.gain.setValueAtTime(.0001, at); e.gain.linearRampToValueAtTime(g, at + .03); e.gain.setValueAtTime(g * .85, at + Math.max(.04, dur - .05)); e.gain.exponentialRampToValueAtTime(.0001, at + dur + .16); f.connect(e); e.connect(this.fx); e.connect(this.gain(.35, this.room)); for (const d of [-7, 0, 7]) { const o = this.osc('sawtooth', mtof(m), at, at + dur + .2, f); o.detune.value = d; } }
    wrong() { this.play(t => { this.brass(t, 55, .20, .10, 900); this.brass(t, 58, .20, .07, 900); this.brass(t + .24, 50, .42, .11, 800); this.brass(t + .24, 53, .42, .07, 800); }); }
    eclipse() { this.play(t => { for (const [d, m] of [[0, 62], [.3, 61], [.6, 60]]) { this.brass(t + d, m, .24, .08, 1100); this.brass(t + d, m - 8, .24, .06, 900); } this.brass(t + .92, 59, .8, .09, 1000); this.brass(t + .92, 50, .8, .07, 800); this.aww(t + .5, .7); }); }
    blackHole() { this.play(t => { this.hiss(t, 2.4, 'bandpass', 2600, 1.4, this.env(t, .42, .25, 2, null, .4), [[2.1, 70]]); this.osc('sine', 420, t, t + 2.4, this.env(t, .30, .05, 2.2), [[2, 28]]); this.osc('sawtooth', 210, t, t + 2.1, this.env(t, .07, .05, 1.9, null, .4), [[1.8, 24]]); this.osc('sine', 46, t + 1.6, t + 2.9, this.env(t + 1.6, .45, .02, 1.1)); this.aww(t + 1.0, 1); }); }
    voicePad(at, dur, notes, vowel, g, bend) { const mix = this.ctx.createGain(), out = this.ctx.createGain(); out.gain.setValueAtTime(.0001, at); out.gain.linearRampToValueAtTime(g, at + .16); out.gain.linearRampToValueAtTime(g * .8, at + dur * .55); out.gain.exponentialRampToValueAtTime(.0001, at + dur); for (const [f, q, a] of vowel) { const b = this.ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; mix.connect(b); b.connect(this.gain(a, out)); } out.connect(this.fx); out.connect(this.gain(.6, this.room)); for (const m of notes) for (let k = 0; k < 2; k++) { const f = mtof(m + rnd(-.35, .35)), s = at + rnd(0, .1); this.osc('sawtooth', f, s, at + dur + .05, this.gain(.12, mix), [[dur * .25, f * bend[0]], [dur * .9, f * bend[1]]]); } this.hiss(at, dur, 'bandpass', 900, .8, this.gain(.05, mix)); }
    aww(at, k = 1) { this.voicePad(at, 1.25, [50, 53, 57, 60, 62, 65], [[700, 5, 1], [1100, 7, .55], [2500, 8, .12]], .42 * k, [1.03, .80]); }
    ooh() { this.play(t => this.voicePad(t, 1.0, [53, 57, 60, 64, 67], [[380, 5, 1], [860, 8, .35], [2300, 9, .08]], 1.15, [1.06, 1.18])); }
    clap(size = 1, secs = 2.6) { this.play(t => { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.clapBuf[size > .6 ? 0 : 1]; s.loop = true; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.27 * size, t + .16); g.gain.setValueAtTime(.27 * size, t + secs * .55); g.gain.exponentialRampToValueAtTime(.001, t + secs); s.connect(g); g.connect(this.fx); g.connect(this.gain(.35, this.room)); s.start(t, rnd(0, 1.5)); this.track(s, t + secs + .05); if (size > .8) { for (let i = 0; i < 5; i++) { const a = t + rnd(.05, .7), m = rnd(65, 76); this.voicePad(a, rnd(.5, .95), [m], [[620, 4, 1], [1250, 6, .5], [2700, 8, .14]], .20, [1.25, .92]); } const w = t + rnd(.2, .6); this.osc('sine', 1650, w, w + .55, this.env(w, .035, .04, .45, null, .4), [[.12, 2500], [.26, 1900], [.45, 2900]]); } }); }
    count(n = 6) { this.play(t => { for (let i = 0; i < n; i++) this.chime(t + i * .055, mtof(88 + (i % 3) * 2 + (i > n / 2 ? 3 : 0)), .13, .25, .15); }); }
    sparkle() { this.play(t => { [79, 84, 88, 91, 96, 100, 103].forEach((m, i) => this.chime(t + i * .07, mtof(m), .11, .9, .6)); }); }
    prize() { this.play(t => { [72, 76, 79, 84].forEach((m, i) => this.brass(t + i * .1, m, i === 3 ? .5 : .1, .08, 3200)); [84, 88, 91, 96, 100].forEach((m, i) => this.chime(t + .3 + i * .06, mtof(m), .12, 1, .6)); }); }
    whoosh(up = true) { this.play(t => { this.hiss(t, .6, 'bandpass', up ? 300 : 2400, .9, this.env(t, .55, .18, .38, null, .2), [[.45, up ? 2800 : 260]]); }); }
    shimmer() { this.play(t => { for (let i = 0; i < 9; i++) this.chime(t + i * .05 + rnd(0, .02), mtof(rnd(84, 104) | 0), .075, .8, .8); }); }
    buzzIn() { this.play(t => { this.brass(t, 72, .1, .22, 3600); this.brass(t + .1, 79, .26, .22, 3600); }); }
    /* The big final round bell: three strikes of a heavy brass bell. */
    strike(at, g = .5, f = 523) { for (const [r, a, d] of [[.5, .5, 4.2], [1, 1, 3.4], [1.19, .55, 2.4], [1.5, .4, 2], [2, .62, 1.8], [2.52, .32, 1.1], [3.01, .26, .8], [4.1, .2, .5], [5.4, .13, .28], [6.8, .08, .14]]) { const o = this.osc('sine', f * r, at, at + d + .1, this.env(at, g * a * .30, .002, d, null, .45)); o.detune.value = rnd(-4, 4); } this.buf(this.clicks[2], at, .5, .6); }
    bell(times = 3) { this.play(t => { for (let i = 0; i < times; i++) this.strike(t + i * .46, .62); }); }
    clock(k, hurry) { this.play(t => { this.buf(this.clicks[k & 1 ? 0 : 3], t, hurry ? .52 : .30, k & 1 ? .78 : .92, null, .2); if (hurry) this.osc('sine', 62, t, t + .2, this.env(t, .32, .004, .17)); }); }
    timeUp() { this.play(t => { this.strike(t, .5, 392); this.brass(t + .05, 48, .5, .09, 900); }); }
    fanfare(kind) {
      this.play(t => {
        const F = { win: [[0, [67, 72, 76], .13], [.17, [67, 72, 76], .13], [.34, [69, 74, 77], .13], [.52, [71, 74, 79], .22], [.80, [72, 76, 79, 84], .95]], start: [[0, [60, 64, 67], .16], [.2, [65, 69, 72], .16], [.4, [67, 71, 74], .3], [.78, [72, 76, 79], .6]], big: [[0, [60, 67, 72], .18], [.24, [60, 67, 72], .1], [.38, [62, 69, 74], .18], [.62, [64, 71, 76], .18], [.86, [65, 72, 77], .34], [1.26, [67, 74, 79], .34], [1.68, [72, 76, 79, 84], 1.7]] }[kind];
        for (const [d, ch, len] of F) ch.forEach((m, i) => this.brass(t + d, m, len, .075 - i * .006, 3300));
        const last = F[F.length - 1][0]; this.osc('sine', 65, t + last, t + last + .8, this.env(t + last, .3, .005, .7)); this.hiss(t + last, 1.6, 'highpass', 5200, .4, this.env(t + last, .16, .004, 1.4, null, .3));
        if (kind === 'big') for (let i = 0; i < 14; i++) this.chime(t + last + i * .08, mtof([84, 88, 91, 96, 100][i % 5]), .05, .8, .6);
      });
    }
    roll(secs = 1.4) { this.play(t => { for (let x = 0; x < secs; x += .034) { const g = .10 + .34 * x / secs; this.hiss(t + x, .05, 'bandpass', 1900, .7, this.env(t + x, g, .002, .045)); this.osc('sine', 175, t + x, t + x + .06, this.env(t + x, g * .5, .002, .05)); } }); }

    /* ---- music: three original loops played by a tiny band ---- */
    setMusic(name) {
      if (this.tune === name) return; this.tune = name; clearInterval(this.timer); this.timer = null;
      if (!this.ctx || !name) return;
      const T = TUNES[name]; this.step = 0; this.next = this.t + .12;
      this.timer = setInterval(() => { if (!this.ctx || document.hidden) { if (this.ctx) this.next = Math.max(this.next, this.t + .1); return; } if (this.next < this.t - .3) this.next = this.t + .05; while (this.next < this.t + .28) { if (this.on && this.musicOn) { try { T.play(this, this.next, this.step, T); } catch (e) { /* keep playing */ } } this.next += T.beat(this.step); this.step = (this.step + 1) % T.steps; } }, 70);
    }
    bass(at, m, d, g = .22) { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; f.connect(this.env(at, g, .008, d, this.music)); this.osc('triangle', mtof(m), at, at + d + .05, f); this.osc('sine', mtof(m), at, at + d + .05, f); }
    vibe(at, m, d, g = .07) { const e = this.env(at, g, .003, d, this.music, .22); this.osc('sine', mtof(m), at, at + d + .05, e); this.osc('sine', mtof(m) * 3.99, at, at + .18, this.env(at, g * .28, .002, .14, this.music)); }
    keys(at, ch, d, g = .028) { for (const m of ch) { const e = this.env(at, g, .006, d, this.music, .12); this.osc('triangle', mtof(m), at, at + d + .05, e); this.osc('sine', mtof(m) * 2, at, at + d * .5 + .05, this.env(at, g * .4, .004, d * .5, this.music)); } }
    brush(at, g, len = .05, f = 6500) { this.hiss(at, len + .02, 'highpass', f, .5, this.env(at, g, .003, len, this.music)); }
    kick(at, g = .2) { this.osc('sine', 120, at, at + .18, this.env(at, g, .003, .15, this.music), [[.09, 45]]); }
    duck(on) { if (!this.ctx) return; const g = this.music.gain, v = this.musicOn ? (on ? .17 : .5) : 0; g.cancelScheduledValues(this.t); g.setTargetAtTime(v, this.t, on ? .08 : .4); }

    /* ---- settings ---- */
    setOn(v) { this.on = v; if (this.ctx) this.master.gain.setTargetAtTime(v ? this.level : 0, this.t, .03); if (!v) this.shutUp(); }
    setMusicOn(v) { this.musicOn = v; this.duck(false); }

    /* ---- the host's voice (uses the device's own speech, when it has one) ---- */
    say(text, who = 'stella') {
      if (!this.on || !this.voiceOn || !text) return;
      try {
        const S = window.speechSynthesis; if (!S || !window.SpeechSynthesisUtterance) return;
        S.cancel(); const u = new SpeechSynthesisUtterance(text);
        if (!this.chosen) { const en = this.voices.filter(v => /^en([-_]|$)/i.test(v.lang)), us = en.filter(v => /us/i.test(v.lang)); const like = [/ava/i, /samantha/i, /allison/i, /aria/i, /jenny/i, /zoe/i, /google us english/i, /susan/i, /zira/i, /female/i, /karen/i, /serena/i]; for (const r of like) { this.chosen = us.find(v => r.test(v.name)) || en.find(v => r.test(v.name)); if (this.chosen) break; } this.chosen = this.chosen || us[0] || en[0] || null; }
        if (this.chosen) { u.voice = this.chosen; u.lang = this.chosen.lang; } else u.lang = 'en-US';
        const V = { stella: [1.12, 1.04], blip: [1.75, 1.18], luna: [1.45, .98], tock: [.55, .92] }[who] || [1, 1]; u.pitch = V[0]; u.rate = V[1]; u.volume = .95;
        const id = ++this.speaking; u.onstart = () => this.duck(true); u.onend = u.onerror = () => { if (id === this.speaking) this.duck(false); };
        S.speak(u);
      } catch (e) { /* speech is a bonus */ }
    }
    shutUp() { try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* fine */ } this.duck(false); }
  }

  const swing = b => s => (s & 1 ? .36 : .64) * b * 1;           // long-short pairs: two steps to a beat
  const C6 = [60, 64, 67, 69], A7 = [61, 64, 67, 69], Dm = [60, 62, 65, 69], G7 = [59, 62, 65, 69], F6 = [60, 62, 65, 69], Fd = [60, 63, 66, 69], D7 = [60, 62, 66, 69];
  const TUNES = {
    title: {
      steps: 128, beat: swing(.476),
      chords: [[C6, 48], [A7, 45], [Dm, 50], [G7, 43], [C6, 48], [A7, 45], [Dm, 50], [C6, 48], [F6, 53], [Fd, 54], [C6, 55], [A7, 45], [D7, 50], [G7, 43], [C6, 48], [G7, 43]],
      // bar: [step within the bar, note, length in beats]
      tune: [[[0, 67, .6], [1, 72, .4], [2, 76, 1], [4, 74, .6], [5, 76, .4], [6, 79, 1]], [[0, 76, .6], [1, 73, .4], [2, 76, 1], [5, 81, .4], [6, 79, 1]], [[0, 77, .6], [1, 74, .4], [2, 77, 1], [4, 81, .6], [5, 79, .4], [6, 77, 1]], [[0, 79, 1.5], [4, 74, .6], [5, 71, .4], [6, 74, 1]],
      [[0, 72, .6], [1, 76, .4], [2, 79, 1], [4, 76, .6], [5, 79, .4], [6, 84, 1]], [[0, 81, .6], [1, 79, .4], [2, 76, 1], [5, 73, .4], [6, 76, 1]], [[0, 77, .6], [1, 81, .4], [2, 84, 1], [4, 83, .6], [5, 79, .4], [6, 74, 1]], [[0, 76, .6], [1, 74, .4], [2, 72, 2]],
      [[0, 81, 1], [2, 77, .6], [3, 81, .4], [4, 84, 1.6]], [[0, 81, 1], [2, 78, .6], [3, 81, .4], [4, 84, 1.6]], [[0, 79, 1], [2, 76, .6], [3, 79, .4], [4, 84, 1], [6, 88, 1]], [[0, 85, 1.5], [4, 81, .6], [5, 79, .4], [6, 76, 1]],
      [[0, 78, .6], [1, 81, .4], [2, 84, 1], [4, 81, .6], [5, 78, .4], [6, 74, 1]], [[0, 79, .6], [1, 83, .4], [2, 86, 1], [4, 83, .6], [5, 79, .4], [6, 77, 1]], [[0, 76, .6], [1, 79, .4], [2, 84, 2.4]], [[5, 71, .4], [6, 74, .6], [7, 77, .4]]],
      play(S, at, step, T) {
        const bar = step >> 3, k = step & 7, [ch, root] = T.chords[bar], next = T.chords[(bar + 1) & 15][1];
        if (!(k & 1)) S.bass(at, k === 0 ? root - 12 : k === 2 ? ch[1] - 24 : k === 4 ? root - 5 : next - 13, .34, .24);
        if (k === 3 || k === 6 && bar & 1) S.keys(at, ch, .22, .034);
        S.brush(at, k & 1 ? .035 : .055, k === 2 || k === 6 ? .11 : .04); if (k === 2 || k === 6) S.brush(at, .05, .07, 2600); if (k === 0) S.kick(at, .17);
        for (const [s, m, d] of T.tune[bar]) if (s === k) { S.vibe(at, m, d * .55 + .45, .085); if (bar > 7) S.vibe(at, m - 12, d * .5 + .3, .035); }
      }
    },
    play: {
      steps: 64, beat: swing(.545),
      chords: [[[60, 64, 67, 71], 41], [[60, 62, 65, 69], 43], [[59, 62, 64, 67], 40], [[61, 64, 67, 69], 45], [[60, 65, 69, 72], 38], [[59, 65, 69, 71], 43], [[59, 64, 67, 72], 48], [[60, 63, 66, 69], 46]],
      play(S, at, step, T) {
        const bar = step >> 3, k = step & 7, [ch, root] = T.chords[bar];
        if (k === 0 || k === 5) S.bass(at, k ? root + 7 - (root > 43 ? 12 : 0) : root - (root > 47 ? 12 : 0), k ? .3 : .6, .17);
        if (k === 3 || (k === 6 && bar % 3 === 1)) S.keys(at, ch, .34, .019);
        if (!(k & 1)) S.brush(at, k === 2 || k === 6 ? .034 : .018, k === 2 || k === 6 ? .09 : .03);
        if (bar % 4 === 3 && (k === 4 || k === 5 || k === 6)) S.vibe(at, ch[k - 3] + 12, .8, .024);
      }
    },
    finale: {
      steps: 64, beat: () => .27,
      play(S, at, step) {
        const bar = step >> 3, k = step & 7, up = [0, 0, 1, 1, 3, 3, 4, 5][bar], root = 45 + up;
        if (k === 0 || k === 3 || k === 6) S.bass(at, root - 12, .3, .25); if (k === 0 || k === 4) S.kick(at, .2);
        S.vibe(at, root + [12, 19, 15, 24, 19, 15, 27, 19][k] + 12, .32, .030); S.brush(at, k & 1 ? .03 : .015, .03, 8000); if (k === 4) S.brush(at, .05, .09, 2400);
        if (k === 0) S.keys(at, [root + 12, root + 15, root + 19], 1.6, .016);
      }
    }
  };
  window.Sound = Sound;
})();
