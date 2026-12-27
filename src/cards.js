/* Have I Been Cooked? · the words and the card for one cookie. The website's checker and the extension both use this file,
   so they can never disagree. Everything that came from outside is escaped before it becomes markup. */
const Cards = (() => {
const T = () => (document.documentElement.dataset.level === 't' ? 1 : 0), L = (p) => (Array.isArray(p) ? p[T()] : p);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cut = (s, n) => ([...s].length > n ? `${[...s].slice(0, n).join('')}…` : s);
const plural = (n, a, b = `${a}s`) => `${n.toLocaleString('en-IN')} ${n === 1 ? a : b}`;
/* why the browser refuses a cookie */
const WHY = {
  control: ['It has a hidden character that browsers don\'t allow.', 'There is a control character or a tab inside a name, value or attribute.'],
  empty: ['It has no name and no value, so there is nothing to save.', 'The name and the value are both empty.'],
  size: ['It is too big. A cookie can hold about 4,000 characters.', 'The name and value together are over 4,096 bytes.'],
  'nameless-equals': ['It has no name, so the browser could mix it up with another cookie.', 'The name is empty and the value has a "=", so it would read back as a different cookie.'],
  'nameless-prefix': ['It has no name, but its value looks like the name of a protected cookie.', 'The name is empty and the value starts like a __Host- or __Secure- prefix.'],
  suffix: ['It asks to be shared with every website that has the same ending, like .co.in. Browsers never allow that.', 'Domain is a public suffix.'],
  domain: ['One website sent it, but it names a different website.', 'Domain does not match the host that sent it.'],
  'secure-on-http': ['It needs a secure connection, but this website doesn\'t have one.', 'Secure was set from an http:// origin.'],
  'prefix-secure': ['Its name says it is protected, but the Secure lock is missing.', '__Secure- needs Secure.'],
  'prefix-host': ['Its name says it belongs to one exact address, but the rest of the line doesn\'t match that.', '__Host- needs Secure, Path=/ and no Domain.'],
  'prefix-http': ['Its name says code on the page can\'t touch it, but the locks for that are missing.', '__Http- and __Host-Http- need Secure and HttpOnly, set by the server.'],
  'none-insecure': ['It asks to work on other websites too. That is allowed only with the Secure lock.', 'SameSite=None needs Secure.'],
  'partitioned-insecure': ['It asks to be kept separately for each website. That needs the Secure lock.', 'Partitioned needs Secure.'],
  'script-httponly': ['Code on the page tried to set a lock that only the server can set.', 'HttpOnly can\'t be set through document.cookie.'],
};
const SEV = { high: ['Fix this', 'High'], medium: ['Be careful', 'Medium'], info: ['Good to know', 'Info'] };
const PURPOSE = { login: 'Login', security: 'Security', functional: 'Makes the site work', preferences: 'Your choices', consent: 'Your cookie choice', analytics: 'Analytics', marketing: 'Advertising', unknown: 'Purpose unknown' };
const ABOUT = {
  login: ['It keeps you logged in. Anyone who has a copy can use your account without your password.', 'A login credential. Anyone who has it is logged in.'],
  security: ['It protects the website and its forms from misuse.', 'Anti-forgery or bot protection.'], functional: ['The website needs it to work properly.', 'It stores state the website needs.'],
  preferences: ['It remembers something you chose, like your language.', 'A stored preference.'], consent: ['It remembers your answer to the cookie message, so that the website doesn\'t ask you every time.', 'It stores the visitor\'s consent choice.'], analytics: ['It counts visits and page views.', 'An ID used to measure visits.'], marketing: ['It lets an ad company recognise you.', 'An ID used for marketing.'],
  unknown: ['It is not on the public list of known cookies, and the name doesn\'t say what it does.', 'It is not in the Open Cookie Database, and its name and value don\'t match a known pattern.'],
};
const STEPS = {
  marketing: [['When the website shows its cookie message, say no to advertising cookies.', 'You can also block them in Chrome. Go to Settings, Privacy and security, Third-party cookies.', 'It is safe to delete. It will come back on your next visit unless you do one of the two things above.'], ['Set it only after the visitor agrees.', 'If it comes from an embed, ask the vendor for a Partitioned version.', 'First-party cookies like _fbp still work when third-party cookies are blocked. Only consent stops them.']],
  analytics: [['It is mostly harmless. If you don\'t want to be counted, say no to analytics in the cookie message.', 'It is safe to delete. The website will count you as a new visitor.'], ['It usually needs consent in the EU and UK.', 'It often asks for two years. Chrome and most other browsers keep it for a much shorter time.']],
  login: [['Never send this cookie to anyone, even if they say they are from support. It works like your password.', 'Log out when you finish on a shared computer. That should end the login.', 'If you delete it, you are logged out. Nothing else changes.'], ['Always use HttpOnly, Secure and SameSite=Lax or Strict.', 'Use the __Host-Http- prefix if you can. Chrome 140 and Firefox 143 enforce it, and Safari ignores it.', 'You can also tie it to the device with DBSC (Chrome 145 on Windows, 147 on macOS).']],
  part: [['Don\'t send it to anyone. Together with the other login cookies, it opens your account.', 'If you delete it, you may be logged out. Nothing else changes.'], ['Don\'t log it or share it, even if it proves nothing alone.', 'Some websites let scripts read this one on purpose. Then the other login cookies must have HttpOnly.']],
  security: [['Don\'t delete it. It protects you.', 'If you do delete it, a form may ask you to try again.'], ['Scripts must be able to read a double-submit CSRF token, so that is normal here.', 'Give it a short lifetime and tie it to the session.']],
  functional: [['You can leave it. If you delete it, the website may forget things like your shopping cart.'], ['Don\'t put readable data in the value. Use HttpOnly unless a script needs to read it.']],
  consent: [['You can leave it. If you delete it, the website will show the cookie message again.', 'To change your answer, look for a link like "Cookie settings" at the bottom of the website.'], ['Read it before you load analytics or ad scripts.', 'Ask again when you add a new vendor or purpose.']],
  preferences: [['You can leave it. If you delete it, the website will ask you again.'], ['It holds no secret. Keep it small, because the browser sends it with every request.']],
  unknown: [['An unknown name is not a bad sign. Most websites use their own names.', 'If you have the cookie table open, you can paste its whole row here. Then the checker can tell you more.', 'If you are not sure, delete the website\'s data. The worst that can happen is that you have to log in again.'], ['Paste the full Set-Cookie line to check the flags and the value.', 'If this is your cookie, write down what it is for and how long it lasts.']],
};
/* a login cookie of a website we know by name */
const LOGIN = (k) => {
  const who = k.who.join(' and '), to = who === 'BBC' ? 'the BBC' : who, one = k.who.length === 1;
  if (k.common) return { title: 'It probably keeps you logged in.', sum: ABOUT.login, about: ABOUT.login.map((x) => `${x} ${who} ${one ? 'uses' : 'use'} this name for the login. Other websites do too.`), tag: PURPOSE.login };
  const note = k.anyone ? ` This is what it does on ${k.home}. Other websites may use the same name for something else.` : '';
  return k.key
    ? { title: `It keeps you logged in to ${to}.`, sum: ['Anyone who has a copy can use your account without your password.', 'A login credential. Anyone who has it is logged in.'], about: [`It keeps you logged in to ${to}. Anyone who has a copy can use your account without your password.${note}`, `A login credential for ${to}. Anyone who has it is logged in.${note}`], tag: `${PURPOSE.login} · ${who}` }
    : { title: `It is part of your ${who} login.`, sum: ['It works only together with other login cookies. Keep it private too.', 'Not enough alone. It goes with the other login cookies.'], about: [`It is part of your ${who} login. It works only together with other login cookies, but keep it private too.${note}`, `Part of the ${who} login. It is not enough alone, because the server also needs the other login cookies.${note}`], tag: `${PURPOSE.login} · ${who}` };
};
/* one line that says what the cookie is. The own list has a sentence for each cookie, in simple words */
const titleOf = (p, row, known) => known ? known.title : { marketing: `${row?.platform} can use it to track you.`, analytics: 'It counts your visits.', login: 'It probably keeps you logged in.', security: 'It protects the website.', preferences: 'It remembers your choice.', consent: 'It remembers your cookie choice.', functional: 'It helps the website work.', unknown: 'This cookie is not on the list.' }[p];
const aboutOf = (p, row) => (row?.own ? row.text : L(ABOUT[p]));
/* the safety locks are in the cookie table and not in the text. The result comes without them, so this part is closed at the start.
   Every answer starts at "Not sure": an open answer stays open, and it is never read as "this lock is missing" */
const LOCKS = [
  ['httpOnly', 'HttpOnly', ['Stops code on the page from reading the cookie.', 'Hides the cookie from document.cookie.'], [['1', 'Yes'], ['0', 'No']]],
  ['secure', 'Secure', ['The browser sends the cookie only over a safe connection.', 'Sent over HTTPS only.'], [['1', 'Yes'], ['0', 'No']]],
  ['sameSite', 'SameSite', ['Stops other websites from using the cookie in the background.', 'Controls cross-site requests. Empty means that the website did not set it.'], [['Lax', 'Lax'], ['Strict', 'Strict'], ['None', 'None'], ['0', 'Empty']]],
];
const lockForm = (name, c = {}) => {
  const open = c.told ? Cooked.unseen(c) : [], now = (k) => (!c.told || open.includes(k.toLowerCase()) ? '' : k === 'sameSite' ? c.sameSite || '0' : c[k] ? '1' : '0');
  return `<details class="locks" data-lock="${esc(name)}"${c.told ? ' open' : ''}><summary><span class="lh"><b>${c.told ? 'Its safety locks' : 'Check its safety locks too'}</b><span class="tag">${c.told ? `${3 - open.length} of 3 checked` : 'Optional'}</span></span><span class="pl" aria-hidden="true"></span></summary>
    <form data-locks="${esc(name)}" novalidate><p>${L(['You don\'t need to do this. If you have the cookie table open, look at this cookie\'s row. A tick means Yes. If you can\'t find something, leave it at Not sure.', 'You don\'t need this for the result above. Copy the flags from the cookie table, or paste the whole row in the box. Leave out what you don\'t know.'])} <a href="#how-to">Where is the table?</a></p>
      ${LOCKS.map(([key, label, text, opts]) => `<div class="lk" role="radiogroup" aria-label="${label}"><div><b>${label}</b><span>${esc(L(text))}</span></div><div class="pick">${[...opts, ['', 'Not sure']].map(([v, w]) => `<label class="check"><input type="radio" name="${key}" value="${v}"${now(key) === v ? ' checked' : ''}><span>${w}</span></label>`).join('')}</div></div>`).join('')}
      <div class="lgo"><button class="btn sec sm" type="submit">${c.told ? 'Check again' : 'Check the locks'}</button><p class="lmsg" role="status"></p></div></form></details>`;
};
const stepList = (step) => `<ol class="steps">${STEPS[step][T()].map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`;
/* what each part of the line means */
const piece = (a, c) => {
  if (a.state === 'overridden') return ['Not used. A later part of the line replaces it.', 'Not used. The last one of the same kind wins, and Max-Age beats Expires.'];
  if (a.state === 'invalid') return a.k === 'samesite' ? ['The browser doesn\'t know this word, so it acts as if SameSite was not there.', 'Unknown value, so it counts as not set. Only Chromium browsers then use Lax.'] : ['The browser can\'t read this part, so it skips it.', a.k === 'path' ? 'It doesn\'t start with "/", so the default path is used.' : 'The browser can\'t parse this value and ignores it.'];
  if (a.state === 'ignored') return a.k === 'domain' ? ['It changes nothing here.', 'It has no effect. The cookie stays host-only.'] : ['It is too long, so the browser skips it.', 'The attribute value is over 1,024 bytes, so it is ignored.'];
  if (a.state === 'unknown') return ['Browsers don\'t know this part, so they skip it.', 'Browsers ignore this unknown attribute.'];
  return {
    secure: ['The browser sends it only over a secure connection.', 'Sent over HTTPS only.'], httponly: ['Code on the page can\'t read it.', 'Hidden from document.cookie and the Cookie Store API.'],
    samesite: { Lax: ['Other websites can\'t use it in the background.', 'From other sites, sent only on top-level GET navigation.'], Strict: ['The browser doesn\'t send it when you come from another website.', 'Sent only with requests from the same site.'], None: ['The browser sends it even when another website asks for it.', 'Sent with all cross-site requests. Needs Secure.'] }[c.sameSite],
    path: a.val === '/' ? ['Used on every page of the website.', 'Every path.'] : [`Used only on pages under ${a.val}`, `Paths that start with ${a.val}. This is not a security boundary.`],
    domain: ['Shared with every address under this one.', 'Not host-only. All subdomains get it.'],
    'max-age': [`It stays ${Cooked.human(c.life)}.`, `${a.val} seconds${c.capped ? ', cut to 400 days' : ''}.`], expires: [`It stays ${Cooked.human(c.life)}.`, `Expires in ${Cooked.human(c.asked)}${c.capped ? ', cut to 400 days' : ''}.`],
    partitioned: ['Kept separately for each website, so it can\'t track you from one to another.', 'CHIPS. Stored separately for each top-level site. Chrome 114, Firefox 141, Safari 26.2.'], priority: ['It tells the browser which cookies to delete first when there are too many.', 'Chromium only. It decides which cookies are evicted first.'],
  }[a.k];
};

const inValue = (r) => {
  const i = r.inside, c = r.cookie;
  if (!c.value) return ['Empty', 'Empty'];
  if (i.placeholder) return ['Hidden', 'Placeholder'];
  if (i.email) return [`Your email, ${Cooked.maskEmail(i.email)}`, `Email, ${Cooked.maskEmail(i.email)}`];
  if (i.phone) return ['A phone number', 'Phone number'];
  if (i.format === 'jwt') return ['A login token (JWT)', `JWT: ${i.claims.join(', ')}`];
  if (i.secret) return [r.login ? 'A random secret' : 'A random ID', `High-entropy, ${c.value.length} characters`];
  return i.format === 'json' ? ['A small list of settings', 'JSON'] : i.format === 'base64' ? ['Encoded text', 'Base64 text'] : ['Plain text, no secret', `Plain, ${plural(c.value.length, 'character')}`];
};
/* the sentence that says what the cookie is */
const whatOf = (r) => { const k = r.known && LOGIN(r.known), own = r.row && r.purpose !== 'login'; return k ? L(k.about) : own && r.row.own ? r.row.text : own && r.row.text && T() ? `${r.row.text} (Open Cookie Database)` : L(ABOUT[r.purpose]); };
const tagOf = (r) => (r.known ? LOGIN(r.known).tag : r.row && r.purpose !== 'login' ? `${PURPOSE[r.purpose]} · ${r.row.platform}` : PURPOSE[r.purpose]);
const factsOf = (r) => {
  const c = r.cookie, t = T(), hid = (k) => !c.known || c.blind.includes(k), none = c.told ? null : 'Not shown here';
  return c.loose && !c.told ? [r.row && ['Set by', r.row.platform], r.row?.kept && [t ? 'Declared lifetime' : 'Usually stays', r.row.kept], !c.bare && [t ? 'Value' : 'What\'s inside', L(inValue(r))]].filter(Boolean) : [
    [t ? 'Lifetime' : 'Stays for', hid('life') ? none : cap(Cooked.human(c.life))],
    [t ? 'Scope' : 'Sent to', hid('scope') ? none : c.hostOnly ? (t ? 'Host-only' : 'This one address') : (t ? `*.${c.domain}` : `All of ${c.domain}`)],
    [t ? 'Cross-site' : 'Works from other sites', hid('samesite') ? none : c.partitioned ? 'Kept separate per site' : c.sameSite === 'None' ? 'Yes, always' : c.sameSite === 'Strict' ? 'Never' : c.sameSite === 'Lax' ? 'Only when you click a link' : (t ? 'Unset: Lax in Chromium only' : 'Depends on the browser')],
    [t ? 'Value' : 'What\'s inside', c.bare ? null : L(inValue(r))],
  ].filter((x) => x[1]);
};
/** opts.live: the cookie came from the browser itself, so there is no line to explain or refuse */
const card = (r, i, opts = {}) => {
  const c = r.cookie, name = c.name || 'No name', m = Cooked.mend(r), t = T(), ask = !c.known && !!name && !!(r.login || r.known);
  const facts = c.keep && factsOf(r);
  const keep = ask || c.told ? null
    : c.loose ? ['na', ['The safety locks were not checked', 'Flags not given'], ['They matter most for cookies that keep you logged in, and this one doesn\'t look like a login.', 'This one doesn\'t look like a login. If you want them checked, paste the row from the cookie table in DevTools or the Set-Cookie line.']]
    : !c.known ? ['na', ['Only the name and value can be seen here', 'Name and value only'], ['This text doesn\'t include the safety locks. Paste the Set-Cookie line to check them.', 'A Cookie header and document.cookie don\'t include flags. Paste the Set-Cookie line for the full check.']]
    : !c.keep ? ['no', ['The browser refuses this cookie', `Refused: ${c.why}`], WHY[c.why]]
      : c.deletes ? ['na', ['This deletes the cookie', 'Deletion'], ['Its end date has passed, so the browser removes it. Websites do this when you log out.', 'The expiry is in the past, so the browser removes any stored cookie with the same name, domain and path.']]
        : ['', ['The browser saves this cookie', 'Accepted'], ['', c.script ? 'Set by script, so it can never be HttpOnly.' : `Stored as ${c.hostOnly ? 'a host-only' : 'a domain'} cookie.${c.prefix ? ` The ${c.prefix} prefix is valid.` : ''}`]];
  const missing = c.keep && c.known && r.login ? [!c.httpOnly && !c.script && ['HttpOnly', ['Missing. Any code on the page can read the login.', 'Missing. Scripts can read it.']], !c.secure && ['Secure', ['Missing. It can be sent over an unprotected connection.', 'Missing. It is also sent over http://.']], !c.sameSite && !c.blind.includes('samesite') && ['SameSite', ['Missing. Chrome, Edge and Brave use a safe setting on their own. Firefox and Safari don\'t.', 'Missing. Chromium 80+ uses Lax. Firefox and Safari have no such default.']]].filter(Boolean) : [];
  return `<article class="c" aria-labelledby="c${i}"><header><${opts.live ? 'h3' : 'h2'} class="cn" id="c${i}">${esc(cut(name, 80))}</${opts.live ? 'h3' : 'h2'}><span class="tag">${esc(tagOf(r))}</span></header>
    <p class="what">${esc(whatOf(r))}</p>
    ${opts.live || !keep ? '' : `<div class="keep ${keep[0]}"><b>${esc(L(keep[1]))}</b>${esc(L(keep[2]))}</div>`}
    ${facts ? `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v).replace(/\./g, '.<wbr>')}</dd></div>`).join('')}</dl>` : ''}
    ${r.findings.length ? `<ul class="fd">${r.findings.map((f) => `<li><h3><span class="tag ${f.sev}">${esc(L(SEV[f.sev]))}</span>${esc(L(f.t))}</h3><p>${esc(L(f.d))}</p>${f.fix ? `<p class="do">${esc(L(f.fix))}</p>` : ''}</li>`).join('')}</ul>` : ''}
    ${m ? `<div class="mend"><header><h3>${t ? 'Fixed header' : 'The fixed line'}</h3><span class="diff">${m.changes.map((x) => `<span>${esc(x)}</span>`).join(' ')}</span><button type="button" data-copy="${esc(m.line)}">Copy</button></header><pre>${esc(m.line)}</pre><p>${t ? 'Put your own value back in. Test it on a staging site first.' : 'This is for the person who runs the website. The value is left out.'}</p></div>` : ''}
    ${ask || c.told ? stepList(r.known && !r.known.key ? 'part' : 'login') + lockForm(name, c) : ''}
    ${opts.extra ? opts.extra(r, i) : ''}
    ${!opts.live && c.known && !c.told && (c.attrs.length || missing.length) ? `<details class="pieces" ${t ? 'open' : ''}><summary>What each part means<span class="pl" aria-hidden="true"></span></summary><ul class="pc">
      <li><code>${esc(cut(name, 60))}=${esc(Cooked.mask(c.value))}</code><p>${esc(L(['The name and the value. The value is hidden here.', `Name and value. The value is hidden and has ${c.value.length} characters.`]))}</p></li>
      ${c.attrs.slice(0, 40).map((a) => `<li class="${a.state === 'ok' ? '' : 'dead'}"><code>${esc(cut(a.key + (a.val ? `=${a.val}` : ''), 90))}</code><p>${esc(L(piece(a, c)))}</p></li>`).join('')}
      ${c.attrs.length > 40 ? `<li><p>And ${(c.attrs.length - 40).toLocaleString('en-IN')} more parts like these.</p></li>` : ''}
      ${missing.map(([k, p]) => `<li class="gone"><code>${k}</code><p>${esc(L(p))}</p></li>`).join('')}</ul></details>` : ''}</article>`;
};
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const nameCard = (name, rows) => {
  const row = Cooked.lookup(name, rows), probe = Cooked.parseSetCookie(`${name}=<value>`), is = Cooked.classify(probe, Cooked.inspect('<value>'), row, Cooked.knownLogin(name)), t = T(), known = is.known && LOGIN(is.known);
  const p = is.purpose === 'functional' && !row ? 'unknown' : is.purpose;
  const title = titleOf(p, row, known), tag = known ? known.tag : row && p !== 'login' ? `${PURPOSE[p]} · ${row.platform}` : PURPOSE[p];
  const about = `${known ? L(known.about) : aboutOf(p, row)}${row && row.text && !row.own && p !== 'login' && t ? ` Database entry: ${row.text}` : ''}${row && row.anyone && !row.own && p !== 'login' ? ` This is what it does on ${row.home.split(' ')[0]}. Other websites may use the same name for something else.` : ''}`;
  const facts = row && p !== 'login' ? [['Set by', row.platform], [t ? 'Declared lifetime' : 'Usually stays', row.kept || 'Not stated'], t ? ['Match', row.wildcard ? `Prefix ${row.name}*` : 'Exact name'] : ['Kind', row.category]] : [], step = known && !is.known.key ? 'part' : p;
  return { p, row, title, sum: known ? known.sum : row?.own ? row.text : ABOUT[p], tag: known ? known.tag : PURPOSE[p], full: tag, about, facts, step, html: `<article class="c"><header><h2 class="cn">${esc(cut(name, 80))}</h2><span class="tag">${esc(tag)}</span></header>
    <p class="what">${esc(about)}</p>
    ${facts.length ? `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
    ${stepList(step)}
    ${p === 'login' ? lockForm(name) : ''}</article>` };
};
return { T, L, esc, cut, cap, plural, WHY, SEV, PURPOSE, ABOUT, STEPS, LOGIN, titleOf, aboutOf, whatOf, tagOf, factsOf, card, nameCard };
})();
