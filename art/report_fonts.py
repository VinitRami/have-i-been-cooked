"""src/fonts/*.woff2 -> src/data/report-fonts.json, the four fonts inside a downloaded report

pip install fonttools brotli
python3 art/report_fonts.py

A PDF can't use the website's font files, so this cuts out one weight and width of each and keeps only the letters
a PDF text can have (Windows-1252). The browser loads the result when someone presses "Download the report"."""
import base64, io, json, pathlib
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
SRC = pathlib.Path(__file__).parent.parent / 'src'
FONTS = {'head': ('archivo.woff2', {'wght': 850, 'wdth': 72}), 'text': ('archivo.woff2', {'wght': 420, 'wdth': 100}), 'bold': ('archivo.woff2', {'wght': 700, 'wdth': 96}), 'mono': ('plex-mono-500.woff2', None)}
LETTERS = {c: ord(bytes([c]).decode('cp1252')) for c in range(32, 256) if c not in (127, 129, 141, 143, 144, 157)}
out = {}
for key, (name, axes) in FONTS.items():
    f = TTFont(SRC / 'fonts' / name)
    if axes: f = instancer.instantiateVariableFont(f, axes)
    o = subset.Options(hinting=False, layout_features=[], name_IDs=[], notdef_outline=True); o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'STAT', 'OS/2', 'DSIG', 'gasp', 'meta']
    s = subset.Subsetter(o); s.populate(unicodes=LETTERS.values()); s.subset(f)
    cmap, hmtx, head, hhea = f.getBestCmap(), f['hmtx'], f['head'], f['hhea']; assert head.unitsPerEm == 1000
    f.flavor = None; b = io.BytesIO(); f.save(b)
    out[key] = {'widths': [hmtx[cmap[LETTERS[c]]][0] if LETTERS.get(c) in cmap else 0 for c in range(32, 256)], 'box': [head.xMin, head.yMin, head.xMax, head.yMax], 'up': hhea.ascent, 'down': hhea.descent, 'file': base64.b64encode(b.getvalue()).decode()}
    print(key, len(b.getvalue()), 'bytes', sorted(f.keys()))
p = SRC / 'data/report-fonts.json'; p.write_text(json.dumps(out, separators=(',', ':'))); print(p.stat().st_size, 'bytes in total')
