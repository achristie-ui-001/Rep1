/* Plays thousands of complete games with no screen, checking the rules after every step.
   node tests/simulate.js [games per setup] */
'use strict';
global.window = {}; require('../src/puzzles.js'); const P = window.PUZZLES, S = require('../src/engine.js'); const assert = require('assert');
const GAMES = +process.argv[2] || 250;
const rngFrom = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function play(level, rounds, humans, seed, st, resumeAt) {
  const rng = rngFrom(seed), bots = ['blip', 'luna', 'tock']; let eng, saved = null, steps = 0, spins = 0, turns = 0, seconds = 0, saves = 0;
  const bump = s => { seconds += s; if (++steps > 6000) throw new Error('endless game'); if (eng) for (const p of eng.s.p) { assert(p.round >= 0 && p.bank >= 0 && Number.isInteger(p.round) && Number.isInteger(p.bank), 'money'); assert(p.comet >= 0 && p.hints >= 0); } };
  const smart = { 1: .5, 2: .75, 3: .85 }[level];
  const ui = new Proxy({
    save(s) { saves++; saved = s && JSON.stringify(s); if (s && resumeAt && saves === resumeAt) throw { resume: saved }; },
    async botThinks(i, a) { bump(1.2); return a; }, async botPicks(i, c, k) { bump(1.4); const o = eng.options(); assert(c && !eng.view().used.has(c), 'robot reused a letter'); assert((k === 'vowel') === S.VOWELS.includes(c)); return c; },
    async chooseAction(i, o) {
      bump(3); const v = eng.view(); assert(o.spin || o.vowel || o.pass || o.solve);
      if (o.hint && v.shown > .3 && rng() < .3) return 'hint';
      if (v.shown > .55 && rng() < (v.shown - .45) * smart) return 'solve';
      if (o.vowel && rng() < .3) return 'vowel'; if (o.spin) return 'spin'; if (o.vowel) return 'vowel'; return rng() < .5 ? 'solve' : 'pass';
    },
    async pickLetter(i, kind, used) { bump(3); const set = (kind === 'vowel' ? S.VOWELS : 'TNRSLDHCMPGBFYWKVXZJQ'), a = [...set].filter(c => !used.has(c)); assert(a.length, 'no letters to offer'); return a[Math.floor(Math.pow(rng(), 1.5) * a.length)]; },
    async spin(i, k, off, w) { spins++; bump(5.5); assert(k >= 0 && k < 20); assert(Math.abs(off) > 1 && Math.abs(off) < 8, 'pointer on a peg'); st.land[k]++; },
    async reveal(i, c, n, v, g, r) { bump(1 + n * .55); assert(n > 0 && g === n * v); }, async miss() { st.miss++; bump(1.6); },
    async solveInput(i, o) {
      bump(9); const t = eng.s.puzzle.text; if (!o.finale && !o.burst && rng() < .1) return { cancel: true };
      const ok = rng() < (o.finale ? { 1: .6, 2: .5, 3: .4 }[level] : .85); if (o.spoken && rng() < .4) return { judged: ok };
      if (ok) return { text: t }; return { text: t.replace(/[A-Z]/g, c => rng() < .4 ? 'X' : c), timeout: rng() < .3 };
    },
    async burstStep(pos, o) { bump(o.ms / 1000); assert(S.isLetter(eng.s.puzzle.text[pos])); if (o.bot >= 0) return o.bot; const h = o.who.filter(i => !eng.s.p[i].bot); return h.length && rng() < .08 ? h[Math.floor(rng() * h.length)] : -1; },
    async botSolves(i, said, ok) { bump(3); assert(P.layout(said), 'robot answer does not fit: ' + said); if (!ok) st.silly.push(said); },
    async pickStar(i, n) { bump(5); assert.strictEqual(n, 6); return Math.floor(rng() * 6); },
    async pickFinaleLetters(i, F, used) { bump(12); const a = [...'NLDCMPHGBFYWKVXZJQ'].filter(c => !used.has(c)), v = [...'EIOU']; return a.slice(0, F.con).concat(v.slice(0, F.vow)); },
    async finaleEnd(i, win) { bump(8); st.fin[win ? 1 : 0]++; }, async roundIntro() { bump(6); }, async turnStart() { turns++; bump(1.2); },
    async solved(i, r) { bump(6); assert(r.gain >= 1000 && r.gain % 50 === 0, 'gain ' + r.gain); st.rounds++; if (eng.s.p[i].bot) st.botWins++; if (r.auto) st.auto++; },
    async blackHole(i, lost) { bump(2.5); assert(lost >= 0); }, async results(s, r) { assert(r.length === 3 && r[0].total >= r[2].total); st.humanTop += s.p[r[0].i].bot ? 0 : 1; }
  }, { get: (t, k) => t[k] || (async () => bump(1.2)) });
  const cfg = { level, rounds, players: [0, 1, 2].map(i => i < humans ? { name: 'P' + i, avatar: 'duck' } : { name: bots[i], bot: bots[i], avatar: bots[i] }) };
  eng = new S.Engine({ cfg, puzzles: P.list, finals: P.finale, layout: P.layout, ui, rng });
  return eng.run().catch(e => {
    if (!e || !e.resume) throw e;               // pretend the page was closed here, then carry on from the save
    resumeAt = 0; st.resumed++; eng = new S.Engine({ state: JSON.parse(e.resume), puzzles: P.list, finals: P.finale, layout: P.layout, ui, rng }); return eng.run();
  }).then(() => { assert.strictEqual(saved, null, 'save not cleared'); st.spins += spins; st.turns += turns; st.sec.push(seconds); });
}
(async () => {
  let bad = 0; const land = Array(20).fill(0);
  for (const level of [1, 2, 3]) for (const rounds of [1, 3, 5]) for (const humans of [1, 2, 3]) {
    const st = { land, miss: 0, silly: [], fin: [0, 0], rounds: 0, botWins: 0, auto: 0, spins: 0, turns: 0, sec: [], humanTop: 0, resumed: 0 };
    for (let g = 0; g < GAMES; g++) { try { await play(level, rounds, humans, g * 7919 + level * 101 + rounds * 13 + humans, st, g % 3 === 0 ? 1 + g % 23 : 0); } catch (e) { if (bad++ < 4) console.log('FAIL', { level, rounds, humans, g }, e.stack || e); } }
    st.sec.sort((a, b) => a - b); const pc = (a, b) => b ? Math.round(100 * a / b) + '%' : '-';
    console.log(`${S.LEVELS[level].name.padEnd(11)} ${rounds} rounds, ${humans} people: minutes ${(st.sec[st.sec.length >> 1] / 60).toFixed(1)} (longest ${(st.sec[st.sec.length - 1] / 60).toFixed(0)}), spins/round ${(st.spins / st.rounds).toFixed(1)}, turns/round ${(st.turns / st.rounds).toFixed(1)}, robots win rounds ${pc(st.botWins, st.rounds)}, a person finishes first ${pc(st.humanTop, GAMES)}, all-letters-up ${pc(st.auto, st.rounds)}, resumed ${st.resumed}` + (rounds === 3 && humans === 1 ? `  e.g. "${st.silly.slice(0, 3).join('", "')}"` : ''));
  }
  const n = land.reduce((a, b) => a + b), chi = land.reduce((t, x) => t + (x - n / 20) ** 2 / (n / 20), 0);
  console.log(`wheel: ${n} spins, each wedge ${(100 * Math.min(...land) / n).toFixed(2)}% to ${(100 * Math.max(...land) / n).toFixed(2)}% (fair = 5%), chi-square ${chi.toFixed(1)} (under 36.2 is fair)`);
  console.log(bad ? bad + ' FAILED' : 'ALL GAMES PASSED'); process.exit(bad ? 1 : 0);
})();
