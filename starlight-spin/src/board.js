/* Starlight Spin: the puzzle board and Stella, the co-host. */
(function () {
  'use strict';
  const COLS = 12, ROWS = 4, isLetter = c => c >= 'A' && c <= 'Z';
  const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; };

  class Board {
    constructor(root, assets) {
      this.root = root; this.geo = assets.board; const G = this.geo; this.tiles = []; this.map = []; this.text = '';
      const im = el('img', 'art', root); im.alt = ''; im.src = assets.url('board');
      // Three sets of bulb glows that take turns, which makes the lights chase round the frame.
      this.glows = [0, 1, 2].map(k => { const c = el('canvas', 'bulbs b' + k, root); c.width = 1012; c.height = 530; const x = c.getContext('2d'); G.bulbs.forEach(([u, v], i) => { if (i % 3 !== k) return; const g = x.createRadialGradient(u * 1012, v * 530, 0, u * 1012, v * 530, 26); g.addColorStop(0, 'rgba(255,250,226,1)'); g.addColorStop(.28, 'rgba(255,214,130,.75)'); g.addColorStop(1, 'rgba(255,170,70,0)'); x.fillStyle = g; x.fillRect(u * 1012 - 26, v * 530 - 26, 52, 52); }); return c; });
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const t = el('div', 'tile', root); t.dataset.s = 'off'; Object.assign(t.style, { left: (G.cx[c] - G.tw / 2) * 100 + '%', top: (G.cy[r] - G.th / 2) * 100 + '%', width: G.tw * 100 + '%', height: G.th * 100 + '%' });
        el('i', 'blank', t); el('i', 'lit', t); el('i', 'face', t); const b = el('b', '', t); this.tiles.push({ t, b, r, c, ch: '' });
      }
    }
    clear() { this.map = []; this.text = ''; for (const k of this.tiles) { k.t.dataset.s = 'off'; k.b.textContent = ''; k.t.classList.remove('slot', 'cur', 'typed', 'win'); k.t.style.animationDelay = k.t.style.transitionDelay = ''; } }
    /* Put a phrase up with every letter hidden except the ones already used. */
    load(rows, used, wave) {
      this.clear(); this.text = rows.join(' '); const top = rows.length <= 2 ? 1 : 0, U = new Set(used || []); let i = 0;
      rows.forEach((line, r) => { const left = Math.floor((COLS - line.length) / 2); [...line].forEach((ch, c) => { if (ch !== ' ') { const k = this.tiles[(top + r) * COLS + left + c]; k.ch = ch; this.map[i] = k; k.t.style.transitionDelay = wave ? (c * 34 + r * 90) + 'ms' : ''; const open = !isLetter(ch) || U.has(ch); k.b.textContent = open ? ch : ''; k.t.dataset.s = open ? 'on' : 'blank'; } i++; }); i++; });
      if (wave) setTimeout(() => this.map.forEach(k => k && (k.t.style.transitionDelay = '')), 1500);
    }
    spots(ch) { const a = []; for (let i = 0; i < this.text.length; i++) if (this.text[i] === ch) a.push(i); return a; }
    light(i) { const k = this.map[i]; k.t.dataset.s = 'lit'; }
    turn(i, cls) { const k = this.map[i]; k.b.textContent = k.ch; k.t.dataset.s = 'on'; k.t.classList.remove('slot', 'cur', 'typed'); k.t.classList.add('flip'); if (cls) k.t.classList.add(cls); setTimeout(() => k.t.classList.remove('flip'), 520); }
    hide(i) { const k = this.map[i]; k.b.textContent = ''; k.t.dataset.s = 'blank'; k.t.classList.remove('slot', 'cur', 'typed'); }
    hidden() { return this.map.map((k, i) => k && k.t.dataset.s === 'blank' ? i : -1).filter(i => i >= 0); }
    /* centre of a tile on the page */
    at(i) { const b = this.map[i].t.getBoundingClientRect(), a = document.getElementById('app').getBoundingClientRect(); return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: b.width, h: b.height, row: this.map[i].r, col: this.map[i].c }; }

    /* ----- typing in an answer ----- */
    startTyping() { this.slots = this.hidden(); this.typed = this.slots.map(() => ''); this.cur = 0; this.slots.forEach(i => this.map[i].t.classList.add('slot')); this.mark(); }
    mark() { this.slots.forEach((i, n) => { const k = this.map[i]; k.t.classList.toggle('cur', n === this.cur); k.t.classList.toggle('typed', !!this.typed[n]); k.b.textContent = this.typed[n]; }); }
    type(ch) { if (this.cur >= this.slots.length) return false; this.typed[this.cur] = ch; let n = this.cur + 1; while (n < this.slots.length && this.typed[n]) n++; if (n >= this.slots.length) { const gap = this.typed.indexOf(''); n = gap >= 0 ? gap : this.slots.length; } this.cur = n; this.mark(); return true; }
    erase() { let n = this.cur < this.slots.length && this.typed[this.cur] ? this.cur : this.cur - 1; while (n >= 0 && !this.typed[n]) n--; if (n < 0) return false; this.typed[n] = ''; this.cur = n; this.mark(); return true; }
    goTo(tile) { const n = this.slots.findIndex(i => this.map[i].t === tile); if (n >= 0) { this.cur = n; this.mark(); } }
    get full() { return this.typed.every(Boolean); }
    answer() { let n = 0; const at = new Map(this.slots.map(i => [i, n++])); return [...this.text].map((c, i) => at.has(i) ? this.typed[at.get(i)] || '_' : c).join(''); }
    stopTyping() { if (!this.slots) return; this.slots.forEach(i => { const k = this.map[i]; k.t.classList.remove('slot', 'cur', 'typed'); if (k.t.dataset.s === 'blank') k.b.textContent = ''; }); this.slots = null; }
  }

  /* Stella: nine rendered poses that melt into one another while she glides across the stage. */
  const TOUCH = { touch_high: [.245, .160], touch_mid: [.18, .315], present: [.163, .315] };
  class Host {
    constructor(root, assets) {
      this.root = root; this.body = el('div', 'body', root); this.im = {}; for (const p of assets.poses) { const i = el('img', '', this.body); i.alt = ''; i.src = assets.url('host_' + p); this.im[p] = i; }
      this.w = 400; this.h = 387; this.x = 0; this.y = 0; this.pose('idle');
    }
    pose(p) { if (this.now === p) return; for (const k in this.im) this.im[k].classList.toggle('on', k === p); this.now = p; }
    size(h) { this.h = h; this.w = h * 1100 / 1064; this.root.style.width = this.w + 'px'; this.root.style.height = this.h + 'px'; }
    home(x, y) { this.hx = x; this.hy = y; this.go(x, y, 0); }
    go(x, y, ms) { this.x = x; this.y = y; this.root.style.transition = ms ? `transform ${ms}ms cubic-bezier(.45,.05,.35,1)` : 'none'; this.root.style.transform = `translate3d(${(x - this.w / 2).toFixed(1)}px,${y.toFixed(1)}px,0)`; }
    goHome(ms = 700) { this.go(this.hx, this.hy, ms); }
    hand(p) { const [u, v] = TOUCH[p || this.now] || [.5, .4]; return { x: this.x - this.w / 2 + this.w * u, y: this.y + this.h * v }; }
    /* Walk over until her hand meets this spot. Returns where her fingertips end up. */
    reach(spot, ms) { const p = spot.row === 0 ? 'touch_high' : 'touch_mid', [u, v] = TOUCH[p]; this.pose(p); const y = Math.max(this.hy - this.h * .02, Math.min(this.hy + this.h * .13, spot.y - this.h * v)); this.go(spot.x + spot.w * .25 + this.w * (.5 - u), y, ms); return this.hand(p); }
    clap(on) { clearInterval(this.ct); if (on) { let k = 0; this.pose('clap_a'); this.ct = setInterval(() => this.pose(++k & 1 ? 'clap_b' : 'clap_a'), 210); } }
  }
  window.Board = Board; window.Host = Host;
})();
