/* Mutation test: break engine.js in one small way at a time; the tests must notice every time. A survivor is a rule nobody checks. */
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const src = fs.readFileSync(path.join(__dirname, '../src/engine.js'), 'utf8'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-'));
const OPS = [[/ && /g, ' || '], [/ \|\| /g, ' && '], [/ === /g, ' !== '], [/ !== /g, ' === '], [/ > /g, ' >= '], [/ < /g, ' <= '], [/ >= /g, ' > '], [/ <= /g, ' < '], [/!c\./g, 'c.'], [/\btrue\b/g, 'false'], [/\bfalse\b/g, 'true'], [/'high'/g, "'medium'"], [/'medium'/g, "'high'"], [/\brefuse\('/g, "void('"], [/\badd\((?=sev|'|c\.)/g, 'void('], [/\* 1000/g, '* 999'], [/\bMath\.min\b/g, 'Math.max']];
const skip = [...src.matchAll(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g)].map((m) => [m.index, m.index + m[0].length]);
let muts = []; for (const [re, to] of OPS) for (const m of src.matchAll(re)) if (!skip.some(([a, b]) => m.index >= a && m.index < b) && m.index > src.indexOf('const bytes')) muts.push({ at: m.index, from: m[0], to });
const every = +(process.argv[2] || 1); muts = muts.filter((_, i) => i % every === 0);
const line = (i) => src.slice(0, i).split('\n').length;
(async () => { let alive = [], i = 0, dead = 0; await Promise.all(Array.from({ length: 4 }, async (_, w) => { while (i < muts.length) { const m = muts[i++], f = path.join(dir, `m${w}-${i}.js`);
  fs.writeFileSync(f, src.slice(0, m.at) + m.to + src.slice(m.at + m.from.length));
  const code = await new Promise((r) => { const p = spawn(process.execPath, [path.join(__dirname, 'engine.test.cjs'), '250'], { env: { ...process.env, ENGINE: f, QUIET: '1' }, stdio: 'ignore' }); const k = setTimeout(() => p.kill('SIGKILL'), 8000); p.on('exit', (c) => { clearTimeout(k); r(c); }); });
  fs.unlinkSync(f); if (code === 0) alive.push(m); else dead++; } }));
  fs.rmSync(dir, { recursive: true }); console.log(`${muts.length} mutants, ${dead} caught, ${alive.length} survived (${(100 * dead / muts.length).toFixed(1)}%)`);
  alive.sort((a, b) => a.at - b.at).forEach((m) => { const L = src.slice(src.lastIndexOf('\n', m.at) + 1, src.indexOf('\n', m.at)), c = m.at - src.lastIndexOf('\n', m.at) - 1; console.log(`L${line(m.at)} ${m.from.trim()} -> ${m.to.trim()}   …${L.slice(Math.max(0, c - 55), c)}⟦${m.from}⟧${L.slice(c + m.from.length, c + 50)}`); }); })();
