// GenRank.com API v2에서 영화 질문의 이번 주 답과 최근 4주 기록을 받아 data/에 저장합니다. 이미 받은 주는 다시 받지 않습니다.
// 받지 못하면 data/status.json에 적어 두고, 화면은 지난 자료로 만들면서 그 사실을 알립니다(lib/data.mjs의 STALE).
// 실행: GENRANK_API_KEY=... node scripts/fetch.mjs   (키는 이 컴퓨터에서만 쓰고 저장하지 않습니다)
import { writeFile, access, mkdir } from 'node:fs/promises';
import { slim, slimHistory } from './slim.mjs';

const key = process.env.GENRANK_API_KEY;
if (!key) { console.error('GENRANK_API_KEY가 없습니다.'); process.exit(1); }
const base = 'https://www.genrank.com/api/v2';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(path, need = 1) {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(base + path, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(30000) }).catch((e) => e);
    if (res instanceof Error) { if (i < 3) { await sleep(5000); continue; } throw new Error(res.name === 'TimeoutError' ? '응답이 30초 넘게 오지 않음' : '연결되지 않음'); } // 끊기거나 느리면 세 번 더 해 봅니다
    if (res.status === 429 || res.status === 503) { await sleep(20000); continue; }
    if (!res.ok) throw new Error(`${res.status} ${path.split('?')[0]}`);
    const left = Number(res.headers.get('x-ratelimit-remaining') ?? 30);
    const body = await res.json();
    if (left < need) await sleep(Math.max(1000, Number(res.headers.get('x-ratelimit-reset')) * 1000 - Date.now() + 1000));
    return body;
  }
  throw new Error('요청이 계속 막혔습니다.');
}

const have = (u) => access(u).then(() => true, () => false);
// 가장 최근에 끝난 주를 찾아, 없는 것만 받습니다
async function week() {
  const { runs } = await get('/runs?language=ko&weeks=4');
  const day = runs.find((r) => r.status === 'completed')?.week_start;
  const out = new URL(`../data/weeks/${day}.json`, import.meta.url), past = new URL(`../data/history/${day}.json`, import.meta.url);
  if (await have(out) && await have(past)) return console.log(`${day} 자료가 이미 있습니다.`);

  const { questions } = await get('/categories/content-film/questions?language=ko&limit=200', 10);
  const slugs = questions.filter((q) => q.status === 'active' && !q.region_id).map((q) => q.slug);
  if (!await have(out)) {
    const results = [];
    for (let i = 0; i < slugs.length; i += 10) {
      const d = await get(`/questions/results?language=ko&slugs=${slugs.slice(i, i + 10).map(encodeURIComponent).join(',')}`, 10);
      results.push(...d.results);
    }
    await writeFile(out, JSON.stringify(slim(results)));
    console.log(`${day} 질문 ${results.length}개 저장`);
  }
  // 질문마다 최근 4주 동안 어느 AI가 어떤 이름을 몇 주나 댔는지(cells_4w). '이번 주 새로 나온 영화'를 고를 때 씁니다.
  if (!await have(past)) {
    const list = [];
    for (const slug of slugs) list.push(slimHistory(await get(`/questions/${encodeURIComponent(slug)}/results?language=ko`)));
    await mkdir(new URL('./', past), { recursive: true });
    await writeFile(past, JSON.stringify({ source: 'GenRank.com', from: list[0].from, to: list[0].to, questions: list.map(({ slug, weeks, names }) => ({ slug, weeks, names })) }));
    console.log(`${list[0].from}~${list[0].to} 4주 기록 ${list.length}개 저장`);
  }
}

const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
const status = (o) => writeFile(new URL('../data/status.json', import.meta.url), JSON.stringify({ tried: today, ...o }) + '\n');
await week().then(() => status({ ok: true }), async (e) => {
  await status({ ok: false, why: e.message });
  console.error(`새 자료를 받지 못했습니다: ${e.message}\n지난 자료로 화면을 만들고, 첫 화면과 아래쪽 출처 옆에 그 사실을 적습니다.`);
});
