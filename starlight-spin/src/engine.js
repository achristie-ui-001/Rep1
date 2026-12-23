/* Starlight Spin: rules engine and robot players. No page code in here, so it can be tested on its own. */
(function (root) {
  'use strict';
  const VOWELS = 'AEIOU', CONS = 'BCDFGHJKLMNPQRSTVWXYZ', FREE = 'STAR';
  const isLetter = c => c >= 'A' && c <= 'Z';

  /* Everything that changes between the three difficulty levels. */
  const LEVELS = {
    1: { name: 'Little Kids', vowel: 100, everyoneKeeps: true, solveSecs: 0, hints: 'round', forgive: 5, burstMs: 1700, burstSecs: 0, finale: { con: 5, vow: 2, secs: 60 } },
    2: { name: 'Family', vowel: 250, everyoneKeeps: false, solveSecs: 60, hints: 'game', forgive: 0, burstMs: 1300, burstSecs: 30, finale: { con: 4, vow: 1, secs: 40 } },
    3: { name: 'Expert', vowel: 250, everyoneKeeps: false, solveSecs: 35, hints: 'none', forgive: 0, burstMs: 1000, burstSecs: 20, finale: { con: 3, vow: 1, secs: 25 } }
  };
  const MIN_SOLVE = 1000, BURST_PRIZE = 1000;

  /* Prizes. The first group goes on the wheel, the second waits in the finale stars. */
  const PRIZES = {
    beach: { name: 'A Week at the Beach', short: 'BEACH WEEK', value: 6500 },
    balloon: { name: 'A Hot Air Balloon Ride', short: 'BALLOON RIDE', value: 1200 },
    cabin: { name: 'A Snowy Cabin Getaway', short: 'SNOWY CABIN', value: 4800 },
    coaster: { name: 'A Roller Coaster Day', short: 'COASTER DAY', value: 1500 },
    canyon: { name: 'A Canyon Camping Trip', short: 'CANYON TRIP', value: 3900 },
    beluga: { name: 'A Backstage Aquarium Tour', short: 'AQUARIUM', value: 1100 },
    ferris: { name: 'A Night at the Fair', short: 'FAIR NIGHT', value: 900 },
    horses: { name: 'A Week at a Horse Ranch', short: 'HORSE RANCH', value: 5200 },
    city: { name: 'A Big City Weekend', short: 'CITY TRIP', value: 3400 },
    dolphin: { name: 'A Dolphin Lagoon Cruise', short: 'DOLPHINS', value: 2200 },
    diner: { name: 'A Milkshake Party for Twenty', short: 'MILKSHAKES', value: 700 },
    fireworks: { name: 'Front Row Fireworks', short: 'FIREWORKS', value: 1300 },
    lighthouse: { name: 'A Stay at a Lighthouse', short: 'LIGHTHOUSE', value: 2900 },
    coast: { name: 'An Island Adventure', short: 'ISLAND TRIP', value: 7400 },
    launch: { name: 'A Rocket Launch Trip', short: 'ROCKET TRIP', value: 4400 },
    stadium: { name: 'Big Game Tickets', short: 'BIG GAME', value: 2600 }
  };
  const FINALE_PRIZES = {
    car: { name: 'A Cherry Red Convertible', value: 38000 },
    car2: { name: 'A Red and White Roadster', value: 24000 },
    earth: { name: 'A Trip Around the World', value: 50000 },
    neon: { name: '$20,000 in Bright Lights Cash', value: 20000, cash: true },
    coast: { name: 'A Month on an Island', value: 30000 },
    launch: { name: 'Astronaut Camp for the Family', value: 16000 },
    treasure: { name: 'A Treasure Chest with $40,000', value: 40000, cash: true }
  };

  const BOTS = {
    blip: { name: 'Blip', nerve: 1.15, vowels: .8 },
    luna: { name: 'Luna', nerve: .9, vowels: 1.1 },
    tock: { name: 'Tock', nerve: 1, vowels: 1.35 }
  };

  /* ---------- helpers ---------- */
  const pickFrom = (rng, a) => a[Math.floor(rng() * a.length)];
  const shuffle = (rng, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const lettersIn = text => new Set([...text].filter(isLetter));
  const count = (text, L) => { let n = 0; for (const c of text) if (c === L) n++; return n; };

  function buildWheel(level, round, prizeA, prizeB) {
    const nova = round <= 1 ? 2500 : round === 2 ? 3500 : 5000;
    const cash = (v, img) => ({ t: 'cash', v, img: 'w_' + (img || v) });
    const w = [
      { t: 'nova', v: nova, img: 'w_nova' + nova }, cash(350, '350a'), cash(600), cash(450), { t: 'eclipse', img: 'w_eclipse' },
      cash(700), cash(300), { t: 'prize', v: 500, prize: prizeA, img: 'w_prize' }, cash(500, '500a'), cash(800),
      { t: 'blackhole', img: 'w_blackhole' }, cash(400, '400a'), round >= 2 && prizeB ? { t: 'prize', v: 500, prize: prizeB, img: 'w_prize' } : cash(650), { t: 'lucky', img: 'w_lucky' }, cash(550),
      cash(350, '350b'), { t: 'comet', v: 500, img: 'w_comet' }, cash(900), cash(400, '400b'), { t: 'blackhole', img: 'w_blackhole' }
    ];
    if (level === 1) { w[4] = cash(500, '500c'); w[10] = cash(500, '500b'); }
    return w;
  }

  /* ---------- robot brains: they only ever look at what is showing on the board ---------- */
  const Brain = {
    lexicon: null,
    learn(puzzles) {
      const set = new Set();
      for (const p of puzzles) for (const w of p.text.split(' ')) set.add(w);
      const by = {}; for (const w of set) (by[w.length] = by[w.length] || []).push(w); this.lexicon = by;
    },
    /* candidate words for every word on the board that still has blanks */
    study(view) {
      return view.words.filter(w => w.includes('_')).map(w => {
        const list = (this.lexicon[w.length] || []).filter(c => {
          for (let i = 0; i < w.length; i++) {
            if (w[i] === '_') { if (!isLetter(c[i]) || view.used.has(c[i])) return false; } else if (w[i] !== c[i]) return false;
          }
          return true;
        });
        return { pattern: w, list };
      });
    },
    odds(view) {
      const base = { E: 11, A: 8.5, R: 7.6, I: 7.5, O: 7.2, T: 7, N: 6.7, S: 5.7, L: 5.5, C: 4.5, U: 3.6, D: 3.4, P: 3.2, M: 3, H: 3, G: 2.5, B: 2.1, F: 1.8, Y: 1.8, W: 1.3, K: 1.1, V: 1, X: .3, Z: .27, J: .2, Q: .2 };
      const o = {}; for (const c of VOWELS + CONS) if (!view.used.has(c)) o[c] = base[c] * .012;
      for (const { list } of this.study(view)) {
        if (!list.length) continue;
        const seen = {}; for (const w of list) for (const c of new Set(w)) if (c in o) seen[c] = (seen[c] || 0) + 1;
        for (const c in seen) o[c] += seen[c] / list.length;
      }
      return o;
    },
    letter(view, kind, level, rng) {
      const set = kind === 'vowel' ? VOWELS : CONS, all = [...set].filter(c => !view.used.has(c)), o = this.odds(view);
      const slip = { 1: .55, 2: .22, 3: .06 }[level];
      if (rng() < slip) return pickFrom(rng, all.filter(c => !'QXZJV'.includes(c)).length ? all.filter(c => !'QXZJV'.includes(c)) : all);
      const best = all.sort((a, b) => o[b] - o[a]), top = { 1: 7, 2: 4, 3: 2 }[level];
      return best[Math.floor(Math.pow(rng(), 1.6) * Math.min(top, best.length))];
    },
    /* does the robot feel sure enough to solve? */
    feelsSure(view, level, bot, rng, ease = 0) {
      const t = this.study(view), ambiguous = t.reduce((n, x) => n * Math.max(1, x.list.length), 1), need = { 1: .95, 2: .80, 3: .62 }[level] / bot.nerve + (level < 3 ? ease * .06 : 0);
      if (view.shown < Math.min(.94, need)) return false;
      if (ambiguous > { 1: 3, 2: 2, 3: 1 }[level] && view.shown < .85) return false;
      const over = (view.shown - need) / (1 - need + .001);
      return rng() < { 1: .10, 2: .20, 3: .38 }[level] + over * .30;
    },
    /* the right answer, or now and then a very silly one */
    answer(view, truth, level, rng) {
      if (rng() > { 1: .22, 2: .09, 3: .03 }[level]) return truth;
      const words = truth.split(' '), open = view.words.map((w, i) => [w, i]).filter(([w]) => w.includes('_') && SILLY[w.replace(/[^A-Z_]/g, '').length] && w.length === w.replace(/[^A-Z_]/g, '').length);
      if (!open.length) return truth;
      const i = pickFrom(rng, open)[1], list = SILLY[words[i].length].filter(w => w !== words[i]);
      words[i] = pickFrom(rng, list); return words.join(' ');
    },
    action(view, opt, me, level, rng, ease) {
      const bot = BOTS[me.bot] || BOTS.tock;
      if (opt.solve && this.feelsSure(view, level, bot, rng, ease)) return 'solve';
      if (opt.vowel && (!opt.spin || (rng() < .34 * bot.vowels && view.shown < .8 && me.round >= opt.cost * 1.6))) return 'vowel';
      if (opt.spin) return 'spin';
      if (opt.vowel) return 'vowel';
      return view.shown > .55 || rng() < .3 ? 'solve' : 'pass';
    }
  };
  const SILLY = {
    3: ['YAK', 'PIE', 'OWL'], 4: ['TOAD', 'SOCK', 'TACO', 'YETI'], 5: ['LLAMA', 'TOAST', 'PANTS', 'GOOSE'], 6: ['TURNIP', 'WOMBAT', 'PICKLE', 'NOODLE'],
    7: ['PENGUIN', 'PANCAKE', 'HICCUPS', 'BAGPIPE'], 8: ['BROCCOLI', 'MEATLOAF', 'SARDINES', 'UNDERDOG'], 9: ['SPAGHETTI', 'ARMADILLO', 'SQUIRRELS'],
    10: ['CHIMPANZEE', 'SKATEBOARD', 'WATERMELON'], 11: ['CATERPILLAR', 'CAULIFLOWER'], 12: ['HIPPOPOTAMUS', 'BUTTERSCOTCH']
  };

  /* ---------- the game ---------- */
  class Engine {
    constructor({ cfg, state, puzzles, finals, layout, ui, rng, recent, custom }) {
      this.rng = rng || Math.random; this.ui = ui; this.layout = layout; this.puzzles = puzzles; this.finals = finals;
      this.recent = recent || []; this.custom = custom || [];
      if (!Brain.lexicon) Brain.learn(puzzles.concat(finals));
      this.s = state || {
        v: 2, level: cfg.level, rounds: cfg.rounds, phase: 'new', round: 0, turn: 0, starter: 0, puzzle: null, used: [], cats: [], live: false,
        wheel: null, angle: 0, tally: [0, 0], prizePool: shuffle(this.rng, Object.keys(PRIZES)), noted: {},
        p: cfg.players.map(q => ({ name: q.name, avatar: q.avatar, bot: q.bot || null, bank: 0, round: 0, prizes: [], pending: [], comet: 0, hints: 0 }))
      };
      this.L = LEVELS[this.s.level];
    }
    get me() { return this.s.p[this.s.turn]; }
    get double() { return this.s.rounds > 1 && this.s.round === this.s.rounds; }

    /* ----- board questions ----- */
    left(set) { const u = new Set(this.s.used); return [...lettersIn(this.s.puzzle.text)].filter(c => set.includes(c) && !u.has(c)); }
    openCount(set) { const u = new Set(this.s.used); return [...set].filter(c => !u.has(c)).length; }
    view() {
      const used = new Set(this.s.used), text = this.s.puzzle.text; let total = 0, on = 0;
      const mask = [...text].map(c => { if (!isLetter(c)) return c; total++; if (used.has(c)) { on++; return c; } return '_'; }).join('');
      return { words: mask.split(' '), mask, used, shown: total ? on / total : 1, total, hidden: total - on };
    }
    options() {
      const cost = this.L.vowel, con = this.left(CONS).length, vow = this.left(VOWELS).length;
      const spin = con > 0, vowel = vow > 0 && this.me.round >= cost;
      return { spin, vowel, solve: true, pass: !spin && !vowel, cost, conLeft: con, vowLeft: vow, hint: !this.me.bot && this.me.hints > 0 && con + vow > 1 };
    }
    save() { this.s.live = true; this.ui.save && this.ui.save(this.s); }

    /* ----- choosing puzzles ----- */
    choose(list, wanted) {
      const s = this.s, fresh = list.filter(p => !this.recent.includes(p.text)), pool = fresh.length ? fresh : list;
      const inLevel = pool.filter(p => wanted(p)), any = inLevel.length ? inLevel : list.filter(p => wanted(p));
      const newCat = any.filter(p => !s.cats.includes(p.cat)), p = pickFrom(this.rng, newCat.length ? newCat : any);
      s.cats.push(p.cat); this.recent.push(p.text); this.ui.usedPuzzle && this.ui.usedPuzzle(p.text);
      return { text: p.text, cat: p.cat, clue: p.clue || '', rows: this.layout(p.text) };
    }
    nextPuzzle() {
      const mine = this.custom.filter(p => !this.recent.includes(p.text) && this.layout(p.text));
      if (mine.length) return this.choose(mine, () => true);
      const lv = this.s.level, easier = lv === 3 && this.rng() < .25;
      return this.choose(this.puzzles, p => p.level === (easier ? 2 : lv));
    }

    /* ----- whole show ----- */
    async run() {
      const s = this.s, ui = this.ui;
      if (s.phase === 'new') {
        await ui.welcome(s);
        s.phase = s.rounds > 1 ? 'burst' : 'round'; s.round = 1; s.starter = s.turn = 0; this.save();
      }
      if (s.phase === 'burst') {
        const w = await this.starburst([0, 1, 2], BURST_PRIZE);
        s.starter = s.turn = w < 0 ? Math.floor(this.rng() * 3) : w; s.phase = 'round'; s.puzzle = null; this.save();
      }
      while (s.phase === 'round') {
        await this.playRound();
        s.puzzle = null;
        if (s.round >= s.rounds) s.phase = 'tie'; else { s.round++; s.turn = (s.starter + s.round - 1) % 3; }
        this.save();
      }
      if (s.phase === 'tie') {
        const people = s.p.map((p, i) => i).filter(i => !s.p[i].bot), top = Math.max(...people.map(i => this.worth(i))), tied = people.filter(i => this.worth(i) === top);
        let who = tied[0];
        if (tied.length > 1) { const w = await this.starburst(tied, 0); who = w < 0 ? pickFrom(this.rng, tied) : w; }
        s.finalist = s.turn = who; s.phase = 'finale'; s.puzzle = null; this.save();
      }
      if (s.phase === 'finale') { await this.finale(); s.phase = 'done'; }
      s.live = false; this.ui.save && this.ui.save(null);
      await ui.results(s, this.ranking());
      return s;
    }
    worth(i) { const p = this.s.p[i]; return p.bank + p.prizes.reduce((n, q) => n + q.value, 0); }
    ranking() { return this.s.p.map((p, i) => ({ i, name: p.name, total: this.worth(i) })).sort((a, b) => b.total - a.total || (this.s.p[a.i].bot ? 1 : 0) - (this.s.p[b.i].bot ? 1 : 0)); }

    /* ----- a regular round ----- */
    async playRound() {
      const s = this.s, ui = this.ui;
      if (!s.puzzle) {
        s.puzzle = this.nextPuzzle(); s.used = []; s.noted = {};
        while (s.prizePool.length < 2) s.prizePool.push(...shuffle(this.rng, Object.keys(PRIZES)));
        s.wheel = buildWheel(s.level, s.round, s.prizePool.shift(), s.round >= 2 ? s.prizePool.shift() : null);
        for (const p of s.p) { p.round = 0; p.pending = []; if (this.L.hints === 'round' || (this.L.hints === 'game' && s.round === 1)) p.hints = p.bot ? 0 : 1; }
        await ui.roundIntro({ round: s.round, rounds: s.rounds, double: this.double, puzzle: s.puzzle, wheel: s.wheel, state: s });
        this.save();
      } else await ui.roundResume({ round: s.round, rounds: s.rounds, double: this.double, puzzle: s.puzzle, wheel: s.wheel, state: s });
      for (; ;) {
        const winner = await this.playTurn();
        if (winner) return;
        s.turn = (s.turn + 1) % 3; this.save();
      }
    }

    /* returns true when the puzzle has been solved */
    async playTurn() {
      const s = this.s, ui = this.ui, i = s.turn, p = this.me;
      await ui.turnStart(i, s);
      for (; ;) {
        const v = this.view();
        if (!v.hidden) return this.solved(i, true);
        const o = this.options();
        if (!o.conLeft && !s.noted.con) { s.noted.con = 1; await ui.note('noConsonants'); }
        if (!o.vowLeft && !s.noted.vow) { s.noted.vow = 1; await ui.note('noVowels'); }
        const act = p.bot ? await ui.botThinks(i, Brain.action(v, o, p, s.level, this.rng, Math.max(0, s.tally[1] - s.tally[0]))) : await ui.chooseAction(i, o);
        if (act === 'hint' && o.hint) { await this.hint(i); this.save(); continue; }
        if (act === 'pass') { await ui.passed(i); return false; }
        if (act === 'solve') {
          const r = await this.trySolve(i, this.L.solveSecs);
          if (r === 'cancel') continue;
          if (r) return this.solved(i, false);
          if (await this.turnOver(i)) return false; else continue;
        }
        if (act === 'vowel' && o.vowel) {
          const c = await this.askLetter(i, 'vowel', { cost: o.cost });
          if (!c) continue;
          p.round -= o.cost; ui.money(i, p.round, -o.cost);
          if (!(await this.call(i, c, 0)) && await this.turnOver(i)) return false;
          continue;
        }
        if (act === 'spin' && o.spin && await this.spin(i)) return false;
      }
    }

    /* returns true when the turn is over */
    async spin(i) {
      const s = this.s, ui = this.ui, p = s.p[i], k = Math.floor(this.rng() * s.wheel.length), w = s.wheel[k];
      // Come to rest clear of the pegs, which stand on every wedge edge and wedge centre.
      const side = this.rng() < .5 ? -1 : 1, off = side * (1.3 + this.rng() * 6.2);
      await ui.spin(i, k, off, w);
      if (w.t === 'blackhole') {
        const lost = p.round; p.round = 0; p.pending = [];
        await ui.blackHole(i, lost); ui.money(i, 0, -lost); return this.turnOver(i);
      }
      if (w.t === 'eclipse') { await ui.eclipse(i); return this.turnOver(i); }
      let value = w.v;
      if (w.t === 'lucky') { value = pickFrom(this.rng, [400, 800, 1200, 1500, 2000, 3000]); await ui.lucky(i, value); }
      if (this.double) value *= 2;
      await ui.landed(i, w, value, this.double);
      const c = await this.askLetter(i, 'consonant', { value, wedge: w });
      const n = await this.call(i, c, value);
      if (!n) return this.turnOver(i);
      if (w.t === 'prize') { const q = PRIZES[w.prize]; p.pending.push(w.prize); s.wheel[k] = { t: 'cash', v: 500, img: 'w_500c' }; await ui.gotPrize(i, w.prize, q); ui.wheelChanged(s.wheel); }
      if (w.t === 'comet') { p.comet++; s.wheel[k] = { t: 'cash', v: 500, img: 'w_500b' }; await ui.gotComet(i); ui.wheelChanged(s.wheel); }
      this.save();
      return false;
    }
    async askLetter(i, kind, info) {
      const p = this.s.p[i], v = this.view();
      if (p.bot) return this.ui.botPicks(i, Brain.letter(v, kind, this.s.level, this.rng), kind);
      return this.ui.pickLetter(i, kind, v.used, info);
    }
    /* a letter is called: returns how many times it appears */
    async call(i, c, value) {
      const s = this.s, p = s.p[i], n = count(s.puzzle.text, c);
      s.used.push(c);
      if (!n) { await this.ui.miss(i, c); return 0; }
      const gain = value * n; p.round += gain;
      await this.ui.reveal(i, c, n, value, gain, p.round);
      return n;
    }
    /* A saved Comet Card keeps the turn going. */
    async turnOver(i) {
      const p = this.s.p[i];
      if (p.comet > 0 && this.view().hidden) { p.comet--; await this.ui.cometSaves(i, p.comet); return false; }
      return true;
    }
    async hint(i) {
      const s = this.s, p = s.p[i]; p.hints--;
      // Light up the most helpful missing letter that is not the last one.
      const v = this.view(), rest = this.left(VOWELS + CONS), c = rest.sort((a, b) => count(s.puzzle.text, b) - count(s.puzzle.text, a))[0];
      s.used.push(c);
      await this.ui.hint(i, c, count(s.puzzle.text, c), s.puzzle.clue, v);
    }
    judge(text, given) {
      const want = [...text].filter(isLetter), got = [...String(given).toUpperCase()].filter(isLetter);
      if (want.length !== got.length) return false;
      const used = new Set(this.s.used), blanks = want.filter(c => !used.has(c)).length, wrong = want.filter((c, k) => c !== got[k]).length;
      return wrong === 0 || (this.L.forgive > 0 && wrong <= Math.floor(blanks / this.L.forgive));
    }
    async trySolve(i, secs, extra) {
      const s = this.s, p = s.p[i], truth = s.puzzle.text;
      if (p.bot) {
        const said = Brain.answer(this.view(), truth, s.level, this.rng), ok = said === truth;
        await this.ui.botSolves(i, said, ok); if (!ok) await this.ui.wrongSolve(i); return ok;
      }
      const r = await this.ui.solveInput(i, Object.assign({ secs, view: this.view(), puzzle: s.puzzle, spoken: s.level === 1 || !!(extra && extra.spoken) }, extra));
      if (r.cancel) return 'cancel';
      const ok = 'judged' in r ? r.judged : this.judge(truth, r.text);
      if (!ok) await this.ui.wrongSolve(i, r.timeout);
      return ok;
    }
    async solved(i, auto) {
      const s = this.s, p = s.p[i], floor = MIN_SOLVE * (this.double ? 2 : 1), topped = p.round < floor, gain = Math.max(p.round, floor), won = p.pending.slice();
      const before = s.p.map(q => q.round);
      s.tally[p.bot ? 1 : 0]++; p.bank += gain; for (const id of won) p.prizes.push({ id, name: PRIZES[id].name, value: PRIZES[id].value }); p.pending = [];
      s.p.forEach((q, k) => { if (k !== i && this.L.everyoneKeeps) q.bank += q.round; q.round = 0; q.pending = []; });
      s.used = [...lettersIn(s.puzzle.text)];
      await this.ui.solved(i, { gain, topped, auto, prizes: won.map(id => Object.assign({ id }, PRIZES[id])), puzzle: s.puzzle, state: s, before, kept: this.L.everyoneKeeps, last: s.round >= s.rounds });
      return true;
    }

    /* ----- quick-fire opener: letters appear by themselves, first to buzz answers ----- */
    async starburst(who, prize) {
      const s = this.s, ui = this.ui, L = this.L;
      s.puzzle = this.nextPuzzle(); s.used = [];
      await ui.burstIntro({ puzzle: s.puzzle, who, prize, state: s });
      const spots = shuffle(this.rng, [...s.puzzle.text].map((c, k) => k).filter(k => isLetter(s.puzzle.text[k]))), out = new Set(); let on = 0, winner = -1;
      while (on < spots.length && out.size < who.length) {
        const shown = on / spots.length, eager = who.filter(i => s.p[i].bot && !out.has(i) && this.rng() < Math.max(0, shown - { 1: .55, 2: .38, 3: .26 }[s.level]) * { 1: .30, 2: .42, 3: .60 }[s.level] * BOTS[s.p[i].bot].nerve);
        const buzz = await ui.burstStep(spots[on], { ms: L.burstMs, who: who.filter(i => !out.has(i)), bot: eager.length ? pickFrom(this.rng, eager) : -1, last: on === spots.length - 1 });
        on++;
        if (buzz < 0) continue;
        const p = s.p[buzz], seen = new Set(spots.slice(0, on)); let ok;
        const mask = [...s.puzzle.text].map((c, k) => !isLetter(c) || seen.has(k) ? c : '_').join('');
        if (p.bot) {
          const frac = on / spots.length, said = this.rng() < .45 + frac * .55 ? s.puzzle.text : Brain.answer({ words: mask.split(' ') }, s.puzzle.text, 1, () => this.rng() * .2);
          ok = said === s.puzzle.text; await ui.botSolves(buzz, said, ok);
        } else {
          const r = await ui.solveInput(buzz, { secs: L.burstSecs, puzzle: s.puzzle, burst: true, mask, spoken: s.level === 1 });
          ok = 'judged' in r ? r.judged : this.judgeMask(s.puzzle.text, r.text || '', mask);
        }
        if (ok) { winner = buzz; break; }
        out.add(buzz); await ui.burstWrong(buzz, who.filter(i => !out.has(i)));
      }
      if (winner >= 0) s.p[winner].bank += prize;
      await ui.burstEnd(winner, prize, s.puzzle, s);
      return winner;
    }
    judgeMask(text, given, mask) {
      const want = [...text].filter(isLetter), got = [...String(given).toUpperCase()].filter(isLetter), blanks = [...mask].filter(c => c === '_').length;
      if (want.length !== got.length) return false;
      const wrong = want.filter((c, k) => c !== got[k]).length;
      return wrong === 0 || (this.L.forgive > 0 && wrong <= Math.floor(blanks / this.L.forgive));
    }

    /* ----- grand finale ----- */
    async finale() {
      const s = this.s, ui = this.ui, i = s.finalist, p = s.p[i], F = this.L.finale;
      s.turn = i; s.puzzle = this.choose(this.finals, q => q.level === s.level); s.used = [];
      const stars = shuffle(this.rng, Object.keys(FINALE_PRIZES)).slice(0, 6);
      await ui.finaleIntro(i, { state: s, ranking: this.ranking() });
      const pick = await ui.pickStar(i, stars.length), id = stars[pick], prize = Object.assign({ id }, FINALE_PRIZES[id]);
      await ui.finaleBoard(i, s.puzzle, F);
      s.used.push(...FREE); await ui.finaleReveal([...FREE], true);
      const own = await ui.pickFinaleLetters(i, F, new Set(s.used));
      s.used.push(...own); await ui.finaleReveal(own, false);
      let win = !this.view().hidden;
      if (!win) {
        const r = await ui.solveInput(i, { secs: F.secs, view: this.view(), puzzle: s.puzzle, finale: true, spoken: s.level === 1, retry: g => this.judge(s.puzzle.text, g) });
        win = 'judged' in r ? r.judged : !!r.text && this.judge(s.puzzle.text, r.text);
      }
      s.used = [...lettersIn(s.puzzle.text)];
      if (win) p.prizes.push({ id, name: prize.name, value: prize.value, finale: true }); else p.bank += MIN_SOLVE;
      await ui.finaleEnd(i, win, prize, { others: stars.filter(x => x !== id).map(x => FINALE_PRIZES[x]), consolation: MIN_SOLVE, puzzle: s.puzzle });
    }
  }

  const api = { Engine, Brain, LEVELS, PRIZES, FINALE_PRIZES, BOTS, VOWELS, CONS, FREE, buildWheel, isLetter, count, lettersIn };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SPIN = api;
})(typeof window !== 'undefined' ? window : globalThis);
