// 첫 화면과 분류 화면. 틀은 같고, 분류 화면(/c/romance/ 등)에는 그 분류의 영화만 들어갑니다.
import { NAME, SITE, BASE, GC, gq, ge, esc, cm, dur } from '../lib/text.mjs';
import { F, W, WEEK, STALE, NEWS, CATS, FACT, WORST, noKorean, list, nKo } from '../lib/data.mjs';
import { foot } from './layout.mjs';
import { swatch } from './swatch.mjs';

const YARNS = [['토마토', '#d6473a'], ['겨자', '#dba11f'], ['이끼', '#5b8050'], ['바다', '#2d73b8'], ['오트밀', '#cdb891'], ['먹', '#4a505a']];

const FIRST = 12; // '더 보기'를 누르기 전에 보이는 편수
const row = (f, i) => `<li class="film" data-id="${f.id}" data-min="${f.minutes}" data-kind="${f.kind}" data-tags="${[...f.tags].join(' ')}">
<button type="button" class="pick" aria-pressed="${i === 0}"><span class="t">${esc(f.title)}</span><span class="m">${f.year ?? ''} · ${dur(f.minutes)}${f.kind === 'mix' ? ' · <b>가끔 자막</b>' : ''} · AI ${f.ais.size}곳이 추천</span></button>
<span class="len"><b data-cm>${cm(f.minutes)}</b>cm</span><p class="why"><a href="${BASE}film/${f.id}/">추천한 질문 ${f.qs.size}개</a><a href="${ge(f.slug)}">GenRank.com에서 보기</a></p></li>`;

const heading = (c) => (!c ? '뜨개질하면서 볼 영화,<br>자막 없는 걸로 골랐어요'
  : c.key === 'new' ? '이번 주에 처음 나온 영화,<br>자막 없는 걸로 골랐어요'
    : `뜨개질하면서 볼 ${c.noun},<br>자막 없는 걸로 골랐어요`);

const chip = (x, on) => `<a href="${BASE}${x.key ? `c/${x.key}/` : ''}" data-tag="${x.key}"${x.key === on ? ' aria-current="true"' : ''}>${x.label}</a>`;

// 분류 화면 아래: 이 목록이 나온 질문과 GenRank.com 원문
const questions = (c) => `<section class="fact"><h2>이 목록이 나온 질문 <small>${c.qs.length}개</small></h2><ul class="qs">${c.qs.map((q) => `<li><a href="${BASE}q/${q.slug}/">${esc(q.text)}</a><span><a href="${gq(q.slug)}">GenRank.com에서 AI 답 보기</a></span></li>`).join('')}</ul></section>`;

// 첫 화면에서만 보여 주는 것: AI 답에 한국어 영화가 얼마나 빠져 있는지. 제목 아래 한 줄로 알리고 목록 다음에 근거를 그립니다
const finding = `<p class="find">AI에게 나라를 정하지 않고 물었더니 답 ${FACT.total}개 중 <b>최소 ${FACT.none}개에는 한국어 영화가 없었어요.</b> <a href="#ai">AI별로 보기</a></p>`;
const skipped = noKorean.get(WORST.slug)?.length ?? 0;
const evidence = `<section class="fact" id="ai"><h2>한국어 영화가 없는 답은 AI마다 달랐어요</h2>
<p>나라를 정하지 않은 영화 질문 ${FACT.q}개를 AI 6곳에 물은 답 ${FACT.total}개예요. 코 하나가 답 하나예요.</p>
${swatch}
<p>“<a href="${BASE}q/${WORST.slug}/">${esc(WORST.text)}</a>”에는 AI 6곳 ${skipped === WORST.answers.length ? '모두' : `중 ${skipped}곳이`} 한국어 영화를 한 편도 안 댔어요.</p>
<p class="note">출처: <a href="${GC}">GenRank.com 영화</a>, ${WEEK}. <a href="${BASE}q/">질문 ${W.questions.length}개 모두 보기</a></p></section>`;

const stage = (first) => `<section class="stage" aria-label="목도리 미리보기">
<div class="hang"><canvas id="scarf" role="img" aria-label="${esc(first.title)} 보는 동안 뜨는 목도리 약 ${cm(first.minutes)}cm"></canvas></div>
<div class="yarns" role="radiogroup" aria-label="실 색">${YARNS.map(([n, x], i) => `<label title="${n}"><input type="radio" name="yarn" value="${x}" ${i ? '' : 'checked'}><span style="--c:${x}"></span><i>${n}</i></label>`).join('')}</div>
<a class="speed" href="${BASE}speed/"><span data-speed>예시 속도 · 한 단 1분 30초</span><b>내 속도 재기</b></a>
</section>`;

const body = (c) => {
  const items = c ? c.films : list, first = items[0];
  return `<div class="split">
<section class="left">
<h1>${heading(c)}</h1>
<p class="lead">영화를 누르면 목도리가 그만큼 자라요.</p>
${c ? '' : finding}
<nav class="chips" aria-label="영화 종류">${[{ key: '', label: '전체' }, ...CATS].map((x) => chip(x, c?.key ?? '')).join('')}</nav>
<div class="bar"><p><b data-count>${c ? c.ko : nKo}</b>편</p><label class="sw"><input type="checkbox" id="mix"><span>가끔 자막 나오는 것도</span></label></div>
<p class="src"><span data-news${c?.key === 'new' ? '' : ' hidden'}>${NEWS} </span>AI 6곳의 답: <a href="${GC}">GenRank.com 영화</a>, ${WEEK}<span data-week="${F.week}"></span>${STALE && `<b>${STALE}</b>`}</p>
<ol class="films" id="films">${items.slice(0, c ? undefined : FIRST).map(row).join('')}</ol>
${c ? '' : `${evidence}\n<ol class="films" id="rest">${items.slice(FIRST).map((f) => row(f, FIRST)).join('')}</ol>`}
<button type="button" class="ghost" id="more" hidden>더 보기</button>
${c ? questions(c) : ''}
${foot}
</section>
${stage(first)}
</div>
<div class="cta"><p aria-live="polite"><span data-title>${esc(first.title)}</span> 보면 <b><span data-cm-now>${cm(first.minutes)}</span>cm</b></p><a class="btn" id="go" href="${BASE}knit/?film=${first.id}">이 영화로 뜨기</a></div>`;
};

export const home = {
  path: '', cls: 'home', body: body(),
  title: `${NAME} - 뜨개질하면서 볼 자막 없는 영화 ${nKo}편`,
  desc: 'AI 6곳이 추천한 영화 중 한국어 대사만 골랐어요. 영화가 끝나면 목도리가 몇 cm 자라는지도 보여요.',
  ld: { '@context': 'https://schema.org', '@type': 'WebSite', name: NAME, url: `${SITE}${BASE}`, inLanguage: 'ko', description: '뜨개질하면서 볼 한국어 대사 영화와 그동안 자라는 목도리 길이' },
};

const what = (c) => (c.key === 'new' ? NEWS.replace('나온 영화예요', '나온 한국어 대사 영화예요') : `AI 6곳이 추천한 ${c.noun} 가운데 한국어 대사인 ${c.ko}편이에요.`);
export const categories = CATS.map((c) => ({
  path: `c/${c.key}/`, cls: 'home', tag: c.key, og: `c-${c.key}`, body: body(c),
  title: `${c.key === 'new' ? c.noun : `뜨개질하면서 볼 ${c.noun}`} ${c.ko}편, 자막 없이 | ${NAME}`,
  desc: `${what(c)} ${c.films.slice(0, 3).map((f) => f.title).join(', ')} 등. 보는 동안 목도리가 몇 cm 자라는지도 보여요.`,
}));
