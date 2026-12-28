"""src/*.html + shared head, header and footer -> out/

python3 build.py                      the plain site, for a look on your own computer
python3 build.py https://host/path/   the site for that address: canonical links, share tags and a content security policy
python3 build.py --artifact           the site for a claude.ai page
"""
import base64, hashlib, pathlib, re, shutil, sys, urllib.parse
MODE = sys.argv[1] if len(sys.argv) > 1 else ''; URL = MODE.rstrip('/') + '/' if MODE.startswith('https://') else ''
if MODE and not URL and MODE != '--artifact': sys.exit(__doc__)
if URL and not re.match(r'https://[\w-]+(\.[\w-]+)+(:\d+)?/', URL): sys.exit(f'"{MODE}" is not a full address. On Vercel, turn on "Automatically expose System Environment Variables" in the project settings.')
here = pathlib.Path(__file__).parent; src, out = here / 'src', here / 'out'
NAV = [('check', 'check.html', 'Check a cookie'), ('guide', 'guide.html', 'How to use'), ('faq', 'faq.html', 'FAQ'), ('privacy', 'privacy.html', 'Privacy'), ('about', 'about.html', 'About'), ('contact', 'contact.html', 'Contact')]
EARLY = "<script>{const r=document.documentElement;r.classList.add('js');try{const t=localStorage.getItem('hibc-theme');if(t==='light'||t==='dark')r.dataset.theme=t;r.dataset.level=localStorage.getItem('hibc-level')==='t'?'t':'s'}catch{r.dataset.level='s'}}</script>"
ARTIFACT = '''
<meta name="claude:search" content="A free cookie checker. Paste a cookie or type its name to see what it is for, if it is safe and how to fix it. The result is raw, toasted or cooked, and you can read it in simple words or in technical detail. The check runs in your browser. A browser extension is coming soon.">
<meta name="claude:viewport-fit-sides" content="cover">'''
ERROR = re.compile(r'[45]\d\d\.html')  # the pages for a wrong address, a closed one, and so on
def extra(page, title, desc):
    if ERROR.fullmatch(page): return '\n<meta name="robots" content="noindex">'
    if MODE == '--artifact': return ARTIFACT if page == 'index.html' else ''
    if not URL: return ''
    at = URL + ('' if page == 'index.html' else page)
    return (f'\n<link rel="canonical" href="{at}">\n<meta property="og:type" content="website">\n<meta property="og:title" content="{title}">\n<meta property="og:description" content="{desc}">\n'
            f'<meta property="og:url" content="{at}">\n<meta property="og:image" content="{URL}img/share.png">\n<meta name="twitter:card" content="summary_large_image">')
def policy(s):  # each inline script is allowed by its own hash, so no other script can run
    own = ' '.join(f"'sha256-{base64.b64encode(hashlib.sha256(m.encode()).digest()).decode()}'" for m in re.findall(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', s, re.S))
    rule = f"default-src 'none'; script-src 'self' {own}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'"
    return s.replace('<meta charset="utf-8">', f'<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="{rule}">', 1)
def head(title, desc):
    return (f'<!DOCTYPE html>\n<html lang="en-IN">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<title>{title}</title>\n<meta name="description" content="{desc}">\n'
            f'<link rel="icon" href="img/icon-32.png">\n<link rel="preload" href="fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="stylesheet" href="site.css">\n{EARLY}')
LAMP = (src / 'parts/lamp.svg').read_text().strip()  # the theme button: a whole cookie by day, a bitten one like a moon by night
def header(cur):
    here_ = ' aria-current="page"'
    links = ''.join(f'<a href="{h}"{here_ if k == cur else ""}>{t}</a>' for k, h, t in NAV)
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="site">
<div class="wrap bar">
<a class="brand" href="index.html" aria-label="Have I Been Cooked? Home"><img src="img/icon.svg" alt="" width="26" height="26"><span class="long">Have I Been Cooked?</span><span class="short">Cooked?</span></a>
<nav class="nav" id="nav" aria-label="Main">{links}</nav>
<button class="switch" id="level" type="button" role="switch" aria-checked="false" aria-label="Technical explanations"><span class="o s">Simple words</span><span class="tk" aria-hidden="true"></span><span class="o t">Technical</span></button>
<button class="lamp" id="theme" type="button" role="switch" aria-checked="false" aria-label="Dark mode">{LAMP}</button>
<button class="menu" id="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="Menu"><span></span><span></span></button>
</div>
</header>'''
FOOTER = '''<footer class="foot">
<div class="wrap">
<div class="fgrid">
<div class="fbrand"><a class="brand" href="index.html"><img src="img/icon.svg" alt="" width="26" height="26">Have I Been Cooked?</a>
<p>See what a cookie is for and if it is safe. The check runs on your own device.</p>
<p class="ver">The browser extension is coming soon.</p></div>
<nav aria-label="Product"><h2>Product</h2><a href="check.html">Check a cookie</a><a href="index.html#anatomy">Parts of a cookie</a><a href="about.html#how">How it works</a><a href="index.html#extension">Browser extension</a></nav>
<nav aria-label="Help"><h2>Help</h2><a href="guide.html">How to use</a><a href="faq.html">FAQ</a><a href="contact.html">Contact</a><a href="contact.html#bug">Report a bug</a><a href="contact.html#security">Report a security issue</a></nav>
<nav aria-label="Legal"><h2>Legal</h2><a href="privacy.html">Privacy policy</a><a href="terms.html">Terms of use</a><a href="terms.html#licence">Licence and credits</a><a href="terms.html#copyright">Copyright</a></nav>
</div>
<div class="fbase">
<p>© 2026 Vinit Rami. All rights reserved for the text, design and images on this website. The extension's code is under the MIT licence. Chrome, Edge, Brave, Firefox and Safari are trademarks of their owners. This project is not affiliated with or endorsed by any of them.</p>
</div>
</div>
</footer>
<button class="up" id="up" type="button" aria-label="Back to top"><img src="img/up.webp" alt="" width="60" height="60" loading="lazy" decoding="async"></button>
<script src="site.js"></script>'''
if out.exists(): shutil.rmtree(out)
shutil.copytree(src, out, ignore=shutil.ignore_patterns('parts'))
PARTS = {k: (src / 'parts' / k).read_text() for k in ('checker.html', 'checker.css', 'checker-scripts.html', 'figure.css')}
def checker(m):  # the same checker on the home page and on check.html; only the heading level and the image loading differ
    return PARTS['checker.html'].replace('{H}', m.group(1)).replace('{LOAD}', ' loading="lazy"' if m.group(2) == 'lazy' else '')
def picture(m):
    """a photograph with labels, from one line for each label: the point|where the line bends|where it ends|title|simple words|technical words"""
    name, alt, left, right = m.group(1).split('|'); svg = labs = pins = legend = ''
    for k, row in enumerate(m.group(2).strip().split('\n')):
        at, bend, end, title, simple, tech = row.split('|'); (x, y), (ex, ey) = (map(int, q.split(',')) for q in (at, end)); d = f'--d:{.15 + .3 * k:.2f}s'; abc = 'ABCD'[k]
        words = f'<b>{title}</b><span data-l="s">{simple}</span><span data-l="t">{tech}</span>'; to_right = ex > int(bend)
        svg += f'<g style="{d}"><polyline class="ld" pathLength="1" style="--len:1" points="{at} {bend},{ey} {end}"/><circle class="mk" cx="{x}" cy="{y}" r="9"/><circle class="dot" cx="{x}" cy="{y}" r="2.5"/></g>\n'
        labs += f'<div class="lab {"" if to_right else "r "}lv" style="{d};top:{ey / 10 - 6:.1f}%;' + (f'left:{ex / 10 + .6:.1f}%;width:{min(29, 99.4 - ex / 10):.1f}%' if to_right else f'right:{100.6 - ex / 10:.1f}%;width:{min(29, ex / 10 - .6):.1f}%') + f'">{words}</div>\n'
        pins += f'<span class="pin" aria-hidden="true" style="left:{x / 10}%;top:{y / 10}%">{abc}</span>'; legend += f'<li><i>{abc}</i><span class="lv">{words}</span></li>\n'
    f = f'img/{name}'; sizes = '(max-width:900px) 100vw, 640px'
    return f'''<figure style="margin:0">
<div class="fig" id="fig">
<img class="lit" fetchpriority="high" src="{f}.webp" srcset="{f}-600.webp 600w, {f}-840.webp 840w, {f}.webp 1200w" sizes="{sizes}" width="1200" height="1200" alt="{alt}" decoding="async">
<svg class="ann" viewBox="0 0 1000 1000" aria-hidden="true">
{svg}</svg>
{labs}{pins}
</div>
<ul class="legend" aria-label="What the letters mark">
{legend}</ul>
<figcaption class="figcap"><span>{left}</span><span>{right}</span></figcaption>
</figure>'''
def from_root(s):
    """an error page is shown at the wrong address itself, which can be /a/b/c, so its links start at the top of the website"""
    top = urllib.parse.urlsplit(URL).path or '/'; own = r'(?!https?:|mailto:|data:|[#/"])'
    s = re.sub(rf'\b(href|src)="{own}', rf'\1="{top}', s); return re.sub(r'\bsrcset="([^"]*)"', lambda m: 'srcset="' + re.sub(rf'(^|, ){own}', rf'\1{top}', m.group(1)) + '"', s)
if MODE == '--artifact':  # a claude.ai page has its own error pages
    for p in [*out.glob('[45]??.html'), *out.glob('img/error-*')]: p.unlink()
for p in sorted(out.glob('*.html')):
    s = p.read_text(); m = re.search(r'<!--HEAD\|(.*?)\|(.*?)-->', s, re.S)
    s = s.replace(m.group(0), head(*m.groups()) + extra(p.name, *m.groups()))
    s = re.sub(r'<!--CHECKER\|(h\d)\|(\w+)-->', checker, s.replace('/*CHECKER*/', PARTS['checker.css']).replace('/*FIGURE*/', PARTS['figure.css'].strip()).replace('<!--CHECKER SCRIPTS-->\n', PARTS['checker-scripts.html']))
    s = re.sub(r'<!--HEADER\|(\w*)-->', lambda m: header(m.group(1)), s).replace('<!--FOOTER-->', FOOTER)
    s = re.sub(r'<!--PICTURE\|(.*?)\n(.*?)-->', picture, s, flags=re.S)
    if ERROR.fullmatch(p.name): s = from_root(s)
    assert not re.search(r'<!--(HEAD|FOOTER|CHECKER|PICTURE)|/\*(CHECKER|FIGURE)\*/|\{H\}|\{LOAD\}', s); p.write_text(policy(s) if URL else s)
if URL: shutil.copy(here / 'docs/readme/social-preview.png', out / 'img/share.png')
print('built', len(list(out.rglob('*.*'))), 'files')
