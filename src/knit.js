import { load, save, rowsFor, cmFor, secText, films, drawScarf, onResize, toast, esc, BASE } from './core.js';
import { pieces } from './shared.js';
const today = () => new Date().toLocaleDateString('sv-SE'); // 내 시간대 기준 2026-12-26
const box = document.querySelector('#knit'); const s = load(); const $ = (q) => box.querySelector(q);
let lock = null; const wake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* 지원하지 않으면 그냥 둡니다 */ } };
document.addEventListener('visibilitychange', () => { if (!document.hidden && lock) wake(); });
const fail = (h, p) => { box.innerHTML = `<h1>${h}</h1><p class="lead">${p}</p><div class="grow"></div><a class="btn" href="${BASE}">영화 고르러 가기</a>`; };
box.innerHTML = '<p class="sub">영화 정보를 불러오고 있어요.</p>';
try {
  const all = await films(); const id = new URLSearchParams(location.search).get('film') || s.now?.film; const f = all[id];
  if (!f) fail('어떤 영화를 볼지 아직 안 골랐어요', '영화를 고르면 끝날 때까지 몇 단을 뜰지 알려 드려요.');
  else start(id, f, all);
} catch { box.innerHTML = '<h1>영화 정보를 불러오지 못했어요</h1><p class="lead">인터넷 연결을 확인하고 다시 눌러 주세요.</p><div class="grow"></div><button type="button" class="btn">다시 불러오기</button>'; $('button').onclick = () => location.reload(); }

function start(id, [title, min, , slug], all) {
  const src = document.querySelector('.foot a'); if (src && slug) { src.href = `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`; src.textContent = `GenRank.com ${title}`; }
  const goal = rowsFor(min); const now = s.now?.film === id ? s.now : { film: id, rows: 0, t: [] };
  // 묶음(/set/)을 뜨는 중이면 몇 번째 영화인지 적고, 영화마다 실 색을 바꿉니다
  const plan = s.plan, step = plan ? plan.films.findIndex(([x]) => x === id) : -1;
  if (step >= 0 && !now.rows) { s.color = plan.films[step][2]; save({ color: s.color }); }
  box.innerHTML = `${step >= 0 ? `<p class="eyebrow">목도리 하나 · ${pieces(plan.films.length)} 중 ${step + 1}번째</p>` : ''}<h1>${esc(title)}</h1><p class="lead">끝날 때까지 약 ${goal}단, ${Math.round(cmFor(goal))}cm를 떠요.</p>
  <div class="grow"><canvas id="c" role="img" aria-label="지금까지 뜬 목도리"></canvas><p class="num" aria-live="polite"><span id="n"></span><small> / ${goal}단</small></p><p class="center sub" id="len"></p></div>
  <button type="button" class="tap" id="tap">한 단 떴어요<small>스페이스 바로도 셀 수 있어요</small></button>
  <div class="links"><button type="button" id="minus">한 단 빼기</button><button type="button" id="end">영화 끝났어요</button></div>`;
  if (!now.rows) $('.lead').insertAdjacentHTML('beforeend', `<br><a href="https://www.justwatch.com/kr/%EA%B2%80%EC%83%89?q=${encodeURIComponent(title)}" target="_blank" rel="noopener">볼 수 있는 곳 찾기</a>`);
  if (matchMedia('(pointer:coarse)').matches) $('#tap small').textContent = '한 단이 끝날 때마다 누르세요';
  const draw = () => drawScarf($('#c'), now.rows ? [{ rows: now.rows, cm: cmFor(now.rows), color: s.color }] : [], { minCm: Math.max(10, Math.ceil(cmFor(goal) / 10) * 10), needle: now.rows > 0 });
  const paint = () => { $('#n').textContent = now.rows; $('#len').textContent = now.rows ? `지금 ${cmFor(now.rows).toFixed(1).replace('.0', '')}cm예요` : '영화를 틀고 첫 단을 시작하세요'; $('#minus').disabled = !now.rows; draw(); };
  const keep = () => save({ now: { ...now, t: now.t.slice(-400) } });
  $('#tap').onclick = () => { keepOld(id, all); now.rows++; now.t.push(Date.now()); navigator.vibrate?.(12); if (now.rows === 1) { wake(); if (step < 0) save({ plan: null }); } keep(); paint(); if (now.rows === goal) toast('계산한 단수를 다 떴어요. 영화가 남았으면 계속 떠도 돼요.'); };
  $('#minus').onclick = () => { if (now.rows) { now.rows--; now.t.pop(); keep(); paint(); } };
  $('#end').onclick = () => finish(title, now, step < 0 ? null : plan, step);
  paint(); onResize(draw); $('#tap').focus({ preventScroll: true });
}
// 다른 영화를 뜨던 중이었다면 그때까지 뜬 만큼을 줄무늬로 남기고 새 영화를 시작합니다.
function keepOld(id, all) {
  const o = load().now; if (!o?.rows || o.film === id) return;
  const title = all[o.film]?.[0] ?? '지난 영화';
  save({ scarf: [...load().scarf, { film: o.film, title, rows: o.rows, cm: cmFor(o.rows), color: load().color, at: today() }], now: null });
  toast(`${title} 보며 뜬 ${o.rows}단은 내 목도리에 넣었어요.`);
}
function finish(title, now, plan, step) {
  if (!now.rows) { toast('아직 뜬 단이 없어요.'); return; }
  const cm = cmFor(now.rows); const d = now.t.slice(1).map((x, i) => (x - now.t[i]) / 1000).filter((x) => x >= 5 && x <= 900).sort((a, b) => a - b); const med = d.length >= 5 ? Math.round(d[Math.floor(d.length / 2)]) : null;
  const next = plan?.films[step + 1];
  const ok = save({ scarf: [...load().scarf, { film: now.film, title, rows: now.rows, cm, color: s.color, at: today() }], now: null, ...(plan && { plan: next ? { ...plan, at: step + 1 } : null }) }); lock?.release?.(); lock = null;
  // 묶음에서 지금까지 뜬 줄무늬. 저장이 막힌 브라우저에서도 이 화면에는 보입니다
  const done = plan ? plan.films.slice(0, step + 1).map(([x]) => load().scarf.filter((r) => r.film === x).pop()).filter(Boolean) : [{ rows: now.rows, cm, color: s.color }];
  const all = Math.round(done.reduce((a, x) => a + x.cm, 0));
  box.innerHTML = `<h1>${plan && !next ? '목도리 하나를 다 떴어요' : `${Math.round(cm)}cm를 이었어요`}</h1><p class="lead">${plan ? `${pieces(plan.films.length)} 중 ${pieces(step + 1)}을 보며 ${all}cm를 떴어요.` : `${esc(title)}만큼 목도리가 길어졌어요.`}</p><div class="grow"><canvas id="c" role="img" aria-label="${all}cm 뜬 목도리"></canvas></div>${ok ? '' : '<p class="note">이 브라우저에는 저장할 수 없어서, 창을 닫으면 사라져요.</p>'}
  ${med && Math.abs(med - s.sec) > 3 ? `<p class="center">오늘은 한 단에 ${secText(med)} 걸렸어요.</p><button type="button" class="btn quiet" id="use" style="margin:12px 0">다음부터 이 속도로 계산하기</button>` : ''}${next ? `<p class="center">다음 영화: <b>${esc(next[1])}</b></p><a class="btn wide" href="${BASE}knit/?film=${encodeURIComponent(next[0])}">다음 영화로 뜨기</a><div class="links"><a href="${BASE}scarf/">내 목도리 보기</a></div>` : `<a class="btn" href="${BASE}scarf/">내 목도리 보기</a>`}`;
  drawScarf($('#c'), done);
  if ($('#use')) $('#use').onclick = (e) => { save({ sec: med, measured: true }); e.target.disabled = true; e.target.textContent = '바꿨어요'; };
}
