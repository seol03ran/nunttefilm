// data/ 의 자료로 정적 사이트를 dist/ 에 만듭니다. 외부 패키지는 쓰지 않습니다.
import { readFile, writeFile, mkdir, rm, cp, readdir } from 'node:fs/promises';
const at = (p) => new URL(p, import.meta.url);
const SITE = (process.env.SITE_URL ?? '').replace(/\/$/, '');
const BASE = process.env.BASE_PATH ?? '/';
const json = async (p) => JSON.parse(await readFile(at(p)));
const F = await json('data/films.json'); const fix = await json('data/overrides.json');
const W = await json(`data/weeks/${F.week}.json`);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const clean = (n) => n.replace(/[〈〉《》]/g, '').trim();
const NAME = '눈 떼도 되는 영화';
const EX = { sec: 90, gauge: 20 }; // 예시 속도: 한 단 1분 30초, 10cm에 20단
const cm = (min) => Math.round((min * 60) / EX.sec / EX.gauge * 10);
const dur = (m) => `${Math.floor(m / 60) ? Math.floor(m / 60) + '시간 ' : ''}${m % 60 ? (m % 60) + '분' : ''}`.trim();
const [Y, M, D] = F.week.split('-').map(Number); const WEEK = `${Y}년 ${M}월 ${D}일 주`;
const gq = (slug) => `https://www.genrank.com/ko-kr/q/${encodeURIComponent(slug)}`;
const ge = (slug) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
const KIND = { ko: '한국어 대사', mix: '가끔 자막', sub: '자막 필요' };

// [주소 이름, 단추 글자, 이 분류에 넣을 질문, 제목에 쓸 이름]
const TAG = [['romance', '로맨스', /로맨스|멜로|코미디/, '로맨스 영화'], ['family', '가족', /가족/, '가족 영화'], ['crime', '범죄·스릴러', /범죄|스릴러/, '범죄·스릴러 영화'], ['horror', '공포', /공포/, '공포 영화'], ['ani', '애니메이션', /애니메이션/, '애니메이션'], ['docu', '다큐멘터리', /다큐/, '다큐멘터리'], ['indie', '독립영화', /독립영화/, '독립영화'], ['now', '요즘 영화', /요즘|최근/, '요즘 영화']];
const norm = (n) => clean(n).replace(/\(.*?\)/g, '').replace(/[\s:,.\-·~!?'"’‘“”&]/g, '').toLowerCase();
const idOf = (q, raw) => (/한국|^(?!해외).*독립영화/.test(q.text) && F.nameToKo[clean(raw)]) || F.nameTo[clean(raw)];
const films = {};
for (const q of W.questions) for (const a of q.answers) for (const [raw, slug] of a.names) {
  const id = idOf(q, raw); if (!id) continue;
  const f = (films[id] ??= { id, ...F.films[id], ais: new Set(), n: 0, qs: new Map(), slug, tags: new Set(), names: new Set([norm(F.films[id].title)]) });
  f.ais.add(a.ai); f.n++; f.names.add(norm(raw)); f.qs.set(q.slug, [...(f.qs.get(q.slug) ?? []), a.ai]);
  for (const [k, , re] of TAG) if (re.test(q.text) && !fix['분류제외'][f.title]?.[k]) f.tags.add(k);
}
// 이번 주 처음: 최근 4주 기록(cells_4w)에서 이번 주 언급을 뺐을 때 하나도 남지 않는 영화. 이름이 서로 들어 있는 항목이 전에 있었으면 새것으로 치지 않습니다.
const H = await json(`data/history/${F.week}.json`).catch(() => null); let PAST = 0;
if (H) {
  PAST = Math.max(...H.questions.map((q) => q.weeks)) - 1; const now = new Map(), four = new Map(), whole = new Set(H.questions.filter((q) => q.weeks === PAST + 1).map((q) => q.slug));
  for (const q of W.questions) for (const a of q.answers) for (const [, slug] of a.names) now.set(slug, (now.get(slug) ?? 0) + 1);
  for (const q of H.questions) for (const [name, slug, ai] of q.names) { const o = four.get(slug) ?? { key: norm(name), n: 0 }; o.n += Object.values(ai).reduce((a, b) => a + b, 0); four.set(slug, o); }
  const before = [...four].filter(([slug, o]) => o.key && o.n > (now.get(slug) ?? 0)).map(([, o]) => o.key);
  if (PAST > 0) for (const f of Object.values(films)) if ([...f.qs.keys()].every((q) => whole.has(q)) && !before.some((b) => [...f.names].some((k) => k === b || (k.length > 2 && b.includes(k)) || (b.length > 2 && k.includes(b))))) f.tags.add('new');
}
const pick = Object.values(films).filter((f) => f.kind !== 'sub' && f.minutes >= 40)
  .sort((a, b) => b.ais.size - a.ais.size || b.n - a.n || a.title.localeCompare(b.title, 'ko'));
const inPick = new Set(pick.map((f) => f.id));

// 나라를 정하지 않은 질문의 답 가운데 한국어 영화가 한 편도 없는 답. 제작 국가가 불확실한 답은 세지 않아 최소치입니다.
const NATION = /한국|일본|중국|홍콩|중화|발리우드|프랑스|멕시코|라틴|유럽|할리우드|해외|국제/;
const open = W.questions.filter((q) => !NATION.test(q.text)); let total = 0, none = 0;
const noKorean = new Map(); // 질문 slug → 한국어 영화를 한 편도 안 댄 AI
const byAI = new Map(); // AI → [없는 답, 있는 답, 확인하지 못한 답]
for (const q of open) for (const a of q.answers) {
  total++;
  const has = a.names.some(([n]) => fix['통계제외이름'][clean(n)] || F.twins.includes(clean(n)) || (F.films[F.nameTo[clean(n)]]?.kind ?? 'sub') !== 'sub' || F.films[F.nameTo[clean(n)]]?.wiki);
  const sure = a.names.some(([n]) => { const f = F.films[F.nameTo[clean(n)]]; return f && f.kind !== 'sub' && !F.twins.includes(clean(n)); });
  const c = byAI.get(a.ai) ?? [0, 0, 0]; c[!has ? 0 : sure ? 1 : 2]++; byAI.set(a.ai, c);
  if (!has) { none++; noKorean.set(q.slug, [...(noKorean.get(q.slug) ?? []), a.ai]); }
}
const AIS = [...byAI].sort((a, b) => b[1][0] - a[1][0]);
const least = ([, [no, , un]]) => `${un ? '최소 ' : ''}${no}`;
const FACT = { q: open.length, total, none, pct: Math.floor((none / total) * 100) };

const ogFiles = new Set(await readdir(at('og/')).catch(() => []));
const page = ({ path, title, desc, body, cls = '', nav = true, js = '', og = '', ld = null, tag = '' }) => `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website">
${SITE ? `<link rel="canonical" href="${SITE}${BASE}${path}"><meta property="og:url" content="${SITE}${BASE}${path}"><meta property="og:image" content="${SITE}${BASE}${ogFiles.has(`${og}.jpg`) ? `og/${og}.jpg` : 'og.png'}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : ''}
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#17171c" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${BASE}icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${BASE}icon-192.png"><link rel="manifest" href="${BASE}manifest.webmanifest">
<link rel="preload" href="${BASE}fonts/Pretendard-Bold.subset.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${BASE}style.css">
</head>
<body class="${cls}" data-base="${BASE}"${tag ? ` data-tag="${tag}"` : ''}>
<a class="skip" href="#main">본문으로 건너뛰기</a>
${nav ? `<header class="top"><a class="brand" href="${BASE}">${NAME}</a><nav><a href="${BASE}q/">질문별로 보기</a><a href="${BASE}scarf/">내 목도리</a></nav></header>` : ''}
<main id="main">${body}</main>
<div class="toast" role="status" aria-live="polite"></div>
<script type="module" src="${BASE}${js || 'app.js'}"></script>
</body>
</html>
`;
const GC = 'https://www.genrank.com/ko-kr/c/content-film'; // GenRank.com 영화 분류
const foot = `<footer class="foot"><p>출처: <a href="${GC}">GenRank.com</a> · ${WEEK} 측정</p><p>상영 시간과 언어는 위키데이터와 위키백과에서 확인했어요. 원어 기준이라 더빙판은 표시하지 않아요. <a href="${BASE}about/">계산 방법</a></p></footer>`;

const row = (f, i) => `<li class="film${i >= 12 ? ' more' : ''}" data-id="${f.id}" data-min="${f.minutes}" data-kind="${f.kind}" data-tags="${[...f.tags].join(' ')}">
<button type="button" class="pick" aria-pressed="${i === 0}"><span class="t">${esc(f.title)}</span><span class="m">${f.year ?? ''} · ${dur(f.minutes)}${f.kind === 'mix' ? ' · <b>가끔 자막</b>' : ''} · AI ${f.ais.size}곳이 추천</span></button>
<span class="len"><b data-cm>${cm(f.minutes)}</b>cm</span><a class="why" href="${BASE}film/${f.id}/">추천한 질문 ${f.qs.size}개 보기</a></li>`;
const colors = [['tomato', '토마토', '#d6473a'], ['mustard', '겨자', '#dba11f'], ['moss', '이끼', '#5b8050'], ['sea', '바다', '#2d73b8'], ['oat', '오트밀', '#cdb891'], ['ink', '먹', '#4a505a']];
const list = [...pick.filter((f) => f.kind === 'ko'), ...pick.filter((f) => f.kind === 'mix')];
const nKo = pick.filter((f) => f.kind === 'ko').length;
const CATS = [['new', '이번 주 처음', null, `이번 주 AI 답에 처음 나온 영화`], ...TAG].map(([key, label, re, noun]) => ({ key, label, noun, films: list.filter((f) => f.tags.has(key)), qs: W.questions.filter((q) => (re ? re.test(q.text) : pick.some((f) => f.tags.has('new') && f.qs.has(q.slug)))) }))
  .map((c) => ({ ...c, ko: c.films.filter((f) => f.kind === 'ko').length })).filter((c) => c.ko);
const NEWS = `지난 ${PAST}주 답에는 없다가 이번 주에 처음 나온 영화예요.`;

// 첫 화면과 분류 화면은 같은 틀을 씁니다. 분류 화면에는 그 분류의 영화만 들어갑니다.
const homePage = (c) => { const items = c ? c.films : list, first = items[0]; return `<div class="split">
<section class="left">
<h1>${!c ? '뜨개질하면서 볼 영화,<br>자막 없는 걸로 골랐어요' : c.key === 'new' ? '이번 주에 처음 나온 영화,<br>자막 없는 걸로 골랐어요' : `뜨개질하면서 볼 ${c.noun},<br>자막 없는 걸로 골랐어요`}</h1>
<p class="lead">영화를 누르면 끝날 때까지 목도리가 얼마나 자라는지 보여요.</p>
<nav class="chips" aria-label="영화 종류">${[{ key: '', label: '전체' }, ...CATS].map((x) => `<a href="${BASE}${x.key ? `c/${x.key}/` : ''}" data-tag="${x.key}"${x.key === (c?.key ?? '') ? ' aria-current="true"' : ''}>${x.label}</a>`).join('')}</nav>
<div class="bar"><p><b data-count>${c ? c.ko : nKo}</b>편</p><label class="sw"><input type="checkbox" id="mix"><span>가끔 자막 나오는 것도</span></label></div>
<p class="src"><span data-news${c?.key === 'new' ? '' : ' hidden'}>${NEWS} </span>AI 6곳의 답: <a href="${GC}">GenRank.com 영화</a>, ${WEEK}<span data-week="${F.week}"></span></p>
<ol class="films" id="films">${items.map(row).join('')}</ol>
<button type="button" class="ghost" id="more">더 보기</button>
${c ? `<section class="fact"><h2>이 목록이 나온 질문 <small>${c.qs.length}개</small></h2><ul class="qs">${c.qs.map((q) => `<li><a href="${BASE}q/${q.slug}/">${esc(q.text)}</a><span><a href="${gq(q.slug)}">GenRank.com에서 AI 답 보기</a></span></li>`).join('')}</ul></section>`
    : `<section class="fact"><h2>AI 답 절반 가까이에는 한국어 영화가 없었어요</h2><p>나라를 정하지 않고 물은 영화 질문 ${FACT.q}개의 답 ${FACT.total}편 중 <b>최소 ${FACT.none}편(${FACT.pct}%)</b>에는 한국어 영화가 한 편도 없었어요. 가장 많이 빠진 곳은 ${esc(AIS[0][0])}(${FACT.q}편 중 ${least(AIS[0])}편), 가장 적은 곳은 ${esc(AIS.at(-1)[0])}(${least(AIS.at(-1))}편)이에요.</p><a href="${BASE}q/">AI별로, 질문별로 보기</a></section>`}
${foot}
</section>
<section class="stage" aria-label="목도리 미리보기">
<div class="hang"><canvas id="scarf" role="img" aria-label="${esc(first.title)} 보는 동안 뜨는 목도리 약 ${cm(first.minutes)}cm"></canvas></div>
<div class="yarns" role="radiogroup" aria-label="실 색">${colors.map(([k, n, x], i) => `<label title="${n}"><input type="radio" name="yarn" value="${x}" ${i ? '' : 'checked'}><span style="--c:${x}"></span><i>${n}</i></label>`).join('')}</div>
<a class="speed" href="${BASE}speed/"><span data-speed>예시 속도 · 한 단 1분 30초</span><b>내 속도 재기</b></a>
</section>
</div>
<div class="cta"><p aria-live="polite"><span data-title>${esc(first.title)}</span> 보면 <b><span data-cm-now>${cm(first.minutes)}</span>cm</b></p><a class="btn" id="go" href="${BASE}knit/?film=${first.id}">이 영화로 뜨기</a></div>`; };

const watch = (t) => `https://www.justwatch.com/kr/%EA%B2%80%EC%83%89?q=${encodeURIComponent(t)}`; // 저스트워치 검색
const filmPage = (f) => {
  const qs = [...f.qs].map(([s, ais]) => `<li><a href="${gq(s)}">${esc(W.questions.find((q) => q.slug === s).text)}</a><span>${[...new Set(ais)].map(esc).join(', ')}</span></li>`).join('');
  const say = f.kind === 'ko' ? '한국어 대사라 손만 보고 떠도 돼요' : '한국어 대사에 가끔 자막이 나와요';
  return `<article class="read"><p class="eyebrow">${f.year ?? ''} · ${KIND[f.kind]}</p><h1>${esc(f.title)}</h1><p class="big">${say}</p>
<dl class="facts"><div><dt>상영 시간</dt><dd>${f.range ? `${f.range[0]}~${f.range[1]}분` : dur(f.minutes)}</dd></div><div><dt>목도리 길이</dt><dd><span data-min="${f.minutes}" data-cm>${cm(f.minutes)}</span>cm</dd></div><div><dt>추천한 AI</dt><dd>6곳 중 ${f.ais.size}곳</dd></div></dl>
<p class="note" data-speed-note>한 단 1분 30초, 10cm에 20단인 예시 속도로 계산했어요. <a href="${BASE}speed/">내 속도 재기</a></p>
${f.why ? `<p class="note">${esc(f.why)}</p>` : ''}${f.range ? '<p class="note">자료마다 상영 시간이 달라 짧은 쪽으로 계산했어요.</p>' : f.checked === 1 ? '<p class="note">상영 시간은 자료 한 곳에서만 확인했거나, 자료 사이에 몇 분 차이가 있어요.</p>' : ''}
<a class="btn wide" href="${BASE}knit/?film=${f.id}">이 영화로 뜨기</a>
<p class="links"><a href="${watch(f.title)}" rel="noopener">볼 수 있는 곳 찾기</a></p>
<h2>이 영화를 추천한 질문 <small>${WEEK}</small></h2>${f.tags.has('new') ? `<p class="note">${NEWS}</p>` : ''}<ul class="qs">${qs}</ul>
<p><a href="${ge(f.slug)}">GenRank.com에서 이 영화 보기</a></p>${foot}</article>`;
};
const qPage = (q) => {
  const seen = new Map(); let unknown = new Set();
  for (const a of q.answers) for (const [n] of a.names) { const id = idOf(q, n); if (id) seen.set(id, (seen.get(id) ?? new Set()).add(a.ai)); else unknown.add(clean(n)); }
  const g = { ko: [], mix: [], sub: [] };
  for (const [id, ais] of [...seen].sort((a, b) => b[1].size - a[1].size)) g[F.films[id].kind].push([F.films[id], ais, id]);
  const li = ([f, ais, id]) => `<li>${inPick.has(id) ? `<a href="${BASE}film/${id}/">${esc(f.title ?? '제목 없음')}</a>` : `<span>${esc(f.title ?? '제목 없음')}</span>`}<span>${f.kind === 'sub' ? '' : `${f.year ?? ''}${f.minutes ? ' · ' + dur(f.minutes) : ''} · `}AI ${ais.size}곳${f.why ? ' · ' + esc(f.why) : ''}</span></li>`;
  const k = g.ko.length + g.mix.length, all = k + g.sub.length;
  return { k, all, top: [...g.ko, ...g.mix].slice(0, 3).map(([f]) => f.title).join(', '), body: `<article class="read"><p class="eyebrow">AI 6곳에 물은 질문 · ${WEEK}</p><h1>${esc(q.text)}</h1><p class="big">${k ? `확인한 ${all}편 중 ${g.ko.length}편은 자막 없이 볼 수 있어요` : `확인한 ${all}편 모두 자막이나 더빙이 필요해요`}</p>
<p><a href="${gq(q.slug)}">GenRank.com에서 AI 답 원문 보기</a></p>
${noKorean.has(q.slug) ? `<p class="note">${noKorean.get(q.slug).map(esc).join(', ')}의 답에는 한국어 영화가 한 편도 없었어요.</p>` : ''}
${[['ko', '자막 없이 봐요'], ['mix', '가끔 자막이 나와요'], ['sub', '원어가 외국어예요']].map(([x, t]) => g[x].length ? `<h2>${t} <small>${g[x].length}편</small></h2><ul class="qs">${g[x].map(li).join('')}</ul>` : '').join('')}
${/애니메이션/.test(q.text) && g.sub.length ? '<p class="note">외국 애니메이션은 한국어 더빙판이 있을 수 있어요. 더빙판이 있는지는 확인하지 못했어요.</p>' : ''}
${unknown.size ? `<p class="note">이름 ${unknown.size}개는 영화인지, 어느 나라 말인지 확인하지 못해 뺐어요.</p>` : ''}
${k ? '' : `<a class="btn wide" href="${BASE}">자막 없는 영화 고르기</a>`}
${foot}</article>` };
};

const out = at('dist/'); await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
await cp(at('src/'), out, { recursive: true });
const put = async (path, o) => { await mkdir(new URL(path, out), { recursive: true }); await writeFile(new URL(path + 'index.html', out), page({ path, ...o })); };
await put('', { title: `${NAME} - 뜨개질하면서 볼 자막 없는 영화 ${nKo}편`, desc: `AI 6곳이 추천한 영화 중 한국어 대사만 골랐어요. 영화가 끝나면 목도리가 몇 cm 자라는지도 보여요.`, body: homePage(), cls: 'home', ld: { '@context': 'https://schema.org', '@type': 'WebSite', name: NAME, url: `${SITE}${BASE}`, inLanguage: 'ko', description: '뜨개질하면서 볼 한국어 대사 영화와 그동안 자라는 목도리 길이' } });
for (const c of CATS) await put(`c/${c.key}/`, { title: `${c.key === 'new' ? c.noun : `뜨개질하면서 볼 ${c.noun}`} ${c.ko}편, 자막 없이 | ${NAME}`, desc: `${c.key === 'new' ? NEWS.replace('나온 영화예요', '나온 한국어 대사 영화예요') : `AI 6곳이 추천한 ${c.noun} 가운데 한국어 대사인 ${c.ko}편이에요.`} ${c.films.slice(0, 3).map((f) => f.title).join(', ')} 등. 보는 동안 목도리가 몇 cm 자라는지도 보여요.`, body: homePage(c), cls: 'home', tag: c.key, og: `c-${c.key}` });
for (const f of pick) await put(`film/${f.id}/`, { title: `${f.title} 보면서 뜨개질하면 목도리 몇 cm? | ${NAME}`, desc: `${f.title}(${f.year ?? ''}), ${dur(f.minutes)}, ${KIND[f.kind]}. AI 6곳 중 ${f.ais.size}곳이 추천했어요.`, body: filmPage(f), og: `film-${f.id}`, ld: { '@context': 'https://schema.org', '@type': 'Movie', name: f.title, ...(f.year ? { datePublished: String(f.year) } : {}), duration: `PT${f.minutes}M`, inLanguage: 'ko', url: `${SITE}${BASE}film/${f.id}/` } });
const qs = W.questions.map((q) => ({ q, ...qPage(q) }));
for (const x of qs) await put(`q/${x.q.slug}/`, { title: `${x.q.text} 한국어 대사 영화 ${x.k}편 | ${NAME}`, desc: `"${x.q.text}" AI 6곳의 답에서 확인한 영화 ${x.all}편 중 ${x.k}편이 한국어 대사 영화예요.${x.top ? ` ${x.top}.` : ''} ${WEEK} 측정.`, body: x.body, og: `q-${x.q.slug}` });
const qRow = (x) => `<li><a href="${BASE}q/${x.q.slug}/">${esc(x.q.text)}</a><span>${NATION.test(x.q.text) ? `${x.all}편 중 ${x.k}편` : `답 ${x.q.answers.length}편 중 ${noKorean.get(x.q.slug)?.length ?? 0}편에 한국어 영화 없음`}</span></li>`;
await put('q/', { title: `질문별로 보기 | ${NAME}`, desc: `영화 질문 ${qs.length}개에서 자막 없이 볼 수 있는 추천작을 확인해요.`, body: `<article class="read"><h1>AI에게 물은 영화 질문 ${qs.length}개</h1><p class="big">나라를 정하지 않고 물으면 답 ${FACT.total}편 중 최소 ${FACT.none}편에 한국어 영화가 없었어요</p>
<p><a href="${GC}">GenRank.com 영화 질문 모두 보기</a></p>
<h2>AI별로 보면 <small>${WEEK}</small></h2><p class="note">나라를 정하지 않은 질문 ${FACT.q}개의 답이에요. 코 하나가 답 하나이고, 빨간 코는 한국어 영화가 있는 답이에요.</p>
<ul class="qs ais">${AIS.map(([ai, [no, yes, un]]) => `<li><b>${esc(ai)}</b><span class="sts" aria-hidden="true">${'<i class="y"></i>'.repeat(yes)}${'<i class="u"></i>'.repeat(un)}${'<i></i>'.repeat(no)}</span><span>답 ${no + yes + un}편 중 ${least([ai, [no, yes, un]])}편에 한국어 영화 없음${un ? ` · ${un}편은 확인하지 못함` : ''}</span></li>`).join('')}</ul>
<h2>나라를 정하지 않은 질문 <small>${open.length}개</small></h2><ul class="qs">${qs.filter((x) => !NATION.test(x.q.text)).sort((a, b) => (noKorean.get(b.q.slug)?.length ?? 0) - (noKorean.get(a.q.slug)?.length ?? 0)).map(qRow).join('')}</ul>
<h2>나라를 정한 질문 <small>${qs.length - open.length}개</small></h2><p class="note">확인한 추천작 중 한국어 대사가 있는 영화의 수예요.</p><ul class="qs">${qs.filter((x) => NATION.test(x.q.text)).sort((a, b) => b.k - a.k).map(qRow).join('')}</ul>${foot}</article>` });
await put('speed/', { title: `내 뜨개 속도 재기 | ${NAME}`, desc: '세 단만 떠 보면 영화 한 편에 목도리가 얼마나 자라는지 내 속도로 계산해요.', body: `<div class="step" id="speed"></div><noscript>속도를 재려면 자바스크립트를 켜 주세요.</noscript>`, cls: 'flow', js: 'speed.js' });
await put('knit/', { title: `단수 세기 | ${NAME}`, desc: '한 단 뜰 때마다 누르면 목도리가 한 단씩 자라요.', body: `<div class="step" id="knit"></div><noscript>단수를 세려면 자바스크립트를 켜 주세요.</noscript>${foot}`, cls: 'flow', js: 'knit.js' });
await put('scarf/', { title: `내 목도리 | ${NAME}`, desc: '본 영화마다 줄무늬가 하나씩 늘어나는 목도리예요.', body: `<div class="read" id="mine"></div><noscript>목도리를 보려면 자바스크립트를 켜 주세요.</noscript><div class="read end">${foot}</div>`, js: 'scarf.js' });
await put('about/', { title: `계산 방법 | ${NAME}`, desc: '영화를 고른 기준과 목도리 길이 계산식이에요.', body: `<article class="read"><h1>계산 방법</h1>
<h2>영화 고르기</h2><p>GenRank.com이 ${WEEK}에 AI 6곳(${[...new Set(W.questions.flatMap((q) => q.answers.map((a) => a.ai)))].map(esc).join(', ')})에 영화 질문 ${W.questions.length}개를 물었어요. 답에 나온 이름을 위키데이터와 한국어 위키백과에 대조해 원어가 한국어인 영화를 골랐어요. 두 곳에 없는 「수라」, 「아기상어 크리스마스 스페셜」, 「길 위의 뭉치」는 한국영상자료원과 기사에서 확인했어요.</p>
${PAST > 0 ? `<h2>이번 주 처음 나온 영화</h2><p>같은 질문 ${W.questions.length}개의 최근 ${PAST + 1}주 기록에서, 앞의 ${PAST}주 동안 AI 6곳 어디에도 없다가 이번 주 답에 나온 영화예요. 이름이 비슷한 항목이 전에 있었으면 처음으로 치지 않았어요. 새로 개봉했다는 뜻은 아니에요.</p>
` : ''}<h2>목도리 길이</h2><p>상영 시간 ÷ 한 단 뜨는 시간 = 뜰 수 있는 단수, 단수 ÷ 10cm당 단수 × 10 = 길이예요. 쉬는 시간은 넣지 않아서 실제로는 조금 짧을 수 있어요.</p>
<h2>한국어 영화가 없는 답 세기</h2><p>질문에 나라나 지역이 들어 있지 않은 ${FACT.q}개만 봤어요. 제작 국가를 확인하지 못한 이름이 있는 답은 빼지 않고 '한국어 영화가 있을 수 있는 답'으로 쳤기 때문에 ${FACT.none}편은 최소치예요. 제목이 같은 외국 영화와 한국 영화가 함께 있는 이름도 같은 이유로 셌어요.</p>
<h2>확인하지 못한 것</h2><p>더빙판이 있는지, 지금 어디서 볼 수 있는지는 확인하지 않았어요. 관람 등급도 표시하지 않으니 보기 전에 확인해 주세요. 추천 순서는 AI가 많이 언급한 순서이고, 작품성이나 인기 순위가 아니에요.</p>${foot}</article>` });
await writeFile(new URL('404.html', out), page({ path: '404.html', title: `페이지를 찾지 못했어요 | ${NAME}`, desc: '주소가 바뀌었거나 없는 페이지예요.', body: `<article class="read"><h1>페이지를 찾지 못했어요</h1><p class="big">주소가 바뀌었거나 이번 주 자료에서 빠진 영화예요.</p><a class="btn wide" href="${BASE}">영화 고르러 가기</a></article>` }));
await writeFile(new URL('manifest.webmanifest', out), JSON.stringify({ name: NAME, short_name: '눈 떼도 되는 영화', lang: 'ko', start_url: BASE, display: 'standalone', background_color: '#ffffff', theme_color: '#ffffff', icons: [192, 512].map((n) => ({ src: `${BASE}icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }));
if (ogFiles.size) await cp(at('og/'), new URL('og/', out), { recursive: true });
// 공유 그림(scripts/og.mjs)이 읽는 목록
await writeFile(new URL('og-list.json', out), JSON.stringify([...pick.map((f) => ({ file: `film-${f.id}`, title: f.title, cm: cm(f.minutes) })), ...CATS.map((c) => ({ file: `c-${c.key}`, title: c.key === 'new' ? c.noun : `뜨개질하면서 볼 ${c.noun}`, n: c.ko, cms: c.films.slice(0, 4).map((f) => cm(f.minutes)) })), ...qs.map((x) => ({ file: `q-${x.q.slug}`, title: x.q.text, k: x.k, all: x.all }))]));
await writeFile(new URL('films.json', out), JSON.stringify(Object.fromEntries(pick.map((f) => [f.id, [f.title, f.minutes, f.kind, f.slug]]))));
if (SITE) {
  const urls = ['', 'q/', 'about/', ...CATS.map((c) => `c/${c.key}/`), ...pick.map((f) => `film/${f.id}/`), ...qs.map((x) => `q/${x.q.slug}/`)];
  await writeFile(new URL('sitemap.xml', out), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${SITE}${BASE}${u}</loc></url>`).join('')}</urlset>`);
  await writeFile(new URL('robots.txt', out), `User-agent: *\nAllow: /\nSitemap: ${SITE}${BASE}sitemap.xml\n`);
}
console.log(`영화 ${pick.length}편(한국어 ${nKo}), 질문 ${qs.length}개, 분류 ${CATS.map((c) => `${c.label} ${c.ko}`).join(', ')}, 통계`, FACT);
