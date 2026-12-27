/* Have I Been Cooked? · the report. One plain description of the result, drawn as a page on the screen and as a PDF file.
   It is made on the visitor's own device. The value of a cookie never gets into it. */
const Report = (() => {
const { T, L, esc, cut, SEV, WHY, STEPS, PURPOSE, whatOf, tagOf, factsOf, nameCard } = Cards;
const names = (a) => a.map((x) => cut(x, 60));
/** r: the answer of the checker. say: the words on the screen, { done, head, sum, site } */
function build(r, rows, say) {
  const t = T(), fixes = new Map(), steps = new Map(), add = (m, k, v) => m.set(k, [...new Set([...(m.get(k) || []), v])]);
  const named = (name) => { const n = nameCard(name, rows); return { name, tag: n.full, about: n.about, step: n.step, facts: n.facts, locks: n.p === 'login' ? 0 : null, found: [] }; };
  const cookies = r.kind === 'name' ? [named(r.name)] : r.reports.map((x) => {
    const c = x.cookie, name = c.name || 'No name'; if (c.bare && !c.told) return named(name);
    const m = Cooked.mend(x), no = x.login ? 1 : 0; // a missing lock is only bad news for a login
    return {
      name, tag: tagOf(x), about: whatOf(x), facts: c.keep ? factsOf(x) : [], step: !c.keep ? null : x.login && x.known && !x.known.key ? 'part' : x.purpose,
      locks: !c.known ? (x.login || x.known ? 0 : null) : [['HttpOnly', 'httponly', c.httpOnly ? 'Yes' : 'No', no && !c.httpOnly], ['Secure', 'secure', c.secure ? 'Yes' : 'No', no && !c.secure], ['SameSite', 'samesite', c.sameSite || 'Not set', 0]].map(([w, k, v, bad]) => (c.blind.includes(k) ? [w, 'Not checked', 0] : [w, v, bad])),
      refused: c.keep ? '' : L(WHY[c.why]), found: x.findings.map((f) => ({ sev: f.sev, word: L(SEV[f.sev]), title: L(f.t), text: L(f.d), fix: f.fix ? L(f.fix) : '' })), line: m ? m.line : '',
    };
  });
  for (const c of cookies) {
    if (c.step) add(steps, c.step, c.name);
    for (const f of c.found) if (f.fix && f.sev !== 'info') add(fixes, f.fix, c.name);
    if (c.refused) add(fixes, t ? 'Correct the line, because browsers refuse it.' : 'Correct the line. Browsers refuse this cookie.', c.name);
  }
  const open = cookies.filter((c) => c.locks === 0).map((c) => c.name), n = r.verdict?.n;
  return {
    ...say, date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), cookies,
    counts: n && cookies.some((c) => c.found.length || Array.isArray(c.locks)) ? ['high', 'medium', 'info'].map((k) => [n[k], L(SEV[k]), k]) : [],
    todo: [...steps].map(([k, who]) => ({ kind: PURPOSE[k === 'part' ? 'login' : k], who: names(who), steps: STEPS[k][t] })), fixes: [...fixes].map(([fix, who]) => ({ fix, who: names(who) })),
    words: { todo: t ? 'Good practice' : 'What you can do', fixes: 'What the website should change', cookies: cookies.length === 1 ? 'The cookie' : `The ${cookies.length} cookies`, about: 'About this report' },
    about: [
      `This report was made on the device where the cookies were checked. The values of the cookies are left out.${r.cut ? ' The pasted text was too long, so only the first part was read.' : ''}`,
      ...(open.length ? [`The safety locks were not checked for ${cut(open.join(', '), 300)}. That part is optional. You can add them on the website, under the result.`] : []),
      'It covers only what was pasted. It can\'t see the website\'s server or its other cookies.',
    ],
  };
}
const locksOf = (c) => (c.locks === 0 ? [['HttpOnly', 'Not checked'], ['Secure', 'Not checked'], ['SameSite', 'Not checked']] : c.locks || []);
const COLOUR = { cooked: 'cook', toasted: 'toast', raw: 'raw' };

/* ---------------------------------------------------------------- on the screen */
function html(m, pic) {
  const who = (a) => `<span class="who">${a.map((x) => `<code>${esc(x)}</code>`).join(' ')}</span>`, dl = (a) => `<dl class="rf">${a.map(([k, v, bad]) => `<div><dt>${esc(k)}</dt><dd${bad ? ' class="bad"' : ''}>${esc(v)}</dd></div>`).join('')}</dl>`;
  return `<article class="sheet"><header class="mast"><b>Have I Been Cooked?</b><span>${m.site ? `${esc(m.site)}, ` : ''}${m.site ? 'cookie' : 'Cookie'} report, ${m.date}</span></header>
    <div class="rv"><div><h2 style="color:var(--${COLOUR[m.done] || 'ink'})">${esc(m.head)}</h2><p>${esc(m.sum)}</p>
      ${m.counts.length ? `<dl class="rc">${m.counts.map(([n, w, k]) => `<div class="${n ? k : 'zero'}"><dd>${n}</dd><dt>${esc(w)}</dt></div>`).join('')}</dl>` : ''}</div>${pic ? `<img src="${esc(pic)}" alt="" width="600" height="600">` : ''}</div>
    ${m.todo.length ? `<section><h3>${m.words.todo}</h3><div class="rt">${m.todo.map((x) => `<div><h4>${esc(x.kind)}</h4>${who(x.who)}<ul>${x.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>`).join('')}</div></section>` : ''}
    ${m.fixes.length ? `<section><h3>${m.words.fixes}</h3><ul class="rx">${m.fixes.map((x) => `<li><b>${esc(x.fix)}</b>${who(x.who)}</li>`).join('')}</ul></section>` : ''}
    <section><h3>${m.words.cookies}</h3>${m.cookies.map((c) => `<div class="rk"><h4><span>${esc(cut(c.name, 80))}</span><span class="tag">${esc(c.tag)}</span></h4><p>${esc(c.about)}</p>
      ${c.refused ? `<p class="ro"><b>The browser refuses this cookie.</b> ${esc(c.refused)}</p>` : ''}${[locksOf(c), c.facts].filter((a) => a.length).map(dl).join('')}
      ${c.found.map((f) => `<div class="ri"><h5><span class="tag ${f.sev}">${esc(f.word)}</span>${esc(f.title)}</h5><p>${esc(f.text)}</p>${f.fix ? `<p class="do">${esc(f.fix)}</p>` : ''}</div>`).join('')}
      ${c.line ? `<p class="fixed"><b>The fixed line</b><code>${esc(c.line)}</code></p>` : ''}</div>`).join('')}</section>
    <section class="ra"><h3>${m.words.about}</h3>${m.about.map((x) => `<p>${esc(x)}</p>`).join('')}<p>Made with Have I Been Cooked? at <a href="./">${esc(location.host)}</a></p></section></article>`;
}

/* ---------------------------------------------------------------- as a file */
const INK = '#141412', GREY = '#5C5B56', HAIR = '#D3D2CC', SUNK = '#EEEDE9', TONE = { cook: '#BC3022', toast: '#8F5A0B', raw: '#2F6B45', ink: INK }, PILL = { high: ['#F5DFDA', TONE.cook], medium: ['#F1E5CF', TONE.toast], info: ['#E5E4DF', INK] };
/** fonts: data/report-fonts.json, jpeg: { bytes, w, h } or null -> the PDF as bytes */
function pdf(m, fonts, jpeg) {
  const p = Pdf.make(fonts), X = 54, R = Pdf.W - 54, WIDE = R - X, END = Pdf.H - 70; let y = 54;
  const TOP = 60, need = (h) => { if (y + h > END) { p.page(); y = TOP; } };
  /* y is always the top of what comes next */
  const para = (s, { f = 'text', size = 10.5, lead = size * 1.45, colour = INK, x = X, w = WIDE } = {}) => { for (const l of p.wrap(s, f, size, w)) { need(lead); p.text(x, y + size, l, f, size, colour); y += lead; } };
  const pill = (x, s, bg, ink) => { const w = p.width(s, 'bold', 8.5) + 14; p.box(x, y, w, 16, bg, 4.5); p.text(x + 7, y + 11, s, 'bold', 8.5, ink); return w; };
  const section = (s) => { need(110); if (y > TOP) { y += 24; p.line(X, y, R, INK, 1.2); y += 16; } para(s, { f: 'head', size: 21, lead: 34 }); };
  const who = (a, x, w) => para(a.join(', '), { f: 'mono', size: 9, lead: 13.5, colour: GREY, x, w });

  p.text(X, y + 9, 'Have I Been Cooked?', 'bold', 10, INK); const right = `${m.site ? `${cut(m.site, 50)}, cookie` : 'Cookie'} report, ${m.date}`; p.text(R - p.width(right, 'text', 10), y + 9, right, 'text', 10, GREY); y += 20;
  // the result, with the cookie beside it. The line goes over the picture
  const top = y, side = jpeg ? WIDE - 190 : WIDE, big = m.head.length > 26 ? 32 : m.head.length > 12 ? 40 : 58; y += 30;
  if (jpeg) p.picture(R - 196, top - 2, 220, 220); p.line(X, top, R, INK, 1.2);
  para(m.head, { f: 'head', size: big, lead: big * 1.02, colour: TONE[COLOUR[m.done] || 'ink'], w: side }); y += 12; para(m.sum, { size: 13, lead: 18.5, w: side }); y += 14;
  if (m.counts.length) { m.counts.forEach(([n, w, k], i) => { const x = X + i * 92; p.text(x, y + 24, String(n), 'head', 28, n ? (k === 'high' ? TONE.cook : k === 'medium' ? TONE.toast : INK) : '#8A8982'); p.text(x, y + 38, w, 'text', 9.5, GREY); }); y += 44; }
  y = Math.max(y, jpeg ? top + 190 : 0);

  if (m.todo.length) { section(m.words.todo); m.todo.forEach((x, i) => {
    need(64); if (i) y += 10; para(x.kind, { f: 'bold', size: 11.5, lead: 16 }); who(x.who); y += 4;
    x.steps.forEach((s) => { need(16); p.box(X + 1, y + 5.2, 4, 4, INK, 2); para(s, { x: X + 14, w: WIDE - 14 }); y += 2; });
  }); }
  if (m.fixes.length) { section(m.words.fixes); m.fixes.forEach((x, i) => { need(40); if (i) { y += 7; p.line(X, y, R, HAIR); y += 8; } para(x.fix, { f: 'bold', size: 11 }); who(x.who); }); }
  section(m.words.cookies); m.cookies.forEach((c, i) => {
    need(130); if (i && y > TOP) { y += 18; p.line(X, y, R, HAIR); y += 16; }
    const name = cut(c.name, 80), one = p.width(name, 'mono', 14) + p.width(c.tag, 'bold', 8.5) + 28 < WIDE; const from = y; para(name, { f: 'mono', size: 14, lead: 20 }); const after = y;
    if (one) { y = from + 2; pill(X + p.width(name, 'mono', 14) + 12, c.tag, SUNK, INK); y = after; } else { y += 2; pill(X, c.tag, SUNK, INK); y += 20; }
    y += 3; para(c.about);
    if (c.refused) { y += 6; para('The browser refuses this cookie.', { f: 'bold' }); para(c.refused); }
    const col = WIDE / 4;
    for (const cells of [locksOf(c), c.facts]) if (cells.length) {
      const row = cells.map(([a, b, bad]) => ({ a, bad, b: p.wrap(b, 'bold', 10.5, col - 14) })), h = 15 + Math.max(...row.map((z) => z.b.length)) * 14.5; need(h + 8); y += 8;
      row.forEach((z, j) => { p.text(X + j * col, y + 9, z.a, 'text', 9, GREY); z.b.forEach((l, q) => p.text(X + j * col, y + 23 + q * 14.5, l, 'bold', 10.5, z.bad ? TONE.cook : INK)); }); y += h;
    }
    for (const f of c.found) {
      need(66); y += 12; const w = pill(X, f.word, ...PILL[f.sev]); const x = X + w + 9, lines = p.wrap(f.title, 'bold', 11.5, R - x); lines.forEach((l, q) => p.text(x, y + 12 + q * 15, l, 'bold', 11.5, INK)); y += Math.max(1, lines.length) * 15 + 5;
      para(f.text, { colour: GREY }); if (f.fix) para(f.fix, { f: 'bold', size: 10.5 });
    }
    if (c.line) { const l = p.wrap(c.line, 'mono', 9, WIDE - 24).slice(0, 40), h = l.length * 13.5 + 16; need(h + 34); y += 14; para('The fixed line', { f: 'bold', size: 10.5 }); y += 3; p.box(X, y, WIDE, h, SUNK, 7); l.forEach((s, q) => p.text(X + 12, y + 17 + q * 13.5, s, 'mono', 9, INK)); y += h; }
  });
  section(m.words.about); m.about.forEach((s) => { para(s, { colour: GREY }); y += 4; });

  for (let i = 0; i < p.count(); i++) {
    p.at(i); const at = Pdf.H - 36, site = location.host, num = `${i + 1} / ${p.count()}`; p.line(X, at - 14, R, HAIR);
    p.text(X, at, `Made with Have I Been Cooked? at ${site}`, 'text', 8.5, GREY); p.link(X, at - 10, p.width(`Made with Have I Been Cooked? at ${site}`, 'text', 8.5), 14, `${location.origin}/`); p.text(R - p.width(num, 'text', 8.5), at, num, 'text', 8.5, GREY);
  }
  return p.save(`Cookie report, ${m.date}`, jpeg);
}
return { build, html, pdf };
})();
