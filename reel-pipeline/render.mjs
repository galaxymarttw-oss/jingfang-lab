/**
 * 典籍劇場逐幕動畫產片器
 * 用法：node reel-pipeline/render.mjs --act 1 --fps 15 --out out/theater-act-1.mp4
 * 資料源：reel-pipeline/scenes.json、cast.json（由 site/index.html 單一來源匯出）
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
function opt(name, def) {
  const i = args.indexOf('--' + name);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
}
const ACT = parseInt(opt('act', '1'), 10);
const FPS = parseInt(opt('fps', '15'), 10);
const OUT = path.resolve(opt('out', `out/theater-act-${ACT}.mp4`));
const KEEP = args.includes('--keep-frames');

const scenes = JSON.parse(fs.readFileSync(path.join(HERE, 'scenes.json'), 'utf8'));
const cast = JSON.parse(fs.readFileSync(path.join(HERE, 'cast.json'), 'utf8'));
const scene = scenes[ACT - 1];
if (!scene) throw new Error(`act ${ACT} out of range (1..${scenes.length})`);

function findChrome() {
  const cands = [
    opt('chrome', ''),
    process.env.CHROME_PATH || '',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
  ].filter(Boolean);
  for (const c of cands) if (fs.existsSync(c)) return c;
  throw new Error('Chrome not found; pass --chrome or set CHROME_PATH');
}
function findFFmpeg() {
  if (process.env.FFMPEG_BIN && fs.existsSync(process.env.FFMPEG_BIN)) return process.env.FFMPEG_BIN;
  try { return execFileSync('which', ['ffmpeg'], { encoding: 'utf8' }).trim(); } catch {}
  try {
    return execFileSync('python3', ['-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'], { encoding: 'utf8' }).trim();
  } catch {}
  throw new Error('ffmpeg not found; install ffmpeg or set FFMPEG_BIN');
}

const PORT = 10980 + (ACT % 15);
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/bootstrap.js') {
    res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
    res.end('window.DATA = ' + JSON.stringify({ scene, cast }) + ';');
    return;
  }
  const fp = path.join(HERE, u === '/' ? 'theater.html' : u.replace(/^\/+/, ''));
  if (!fp.startsWith(HERE) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
    res.writeHead(404); res.end(); return;
  }
  const ext = path.extname(fp);
  res.writeHead(200, { 'Content-Type': ext === '.html' ? 'text/html; charset=utf-8' : 'application/octet-stream' });
  fs.createReadStream(fp).pipe(res);
});

const framesDir = path.join(os.tmpdir(), `theater-act-${ACT}-frames`);
fs.rmSync(framesDir, { recursive: true, force: true });
fs.mkdirSync(framesDir, { recursive: true });
fs.mkdirSync(path.dirname(OUT), { recursive: true });

await new Promise(r => server.listen(PORT, '127.0.0.1', r));
const browser = await puppeteer.launch({
  executablePath: findChrome(),
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--font-render-hinting=none'],
  defaultViewport: { width: 720, height: 1280, deviceScaleFactor: 1 },
});
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/theater.html`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  const total = await page.evaluate(() => window.RENDER_TOTAL);
  const count = Math.round(total * FPS);
  const t0 = Date.now();
  for (let i = 0; i < count; i++) {
    const t = i / FPS;
    await page.evaluate(async tt => {
      window.renderAct(tt);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    }, t);
    await page.screenshot({ type: 'jpeg', quality: 88, path: path.join(framesDir, 'f' + String(i + 1).padStart(4, '0') + '.jpg') });
    if (i % 100 === 0 || i === count - 1) console.log(`  ${((i + 1) / count * 100).toFixed(0)}%  ${i + 1}/${count}`);
  }
  const ffmpeg = findFFmpeg();
  execFileSync(ffmpeg, [
    '-y', '-loglevel', 'error', '-framerate', String(FPS),
    '-i', path.join(framesDir, 'f%04d.jpg'),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-vf', 'scale=720:1280',
    OUT,
  ], { stdio: 'inherit' });
  console.log(`DONE act=${ACT} (${scene.act} ${scene.title}) ${total.toFixed(1)}s @${FPS}fps -> ${OUT} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
} finally {
  await browser.close();
  server.close();
  if (!KEEP) fs.rmSync(framesDir, { recursive: true, force: true });
}
