import { load, save, rowsFor, cmFor, secText, animate, drawScarf, onResize, esc, BASE } from './core.js';
import { groupName, makeSets, setLine } from './shared.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const s = load();
for (const el of $$('[data-cm][data-min]')) el.textContent = Math.round(cmFor(rowsFor(el.dataset.min)));
if (s.measured && $('[data-speed-note]')) $('[data-speed-note]').innerHTML = `내 속도(한 단 ${secText(s.sec)}, 10cm에 ${s.gauge}단)로 계산했어요. <a href="${BASE}speed/">다시 재기</a>`;

const cv = $('#scarf');
if (cv) {
  // 첫 화면 HTML에는 앞 12편, 근거, 나머지 영화 순서로 들어 있습니다. 여기서 목록을 하나로 잇고 근거를 '더 보기' 아래로 보냅니다
  const rest = $('#rest');
  if (rest) { $('#films').append(...rest.children); rest.remove(); $('#more').after($('#why')); }
  const wide = matchMedia('(min-width:960px)'); const items = $$('.film'); const LIMIT = 12;
  const fixed = document.body.dataset.tag; // 분류 화면에는 그 분류의 영화만 들어 있습니다
  let cur, tag = fixed ?? '', mix = false, open = false;
  const segs = () => { const rows = rowsFor(cur.dataset.min); return [...s.scarf, { rows, cm: cmFor(rows), color: s.color }]; };
  const opt = () => ({ vertical: wide.matches });
  const paint = (anim) => { const g = segs(); anim ? animate(cv, g, opt(), g.slice(0, -1).reduce((a, x) => a + x.rows, 0)) : (cancelAnimationFrame(cv._raf), drawScarf(cv, g, opt())); };
  const choose = (li, anim = true) => {
    const y = li.getBoundingClientRect().top;
    cur?.classList.remove('on'); cur && $('.pick', cur).setAttribute('aria-pressed', 'false');
    cur = li; li.classList.add('on'); $('.pick', li).setAttribute('aria-pressed', 'true');
    const n = Math.round(cmFor(rowsFor(li.dataset.min))), t = $('.t', li).textContent;
    $('[data-title]').textContent = t; $('[data-cm-now]').textContent = n; $('#go').href = `${BASE}knit/?film=${li.dataset.id}`;
    cv.setAttribute('aria-label', `${t} 보는 동안 뜨는 목도리 약 ${n}cm`); paint(anim);
    scrollBy(0, li.getBoundingClientRect().top - y); // 위에 펼쳐져 있던 줄이 접혀도 누른 영화는 제자리에 둡니다
  };
  const filter = () => {
    let k = 0; const more = $('#more');
    for (const li of items) { const ok = (!tag || li.dataset.tags.split(' ').includes(tag)) && (mix || li.dataset.kind === 'ko'); if (ok) k++; li.hidden = !ok || (!open && k > LIMIT); }
    $('[data-count]').textContent = k; more.hidden = open || k <= LIMIT; more.textContent = `${k - LIMIT}편 더 보기`;
    $('.empty')?.remove(); if (!k) $('#films').insertAdjacentHTML('afterend', '<p class="empty" style="order:6">이 종류에는 자막 없는 영화가 없어요. 가끔 자막 나오는 것도 켜 보세요.</p>');
    if (k && (!cur || cur.hidden)) choose(items.find((x) => !x.hidden));
  };
  for (const li of items) $('[data-cm]', li).textContent = Math.round(cmFor(rowsFor(li.dataset.min)));
  if (s.measured) { $('[data-speed]').textContent = `내 속도 · 한 단 ${secText(s.sec)}`; $('.speed b').textContent = '다시 재기'; }
  $('#films').addEventListener('click', (e) => { const li = e.target.closest('.film'); if (li) choose(li); });
  const chip = $('.chips [aria-current]'); if (fixed && chip) $('.chips').scrollLeft = chip.offsetLeft - 20;
  $('.chips').addEventListener('click', (e) => {
    const a = e.target.closest('a'); if (!a || fixed || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); tag = a.dataset.tag; open = false; history.replaceState(null, '', a.href); $('[data-news]').hidden = tag !== 'new';
    for (const x of $$('.chips a')) x === a ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'); filter(); tell(a.textContent);
  });
  const old = $('[data-week]'), weeks = Math.floor((Date.now() - new Date(old.dataset.week)) / 6048e5); if (weeks >= 2) old.textContent = ` · ${weeks}주 전 자료예요`;
  $('#mix').addEventListener('change', (e) => { mix = e.target.checked; filter(); }); mix = $('#mix').checked;
  $('#more').addEventListener('click', () => { const i = items.filter((x) => !x.hidden).length; open = true; filter(); $('.pick', items.filter((x) => !x.hidden)[i])?.focus({ preventScroll: true }); });
  for (const r of $$('[name=yarn]')) { r.checked = r.value === s.color; r.addEventListener('change', () => { s.color = r.value; save({ color: r.value }); paint(false); }); }
  // 목도리 하나를 끝내는 묶음 한 줄. 내 속도를 쟀거나 종류를 바꾸면 다시 고릅니다
  const find = $('.find'), films = items.filter((x) => x.dataset.kind === 'ko').map((x) => ({ title: $('.t', x).textContent, minutes: Number(x.dataset.min), ais: Number(x.dataset.ai), tags: x.dataset.tags.split(' ') }));
  const tell = (label) => { const [x] = makeSets([[tag, groupName(tag, label)]], films, s); find.hidden = !x; if (x) find.innerHTML = setLine(x, BASE); };
  if (s.measured && find) tell($('.chips [aria-current]').textContent);
  // 뜨던 영화가 있으면 그 단부터, 묶음을 뜨는 중이면 다음 영화부터 이어 갑니다
  const next = s.now?.rows ? [s.now.film] : s.plan?.films[s.plan.at];
  if (next) {
    const t = items.find((x) => x.dataset.id === next[0]), name = t ? $('.t', t).textContent : next[1] ?? '지난 영화';
    (find ?? $('.lead')).insertAdjacentHTML('afterend', `<a class="resume" href="${BASE}knit/?film=${encodeURIComponent(next[0])}"><span>${s.now?.rows ? `${esc(name)} ${s.now.rows}단까지 떴어요` : `다음 영화: ${esc(name)}`}</span><b>이어서 뜨기</b></a>`);
  }
  filter(); onResize(() => paint(false)); wide.addEventListener('change', () => paint(false));
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
}
