/* Have I Been Cooked? · the cookie engine
   Reads a Set-Cookie line the way a browser does (draft-ietf-httpbis-rfc6265bis, section 5), says whether the browser
   will keep it, what it is for and what is wrong with it. Pure functions: no network, no storage, no DOM. */
const Cooked = (() => {
const DAY = 86400, CAP = 400 * DAY, LIMIT = { text: 65536, lines: 1000, cookies: 50 };
const bytes = (s) => new TextEncoder().encode(s).length;
const trimWsp = (s) => s.replace(/^[ \t]+|[ \t]+$/g, '');
const lower = (s) => s.toLowerCase();

/* Where Chrome is stricter or looser than the draft, this follows Chrome: every rule here was checked against its cookie jar. */

/* ---------------------------------------------------------------- dates: the cookie-date algorithm, not Date.parse */
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
function cookieDate(text) {
  let time, day, month, year;
  for (const tok of text.split(/[\t\x20-\x2f\x3b-\x40\x5b-\x60\x7b-\x7e]+/).filter(Boolean)) {
    let m;
    if (/^\d/.test(tok)) {
      if (!time && tok.includes(':')) { if ((m = /^(\d+):(\d+):(\d+)$/.exec(tok))) time = [+m[1], +m[2], +m[3]]; }
      else if (day === undefined && /^\d{1,2}$/.test(tok)) day = +tok;
      else if (year === undefined && /^\d{1,5}$/.test(tok)) year = +tok;
    } else if (month === undefined && MONTHS.includes(lower(tok.slice(0, 3)))) month = MONTHS.indexOf(lower(tok.slice(0, 3)));
  }
  if (year >= 70 && year <= 99) year += 1900; else if (year >= 0 && year <= 69) year += 2000;
  if (!time || day === undefined || month === undefined || year === undefined) return null;
  if (day < 1 || day > 31 || time[0] > 23 || time[1] > 59 || time[2] > 59) return null;
  if (year < 1601) return -Infinity; // older than the clock: already over
  const t = Date.UTC(year, month, day, ...time), d = new Date(t);
  return d.getUTCMonth() === month && d.getUTCDate() === day ? t : null;
}

/* ---------------------------------------------------------------- hosts */
/* enough public suffixes to catch the usual mistakes; the page can hand in a full list through opts.suffix */
const SUFFIX = new Set(('co.in net.in org.in gov.in ac.in co.uk org.uk ac.uk gov.uk com.au net.au org.au co.nz co.za com.br com.mx com.sg com.my com.pk com.bd com.np co.jp ne.jp or.jp com.cn com.hk com.tw co.kr co.id com.tr com.ar com.co com.ph com.vn ' +
  'github.io gitlab.io vercel.app netlify.app pages.dev workers.dev web.app firebaseapp.com herokuapp.com azurewebsites.net cloudfront.net blogspot.com onrender.com fly.dev').split(' '));
const isIp = (h) => /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.includes(':') || /^\[.*\]$/.test(h);
const isSuffix = (h) => !h.includes('.') || SUFFIX.has(h);
const isLocal = (h) => h === 'localhost' || h.endsWith('.localhost') || /^127\./.test(h) || h === '[::1]';
/** "https://Shop.example.com:8443/cart" -> { host, https, path }, or null when it is not a web address */
function readHost(text) {
  const t = text.trim();
  if (!t) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(t) ? t : `https://${t}`);
    return /^https?:$/.test(u.protocol) && u.hostname && !/[%\s]/.test(u.hostname) ? { host: u.hostname, https: u.protocol === 'https:', path: u.pathname } : null;
  } catch { return null; }
}

/* ---------------------------------------------------------------- one Set-Cookie line */
const KNOWN = ['expires', 'max-age', 'domain', 'path', 'secure', 'httponly', 'samesite', 'partitioned', 'priority'];
/**
 * @param {string} line what follows "Set-Cookie:"
 * @param {{host?:string|null, https?:boolean, path?:string, now?:number, script?:boolean, suffix?:(h:string)=>boolean}} [opts]
 */
function parseSetCookie(line, opts = {}) {
  const { host = null, https = true, path = '/', now = Date.now(), script = false, suffix = isSuffix } = opts;
  const c = { raw: line, name: '', value: '', attrs: [], domain: null, hostOnly: true, path: null, expires: null, life: null, asked: null,
    secure: false, httpOnly: false, sameSite: null, partitioned: false, known: true, blind: [], script, keep: true, why: null, notes: [] };
  const refuse = (why) => { if (c.keep) { c.keep = false; c.why = why; } };
  if (/[\x00-\x08\x0a-\x1f\x7f]/.test(line)) refuse('control');
  const parts = line.split(';'), first = parts.shift(), eq = first.indexOf('=');
  c.name = trimWsp(eq < 0 ? '' : first.slice(0, eq)); c.value = trimWsp(eq < 0 ? first : first.slice(eq + 1));
  if (!c.name && !c.value) refuse('empty');
  if (!c.name && c.value.includes('=')) refuse('nameless-equals');
  if (/\t/.test(c.name + c.value)) refuse('control');
  if (bytes(c.name) + bytes(c.value) > 4096) refuse('size');

  const last = {};
  for (const p of parts) {
    const i = p.indexOf('='), key = trimWsp(i < 0 ? p : p.slice(0, i)), val = trimWsp(i < 0 ? '' : p.slice(i + 1)), k = lower(key);
    if (!key && !val) continue;
    if (/\t/.test(key + val)) refuse('control');
    const a = { key, val, k, state: KNOWN.includes(k) ? 'ok' : 'unknown' };
    c.attrs.push(a);
    if (a.state === 'unknown') continue;
    if (bytes(val) > 1024) { a.state = 'ignored'; continue; }
    if (last[k]) last[k].state = 'overridden';
    last[k] = a;
  }
  c.secure = !!last.secure; c.httpOnly = !!last.httponly; c.partitioned = !!last.partitioned;
  if (last.samesite) {
    const v = lower(last.samesite.val);
    c.sameSite = { strict: 'Strict', lax: 'Lax', none: 'None' }[v] || null;
    if (!c.sameSite) last.samesite.state = 'invalid';
  }
  // how long: Max-Age wins over Expires; both are cut to 400 days
  let ends = null, cut = false;
  if (last.expires) {
    const t = cookieDate(last.expires.val);
    if (t === null) last.expires.state = 'invalid'; else ends = t;
  }
  if (last['max-age']) {
    const v = last['max-age'].val;
    if (!/^[+-]?\d+$/.test(v)) last['max-age'].state = 'invalid';
    else { ends = v.startsWith('-') || +v === 0 ? -Infinity : now + Math.min(+v, 1e12) * 1000; if (last.expires && last.expires.state === 'ok') last.expires.state = 'overridden'; }
  }
  if (ends !== null) {
    c.asked = Math.round((ends - now) / 1000); cut = c.asked > CAP;
    c.life = Math.min(c.asked, CAP); c.expires = now + c.life * 1000;
  }
  c.capped = cut; c.deletes = c.life !== null && c.life <= 0;

  // where: Domain must cover this host and must not be a whole public suffix
  const dom = last.domain ? lower(last.domain.val.replace(/^\./, '')) : '';
  if (last.domain && last.domain.val === '.') refuse('domain');
  else if (dom) {
    const covers = host === null || host === dom || (!isIp(host) && host.endsWith(`.${dom}`));
    if (suffix(dom) && !isIp(dom)) { if (host === dom || (host === null && isLocal(dom))) c.domain = null; else refuse('suffix'); if (c.keep) last.domain.state = 'ignored'; }
    else if (!covers) refuse('domain');
    else if (host !== null && isIp(host)) last.domain.state = 'ignored';
    else { c.domain = dom; c.hostOnly = false; }
  } else if (last.domain) last.domain.state = 'ignored';
  if (last.path && last.path.val.startsWith('/')) c.path = last.path.val;
  else { if (last.path) last.path.state = 'invalid'; const i = path.lastIndexOf('/'); c.path = i > 0 ? path.slice(0, i) : '/'; }

  // rules that make the browser throw the whole cookie away
  const n = lower(c.name), safe = https || (host !== null && isLocal(host));
  if (!c.name && /^__(secure|host|http|host-http)-/i.test(c.value)) refuse('nameless-prefix');
  if (c.secure && !safe) refuse('secure-on-http');
  if (n.startsWith('__secure-') && !c.secure) refuse('prefix-secure');
  if (n.startsWith('__host-') && !(c.secure && !dom && last.path && last.path.val === '/')) refuse('prefix-host');
  if (/^__(host-)?http-/.test(n) && !(c.secure && c.httpOnly && !script)) refuse('prefix-http');
  if (c.sameSite === 'None' && !c.secure) refuse('none-insecure');
  if (c.partitioned && !c.secure) refuse('partitioned-insecure');
  if (script && c.httpOnly) refuse('script-httponly');
  c.prefix = (/^__(host-http|host|http|secure)-/i.exec(c.name) || [null])[0];
  return c;
}

/* ---------------------------------------------------------------- what a value holds */
const EMAIL = /[a-z0-9][a-z0-9._+-]{0,63}@[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63})*\.[a-z]{2,24}/i;
const PHONE = /(?:^|[^\d.\w-])(\+\d{1,3}[ -]?\d{4,5}[ -]?\d{4,6})(?!\d)/;
const PLACEHOLDER = /^(?:<[^>]*>|\[[\w .-]+\]|\{\{?[\w .-]+\}\}?|\$\{?\w+\}?|(?:x{3,}|X{3,}|\*{2,}|•{2,}|\.{3}|…)+|redacted|hidden|masked|value|secret|token|\.\.\.)$/i;
const b64 = (s) => {
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, ''));
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
  } catch { return null; }
};
const json = (s) => { if (!/^\s*[[{]/.test(s)) return null; try { return JSON.parse(s); } catch { return null; } };
function entropy(s) { const n = {}; for (const ch of s) n[ch] = (n[ch] || 0) + 1; return Object.values(n).reduce((h, k) => h - (k / s.length) * Math.log2(k / s.length), 0); }
/** long and random-looking: something that would be a secret if it logged you in */
function secretLike(v) {
  const s = v.replace(/^s:/, '');
  return s.length >= 16 && s.length <= 4096 && (s.match(/[A-Za-z0-9+/_=.~%-]{16,}/g) || []).some((run) => {
    const digits = /\d/.test(run), alpha = /[a-z]/i.test(run), mixed = /[a-z]/.test(run) && /[A-Z]/.test(run);
    if (/^[\d.]+$/.test(run) || !(digits ? alpha : mixed)) return false;
    if (!digits && run.split(/[-_.]/).every((w) => /^[A-Z]?[a-z]{2,}$/.test(w))) return false; // words, not noise
    return entropy(run) >= 2.9 && new Set(run).size >= 9;
  });
}
function inspect(value) {
  const out = { format: 'text', email: null, phone: null, id: false, secret: false, placeholder: PLACEHOLDER.test(value), steps: [], claims: null };
  if (!value || out.placeholder) return out;
  let v = value.replace(/^"(.*)"$/s, '$1');
  for (let i = 0; i < 2 && /%[0-9a-f]{2}/i.test(v); i++) { try { const d = decodeURIComponent(v); if (d === v) break; v = d; out.steps.push('percent-encoding'); } catch { break; } }
  const jwt = /^(?:Bearer\s+)?(eyJ[\w-]+)\.(eyJ[\w-]+)\.([\w-]*)$/.exec(v);
  let seen = v, data = null;
  if (jwt && json(b64(jwt[1]) || '') && (data = json(b64(jwt[2]) || ''))) { out.format = 'jwt'; out.claims = Object.keys(data).slice(0, 12); seen = JSON.stringify(data); }
  else if ((data = json(v))) out.format = 'json';
  else if (v.length >= 12 && /^[A-Za-z0-9+/_-]+={0,2}$/.test(v)) {
    const d = b64(v);
    if (d && d.length >= 8 && /^[\x09\x0a\x0d\x20-\x7e\u00a0-\uffff]+$/.test(d)) { seen = d; out.format = 'base64'; out.steps.push('base64'); data = json(d); if (data) out.format = 'json'; }
  }
  const text = typeof seen === 'string' ? seen.slice(0, 8192) : '';
  out.email = (EMAIL.exec(text) || [null])[0]; out.phone = (PHONE.exec(text) || [null, null])[1];
  out.id = /"(?:sub|user_?id|uid|customer_?id|account_?id)"\s*:/i.test(text);
  out.secret = out.format === 'jwt' || (out.format !== 'json' && out.format !== 'base64' && !out.email && secretLike(v));
  return out;
}
const mask = (v) => v.length <= 8 ? '•'.repeat(Math.max(3, Math.min(8, v.length))) : `${[...v].slice(0, 2).join('')}${'•'.repeat(8)}${[...v].slice(-2).join('')}`;
const maskEmail = (e) => e.replace(/^(.).*(@.).*(\.[^.]+)$/, '$1•••$2•••$3');

/* ---------------------------------------------------------------- what a cookie is for */
const TOKENISH = /csrf|xsrf|captcha|consent|nonce|verif/i;
/* the answer to a cookie message, such as "accept all" */
const CONSENT = /consent|^cookielawinfo|cookie[_-]?(?:law|control|polic)|opt[_-]?out|^(?:FCCDCF|OptanonAlertBoxClosed|didomi_token|borlabs-cookie|viewed_cookie_policy|cli_user_preference|cmplz_|complianz|cky-|cookieyes|axeptio|_iub_cs|__cmp|__tlbcpv|ckies_|TC_PRIVACY|moove_gdpr)|^(?:li_[gem]c|ckns_(?:policy|explicit|privacy))$/i;
const PLATFORM = /^(PHPSESSID|JSESSIONID.*|ASP\.NET_SessionId|ASPSESSIONID\w*|laravel_session|connect\.sid|CFID|CFTOKEN|_[a-z0-9]+_session|ci_session|rack\.session)$/i;
const STRONG = /(?:^|[^a-z])(?:auth|jwt|sso|saml|oauth|bearer)(?:$|[^a-z])|(?:auth|access|refresh|id|login|session|user|api|bearer)[_.-]?(?:token|jwt|key|secret)|remember[_.-]?(?:me|token|user)|logged[_.-]?in|\.AspNetCore\.(?:Identity|Cookies)|^wordpress_(?:sec|logged_in)/i;
const HINT = /sess|(?:^|[_.-])sid(?:$|[_.-])|^sid|sid$|auth|token|login/i;
const PREFS = /(?:^|[_.-])(?:lang|locale|theme|currency|country|region|tz|timezone|dark|font)(?:$|[_.-])/i;
const base = (n) => n.replace(/^__(?:host-http|host|http|secure)-/i, '');
/* names any site could pick for itself. The database ties them to one company, which is only right on that company's own domain. */
const ANYONE = /^(?:[a-z]{1,4}|(?:auth|api|access|user|session|viewer)[_-]?token|(?:user|server)?_?session(?:_?id|_unique_id)?|remember_me|u?uids?|uuidc|visitor(?:[_-]?id)?|viewer|version|hash|locale|(?:user)?lang|(?:device|unique|guest|user)_id|opt_?out|gdpr_status|is_gdpr|referrer_url|(?:user)?sync|audience|audit|callback|presence|campaign\w*)$/i;
/* cookies that are missing from the public list, in the same form. docs/RULES.md has the sources. */
const MORE = [
  ['_cb', 0, 'Chartbeat', 'Analytics', 'It gives each visitor an ID, so that the website can count its visitors.', '395 days', ''],
  ['_chartbeat2', 0, 'Chartbeat', 'Analytics', 'It remembers that you were here before, so that the website can tell new visitors from returning ones.', '395 days', ''],
  ['_cb_svref', 0, 'Chartbeat', 'Analytics', 'It remembers which website you came from.', '30 minutes', ''],
  ['cto_bundle', 0, 'Criteo', 'Marketing', 'It holds an ID that Criteo uses to show you ads.', '13 months', ''],
  ['cto_bidid', 0, 'Criteo', 'Marketing', 'It holds an ID that Criteo uses to show you ads.', '13 months', ''],
  ['ckns_mvt', 0, 'BBC', 'Functional', 'It puts you in a test group. The BBC uses it to compare two versions of a page.', '', 'bbc.co.uk bbc.com'],
  ['ckns_sylphid', 0, 'BBC', 'Analytics', 'It holds an ID that the BBC uses to count your visits.', '', 'bbc.co.uk bbc.com'],
  ['ckns_policy', 0, 'BBC', 'Functional', 'It remembers which kinds of cookies you allowed.', '1 year', 'bbc.co.uk bbc.com'],
  ['ckns_explicit', 0, 'BBC', 'Functional', 'It remembers that you answered the cookie message.', '1 year', 'bbc.co.uk bbc.com'],
  ['ckns_privacy', 0, 'BBC', 'Functional', 'It remembers that you saw the privacy message.', '1 year', 'bbc.co.uk bbc.com'],
];
/** rows: [name, wildcard 0|1, platform, category, description, retention, home domains][] from the Open Cookie Database.
    host: where the cookie lives; null when that isn't known; left out to ask about the name alone. */
function lookup(name, rows, host) {
  if (!name) return null;
  const n = base(name), h = host && host.toLowerCase(); let best = null;
  const theirs = (r) => {
    if (host === undefined || r[3] !== 'Marketing' && r[3] !== 'Analytics') return true;
    if (h && r[6] && r[6].split(' ').some((d) => h === d || h.endsWith('.' + d))) return true;
    if (!r[6]) return r[0].length > 2;
    return r[1] ? r[0][0] === '_' || r[0].length > 8 : !ANYONE.test(r[0]) || (!h && /^[A-Z]{3,}$/.test(r[0]));
  };
  for (const list of [MORE, rows || []]) for (const r of list) {
    if (r[1] ? n.startsWith(r[0]) && r[0].length >= 2 : n === r[0]) if (!best || (!r[1] && best[1]) || (r[1] === best[1] && r[0].length > best[0].length)) if (theirs(r)) best = r;
  }
  return best && { name: best[0], wildcard: !!best[1], platform: best[2], category: best[3], text: best[4], kept: best[5], home: best[6] || '', own: MORE.includes(best), anyone: !!best[6] && (best[1] ? best[0].length <= 8 && best[0][0] !== '_' : ANYONE.test(best[0])) };
}
/* Login cookies of well-known websites. The public list calls some of them marketing, and others are not on it.
   docs/RULES.md has the sources. google.* also covers google.co.in, google.de and so on.
   [company, its domains, the cookies that open the account, the ones that only work together with other login cookies] */
const LOGINS = [
  ['Facebook', 'facebook.com messenger.com', 'xs m_user', 'c_user'],
  ['Instagram', 'instagram.com', 'sessionid', 'ds_user_id'],
  ['TikTok', 'tiktok.com', 'sessionid sessionid_ss sid_tt sid_guard', 'uid_tt'],
  ['Google', 'google.com google.* youtube.com', '1PSID 3PSID LSID 1PLSID 3PLSID', 'SID HSID SSID APISID SAPISID 1PAPISID 3PAPISID 1PSIDTS 3PSIDTS'],
  ['LinkedIn', 'linkedin.com', 'li_at li_a', 'liap'],
  ['X', 'x.com twitter.com', 'auth_token', 'ct0'],
  ['Microsoft', 'microsoftonline.com live.com microsoft.com office.com', 'ESTSAUTH ESTSAUTHPERSISTENT MSPAuth WLSSC', 'ESTSAUTHLIGHT'],
  ['GitHub', 'github.com', 'user_session user_session_same_site', ''],
  ['Netflix', 'netflix.com', 'NetflixId', 'SecureNetflixId'],
  ['Spotify', 'spotify.com', 'sp_dc', 'sp_key'],
  ['Shopee', 'shopee.sg shopee.com.my shopee.co.th shopee.co.id shopee.vn shopee.ph shopee.tw shopee.com.br', 'SPC_EC SPC_ST', 'SPC_U'],
  ['Slack', 'slack.com', 'd', ''],
  ['BBC', 'bbc.co.uk bbc.com', 'ckns_atkn', 'ckns_id ckns_idtkn'],
  ['Roblox', 'roblox.com', '.ROBLOSECURITY', ''],
].reduce((map, [who, home, keys, parts]) => {
  const put = (names, key) => names.split(' ').filter(Boolean).forEach((n) => map.set(n, [...(map.get(n) || []), { who, home: home.split(' '), key }]));
  put(keys, true); put(parts, false); return map;
}, new Map());
const COUNTRY = /(?:^|\.)google\.(?:com?\.)?[a-z]{2}$/;
/** host as in lookup. near: companies that another cookie in the same text belongs to.
    -> { who: [company], home, key, anyone: other websites may use this name, common: they use it for a login too } */
function knownLogin(name, host, near) {
  const n = base(name || ''), h = host && host.toLowerCase(), own = ANYONE.test(n) && !/^[A-Z]{3,}$/.test(n);
  const hit = (LOGINS.get(n) || []).filter((l) => host === undefined ? n.length > 1 : h ? l.home.some((d) => d === 'google.*' ? COUNTRY.test(h) : h === d || h.endsWith('.' + d)) : !own || !!near && near.has(l.who));
  if (!hit.length) return null;
  const anyone = host === undefined && ANYONE.test(n);
  return { who: hit.map((l) => l.who), home: hit[0].home[0], key: hit[0].key, anyone, common: anyone && /session|token/i.test(n) };
}
function classify(c, inside, row, known = null) {
  // a short value like "deleted" opens nothing
  if (known) { const login = known.key && (inside.placeholder || c.value.length >= 10); return { login, sure: login, purpose: 'login', guessed: false, known }; }
  const n = base(c.name), tracking = row && (row.category === 'Marketing' || row.category === 'Analytics');
  // a login-shaped name wins over the database: "auth_token" is listed there as one company's marketing cookie
  const hint = !TOKENISH.test(n) && !CONSENT.test(n) && (STRONG.test(n) || PLATFORM.test(n) || inside.format === 'jwt' || (!tracking && HINT.test(n)));
  const login = hint && (inside.secret || inside.placeholder);
  const sure = login && !PLATFORM.test(n) && (inside.format === 'jwt' || STRONG.test(n));
  const purpose = login ? 'login' : CONSENT.test(n) ? 'consent' : TOKENISH.test(n) ? 'security' : row ? { Marketing: 'marketing', Analytics: 'analytics', Security: 'security' }[row.category] || 'functional' : PREFS.test(n) ? 'preferences' : hint ? 'functional' : 'unknown';
  return { login, sure, purpose, guessed: !row, known };
}

/* ---------------------------------------------------------------- findings. text = [plain words, technical] */
function judgeCookie(c, ctx = {}) {
  const { https = true, rows = null } = ctx, at = c.domain || c.host || ctx.host || null, inside = inspect(c.value);
  // a name typed by hand says nothing about the website, so it is read like a name alone
  const by = at === null && c.loose ? undefined : at, row = lookup(c.name, rows, c.bare ? by : at), is = classify(c, inside, row, knownLogin(c.name, by, ctx.near));
  if (is.known && is.login && !inside.placeholder) inside.secret = true;
  const f = [], q = c.name || 'This cookie', add = (sev, id, t, d, fix) => f.push({ sev, id, t, d, fix });
  const sev = is.sure ? 'high' : 'medium', kind = is.sure ? 'login' : 'session';
  // a lock that nobody has looked at is not there and not missing either
  const seen = (k) => c.known && !c.blind.includes(k), hidden = seen('httponly') && c.httpOnly;
  if (c.keep && !c.deletes) {
    if (is.login && seen('httponly') && !c.httpOnly) add(sev, 'no-httponly', ['Any code on the page can copy your login', `A ${kind} cookie that page scripts can read`],
      [is.sure ? `${q} keeps people logged in, but code on the page can read it. An ad script or a bug on the page could copy it.` : `${q} looks like the ID of your visit. If the website uses it to keep you logged in, any code on the page could copy it.`,
       `${q} is not HttpOnly, so every script can read it through document.cookie. One XSS bug is enough to steal the session, and MFA does not help after login.`], ['Add the HttpOnly lock.', 'Add HttpOnly.']);
    if (is.login && seen('secure') && !c.secure && https) add(sev, 'no-secure', ['Your login can be sent without protection', `A ${kind} cookie that can travel unencrypted`],
      [`${q} is also sent over connections that are not secure. On public Wi-Fi, someone nearby could read it.`, `${q} is not marked Secure, so the browser attaches it to http:// requests too.`], ['Add the Secure lock.', 'Add Secure.']);
    if (is.login && c.known && !https) add('high', 'http-login', ['Your login is sent without protection', 'A credential over plain HTTP'],
      ['This website has no secure connection, so anyone on the same network can read your login.', 'The response came over http://, so others on the network can read the value whatever flags it has.'], ['Move the website to https://.', 'Serve over HTTPS, then add Secure.']);
    if ((is.login || is.known) && c.sameSite === 'None') add('medium', 'none-login', ['Other websites can use your login in the background', `A ${kind} cookie sent with requests from other sites`],
      [`When another website contacts this one, the browser sends ${q} too, and you don't see it.`, `With SameSite=None the browser sends ${q} with cross-site requests, which makes request forgery possible.`], ['Set SameSite to Lax.', 'Use SameSite=Lax, or Strict for high-value actions.']);
    const pii = [inside.email && 'email address', inside.phone && 'phone number'].filter(Boolean).join(' and ');
    if (pii) add(hidden ? 'medium' : 'high', 'pii', [`Anyone who sees this cookie can read your ${pii}`, `${pii[0].toUpperCase()}${pii.slice(1)} in a cookie`],
      [hidden ? `The browser sends ${q}, with your ${pii} in it, on every request to this website.` : `${q} holds your ${pii}, and any code on the page can read it.`, `${q} holds ${inside.steps.length ? `(after ${inside.steps.join(' and ')}) ` : ''}a readable ${pii}${hidden ? '. It is HttpOnly, but the browser sends it with every request.' : seen('httponly') ? ' and is not HttpOnly.' : '.'}`],
      ['Keep it on the server and store only an ID.', 'Store a random ID and look the person up on the server.']);
    if (is.purpose === 'marketing' && !c.partitioned) add('medium', 'tracker', [`${row.platform} can track you`, `Cross-site marketing cookie (${row.platform})`],
      ['It can recognise you on other websites too and learn what you look at and buy.', 'This marketing cookie is not partitioned, so it is the same ID on every site that loads this vendor.'], ['Ask visitors before you set it.', 'Set it only after consent, or make it Partitioned where it is embedded.']);
    if (is.purpose === 'analytics') add('info', 'analytics', ['It counts your visits', `Analytics (${row.platform})`], ['It counts which pages you open and for how long. Websites use it for their own statistics.', 'A first-party ID used to measure visits.']);
    if (inside.format === 'jwt' && !pii && inside.id) add('info', 'jwt-id', ['This login token has your details in it', 'JWT with identifying claims'], ['Anyone who gets a copy can read who you are, even after it expires.', `The token is encoded and anyone can decode it. Claims: ${inside.claims.join(', ')}.`], ['Keep only the details it needs.', 'Keep only the sub and exp claims.']);
    if (is.login && c.known && !c.hostOnly) add('info', 'wide-domain', ['Every part of the site gets the login', 'Credential shared with all subdomains'], [`${q} is also sent to every address ending in ${c.domain}, such as a blog or an old test site.`, `Domain=${c.domain} means it is not host-only. One weak subdomain can read or overwrite it.`], ['Remove Domain if one address is enough.', 'Remove Domain, and think about using the __Host- prefix.']);
    if (is.login && c.known && c.life > 90 * DAY) add('info', 'long-login', ['You stay logged in for a long time', 'Long-lived credential'], [`A copied login would work for up to ${human(c.life)}.`, `The lifetime is ${human(c.life)}. Rotate it, or tie it to the device with DBSC.`], ['Make it shorter, or renew it often.', 'Shorten Max-Age and rotate on use.']);
    if (is.login && seen('samesite') && !c.sameSite) add('info', 'no-samesite', ['Not every browser protects this cookie', 'No SameSite, and the default depends on the browser'], ['The SameSite lock is missing. Chrome, Edge and Brave use a safe setting on their own, but Firefox and Safari don\'t.', 'Chromium 80+ treats it as Lax. Firefox and Safari have no such default, so they can send it with cross-site requests.'], ['Add SameSite=Lax.', 'Set SameSite=Lax.']);
    if (c.capped) add('info', 'capped', ['It asks to stay too long', 'Lifetime above the 400-day cap'], [`It asks for ${human(c.asked)}. Chrome and Firefox keep it 400 days at most.`, `It asks for ${human(c.asked)}. Chrome and Firefox store it as 400 days.`]);
  }
  return { cookie: c, inside, row, ...is, findings: f };
}
const RANK = { high: 0, medium: 1, info: 2 };
/** the locks that the person was asked about and left at "Not sure" */
const unseen = (c) => (c.told ? ['httponly', 'secure', 'samesite'].filter((k) => c.blind.includes(k)) : []);
function verdict(reports) {
  const live = reports.filter((r) => r.cookie.keep), all = live.flatMap((r) => r.findings).sort((a, b) => RANK[a.sev] - RANK[b.sev]);
  const n = { high: 0, medium: 0, info: 0 }; all.forEach((f) => n[f.sev]++);
  return { done: !reports.length ? null : !live.length ? 'refused' : n.high ? 'cooked' : n.medium ? 'toasted' : 'raw', n, refused: reports.length - live.length, unknown: reports.some((r) => !r.cookie.known || unseen(r.cookie).length > 0) };
}
function human(s) {
  if (s === null) return 'until you close the browser';
  if (s <= 0) return 'deleted at once';
  const u = [[365 * DAY, 'year'], [30.44 * DAY, 'month'], [DAY, 'day'], [3600, 'hour'], [60, 'minute'], [1, 'second']];
  if (s === CAP) return '400 days';
  for (const [k, w] of u) if (s >= k * (w === 'month' ? 2 : 1) - .5) { const x = Math.round(s / k); return `${x.toLocaleString('en-IN')} ${w}${x === 1 ? '' : 's'}`; }
  return `${s} seconds`;
}

/* ---------------------------------------------------------------- the same cookie, mended. The value never appears in it. */
function mend(r) {
  const c = r.cookie, why = c.why, ch = [];
  if (!c.known || c.blind.length || ['size', 'empty', 'control', 'nameless-prefix', 'nameless-equals'].includes(why)) return null;
  const host = c.prefix && /^__host-/i.test(c.prefix), http = c.prefix && /http-$/i.test(c.prefix);
  let secure = c.secure, httpOnly = c.httpOnly, ss = c.sameSite, dom = c.domain, path = c.live ? c.path : (c.attrs.find((a) => a.k === 'path' && a.state === 'ok') || { val: null }).val;
  const need = (on, what) => { if (on) ch.push(what); return on; };
  if (need(!secure && (r.login || c.prefix || ss === 'None' || c.partitioned), '+ Secure')) secure = true;
  if (need(!httpOnly && (r.login || http), '+ HttpOnly')) httpOnly = true;
  if (need(r.login && (ss === 'None' || !ss), ss ? 'SameSite=Lax' : '+ SameSite=Lax')) ss = 'Lax';
  if (host && path !== '/') { path = '/'; ch.push('+ Path=/'); }
  const badDomain = c.attrs.some((a) => a.k === 'domain') && (host || why === 'domain' || why === 'suffix');
  if (need(badDomain, '− Domain')) dom = null;
  if (c.script && (why || r.login)) ch.push('sent by the server, not by page code');
  if (!ch.length) return null;
  const out = [`${c.name}=<value>`];
  if (dom) out.push(`Domain=${dom}`);
  if (path) out.push(`Path=${path}`);
  if (c.life !== null) out.push(c.live ? 'Max-Age=<as now>' : `Max-Age=${Math.max(0, c.life)}`);
  if (secure) out.push('Secure'); if (httpOnly) out.push('HttpOnly'); if (ss) out.push(`SameSite=${ss}`); if (c.partitioned) out.push('Partitioned');
  return { line: `Set-Cookie: ${out.join('; ')}`, changes: ch };
}

/* ---------------------------------------------------------------- names and values copied by hand, mostly from the cookie table behind F12 */
const WORD = /^[\w!#$%&'*+.^`|~-]{1,256}$/;
/* shapes that only a value has: a JWT or packed JSON, Google Analytics, Facebook, a signed ID, a UUID, a long number, or a hidden value */
const SHAPE = /^(?:(?:base64-)?eyJ[\w+/=%.-]{6,}|(?:%7B%22|[[{]["{[\]}])[^]*|G[AS]\d\.\d\.\S+|fb\.\d\.\d{6,}\S*|s(?:%3A|:)[\w-]{16,}\.\S+|[\da-fA-F]{8}(?:-[\da-fA-F]{4}){3}-[\da-fA-F]{12}|[\d.]{6,}|<value>)$/;
/* "visid_incap_1234567" is made of words and one number. A random value changes from letter to digit all the time */
const wordy = (s) => s.length >= 3 * (s.match(/[A-Z]?[a-z]+|[A-Z]+|\d+/g) || [s]).length;
/* a name that says something, because it is known or looks like a known kind */
function hinted(t, rows) {
  if (!WORD.test(t) || SHAPE.test(t)) return false;
  const n = base(t); if ([PLATFORM, STRONG, HINT, TOKENISH, PREFS, CONSENT].some((r) => r.test(n)) || knownLogin(t)) return true;
  const r = lookup(t, rows); return !!r && (!r.wildcard || r.name.length > 3);
}
const nameish = (t, rows) => WORD.test(t) && !SHAPE.test(t) && (hinted(t, rows) || /_|[a-z]\d/i.test(t));
/* "a=b" is a pair. A value can end with = signs, because base64 does */
const paired = (t) => { let n = t.length; while (n && t[n - 1] === '=') n--; const i = t.indexOf('='); return i >= 0 && i < n; };
const isValue = (t, rows) => SHAPE.test(t) || (!/\s/.test(t) && !paired(t) && !hinted(t, rows) && secretLike(t) && !wordy(t));
/* short words that are a setting and not the name of a cookie */
const PLAIN = /^(?:dark|light|system|true|false|yes|no|on|off|\d+|[a-z]{2}(?:[_-][A-Za-z]{2})?)$/;
const HEADER = /^(?:x-|content-|accept|access-control-|cache-control|connection|date|etag|expires|host|keep-alive|last-modified|link|location|origin|pragma|referer|report-to|server|strict-|transfer-|user-agent|vary|via|alt-svc|age|nel|cf-|sec-|authorization)/i;
/** "name value", "name: value" or "name, value" on one line -> [name, value], or null */
function pairOf(l, rows) {
  const back = /^(\S+)\s+(\S+)$/.exec(l); if (back && isValue(back[1], rows)) return hinted(back[2], rows) ? [back[2], back[1]] : null;
  const m = /^["'`]?([^\s:=;,"'`]+)["'`]?(\s*[:,]\s*|\s+)["'`]?([^=\s][^]*)$/.exec(l); if (!m || ATTR.test(l)) return null;
  const a = m[1], v = m[3].replace(/["'`]$/, ''), one = !/\s/.test(v);
  if (!WORD.test(a) || HEADER.test(a) || isValue(a, rows)) return null;
  if (isValue(v, rows)) return [a, v];
  if (!nameish(a, rows)) return null;
  // two names next to each other are not a name and a value
  return one ? (!PLAIN.test(v) && (hinted(v, rows) || v.includes('_')) ? null : [a, v]) : m[2].includes(':') ? [a, v] : null;
}
/** "ckns_ideyJ0eXAi...": the value was pasted right behind the name */
function glued(w, rows) {
  const at = w.search(/(?:eyJ[\w-]{6}|GA1\.\d\.|GS[12]\.\d\.|fb\.1\.\d{6}|%7B%22)/);
  if (at > 1 && WORD.test(w.slice(0, at))) return [w.slice(0, at), w.slice(at)];
  if (hinted(w, rows)) return null;
  const name = [...LOGINS.keys(), ...[...MORE, ...(rows || [])].map((r) => (r[1] ? '' : r[0]))].filter((n) => n.length > 3 && w.startsWith(n)).sort((a, b) => b.length - a.length)[0];
  return name && isValue(w.slice(name.length), rows) ? [name, w.slice(name.length)] : null;
}
/* one row of the cookie table. Chrome, Edge and Brave copy it with tabs between the columns. A row that was not copied to
   its end can miss the last columns, and a column that is not there is not the same as a column without a tick */
const COLUMNS = ['name', 'value', 'domain', 'path', 'expires', 'size', 'httponly', 'secure', 'samesite', 'partition', 'cross', 'priority'];
/* Safari puts Secure before HttpOnly, and it writes the size with its unit: "26 B" */
const SAFARI = ['name', 'value', 'domain', 'path', 'expires', 'size', 'secure', 'httponly', 'samesite'], isSafari = (cells) => cells.length > 6 && cells.length < 11 && /^[\d.,\s]+[KM]?B$/.test(cells[5]) && /^\//.test(cells[3]);
const tableHead = (cells) => cells.map((h) => COLUMNS.find((c) => h.toLowerCase().replace(/[\s-]/g, '').startsWith(c)) || '');
function tableRow(cells, order, opts) {
  const safari = order === COLUMNS && isSafari(cells); if (safari) order = cells.length > 9 ? [...SAFARI.slice(0, 8), 'partition', 'samesite'] : SAFARI;
  const at = (k) => cells[order.indexOf(k)], tick = (v) => /^(?:[✓✔☑]\ufe0f?|true|yes)$/i.test(v), box = (v) => v !== undefined && (tick(v) || /^(?:|false|no|-)$/i.test(v));
  const ends = at('expires') || '', session = /^session$/i.test(ends), t = /^\d{4}-\d\d-\d\dT/.test(ends) ? Date.parse(ends) : NaN, now = opts.now ?? Date.now();
  if (!at('name') || !/^\//.test(at('path') || '') || !(session || t || safari) || !box(at('httponly')) || !box(at('secure')) || (at('secure') === '' && order.indexOf('secure') === cells.length - 1) || (safari && cells.length < 8)) return null;
  const dom = at('domain') || '', ss = at('samesite'), site = ss && ['None', 'Lax', 'Strict'].find((x) => x.toLowerCase().startsWith(ss.toLowerCase()));
  const c = parseSetCookie([`${at('name')}=${(at('value') || '').replace(/;/g, '%3B')}`, dom.startsWith('.') && `Domain=${dom}`, `Path=${at('path')}`, t && `Max-Age=${Math.min(CAP, Math.max(1, Math.round((t - now) / 1000)))}`,
    tick(at('httponly')) && 'HttpOnly', tick(at('secure')) && 'Secure', site && `SameSite=${site}`, at('partition') && 'Partitioned'].filter(Boolean).join('; '), { ...opts, host: dom.replace(/^\./, '') || null, https: true });
  // it is in the table, so the browser has already accepted it
  c.keep = true; c.why = null; c.host = dom.replace(/^\./, '') || null; c.live = true; if (ss === undefined) c.blind = ['samesite'];
  // Safari writes the date the way the computer is set up, and it leaves SameSite empty for None too, so both stay open
  if (safari) c.blind = [!session && 'life', !site && 'samesite'].filter(Boolean);
  return c;
}
const byHand = (name, value, opts, extra) => Object.assign(parseSetCookie(`${name}=${value.replace(/;/g, '%3B')}`, opts), { known: false, loose: true }, extra);
const bareName = (name, opts) => byHand(name, '<value>', opts, { bare: true });

/* ---------------------------------------------------------------- whatever people paste */
const ATTR = /;\s*(?:expires|max-age|domain|path|samesite)\s*=|;\s*(?:secure|httponly|partitioned)\s*(?:;|$)/i;
/** -> { kind: 'empty'|'export'|'headers'|'jar'|'name'|'value'|'site'|'none', cookies, loose, name?, skipped, cut }. loose: values without a name */
function read(text, opts = {}) {
  const res = { kind: 'empty', cookies: [], loose: [], skipped: 0, bound: false, cut: text.length > LIMIT.text };
  const src = text.slice(0, LIMIT.text).replace(/\r\n?/g, '\n').replace(/[\u200b-\u200d\ufeff]/g, '');
  if (!src.trim()) return res;
  if (/^#\s*(?:Netscape )?HTTP Cookie File/im.test(src) || (/^\s*[[{]/.test(src) && /"(?:httpOnly|hostOnly|expirationDate|sameSite)"\s*:/i.test(src) && /"value"\s*:/i.test(src))) return { ...res, kind: 'export' };
  const lines = src.split('\n'), push = (l, o) => { if (res.cookies.length < LIMIT.cookies) res.cookies.push(parseSetCookie(l, { ...opts, ...o })); else res.cut = true; };
  const jar = (s) => s.split(';').map(trimWsp).filter(Boolean).forEach((p) => { if (res.cookies.length >= LIMIT.cookies) { res.cut = true; return; } const c = parseSetCookie(p, { ...opts }); c.known = false; res.cookies.push(c); });
  let heads = 0, m;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if ((m = /^[\s<*]*set-cookie\s*[:\t](.*)$/i.exec(l))) { heads++; let v = m[1]; if (!v.trim() && lines[i + 1] && /=/.test(lines[i + 1])) v = lines[++i]; push(v); }
    else if (/^\s*set-cookie\s*$/i.test(l) && lines[i + 1]) { heads++; push(lines[++i]); }
    else if ((m = /^[\s>*]*cookie\s*:(.*)$/i.exec(l))) { heads++; jar(m[1]); }
    else if ((m = /document\.cookie\s*=\s*(["'`])(.*?)\1/.exec(l))) { heads++; push(m[2], { script: true }); }
    else if (/^[\s<*]*secure-session-registration\s*:/i.test(l)) res.bound = true;
    else if (l.trim()) res.skipped++;
  }
  if (heads) return { ...res, kind: res.cookies.some((c) => c.known) ? 'headers' : 'jar' };
  res.skipped = 0;
  const known = opts.rows, seq = [], rows = lines.filter((l) => l.trim()).map((l) => (l.includes('\t') ? l.replace(/^ +| +$/g, '') : l.trim()));
  const hand = ([name, value], extra) => seq.push(byHand(name, value, opts, extra));
  if (rows.length === 1 && !/\s/.test(rows[0])) {
    const word = rows[0].replace(/^["'`]|["'`,:]+$/g, ''), domain = /\.[a-z]{2,}$/i.test(word) && !/^\.|sid$|session/i.test(word) && /^[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|org|net|in|co|io|dev|app|uk|example)$/i.test(word);
    const both = !domain && !SHAPE.test(word) && !paired(word) && glued(word, known);
    if (both) return { ...res, kind: 'jar', cookies: [byHand(...both, opts, { glued: true })] };
    if (!domain && isValue(word, known)) return { ...res, kind: 'value', loose: [word] };
    if (WORD.test(word) && !domain) return { ...res, kind: 'name', name: word };
    if (/^https?:\/\/\S+$/i.test(rows[0]) || readHost(rows[0]) && /^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(rows[0])) return { ...res, kind: 'site', name: readHost(rows[0])?.host || rows[0] };
  }
  if (rows.length > LIMIT.lines) { rows.length = LIMIT.lines; res.cut = true; }
  const lined = rows.some((l) => ATTR.test(l)); let order = COLUMNS, m2;
  for (let i = 0; i < rows.length; i++) {
    if (seq.length >= LIMIT.cookies) { res.cut = true; break; }
    const l = rows[i], next = rows[i + 1];
    if (/^[^=\t]*\t/.test(l)) {
      const cells = l.split('\t').map(trimWsp);
      if (/^name$/i.test(cells[0]) && /^value$/i.test(cells[1])) { order = tableHead(cells); continue; }
      if (cells.length > 6 && [1, 3].every((k) => /^(?:TRUE|FALSE)$/.test(cells[k]))) return { ...res, kind: 'export', cookies: [] };
      const c = tableRow(cells, order, opts); if (c) { seq.push(c); continue; }
      if (cells.length > 2 && WORD.test(cells[0]) && cells[1] && (nameish(cells[0], known) || isValue(cells[1], known) || /^\.?[\w-]+(?:\.[\w-]+)+$/.test(cells[2]))) { hand(cells); continue; }
    }
    if ((m2 = /^(?:cookie\s*)?name\s*[:=]\s*(\S+)$/i.exec(l))) {
      const v = next && /^(?:cookie\s*)?value\s*[:=]\s*(\S.*)$/i.exec(next);
      if (v) { hand([m2[1], v[1]]); i++; continue; } if (WORD.test(m2[1]) && /^[^=]*:/.test(l)) { seq.push(m2[1]); continue; }
    }
    if ((m2 = /^(?:cookie\s*)?name\s*:\s*(\S+?)[\s,;]+(?:cookie\s*)?value\s*:\s*(\S.*)$/i.exec(l))) { hand(m2.slice(1)); continue; }
    const p = pairOf(l, known); if (p) { hand(p); continue; }
    if (/^[\w-]+:\s/.test(l) || /^HTTP\/\d/i.test(l)) { res.skipped++; continue; }
    const word = l.replace(/^["'`]|["'`,:]+$/g, ''), q = next && !/\s/.test(l) && (rows.length === 2 || isValue(next, known)) && pairOf(`${word}\t${next}`, known);
    if (q) { hand(q); i++; continue; }
    if (isValue(word, known)) { res.loose.push(word); res.skipped++; continue; }
    if (WORD.test(word)) { seq.push(word); continue; }
    if (!l.includes('=')) {
      const many = l.split(/[\s,;]+/).filter(Boolean).slice(0, 4 * LIMIT.cookies), ok = (w) => nameish(w, known);
      if (many.length > 1 && many.every((w) => WORD.test(w) && !isValue(w, known)) && (/[,;]/.test(l) ? many.some(ok) : many.every(ok))) seq.push(...many); else res.skipped++;
      continue;
    }
    if (ATTR.test(l) || (lined && !l.includes(';'))) seq.push(parseSetCookie(l, opts));
    else if (l.includes(';')) l.split(';').map(trimWsp).filter(Boolean).slice(0, LIMIT.cookies + 1).forEach((x) => seq.push(Object.assign(parseSetCookie(x, opts), { known: false })));
    else seq.push(Object.assign(parseSetCookie(l, opts), { known: false, loose: true }));
  }
  // plain words count as names only when at least one of them looks like a cookie's name
  const names = seq.filter((c) => typeof c === 'string'), real = names.some((n) => nameish(n, known));
  if (names.length === 1 && seq.length === 1 && real) return { ...res, kind: 'name', name: names[0] };
  if (!real) res.skipped += names.length;
  const all = seq.filter((c) => typeof c !== 'string' || real).map((c) => (typeof c === 'string' ? bareName(c, opts) : c));
  if (all.length > LIMIT.cookies) res.cut = true;
  res.cookies = all.slice(0, LIMIT.cookies);
  if (!res.cookies.length) return { ...res, kind: res.loose.length ? 'value' : 'none' };
  return { ...res, kind: res.cookies.some((c) => c.known) ? 'headers' : 'jar' };
}
/** the whole thing: text in, verdict out */
function check(text, opts = {}) {
  const got = read(text, opts), locks = opts.locks || new Map();
  if (got.kind === 'name' && locks.has(got.name)) { got.kind = 'jar'; got.cookies = [bareName(got.name, opts)]; }
  // the person looked in the cookie table and told us which locks the cookie has. An answer that is not there stays open
  for (const c of got.cookies) if (!c.known && locks.has(c.name)) { const l = locks.get(c.name), open = ['httpOnly', 'secure', 'sameSite'].filter((k) => l[k] === undefined); Object.assign(c, { httpOnly: !!l.httpOnly, secure: !!l.secure, sameSite: l.sameSite || null }, { known: true, told: true, blind: ['life', 'scope', ...open.map((k) => k.toLowerCase())] }); }
  const near = new Set(got.cookies.flatMap((c) => knownLogin(c.name, c.domain || c.host || opts.host || null)?.who || []));
  const reports = got.cookies.map((c) => judgeCookie(c, { ...opts, near }));
  return { ...got, reports, verdict: verdict(reports) };
}
return { check, read, unseen, parseSetCookie, cookieDate, inspect, secretLike, lookup, knownLogin, classify, judgeCookie, verdict, mend, human, mask, maskEmail, readHost, isSuffix, DAY, CAP, LIMIT };
})();
if (typeof module !== 'undefined') module.exports = Cooked;
