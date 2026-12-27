/* A tiny WebDriver client for real Firefox and real WebKit (WebKitGTK, the engine Safari is built on) */
const { spawn } = require('child_process'), path = require('path'), fs = require('fs');
/* GECKODRIVER and FIREFOX: paths to the two programs, if they are not in the usual place */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function start(kind, port) {
  const env = { ...process.env, HOME: fs.mkdtempSync(path.join(require('os').tmpdir(), 'wd-')), LIBGL_ALWAYS_SOFTWARE: '1', WEBKIT_DISABLE_DMABUF_RENDERER: '1', WEBKIT_DISABLE_COMPOSITING_MODE: '1', WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', GDK_BACKEND: 'x11' };
  /* the made-up lab hosts live on this machine, so they skip the proxy */
  delete env.NODE_OPTIONS; for (const k of ['no_proxy', 'NO_PROXY']) env[k] = `${env[k] || ''},.test`; let xv; if (kind === 'webkit') { xv = spawn('Xvfb', [':' + (port % 100 + 20), '-screen', '0', '1600x1200x24'], { stdio: 'ignore' }); env.DISPLAY = ':' + (port % 100 + 20); await sleep(700); }
  const drv = kind === 'firefox' ? spawn(process.env.GECKODRIVER || 'geckodriver', ['--port', port, '--allow-system-access', ...(process.env.FIREFOX ? ['--binary', process.env.FIREFOX] : [])], { env, stdio: 'ignore' }) : spawn('WebKitWebDriver', ['--port=' + port], { env, stdio: 'ignore' });
  const stop = () => { drv.kill(); xv?.kill(); };
  drv.on('error', () => {});
  await sleep(700);
  /* no driver, or a second one on the same port: do not talk to the old one */
  if (!drv.pid || drv.exitCode !== null) { stop(); throw new Error(`${kind}: the driver did not start. Is port ${port} in use?`); }
  const call = async (m, u, body) => { const r = await fetch(`http://127.0.0.1:${port}${u}`, { method: m, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : m === 'POST' ? '{}' : undefined }), j = await r.json(); if (j.value && j.value.error) throw new Error(`${kind} ${j.value.error}: ${String(j.value.message).slice(0, 300)}`); return j.value; };
  const caps = kind === 'firefox' ? { alwaysMatch: { browserName: 'firefox', acceptInsecureCerts: true, 'moz:firefoxOptions': { args: ['-headless'], prefs: { 'network.proxy.type': 0, 'network.dns.localDomains': (process.env.LAB_HOSTS || '') } } } } : { alwaysMatch: { acceptInsecureCerts: true, 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } };
  const s = await call('POST', '/session', { capabilities: caps }).catch((e) => { stop(); throw e; }), b = '/session/' + s.sessionId;
  return { kind, version: s.capabilities.browserVersion, go: (u) => call('POST', b + '/url', { url: u }), js: (f, ...a) => call('POST', b + '/execute/sync', { script: `return (${f}).apply(null, arguments)`, args: a }), size: (w, h) => call('POST', b + '/window/rect', { width: w, height: h }), shot: async (f) => fs.writeFileSync(f, Buffer.from(await call('GET', b + '/screenshot'), 'base64')), cookies: () => call('GET', b + '/cookie'), pref: async (k) => { await call('POST', b + '/moz/context', { context: 'chrome' }); const v = await call('POST', b + '/execute/sync', { script: 'return Services.prefs.getBoolPref(arguments[0])', args: [k] }); await call('POST', b + '/moz/context', { context: 'content' }); return v; }, sleep, quit: async () => { await call('DELETE', b).catch(() => {}); stop(); } };
}
module.exports = { start, sleep };
