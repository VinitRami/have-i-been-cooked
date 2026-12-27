/* A real Chromium that can reach a throwaway HTTPS server on this machine under made-up host names.
   Everything else goes to the proxy in HTTPS_PROXY, or nowhere. Only this one certificate is trusted, by its key hash. */
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
function cert() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'lab-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-keyout', d + '/k', '-out', d + '/c', '-days', '2', '-subj', '/CN=lab'], { stdio: 'pipe' });
  const key = fs.readFileSync(d + '/k'), crt = fs.readFileSync(d + '/c'); fs.rmSync(d, { recursive: true });
  const spki = crypto.createHash('sha256').update(new crypto.X509Certificate(crt).publicKey.export({ type: 'spki', format: 'der' })).digest('base64');
  return { key, cert: crt, spki };
}
const launch = (c, hosts) => chromium.launch({ proxy: { server: process.env.HTTPS_PROXY || 'http://127.0.0.1:9', bypass: hosts.join(',') },
  args: [`--ignore-certificate-errors-spki-list=${c.spki}`, `--host-resolver-rules=${hosts.map((h) => `MAP ${h} 127.0.0.1`).join(',')}`] });
module.exports = { cert, launch };
