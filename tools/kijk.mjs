// Gebruik: node tools/kijk.mjs script.js  — script zet window.fotos = [[naam, fn], ...]
import { chromium } from 'playwright'; import esbuild from 'esbuild'; import fs from 'fs'; import http from 'http';
fs.mkdirSync('.shots', { recursive: true });
await esbuild.build({ entryPoints: ['tools/kijk.js'], bundle: true, outfile: '.shots/kijk.js', format: 'esm', logLevel: 'error' });
const srv = http.createServer((q, r) => { const f = '.' + (q.url === '/' ? '/tools/kijk.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', f.endsWith('js') ? 'text/javascript' : 'text/html'); r.end(fs.readFileSync(f)); }).listen(0);
const [W, H] = (process.env.MAAT || '1280x720').split('x').map(Number);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: W, height: H } });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 600))); p.on('pageerror', (e) => console.log('PAGINA', e.stack.slice(0, 800)));
let t0 = Date.now(); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction('window.klaar', null, { timeout: 120000 }); console.log('geladen', Date.now() - t0);
const code = fs.readFileSync(process.argv[2], 'utf8'); await p.evaluate(code); const n = await p.evaluate('fotos.length');
for (let i = 0; i < n; i++) { t0 = Date.now(); const [naam, url, info] = await p.evaluate(async (i) => { const [naam, fn] = fotos[i]; const r = await fn(); w.teken(); return [naam, document.getElementById('c').toDataURL('image/jpeg', 0.9), r && { calls: r.calls, tri: r.triangles }]; }, i); fs.writeFileSync(`.shots/${naam}.jpg`, Buffer.from(url.split(',')[1], 'base64')); console.log(naam, Date.now() - t0, JSON.stringify(info)); }
await b.close(); srv.close();
