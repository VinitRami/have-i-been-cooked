/* The README's pictures. First python3 build.py, then:
   1. node scripts/readme-art.cjs shots     real screens of the built site, with a made-up cookie for example.com -> docs/readme/shots/
   2. python art/readme.py hero docs/readme/photos/hero.png 1800 1100 72, and so on: the product photos, with those screens on the devices
   3. node scripts/readme-art.cjs [id]      each section of docs/readme/art.html -> docs/readme/<id>.webp, twice the pixels
   Step 3 alone is enough when only the words change. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), OUT = path.join(R, 'docs/readme'), ONLY = process.argv[2];
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2' };
const LINE = 'Set-Cookie: auth_token=8f3kQ9zL2mN7pR4tV6xY1b; Domain=example.com; Path=/; Max-Age=2592000; Secure; SameSite=Lax';
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(R, path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (!f.startsWith(R) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream' }).end(fs.readFileSync(f)); });
  await new Promise((k) => srv.listen(0, '127.0.0.1', k)); const B = `http://127.0.0.1:${srv.address().port}/`, b = await chromium.launch();
  const shot = async (name, size, top) => {   // top: the part of the page that starts right under the header
    const phone = size.width < 500, c = await b.newContext({ viewport: size, deviceScaleFactor: phone ? 3 : 2, isMobile: phone, hasTouch: phone, colorScheme: 'light', reducedMotion: 'reduce' }), p = await c.newPage();
    if (phone) await (await c.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 54 } });
    await p.goto(`${B}out/check.html`, { waitUntil: 'networkidle' }); await p.fill('#src', LINE); await p.waitForTimeout(800);
    await p.evaluate((q) => { document.activeElement.blur(); document.documentElement.style.scrollBehavior = 'auto'; if (q) scrollTo(0, document.querySelector(q).getBoundingClientRect().top + scrollY - document.querySelector('header').getBoundingClientRect().bottom); }, top); await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(OUT, 'shots', name + '.png') }); await c.close(); };
  if (ONLY === 'shots') { fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true }); const P = { width: 393, height: 852 }; await Promise.all([shot('phone-result', P, '.get'), shot('phone-reason', P, '.fd li'), shot('laptop-check', { width: 1440, height: 900 })]); }
  const conv = await b.newPage(), webp = async (png) => Buffer.from(await conv.evaluate(async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .9).split(',')[1]; }, png.toString('base64')), 'base64');
  const PH = path.join(OUT, 'photos'); fs.mkdirSync(PH, { recursive: true });
  for (const f of fs.readdirSync(PH).filter((f) => f.endsWith('.png'))) { fs.writeFileSync(path.join(PH, f.replace('.png', '.webp')), await webp(fs.readFileSync(path.join(PH, f)))); fs.unlinkSync(path.join(PH, f)); }
  if (ONLY !== 'shots') { const slides = async (scale, list) => { const p = await b.newPage({ viewport: { width: 1400, height: 1200 }, deviceScaleFactor: scale }); await p.goto(B + 'docs/readme/art.html', { waitUntil: 'load' }); await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
    for (const [id, file] of list) { if (ONLY && ONLY !== id) continue; const s = await p.evaluate((o) => { document.body.className = 'one'; for (const e of document.querySelectorAll('.slide')) e.hidden = e.id !== o; const r = document.getElementById(o).getBoundingClientRect(); return { width: Math.round(r.width), height: Math.round(r.height) }; }, id);
      await p.setViewportSize(s); await p.waitForTimeout(150); const png = await p.screenshot({ omitBackground: true }); fs.writeFileSync(path.join(OUT, file), file.endsWith('.png') ? png : await webp(png)); console.log(file, s.width * scale, 'x', s.height * scale); } await p.close(); };
    await slides(2, ['hero', 'how', 'results', 'reason', 'private', 'numbers', 'next'].map((i) => [i, i + '.webp'])); await slides(1, [['social', 'social-preview.png']]); }
  await b.close(); srv.close(); })();
