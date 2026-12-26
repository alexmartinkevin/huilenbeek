// Bekijkt beweging: maakt van elk fragment een blad met opeenvolgende beeldjes.
//   node tools/strook.mjs script.js   (script zet window.stroken = [[naam, start, aantal, tussenpoos], ...])
import { chromium } from 'playwright'; import esbuild from 'esbuild'; import fs from 'fs'; import http from 'http';
fs.mkdirSync('.shots', { recursive: true }); await esbuild.build({ entryPoints: ['tools/kijk.js'], bundle: true, outfile: '.shots/kijk.js', format: 'esm', logLevel: 'error' });
const srv = http.createServer((q, r) => { const f = '.' + (q.url === '/' ? '/tools/kijk.html' : q.url); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', f.endsWith('js') ? 'text/javascript' : 'text/html'); r.end(fs.readFileSync(f)); }).listen(0);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 533, height: 300 } });
p.on('pageerror', (e) => console.log('PAGINA', e.stack.slice(0, 600))); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 500)));
await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction('window.klaar', null, { timeout: 60000 }); await p.evaluate(fs.readFileSync(process.argv[2], 'utf8'));
for (let i = 0; i < await p.evaluate('stroken.length'); i++) { const t = Date.now(), [naam, url] = await p.evaluate(async (i) => { const [naam, start, n, dt] = stroken[i]; await start(); const c = document.createElement('canvas'); c.width = 1600; c.height = Math.ceil(n / 3) * 300; const x = c.getContext('2d'); for (let j = 0; j < n; j++) { await speel(dt, Math.min(0.05, dt)); x.drawImage(document.getElementById('c'), (j % 3) * 533, Math.floor(j / 3) * 300, 533, 300); } return [naam, c.toDataURL('image/jpeg', 0.88)]; }, i); fs.writeFileSync(`.shots/s-${naam}.jpg`, Buffer.from(url.split(',')[1], 'base64')); console.log(naam, Date.now() - t); }
await b.close(); srv.close();
