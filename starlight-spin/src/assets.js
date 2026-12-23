/* Starlight Spin: picture list and loader. In the single-file build the pictures arrive in window.ASSET_DATA. */
(function () {
  'use strict';
  const BOARD = {"cx": [0.09259, 0.16667, 0.24074, 0.31481, 0.38889, 0.46296, 0.53704, 0.61111, 0.68519, 0.75926, 0.83333, 0.90741], "cy": [0.27904, 0.45467, 0.63031, 0.80595], "tw": 0.06519, "th": 0.15722, "ratio": 1.9112, "bulbs": [[0.03037, 0.14306], [0.03037, 0.94193], [0.0665, 0.14306], [0.0665, 0.94193], [0.10262, 0.14306], [0.10262, 0.94193], [0.13875, 0.14306], [0.13875, 0.94193], [0.17487, 0.14306], [0.17487, 0.94193], [0.211, 0.14306], [0.211, 0.94193], [0.24712, 0.14306], [0.24712, 0.94193], [0.28325, 0.14306], [0.28325, 0.94193], [0.31937, 0.14306], [0.31937, 0.94193], [0.3555, 0.14306], [0.3555, 0.94193], [0.39162, 0.14306], [0.39162, 0.94193], [0.42775, 0.94193], [0.46387, 0.94193], [0.5, 0.94193], [0.53613, 0.94193], [0.57225, 0.94193], [0.60838, 0.14306], [0.60838, 0.94193], [0.6445, 0.14306], [0.6445, 0.94193], [0.68063, 0.14306], [0.68063, 0.94193], [0.71675, 0.14306], [0.71675, 0.94193], [0.75288, 0.14306], [0.75288, 0.94193], [0.789, 0.14306], [0.789, 0.94193], [0.82513, 0.14306], [0.82513, 0.94193], [0.86125, 0.14306], [0.86125, 0.94193], [0.89738, 0.14306], [0.89738, 0.94193], [0.9335, 0.14306], [0.9335, 0.94193], [0.96963, 0.14306], [0.96963, 0.94193], [0.03037, 0.8693], [0.96963, 0.8693], [0.03037, 0.79668], [0.96963, 0.79668], [0.03037, 0.72405], [0.96963, 0.72405], [0.03037, 0.65143], [0.96963, 0.65143], [0.03037, 0.57881], [0.96963, 0.57881], [0.03037, 0.50618], [0.96963, 0.50618], [0.03037, 0.43356], [0.96963, 0.43356], [0.03037, 0.36093], [0.96963, 0.36093], [0.03037, 0.28831], [0.96963, 0.28831], [0.03037, 0.21568], [0.96963, 0.21568]]};
  const WHEEL = {"hub": [0.45, 0.32742, 0.1, 0.12097], "pointer": [0.47747, 0.71371, 0.04505, 0.17581], "peg": {"sw": 44, "sh": 64, "dy": 6, "W": 1820, "H": 1240}};
  const AVATARS = ['duck', 'gnome', 'cake', 'treasure', 'ukulele', 'elephant', 'shark', 'cat', 'apple', 'ship', 'megaphone', 'croissant', 'beluga', 'dolphin', 'pony'];
  const POSES = ['idle', 'wave', 'present', 'touch_mid', 'touch_high', 'clap_a', 'clap_b', 'oops', 'cheer'];
  const FIRST = ['stage_sunset', 'ui_logo', 'host_idle', 'host_wave', 'ui_btn_ruby', 'ui_btn_violet', 'ui_btn_sapphire', 'ui_btn_emerald', 'ui_btn_amber', 'ui_panel', 'av_duck', 'av_gnome', 'av_elephant', 'bot_blip_neutral', 'bot_luna_neutral', 'bot_tock_neutral'];
  const cache = {}, waiting = {}, blobs = {};
  const Assets = {
    board: BOARD, wheel: WHEEL, avatars: AVATARS, poses: POSES, names: [],
    url(name) {
      if (blobs[name]) return blobs[name];
      const d = window.ASSET_DATA && window.ASSET_DATA[name]; if (!d) return blobs[name] = 'assets/' + name + '.webp';
      const s = atob(d), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
      return blobs[name] = URL.createObjectURL(new Blob([a], { type: 'image/webp' }));
    },
    img(name) { if (!cache[name]) { const i = cache[name] = new Image(); i.decoding = 'async'; waiting[name] = new Promise(r => { i.onload = () => r(i); i.onerror = () => r(null); }); i.src = this.url(name); } return cache[name]; },
    ready(name) { this.img(name); return waiting[name]; },
    /* Load what the first screen needs, then everything else quietly behind it. */
    async preload(all, tick) {
      let n = 0; const step = () => tick && tick(++n / FIRST.length); await Promise.all(FIRST.map(x => this.ready(x).then(step)));
      const rest = all.filter(x => !cache[x]); let k = 0; const lane = async () => { while (k < rest.length) { const x = rest[k++]; await this.ready(x); } }; this.rest = Promise.all([lane(), lane(), lane(), lane(), lane(), lane()]);
    },
    all(puzzles, spin) {
      const P = ['stage_sunset', 'stage_twilight', 'stage_midnight', 'stage_finale', 'board', 'tile_blank', 'tile_lit', 'tile_face', 'wheel_base', 'wheel_gloss', 'wheel_hub', 'wheel_pointer', 'wheel_pegs', 'ui_logo', 'ui_plate', 'ui_panel', 'ui_star', 'ui_bell', 'ui_trophy', 'ui_key_ivory', 'ui_key_gold', 'ui_key_dark', 'ui_key_hot', 'ui_pod_coral', 'ui_pod_teal', 'ui_pod_violet', 'ic_comet', 'cat_treasure'];
      for (const p of POSES) P.push('host_' + p); for (const a of AVATARS) P.push('av_' + a); for (const b of ['blip', 'luna', 'tock']) for (const m of ['happy', 'neutral', 'sad']) P.push(`bot_${b}_${m}`);
      for (const c of ['ruby', 'sapphire', 'emerald', 'amber', 'violet']) P.push('ui_btn_' + c); for (const k in puzzles.cats) P.push('cat_' + puzzles.cats[k].photo);
      for (const k in spin.PRIZES) P.push('pr_' + k); for (const k of ['car', 'car2', 'earth', 'neon']) P.push('pr_' + k);
      for (const w of ['300', '350a', '350b', '400a', '400b', '450', '500a', '500b', '500c', '550', '600', '650', '700', '800', '900', 'nova2500', 'nova3500', 'nova5000', 'blackhole', 'eclipse', 'comet', 'lucky', 'prize']) P.push('w_' + w);
      return this.names = [...new Set(P)];
    }
  };
  window.Assets = Assets;
})();
