/* Plays whole games in a real browser by pressing the real buttons, and checks the page as it goes.

     node tests/play.js --people 2 --level 1 --rounds 3 --size 390x844 --seed 7 --speed 14 --shots out/phone

   Needs Playwright. Time runs faster than real life so a full show takes under a minute. */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const [W, H] = arg('size', '1366x768').split('x').map(Number), speed = +arg('speed', 14), shots = arg('shots', ''), seed = +arg('seed', 1);
const url = arg('url', 'file://' + path.resolve(__dirname, '../index.html')), people = +arg('people', 1), level = +arg('level', 2), rounds = +arg('rounds', 3), limit = +arg('limit', 58), touch = W < 1100 && H < 1100;

/* Runs before the page: a seeded Math.random and a clock whose speed we control. */
function prepare({ speed, seed, mem }) {
  let a = seed * 7919 >>> 0; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const now = performance.now.bind(performance), st = setTimeout.bind(window), si = setInterval.bind(window), raf = requestAnimationFrame.bind(window); let k = 1, r0 = now(), v0 = r0;
  const virtual = () => v0 + (now() - r0) * k; window.warp = n => { v0 = virtual(); r0 = now(); k = n; }; window.realTimeout = st; window.realInterval = si;
  performance.now = virtual; window.setTimeout = (f, ms, ...x) => st(f, (ms || 0) / k, ...x); window.setInterval = (f, ms, ...x) => si(f, Math.max(4, (ms || 0) / speed), ...x); window.requestAnimationFrame = f => raf(() => f(virtual()));
  try { if (!localStorage.getItem('starlight-spin.v1')) localStorage.setItem('starlight-spin.v1', JSON.stringify(mem)); } catch (e) { /* storage blocked */ }
}

/* Runs inside the page: a stand-in for the people at the screen. */
function agent({ speed, wantShots, skill }) {
  const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)], A = StarlightSpin, ui = A.ui, seen = new Set(), bad = new Set(), log = { turns: 0, spins: 0, letters: 0, vowels: 0, solves: 0, burst: 0, dialogs: 0, spoken: 0, hints: 0, cancels: 0, checks: 0, slots: {}, minKey: 99 };
  const R = window.report = { log, bad, done: false, shot: null }, vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }, rnd = Math.random;
  const spin0 = ui.wheel.spin.bind(ui.wheel); ui.wheel.spin = async (k, ...a) => { await spin0(k, ...a); log.spins++; log.slots[k] = (log.slots[k] || 0) + 1; if (ui.wheel.under() !== k) bad.add(`wheel stopped on ${ui.wheel.under()}, wanted ${k}`); };
  const audit = where => {
    log.checks++; const W = innerWidth, H = innerHeight;
    for (const b of all('#acts button,.key.can,#menuBtn,#muteBtn,#dlg.on .foot button')) {
      if (!vis(b) || ($('#dlg.on') && !b.closest('#dlg')) || ($('#app.wheeling') && b.closest('#hud'))) continue; const r = b.getBoundingClientRect(), n = b.id || b.textContent; if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) bad.add(`${where}: ${n} runs off the screen`);
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!hit || hit.closest('button') !== b) bad.add(`${where}: ${n} is covered by ${hit && (hit.id || hit.className || hit.tagName)}`);
      if (b.classList.contains('key')) log.minKey = Math.min(log.minKey, Math.round(r.width), Math.round(r.height)); else if (r.height < 40) bad.add(`${where}: ${n} is only ${Math.round(r.height)} px tall`);
    }
    for (const s of ['#acts .lb', '#cat', '.pod .tot', '.pod .cash', '#wheelSay b']) for (const e of all(s)) if (vis(e) && e.scrollWidth > e.clientWidth + 2) bad.add(`${where}: text cut off in ${s}: "${e.textContent}"`);
    const say = $('#say'); if (vis(say) && say.scrollHeight > say.clientHeight + 3) bad.add(`${where}: caption too long: "${$('#sayText').textContent}"`);
    if (document.documentElement.scrollWidth > W + 1) bad.add(`${where}: page scrolls sideways`);
  };
  const board = where => { const s = A.game.s, u = new Set(s.used); [...s.puzzle.text].forEach((c, i) => { if (c < 'A' || c > 'Z') return; const t = ui.board.map[i].t, on = t.dataset.s === 'on', want = u.has(c); if (on !== want) bad.add(`${where}: board shows ${c} ${on ? 'open' : 'hidden'} but it should be ${want ? 'open' : 'hidden'} in ${s.puzzle.text}`); if (on && t.querySelector('b').textContent !== c) bad.add(`${where}: wrong letter on a tile`); }); };
  const money = () => A.game.s.p.forEach((p, i) => { const e = ui.pods[i].querySelector('.cash'); if (+e.dataset.v !== p.round) bad.add(`podium ${i} shows ${e.dataset.v}, bank says ${p.round}`); });
  const hold = async name => { if (seen.has(name)) return; seen.add(name); if (!wantShots) return; warp(1); ui.clock.paused++; await new Promise(r => realTimeout(r, 750)); R.shot = name; while (R.shot) await new Promise(r => realTimeout(r, 25)); ui.clock.paused = Math.max(0, ui.clock.paused - 1); warp(speed); };
  const key = c => { const b = ui.keys[c]; if (b.disabled) { bad.add(`key ${c} was not ready`); return; } b.click(); };
  /* open letters in the order the board asks for them; now and then a wrong one */
  const fill = right => { let guard = 60; while (ui.board.slots && !ui.board.full && guard--) { const i = ui.board.slots[ui.board.cur]; let c = ui.board.text[i]; if (!right && guard % 3 === 0) c = 'EAOTNRSILDGH'.split('').find(x => x !== c && !ui.keys[x].disabled) || c; key(c); } };
  const fading = () => [['#card', '#card.on'], ['#wheel', '#app.wheeling']].some(([a, b]) => !$(b) && getComputedStyle($(a)).visibility !== 'hidden');
  let busy = false; const tick = async () => {
    if (busy || R.done || fading()) return; busy = true; try {
      const g = A.game;
      if ($('#dlg.on')) {
        const f = $('#dlg.on .foot button'); if (f) { const t = $('#dlg h2'), title = t ? t.textContent : 'photo'; if (/went wrong/.test(title)) bad.add('The game stopped with an error'); await hold('dialog-' + (/champion/.test(title) ? 'results' : /wins the finale|hiding/.test(title) ? 'finale-prize' : /wins the round/.test(title) ? 'round-won' : /out loud/.test(title) ? 'out-loud' : 'other')); audit('dialog ' + title); log.dialogs++;
          if (/champion/.test(title)) { R.done = true; R.total = g ? g.s.p.map(p => p.name + ' ' + (p.bank + p.prizes.reduce((n, q) => n + q.value, 0))) : []; return; } if (/out loud/.test(title)) { log.spoken++; $(rnd() < .8 ? '#dlg-yes' : '#dlg-back').click(); } else ($('#dlg.on .big') || f).click(); }
        else await hold('prize-photo');
      } else if ($('#card.on .stars') && !$('.stars .won')) { await hold('stars'); $('#star-' + (rnd() * 6 | 0)).click(); }
      else if ($('#card.on .bell')) await hold('bell'); else if ($('#card.on .words')) await hold('round-card');
      else if ($('#app.wheeling')) { if ($('#wheelSay.on')) { const t = $('#wheelSay b').textContent; await hold(/Hole/.test(t) ? 'wheel-black-hole' : /Eclipse/.test(t) ? 'wheel-eclipse' : /Comet/.test(t) ? 'wheel-comet' : 'wheel-landed'); audit('wheel'); } else if ($('#wheel.spinning')) await hold('wheel-spinning'); }
      else if ($('.buzz') && ui.onBuzz) { await hold('starburst'); audit('starburst'); const s = g.s, on = ui.board.map.filter(k => k && k.t.dataset.s === 'on').length / ui.board.map.filter(Boolean).length; if (on > .35 && rnd() < .035 * skill) { log.burst++; const bs = all('.buzz button'); bs[rnd() * bs.length | 0].click(); } void s; }
      else if ($('#act-show')) { await hold('finale-letters'); audit('finale letters'); const b = $('#act-show'); if (!b.disabled) b.click(); else { const t = g.s.puzzle.text, can = all('.key.can').map(k => k.textContent), hit = can.filter(c => t.includes(c)); key(hit.length && rnd() < .8 ? hit[0] : can[rnd() * can.length | 0]); } }
      else if ($('#act-done')) { const fin = g.s.phase === 'finale', kind = fin ? 'finale-solve' : g.s.phase === 'round' ? 'solve' : 'starburst-solve'; await hold(kind); audit(kind); if ($('#act-aloud') && rnd() < .3) { $('#act-aloud').click(); return; } if ($('#act-never') && rnd() < .08) { log.cancels++; $('#act-never').click(); return; } if (rnd() < .1) { return; } fill(rnd() < (fin ? .8 : .9)); await hold(kind + '-typed'); const b = $('#act-done'); if (b && !b.disabled) { log.solves++; b.click(); } }
      else if ($('#act-back') || ($('#acts .prompt') && $('.key.can'))) { const v = !!$('#act-back'); await hold(v ? 'pick-vowel' : 'pick-consonant'); audit('letters'); board('letters'); const t = g.s.puzzle.text, can = all('.key.can').map(k => k.textContent), hit = can.filter(c => t.includes(c)); if (v && rnd() < .06) { log.cancels++; $('#act-back').click(); return; } log[v ? 'vowels' : 'letters']++; key(hit.length && rnd() < .62 * skill + .2 ? hit[rnd() * hit.length | 0] : can[rnd() * can.length | 0]); }
      else if ($('#act-spin') || $('#act-pass')) {
        log.turns++; const s = g.s, u = new Set(s.used), L = [...s.puzzle.text].filter(c => c >= 'A' && c <= 'Z'), open = L.filter(c => u.has(c)).length / L.length; await hold('turn'); if (open > .3) await hold('turn-later'); audit('turn'); board('turn'); money();
        if ($('#act-hint') && rnd() < .3) { log.hints++; $('#act-hint').click(); } else if (open > .55 && rnd() < .5 * skill || $('#act-pass') && rnd() < .6) $('#act-solve').click(); else if ($('#act-pass')) $('#act-pass').click(); else if (!$('#act-vowel').disabled && rnd() < .5) $('#act-vowel').click(); else if (!$('#act-spin').disabled) $('#act-spin').click(); else if (!$('#act-vowel').disabled) $('#act-vowel').click(); else $('#act-solve').click();
      } else if ($('#app.party')) await hold('party');
    } catch (e) { bad.add('test: ' + e.message); } finally { busy = false; }
  };
  warp(speed); realInterval(tick, 22);
}

(async () => {
  const b = await chromium.launch(), t0 = Date.now(), c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch }), p = await c.newPage(), errs = [];
  p.on('pageerror', e => errs.push('page error: ' + e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text()); }); p.on('requestfailed', r => errs.push('missing file: ' + r.url().slice(0, 140)));
  await p.addInitScript(prepare, { speed, seed, mem: { sound: arg('sound', '') === 'on', music: true, voice: false, count: people, level, rounds, people: [{ name: 'Ava', avatar: 'duck' }, { name: 'Ben', avatar: 'cat' }, { name: 'Grandma Rose', avatar: 'ukulele' }] } });
  await p.goto(url); await p.waitForSelector('#app[data-scene=title]', { timeout: 20000 }); if (shots) fs.mkdirSync(shots, { recursive: true }); const snap = async n => { if (shots) await p.screenshot({ path: path.join(shots, n + '.png') }); };
  if (shots) await p.waitForTimeout(700); await snap('00-title'); await p.click('#playBtn'); if (shots) await p.waitForTimeout(700); await snap('01-setup'); await p.click('#startBtn'); await p.evaluate(agent, { speed, wantShots: !!shots, skill: +arg('skill', 1) });
  let k = 2, r; for (; ;) { r = await p.evaluate(() => ({ shot: report.shot, done: report.done })); if (r.shot) { await snap(String(k++).padStart(2, '0') + '-' + r.shot); await p.evaluate(() => { report.shot = null; }); } if (r.done || Date.now() - t0 > limit * 1000) break; await p.waitForTimeout(40); }
  const out = await p.evaluate(() => ({ log: report.log, bad: [...report.bad], done: report.done, total: report.total, phase: StarlightSpin.game && StarlightSpin.game.s.phase, round: StarlightSpin.game && StarlightSpin.game.s.round })); await b.close(); const l = out.log, fail = [...errs, ...out.bad];
  console.log(`${W}x${H} people ${people} level ${level} rounds ${rounds} seed ${seed}: ${out.done ? 'finished' : `STILL PLAYING (${out.phase}, round ${out.round})`} in ${((Date.now() - t0) / 1000).toFixed(0)} s | turns ${l.turns}, spins ${l.spins}, letters ${l.letters}, vowels ${l.vowels}, solves ${l.solves}, buzzes ${l.burst}, out loud ${l.spoken}, clues ${l.hints}, changed mind ${l.cancels}, checks ${l.checks}, smallest key ${l.minKey} px`);
  if (out.total) console.log('   ' + out.total.join(' | ')); console.log(fail.length ? fail.slice(0, 14).map(x => '   PROBLEM ' + x).join('\n') : '   no problems'); process.exit(fail.length || !out.done ? 1 : 0);
})().catch(e => { console.log('FAILED ' + e.message); process.exit(1); });
