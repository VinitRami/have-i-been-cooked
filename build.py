"""src/*.html + shared head, header and footer -> out/

python3 build.py                      the plain site, for a look on your own computer
python3 build.py https://host/path/   the site for that address: canonical links, share tags and a content security policy
python3 build.py --artifact           the site for a claude.ai page
"""
import base64, hashlib, pathlib, re, shutil, sys
MODE = sys.argv[1] if len(sys.argv) > 1 else ''; URL = MODE.rstrip('/') + '/' if MODE.startswith('https://') else ''
if MODE and not URL and MODE != '--artifact': sys.exit(__doc__)
if URL and not re.match(r'https://[\w-]+(\.[\w-]+)+(:\d+)?/', URL): sys.exit(f'"{MODE}" is not a full address. On Vercel, turn on "Automatically expose System Environment Variables" in the project settings.')
here = pathlib.Path(__file__).parent; src, out = here / 'src', here / 'out'
NAV = [('check', 'check.html', 'Check a cookie'), ('faq', 'faq.html', 'FAQ'), ('privacy', 'privacy.html', 'Privacy'), ('about', 'about.html', 'About'), ('contact', 'contact.html', 'Contact')]
EARLY = "<script>{const r=document.documentElement;r.classList.add('js');try{const t=localStorage.getItem('hibc-theme');if(t==='light'||t==='dark')r.dataset.theme=t;r.dataset.level=localStorage.getItem('hibc-level')==='t'?'t':'s'}catch{r.dataset.level='s'}}</script>"
ARTIFACT = '''
<meta name="claude:search" content="A free cookie checker. Paste a cookie or type its name to see what it is for, if it is safe and how to fix it. The result is raw, toasted or cooked, and you can read it in simple words or in technical detail. The check runs in your browser. A browser extension is coming soon.">
<meta name="claude:viewport-fit-sides" content="cover">'''
def extra(page, title, desc):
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
def header(cur):
    here_ = ' aria-current="page"'
    links = ''.join(f'<a href="{h}"{here_ if k == cur else ""}>{t}</a>' for k, h, t in NAV)
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="site">
<div class="wrap bar">
<a class="brand" href="index.html" aria-label="Have I Been Cooked? Home"><img src="img/icon.svg" alt="" width="26" height="26"><span class="long">Have I Been Cooked?</span><span class="short">Cooked?</span></a>
<nav class="nav" id="nav" aria-label="Main">{links}</nav>
<button class="switch" id="level" type="button" role="switch" aria-checked="false" aria-label="Technical explanations"><span class="o s">Simple words</span><span class="tk" aria-hidden="true"></span><span class="o t">Technical</span></button>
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
<nav aria-label="Help"><h2>Help</h2><a href="faq.html">FAQ</a><a href="contact.html">Contact</a><a href="contact.html#bug">Report a bug</a><a href="contact.html#security">Report a security issue</a></nav>
<nav aria-label="Legal"><h2>Legal</h2><a href="privacy.html">Privacy policy</a><a href="terms.html">Terms of use</a><a href="terms.html#licence">Licence and credits</a><a href="terms.html#copyright">Copyright</a></nav>
</div>
<div class="fbase">
<p>© 2026 Vinit Rami. All rights reserved for the text, design and images on this website. The extension's code is under the MIT licence. Chrome, Edge and Brave are trademarks of their owners. This project is not affiliated with or endorsed by Google, Microsoft or Brave.</p>
<div class="theme" role="radiogroup" aria-label="Colour theme"><button type="button" role="radio" data-v="system" aria-checked="true">System</button><button type="button" role="radio" data-v="light" aria-checked="false" tabindex="-1">Light</button><button type="button" role="radio" data-v="dark" aria-checked="false" tabindex="-1">Dark</button></div>
</div>
</div>
</footer>
<button class="up" id="up" type="button" aria-label="Back to top"><img src="img/up.webp" alt="" width="60" height="60" loading="lazy" decoding="async"></button>
<script src="site.js"></script>'''
if out.exists(): shutil.rmtree(out)
shutil.copytree(src, out, ignore=shutil.ignore_patterns('parts'))
PARTS = {k: (src / 'parts' / k).read_text() for k in ('checker.html', 'checker.css', 'checker-scripts.html')}
def checker(m):  # the same checker on the home page and on check.html; only the heading level and the image loading differ
    return PARTS['checker.html'].replace('{H}', m.group(1)).replace('{LOAD}', ' loading="lazy"' if m.group(2) == 'lazy' else '')
for p in sorted(out.glob('*.html')):
    s = p.read_text(); m = re.search(r'<!--HEAD\|(.*?)\|(.*?)-->', s, re.S)
    s = s.replace(m.group(0), head(*m.groups()) + extra(p.name, *m.groups()))
    s = re.sub(r'<!--CHECKER\|(h\d)\|(\w+)-->', checker, s.replace('/*CHECKER*/', PARTS['checker.css']).replace('<!--CHECKER SCRIPTS-->\n', PARTS['checker-scripts.html']))
    s = re.sub(r'<!--HEADER\|(\w*)-->', lambda m: header(m.group(1)), s).replace('<!--FOOTER-->', FOOTER)
    assert not re.search(r'<!--(HEAD|FOOTER|CHECKER)|/\*CHECKER|\{H\}|\{LOAD\}', s); p.write_text(policy(s) if URL else s)
if URL: shutil.copy(here / 'docs/readme/social-preview.png', out / 'img/share.png')
print('built', len(list(out.rglob('*.*'))), 'files')
