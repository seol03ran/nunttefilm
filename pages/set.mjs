// 목도리 하나를 끝내는 영화 묶음(/set/). 고르는 계산은 브라우저와 같이 씁니다(src/shared.js의 bundle).
import { NAME, BASE, GC, esc } from '../lib/text.mjs';
import { WEEK, STALE, CATS, list } from '../lib/data.mjs';
import { GOAL, groupName, makeSets, setRow, yarn, rowsFor, cmFor, dur, pieces } from '../src/shared.js';
import { foot } from './layout.mjs';

const films = list.filter((f) => f.kind === 'ko').map((f) => ({ id: f.id, title: f.title, minutes: f.minutes, ais: f.ais.size, tags: [...f.tags] }));
const groups = [['', '전체'], ...CATS.map((c) => [c.key, groupName(c.key, c.label)])];
export const sets = makeSets(groups, films);
export const everyone = films.filter((f) => f.ais === 6);
const first = sets[0], names = first.films.map((f) => f.title).join(', ');
// 브라우저가 내 속도와 길이로 다시 고를 때 쓰는 목록: [번호, 제목, 분, 추천한 AI 수, 분류]
const data = JSON.stringify({ groups, films: films.map((f) => [f.id, f.title, f.minutes, f.ais, f.tags.join(' ')]) }).replace(/</g, '\\u003c');

export const setPage = {
  path: 'set/', cls: 'home', js: 'set.js', og: 'set',
  title: `영화 ${pieces(first.films.length)}으로 목도리 하나 뜨기 | ${NAME}`,
  desc: `${first.name}(${names})을 이어 보면 ${dur(first.minutes)} 동안 목도리가 약 ${Math.round(first.cm)}cm 자라요. 로맨스, 가족, 공포 묶음도 있어요.`,
  share: { title: `영화 ${pieces(first.films.length)}이면 목도리 하나`, say: names.length > 22 ? `${first.name}으로 약 ` : `${names} 보면서 약 `, num: `${Math.round(first.cm)}cm`, span: GOAL, strips: first.films.map((f, i) => [cmFor(rowsFor(f.minutes)), yarn(i)]) },
  body: `<div class="split">
<section class="left">
<h1><span data-count>영화 ${pieces(first.films.length)}</span>이면<br>목도리 하나를 다 떠요</h1>
<p class="lead">추천한 AI가 많은 영화부터 골라 길이를 맞췄어요. 묶음을 누르면 목도리가 이어져요.</p>
<p class="src">AI 6곳의 답: <a href="${GC}">GenRank.com 영화</a>, ${WEEK}${STALE && `<b>${STALE}</b>`}</p>
<label class="sw join" hidden><input type="checkbox" id="join" checked><span></span></label>
<ol class="films" id="sets">${sets.map((x, i) => setRow(x, { on: i === 0, base: BASE })).join('')}</ol>
<p class="cut" id="cut" hidden></p>
<section class="fact"><h2>묶음을 고르는 방법</h2>
<p>한국어 대사 영화 ${films.length}편 중 AI 6곳이 모두 추천한 건 <b>${everyone.length}편뿐</b>이에요: ${everyone.map((f) => esc(f.title)).join(', ')}. 추천한 AI가 많은 영화부터 한 편씩 넣어 보면서, 상영 시간을 더한 길이가 목도리에 맞는 첫 묶음을 골라요. 상영 시간은 자료마다 몇 분씩 달라서 길이는 어림이에요. 관람 등급은 표시하지 않으니 보기 전에 확인해 주세요.</p></section>
${foot}
</section>
<section class="stage" aria-label="목도리 미리보기">
<div class="hang"><canvas id="scarf" role="img" aria-label="${first.name} 보는 동안 뜨는 목도리 약 ${Math.round(first.cm)}cm"></canvas></div>
<div class="goals" role="radiogroup" aria-label="목도리 길이">${[120, 160, 200].map((g) => `<label><input type="radio" name="goal" value="${g}"${g === GOAL ? ' checked' : ''}><span>${g}cm</span></label>`).join('')}</div>
<a class="speed" href="${BASE}speed/"><span data-speed>예시 속도 · 한 단 1분 30초</span><b>내 속도 재기</b></a>
</section>
</div>
<div class="cta"><p aria-live="polite"><span data-title>${first.short}</span> 보면 <b><span data-cm-now>${Math.round(first.cm)}</span>cm</b></p><a class="btn" id="go" href="${BASE}knit/?film=${first.films[0].id}">이 순서로 뜨기</a></div>
<script type="application/json" id="ko">${data}</script>`,
};
