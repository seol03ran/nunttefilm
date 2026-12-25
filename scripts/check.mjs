// 만든 페이지를 검사합니다: 깨진 링크, 제목·설명 중복, 빈 값, GenRank.com 링크와 측정 주, 키 노출. 문제가 있으면 1로 끝납니다.
import { readFile, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root = fileURLToPath(new URL('../dist/', import.meta.url)); const files = [];
const walk = async (d) => { for (const e of await readdir(d, { withFileTypes: true })) e.isDirectory() ? await walk(join(d, e.name)) : files.push(join(d, e.name)); };
await walk(root); const bad = []; const week = JSON.parse(await readFile(new URL('../data/films.json', import.meta.url))).week.split('-').map(Number); const titles = new Map(); const descs = new Map(); const exists = async (p) => stat(p).then(() => true, () => false);
for (const f of files.filter((x) => x.endsWith('.html'))) {
  const t = await readFile(f, 'utf8'), name = f.slice(root.length); const title = t.match(/<title>(.*?)<\/title>/)?.[1], desc = t.match(/name="description" content="([^"]*)/)?.[1];
  for (const [m, v] of [[titles, title], [descs, desc]]) { if (!v) bad.push(`${name}: 제목이나 설명 없음`); m.set(v, [...(m.get(v) ?? []), name]); }
  if (/undefined|NaN|\[object/.test(t)) bad.push(`${name}: 빈 값`);
  // GenRank 자료를 보여 주는 쪽에는 그 자료가 나온 GenRank.com 주소와 측정 주가 있어야 합니다
  if (!/^(404\.html|speed\/)/.test(name)) { if (!t.includes('href="https://www.genrank.com/ko-kr/')) bad.push(`${name}: GenRank.com 링크 없음`); if (!t.includes(`${week[0]}년 ${week[1]}월 ${week[2]}일 주`)) bad.push(`${name}: 측정 주 없음`); }
  for (const [, p] of t.matchAll(/(?:href|src)="(\/[^"?#]*)/g)) if (!(await exists(join(root, p, p.endsWith('/') ? 'index.html' : '')))) bad.push(`${name}: 없는 주소 ${p}`);
}
for (const m of [titles, descs]) for (const [v, n] of m) if (n.length > 1) bad.push(`겹치는 제목·설명 "${v}": ${n.slice(0, 3).join(', ')}`);
const key = process.env.GENRANK_API_KEY; if (key) for (const f of files) if ((await readFile(f)).includes(key)) bad.push(`${f.slice(root.length)}: API 키가 들어 있음`);
console.log(`HTML ${titles.size}쪽 검사, 문제 ${bad.length}개`); if (bad.length) { console.log(bad.slice(0, 20).join('\n')); process.exit(1); }
