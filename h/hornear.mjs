// Hornea el lienzo 3D (<canvas id="lienzo">) de una parte del reel a video, sin las capas HTML. Corre en cada máquina
// de la matriz del render partido (src/nube.mjs). Genérico desde el 11/12 (antes, solo el reel de Taival).
//   node hornear.mjs <trabajo> <salida.mp4> <parte> <partes> <duración> <fps>
import puppeteer from 'puppeteer-core';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { join, extname } from 'node:path';
import { spawn } from 'node:child_process';
import { tramo } from './tramo.mjs';
const [dir, salida, parte, partes, dur, fps = '60'] = process.argv.slice(2);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer(async (q, r) => { try { const p = join(dir, decodeURIComponent(q.url.split('?')[0])); const b = await readFile(p.endsWith('/') ? join(p, 'index.html') : p); r.writeHead(200, { 'content-type': T[extname(p)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const port = srv.address().port;
const nube = !!process.env.CHROME;
let nav; for (let i = 1; !nav; i++) { try { nav = await puppeteer.launch({ timeout: 120000, protocolTimeout: 600000, executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: nube ? ['--hide-scrollbars', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] : ['--hide-scrollbars', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] }); } catch (e) { if (i >= 4) throw e; console.error('reintento chrome', i, e.message); } }
const pg = await nav.newPage(); await pg.setViewport({ width: 1080, height: 1920 });
pg.on('pageerror', (e) => console.error('pageerror', e.message));
await pg.goto(`http://localhost:${port}/index.html`, { waitUntil: 'load', timeout: 120000 });
// El timeline del reel: el único (o el primero) de window.__timelines.
await pg.evaluate(async () => { await document.fonts.ready; window.__tl = Object.values(window.__timelines || {})[0]; window.__tl.seek(0.001, false); });
const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', fps, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', '-r', fps, salida], { stdio: ['pipe', 'inherit', 'inherit'] });
const [a, b] = tramo(+parte, +partes, +dur, +fps); const t0 = Date.now();
for (let k = a; k < b; k++) {
  const url = await pg.evaluate((t) => { window.__tl.seek(t, false); return document.getElementById('lienzo').toDataURL('image/jpeg', 0.95); }, k / +fps);
  if (!ff.stdin.write(Buffer.from(url.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
  if ((k - a) % 60 === 0) console.log(`cuadro ${k} ${((Date.now() - t0) / (k - a + 1)).toFixed(0)} ms/c`);
}
ff.stdin.end(); await new Promise((r) => ff.on('close', r));
console.log('listo', salida, b - a, 'cuadros', ((Date.now() - t0) / 1000).toFixed(0), 's');
await nav.close(); srv.close();
