/* Differential fuzz: the same Set-Cookie bytes go to real Chromium and to engine.js; every disagreement is printed.
   node chrome-diff.cjs [cases] [seed]   ~15 cases per navigation (a redirect chain), each case on its own registrable domain */
const tls = require('tls'), lab = require('./lab.cjs'), C = require('../src/engine.js');
const N = +(process.argv[2] || 1500), SEED = +(process.argv[3] || 1), CHAIN = 15, PAR = 6;
let s = SEED * 2654435761 >>> 0; const rnd = () => ((s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s), ((s ^ s >>> 14) >>> 0) / 4294967296));
const pick = (a) => a[Math.floor(rnd() * a.length)], maybe = (p, x, y = '') => rnd() < p ? (typeof x === 'function' ? x() : x) : y;
const WS = ['', '', '', '', ' ', '  ', '\t', ' \t'], CASE = (w) => rnd() < .7 ? w : rnd() < .5 ? w.toUpperCase() : w.toLowerCase();
const junk = () => Array.from({ length: Math.floor(rnd() * 7) }, () => pick([...'abzAZ09-_.!#$%&\'*+^`|~()<>@:\\"/[]?{} ,=', 'é', '🍪', '%41', '%zz', '\t'])).join('');
const nameOf = () => pick([() => 'sid', () => 'a', () => '__Host-id', () => '__host-ID', () => '__Secure-x', () => '__SECURE-x', () => '__Host-Http-t', () => '__Http-t', () => '__http-q', () => '__Host', () => '__Host-', () => '', () => junk(), () => 'n'.repeat(pick([1, 64, 4090, 4096]))])();
const valOf = () => pick([() => '1', () => '', () => '"q v"', () => 'a=b=c', () => junk(), () => '__Host-x', () => '__Secure-', () => 'v'.repeat(pick([10, 1024, 4000, 4093, 4096, 4097]))])();
const dates = () => pick([() => new Date(Date.now() + rnd() * 9e10).toUTCString(), () => new Date(Date.now() - rnd() * 9e10).toUTCString(), () => 'Wed, 09 Jun 2027 10:18:14 GMT', () => 'Wed, 09-Jun-27 10:18:14 GMT', () => '9 june 2027 1:2:3', () => 'Jun 9 10:18:14 2027', () => '2027-06-09T10:18:14Z', () => '09 Jun 2027', () => '10:18:14 31 Feb 2027', () => '30 Feb 2027 1:1:1', () => '1 Jan 1970 00:00:00', () => 'Thu, 01 Jan 1970 00:00:01 GMT', () => '1 Jan 1600 0:0:0', () => '1 Jan 69 1:1:1', () => '1 Jan 70 1:1:1', () => '1 Jan 9999 23:59:59', () => '24:00:00 1 Jan 2027', () => 'soon', () => '', () => '0', () => 'Fri, 07 Aug 2027 08:04:19 +0530', () => '7 Aug 2027 08:04:19pm', () => '007 Aug 2027 08:04:19', () => '7 Aug 02027 08:04:19', () => '9th Jun 2027 1:2:3', () => '1:2 9 Jun 2027', () => '1:2:3:4 9 Jun 2027', () => '001:2:3 9 Jun 2027', () => '9 Juniper 2027 1:2:3', () => '9 Jun 12027 1:2:3', () => '9 Jun 100 1:2:3', () => '9 Jun 5 1:2:3', () => 'Jun 2027 9 1:2:3', () => '2027 9 Jun 1:2:3', () => '9 Jun 2027 1:2:3 2028 8 Jul', () => '9.Jun.2027.1:2:3', () => '9_Jun_2027_1:2:3', () => '9/Jun/2027/23:59:60', () => 'x9 Jun 2027 1:2:3', () => `${pick(['1', '31', '0', '32', '9'])}${pick([' ', '-', ',', '  '])}${pick(['Jan', 'feb', 'APR', 'Sept', 'mai'])}${pick([' ', '-', '.'])}${pick(['27', '2028', '3000', '99', '0', '1599'])} ${pick(['0:0:0', '23:59:59', '7:7:7', '12:60:00'])} ${pick(['GMT', 'UTC', '', 'PST'])}`])();
const attr = (h, d) => pick([() => CASE('Secure'), () => CASE('Secure'), () => CASE('Secure') + '=' + pick(['', 'false', '0']), () => CASE('HttpOnly'), () => CASE('HttpOnly'), () => 'HttpOnly=no',
  () => CASE('SameSite') + '=' + pick(['Lax', 'Strict', 'None', 'none', 'LAX', '', 'foo', ' None', 'None ']), () => 'SameSite', () => CASE('Path') + '=' + pick(['/', '/', '/', '/a', '/a/b/', '', 'a', '//', '/ x', '/é', '/%7e', '"/"']), () => 'Path',
  () => CASE('Domain') + '=' + pick([d, d, '.' + d, h, '.' + h, 'x.' + h, 'other.com', 'com', '.com', '', '.', '..' + d, d + '.', d.toUpperCase(), 'co.uk', ' ' + d, '127.0.0.1', '*.' + d, d + ':443', 'https://' + d, d.replace('.', '..'), 'c\u00e9.com', '%63' + d.slice(1), d + '/']), () => 'Domain',
  () => CASE('Max-Age') + '=' + pick(['0', '-1', '60', '3600', '34560000', '34560001', '63072000', '99999999999', '9'.repeat(30), '-', '', '1.5', '+5', '1e3', ' 60', '60 ', 'abc', '007', '-0']), () => 'Max-Age',
  () => CASE('Expires') + '=' + dates(), () => CASE('Expires') + '=' + dates(), () => CASE('Partitioned'), () => 'Priority=High', () => junk() + '=' + junk(), () => '', () => ' ', () => '=', () => 'Foo', () => 'Path=/' + 'p'.repeat(pick([1022, 1023, 1024, 1100]))])();
const SP = () => pick(WS);
function make(i) {
  const d = `c${i}x${SEED}.com`, h = pick([`a.${d}`, d, `b.a.${d}`]), p = pick(['/', '/a', '/a/b', '/a/b/']);
  let line = SP() + nameOf() + SP() + maybe(.95, '=') + SP() + valOf() + SP();
  for (let k = Math.floor(rnd() * 6); k--;) line += ';' + SP() + attr(h, d) + SP();
  line = line.replace(/[\r\n\0]/g, '');
  return { i, d, h, p, line };
}
(async () => {
  const crt = lab.cert();
  const cases = Array.from({ length: N }, (_, i) => make(i)), by = new Map(cases.map((c) => [c.h, c]));
  const srv = tls.createServer({ key: crt.key, cert: crt.cert }, (k) => {
    k.on('error', () => {}); k.once('data', (b) => {
      const c = by.get((/^host:\s*([^:\r]+)/im.exec(b.toString('latin1')) || [])[1]);
      if (!c) return k.end('HTTP/1.1 404 x\r\ncontent-length: 0\r\nconnection: close\r\n\r\n');
      const n = cases[c.i + 1], go = n && (c.i + 1) % CHAIN ? `Location: https://${n.h}:${srv.address().port}${n.p}\r\n` : '';
      k.end(Buffer.from(`HTTP/1.1 ${go ? 302 : 200} OK\r\nSet-Cookie:${c.line}\r\n${go}content-type: text/plain\r\ncontent-length: 0\r\nconnection: close\r\n\r\n`, 'utf8'));
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port, br = await lab.launch(crt, ['*x*.com', '*.x*.com']);
  const ctx = await br.newContext(), now = Date.now(), jobs = cases.filter((c) => c.i % CHAIN === 0);
  const cdp = await br.newBrowserCDPSession(); let navFail = 0;
  await Promise.all(Array.from({ length: PAR }, async () => { const p = await ctx.newPage(); for (let j; (j = jobs.shift());) await p.goto(`https://${j.h}:${port}${j.p}`, { timeout: 5000 }).catch((e) => { if (!navFail++) console.log('first failure:', e.message.slice(0, 300)); }); }));
  const { browserContextIds } = await cdp.send('Target.getBrowserContexts');
  const got = (await cdp.send('Storage.getCookies', { browserContextId: browserContextIds[0] })).cookies, jar = new Map();
  for (const g of got) { const m = /(c\d+x\d+\.com)$/.exec(g.domain); if (m) jar.set(m[1], g); }
  const readAt = Date.now(); let bad = 0, kept = 0, shortLived = 0; const kinds = {};
  for (const c of cases) {
    const e = C.parseSetCookie(c.line, { host: c.h, https: true, path: c.p, now }), g = jar.get(c.d), want = e.keep && !e.deletes, diff = [];
    if (g) kept++;
    if (e.keep && e.life !== null && e.life > 0 && e.expires < readAt + 2000) { shortLived++; continue; } // too brief to be read back reliably
    if (!!g !== want) diff.push(['keep', want ? 'yes' : `no (${e.why || 'deleted'})`, g ? 'yes' : 'no']);
    else if (g) {
      const chk = (k, a, b) => a !== b && diff.push([k, a, b]);
      chk('name', e.name, g.name); chk('value', e.value, g.value); chk('domain', e.hostOnly ? c.h : '.' + e.domain, g.domain);
      if (/^[\x21-\x7e]*$/.test(e.path)) chk('path', e.path, g.path);
      chk('secure', e.secure, g.secure); chk('httpOnly', e.httpOnly, g.httpOnly); chk('sameSite', e.sameSite || undefined, g.sameSite); chk('session', e.life === null, g.session);
      if (!g.session && e.life !== null && Math.abs(g.expires * 1000 - e.expires) > 90000) diff.push(['expires', new Date(e.expires).toISOString(), new Date(g.expires * 1000).toISOString()]);
    }
    if (diff.length) { bad++; const k = diff.map((d) => d[0]).join('+'); (kinds[k] = kinds[k] || []).push([c.line.length > 170 ? c.line.replace(/(.)\1{20,}/g, (m, x) => `${x}{${m.length}}`) : c.line, c.h, c.p, JSON.stringify(diff)]); }
  }
  console.log(`seed ${SEED}: ${N} cases, Chrome ${br.version()}, kept ${kept}, too short-lived to compare ${shortLived}, failed navigations ${navFail}, disagreements ${bad}`);
  for (const [k, v] of Object.entries(kinds)) { console.log(`\n## ${k}: ${v.length}`); v.sort((a, b) => a[0].length - b[0].length).slice(0, +(process.env.SHOW || 5)).forEach((x) => console.log('  ', JSON.stringify(x[0]), x[1], x[2], x[3])); }
  await br.close(); srv.close(); process.exit(bad || navFail ? 1 : 0);
})();
