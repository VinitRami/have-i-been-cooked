/* Have I Been Cooked? · the cookie checker. The home page and check.html run this same file.
   What is typed stays in the box: it is never put in the address, in storage or in a request. */
const Checker = (() => {
const $ = (id) => document.getElementById(id);
const { T, L, esc, cut, plural, WHY, SEV, PURPOSE, card, nameCard } = Cards;
const src = $('src'), host = $('host');

let rows = null, psl = null, last = null, listFailed = false;
const suffix = (h) => (psl ? psl.getPublicSuffix(h, { allowPrivateDomains: true }) === h || !h.includes('.') : Cooked.isSuffix(h));
/* the full public-suffix list is only worth its weight when a Domain is being checked */
const needPsl = () => { if (psl !== null || !/domain\s*=/i.test(src.value)) return; psl = false; const s = document.createElement('script'); s.src = 'vendor/tldts.js'; s.onload = () => { psl = window.tldts || false; run(); }; s.onerror = () => { psl = false; }; document.head.append(s); };

const show = (d, off) => { document.querySelectorAll('#oven img').forEach((im) => im.classList.toggle('on', im.dataset.d === d)); $('oven').classList.toggle('off', !!off); };
const say = (head, sum, colour, tally) => { const v = $('verdict'); if (v.textContent !== head) v.textContent = head; v.style.color = colour || ''; $('vsum').textContent = sum; $('tally').innerHTML = tally || ''; };

function run() {
  const h = host.value.trim() ? Cooked.readHost(host.value) : null;
  host.setAttribute('aria-invalid', String(!!host.value.trim() && !h));
  $('hosth').textContent = host.value.trim() && !h ? 'This doesn\'t look like a website address. Try shop.example.com.' : 'Optional. This checks if the Domain part is right. Start with http:// if the website is not secure.';
  needPsl();
  const r = last = Cooked.check(src.value, { host: h?.host ?? null, https: h ? h.https : true, path: h?.path || '/', rows, suffix }), box = $('cards');
  $('copy').hidden = !(r.reports.length || r.kind === 'name');
  $('hide').disabled = !r.reports.some((x) => x.cookie.value && !x.inside.placeholder);
  $('clear').disabled = !src.value;
  suggest(r);
  if (r.kind === 'empty') { box.innerHTML = ''; show('raw'); return say('Nothing to check yet.', 'Paste a cookie or type its name to see the result here.', 'var(--ink2)'); }
  if (r.kind === 'export') { box.innerHTML = '<div class="warnbox" role="alert"><b>Stop. This file can open your accounts</b>It looks like a full export of your cookies. Anyone who has it can log in as you on every website in it, without a password. The checker did not read the cookies in it or send them anywhere. Delete the file and clear this box. If you have given it to anyone, log out of those websites on all your devices.</div>'; show('cooked'); return say('Don\'t share this.', 'This file works like a set of keys to your accounts.', 'var(--cook)'); }
  if (r.kind === 'site') { box.innerHTML = `<article class="c"><header><h2 class="cn">${esc(cut(r.name, 80))}</h2><span class="tag">Web address</span></header><p class="what">${T() ? 'Browsers don\'t let one website read another website\'s cookies. You can get them yourself in two ways.' : 'Browsers don\'t let this page see another website\'s cookies. The browser extension will be able to do that, and it is coming soon. For now, you can look them up yourself.'}</p><ol class="steps">${(T() ? [`Run <code>curl -sI https://${esc(r.name)} | grep -i set-cookie</code> and paste the output here.`, 'Or open DevTools on the website, go to Network, click the first request and copy the set-cookie response headers. Here you can also find cookies set after a redirect or a login.'] : ['Open the website on a computer and press F12.', 'Choose <em>Application</em>, then <em>Cookies</em>, then click the website.', 'Copy any name you see there and paste it in the box above.']).map((x) => `<li>${x}</li>`).join('')}</ol></article>`; show('raw', true); return say('That is a website, not a cookie.', 'The steps below show how to find its cookies.', 'var(--ink2)'); }
  if (r.kind === 'none') { box.innerHTML = ''; show('raw', true); return say('No cookie found.', 'Paste a line that starts with Set-Cookie, or type a cookie\'s name.', 'var(--ink2)'); }
  if (r.kind === 'name') { const n = nameCard(r.name, rows); box.innerHTML = n.html; show(n.p === 'marketing' ? 'toasted' : 'raw', n.p === 'unknown'); return say(n.title, n.row && n.p !== 'login' ? `Set by ${n.row.platform}. See below for what you can do.` : L(n.sum), n.p === 'marketing' ? 'var(--toast)' : '', n.p === 'unknown' && !rows ? esc(listFailed ? 'The list of known cookies did not load, so this is a guess from the name.' : 'Loading the list of known cookies…') : ''); }
  const v = r.verdict, bits = [`<span><b>${r.reports.length}</b> ${r.reports.length === 1 ? 'cookie' : 'cookies'}</span>`];
  if (v.refused) bits.push(`<span><b>${v.refused}</b> refused</span>`); if (r.skipped) bits.push(`<span><b>${r.skipped}</b> other ${r.skipped === 1 ? 'line' : 'lines'} skipped</span>`);
  if (r.bound) bits.push(`<span>${T() ? 'Device-bound session (DBSC) offered' : 'This login is tied to your device'}</span>`); if (r.cut) bits.push('<span>The text was too long, so only the first part was read</span>');
  show(v.done === 'refused' ? 'raw' : v.done, v.done === 'refused');
  say(...{
    cooked: ['Cooked.', `${plural(v.n.high, 'problem')} here can put your account or personal data at risk.`, 'var(--cook)'],
    toasted: ['Toasted.', `Nothing dangerous, but there ${v.n.medium === 1 ? 'is' : 'are'} ${plural(v.n.medium, 'thing')} you should know.`, 'var(--toast)'],
    raw: v.unknown ? ['No problem found so far.', 'This text doesn\'t include the safety locks, so this is only half a check.', 'var(--raw)'] : ['Raw.', `${r.reports.length === 1 ? 'This cookie looks' : 'These cookies look'} fine.${v.n.info ? ` There ${v.n.info === 1 ? 'is a note' : 'are some notes'} below.` : ''}`, 'var(--raw)'],
    refused: ['Not saved.', `The browser refuses ${r.reports.length === 1 ? 'this cookie, so it does' : 'all of these cookies, so they do'} nothing.`, 'var(--ink2)'],
  }[v.done], bits.join(''));
  box.innerHTML = r.reports.map((x, i) => card(x, i)).join('');
}
function suggest(r) {
  const box = $('sug'), q = r.kind === 'name' ? r.name.toLowerCase() : '';
  let hits = [];
  if (rows && q.length >= 2 && !Cooked.lookup(r.name, rows) && !Cooked.knownLogin(r.name)) hits = rows.filter((x) => x[0].toLowerCase().startsWith(q)).sort((a, b) => a[0].length - b[0].length).slice(0, 6);
  box.hidden = !hits.length;
  box.innerHTML = hits.length ? `<span class="safe" style="align-self:center">Did you mean</span>${hits.map((x) => `<button type="button" class="chip m" data-n="${esc(x[0])}">${esc(cut(x[0], 40))}</button>`).join('')}` : '';
}

$('sug').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { src.value = b.dataset.n; run(); src.focus(); } });
let wait; const soon = () => { clearTimeout(wait); wait = setTimeout(run, src.value.length > 4000 ? 250 : 90); };
/* browsers slow down on huge pastes; the check only reads the first 64 KB anyway */
src.addEventListener('paste', (e) => { const t = e.clipboardData?.getData('text/plain') || ''; if (t.length <= Cooked.LIMIT.text) return; e.preventDefault(); src.setRangeText(t.slice(0, Cooked.LIMIT.text + 1), src.selectionStart, src.selectionEnd, 'end'); soon(); });
src.addEventListener('input', soon); host.addEventListener('input', soon);
$('clear').addEventListener('click', () => { src.value = ''; host.value = ''; run(); src.focus(); });
$('hide').addEventListener('click', () => {
  run(); // the box may have changed in the last few milliseconds
  let t = src.value;
  // longest first, so one value that sits inside another is not left half shown
  [...new Set(last.reports.filter((x) => x.cookie.value && !x.inside.placeholder).map((x) => x.cookie.value))].sort((a, b) => b.length - a.length).forEach((v) => { t = t.split(`=${v}`).join('=<value>').split(`= ${v}`).join('=<value>'); });
  src.value = t; run();
});
async function put(text, btn) {
  const was = btn.dataset.was || (btn.dataset.was = btn.textContent); let ok = true;
  try { await navigator.clipboard.writeText(text); } catch { const a = Object.assign(document.createElement('textarea'), { value: text }); a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } a.remove(); btn.focus(); }
  btn.textContent = ok ? 'Copied' : 'Copying is blocked here'; setTimeout(() => { btn.textContent = was; }, 1800);
}
$('cards').addEventListener('click', (e) => { const b = e.target.closest('[data-copy]'); if (b) put(b.dataset.copy, b); });
/* the shared text never holds a value */
$('copy').addEventListener('click', () => {
  run();
  const r = last, out = [`${$('verdict').textContent} ${$('vsum').textContent}`, ''];
  if (r.kind === 'name') { const n = nameCard(r.name, rows); out.push(`${r.name}: ${n.p === 'login' ? n.tag : n.row ? `${n.row.category}, ${n.row.platform}` : 'not in the public list'}`); }
  r.reports.forEach((x) => { out.push(`${x.cookie.name || 'No name'}: ${PURPOSE[x.purpose]}${x.cookie.keep ? '' : `, refused (${WHY[x.cookie.why][1]})`}`); x.findings.forEach((f) => out.push(`  [${SEV[f.sev][1]}] ${f.t[1]}`)); const m = Cooked.mend(x); if (m) out.push(`  Fixed: ${m.line}`); });
  out.push('', 'Checked with Have I Been Cooked? The cookie values are left out.'); put(out.join('\n'), $('copy'));
});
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
