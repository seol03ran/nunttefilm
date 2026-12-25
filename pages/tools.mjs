// 속도 재기, 단수 세기, 내 목도리, 계산 방법, 없는 주소. 앞의 셋은 내용을 src/ 의 브라우저 코드가 그립니다.
import { NAME, BASE, esc } from '../lib/text.mjs';
import { W, WEEK, FACT, PAST } from '../lib/data.mjs';
import { foot } from './layout.mjs';

export const speed = {
  path: 'speed/', cls: 'flow', js: 'speed.js', title: `내 뜨개 속도 재기 | ${NAME}`,
  desc: '세 단만 떠 보면 영화 한 편에 목도리가 얼마나 자라는지 내 속도로 계산해요.',
  body: '<div class="step" id="speed"></div><noscript>속도를 재려면 자바스크립트를 켜 주세요.</noscript>',
};
export const knit = {
  path: 'knit/', cls: 'flow', js: 'knit.js', title: `단수 세기 | ${NAME}`,
  desc: '한 단 뜰 때마다 누르면 목도리가 한 단씩 자라요.',
  body: `<div class="step" id="knit"></div><noscript>단수를 세려면 자바스크립트를 켜 주세요.</noscript>${foot}`,
};
export const scarf = {
  path: 'scarf/', js: 'scarf.js', title: `내 목도리 | ${NAME}`,
  desc: '본 영화마다 줄무늬가 하나씩 늘어나는 목도리예요.',
  body: `<div class="read" id="mine"></div><noscript>목도리를 보려면 자바스크립트를 켜 주세요.</noscript><div class="read end">${foot}</div>`,
};

const AI = [...new Set(W.questions.flatMap((q) => q.answers.map((a) => a.ai)))];
const fresh = `<h2>이번 주 처음 나온 영화</h2><p>같은 질문 ${W.questions.length}개의 최근 ${PAST + 1}주 기록에서, 앞의 ${PAST}주 동안 AI 6곳 어디에도 없다가 이번 주 답에 나온 영화예요. 이름이 비슷한 항목이 전에 있었으면 처음으로 치지 않았어요. 새로 개봉했다는 뜻은 아니에요.</p>
`;
export const about = {
  path: 'about/', title: `계산 방법 | ${NAME}`, desc: '영화를 고른 기준과 목도리 길이 계산식이에요.',
  body: `<article class="read"><h1>계산 방법</h1>
<h2>영화 고르기</h2><p>GenRank.com이 ${WEEK}에 AI 6곳(${AI.map(esc).join(', ')})에 영화 질문 ${W.questions.length}개를 물었어요. 답에 나온 이름을 위키데이터와 한국어 위키백과에 대조해 원어가 한국어인 영화를 골랐어요. 두 곳에 없는 「수라」, 「아기상어 크리스마스 스페셜」, 「길 위의 뭉치」는 한국영상자료원과 기사에서 확인했어요.</p>
${PAST > 0 ? fresh : ''}<h2>목도리 길이</h2><p>상영 시간 ÷ 한 단 뜨는 시간 = 뜰 수 있는 단수, 단수 ÷ 10cm당 단수 × 10 = 길이예요. 쉬는 시간은 넣지 않아서 실제로는 조금 짧을 수 있어요.</p>
<h2>한국어 영화가 없는 답 세기</h2><p>질문에 나라나 지역이 들어 있지 않은 ${FACT.q}개만 봤어요. 제작 국가를 확인하지 못한 이름이 있는 답은 빼지 않고 '한국어 영화가 있을 수 있는 답'으로 쳤기 때문에 ${FACT.none}개는 최소치예요. 제목이 같은 외국 영화와 한국 영화가 함께 있는 이름도 같은 이유로 셌어요.</p>
<h2>확인하지 못한 것</h2><p>더빙판이 있는지, 지금 어디서 볼 수 있는지는 확인하지 않았어요. 관람 등급도 표시하지 않으니 보기 전에 확인해 주세요. 추천 순서는 AI가 많이 언급한 순서이고, 작품성이나 인기 순위가 아니에요.</p>${foot}</article>`,
};
export const missing = {
  path: '404.html', title: `페이지를 찾지 못했어요 | ${NAME}`, desc: '주소가 바뀌었거나 없는 페이지예요.',
  body: `<article class="read"><h1>페이지를 찾지 못했어요</h1><p class="big">주소가 바뀌었거나 이번 주 자료에서 빠진 영화예요.</p><a class="btn wide" href="${BASE}">영화 고르러 가기</a></article>`,
};
