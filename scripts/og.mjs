// 페이지마다 다른 공유 그림(1200×630)을 크롬으로 그려 og/ 에 저장합니다. 먼저 build.mjs를 돌린 뒤 실행하고, 끝나면 build.mjs를 다시 돌립니다.
// 크롬이 없으면 건너뛰어도 됩니다. 그때는 모든 페이지가 og.png 하나를 같이 씁니다.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const out = fileURLToPath(new URL('../og/', import.meta.url));
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const type = { '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.css': 'text/css', '.svg': 'image/svg+xml' };
await mkdir(out, { recursive: true });

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Pretendard;src:url(/fonts/Pretendard-Medium.subset.woff2);font-weight:500}
@font-face{font-family:Pretendard;src:url(/fonts/Pretendard-Bold.subset.woff2);font-weight:700}
:root{--wood:#b98a56;--wood-d:#8d6437;--line:#e5e8eb;--sub:#5c6672}canvas{width:555px;height:115px}</style>
<body data-base="/"><canvas id="s"></canvas><div class="toast"></div><script type="module">
addEventListener('unhandledrejection', (e) => fetch('/fail', { method: 'POST', body: String(e.reason?.stack ?? e.reason) }));
import { drawScarf } from '/core.js';
await Promise.all(['500 30px Pretendard', '700 30px Pretendard'].map((f) => document.fonts.load(f, '가나')));
const s = document.querySelector('#s'), c = document.createElement('canvas'); c.width = 1200; c.height = 630; const g = c.getContext('2d');
const colors = ['#d6473a', '#dba11f', '#5b8050', '#2d73b8'];
const wrap = (t, w) => { const L = ['']; for (const x of t.split(' ')) { const n = (L.at(-1) + ' ' + x).trim(); if (g.measureText(n).width > w && L.at(-1)) L.push(x); else L[L.length - 1] = n; } return L; };
const icons = async () => { for (const n of [192, 512]) { const i = new Image(); i.src = '/icon.svg'; await i.decode(); const k = document.createElement('canvas'); k.width = k.height = n; k.getContext('2d').drawImage(i, 0, 0, n, n); await fetch('/save?icon-' + n + '.png', { method: 'POST', body: await new Promise((r) => k.toBlob(r, 'image/png')) }); } };
await icons();
const list = await (await fetch('/og-list.json')).json(); let i = 0;
for (const x of list) {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1200, 630); g.fillStyle = '#191f28'; g.textBaseline = 'alphabetic';
  let size = 74, L; do { g.font = '700 ' + size + 'px Pretendard'; L = wrap(x.title, 1050); size -= 4; } while (L.length > 2 && size > 40);
  L.slice(0, 2).forEach((t, n) => g.fillText(t, 74, 132 + n * (size + 18)));
  const y = 132 + (Math.min(2, L.length) - 1) * (size + 18) + 76; g.font = '500 42px Pretendard'; g.fillStyle = '#5c6672';
  const film = x.cm !== undefined, kind = x.cms !== undefined; // 영화, 분류, 질문
  const say = film ? '보면서 뜨면 목도리가 약 ' : kind ? '자막 없이 볼 수 있는 영화 ' : '확인한 ' + x.all + '편 중 한국어 대사가 있는 영화는 ';
  g.fillText(say, 74, y); const w = g.measureText(say).width;
  g.font = '700 42px Pretendard'; g.fillStyle = '#1b67d9'; g.fillText(film ? x.cm + 'cm' : (kind ? x.n : x.k) + '편', 74 + w, y);
  const segs = film ? [{ rows: x.cm * 2, cm: x.cm, color: colors[i++ % 4] }] : kind ? x.cms.map((m, j) => ({ rows: m * 2, cm: m, color: colors[j] })) : [{ rows: x.k * 8, cm: x.k * 4, color: '#d6473a' }, { rows: (x.all - x.k) * 8, cm: (x.all - x.k) * 4, color: '#a9b0ba' }].filter((z) => z.rows);
  drawScarf(s, segs, { ruler: false, minCm: film ? 60 : kind ? 100 : x.all * 4 }); g.drawImage(s, 0, 0, s.width, s.height, 34, 318, 1110, 230);
  g.font = '700 30px Pretendard'; g.fillStyle = '#191f28'; g.fillText('눈 떼도 되는 영화', 74, 588); g.font = '500 26px Pretendard'; g.fillStyle = '#5c6672'; g.textAlign = 'right'; g.fillText('출처: GenRank.com', 1126, 588); g.textAlign = 'left';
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
