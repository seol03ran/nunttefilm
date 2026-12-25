// 추천에 나온 이름을 위키데이터와 한국어 위키백과에 대조해 data/films.json을 만듭니다.
import { readFile, writeFile, readdir } from 'node:fs/promises';
const at = (p) => new URL(`../${p}`, import.meta.url);
// 이번 주 답과 4주 기록을 모두 받은 주 가운데 가장 최근 것을 씁니다(받다가 끊긴 주는 건너뜁니다)
const whole = new Set(await readdir(at('data/history')).catch(() => []));
const weekFile = (await readdir(at('data/weeks'))).filter((f) => f.endsWith('.json') && (!whole.size || whole.has(f))).sort().at(-1);
const W = JSON.parse(await readFile(at(`data/weeks/${weekFile}`)));
const fix = JSON.parse(await readFile(at('data/overrides.json')));
const UA = { 'User-Agent': 'knit-film-build/0.1 (contest project)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 한국 작품을 물은 것으로 보는 질문. 나라를 안 정한 독립영화 질문도 답 원문을 읽어 보니 같은 제목이면 한국 작품이었습니다.
const KO_Q = /한국|^(?!해외).*독립영화/;
const clean = (n) => n.replace(/[〈〉《》]/g, '').trim();
const PLATFORM = /^(넷플릭스|Netflix|TVING|티빙|디즈니\+|Disney\+|웨이브|Wavve|왓챠|쿠팡플레이|CGV|메가박스|롯데시네마|유튜브|YouTube|IMDb|Rotten Tomatoes|Apple TV.*|Amazon Prime Video|라프텔)$/i;

async function ask(url, opt = {}) {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(url, { ...opt, headers: { ...UA, ...opt.headers } });
    if (r.ok) return r.json();
    if (r.status !== 429 && r.status < 500) throw new Error(`${r.status}`);
    await sleep((Number(r.headers.get('retry-after')) || 8) * 1000 + 500);
  }
  throw new Error('조회가 계속 막혔습니다.');
}
const sparql = async (query) => (await ask('https://query.wikidata.org/sparql', {
  method: 'POST', body: new URLSearchParams({ query }), headers: { Accept: 'application/sparql-results+json' },
})).results.bindings.map((b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value])));

const names = new Map();
for (const q of W.questions) for (const a of q.answers) for (const [n] of a.names) {
  const c = clean(n); if (!PLATFORM.test(c)) names.set(c, (names.get(c) ?? 0) + 1);
}
const variants = (n) => {
  const base = n.replace(/\s*\(.*?\)\s*/g, '').trim();
  const inner = [...n.matchAll(/\(([^)]*)\)/g)].map((m) => m[1].split(',')[0].trim()).filter((x) => !/^\d{4}|영화|감독|주연|film/.test(x));
  return [...new Set([base, n, ...inner])].filter((x) => x && x.length < 70).map((x) => x.replace(/["\\]/g, ''));
};
const all = [...new Set([...names.keys()].flatMap(variants))].sort();
const hits = new Map();
for (let i = 0; i < all.length; i += 90) {
  const vals = all.slice(i, i + 90).map((x) => `"${x}"@ko "${x}"@en`).join(' ');
  const rows = await sparql(`SELECT ?n ?i (GROUP_CONCAT(DISTINCT ?m;separator=" ") AS ?min) (GROUP_CONCAT(DISTINCT ?l;separator=" ") AS ?lang) (GROUP_CONCAT(DISTINCT ?tl;separator="|") AS ?type) (MIN(YEAR(?d)) AS ?y) (SAMPLE(?s) AS ?links) (SAMPLE(?ko) AS ?kol)
    WHERE { VALUES ?n {${vals}} ?i rdfs:label|skos:altLabel ?n; wdt:P364 ?l; wdt:P31 ?t; wikibase:sitelinks ?s. ?t rdfs:label ?tl. FILTER(lang(?tl)="en")
    OPTIONAL{?i wdt:P2047 ?m} OPTIONAL{?i wdt:P577 ?d} OPTIONAL{?i rdfs:label ?ko. FILTER(lang(?ko)="ko")} } GROUP BY ?n ?i`);
  for (const r of rows) {
    if (!/film|movie/i.test(r.type)) continue;
    const h = { id: r.i.split('/').pop(), min: (r.min ?? '').split(' ').filter(Boolean).map(Number).filter((m) => m >= 20), lang: r.lang.split(' ').map((x) => x.split('/').pop()), year: r.y ? Number(r.y) : null, links: Number(r.links), ko: r.kol };
    hits.set(r.n, [...(hits.get(r.n) ?? []), h]);
  }
}
// 같은 제목이 여럿일 때: 한국 영화를 물은 질문의 답이면 한국어 작품을 먼저 고릅니다(「괴물」 2006년 한국 영화와 1982년 미국 영화).
const inKo = new Set(W.questions.filter((q) => KO_Q.test(q.text)).flatMap((q) => q.answers.flatMap((a) => a.names.map(([n]) => clean(n)))));
const nameTo = {}; const nameToKo = {}; const films = {}; const twins = [];
for (const n of names.keys()) {
  if (fix['버릴이름'][n]) continue;
  const set = fix['이름연결'][n];
  if (set) { nameTo[n] = set.id; films[set.id] = { id: set.id, ko: set.ko, year: set.year, min: set.min ? [set.min] : [], lang: ['Q9176'], links: 0 }; continue; }
  const y = n.match(/(19|20)\d\d/)?.[0];
  let c = variants(n).flatMap((v) => hits.get(v) ?? []);
  if (y) c = c.filter((h) => h.year && Math.abs(h.year - y) <= 1);
  if (!c.length) continue;
  const best = c.sort((a, b) => (b.min.length > 0) - (a.min.length > 0) || b.links - a.links)[0];
  nameTo[n] = best.id; films[best.id] = best;
  const bestKo = c.find((h) => h.lang.includes('Q9176'));
  if (bestKo && c.some((h) => h.id !== bestKo.id)) twins.push(n);
  if (bestKo && bestKo.id !== best.id && inKo.has(n)) { nameToKo[n] = bestKo.id; films[bestKo.id] = bestKo; }
}
// 한국어 작품은 한국어 위키백과 정보상자와 한 번 더 대조
const ko = Object.values(films).filter((f) => f.lang.includes('Q9176'));
const titles = {};
for (const r of await sparql(`SELECT ?i ?t WHERE { VALUES ?i {${ko.map((f) => 'wd:' + f.id).join(' ')}} ?a schema:about ?i; schema:isPartOf <https://ko.wikipedia.org/>; schema:name ?t }`)) titles[r.t] = r.i.split('/').pop();
const tl = Object.keys(titles);
const field = (t, re) => (t.match(new RegExp(`\\|[ \\t]*${re}[ \\t]*=[ \\t]*([^\\n]*)`))?.[1] ?? '').replace(/<ref.*?(\/>|<\/ref>)|<[^>]+>/g, '').replace(/[{}[\]]/g, '').trim();
for (let i = 0; i < tl.length; i += 40) {
  const d = await ask('https://ko.wikipedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', prop: 'revisions', rvprop: 'content', rvslots: 'main', titles: tl.slice(i, i + 40).join('|') }));
  for (const p of Object.values(d.query.pages)) {
    const t = p.revisions?.[0].slots.main['*']; if (!t) continue;
    const f = films[titles[p.title]]; const time = field(t, '(?:상영 ?시간|시간|러닝 ?타임)').replace(/^\D*?(?=\d)/, '');
    const hm = time.match(/^(\d)\s*시간\s*(\d+)?/); const mm = time.match(/(\d{2,3})/);
    f.wikiMin = hm ? hm[1] * 60 + Number(hm[2] ?? 0) : mm ? Number(mm[1]) : null;
    f.wikiLang = field(t, '언어'); if (/=/.test(f.wikiLang)) f.wikiLang = '';
    f.wiki = p.title; f.ko = p.title.replace(/\s*\(.*\)$/, '');
  }
  await sleep(600);
}
// 위키데이터에 한국어 제목이 없으면 AI 답에 가장 많이 나온 한글 이름을 씁니다.
const rawTitle = (id) => {
  const c = Object.entries({ ...nameTo, ...nameToKo }).filter(([, v]) => v === id).map(([n]) => n).sort((a, b) => /[가-힣]/.test(b) - /[가-힣]/.test(a) || names.get(b) - names.get(a));
  return (c[0] ?? '').replace(/\s*\(.*\)$/, '');
};
const out = {};
for (const f of Object.values(films)) {
  const isKo = f.lang.includes('Q9176');
  let kind = !isKo ? 'sub' : f.lang.length > 1 || /,|en/.test(f.wikiLang ?? '') ? 'mix' : 'ko'; let why = '';
  if (isKo && f.wikiLang && !/^(한국어|언어 이름\|ko)/.test(f.wikiLang)) kind = 'sub';
  if (fix['자막구분'][f.id]) [kind, why] = fix['자막구분'][f.id];
  const src = [...f.min, ...(f.wikiMin ? [f.wikiMin] : [])]; const near = f.wikiMin && f.min.some((m) => Math.abs(m - f.wikiMin) <= 1);
  const minutes = !src.length ? null : near ? f.wikiMin : Math.min(...src);
  out[f.id] = { title: f.ko ?? rawTitle(f.id), year: f.year, minutes, range: src.length && !near && Math.max(...src) - minutes > 5 ? [minutes, Math.max(...src)] : null, checked: near ? 2 : src.length ? 1 : 0, kind, why, wiki: f.wiki ?? null };
}
await writeFile(at('data/films.json'), JSON.stringify({ week: W.week, nameTo, nameToKo, twins, films: out }, null, 1));
const list = Object.values(out); const n = (k) => list.filter((f) => f.kind === k);
console.log(weekFile, '이름', names.size, '연결', Object.keys(nameTo).length, '| 한국어', n('ko').length, '섞임', n('mix').length, '자막', n('sub').length, '| 한국어·섞임 중 시간 있음', [...n('ko'), ...n('mix')].filter((f) => f.minutes).length);
console.log('확인할 이름:', Object.entries(nameTo).filter(([k, v]) => out[v].kind !== 'sub' && /감독|주연|\(.*(애니|미스|드라마|프랑스|일본)/.test(k)).map(([k, v]) => `${k}→${out[v].title}(${out[v].year})`).join(' / '));
console.log('한국 질문에서 바꾼 연결:', Object.entries(nameToKo).map(([n, i]) => `${n}→${out[i].title}(${out[i].year}, ${out[i].minutes}분, ${out[i].kind})`).join(' / '));
console.log('한국어가 있는데 자막 필요:', n('sub').filter((f) => f.wiki).map((f) => f.title).join(', '), '|', Object.values(films).filter((f) => f.wiki && out[f.id].kind === 'sub').map((f) => f.ko + '=' + f.wikiLang).join(' / '));
console.log('섞임:', n('mix').map((f) => f.title).join(', '));
console.log('시간 차이 큼:', list.filter((f) => f.range && f.kind !== 'sub').map((f) => f.title + f.range).join(', '));
