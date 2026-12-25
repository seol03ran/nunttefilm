// 질문마다 따로 열리는 화면(/q/<질문>/)과 AI별·질문별 비교(/q/)
import { NAME, BASE, GC, gq, esc, clean, dur } from '../lib/text.mjs';
import { F, W, WEEK, NATION, FACT, open, noKorean, idOf, inPick } from '../lib/data.mjs';
import { yarn } from '../src/shared.js';
import { foot } from './layout.mjs';
import { swatch } from './swatch.mjs';

const GROUPS = [['ko', '자막 없이 봐요'], ['mix', '가끔 자막이 나와요'], ['sub', '원어가 외국어예요']];

const film = ([f, ais, id]) => {
  const name = esc(f.title ?? '제목 없음');
  const facts = f.kind === 'sub' ? '' : `${f.year ?? ''}${f.minutes ? ' · ' + dur(f.minutes) : ''} · `;
  return `<li>${inPick.has(id) ? `<a href="${BASE}film/${id}/">${name}</a>` : `<span>${name}</span>`}<span>${facts}AI ${ais.size}곳${f.why ? ' · ' + esc(f.why) : ''}</span></li>`;
};

const read = (q) => {
  const seen = new Map(), unknown = new Set(), g = { ko: [], mix: [], sub: [] };
  for (const a of q.answers) {
    for (const [n] of a.names) {
      const id = idOf(q, n);
      if (id) seen.set(id, (seen.get(id) ?? new Set()).add(a.ai)); else unknown.add(clean(n));
    }
  }
  for (const [id, ais] of [...seen].sort((a, b) => b[1].size - a[1].size)) g[F.films[id].kind].push([F.films[id], ais, id]);
  const k = g.ko.length + g.mix.length, all = k + g.sub.length;
  return { q, g, k, all, unknown: unknown.size, top: [...g.ko, ...g.mix].slice(0, 3).map(([f]) => f.title).join(', ') };
};

const body = ({ q, g, k, all, unknown }) => `<article class="read"><p class="eyebrow">AI 6곳에 물은 질문 · ${WEEK}</p><h1>${esc(q.text)}</h1><p class="big">${k ? `확인한 ${all}편 중 ${g.ko.length}편은 자막 없이 볼 수 있어요` : `확인한 ${all}편 모두 자막이나 더빙이 필요해요`}</p>
<p><a href="${gq(q.slug)}">GenRank.com에서 AI 답 원문 보기</a></p>
${noKorean.has(q.slug) ? `<p class="note">${noKorean.get(q.slug).map(esc).join(', ')}의 답에는 한국어 영화가 한 편도 없었어요.</p>` : ''}
${GROUPS.map(([x, t]) => (g[x].length ? `<h2>${t} <small>${g[x].length}편</small></h2><ul class="qs">${g[x].map(film).join('')}</ul>` : '')).join('')}
${/애니메이션/.test(q.text) && g.sub.length ? '<p class="note">외국 애니메이션은 한국어 더빙판이 있을 수 있어요. 더빙판이 있는지는 확인하지 못했어요.</p>' : ''}
${unknown ? `<p class="note">이름 ${unknown}개는 영화인지, 어느 나라 말인지 확인하지 못해 뺐어요.</p>` : ''}
${k ? '' : `<a class="btn wide" href="${BASE}">자막 없는 영화 고르기</a>`}
${foot}</article>`;

const all = W.questions.map(read);
export const questionPages = all.map((x) => ({
  path: `q/${x.q.slug}/`, og: `q-${x.q.slug}`, body: body(x),
  share: { title: x.q.text, say: `확인한 ${x.all}편 중 한국어 대사가 있는 영화는 `, num: `${x.k}편`, span: x.all * 4, strips: [[x.k * 4, yarn(0)], [(x.all - x.k) * 4, '#a9b0ba']] },
  title: `${x.q.text} 한국어 대사 영화 ${x.k}편 | ${NAME}`,
  desc: `"${x.q.text}" AI 6곳의 답에서 확인한 영화 ${x.all}편 중 ${x.k}편이 한국어 대사 영화예요.${x.top ? ` ${x.top}.` : ''} ${WEEK} 측정.`,
}));

const missing = (x) => noKorean.get(x.q.slug)?.length ?? 0;
const line = (x) => `<li><a href="${BASE}q/${x.q.slug}/">${esc(x.q.text)}</a><span>${NATION.test(x.q.text) ? `${x.all}편 중 ${x.k}편` : `답 ${x.q.answers.length}개 중 ${missing(x)}개에 한국어 영화 없음`}</span></li>`;

export const questionIndex = {
  path: 'q/', title: `질문별로 보기 | ${NAME}`,
  desc: `영화 질문 ${all.length}개에서 자막 없이 볼 수 있는 추천작을 확인해요.`,
  body: `<article class="read"><h1>AI에게 물은 영화 질문 ${all.length}개</h1><p class="big">나라를 정하지 않고 물었더니 답 ${FACT.total}개 중 최소 ${FACT.none}개에 한국어 영화가 없었어요</p>
<p><a href="${GC}">GenRank.com 영화 질문 모두 보기</a></p>
<h2>AI별로 보면 <small>${WEEK}</small></h2><p class="note">나라를 정하지 않은 질문 ${FACT.q}개의 답이에요. 코 하나가 답 하나예요.</p>
${swatch}
<h2>나라를 정하지 않은 질문 <small>${open.length}개</small></h2><ul class="qs">${all.filter((x) => !NATION.test(x.q.text)).sort((a, b) => missing(b) - missing(a)).map(line).join('')}</ul>
<h2>나라를 정한 질문 <small>${all.length - open.length}개</small></h2><p class="note">확인한 추천작 중 한국어 대사가 있는 영화의 수예요.</p><ul class="qs">${all.filter((x) => NATION.test(x.q.text)).sort((a, b) => b.k - a.k).map(line).join('')}</ul>${foot}</article>`,
};
