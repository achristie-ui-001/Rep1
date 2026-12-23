#!/usr/bin/env python3
"""Puts the whole game into one file that opens with a double click.

    python3 tools/build.py            writes ../starlight-spin.html
    python3 tools/build.py --fonts    also rebuilds src/fonts.css from assets/fonts
"""
import base64, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent.parent
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()

FONTS = [("Jost", "jost", "100 900"), ("Limelight", "limelight", "400"), ("League Gothic", "league-gothic", "400")]

def fonts():
    css = "/* Jost, Limelight and League Gothic, all under the SIL Open Font License. Made by tools/build.py --fonts */\n"
    for family, file, weight in FONTS:
        css += f'@font-face{{font-family:"{family}";font-weight:{weight};font-display:block;src:url(data:font/woff2;base64,{b64(HERE / "assets/fonts" / (file + ".woff2"))}) format("woff2")}}\n'
    (HERE / "src/fonts.css").write_text(css)

def single():
    html = (HERE / "index.html").read_text()
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: "<style>\n" + (HERE / m[1]).read_text() + "</style>", html)
    pics = {p.stem: b64(p) for p in sorted((HERE / "assets").glob("*.webp"))}
    data = "<script>window.ASSET_DATA={" + ",\n".join(f'"{k}":"{v}"' for k, v in pics.items()) + "};</script>\n"
    html = html.replace('<script src="src/puzzles.js">', data + '<script src="src/puzzles.js">')
    html = re.sub(r'<script src="([^"]+)"></script>', lambda m: "<script>\n" + (HERE / m[1]).read_text().replace("</script", "<\\/script") + "</script>", html)
    out = HERE.parent / "starlight-spin.html"
    out.write_text(html)
    print(f"{out.name}: {out.stat().st_size / 1048576:.1f} MB, {len(pics)} pictures")

if "--fonts" in sys.argv or not (HERE / "src/fonts.css").exists():
    fonts()
single()
