/* Have I Been Cooked? · shared site behaviour: reading level, colour theme, menu, contents, reveals */
{
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};

/* plain words or technical: pages listen for 'hibc:level' to re-render what they draw themselves */
const sw = document.getElementById('level');
const applyLevel = (t) => {
  root.dataset.level = t ? 't' : 's';
  if (sw) sw.setAttribute('aria-checked', String(t));
  document.dispatchEvent(new CustomEvent('hibc:level', { detail: t }));
};
if (sw) {
  sw.setAttribute('aria-checked', String(root.dataset.level === 't'));
  sw.addEventListener('click', () => {
    const t = sw.getAttribute('aria-checked') !== 'true';
    store.set('hibc-level', t ? 't' : 's');
    if (reduce) return applyLevel(t);
    document.body.classList.add('swap');
    setTimeout(() => { applyLevel(t); requestAnimationFrame(() => document.body.classList.remove('swap')); }, 180);
  });
}

/* colour theme: light or dark. Until someone presses the button, it is the one that the device uses */
const lamp = document.getElementById('theme'), night = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : night.matches);
const setTheme = (v) => { if (v === 'light' || v === 'dark') root.dataset.theme = v; else delete root.dataset.theme; if (lamp) { lamp.setAttribute('aria-checked', String(isDark())); lamp.title = isDark() ? 'Switch to light' : 'Switch to dark'; } };
setTheme(store.get('hibc-theme'));
lamp?.addEventListener('click', () => {
  /* the same as the device: then the page keeps following the device, for example when it turns dark in the evening */
  const v = isDark() ? 'light' : 'dark', keep = v === (night.matches ? 'dark' : 'light') ? 'system' : v;
  store.set('hibc-theme', keep); setTheme(keep);
});
night.addEventListener('change', () => setTheme(root.dataset.theme));

/* the phone menu */
const menu = document.getElementById('menu'), nav = document.getElementById('nav');
if (menu && nav) {
  nav.querySelectorAll('a').forEach((a, i) => a.style.setProperty('--i', i));
  const open = (o) => {
    menu.setAttribute('aria-expanded', String(o));
    nav.classList.toggle('open', o);
    if (o) nav.querySelector('a')?.focus({ preventScroll: true });
  };
  menu.addEventListener('click', () => open(menu.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { open(false); menu.focus(); } });
  document.addEventListener('click', (e) => { if (nav.classList.contains('open') && !e.target.closest('header.site')) open(false); });
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) open(false); });
}

/* the cookie that goes back to the top: it rolls in once the page title is half a screen away */
const up = document.getElementById('up'), title = document.querySelector('h1');
if (up && title) {
  new IntersectionObserver(([e]) => up.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top < 0), { rootMargin: '50% 0px 0px 0px' }).observe(title);
  /* the cookie is about to leave, so the keyboard goes to the top as well */
  up.addEventListener('click', () => { scrollTo({ top: 0 }); document.querySelector('header .brand')?.focus({ preventScroll: true }); });
}

/* long documents: the contents list follows the reader */
const toc = document.querySelector('.toc');
if (toc) {
  const links = [...toc.querySelectorAll('a[href^="#"]')];
  const secs = links.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  const mark = (id) => links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === `#${id}`));
  const io = new IntersectionObserver((es) => {
    const vis = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    if (vis[0]) mark(vis[0].target.id);
  }, { rootMargin: '-90px 0px -60% 0px' });
  secs.forEach((s) => io.observe(s));
}
}
