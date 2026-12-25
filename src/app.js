import { load, save, rowsFor, cmFor, secText, animate, drawScarf, onResize, BASE } from './core.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const s = load();
for (const el of $$('[data-cm][data-min]')) el.textContent = Math.round(cmFor(rowsFor(el.dataset.min)));
if (s.measured && $('[data-speed-note]')) $('[data-speed-note]').innerHTML = `내 속도(한 단 ${secText(s.sec)}, 10cm에 ${s.gauge}단)로 계산했어요. <a href="${BASE}speed/">다시 재기</a>`;

const cv = $('#scarf');
if (cv) {
  // 첫 화면 HTML에는 앞 12편, AI 답 그림, 나머지 영화 순서로 들어 있습니다. 여기서 목록을 하나로 잇고 그림을 '더 보기' 아래로 보냅니다
  const rest = $('#rest'), ai = $('#ai');
  if (rest) { $('#films').append(...rest.children); rest.remove(); $('#more').after(ai); }
  $('.find a')?.addEventListener('click', (e) => { e.preventDefault(); ai.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); });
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
    for (const x of $$('.chips a')) x === a ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'); filter();
  });
  const old = $('[data-week]'), weeks = Math.floor((Date.now() - new Date(old.dataset.week)) / 6048e5); if (weeks >= 2) old.textContent = ` · ${weeks}주 전 자료예요`;
  $('#mix').addEventListener('change', (e) => { mix = e.target.checked; filter(); }); mix = $('#mix').checked;
  $('#more').addEventListener('click', () => { const i = items.filter((x) => !x.hidden).length; open = true; filter(); $('.pick', items.filter((x) => !x.hidden)[i])?.focus({ preventScroll: true }); });
  for (const r of $$('[name=yarn]')) { r.checked = r.value === s.color; r.addEventListener('change', () => { s.color = r.value; save({ color: r.value }); paint(false); }); }
  if (s.now?.rows) {
    const t = items.find((x) => x.dataset.id === s.now.film), a = document.createElement('a');
    a.className = 'resume'; a.href = `${BASE}knit/?film=${encodeURIComponent(s.now.film)}`; a.innerHTML = '<span></span><b>이어서 뜨기</b>';
    a.firstChild.textContent = `${t ? $('.t', t).textContent : '지난 영화'} ${s.now.rows}단까지 떴어요`; ($('.find') ?? $('.lead')).after(a);
  }
  filter(); if (rest && location.hash === '#ai') ai.scrollIntoView(); // 주소에 #ai를 붙여 들어왔을 때
  onResize(() => paint(false)); wide.addEventListener('change', () => paint(false));
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
}
