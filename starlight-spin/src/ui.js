/* Starlight Spin: everything the players see and touch. The engine asks for things
   ("spin", "pick a letter", "solve") and these methods show them and wait for an answer. */
(function () {
  'use strict';
  const S = window.SPIN, A = window.Assets, $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.random() * a.length | 0];
  const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const COLORS = ['coral', 'teal', 'violet'], HEX = ['#ff7357', '#22bdbb', '#9d74ff'], BUZZ = ['ruby', 'emerald', 'violet'];
  const cash = n => '$' + Math.round(n).toLocaleString('en-US');
  const many = (n, L) => n === 1 ? `one ${L}` : `${WORDS[n] || n} ${L}s`;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function el(tag, props, ...kids) { const e = document.createElement(tag); for (const k in props || {}) { const v = props[k]; if (k === 'class') e.className = v; else if (k === 'on') for (const n in v) e.addEventListener(n, v[n]); else if (k === 'text') e.textContent = v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); } for (const c of kids.flat()) if (c != null) e.append(c); return e; }
  const ICON = {
    on: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.6L12 18.5v-13L7.600 9.500z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/></svg>',
    off: '<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.600L12 18.500v-13L7.600 9.500z"/><path d="m15.500 9.500 5 5m0-5-5 5"/></svg>',
    menu: '<svg viewBox="0 0 24 24"><path d="M5 7h14M5 12h14M5 17h14"/></svg>'
  };

  /* One clock for every pause and countdown, so the whole show can be paused or cancelled at once. */
  class Clock {
    constructor() { this.jobs = new Set(); this.last = performance.now(); this.paused = 0; setInterval(() => this.tick(), 30); }
    tick() { const n = performance.now(), d = Math.min(1200, n - this.last); this.last = n; if (this.paused || document.hidden) return; for (const j of [...this.jobs]) { if (!this.jobs.has(j)) continue; j.left -= d; if (j.step) j.step(Math.max(0, j.left)); if (j.left <= 0) { this.jobs.delete(j); j.done(); } } }
    add(ms, done, step) { const j = { left: ms, done, step }; this.jobs.add(j); return j; }
    drop(j) { this.jobs.delete(j); }
    clear() { this.jobs.clear(); }
  }

  class UI {
    constructor(sound, opts) {
      this.snd = sound; this.opts = opts; this.app = $('app'); this.clock = new Clock(); this.sid = 0; this.skips = new Set(); this.pace = 1; this.keyTo = null; this.s = null;
      this.board = new Board($('board'), A); this.host = new Host($('host'), A); this.wheel = new Wheel($('wheel'), A, sound); this.fx = new FX($('fx'));
      this.buildPods(); this.buildTray(); this.sky('sunset', true);
      $('muteBtn').addEventListener('click', () => { opts.set('sound', !opts.sound); this.icons(); }); $('menuBtn').innerHTML = ICON.menu; $('menuBtn').addEventListener('click', () => this.menu()); this.icons();
      addEventListener('resize', () => this.layout()); addEventListener('orientationchange', () => setTimeout(() => this.layout(), 250)); if (window.visualViewport) visualViewport.addEventListener('resize', () => this.layout());
      addEventListener('keydown', e => this.key(e));
      this.app.addEventListener('pointerdown', e => { if (!e.target.closest('button,input,textarea,.panel,.slot')) this.skip(); });
      this.board.tiles.forEach(k => k.t.addEventListener('pointerdown', () => { if (this.board.slots) this.board.goTo(k.t); }));
      this.layout();
    }
    icons() { $('muteBtn').innerHTML = this.opts.sound ? ICON.on : ICON.off; $('muteBtn').setAttribute('aria-pressed', String(!this.opts.sound)); }

    /* ================= waiting ================= */
    wait(ms, canSkip = true) { return new Promise(r => { let job; const done = () => { this.clock.drop(job); this.skips.delete(done); r(); }; job = this.clock.add(ms * this.pace * (this.robotTurn ? .8 : 1), done); if (canSkip) this.skips.add(done); }); }
    get robotTurn() { const s = this.s; return !!(s && s.phase === 'round' && s.p[s.turn].bot); }
    skip() { for (const f of [...this.skips]) f(); }
    /* Forget the game in progress: nothing that was waiting will ever continue. */
    cancel() { this.sid++; this.clock.clear(); this.clock.paused = 0; this.skips.clear(); this.keyTo = null; this.snd.hush(); this.snd.setMusic(null); this.host.clap(false); this.board.stopTyping(); this.fx.clear(); this.acts([]); this.trayOff(); this.closeDialog(); $('clock').hidden = true; $('card').classList.remove('on'); $('banner').classList.remove('on'); this.app.classList.remove('wheeling', 'hole', 'dark', 'party', 'play', 'hosted'); }

    /* ================= layout ================= */
    layout() {
      const W = this.app.clientWidth, H = this.app.clientHeight; if (!W || !H) return;
      const cs = getComputedStyle(this.app), px = v => { const p = el('div', { style: `position:absolute;visibility:hidden;width:var(${v})` }); this.app.append(p); const n = p.offsetWidth; p.remove(); return n; };
      const sa = { t: px('--sat'), r: px('--sar'), b: px('--sab'), l: px('--sal') }, land = W / H >= 1.12, ratio = A.board.ratio, st = this.app.style, box = (id, x, y, w, h) => Object.assign($(id).style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h == null ? '' : h + 'px' });
      this.app.dataset.mode = land ? 'land' : 'port'; this.land = land; void cs; let bw, bx, by, cols, kw, kh;
      const g = clamp(Math.min(W, H) * .012, 5, 13), kg = clamp(Math.min(W, H) * .007, 3, 8);
      if (land) {
        const pad = clamp(W * .012, 8, 24), L = pad + sa.l, Rr = pad + sa.r, bar = clamp(H * .07, 44, 60), ph = clamp(H * .062, 26, 56), bot = clamp(H * .016, 6, 18) + sa.b, top0 = sa.t + clamp(H * .022, 7, 22), room = W - L - Rr - pad;
        const size = (w, m = 1.12) => { const a = (w - 12 * kg) / 13, b = Math.min(a * m, H * .115); return [a, b, top0 + w / ratio + ph * .80 + 2 * b + kg + g * 1.7 + bot]; };
        bw = room * .665; while (size(bw)[2] > H && bw > 230) bw -= 2; let rc = room - bw, extra = 0; if (rc > bw * .66) { extra = (rc - bw * .66) / 2; rc = bw * .66; }
        let m = 1.12; while (size(bw, m + .02)[2] < H - H * .02 && m < 1.34) m += .02; cols = 13;[kw, kh] = size(bw, m); const slack = H - size(bw, m)[2]; by = top0 + slack * .45; bx = L + extra; const trayY = by + bw / ratio + ph * .80 + g * 1.7, bottom = trayY + 2 * kh + kg, rx = bx + bw + pad;
        $('bar').style.left = rx + 'px'; box('plate', bx + bw * .15, by + bw / ratio - ph * .20, bw * .70, ph); box('tray', bx, trayY, bw, 2 * kh + kg);
        const a1 = clamp(H * .118, 46, 100), a2 = clamp(H * .084, 40, 68), actH = a1 + a2 + g, podW = (rc - 2 * g) / 3, podh = Math.min(podW * .66, H * .175), podY = bottom - actH - g * 1.6 - podh, sh = clamp(H * .125, 50, 118), sayY = podY - podh * .20 - g - sh;
        box('acts', rx, bottom - actH, rc, actH); box('pods', rx, podY, rc, podh); box('say', rx, sayY, rc, sh);
        for (const [k, v] of Object.entries({ '--ph': ph, '--a1': a1, '--a2': a2, '--podh': podh, '--sh': sh, '--bar': bar })) st.setProperty(k, v + 'px');
        const hTop = sa.t + bar * .62, hh = clamp((podY + podh * .3 - hTop) / .80, 150, H * .92); this.host.size(hh); this.host.home(rx + rc * .52, hTop);
        this.titleSpot = { x: W * .79, y: H * .985 - H * .90 * .965, h: H * .90 };
      } else {
        const pad = clamp(W * .016, 6, 18), bar = clamp(H * .06, 44, 62), ph = clamp(W * .078, 30, 58), bot = clamp(H * .010, 6, 16) + sa.b; bw = Math.min(W - 2 * pad, H * .37 * ratio); bx = (W - bw) / 2; by = sa.t + bar * .88; cols = W < 640 ? 9 : 13; const rows = cols === 9 ? 3 : 2;
        kw = Math.min((W - 2 * pad - (cols - 1) * kg) / cols, 84); kh = Math.min(kw * 1.12, H * (rows === 3 ? .066 : .062)); const a1 = clamp(H * .070, 46, 92), a2 = clamp(H * .054, 42, 66), actH = a1 + a2 + g, tray = rows * kh + (rows - 1) * kg, actY = H - bot - actH, trayY = actY - g * 1.2 - tray, podW = (W - 2 * pad - 2 * g) / 3, podh = Math.min(podW * .66, H * .125), podY = trayY - g * 1.3 - podh;
        $('bar').style.left = ''; box('plate', bx + bw * .08, by + bw / ratio - ph * .16, bw * .84, ph); box('tray', pad, trayY, W - 2 * pad, tray); box('acts', pad, actY, W - 2 * pad, actH); box('pods', pad, podY, W - 2 * pad, podh);
        const bandTop = by + bw / ratio + ph * .84 + g * .6, bandBot = podY - podh * .20 - g * .5, band = Math.max(60, bandBot - bandTop), sh = clamp(band * .72, 58, 150), hh = clamp(band / .60, 150, H * .55);
        box('say', pad, bandTop + (band - sh) * .5, W * .62 - pad, sh); for (const [k, v] of Object.entries({ '--ph': ph, '--a1': a1, '--a2': a2, '--podh': podh, '--sh': sh, '--bar': bar })) st.setProperty(k, v + 'px');
        this.host.size(hh); this.host.home(W * .815, bandTop - hh * .035); const lw = Math.min(W * .92, W <= 620 ? 520 : Math.min(H * .96, 760, W * .56 > 0 ? W * .74 : 760)), top = H * .045 + sa.t + lw * .625 + 34; this.titleSpot = { x: W * .53, y: top, h: (H - top) / .955 };
      }
      box('cam', bx, by, bw, bw / ratio); for (const [k, v] of Object.entries({ '--bh': bw / ratio, '--mx': bx + bw / 2, '--my': by + bw / ratio * .52, '--g': g, '--kg': kg, '--kw': kw, '--kh': kh })) st.setProperty(k, v + 'px');
      if (this.cols !== cols) { this.cols = cols; $('tray').style.gridTemplateColumns = `repeat(${cols},var(--kw))`; }
      this.wheel.layout(W, H, devicePixelRatio); this.fx.layout(W, H, devicePixelRatio); this.fit(); this.fitSay(); if (this.s) this.s.p.forEach((p, i) => { this.fitName(this.pods[i], p.name); this.total(i); }); if (this.app.dataset.scene === 'title') this.hostTitle();
    }
    hostTitle() { const t = this.titleSpot; this.host.size(t.h); this.host.go(t.x, t.y, 0); }
    shot(name) { this.app.dataset.shot = name; }
    sky(name, now) { if (this.skyName === name) return; this.skyName = name; const a = $('skyA'), b = $('skyB'), next = a.classList.contains('on') ? b : a, old = next === a ? b : a; next.src = A.url('stage_' + name); A.ready('stage_' + name).then(() => { if (this.skyName !== name) return; next.classList.add('on'); old.classList.remove('on'); }); this.wheel.bg.src = next.src; void now; }

    /* ================= podiums, letters, buttons ================= */
    buildPods() { this.pods = [0, 1, 2].map(i => { const p = el('div', { class: 'pod' }, el('img', { class: 'art', src: A.url('ui_pod_' + COLORS[i]), alt: '' }), el('div', { class: 'cash' }), el('div', { class: 'ava' }, el('img', { alt: '' })), el('div', { class: 'nm' }), el('div', { class: 'tot' }), el('div', { class: 'bits' })); p.style.setProperty('--c', HEX[i]); $('pods').append(p); return p; }); }
    face(i, mood = 'neutral') { const p = this.s.p[i]; return p.bot ? A.url(`bot_${p.bot}_${mood}`) : this.pic(p.avatar); }
    pic(a) { return /^data:/.test(a || '') ? a : A.url('av_' + (A.avatars.includes(a) ? a : 'duck')); }
    drawPods() { this.s.p.forEach((p, i) => { const d = this.pods[i]; d.querySelector('.ava img').src = this.face(i); this.fitName(d, p.name); d.querySelector('.cash').textContent = cash(p.round); this.total(i); this.bits(i); d.classList.remove('up', 'happy', 'sad', 'bump'); }); }
    /* Long names: try smaller letters first, then just the first word (Grandma Rose becomes Grandma), then smaller still. */
    fitName(d, name) {
      const e = d.querySelector('.nm'), wide = () => e.scrollWidth > e.clientWidth + 1, first = name.split(' ')[0], clash = this.s.p.filter(p => p.name.split(' ')[0] === first).length > 1;
      const tries = [[name, false], [name, true]]; if (first !== name && first.length > 2 && !clash) tries.push([first, false], [first, true]);
      e.title = name; e.style.fontSize = '';
      for (const [text, tight] of tries) { e.textContent = text; e.classList.toggle('tight', tight); if (!wide()) return; }
      let n = parseFloat(getComputedStyle(e).fontSize); while (n > 11 && wide()) { n -= .5; e.style.fontSize = n + 'px'; }
    }
    total(i) { const p = this.s.p[i], e = this.pods[i].querySelector('.tot'), v = cash(p.bank + p.prizes.reduce((n, q) => n + q.value, 0)); e.textContent = 'Total ' + v; if (e.scrollWidth > e.clientWidth + 1) e.textContent = v; }
    bits(i) { const p = this.s.p[i], b = this.pods[i].querySelector('.bits'); b.replaceChildren(...Array.from({ length: p.comet }, () => el('img', { src: A.url('ic_comet'), alt: 'Comet Card' })), ...p.pending.map(id => el('img', { src: A.url('pr_' + id), alt: S.PRIZES[id].name }))); }
    mood(i, m, ms = 1900) { const d = this.pods[i], sid = this.sid; d.classList.remove('happy', 'sad'); void d.offsetWidth; d.classList.add(m); const im = d.querySelector('.ava img'); if (this.s.p[i].bot) im.src = this.face(i, m); setTimeout(() => { if (sid !== this.sid) return; d.classList.remove(m); if (this.s && this.s.p[i].bot) im.src = this.face(i); }, ms); }
    money(i, to) { const d = this.pods[i], e = d.querySelector('.cash'), from = +e.dataset.v || 0; e.dataset.v = to; clearInterval(d.ct); let k = 0; const N = 14; d.ct = setInterval(() => { k++; e.textContent = cash(from + (to - from) * k / N); if (k >= N) clearInterval(d.ct); }, 34); d.classList.remove('bump'); void d.offsetWidth; d.classList.add('bump'); this.bits(i); }
    up(i) { this.pods.forEach((d, k) => d.classList.toggle('up', k === i)); }

    buildTray() { this.keys = {}; for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') { const vow = S.VOWELS.includes(c), b = el('button', { class: 'key' + (vow ? ' vow' : ''), text: c, disabled: true, on: { click: () => this.onKey && this.onKey(c) } }); this.keys[c] = b; $('tray').append(b); } }
    drawTray(used) { const U = new Set(used); for (const c in this.keys) { const b = this.keys[c]; b.classList.toggle('used', U.has(c)); b.classList.remove('can', 'hot'); b.disabled = true; } }
    trayOn(ok, fn) { this.onKey = c => { if (ok(c)) fn(c); }; for (const c in this.keys) { const y = ok(c), b = this.keys[c]; b.disabled = !y; b.classList.toggle('can', y); } $('tray').classList.add('ask'); }
    trayOff() { this.onKey = null; for (const c in this.keys) { this.keys[c].disabled = true; this.keys[c].classList.remove('can'); } $('tray').classList.remove('ask'); }
    /* Buttons under the podiums: the first one fills the top row, the others share the second. */
    acts(list, prompt) {
      const rest = list.length - 1; $('acts').replaceChildren(...list.map((b, i) => { const x = el('button', { class: `btn ${b.color}${i ? '' : ' main'}${b.go ? ' go' : ''}`, id: 'act-' + b.id, disabled: !!b.off, on: { click: () => { this.snd.tap(); b.do(); } } }, el('span', { class: 'lb' }, b.text, b.sub ? el('small', { text: b.sub }) : null)); x.style.gridColumn = i ? 'span ' + 6 / rest : '1/-1'; return x; }));
      if (prompt) $('acts').prepend(el('div', { class: 'prompt', text: prompt })); this.fit();
    }
    /* Shrink any label that is wider than its button. */
    fit() { for (const e of $('acts').querySelectorAll('.lb')) { e.style.fontSize = ''; const over = e.scrollWidth / e.clientWidth; if (over > 1) e.style.fontSize = Math.max(11, parseFloat(getComputedStyle(e).fontSize) / over * .98) + 'px'; } }

    /* ================= talking ================= */
    say(text, o = {}) { const box = $('say'), who = o.bot || 'stella', i = this.s ? this.s.p.findIndex(p => p.bot === o.bot && o.bot) : -1; $('sayText').textContent = text; $('sayWho').textContent = o.bot ? S.BOTS[o.bot].name : 'Stella'; const im = $('sayPic'); im.hidden = !o.bot; if (o.bot) im.src = A.url(`bot_${o.bot}_${o.mood || 'neutral'}`); box.classList.remove('new'); this.fitSay(); box.classList.add('new'); $('live').textContent = (o.bot ? S.BOTS[o.bot].name + ': ' : '') + text; if (o.voice !== false) this.snd.say(o.voice || text, who); void i; }
    /* Long lines get slightly smaller letters, so the caption never spills out of its box. */
    fitSay() { const box = $('say'), p = box.querySelector('p'); p.style.fontSize = ''; let n = parseFloat(getComputedStyle(p).fontSize); while (n > 12.5 && p.scrollHeight > box.clientHeight - 8) { n -= .75; p.style.fontSize = n + 'px'; } }
    async banner(text, img, ms = 1200) { const b = $('banner'); b.querySelector('span').textContent = text; const im = b.querySelector('img'); im.hidden = !img; if (img) im.src = img; b.classList.add('on'); await this.wait(ms); b.classList.remove('on'); }
    async card(o) {
      const c = $('card'), words = el('div', { class: 'words' }, el('p', { text: o.over || '' }), el('h2', { text: o.title }), el('p', { text: o.sub || '' }));
      c.replaceChildren(el('img', { class: 'ph', src: A.url(o.photo), alt: '' }), el('div', { class: 'veil' }), ...(o.bell ? [el('img', { class: 'bell', src: A.url('ui_bell'), alt: '' })] : []), words, el('span', { class: 'tap', text: 'Tap to skip' })); await A.ready(o.photo); c.classList.add('on'); this.snd.whoosh(); if (o.voice) this.snd.say(o.voice);
      await this.wait(500, false); if (o.during) o.during(); await this.wait(o.ms || 2900); c.classList.remove('on'); await this.wait(420, false);
    }

    /* ================= pop-up windows ================= */
    dialog(o) {
      const d = $('dlg'); this.closeDialog(true); if (o.pause) this.clock.paused = 1; const opener = document.activeElement;
      return new Promise(res => {
        const close = v => { if (this.closeNow !== close) return; this.closeNow = null; d.classList.remove('on', 'clear'); d.replaceChildren(); this.clock.paused = 0; if (opener && opener.isConnected && opener.focus) opener.focus({ preventScroll: true }); if (v !== '__drop') res(v); };
        this.closeNow = close; const foot = el('div', { class: 'foot' }, (o.buttons || []).map(b => el('button', { class: 'btn ' + (b.color || 'violet') + (b.big ? ' big' : ''), id: b.id ? 'dlg-' + b.id : '', text: b.text, on: { click: () => { this.snd.unlock(); this.snd.tap(); if (b.do) { if (b.do() !== false && b.id !== 'stay') close(b.id); } else close(b.id); } } })));
        const p = el('div', { class: 'panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title || 'Message' }, el('div', { class: 'scroll' }, o.title ? el('h2', { class: 'center', text: o.title }) : null, o.body || null), foot); if (o.width) d.style.setProperty('--dw', o.width + 'px'); else d.style.removeProperty('--dw');
        d.classList.toggle('clear', !!o.clear); d.replaceChildren(p); d.classList.add('on'); this.esc = o.esc; const f = foot.querySelector('.big') || foot.querySelector('button'); if (f) f.focus({ preventScroll: true }); if (o.auto) { const j = this.clock.add(o.auto, () => close('auto')); void j; }
      });
    }
    closeDialog(drop) { if (this.closeNow) this.closeNow(drop ? '__drop' : '__drop'); }

    /* ================= keyboard ================= */
    key(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target, typing = t && /INPUT|TEXTAREA/.test(t.tagName);
      if (e.key === 'Escape' && this.closeNow && this.esc) { this.closeNow(this.esc); return; }
      if (typing || this.closeNow) return;
      if (this.keyTo && this.keyTo(e.key.length === 1 ? e.key.toUpperCase() : e.key, e)) { e.preventDefault(); return; }
      if ((e.key === ' ' || e.key === 'Enter') && t.tagName !== 'BUTTON') this.skip();
    }

    /* ================= the show, step by step ================= */
    enter(s) { this.s = s; this.app.dataset.scene = 'game'; this.app.classList.add('play', 'hosted'); this.drawPods(); this.drawTray([]); this.acts([]); this.layout(); this.host.pose('idle'); this.host.goHome(0); s.p.forEach((p, i) => { const e = this.pods[i].querySelector('.cash'); e.dataset.v = p.round; }); }
    tag(text) { $('roundTag').textContent = text; }
    plate(text) { $('cat').textContent = text; }
    save(s) { this.opts.save(s); }
    usedPuzzle(t) { this.opts.used(t); }

    async welcome(s) {
      this.enter(s); this.sky('sunset'); this.board.clear(); this.plate('Welcome to the show'); this.tag('Starlight Spin'); this.shot('wide'); this.snd.setMusic('title'); this.host.pose('wave'); this.snd.clap(.7, 2.4);
      this.say("Welcome to Starlight Spin! I'm Stella, and here are tonight's players."); await this.wait(2600);
      this.host.pose('present'); for (let i = 0; i < 3; i++) { this.up(i); this.mood(i, 'happy', 1100); this.snd.ding(i * 2); await this.banner(s.p[i].name, this.face(i, 'happy'), 780); await this.wait(140); }
      this.up(-1); this.host.pose('idle');
    }
    skyFor(r, n) { return n <= 1 ? 'sunset' : r >= n ? 'midnight' : ['sunset', 'twilight', 'sunset', 'twilight'][(r - 1) % 4]; }
    async roundIntro({ round, rounds, double, puzzle, wheel }) {
      const cat = PUZZLES.cats[puzzle.cat], last = double, title = last ? 'Double Round' : rounds === 1 ? 'Round One' : 'Round ' + cap(WORDS[round]); this.snd.setMusic(null); this.snd.play(() => this.snd.fanfare('start')); this.up(-1);
      const words = puzzle.rows.join(' ').split(' ').length, card = this.card({ photo: 'cat_' + cat.photo, over: title, title: cat.name, sub: last ? 'Every letter pays double!' : `${cap(WORDS[words])} word${words > 1 ? 's' : ''} to find`, voice: `${title}. The category is ${cat.name}.${last ? ' Every letter pays double!' : ''}`, ms: 2700 });
      await this.wait(620, false); this.sky(this.skyFor(round, rounds)); this.board.clear(); this.drawPods(); this.s.p.forEach((p, i) => { this.pods[i].querySelector('.cash').dataset.v = 0; }); this.drawTray([]); this.acts([]); this.tag(last ? 'Double Round' : rounds === 1 ? 'Round One' : `Round ${round} of ${rounds}`); this.plate(cat.name); this.shot('left'); this.setWheel(wheel);
      await card; this.host.pose('present'); this.board.load(puzzle.rows, [], true); this.snd.shimmer(); this.shot('wide'); this.snd.setMusic('play'); await this.wait(1100); this.host.pose('idle');
    }
    async roundResume({ round, rounds, double, puzzle, wheel, state }) { this.enter(state); this.sky(this.skyFor(round, rounds)); this.tag(double ? 'Double Round' : rounds === 1 ? 'Round One' : `Round ${round} of ${rounds}`); this.plate(PUZZLES.cats[puzzle.cat].name); this.board.load(puzzle.rows, state.used, true); this.drawTray(state.used); this.setWheel(wheel); this.shot('wide'); this.snd.setMusic('play'); this.host.pose('wave'); this.say('Welcome back! Here is where we left off.'); await this.wait(1700); this.host.pose('idle'); }
    setWheel(w) { this.wheelReady = this.wheel.build(w.map(x => Object.assign({ label: x.prize ? S.PRIZES[x.prize].short : '' }, x))); }
    wheelChanged(w) { this.setWheel(w); }

    async turnStart(i, s) { const p = s.p[i]; this.up(i); this.bits(i); this.shot(['left', 'wide', 'right'][i]); this.drawTray(s.used); this.acts([]); this.snd.tap(); const solo = s.p.filter(q => !q.bot).length === 1; await this.banner(p.bot ? `${p.name}'s turn` : solo ? 'Your turn!' : `${p.name}, you're up!`, this.face(i), p.bot ? 780 : 1050); }
    async note(k) { this.say(k === 'noConsonants' ? 'Only vowels are left now. Buy a vowel or solve!' : 'That was the last vowel. Only consonants are left.'); await this.wait(1900); }

    chooseAction(i, o) {
      const p = this.s.p[i], line = o.spin ? (o.vowel ? 'Spin, buy a vowel, or solve?' : 'Spin the wheel, or solve it if you know it!') : o.vowel ? 'Buy a vowel, or solve it!' : 'Can you solve it?'; this.say(`${p.name}, ${line[0].toLowerCase()}${line.slice(1)}`, { voice: this.said === i ? false : undefined }); this.said = i;
      return new Promise(res => {
        let nag; const go = a => { this.clock.drop(nag); this.keyTo = null; this.acts([]); res(a); }, list = [];
        if (o.pass) list.push({ id: 'solve', text: 'Solve it', color: 'emerald', go: 1, do: () => go('solve') }, { id: 'pass', text: 'Pass', color: 'violet', do: () => go('pass') });
        else { list.push({ id: 'spin', text: 'Spin', color: 'ruby', off: !o.spin, go: o.spin, do: () => go('spin') }, { id: 'vowel', text: 'Buy a vowel', sub: !o.vowLeft ? 'none left' : p.round < o.cost ? `needs ${cash(o.cost)}` : cash(o.cost), color: 'amber', off: !o.vowel, do: () => go('vowel') }, { id: 'solve', text: 'Solve', color: 'emerald', do: () => go('solve') }); }
        if (o.hint) list.push({ id: 'hint', text: 'Get a clue', color: 'sapphire', do: () => go('hint') }); else if (this.clue && this.clue.on === this.s.puzzle.text) list.push({ id: 'again', text: 'Clue again', color: 'sapphire', do: () => this.say(this.clue.text) });
        this.acts(list); this.keyTo = k => { const hit = { ' ': 'spin', Enter: 'spin', V: 'vowel', S: 'solve', H: 'hint', P: 'pass' }[k], b = hit && $('act-' + hit); if (b && !b.disabled) { if (document.activeElement && document.activeElement !== document.body && (k === ' ' || k === 'Enter') && document.activeElement.tagName === 'BUTTON') return false; b.click(); return true; } return false; };
        nag = this.clock.add(16000, () => { this.host.pose('wave'); this.say(`Take your time, ${p.name}. ${line}`, { voice: false }); setTimeout(() => this.host.now === 'wave' && this.host.pose('idle'), 2200); });
      });
    }
    pickLetter(i, kind, used, info) {
      const vowel = kind === 'vowel', set = vowel ? S.VOWELS : S.CONS, ok = c => set.includes(c) && !used.has(c), p = this.s.p[i]; this.up(i);
      this.say(vowel ? `Which vowel would you like, ${p.name}?` : `${cash(info.value)} a letter. Pick a consonant!`);
      return new Promise(res => {
        const done = c => { this.keyTo = null; this.trayOff(); this.acts([]); if (c) { this.keys[c].classList.add('hot'); this.snd.type(); } res(c); };
        this.trayOn(ok, done); this.keyTo = k => { if (k.length === 1 && ok(k)) { done(k); return true; } return false; };
        this.acts(vowel ? [{ id: 'back', text: 'Never mind', color: 'violet', do: () => done(null) }] : [], vowel ? '' : 'Tap a white letter');
      });
    }
    async botThinks(i, a) { const p = this.s.p[i]; await this.wait(520); if (a === 'pass') return a; this.say({ spin: pick(['Spinning!', 'Here I go!', 'Wheel time!', 'Round and round!']), vowel: pick(["I'll buy a vowel.", 'A vowel, please!', 'Vowel time!']), solve: pick(["I'd like to solve!", 'I think I know it!', 'Ooh! Let me solve it!']) }[a], { bot: p.bot, mood: a === 'solve' ? 'happy' : 'neutral' }); await this.wait(a === 'spin' ? 620 : 950); return a; }
    async botPicks(i, c) { const p = this.s.p[i]; await this.wait(620); this.say(pick([`I'll take ${/[AEFHILMNORSX]/.test(c) ? 'an' : 'a'} ${c}.`, `How about ${c}?`, `${c}, please!`, `Let's try ${c}.`]), { bot: p.bot }); this.keys[c].classList.add('hot'); this.snd.type(); await this.wait(780); return c; }
    async passed(i) { this.say(`${this.s.p[i].name} passes.`); await this.wait(1100); }

    /* ----- the wheel ----- */
    async spin(i, k, off, w) {
      const p = this.s.p[i], sid = this.sid; await this.wheelReady; $('wheelWho').querySelector('img').src = this.face(i); $('wheelWho').querySelector('span').textContent = p.bot ? `${p.name} is spinning` : `Go, ${p.name}!`; $('wheelSay').classList.remove('on'); this.wheel.zoom(false, true); this.wheel.light(-1); this.wheel.angle = this.s.angle || 0; this.wheel.set(this.wheel.angle);
      this.app.classList.add('wheeling'); this.snd.whoosh(); await this.wait(360, false); await this.wheel.spin(k, off, (p.bot ? 3.5 : 4.9) * (this.pace < 1 ? .72 : 1), () => sid === this.sid); if (sid !== this.sid) return new Promise(() => { });
      this.s.angle = this.wheel.angle; if (this.wheel.under() !== k) throw new Error('The wheel stopped on the wrong wedge'); this.wheel.light(k); this.wheel.zoom(true); void w; await this.wait(360, false);
    }
    wheelText(big, small) { const b = $('wheelSay'); b.querySelector('b').textContent = big; b.querySelector('span').textContent = small || ''; b.classList.add('on'); $('live').textContent = `${big}. ${small || ''}`; }
    async leaveWheel(ms = 380) { this.app.classList.remove('wheeling'); await this.wait(ms, false); $('wheelSay').classList.remove('on'); this.wheel.light(-1); this.wheel.zoom(false, true); }
    async lucky(i, v) { const all = [400, 800, 1200, 1500, 2000, 3000]; this.snd.sparkle(); this.wheelText('Lucky Star', "What's it worth?"); await this.wait(900); for (let k = 0; k < 11; k++) { this.wheelText(cash(all[k % 6]), 'Lucky Star'); this.snd.type(); await this.wait(70 + k * 13, false); } this.wheelText(cash(v), 'Lucky Star'); this.snd.prize(); this.fx.sparkle(this.app.clientWidth / 2, this.app.clientHeight * .3, 26, 1.3); await this.wait(900); }
    async landed(i, w, v, dbl) {
      const T = { nova: 'Supernova', prize: w.prize ? S.PRIZES[w.prize].name : '', comet: 'Comet Card' }[w.t]; if (w.t !== 'lucky') { this.wheelText(w.t === 'comet' ? 'Comet Card' : cash(v), w.t === 'comet' ? 'Guess right to keep it. It saves a turn!' : w.t === 'prize' ? `plus ${T}` : w.t === 'nova' ? 'Supernova!' : dbl ? 'a letter, doubled' : 'a letter'); if (w.t === 'cash') this.snd.count(4); else { this.snd.prize(); this.fx.sparkle(this.app.clientWidth / 2, this.app.clientHeight * .3, 30, 1.4); if (w.t === 'nova') this.snd.ooh(); } await this.wait(w.t === 'cash' ? 1050 : 1700); } else if (dbl) { this.wheelText(cash(v), 'Lucky Star, doubled!'); await this.wait(900); }
      await this.leaveWheel(); }
    async blackHole(i, lost) { const p = this.s.p[i]; this.wheelText('Black Hole', lost ? `There goes ${cash(lost)}!` : 'Nothing to lose. Phew!'); this.snd.blackHole(); this.say(lost ? 'Oh no, the Black Hole!' : 'The Black Hole! Lucky you had nothing to lose.'); this.mood(i, 'sad', 3200); await this.wait(1000, false); this.app.classList.add('hole'); await this.wait(1700, false); this.app.classList.remove('wheeling'); this.host.pose('oops'); await this.wait(420, false); this.app.classList.remove('hole'); $('wheelSay').classList.remove('on'); this.wheel.light(-1); this.wheel.zoom(false, true); void p; await this.wait(900); this.host.pose('idle'); }
    async eclipse(i) { this.app.classList.add('dark'); this.wheelText('Eclipse', 'Miss a turn'); this.snd.eclipse(); this.say('An eclipse! That means a missed turn.'); this.mood(i, 'sad', 2800); await this.wait(2100); await this.leaveWheel(); this.app.classList.remove('dark'); }
    async gotPrize(i, id, q) { this.snd.prize(); this.bits(i); await this.photo({ img: 'pr_' + id, title: q.name, sub: `Worth ${cash(q.value)}. ${this.s.p[i].bot ? this.s.p[i].name + ' has' : 'You have'} to win this round to keep it!`, ms: 2700 }); }
    async gotComet(i) { this.snd.sparkle(); this.bits(i); await this.photo({ img: 'ic_comet', title: 'Comet Card', sub: 'It will save the next lost turn.', ms: 2000 }); }
    async photo({ img, title, sub, ms }) { await A.ready(img); await Promise.race([this.dialog({ clear: true, width: 540, body: el('div', { class: 'center' }, el('div', { class: 'photo' }, el('img', { src: A.url(img), alt: '' })), el('h2', { text: title, style: 'margin-top:20px' }), el('p', { text: sub })) }), this.wait(ms)]); this.closeDialog(); }
    async cometSaves(i, left) { this.bits(i); this.snd.whoosh(true); this.snd.sparkle(); const a = this.pods[i].getBoundingClientRect(); this.fx.trail(0, 0, a.left + a.width / 2, a.top, .8); this.fx.sparkle(a.left + a.width / 2, a.top, 30, 1.4); this.say(`Comet Card! ${this.s.p[i].name} keeps the turn.`); void left; await this.banner('Comet Card saves the turn!', A.url('ic_comet'), 1700); }

    /* ----- letters light up, then Stella turns them ----- */
    async reveal(i, c, n, value, gain, total) {
      const p = this.s.p[i], good = pick([`Yes! ${cap(many(n, c))}.`, `There ${n > 1 ? 'are' : 'is'} ${many(n, c)}!`, `${cap(many(n, c))}! Nice.`]); this.say(good, { voice: `${n > 1 ? cap(WORDS[n] || String(n)) : 'One'} ${c}${n > 1 ? "'s" : ''}!` }); this.shot('push'); this.mood(i, 'happy');
      await this.turnLetters(c); if (value) { this.money(i, total); this.snd.count(Math.min(9, 3 + n)); await this.wait(420); } this.keys[c].classList.add('used'); this.keys[c].classList.remove('hot'); if (n >= 4) { this.snd.clap(.6, 1.6); } this.shot(pick(['wide', 'left', 'right'])); void p; void gain; await this.wait(160);
    }
    async turnLetters(c) {
      const spots = this.board.spots(c), fast = spots.length > 3; for (let k = 0; k < spots.length; k++) { this.board.light(spots[k]); this.snd.ding(k); await this.wait(fast ? 250 : 340, false); }
      const order = spots.slice().sort((a, b) => this.board.map[b].c - this.board.map[a].c || this.board.map[a].r - this.board.map[b].r);
      if (this.land) { let first = true; for (const k of order) { const at = this.board.at(k), h = this.host.reach(at, first ? 430 : fast ? 190 : 270); await this.wait(first ? 440 : fast ? 200 : 280, false); this.board.turn(k); this.snd.turn(); this.fx.trail(h.x, h.y, at.x, at.y, .16); this.fx.sparkle(at.x, at.y, 9, .8); first = false; } await this.wait(170, false); this.host.goHome(760); setTimeout(() => /touch/.test(this.host.now) && this.host.pose('idle'), 420); }
      else { this.host.pose('present'); for (const k of order) { const at = this.board.at(k), h = this.host.hand('present'); this.fx.trail(h.x, h.y, at.x, at.y, .22); await this.wait(230, false); this.board.turn(k); this.snd.turn(); this.fx.sparkle(at.x, at.y, 8, .7); } await this.wait(150, false); this.host.pose('idle'); }
    }
    async miss(i, c) { this.snd.wrong(); this.host.pose('oops'); this.mood(i, 'sad'); this.keys[c].classList.add('used'); this.keys[c].classList.remove('hot'); this.say(pick([`Sorry, there's no ${c}.`, `No ${c} this time.`, `Not a single ${c}. Bad luck!`])); await this.wait(1500); this.host.pose('idle'); }
    async hint(i, c, n, clue) { if (clue) this.clue = { text: clue + '.', on: this.s.puzzle.text }; this.host.pose('wave'); this.say(clue ? `Here's a clue: ${clue}.` : `Psst! Try ${/[AEFHILMNORSX]/.test(c) ? 'an' : 'a'} ${c}.`); this.snd.sparkle(); await this.wait(clue ? 3600 : 1500); await this.turnLetters(c); this.keys[c].classList.add('used'); void n; void i; if (clue) this.say(`${clue}.`, { voice: false }); await this.wait(300); }

    /* ----- solving ----- */
    timer(secs, onEnd) { const c = $('clock'), b = c.querySelector('b'); if (!secs) { c.hidden = true; return { stop() { } }; } c.hidden = false; c.classList.remove('hurry'); let last = secs + 1; const show = left => { const n = Math.ceil(left / 1000); c.style.setProperty('--p', left / secs / 1000); if (n !== last) { last = n; b.textContent = n; if (n <= 5 && n > 0) c.classList.add('hurry'); if (n > 0) this.snd.clock(n, n <= 5); } }; show(secs * 1000); const j = this.clock.add(secs * 1000, () => { this.snd.timeUp(); stop(); onEnd(); }, show), stop = () => { this.clock.drop(j); c.hidden = true; c.classList.remove('hurry'); }; return { stop }; }
    solveInput(i, o) {
      const p = this.s.p[i], B = this.board; this.up(i); if (o.mask) { [...o.mask].forEach((c, k) => { if (c === '_') B.hide(k); }); } B.startTyping(); this.shot('push'); const used = o.mask ? new Set() : new Set(this.s.used);
      this.say(o.finale ? 'Type the missing letters before the bell!' : `Okay ${p.name}, fill in the missing letters.`);
      return new Promise(res => {
        let clock; const finish = r => { clock.stop(); this.keyTo = null; this.trayOff(); this.acts([]); const text = B.answer(); B.stopTyping(); this.shot('wide'); if (!o.mask) this.drawTray(this.s.used); res(Object.assign({ text }, r)); };
        const submit = () => { if (!B.full) return; if (o.retry && !o.retry(B.answer())) { this.snd.wrong(); this.say('Not quite. Try again!', { voice: false }); $('cam').animate([{ transform: 'translateX(-9px)' }, { transform: 'translateX(9px)' }, { transform: 'none' }], { duration: 260 }); while (B.erase()); refresh(); return; } finish({}); };
        const type = c => { if (used.has(c)) return; if (B.type(c)) { this.snd.type(); refresh(); } }, rub = () => { if (B.erase()) { this.snd.tap(); refresh(); } };
        const refresh = () => { const b = $('act-done'); if (b) { b.disabled = !B.full; b.classList.toggle('go', B.full); } };
        const aloud = async () => { clock.stop(); const r = await this.aloud(o.puzzle.text); if (r === 'back') { clock = this.timer(o.secs, () => finish({ timeout: true })); return; } finish({ judged: r === 'yes' }); };
        this.drawTray([...used]); this.trayOn(c => !used.has(c), type); this.keyTo = k => { if (k.length === 1 && S.isLetter(k)) { type(k); return true; } if (k === 'Backspace') { rub(); return true; } if (k === 'Enter') { submit(); return true; } return false; };
        const list = [{ id: 'done', text: "That's my answer", color: 'emerald', off: true, do: submit }, { id: 'rub', text: 'Erase', color: 'violet', do: rub }]; if (o.spoken) list.push({ id: 'aloud', text: this.land && this.app.clientWidth < 900 ? 'Say it' : 'Say it out loud', color: 'sapphire', do: aloud }); if (!o.finale && !o.burst) list.push({ id: 'never', text: 'Never mind', color: 'ruby', do: () => finish({ cancel: true }) }); if (o.burst) list.push({ id: 'dunno', text: "I don't know", color: 'ruby', do: () => finish({ judged: false }) });
        this.acts(list); refresh(); clock = this.timer(o.secs, () => finish({ timeout: true }));
      });
    }
    /* For players who can't spell yet: they say it, and a grown-up decides. */
    aloud(text) { const box = el('div', { class: 'peek', text: 'Hold the button below to peek' }), hold = el('button', { class: 'btn violet', text: 'Hold to peek', style: 'margin:0 auto;display:block', id: 'peekBtn' }), show = v => { box.textContent = v ? text : 'Hold the button below to peek'; }; for (const [n, v] of [['pointerdown', 1], ['pointerup', 0], ['pointerleave', 0], ['pointercancel', 0], ['blur', 0]]) hold.addEventListener(n, () => show(v)); hold.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); show(1); } }); hold.addEventListener('keyup', () => show(0)); hold.addEventListener('contextmenu', e => e.preventDefault()); return this.dialog({ title: 'Say it out loud!', width: 520, body: el('div', { class: 'center' }, el('p', { text: 'Say the whole answer in a big voice. A grown-up can peek at the answer and be the judge.' }), box, hold), buttons: [{ id: 'yes', text: "That's it!", color: 'emerald' }, { id: 'no', text: 'Not this time', color: 'ruby' }, { id: 'back', text: 'Go back', color: 'violet' }] }); }
    async botSolves(i, said, ok) { const p = this.s.p[i]; this.up(i); this.say(`Is it... ${said}?`, { bot: p.bot, mood: 'happy', voice: `Is it, ${said.toLowerCase()}?` }); this.snd.roll(1.2); await this.wait(1900); void ok; }
    async wrongSolve(i, timeout) { this.snd.wrong(); this.host.pose('oops'); this.mood(i, 'sad'); this.say(timeout ? "Time's up! Good try." : pick(["Ooh, that's not it. Good try!", 'Not quite, but nice thinking!'])); await this.wait(1900); this.host.pose('idle'); }
    async fill(text, cls) { const left = this.board.map.map((k, n) => k && k.t.dataset.s !== 'on' ? n : -1).filter(n => n >= 0); for (const n of left) { this.board.turn(n); if (left.length < 14 || n % 2) this.snd.turn(); await this.wait(46, false); } this.board.map.forEach((k, n) => { if (k) { k.t.style.animationDelay = n * 22 + 'ms'; setTimeout(() => k.t.classList.add(cls || 'win'), 260); } }); setTimeout(() => this.board.map.forEach(k => { if (k) { k.t.classList.remove('win'); k.t.style.animationDelay = ''; } }), 2300); this.drawTray([...text].filter(S.isLetter)); }
    party(on) { this.app.classList.toggle('party', on); if (on) { this.host.clap(true); this.fx.confetti(150); const W = this.app.clientWidth, H = this.app.clientHeight; this.fx.cannon(-10, H * .8, -.95, 60); this.fx.cannon(W + 10, H * .8, -2.2, 60); } else { this.host.clap(false); this.host.pose('idle'); } }
    async solved(i, r) {
      const p = this.s.p[i], text = r.puzzle.text; this.snd.setMusic(null); await this.fill(text); this.snd.play(() => this.snd.fanfare('win')); this.snd.clap(1, 4.2); this.party(true); this.mood(i, 'happy', 5000); this.up(i); this.shot('push'); this.say(`${p.name} ${r.auto ? 'finished the puzzle' : 'solved it'}! ${cap(text.toLowerCase())}.`); this.money(i, r.gain); await this.wait(2500);
      this.s.p.forEach((q, k) => this.total(k)); const rows = el('div', { class: 'center' }, el('div', { class: 'money', text: '+' + cash(r.gain) }), el('p', { text: r.topped ? `Solving is always worth at least ${cash(r.gain)}.` : r.auto ? 'All the letters are up, so the round is over.' : 'Safely in the bank.' }), r.prizes.length ? el('div', { class: 'thumbs' }, r.prizes.map(q => el('figure', {}, el('img', { src: A.url('pr_' + q.id), alt: '' }), q.name))) : null, r.kept && r.before.some((v, k) => v && k !== i) ? el('p', { text: 'Everyone else keeps what they earned too.' }) : null, this.ranks());
      if (r.prizes.length) this.snd.prize(); await this.dialog({ title: `${p.name} wins the round!`, body: rows, buttons: [{ id: 'next', text: r.last ? 'On to the finale' : 'Next round', color: 'ruby', big: 1 }], auto: 14000, esc: 'next' }); this.party(false); this.fx.clear(); this.shot('wide');
    }
    ranks() { return el('div', { class: 'rank' }, this.s.p.map((p, k) => ({ p, k, t: p.bank + p.prizes.reduce((n, q) => n + q.value, 0) })).sort((a, b) => b.t - a.t).map(x => el('div', {}, el('img', { src: this.face(x.k), alt: '' }), el('span', { text: x.p.name }), el('b', { text: cash(x.t) })))); }

    /* ----- quick-fire Starburst round ----- */
    async burstIntro({ puzzle, who, prize, state }) {
      if (!this.app.classList.contains('play')) this.enter(state); const cat = PUZZLES.cats[puzzle.cat], tie = !prize; this.snd.setMusic(null); this.snd.play(() => this.snd.fanfare('start'));
      const card = this.card({ photo: 'cat_' + cat.photo, over: tie ? 'Tie-breaker Starburst' : 'Starburst', title: cat.name, sub: tie ? 'First to buzz in and solve plays the finale' : `First to buzz in and solve wins ${cash(prize)} and goes first`, voice: tie ? "It's a tie! First to buzz in and solve plays the finale." : `Let's warm up with a Starburst! The category is ${cat.name}. Buzz in when you know it!`, ms: 4300 }); await this.wait(620, false); this.board.clear(); this.drawTray([]); this.acts([]); this.tag(tie ? 'Tie-breaker' : 'Starburst'); this.plate(cat.name); this.shot('right'); this.up(-1); await card; this.shot('wide'); this.board.load(puzzle.rows, [], true); this.snd.shimmer(); this.snd.setMusic('finale'); this.host.pose('present');
      const people = who.filter(i => !state.p[i].bot); this.say(people.length > 1 ? 'Watch the letters. Hit your own buzzer when you know it!' : 'Watch the letters. Hit the buzzer when you know it!'); this.buzzers(people); await this.wait(1500, false); this.host.pose('idle');
    }
    buzzers(people) { const keys = people.length === 1 ? [' '] : people.length === 2 ? ['Q', 'P'] : ['Q', 'V', 'P'], hint = matchMedia('(hover:hover) and (pointer:fine)').matches; this.buzz = { keys, people }; const row = el('div', { class: 'buzz' }, people.map((i, n) => el('button', { class: 'btn ' + (people.length === 1 ? 'ruby' : BUZZ[i]), id: 'buzz-' + i, on: { pointerdown: e => { e.preventDefault(); this.onBuzz && this.onBuzz(i); }, click: () => this.onBuzz && this.onBuzz(i) } }, el('span', { class: 'lb' }, people.length === 1 ? 'Buzz in!' : this.s.p[i].name, hint ? el('small', { text: keys[n] === ' ' ? 'or press Space' : 'Key ' + keys[n] }) : null)))); $('acts').replaceChildren(row); this.fit(); }
    burstStep(k, o) {
      this.board.turn(k); this.snd.ding(k % 5); const people = o.who.filter(i => !this.s.p[i].bot); if (!document.querySelector('.buzz')) this.buzzers(people);
      return new Promise(res => { const jobs = [], end = v => { this.onBuzz = null; this.keyTo = null; jobs.forEach(j => this.clock.drop(j)); if (v < 0) return res(v); this.snd.buzzIn(); this.up(v); this.acts([]); this.banner(`${this.s.p[v].name}!`, this.face(v, 'happy'), 900).then(() => res(v)); };
        this.onBuzz = i => { if (people.includes(i)) end(i); }; this.keyTo = c => { const n = this.buzz.keys.indexOf(c); if (n >= 0 && people.includes(this.buzz.people[n])) { end(this.buzz.people[n]); return true; } return false; };
        const ms = o.ms * (this.pace < 1 ? .8 : 1) + (o.last ? 4200 : 0); if (o.bot >= 0) jobs.push(this.clock.add(ms * (.35 + Math.random() * .5), () => end(o.bot))); jobs.push(this.clock.add(ms, () => end(-1))); });
    }
    async burstWrong(i, left) { this.snd.wrong(); this.mood(i, 'sad'); this.up(-1); const more = left.length > 0; this.say(more ? `That's not it. ${left.length === 1 ? 'One player is' : 'Two players are'} still in!` : "That's not it either."); await this.wait(1500); if (more) this.buzzers(left.filter(k => !this.s.p[k].bot)); }
    async burstEnd(w, prize, puzzle) { this.onBuzz = null; this.acts([]); this.snd.setMusic(null); await this.fill(puzzle.text); if (w >= 0) { this.up(w); this.snd.play(() => this.snd.fanfare('win')); this.snd.clap(.9, 3); this.party(true); this.mood(w, 'happy', 3600); this.total(w); this.say(prize ? `${cap(puzzle.text.toLowerCase())}! ${this.s.p[w].name} wins ${cash(prize)} and goes first.` : `${this.s.p[w].name} goes through to the finale!`); await this.wait(3300); this.party(false); } else { this.say(`It was ${puzzle.text.toLowerCase()}. Nobody got it, so the wheel picks who starts.`); await this.wait(2600); } this.up(-1); this.fx.clear(); }

    /* ----- grand finale ----- */
    async finaleIntro(i, { state }) {
      if (!this.app.classList.contains('play')) this.enter(state); const p = state.p[i]; this.snd.setMusic(null); this.sky('finale'); this.up(i); this.acts([]);
      await this.card({ photo: 'pr_fireworks', bell: true, over: `${p.name}, this is for you`, title: 'The Grand Finale', sub: 'One puzzle. One big prize. One chance.', voice: `Ring the bell! ${p.name}, it's time for the grand finale!`, during: () => this.snd.bell(3), ms: 4600 }); this.board.clear(); this.drawPods(); this.up(i); this.drawTray([]); this.tag('Grand Finale'); this.plate('Pick a star'); this.shot('low'); this.snd.setMusic('finale'); this.snd.clap(.9, 2.4);
    }
    pickStar(i, n) { this.host.pose('present'); this.say('A prize is hiding inside every star. Pick one!'); const c = $('card'); return new Promise(res => { let used = false; const row = el('div', { class: 'stars' }, Array.from({ length: n }, (_, k) => { const b = el('button', { 'aria-label': 'Star ' + (k + 1), id: 'star-' + k, on: { click: async () => { if (used) return; used = true; this.keyTo = null; this.snd.sparkle(); [...row.children].forEach((x, q) => q !== k && x.classList.add('gone')); b.classList.add('won'); const r = b.getBoundingClientRect(); this.fx.sparkle(r.left + r.width / 2, r.top + r.height / 2, 40, 1.6); this.say('Your prize is sealed inside. Solve the puzzle to open it!'); await this.wait(2300); c.classList.remove('on'); await this.wait(420, false); res(k); } } }, el('img', { src: A.url('ui_star'), alt: '' }), el('b', { text: k + 1 })); b.style.animationDelay = -k * .4 + 's'; return b; })); this.keyTo = k => { const b = $('star-' + (+k - 1)); if (b) { b.click(); return true; } return false; }; c.replaceChildren(el('img', { class: 'ph', src: A.url('stage_finale'), alt: '' }), el('div', { class: 'veil' }), el('div', { style: 'position:absolute;inset:0;display:grid;align-content:center;gap:4vh;text-align:center' }, el('h2', { text: 'Pick a star', style: 'font-size:clamp(34px,8vmin,74px)' }), row, el('p', { text: 'There is a prize hiding inside every one', style: 'font-size:clamp(17px,3vmin,26px);font-weight:600' }))); c.classList.add('on'); }); }
    async finaleBoard(i, puzzle, F) { const cat = PUZZLES.cats[puzzle.cat]; this.host.pose('idle'); this.plate(cat.name); this.board.load(puzzle.rows, [], true); this.snd.shimmer(); this.shot('wide'); this.say(`The category is ${cat.name}. You get the letters S, T, A and R for free.`); void F; void i; await this.wait(3000); }
    async finaleReveal(list, free) { let any = false; for (const c of list) { this.keys[c].classList.add('used'); if (this.board.spots(c).length) { any = true; await this.turnLetters(c); await this.wait(180); } else { this.snd.type(); await this.wait(260); } } this.say(any ? (free ? 'Good start!' : 'There they go!') : 'Ooh, none of those. You can still do it!'); await this.wait(900); }
    pickFinaleLetters(i, F, used) {
      const got = [], conv = () => got.filter(c => S.CONS.includes(c)).length, vowv = () => got.filter(c => S.VOWELS.includes(c)).length, ok = c => !used.has(c) && !got.includes(c) && (S.CONS.includes(c) ? conv() < F.con : vowv() < F.vow); this.say(`Now pick ${WORDS[F.con]} more consonants and ${F.vow > 1 ? 'two vowels' : 'a vowel'}.`);
      return new Promise(res => { const left = () => { const a = F.con - conv(), b = F.vow - vowv(); return [a ? `${a} consonant${a > 1 ? 's' : ''}` : '', b ? `${b} vowel${b > 1 ? 's' : ''}` : ''].filter(Boolean).join(', '); }; const draw = () => { this.drawTray([...used]); this.trayOn(ok, add); got.forEach(c => this.keys[c].classList.add('hot')); const full = conv() === F.con && vowv() === F.vow; this.acts([{ id: 'show', text: full ? 'Show my letters' : `Pick ${F.con + F.vow - got.length} more`, sub: full ? '' : left(), color: full ? 'ruby' : 'violet', off: !full, go: full, do: done }, { id: 'undo', text: 'Undo', color: 'violet', off: !got.length, do: () => { got.pop(); draw(); } }]); }; const add = c => { got.push(c); this.snd.type(); draw(); }, done = () => { this.keyTo = null; this.trayOff(); this.acts([]); this.drawTray([...used]); res(got); }; this.keyTo = k => { if (k.length === 1 && S.isLetter(k) && ok(k)) { add(k); return true; } if (k === 'Backspace' && got.length) { got.pop(); draw(); return true; } if (k === 'Enter' && conv() === F.con && vowv() === F.vow) { done(); return true; } return false; }; draw(); });
    }
    async finaleEnd(i, win, prize, o) {
      const p = this.s.p[i]; this.snd.setMusic(null); await this.fill(o.puzzle.text); const img = prize.id === 'treasure' ? 'cat_treasure' : 'pr_' + prize.id; await A.ready(img);
      if (win) { this.snd.bell(3); this.snd.play(() => this.snd.fanfare('big')); this.snd.clap(1, 6); this.party(true); this.mood(i, 'happy', 6000); this.say(`${cap(o.puzzle.text.toLowerCase())}! You did it, ${p.name}!`); await this.wait(2400); } else { this.snd.play(t => this.snd.aww(t, 1)); this.host.pose('oops'); this.mood(i, 'sad', 3000); this.say(`So close! It was ${o.puzzle.text.toLowerCase()}.`); await this.wait(2600); this.host.pose('idle'); }
      this.s.p.forEach((q, k) => this.total(k)); if (win) this.fx.confetti(170); await this.dialog({ title: win ? `${p.name} wins the finale!` : 'Your star was hiding...', width: 620, body: el('div', { class: 'center' }, el('div', { class: 'photo' }, el('img', { src: A.url(img), alt: '' })), el('h2', { text: prize.name, style: 'margin-top:20px' }), el('p', { text: win ? `Worth ${cash(prize.value)}, and it's all yours!` : `Never mind! ${p.name} still takes home an extra ${cash(o.consolation)} for playing.` })), buttons: [{ id: 'next', text: 'See the final scores', color: 'ruby', big: 1 }], esc: 'next' }); this.party(false);
    }
    async results(s, ranking) {
      const top = ranking[0], w = s.p[top.i], f = s.p[s.finalist], people = s.p.filter(p => !p.bot).length; this.opts.finished(s, ranking); this.snd.play(() => this.snd.fanfare('big')); this.snd.clap(1, 5); this.party(true); this.up(top.i); this.say(`${w.name} is tonight's champion!`, { voice: `${w.name} is tonight's champion, with ${cash(top.total)}! Thank you all for playing.` });
      const loot = s.p.flatMap((p, k) => p.bot && people ? [] : p.prizes.map(q => ({ q, p }))); void f; void ranking; const a = await this.dialog({ title: `${w.name} is the champion!`, width: 640, body: el('div', { class: 'center' }, el('img', { id: 'cup', src: A.url('ui_trophy'), alt: 'Trophy' }), this.ranks(), loot.length ? el('h3', { text: 'Prizes won' }) : null, loot.length ? el('div', { class: 'thumbs' }, loot.map(({ q, p }) => el('figure', {}, el('img', { src: A.url(q.id === 'treasure' ? 'cat_treasure' : 'pr_' + q.id), alt: '' }), `${p.name}: ${q.name}`))) : null), buttons: [{ id: 'again', text: 'Play again', color: 'ruby', big: 1 }, { id: 'change', text: 'Change players', color: 'violet' }] }); this.party(false); this.opts.over(a);
    }

    /* ================= menu and help ================= */
    help() { return el('div', {}, el('ul', {}, ['Spin the wheel to see what each letter is worth, then pick a consonant. You earn that much for every time it appears.', 'Guess right and your turn carries on. Guess wrong and the next player goes.', 'Vowels do not need a spin. You buy them with the money you have earned this round.', 'Think you know it? Press Solve and fill in the missing letters. Solving wins the round and is always worth at least $1,000.', 'Black Hole takes your money for the round. Eclipse skips your turn. A Comet Card saves you from losing one.', 'Land on a prize and guess right to pick it up, then win the round to keep it.', 'The best player plays the Grand Finale: pick a star, choose your letters, and beat the bell.'].map(t => el('li', { text: t }))), el('p', { text: 'Little Kids level has short puzzles, one spoken clue a round, no Eclipse, and everyone keeps the money they earn. If someone cannot type yet, they can say the answer out loud and a grown-up can be the judge.', style: 'margin-top:12px' }), el('p', { class: 'fine', text: 'Photographs: Carol M. Highsmith Archive, Library of Congress, Prints and Photographs Division, and NASA. Stella\'s hairstyle: "elvs_50s_updo" by Elvaerwyn, CC BY, recoloured. 3D models: Poly Haven and MakeHuman, CC0. Fonts: Jost, Limelight and League Gothic, SIL Open Font License.' })); }
    async howTo() { await this.dialog({ title: 'How to play', width: 720, body: this.help(), buttons: [{ id: 'ok', text: 'Got it', color: 'ruby', big: 1 }], esc: 'ok', pause: true }); }
    async menu() {
      const row = (key, label) => { const b = el('button', { class: 'sw', role: 'switch', 'aria-checked': String(!!this.opts[key]), 'aria-label': label, on: { click: () => { const v = !this.opts[key]; this.opts.set(key, v); b.setAttribute('aria-checked', String(v)); this.icons(); } } }); return el('div', { class: 'swrow' }, label, b); };
      const a = await this.dialog({ title: 'Paused', pause: true, body: el('div', {}, row('sound', 'Sound'), row('music', 'Music'), row('voice', "Stella's voice"), row('fast', 'Faster show'), document.fullscreenEnabled ? row('full', 'Full screen') : null), buttons: [{ id: 'go', text: 'Keep playing', color: 'ruby', big: 1 }, { id: 'how', text: 'How to play', color: 'violet' }, { id: 'quit', text: 'Leave game', color: 'violet' }], esc: 'go' });
      if (a === 'how') { await this.howTo(); return this.menu(); }
      if (a === 'quit') { const b = await this.dialog({ title: 'Leave this game?', pause: true, body: el('p', { class: 'center', text: 'You can pick it up again later from the front screen.' }), buttons: [{ id: 'stay2', text: 'Keep playing', color: 'ruby', big: 1 }, { id: 'yes', text: 'Leave', color: 'violet' }], esc: 'stay2' }); if (b === 'yes') this.opts.quit(); }
    }
  }
  window.UI = UI; window.el = el; window.cash = cash;
})();
