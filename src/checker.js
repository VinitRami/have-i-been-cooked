/* Have I Been Cooked? · the cookie checker. The home page and check.html run this same file.
   What is typed stays in the box: it is never put in the address, in storage or in a request. */
const Checker = (() => {
const $ = (id) => document.getElementById(id);
const { T, L, esc, cut, plural, WHY, SEV, PURPOSE, LOGIN, titleOf, aboutOf, card, nameCard } = Cards;
const src = $('src'), host = $('host');

let rows = null, psl = null, last = null, listFailed = false;
const locks = new Map(); // cookie name -> the locks that the person looked up in the cookie table. This is optional
const suffix = (h) => (psl ? psl.getPublicSuffix(h, { allowPrivateDomains: true }) === h || !h.includes('.') : Cooked.isSuffix(h));
/* the full public-suffix list is only worth its weight when a Domain is being checked */
const needPsl = () => { if (psl !== null || !/domain\s*=/i.test(src.value)) return; psl = false; const s = document.createElement('script'); s.src = 'vendor/tldts.js'; s.onload = () => { psl = window.tldts || false; run(); }; s.onerror = () => { psl = false; }; document.head.append(s); };

const show = (d, off) => { document.querySelectorAll('#oven img').forEach((im) => im.classList.toggle('on', im.dataset.d === d)); $('oven').classList.toggle('off', !!off); };
const say = (head, sum, colour, tally) => { const v = $('verdict'); if (v.textContent !== head) v.textContent = head; v.style.color = colour || ''; $('vsum').textContent = sum; $('tally').innerHTML = tally || ''; };

/* every value in the box that is still readable, longest first, so one value that sits inside another is not left half shown */
const secrets = (r) => [...new Set([...r.reports.filter((x) => !x.inside.placeholder).map((x) => x.cookie.value), ...r.loose].flatMap((v) => [v, v.replace(/%3B/g, ';')]))].filter((v) => v && v !== '<value>').sort((a, b) => b.length - a.length);
/* "How to use it" starts with the steps for the device that opened the page. An iPad says it is a Mac, but a Mac has no touch screen */
{
  const ua = navigator.userAgent, on = navigator.userAgentData?.platform || navigator.platform || '', d = /android/i.test(ua) ? 'and' : /iphone|ipad|ipod/i.test(ua) || (/mac/i.test(on) && navigator.maxTouchPoints > 1) ? 'ios' : /mac/i.test(on) ? 'mac' : /linux|cros|chrome ?os/i.test(on) ? 'lin' : 'win';
  const pick = document.querySelector(`.dev [value=${d}]`); if (pick) pick.checked = true;
}
const reopen = (names) => $('cards').querySelectorAll('[data-lock]').forEach((x) => { if (names.includes(x.dataset.lock)) x.open = true; });
/* what was looked at, when some of the locks are still open */
const half = (r) => { const c = r.reports.length === 1 && r.reports[0].cookie, open = c && c.told ? Cooked.unseen(c) : [], w = (a) => [['httponly', 'HttpOnly'], ['secure', 'Secure'], ['samesite', 'SameSite']].filter(([k]) => a(k)).map((x) => x[1]).join(' and '); return open.length ? `You checked ${w((k) => !open.includes(k))}. ${w((k) => open.includes(k))} ${open.length === 1 ? 'was' : 'were'} not checked.` : 'This text doesn\'t include the safety locks, so they were not checked.'; };
function run() {
  clearTimeout(wait); wait = 0;
  const h = host.value.trim() ? Cooked.readHost(host.value) : null;
  host.setAttribute('aria-invalid', String(!!host.value.trim() && !h));
  $('hosth').textContent = host.value.trim() && !h ? 'This doesn\'t look like a website address. Try shop.example.com.' : 'Optional. This checks if the Domain part is right. Start with http:// if the website is not secure.';
  needPsl();
  const r = last = Cooked.check(src.value, { host: h?.host ?? null, https: h ? h.https : true, path: h?.path || '/', rows, suffix, locks }), box = $('cards');
  $('acts').hidden = !(r.reports.length || r.kind === 'name');
  $('hide').disabled = !secrets(r).length;
  $('clear').disabled = !src.value;
  suggest(r);
  if (r.kind === 'empty') { box.innerHTML = ''; show('raw'); return say('Nothing to check yet.', 'Paste a cookie or type its name to see the result here.', 'var(--ink2)'); }
  if (r.kind === 'export') { box.innerHTML = '<div class="warnbox" role="alert"><b>Stop. This file can open your accounts</b>It looks like a full export of your cookies. Anyone who has it can log in as you on every website in it, without a password. The checker did not read the cookies in it or send them anywhere. Delete the file and clear this box. If you have given it to anyone, log out of those websites on all your devices.</div>'; show('cooked'); return say('Don\'t share this.', 'This file works like a set of keys to your accounts.', 'var(--cook)'); }
  if (r.kind === 'site') { box.innerHTML = `<article class="c"><header><h2 class="cn">${esc(cut(r.name, 80))}</h2><span class="tag">Web address</span></header><p class="what">${T() ? 'Browsers don\'t let one website read another website\'s cookies. You can get them yourself in two ways.' : 'Browsers don\'t let this page see another website\'s cookies. The browser extension will be able to do that, and it is coming soon. For now, you can look them up yourself.'}</p><ol class="steps">${(T() ? [`Run <code>curl -sI https://${esc(r.name)} | grep -i set-cookie</code> and paste the output here.`, 'Or open DevTools on the website, go to Network, click the first request and copy the set-cookie response headers. Here you can also find cookies set after a redirect or a login.'] : ['Open the website and find the name of a cookie. <a href="#how-to">These are the steps for your device</a>.', 'Copy the name and paste it in the box above.']).map((x) => `<li>${x}</li>`).join('')}</ol></article>`; show('raw', true); return say('That is a website, not a cookie.', 'The steps below show how to find its cookies.', 'var(--ink2)'); }
  if (r.kind === 'none') { box.innerHTML = ''; show('raw', true); return say('No cookie found.', 'Type the name of a cookie. The steps below show where to find it.', 'var(--ink2)'); }
  if (r.kind === 'value') { box.innerHTML = valueCard(r.loose[0]); show('raw', true); return say('This looks like a value.', 'The checker needs the name of the cookie. You can leave the value out.', 'var(--ink2)'); }
  if (r.kind === 'name') { const n = nameCard(r.name, rows), opened = [...box.querySelectorAll('[data-lock][open]')].map((x) => x.dataset.lock); box.innerHTML = n.html; reopen(opened); show(n.p === 'marketing' ? 'toasted' : 'raw', n.p === 'unknown'); return say(n.title, n.row && n.p !== 'login' ? `Set by ${n.row.platform}. See below for what you can do.` : L(n.sum), n.p === 'marketing' ? 'var(--toast)' : '', n.p === 'unknown' && !rows ? esc(listFailed ? 'The list of known cookies did not load, so this is a guess from the name.' : 'Loading the list of known cookies…') : ''); }
  const v = r.verdict, only = r.reports.length === 1 && r.reports[0], bits = [`<span><b>${r.reports.length}</b> ${r.reports.length === 1 ? 'cookie' : 'cookies'}</span>`];
  if (v.refused) bits.push(`<span><b>${v.refused}</b> refused</span>`); if (r.skipped) bits.push(`<span><b>${r.skipped}</b> other ${r.skipped === 1 ? 'line' : 'lines'} skipped</span>`);
  if (r.bound) bits.push(`<span>${T() ? 'Device-bound session (DBSC) offered' : 'This login is tied to your device'}</span>`); if (r.cut) bits.push('<span>The text was too long, so only the first part was read</span>');
  if (v.unknown && r.reports.some((x) => !x.cookie.known && x.login)) bits.push('<span>Safety locks not checked</span>');
  show(v.done === 'refused' ? 'raw' : v.done, v.done === 'refused' || (v.done === 'raw' && v.unknown && only?.purpose === 'unknown'));
  const opened = [...box.querySelectorAll('[data-lock][open]')].map((x) => x.dataset.lock); // the reading level changed: what was open stays open
  box.innerHTML = r.reports.map((x, i) => (x.cookie.bare && !x.cookie.told ? nameCard(x.cookie.name, rows).html : card(x, i))).join(''); reopen(opened);
  // a name and a value say what the cookie is, and nothing about its locks
  if (only && only.cookie.loose && !only.cookie.known && v.done === 'raw') { const k = only.known && LOGIN(only.known); return say(titleOf(only.purpose, only.row, k), k ? L(k.sum) : aboutOf(only.purpose, only.row), '', bits.slice(1).join('')); }
  say(...{
    cooked: ['Cooked.', `${plural(v.n.high, 'problem')} here can put your account or personal data at risk.`, 'var(--cook)'],
    toasted: ['Toasted.', `Nothing dangerous, but there ${v.n.medium === 1 ? 'is' : 'are'} ${plural(v.n.medium, 'thing')} you should know.`, 'var(--toast)'],
    raw: v.unknown ? ['No problem found so far.', half(r), 'var(--raw)'] : ['Raw.', `${r.reports.length === 1 ? 'This cookie looks' : 'These cookies look'} fine.${v.n.info ? ` There ${v.n.info === 1 ? 'is a note' : 'are some notes'} below.` : ''}`, 'var(--raw)'],
    refused: ['Not saved.', `The browser refuses ${r.reports.length === 1 ? 'this cookie, so it does' : 'all of these cookies, so they do'} nothing.`, 'var(--ink2)'],
  }[v.done], bits.join(''));
}
/* a value without a name. The value itself is not shown again */
const GUESS = [[/^GA\d\./, 'Values that start with GA are from Google Analytics. This cookie is usually called _ga, and it counts your visits.', '_ga'], [/^GS\d\./, 'Values that start with GS are from Google Analytics. The name of this cookie starts with _ga_, and it counts your visits.', ''], [/^fb\.\d\./, 'Values that start with fb are from Meta. This cookie is usually called _fbp, and Meta uses it for ads.', '_fbp']];
const guess = (v) => GUESS.find(([re]) => re.test(v));
function valueCard(v) {
  const g = guess(v), i = Cooked.inspect(v);
  const about = g ? g[1] : i.email ? 'It has your email address in it, and anyone who sees it can read that.' : i.format === 'jwt' ? 'It is a token (JWT). Websites often use one to keep you logged in, so don\'t send it to anyone.' : i.secret ? 'It is long and random. It could be the key to your account, so don\'t send it to anyone.' : 'A value alone doesn\'t say what the cookie is for.';
  return `<article class="c"><header><h2 class="cn">A value without a name</h2></header><p class="what">${esc(about)}</p><ol class="steps"><li>Go back to the cookie table and find the same row.</li><li>Copy the name from the first column and paste it in the box above.</li><li>If you want the value checked too, paste the name first, then a space and the value.</li></ol></article>`;
}
function suggest(r) {
  const box = $('sug'), q = r.kind === 'name' ? r.name.toLowerCase() : '';
  let hits = [];
  if (r.kind === 'value') hits = [guess(r.loose[0])?.[2]].filter(Boolean).map((n) => [n]);
  if (rows && q.length >= 2 && !Cooked.lookup(r.name, rows) && !Cooked.knownLogin(r.name)) hits = rows.filter((x) => x[0].toLowerCase().startsWith(q)).sort((a, b) => a[0].length - b[0].length).slice(0, 6);
  box.hidden = !hits.length;
  box.innerHTML = hits.length ? `<span class="safe" style="align-self:center">${r.kind === 'value' ? 'The name is probably' : 'Did you mean'}</span>${hits.map((x) => `<button type="button" class="chip m" data-n="${esc(x[0])}">${esc(cut(x[0], 40))}</button>`).join('')}` : '';
}

$('sug').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { src.value = b.dataset.n; run(); src.focus(); } });
/* fresh: the box may have changed in the last few milliseconds. If not, nothing is drawn again, so a half-filled form for the locks stays as it is */
let wait = 0; const fresh = () => { if (wait) run(); }, soon = () => { clearTimeout(wait); wait = setTimeout(run, src.value.length > 4000 ? 250 : 90); };
/* browsers slow down on huge pastes; the check only reads the first 64 KB anyway */
src.addEventListener('paste', (e) => { const t = e.clipboardData?.getData('text/plain') || ''; if (t.length <= Cooked.LIMIT.text) return; e.preventDefault(); src.setRangeText(t.slice(0, Cooked.LIMIT.text + 1), src.selectionStart, src.selectionEnd, 'end'); soon(); });
src.addEventListener('input', () => { locks.clear(); soon(); }); host.addEventListener('input', soon);
$('clear').addEventListener('click', () => { src.value = ''; host.value = ''; locks.clear(); run(); src.focus(); });
$('hide').addEventListener('click', () => {
  fresh();
  let t = src.value;
  secrets(last).forEach((v) => {
    t = t.split(`=${v}`).join('=<value>').split(`= ${v}`).join('=<value>');
    // copied by hand: a space, a tab, a new line or nothing at all between the name and the value
    last.reports.filter((x) => x.cookie.glued && x.cookie.value === v).forEach((x) => { t = t.replace(x.cookie.name + v, () => `${x.cookie.name}=<value>`); });
    t = t.replace(new RegExp(`(^|[\\s:,"'\`])${v.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&')}(?=$|[\\s,;"'\`])`, 'g'), (m, a) => `${a}<value>`);
  });
  src.value = t; run();
});
/* a button says for a moment what happened */
const flash = (btn, text) => { const was = btn.dataset.was || (btn.dataset.was = btn.textContent); btn.textContent = text; clearTimeout(btn.back); btn.back = setTimeout(() => { btn.textContent = was; }, 1800); };
async function put(text, btn) {
  let ok = true;
  try { await navigator.clipboard.writeText(text); } catch { const a = Object.assign(document.createElement('textarea'), { value: text }); a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } a.remove(); btn.focus(); }
  flash(btn, ok ? 'Copied' : 'Copying is blocked here');
}
$('cards').addEventListener('submit', (e) => {
  const f = e.target.closest('[data-locks]'); if (!f) return;
  e.preventDefault(); const name = f.dataset.locks, got = Object.fromEntries(['httpOnly', 'secure', 'sameSite'].map((k) => [k, f.elements[k].value]).filter(([, v]) => v)), n = Object.keys(got).length;
  if (!n && !locks.has(name)) { f.querySelector('.lmsg').textContent = 'Every answer is at "Not sure", so the result stays the same.'; return; }
  if (n) locks.set(name, Object.fromEntries(Object.entries(got).map(([k, v]) => [k, k === 'sameSite' ? (v === '0' ? null : v) : v === '1']))); else locks.delete(name);
  run();
  // the form was drawn again, so the focus goes back to it, and the answer comes into view
  const again = [...$('cards').querySelectorAll('[data-lock]')].find((x) => x.dataset.lock === name); (again?.open ? again.querySelector('[type=submit]') : again?.querySelector('summary'))?.focus({ preventScroll: true });
  $('verdict').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});
$('cards').addEventListener('change', (e) => { const m = e.target.closest('[data-locks]')?.querySelector('.lmsg'); if (m) m.textContent = ''; });
$('cards').addEventListener('click', (e) => { const b = e.target.closest('[data-copy]'); if (b) put(b.dataset.copy, b); });
/* the shared text never holds a value */
$('copy').addEventListener('click', () => {
  run();
  const r = last, out = [`${$('verdict').textContent} ${$('vsum').textContent}`, ''];
  if (r.kind === 'name') { const n = nameCard(r.name, rows); out.push(`${r.name}: ${n.p === 'login' ? n.tag : n.row ? `${n.row.category}, ${n.row.platform}` : 'not in the public list'}`); }
  r.reports.forEach((x) => { out.push(`${x.cookie.name || 'No name'}: ${PURPOSE[x.purpose]}${x.cookie.keep ? '' : `, refused (${WHY[x.cookie.why][1]})`}`); x.findings.forEach((f) => out.push(`  [${SEV[f.sev][1]}] ${f.t[1]}`)); const m = Cooked.mend(x); if (m) out.push(`  Fixed: ${m.line}`); });
  out.push('', 'Checked with Have I Been Cooked? The cookie values are left out.'); put(out.join('\n'), $('copy'));
});
/* the report has the same answer as the page. It opens on top of it, so nothing has to be stored or sent */
const oven = () => document.querySelector('#oven img.on');
const model = () => { fresh(); return Report.build(last, rows, { done: last.kind === 'name' ? '' : last.verdict.done, head: $('verdict').textContent, sum: $('vsum').textContent, site: host.value.trim() ? Cooked.readHost(host.value)?.host || '' : '' }); };
$('view').addEventListener('click', () => { const m = model(); if ($('acts').hidden) return; $('sheet').innerHTML = Report.html(m, oven().currentSrc); $('report').showModal(); $('report').scrollTop = 0; });
$('shut').addEventListener('click', () => $('report').close());
/* the cookie on white, because a PDF page is white */
async function photo() {
  const im = oven(), size = 680, c = Object.assign(document.createElement('canvas'), { width: size, height: size }), g = c.getContext('2d');
  try { await im.decode(); } catch { return null; }
  g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); if ($('oven').classList.contains('off')) g.globalAlpha = 0.45; g.drawImage(im, 0, 0, size, size);
  g.globalAlpha = 1; g.globalCompositeOperation = 'color-dodge'; g.fillStyle = '#080808'; g.fillRect(0, 0, size, size); // the picture has a very light grey haze around the cookie, and this makes it white
  const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88)); return b && { bytes: new Uint8Array(await b.arrayBuffer()), w: size, h: size };
}
let fonts = null;
async function save(btn) {
  const m = model(); if ($('acts').hidden) return;
  try {
    fonts ||= fetch('data/report-fonts.json').then((r) => (r.ok ? r.json() : Promise.reject())); const f = await fonts, d = new Date(), two = (x) => String(x).padStart(2, '0');
    const url = URL.createObjectURL(new Blob([Report.pdf(m, f, await photo())], { type: 'application/pdf' }));
    Object.assign(document.createElement('a'), { href: url, download: `cookie-report-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.pdf` }).click(); setTimeout(() => URL.revokeObjectURL(url), 60000); flash(btn, 'Downloaded');
  } catch { fonts = null; flash(btn, 'It didn\'t work. Try again'); }
}
document.querySelectorAll('[data-save]').forEach((b) => b.addEventListener('click', () => save(b)));
document.addEventListener('hibc:level', run);
/* the list of known cookies is 370 KB, so it is fetched when the checker comes near the screen.
   The font of the results comes with it, so that typing never starts a request */
let asked = false;
const getList = () => { if (asked) return; asked = true; document.fonts?.load('600 12px "IBM Plex Mono"').catch(() => {}); fetch('data/cookies.json').then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => { rows = d; if (src.value) run(); }).catch(() => { listFailed = true; if (src.value) run(); }); };
new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); getList(); } }, { rootMargin: '300px' }).observe($('bench'));
src.addEventListener('focus', getList);
/* a reloaded page can come back with text already in the box */
if (src.value || host.value) { getList(); run(); }
return { fill: (t) => { getList(); src.value = t; run(); } };
})();
