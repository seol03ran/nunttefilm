// GenRank.com API v2에서 영화 질문의 이번 주 답을 받아 data/weeks/<주>.json에 저장합니다.
// 실행: GENRANK_API_KEY=... node scripts/fetch.mjs   (키는 이 컴퓨터에서만 쓰고 저장하지 않습니다)
import { writeFile, access } from 'node:fs/promises';
import { slim } from './slim.mjs';

const key = process.env.GENRANK_API_KEY;
if (!key) { console.error('GENRANK_API_KEY가 없습니다.'); process.exit(1); }
const base = 'https://www.genrank.com/api/v2';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(path, need = 1) {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(base + path, { headers: { Authorization: `Bearer ${key}` } });
    if (res.status === 429 || res.status === 503) { await sleep(20000); continue; }
    if (!res.ok) throw new Error(`${res.status} ${path.split('?')[0]}`);
    const left = Number(res.headers.get('x-ratelimit-remaining') ?? 30);
    const body = await res.json();
    if (left < need) await sleep(Math.max(1000, Number(res.headers.get('x-ratelimit-reset')) * 1000 - Date.now() + 1000));
    return body;
  }
  throw new Error('요청이 계속 막혔습니다.');
}

const { runs } = await get('/runs?language=ko&weeks=4');
const week = runs.find((r) => r.status === 'completed')?.week_start;
const out = new URL(`../data/weeks/${week}.json`, import.meta.url);
if (await access(out).then(() => true, () => false)) { console.log(`${week} 자료가 이미 있습니다.`); process.exit(0); }

const { questions } = await get('/categories/content-film/questions?language=ko&limit=200', 10);
const slugs = questions.filter((q) => q.status === 'active' && !q.region_id).map((q) => q.slug);
const results = [];
for (let i = 0; i < slugs.length; i += 10) {
  const d = await get(`/questions/results?language=ko&slugs=${slugs.slice(i, i + 10).map(encodeURIComponent).join(',')}`, 10);
  results.push(...d.results);
}
await writeFile(out, JSON.stringify(slim(results)));
console.log(`${week} 질문 ${results.length}개 저장`);
