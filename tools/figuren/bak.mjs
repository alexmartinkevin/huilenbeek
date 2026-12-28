// Bakt de figuren: van gladde vormen (figuur.js) naar lichte 3D-bestanden in figuren/, met gewrichten.
// Gebruik: node tools/figuren/bak.mjs [naam ...]    (zonder naam: alles)
import esbuild from 'esbuild'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { spawn } from 'child_process'; import { pathToFileURL } from 'url'; import zlib from 'zlib';
const hier = path.dirname(new URL(import.meta.url).pathname), uit = path.join(os.tmpdir(), `bakker-${process.pid}.mjs`);
if (!process.env.BAK_KIND && process.argv.length < 3) { // alles, verdeeld over de processors
  const alle = [...Array.from({ length: 16 }, (_, i) => 'pop-' + i), 'kruiden', 'wachter', 'stroper', 'slotenmaker', 'speelman', 'schim', 'mantel'], n = Math.max(1, os.cpus().length), l = Array.from({ length: n }, () => []); alle.forEach((x, i) => l[i % n].push(x));
  await Promise.all(l.map((x) => new Promise((r, f) => spawn('node', [process.argv[1], ...x], { stdio: 'inherit' }).on('exit', (c) => (c ? f(new Error('bakken mislukt')) : r()))))); process.exit(0);
}
await esbuild.build({ entryPoints: [path.join(hier, 'bakker.js')], bundle: true, format: 'esm', platform: 'node', outfile: uit, logLevel: 'error', external: ['meshoptimizer'] });
let code = fs.readFileSync(uit, 'utf8').replace(/from\s*["']meshoptimizer["']/, `from ${JSON.stringify(import.meta.resolve('meshoptimizer'))}`); fs.writeFileSync(uit, code);
const { bak } = await import(pathToFileURL(uit)); fs.unlinkSync(uit); fs.mkdirSync('figuren', { recursive: true });
for (const naam of process.argv.slice(2)) { const t = Date.now(), { buf, info } = await bak(naam); const klein = zlib.gzipSync(buf, { level: 9 }); fs.writeFileSync(`figuren/${naam}.bin`, klein); console.log(naam.padEnd(12), `${(klein.length / 1024) | 0}k`, info, `${((Date.now() - t) / 1000).toFixed(1)}s`); }
