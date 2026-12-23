# Starlight Spin

A family word game for one to three players. Spin the wheel, call letters, buy vowels, solve the puzzle, then play a grand finale against the bell. Robots Blip, Luna and Tock fill any empty seats.

It is an original game with its own name, host, robots, wheel, prizes, art, music and sounds.

## Play

Double-click `starlight-spin.html` in the folder above. It is one file and needs no internet connection. To work on the game, open `index.html` in this folder instead.

| | |
|---|---|
| Players | 1, 2 or 3 people. Robots take the other seats. |
| Levels | Little Kids (short phrases, spoken clues, no time limit), Family, Expert |
| Length | 1, 3 or 5 rounds, then the finale |
| Keys | Space spins, V buys a vowel, S solves, H asks for a clue, A to Z pick letters, Enter submits |
| Buzzers | Space with one person, Q and P with two, Q, V and P with three |

Names, pictures, settings, family puzzles and an unfinished game are remembered in the browser on that device and are not sent anywhere.

## Files

| File | What it does |
|---|---|
| `src/engine.js` | The rules and the robot players. No page code, so it can be tested alone. |
| `src/puzzles.js` | 501 puzzles in 18 categories, 64 finale puzzles, and the code that lays them out on the board |
| `src/ui.js`, `src/board.js`, `src/wheel.js` | Screens and controls, the letter board and co-host, the wheel |
| `src/audio.js` | Every sound and tune, made live with Web Audio |
| `src/main.js` | Start-up, player set-up, and what is remembered |
| `tools/build.py` | Packs everything into `starlight-spin.html`. Run it after any change. |

To add puzzles, edit `src/puzzles.js`: each line is `{cat, level, text, clue}`. Words can have up to 12 letters.

## Tests

    node tests/simulate.js 100                       rules: thousands of turns at every level and length
    node tests/play.js --people 2 --size 390x844     whole games in a real browser, pressing the real buttons
    node tests/features.js                           keyboard, saved games, family puzzles, photos, pausing, rotation

The browser tests need [Playwright](https://playwright.dev).

## Credits

Photographs are in the public domain: Carol M. Highsmith Archive, Library of Congress, Prints and Photographs Division, and NASA. Each one is listed in `assets/CREDITS.md`.

The stage, board, wheel, robots, buttons and co-host were rendered in Blender for this game. Stella was built with MakeHuman (MPFB) and its CC0 assets, with the hairstyle "elvs_50s_updo" by Elvaerwyn, CC BY. Models and lighting from Poly Haven are CC0.

Fonts are Jost, Limelight and League Gothic, under the SIL Open Font License (see `assets/fonts/`).
