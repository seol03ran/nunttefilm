// 화면을 만들 때(Node, pages/)와 브라우저(src/)가 같이 쓰는 계산입니다. 그래서 첫 HTML의 숫자와 눌러서 나온 숫자가 같습니다.
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const YARNS = [['토마토', '#d6473a'], ['겨자', '#dba11f'], ['이끼', '#5b8050'], ['바다', '#2d73b8'], ['오트밀', '#cdb891'], ['먹', '#4a505a']];
export const yarn = (i) => YARNS[i % YARNS.length][1];

// 상영 시간 → 단수 → 길이. 예시 속도는 한 단 1분 30초, 10cm에 20단
export const SPEED = { sec: 90, gauge: 20 };
export const rowsFor = (min, { sec } = SPEED) => Math.max(1, Math.round((min * 60) / sec));
export const cmFor = (rows, { gauge } = SPEED) => (rows / gauge) * 10;
export const minutesFor = (cm, { sec, gauge } = SPEED) => ((cm / 10) * gauge * sec) / 60;
export const dur = (m) => `${Math.floor(m / 60) ? Math.floor(m / 60) + '시간 ' : ''}${m % 60 ? (m % 60) + '분' : ''}`.trim();
const COUNT = ['', '한 ', '두 ', '세 ', '네 ', '다섯 ', '여섯 ', '일곱 ', '여덟 ', '아홉 ', '열 '];
export const pieces = (n) => `${COUNT[n] ?? n}편`; // 네 편, 12편

// 목도리 길이에 맞는 영화 묶음을 고릅니다. films는 추천한 AI가 많은 순서입니다.
// 앞에서부터 한 편씩 후보에 넣으면서 상영 시간의 합이 목표에 1% 안으로 맞으면 멈춥니다. 끝까지 없으면 가장 가까운 합을 씁니다.
export function bundle(films, goal) {
  const max = Math.round(goal * 1.2);
  const by = new Array(max + 1).fill(-1); // by[m]: 합을 m분으로 만든 마지막 영화의 순서
  let sum = 0;
  for (let i = 0; i < films.length && !(sum && Math.abs(sum - goal) <= goal * 0.01); i++) {
    const w = films[i].minutes;
    for (let m = max; m >= w; m--) {
      if (by[m] >= 0 || (m > w && by[m - w] < 0)) continue;
      by[m] = i;
      if (!sum || Math.abs(m - goal) < Math.abs(sum - goal)) sum = m;
    }
  }
  const set = [];
  for (let m = sum; m > 0; m -= set[0].minutes) set.unshift(films[by[m]]);
  return set;
}

// 종류마다 묶음 하나. 이미 뜬 길이(made)가 있으면 남은 길이에 맞춥니다. 목도리 길이의 10% 넘게 벗어나면 그 종류는 뺍니다
export const GOAL = 160;
export const groupName = (key, label) => (key === 'new' ? `${label} 나온` : label); // 이번 주 처음 나온, 로맨스
export function makeSets(groups, films, speed = SPEED, goal = GOAL, made = 0) {
  return groups.map(([key, label]) => {
    const set = bundle(key ? films.filter((f) => f.tags.includes(key)) : films, minutesFor(goal - made, speed));
    const name = key ? label : set.length && set.every((f) => f.ais === 6) ? 'AI 6곳이 모두 추천한' : 'AI가 많이 추천한';
    return {
      key, films: set, name: `${name} ${pieces(set.length)}`, short: `${key ? label : '영화'} ${pieces(set.length)}`,
      minutes: set.reduce((a, f) => a + f.minutes, 0),
      cm: cmFor(set.reduce((a, f) => a + rowsFor(f.minutes, speed), 0), speed),
    };
  }).filter((x) => x.films.length && Math.abs(made + x.cm - goal) <= goal * 0.1);
}

// 묶음 한 줄. 고른 묶음(on)은 영화가 한 편씩 펼쳐지고, 브라우저에서는 본 영화를 뺄 수 있습니다(cut). from은 첫 영화의 실 색 순서
export const setRow = (x, { on = false, base = '/', cut = false, from = 0 } = {}) => `<li class="film${on ? ' on' : ''}" data-key="${x.key}">
<button type="button" class="pick" aria-pressed="${on}"><span class="t">${x.name}</span><span class="m">${dur(x.minutes)}<span class="names"> · ${x.films.map((f) => esc(f.title)).join(', ')}</span></span></button>
<span class="len"><b>${Math.round(x.cm)}</b>cm</span>
<ol class="parts">${x.films.map((f, i) => `<li style="--c:${yarn(from + i)}"><a href="${base}film/${f.id}/">${esc(f.title)}</a><span>${dur(f.minutes)}</span>${cut ? `<button type="button" data-cut="${f.id}" aria-label="${esc(f.title)} 빼고 다시 고르기">빼기</button>` : ''}</li>`).join('')}</ol></li>`;

// 첫 화면과 분류 화면의 한 줄: "AI 6곳이 모두 추천한 네 편을 이어 보면 160cm 목도리 하나를 다 떠요."
export const setLine = (x, base = '/') => `${x.name}을 이어 보면 <b>${x.cm >= GOAL * 0.99 ? `${GOAL}cm 목도리 하나를 다` : `목도리 ${Math.round(x.cm)}cm를`} 떠요.</b> <a href="${base}set/${x.key && `#${x.key}`}">묶음 보기</a>`;
