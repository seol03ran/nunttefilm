// 묶음 화면(/set/): 길이 고르기, 본 영화 빼기, 뜨던 목도리에 잇기, 이 순서로 뜨기
import { load, save, rowsFor, cmFor, secText, animate, drawScarf, onResize, toast, esc, BASE } from './core.js';
import { GOAL, YARNS, makeSets, setRow, pieces, yarn } from './shared.js';

const $ = (q) => document.querySelector(q), s = load(), wide = matchMedia('(min-width:960px)');
const data = JSON.parse($('#ko').textContent);
const films = data.films.map(([id, title, minutes, ais, tags]) => ({ id, title, minutes, ais, tags: tags.split(' ') }));
// 이 사이트로 보며 뜬 영화와 '빼기'를 누른 영화는 빼고 고릅니다
let cut = new Set([...(s.cut ?? []), ...s.scarf.map((x) => x.film)]);
let goal = [120, 160, 200].includes(s.goal) ? s.goal : GOAL, key = decodeURIComponent(location.hash.slice(1)), sets = [], now = null;

// 뜨던 목도리가 있으면 그 길이를 빼고, 남은 만큼만 고릅니다
const made = s.scarf.reduce((a, x) => a + x.cm, 0);
const some = () => made > 0 && made < goal * 0.9;
const have = () => (some() && $('#join').checked ? made : 0);
const from = () => (have() ? YARNS.findIndex(([, c]) => c === s.scarf.at(-1).color) + 1 : 0); // 앞 줄무늬 다음 색부터

const segs = () => [...(have() ? s.scarf : []), ...now.films.map((f, i) => { const rows = rowsFor(f.minutes); return { rows, cm: cmFor(rows), color: yarn(from() + i) }; })];
const opt = () => ({ vertical: wide.matches, minCm: goal });
const redraw = () => { if (now) { cancelAnimationFrame($('#scarf')._raf); drawScarf($('#scarf'), segs(), opt()); } };

function choose(k, anim = true) {
  now = sets.find((x) => x.key === k) ?? sets[0] ?? null;
  $('.cta').hidden = !now;
  if (!now) { const c = $('#scarf'); cancelAnimationFrame(c._raf); c.getContext('2d').clearRect(0, 0, c.width, c.height); return; }
  key = now.key;
  for (const li of $('#sets').children) { const on = li.dataset.key === key; li.classList.toggle('on', on); li.querySelector('.pick').setAttribute('aria-pressed', on); }
  const cm = Math.round(have() + now.cm);
  $('[data-count]').textContent = `영화 ${pieces(now.films.length)}`;
  $('[data-title]').textContent = now.short; $('[data-cm-now]').textContent = cm;
  $('#go').href = `${BASE}knit/?film=${now.films[0].id}`;
  $('#scarf').setAttribute('aria-label', `${now.name} 보고 나면 약 ${cm}cm가 되는 목도리`);
  if (anim) animate($('#scarf'), segs(), opt(), have() ? s.scarf.reduce((a, x) => a + x.rows, 0) : 0); else redraw();
}
function render(anim) {
  $('.join').hidden = !some(); $('.join span').textContent = `지금까지 뜬 ${Math.round(made)}cm에 이어서 뜨기`;
  sets = makeSets(data.groups, films.filter((f) => !cut.has(f.id)), s, goal, have());
  $('#sets').innerHTML = sets.map((x) => setRow(x, { base: BASE, cut: true, from: from() })).join('') || '<li class="empty">이 길이와 속도에 맞는 묶음이 없어요. 목도리 길이를 바꿔 보세요.</li>';
  const out = films.filter((f) => cut.has(f.id));
  $('#cut').hidden = !out.length;
  $('#cut').innerHTML = out.length ? `<span>빼고 고른 영화: ${out.map((f) => esc(f.title)).join(', ')}</span><button type="button">다시 넣기</button>` : '';
  choose(key, anim);
}

$('#sets').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cut]'), li = e.target.closest('.film');
  if (b) {
    const f = films.find((x) => x.id === b.dataset.cut);
    cut.add(f.id); s.cut = [...cut]; save({ cut: s.cut }); render(true); toast(`${f.title} 빼고 다시 골랐어요.`);
    $('#sets .on .pick')?.focus({ preventScroll: true });
  } else if (li && !e.target.closest('a')) {
    const y = li.getBoundingClientRect().top; choose(li.dataset.key); scrollBy(0, li.getBoundingClientRect().top - y);
    history.replaceState(null, '', key ? `#${key}` : location.pathname);
  }
});
$('#cut').addEventListener('click', (e) => { if (e.target.closest('button')) { cut = new Set(); s.cut = []; save({ cut: [] }); render(true); } });
$('#join').addEventListener('change', () => render(true));
for (const r of document.querySelectorAll('[name=goal]')) { r.checked = Number(r.value) === goal; r.addEventListener('change', () => { goal = Number(r.value); s.goal = goal; save({ goal }); render(true); }); }
$('#go').addEventListener('click', () => save({ plan: { films: now.films.map((f, i) => [f.id, f.title, yarn(from() + i)]), at: 0 } }));
if (s.measured) { $('[data-speed]').textContent = `내 속도 · 한 단 ${secText(s.sec)}`; $('.speed b').textContent = '다시 재기'; }
render(true); onResize(redraw); wide.addEventListener('change', redraw);
addEventListener('hashchange', () => choose(decodeURIComponent(location.hash.slice(1))));
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
