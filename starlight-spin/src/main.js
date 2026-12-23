/* Starlight Spin: start-up, the title and player screens, and what the game remembers on this device. */
(function () {
  'use strict';
  const S = window.SPIN, A = window.Assets, P = window.PUZZLES, $ = id => document.getElementById(id), KEY = 'starlight-spin.v1';
  const NAMES = ['Player 1', 'Player 2', 'Player 3'], BOTS = ['blip', 'luna', 'tock'];

  /* ---- memory: small conveniences only, and the game works fine without it ---- */
  const mem = { sound: true, music: true, voice: true, fast: false, count: 1, level: 1, rounds: 3, people: [{ name: '', avatar: 'duck' }, { name: '', avatar: 'gnome' }, { name: '', avatar: 'elephant' }], recent: [], own: '', saved: null, best: null };
  const load = () => { try { Object.assign(mem, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* private window or blocked storage */ } };
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* carry on without saving */ } };

  function start(hot) {
    const root = document.documentElement.style, css = { '--btn-ruby': 'ui_btn_ruby', '--btn-emerald': 'ui_btn_emerald', '--btn-sapphire': 'ui_btn_sapphire', '--btn-amber': 'ui_btn_amber', '--btn-violet': 'ui_btn_violet', '--panel': 'ui_panel', '--plate': 'ui_plate', '--k-ivory': 'ui_key_ivory', '--k-gold': 'ui_key_gold', '--k-dark': 'ui_key_dark', '--k-hot': 'ui_key_hot', '--t-blank': 'tile_blank', '--t-lit': 'tile_lit', '--t-face': 'tile_face' };
    const abs = n => new URL(A.url(n), document.baseURI).href; for (const k in css) root.setProperty(k, `url("${abs(css[k])}")`);
    A.all(P, S); const snd = new Sound(); let game = null, ui = null;

    const opts = {
      get sound() { return mem.sound; }, get music() { return mem.music; }, get voice() { return mem.voice; }, get fast() { return mem.fast; }, get full() { return !!document.fullscreenElement; },
      set(k, v) { if (k === 'full') { try { const r = v ? document.documentElement.requestFullscreen() : document.exitFullscreen(); if (r && r.catch) r.catch(() => { }); } catch (e) { /* not allowed here */ } return; } mem[k] = v; apply(); store(); },
      save(s) { mem.saved = s ? JSON.parse(JSON.stringify(s)) : null; store(); },
      used(t) { mem.recent.push(t); if (mem.recent.length > 420) mem.recent.splice(0, 120); store(); },
      finished(s, rank) { const top = rank.filter(r => !s.p[r.i].bot)[0]; if (top && (!mem.best || top.total > mem.best.total)) { mem.best = { name: top.name, total: top.total }; store(); } },
      quit() { game = null; ui.cancel(); title(); },
      over(a) { game = null; ui.cancel(); if (a === 'again') begin(); else setup(); }
    };
    const apply = () => { snd.setOn(mem.sound); snd.voiceOn = mem.voice; if (!mem.voice) snd.shutUp(); snd.setMusicOn(mem.music); if (ui) ui.pace = mem.fast ? .62 : 1; };
    ui = new UI(snd, opts); apply();
    try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(() => ({ saved: mem.saved })); } catch (e) { /* only exists on claude.ai */ }

    /* ---- front screen ---- */
    function title() {
      ui.app.dataset.scene = 'title'; ui.app.classList.remove('play'); ui.app.classList.add('hosted'); ui.shot('wide'); ui.sky('sunset'); ui.host.pose('wave'); ui.layout(); ui.hostTitle(); clearTimeout(title.t); title.t = setTimeout(() => ui.app.dataset.scene === 'title' && ui.host.pose('idle'), 3200);
      const s = mem.saved, b = $('contBtn'); b.hidden = !s; if (s) { const who = s.p.filter(p => !p.bot).map(p => p.name).join(' and '); b.textContent = 'Continue last game'; b.title = who; }
      const best = $('bestLine'); best.hidden = !mem.best; if (mem.best) best.textContent = `Family record: ${mem.best.name} with ${cash(mem.best.total)}`; if (snd.ctx) snd.setMusic('title');
    }

    /* ---- who's playing ---- */
    function seg(id, items, get, set) { const box = $(id); box.replaceChildren(...items.map(([v, label, sub]) => el('button', { role: 'radio', 'aria-checked': String(get() === v), id: `${id}-${v}`, on: { click: () => { snd.unlock(); snd.tap(); set(v); store(); seg(id, items, get, set); } } }, label, sub ? el('span', { text: sub }) : null))); }
    function seats() {
      const spare = BOTS.slice(); $('seats').replaceChildren(...[0, 1, 2].map(i => {
        const human = i < mem.count, q = mem.people[i]; let kids; if (human) { const name = el('input', { id: 'name' + i, value: q.name, placeholder: NAMES[i], maxLength: 12, 'aria-label': `Name of player ${i + 1}`, autocomplete: 'off', spellcheck: false, class: q.name.length > 8 ? 'long' : '', on: { input: e => { q.name = e.target.value; e.target.classList.toggle('long', q.name.length > 8); store(); }, keydown: e => { if (e.key === 'Enter') e.target.blur(); } } }); kids = [el('button', { class: 'pic', id: 'pic' + i, 'aria-label': `Change picture for player ${i + 1}`, on: { click: () => face(i) } }, el('img', { src: ui.pic(q.avatar), alt: '' }), el('span', { text: 'Change' })), name]; }
        else { const b = spare[i]; kids = [el('div', { class: 'pic' }, el('img', { src: A.url(`bot_${b}_neutral`), alt: '' })), el('p', {}, S.BOTS[b].name, el('small', { text: 'Robot player' }))]; }
        const seat = el('div', { class: 'seat' }, kids); seat.style.setProperty('--c', ['#ff7357', '#22bdbb', '#9d74ff'][i]); return seat;
      }));
    }
    function setup() {
      ui.app.dataset.scene = 'setup'; ui.app.classList.remove('play', 'hosted'); if (snd.ctx) snd.setMusic('title');
      seg('countSeg', [[1, '1 player', 'plus 2 robots'], [2, '2 players', 'plus 1 robot'], [3, '3 players', 'no robots']], () => mem.count, v => { mem.count = v; seats(); });
      seg('levelSeg', [[1, 'Little Kids', 'short words and clues'], [2, 'Family', 'everyday phrases'], [3, 'Expert', 'long and sneaky']], () => mem.level, v => { mem.level = v; });
      seg('roundSeg', [[1, 'Quick', 'about 5 minutes'], [3, 'Full show', 'about 12 minutes'], [5, 'Marathon', 'about 20 minutes']], () => mem.rounds, v => { mem.rounds = v; });
      const n = own().good.length; $('ownBtn').textContent = n ? `Your own family puzzles (${n})` : 'Add your own family puzzles'; seats();
    }
    /* Choose a picture, or use a photo that never leaves this device. */
    async function face(i) {
      const q = mem.people[i]; let done; const grid = el('div', { class: 'pick' }, A.avatars.map(a => el('button', { 'aria-pressed': String(q.avatar === a), 'aria-label': a, on: { click: () => { q.avatar = a; done(); } } }, el('img', { src: A.url('av_' + a), alt: '' }))));
      const file = el('input', { type: 'file', accept: 'image/*', id: 'photoFile', hidden: true, on: { change: async e => { const f = e.target.files[0]; if (!f) return; try { q.avatar = await shrink(f); done(); } catch (x) { note.textContent = 'That picture would not open. Please try another one.'; } } } }), note = el('p', { class: 'center', text: 'Your photo stays on this device.', style: 'font-size:15px;opacity:.85' });
      grid.append(el('button', { class: 'up', on: { click: () => file.click() } }, 'Use a photo')); done = () => { snd.ding(2); store(); ui.closeNow && ui.closeNow('ok'); }; await ui.dialog({ title: 'Pick a picture', width: 640, body: el('div', {}, grid, file, note), buttons: [{ id: 'ok', text: 'Done', color: 'violet' }], esc: 'ok' }); seats();
    }
    function shrink(f) { return new Promise((ok, no) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const s = Math.min(im.width, im.height), c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(im, (im.width - s) / 2, Math.max(0, (im.height - s) * .35), s, s, 0, 0, 256, 256); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .84)); }; im.onerror = no; im.src = u; }); }
    /* Family puzzles typed by a grown-up, one per line. */
    function own(text = mem.own) { const good = [], bad = []; for (const raw of String(text).split('\n')) { const t = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019]/g, "'").replace(/[\u2013\u2014]/g, '-').toUpperCase().replace(/&/g, ' AND ').replace(/[^A-Z' -]/g, ' ').replace(/\s+/g, ' ').trim(); if (!raw.trim()) continue; const n = t.replace(/[^A-Z]/g, ''); if (n.length > 3 && new Set(n).size > 2 && P.layout(t)) good.push({ cat: 'family', level: 0, text: t, clue: '' }); else bad.push(raw.trim()); } return { good, bad }; }
    async function ownPuzzles() {
      const box = el('textarea', { id: 'ownText', value: mem.own, placeholder: 'GRANDMA MAKES THE BEST PANCAKES\nBUSTER ATE MY SANDWICH', 'aria-label': 'Family puzzles, one per line' }), msg = el('p', { text: '' }), check = () => { const r = own(box.value); msg.textContent = r.bad.length ? `Too long or too short for the board: ${r.bad.slice(0, 2).join(', ')}` : r.good.length ? `${r.good.length} ready to play.` : 'One puzzle on each line. Words can have up to 12 letters.'; }; box.addEventListener('input', check); check();
      await ui.dialog({ title: 'Your family puzzles', width: 640, body: el('div', {}, el('p', { text: 'Use pet names, family jokes or tonight\'s dinner. These get played first, and they stay on this device.' }), box, msg), buttons: [{ id: 'ok', text: 'Save', color: 'ruby', big: 1 }] }); mem.own = box.value; store(); setup();
    }

    /* ---- play ---- */
    function begin(state) {
      snd.unlock(); apply(); ui.cancel(); const players = [0, 1, 2].map(i => i < mem.count ? { name: (mem.people[i].name || '').trim() || NAMES[i], avatar: mem.people[i].avatar } : { name: S.BOTS[BOTS[i]].name, bot: BOTS[i], avatar: BOTS[i] });
      const g = game = new S.Engine({ cfg: { players, level: mem.level, rounds: mem.rounds }, state, puzzles: P.list, finals: P.finale, layout: P.layout, ui, recent: mem.recent.slice(), custom: own().good }); app.game = g;
      g.run().catch(e => { if (game !== g) return; console.error(e); ui.cancel(); ui.dialog({ title: 'Something went wrong', body: el('p', { class: 'center', text: 'Sorry about that! Your game was saved, so you can carry on from the start of the last turn.' }), buttons: [{ id: 'ok', text: 'Back to the front screen', color: 'ruby', big: 1 }] }).then(() => opts.quit()); });
    }

    $('logo').src = A.url('ui_logo');
    $('playBtn').addEventListener('click', () => { snd.unlock(); snd.play(() => snd.fanfare('start')); setup(); });
    $('contBtn').addEventListener('click', () => { if (mem.saved) { snd.unlock(); begin(JSON.parse(JSON.stringify(mem.saved))); } });
    $('howBtn').addEventListener('click', () => { snd.unlock(); ui.howTo(); });
    $('backBtn').addEventListener('click', () => { snd.tap(); title(); });
    $('startBtn').addEventListener('click', () => begin());
    $('ownBtn').addEventListener('click', () => { snd.unlock(); ownPuzzles(); });
    addEventListener('pointerdown', () => { if (snd.ctx) snd.unlock(); }, true);
    document.addEventListener('visibilitychange', () => { if (document.hidden) snd.shutUp(); });

    const app = window.StarlightSpin = { ui, snd, mem, opts, begin, title, setup, own, game: null };
    /* The save is read after the pictures are in, and never in the first moments: a page opened as a file can be given
       an empty, disconnected store if it looks too early, and then names and saved games seem to be gone. */
    const recall = () => { load(); if (hot && hot.saved) mem.saved = hot.saved; if (mem.saved && mem.saved.v !== 2) mem.saved = null; apply(); };
    Promise.all([A.preload(A.names, f => { $('meter').style.width = 4 + f * 96 + '%'; }), new Promise(r => setTimeout(r, 350))]).then(() => { recall(); if (ui.app.dataset.scene === 'load') title(); });
  }
  const hot = window.claude && window.claude.hot; if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
