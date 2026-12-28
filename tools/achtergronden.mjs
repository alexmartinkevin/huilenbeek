// Maakt de achtergronden voor de telefoon en het startscherm opnieuw, uit het echte dorp. Eerst bouwen, dan: node tools/achtergronden.mjs
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = 'docs' + q.url.split('?')[0].replace(/\/$/, '/index.html'); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', T[path.extname(f)] || ''); r.end(fs.readFileSync(f)); }).listen(0);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); fs.mkdirSync('.shots', { recursive: true });
const maak = async (w, h, cam, l) => {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); await p.addInitScript('window.__stap=1'); await p.goto(`http://localhost:${srv.address().port}/?beeld=midden&broker=ws://localhost:1#tv`); await p.waitForFunction('window.hb'); await p.evaluate('document.querySelector(".gordijn").remove();hb.t.bots=()=>{};for(let i=0;i<12;i++)hb.spel.voegBot()'); await p.addStyleTag({ content: '.laag,.tvknoppen{display:none!important}' });
  for (const [naam, tijd, licht] of l) { await p.evaluate(async ([tijd, licht, cam]) => { const w = hb.t.wereld, r = hb.t.regie; r.n++; w.staand = false; w.drift = 0; w.scherm.dicht = 0; w.zwart = async () => {}; w.naarTijd(tijd, 0.5); for (const q of w.poppen.values()) q.huis.zetLicht(licht, true); window.__blind = 1; for (let i = 0; i < 120; i++) { hb.t.beeld(0.05); await new Promise((r) => setTimeout(r, 0)); } w.scherm.dicht = 0; w.snij(); w.camNu.p.set(...cam.p); w.camNu.l.set(...cam.l); w.camNu.f = cam.f; window.__blind = 0; hb.t.beeld(0.01); w.scherm.dicht = 0; hb.t.beeld(0.01); }, [tijd, licht, cam]); await p.screenshot({ path: `.shots/bg-${naam}.png` }); execFileSync('python3', ['-c', `from PIL import Image\nImage.open('.shots/bg-${naam}.png').convert('RGB').save('img/${naam}.webp',quality=82)`]); console.log(naam); }
  await p.context().close();
};
await maak(1600, 900, { p: [-1, 12.5, 47], l: [0, 6.4, -8], f: 35 }, [['dorp', 'dag', 1], ['dorp', 'nacht', 1]]);
await maak(600, 1200, { p: [-2, 7, 40], l: [-1.5, 10.5, -8], f: 21 }, [['tel-dag', 'dag', 1], ['tel-schemer', 'schemer', 1], ['tel-nacht', 'nacht', 0], ['tel-dageraad', 'dageraad', 0]]);
await b.close(); srv.close();
