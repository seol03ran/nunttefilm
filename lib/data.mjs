// data/ 의 GenRank.com 응답과 위키데이터 대조 결과를 읽어, 화면에 쓸 영화 목록과 통계를 만듭니다.
import { readFile } from 'node:fs/promises';
import { clean } from './text.mjs';

const json = async (p) => JSON.parse(await readFile(new URL(`../data/${p}`, import.meta.url)));
export const F = await json('films.json');
export const fix = await json('overrides.json');
export const W = await json(`weeks/${F.week}.json`);
const [Y, M, D] = F.week.split('-').map(Number);
export const WEEK = `${Y}년 ${M}월 ${D}일 주`;
// 새 주 자료를 받다가 실패했으면(scripts/fetch.mjs가 적어 둠) 화면에 알릴 말
const last = await json('status.json').catch(() => null);
const [, tm, td] = (last?.tried ?? '').split('-').map(Number);
export const STALE = last && !last.ok ? `${tm}월 ${td}일에 새 자료를 받지 못해 지난 자료를 보여 드려요` : '';

// [주소 이름, 단추 글자, 이 분류에 넣을 질문, 제목에 쓸 이름]
export const TAG = [
  ['romance', '로맨스', /로맨스|멜로|코미디/, '로맨스 영화'],
  ['family', '가족', /가족/, '가족 영화'],
  ['crime', '범죄·스릴러', /범죄|스릴러/, '범죄·스릴러 영화'],
  ['horror', '공포', /공포/, '공포 영화'],
  ['ani', '애니메이션', /애니메이션/, '애니메이션'],
  ['docu', '다큐멘터리', /다큐/, '다큐멘터리'],
  ['indie', '독립영화', /독립영화/, '독립영화'],
  ['now', '요즘 영화', /요즘|최근/, '요즘 영화'],
];
const norm = (n) => clean(n).replace(/\(.*?\)/g, '').replace(/[\s:,.\-·~!?'"’‘“”&]/g, '').toLowerCase();
export const idOf = (q, raw) => (/한국|^(?!해외).*독립영화/.test(q.text) && F.nameToKo[clean(raw)]) || F.nameTo[clean(raw)];

// 영화마다 추천한 AI, 추천한 질문, 분류를 모읍니다
const films = {};
for (const q of W.questions) {
  for (const a of q.answers) {
    for (const [raw, slug] of a.names) {
      const id = idOf(q, raw);
      if (!id) continue;
      const f = (films[id] ??= { id, ...F.films[id], ais: new Set(), n: 0, qs: new Map(), slug, tags: new Set(), names: new Set([norm(F.films[id].title)]) });
      f.ais.add(a.ai);
      f.n++;
      f.names.add(norm(raw));
      f.qs.set(q.slug, [...(f.qs.get(q.slug) ?? []), a.ai]);
      for (const [k, , re] of TAG) if (re.test(q.text) && !fix['분류제외'][f.title]?.[k]) f.tags.add(k);
    }
  }
}

// 이번 주 처음: 최근 4주 기록(cells_4w)에서 이번 주 언급을 뺐을 때 하나도 남지 않는 영화.
// 이름이 서로 들어 있는 항목이 전에 있었으면 새것으로 치지 않습니다.
const H = await json(`history/${F.week}.json`).catch(() => null);
let past = 0;
if (H) {
  past = Math.max(...H.questions.map((q) => q.weeks)) - 1;
  const whole = new Set(H.questions.filter((q) => q.weeks === past + 1).map((q) => q.slug));
  const now = new Map(), four = new Map();
  for (const q of W.questions) for (const a of q.answers) for (const [, slug] of a.names) now.set(slug, (now.get(slug) ?? 0) + 1);
  for (const q of H.questions) {
    for (const [name, slug, ai] of q.names) {
      const o = four.get(slug) ?? { key: norm(name), n: 0 };
      o.n += Object.values(ai).reduce((a, b) => a + b, 0);
      four.set(slug, o);
    }
  }
  const before = [...four].filter(([slug, o]) => o.key && o.n > (now.get(slug) ?? 0)).map(([, o]) => o.key);
  const same = (k, b) => k === b || (k.length > 2 && b.includes(k)) || (b.length > 2 && k.includes(b));
  if (past > 0) {
    for (const f of Object.values(films)) {
      if ([...f.qs.keys()].every((q) => whole.has(q)) && !before.some((b) => [...f.names].some((k) => same(k, b)))) f.tags.add('new');
    }
  }
}
export const PAST = past;
export const NEWS = `지난 ${PAST}주 답에는 없다가 이번 주에 처음 나온 영화예요.`;

// 화면에 싣는 영화: 한국어 대사(ko)와 가끔 자막(mix). 많은 AI가 추천한 순서입니다.
export const pick = Object.values(films).filter((f) => f.kind !== 'sub' && f.minutes >= 40)
  .sort((a, b) => b.ais.size - a.ais.size || b.n - a.n || a.title.localeCompare(b.title, 'ko'));
export const inPick = new Set(pick.map((f) => f.id));
export const list = [...pick.filter((f) => f.kind === 'ko'), ...pick.filter((f) => f.kind === 'mix')];
export const nKo = pick.filter((f) => f.kind === 'ko').length;
export const CATS = [['new', '이번 주 처음', null, '이번 주 AI 답에 처음 나온 영화'], ...TAG]
  .map(([key, label, re, noun]) => ({
    key, label, noun,
    films: list.filter((f) => f.tags.has(key)),
    qs: W.questions.filter((q) => (re ? re.test(q.text) : pick.some((f) => f.tags.has('new') && f.qs.has(q.slug)))),
  }))
  .map((c) => ({ ...c, ko: c.films.filter((f) => f.kind === 'ko').length }))
  .filter((c) => c.ko);

// 나라를 정하지 않은 질문의 답 가운데 한국어 영화가 한 편도 없는 답.
// 제작 국가가 불확실한 이름이 있는 답은 세지 않아서 최소치입니다.
export const NATION = /한국|일본|중국|홍콩|중화|발리우드|프랑스|멕시코|라틴|유럽|할리우드|해외|국제/;
export const open = W.questions.filter((q) => !NATION.test(q.text));
export const noKorean = new Map(); // 질문 slug → 한국어 영화를 한 편도 안 댄 AI
const byAI = new Map(); // AI → [없는 답, 있는 답, 확인하지 못한 답]
let total = 0, none = 0;
for (const q of open) {
  for (const a of q.answers) {
    total++;
    const film = (n) => F.films[F.nameTo[clean(n)]];
    const has = a.names.some(([n]) => fix['통계제외이름'][clean(n)] || F.twins.includes(clean(n)) || (film(n)?.kind ?? 'sub') !== 'sub' || film(n)?.wiki);
    const sure = a.names.some(([n]) => { const f = film(n); return f && f.kind !== 'sub' && !F.twins.includes(clean(n)); });
    const c = byAI.get(a.ai) ?? [0, 0, 0];
    c[!has ? 0 : sure ? 1 : 2]++;
    byAI.set(a.ai, c);
    if (!has) { none++; noKorean.set(q.slug, [...(noKorean.get(q.slug) ?? []), a.ai]); }
  }
}
export const AIS = [...byAI].sort((a, b) => b[1][0] - a[1][0]);
export const least = ([, [no, , un]]) => `${un ? '최소 ' : ''}${no}`;
// 견줄 숫자: 질문에 '한국'을 넣었을 때 한국어 영화가 확인된 답. 확인하지 못한 이름은 세지 않아서 이것도 최소치입니다
const kr = W.questions.filter((q) => q.text.includes('한국')).flatMap((q) => q.answers.map((a) => [q, a]));
const krHas = kr.filter(([q, a]) => a.names.some(([n]) => (F.films[idOf(q, n)]?.kind ?? 'sub') !== 'sub')).length;
export const FACT = { q: open.length, total, none, kr: kr.length, krHas };
