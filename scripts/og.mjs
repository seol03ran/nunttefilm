// 페이지마다 다른 공유 그림(1200×630)을 크롬으로 그려 og/ 에 저장합니다. 먼저 build.mjs를 돌린 뒤 실행하고, 끝나면 build.mjs를 다시 돌립니다.
// 크롬이 없으면 건너뛰어도 됩니다. 그때는 모든 페이지가 og.png 하나를 같이 씁니다.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { css, day } from '../design/tokens.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const out = fileURLToPath(new URL('../og/', import.meta.url));
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const type = { '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.css': 'text/css', '.svg': 'image/svg+xml' };
await mkdir(out, { recursive: true });

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Pretendard;src:url(/fonts/Pretendard-Medium.subset.woff2);font-weight:500}
@font-face{font-family:Pretendard;src:url(/fonts/Pretendard-Bold.subset.woff2);font-weight:700}
${css}canvas{width:555px;height:115px}</style>
<body data-base="/"><canvas id="s"></canvas><div class="toast"></div><script type="module">
addEventListener('unhandledrejection', (e) => fetch('/fail', { method: 'POST', body: String(e.reason?.stack ?? e.reason) }));
import { drawScarf } from '/core.js';
await Promise.all(['500 30px Pretendard', '700 30px Pretendard'].map((f) => document.fonts.load(f, '가나')));
const s = document.querySelector('#s'), c = document.createElement('canvas'); c.width = 1200; c.height = 630; const g = c.getContext('2d');
const C = ${JSON.stringify(day)};
const wrap = (t, w) => { const L = ['']; for (const x of t.split(' ')) { const n = (L.at(-1) + ' ' + x).trim(); if (g.measureText(n).width > w && L.at(-1)) L.push(x); else L[L.length - 1] = n; } return L; };
const icons = async () => { for (const n of [192, 512]) { const i = new Image(); i.src = '/icon.svg'; await i.decode(); const k = document.createElement('canvas'); k.width = k.height = n; k.getContext('2d').drawImage(i, 0, 0, n, n); await fetch('/save?icon-' + n + '.png', { method: 'POST', body: await new Promise((r) => k.toBlob(r, 'image/png')) }); } };
await icons();
const list = await (await fetch('/og-list.json')).json();
for (const x of list) {
  g.fillStyle = C.bg; g.fillRect(0, 0, 1200, 630); g.fillStyle = C.text; g.textBaseline = 'alphabetic';
  let size = 74, L; do { g.font = '700 ' + size + 'px Pretendard'; L = wrap(x.title, 1050); size -= 4; } while (L.length > 2 && size > 40);
  L.slice(0, 2).forEach((t, n) => g.fillText(t, 74, 132 + n * (size + 18)));
  const y = 132 + (Math.min(2, L.length) - 1) * (size + 18) + 76; g.font = '500 42px Pretendard'; g.fillStyle = C.sub;
  g.fillText(x.say, 74, y); const w = g.measureText(x.say).width;
  g.font = '700 42px Pretendard'; g.fillStyle = C.blue; g.fillText(x.num, 74 + w, y);
  drawScarf(s, x.strips.filter(([cm]) => cm).map(([cm, color]) => ({ rows: cm * 2, cm, color })), { ruler: false, minCm: x.span }); g.drawImage(s, 0, 0, s.width, s.height, 34, 318, 1110, 230);
  g.font = '700 30px Pretendard'; g.fillStyle = C.text; g.fillText('눈 떼도 되는 영화', 74, 588); g.font = '500 26px Pretendard'; g.fillStyle = C.sub; g.textAlign = 'right'; g.fillText('출처: GenRank.com', 1126, 588); g.textAlign = 'left';
  await fetch('/save?' + encodeURIComponent(x.file + '.jpg'), { method: 'POST', body: await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86)) });
}
await fetch('/done', { method: 'POST' });
</script>`;

let n = 0, finish; const done = new Promise((r) => { finish = r; });
const server = createServer(async (req, res) => {
  const [path, query] = req.url.split('?');
  if (path === '/og') return res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(html);
  if (req.method === 'POST') {
    const parts = []; for await (const p of req) parts.push(p);
    if (path === '/done') { res.end(); return finish(); }
    if (path === '/fail') { console.error('그리는 중 오류:', String(Buffer.concat(parts))); res.end(); return finish(); }
    const name = decodeURIComponent(query); if (!/^[\w.-]+$/.test(name)) return res.writeHead(400).end();
    await writeFile(join(name.startsWith('icon-') ? fileURLToPath(new URL('../design/', import.meta.url)) : out, name), Buffer.concat(parts)); n++; return res.end();
  }
  try { if (path.includes('..')) throw 0; const b = await readFile(join(dist, path)); res.writeHead(200, { 'content-type': type[extname(path)] ?? 'application/octet-stream' }).end(b); } catch { res.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const dir = await mkdtemp(join(tmpdir(), 'og-'));
const p = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--force-device-scale-factor=2', `--user-data-dir=${dir}`, `http://127.0.0.1:${server.address().port}/og`], { stdio: 'ignore' });
await Promise.race([done, new Promise((r) => setTimeout(r, 90000))]);
p.kill(); server.close(); server.closeAllConnections(); await new Promise((r) => setTimeout(r, 500)); await rm(dir, { recursive: true, force: true, maxRetries: 5 }).catch(() => {});
console.log(`공유 그림 ${n}장 저장`);
process.exit(0);
