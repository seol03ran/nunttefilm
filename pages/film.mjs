// 영화마다 따로 열리는 화면: /film/<위키데이터 번호>/
import { NAME, SITE, BASE, KIND, gq, ge, watch, esc, cm, dur } from '../lib/text.mjs';
import { W, WEEK, NEWS, pick } from '../lib/data.mjs';
import { yarn } from '../src/shared.js';
import { foot } from './layout.mjs';

const asked = (f) => [...f.qs].map(([s, ais]) => `<li><a href="${gq(s)}">${esc(W.questions.find((q) => q.slug === s).text)}</a><span>${[...new Set(ais)].map(esc).join(', ')}</span></li>`).join('');
const checked = (f) => (f.range ? '<p class="note">자료마다 상영 시간이 달라 짧은 쪽으로 계산했어요.</p>'
  : f.checked === 1 ? '<p class="note">상영 시간은 자료 한 곳에서만 확인했거나, 자료 사이에 몇 분 차이가 있어요.</p>' : '');

const body = (f) => `<article class="read"><p class="eyebrow">${f.year ?? ''} · ${KIND[f.kind]}</p><h1>${esc(f.title)}</h1><p class="big">${f.kind === 'ko' ? '한국어 대사라 손만 보고 떠도 돼요' : '한국어 대사에 가끔 자막이 나와요'}</p>
<dl class="facts"><div><dt>상영 시간</dt><dd>${f.range ? `${f.range[0]}~${f.range[1]}분` : dur(f.minutes)}</dd></div><div><dt>목도리 길이</dt><dd><span data-min="${f.minutes}" data-cm>${cm(f.minutes)}</span>cm</dd></div><div><dt>추천한 AI</dt><dd>6곳 중 ${f.ais.size}곳</dd></div></dl>
<p class="note" data-speed-note>한 단 1분 30초, 10cm에 20단인 예시 속도로 계산했어요. <a href="${BASE}speed/">내 속도 재기</a></p>
${f.why ? `<p class="note">${esc(f.why)}</p>` : ''}${checked(f)}
<a class="btn wide" href="${BASE}knit/?film=${f.id}">이 영화로 뜨기</a>
<p class="links"><a href="${watch(f.title)}" rel="noopener">볼 수 있는 곳 찾기</a></p>
<h2>이 영화를 추천한 질문 <small>${WEEK}</small></h2>${f.tags.has('new') ? `<p class="note">${NEWS}</p>` : ''}<ul class="qs">${asked(f)}</ul>
<p><a href="${ge(f.slug)}">GenRank.com에서 이 영화 보기</a></p>${foot}</article>`;

export const filmPages = pick.map((f, i) => ({
  path: `film/${f.id}/`, og: `film-${f.id}`, body: body(f),
  share: { title: f.title, say: '보면서 뜨면 목도리가 약 ', num: `${cm(f.minutes)}cm`, span: 60, strips: [[cm(f.minutes), yarn(i % 4)]] },
  title: `${f.title} 보면서 뜨개질하면 목도리 몇 cm? | ${NAME}`,
  desc: `${f.title}(${f.year ?? ''}), ${dur(f.minutes)}, ${KIND[f.kind]}. AI 6곳 중 ${f.ais.size}곳이 추천했어요.`,
  ld: { '@context': 'https://schema.org', '@type': 'Movie', name: f.title, ...(f.year ? { datePublished: String(f.year) } : {}), duration: `PT${f.minutes}M`, inLanguage: 'ko', url: `${SITE}${BASE}film/${f.id}/` },
}));
