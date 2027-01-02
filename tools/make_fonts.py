"""サイトの文字（丸ゴシック Rounded M+ 1c）を、軽い形に作り直す道具。
使い方: python tools/make_fonts.py   （fonttools と brotli が必要）
index.html・how.html・news/ で使っている字だけを rmp-*.woff2 に、残りの字を rmp-*-rest.woff2 に分ける。
文章を直したあとに動かさなくても、残りの字のほうが自動で読みこまれるので、表示はくずれない。"""
import html, os, pathlib, re
from fontTools import subset
from fontTools.ttLib import TTFont
root = pathlib.Path(__file__).resolve().parent.parent
fonts = next(d for d in (pathlib.Path("C:/Windows/Fonts"), pathlib.Path(os.environ["LOCALAPPDATA"]) / "Microsoft/Windows/Fonts") if (d / "rounded-mplus-1c-medium.ttf").exists())
out = root / "assets/fonts"
text = html.unescape(re.sub(r"<!--.*?-->", "", "".join(p.read_text("utf-8") for p in [root / "index.html", root / "how.html", *sorted((root / "news").glob("*.html"))]), flags=re.S))
used = {ord(c) for c in text if c > " "} | set(range(0x20, 0x7F)) | set(range(0x3041, 0x30FF))
jis = set()
for a in range(0xA1, 0xFF):
    for b in range(0xA1, 0xFF):
        try: jis.add(ord(bytes([a, b]).decode("euc_jp")))
        except (UnicodeDecodeError, TypeError): pass
css = ["/* tools/make_fonts.py が作るファイル。手で直さない */"]
for name, w in (("medium", 500), ("heavy", 800)):
    src = fonts / f"rounded-mplus-1c-{name}.ttf"
    have = set(TTFont(src).getBestCmap())
    if w == 500: print("この書体に無い字:", [chr(c) for c in sorted(used - have)])
    rest = (jis - used) & have
    for chars, tail in ((used & have, ""), (rest, "-rest")):
        o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["kern", "palt", "vert"]; o.hinting = False
        f = subset.load_font(str(src), o); s = subset.Subsetter(o); s.populate(unicodes=chars); s.subset(f)
        p = out / f"rmp-{name}{tail}.woff2"; subset.save_font(f, str(p), o); print(p.name, len(chars), p.stat().st_size)
    r, cs = [], sorted(rest)
    i = 0
    while i < len(cs):
        j = i
        while j + 1 < len(cs) and cs[j + 1] == cs[j] + 1: j += 1
        r.append(f"U+{cs[i]:X}" + (f"-{cs[j]:X}" if j > i else "")); i = j + 1
    css.append(f'@font-face{{font-family:"RMPR";font-weight:{w};font-display:swap;src:url(../fonts/rmp-{name}-rest.woff2) format("woff2");unicode-range:{",".join(r)}}}')
(root / "assets/css/fonts-rest.css").write_text("\n".join(css) + "\n", "utf-8")

# 見出しの文字（源暎ぽっぷる。SIL Open Font License 1.1）。使っている字だけを入れる。書体の決まりで、作り直した物には元の名前を付けない
o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["kern", "palt", "vert"]; o.hinting = False
f = subset.load_font(str(fonts / "GenEiPOPle-Bk.ttf"), o); s = subset.Subsetter(o); s.populate(unicodes=used); s.subset(f)
for r in f["name"].names:
    if r.nameID in (1, 3, 4, 6, 16): r.string = "GDPop"
subset.save_font(f, str(out / "gdpop.woff2"), o); print("gdpop", (out / "gdpop.woff2").stat().st_size)
