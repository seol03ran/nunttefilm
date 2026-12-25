import { load, save, secText, rowsFor, cmFor, toast, BASE } from './core.js';
const box = document.querySelector('#speed'); const s = load(); let gauge = s.gauge, sec = s.sec;
const clamp = (v, a, b) => Math.min(b, Math.max(a, Math.round(Number(v) || a)));
const show = (html) => { box.innerHTML = html; const h = box.querySelector('h1'); h.tabIndex = -1; h.focus({ preventScroll: true }); scrollTo(0, 0); };
function step1() {
  show(`<h1>10cm를 뜨면 몇 단이에요?</h1><p class="lead">뜨던 편물에 자를 대고 세어 보세요. 모르면 20단으로 두어도 돼요.</p>
  <div class="grow"><div class="stepper"><button type="button" data-d="-1" aria-label="한 단 줄이기">−</button><label><input id="g" type="number" inputmode="numeric" min="4" max="80" value="${gauge}" aria-label="10cm당 단수">단</label><button type="button" data-d="1" aria-label="한 단 늘리기">+</button></div></div>
  <button type="button" class="btn" id="next">다음</button>`);
  const g = box.querySelector('#g'); box.querySelectorAll('[data-d]').forEach((b) => { b.onclick = () => { g.value = clamp(Number(g.value) + Number(b.dataset.d), 4, 80); }; });
  box.querySelector('#next').onclick = () => { gauge = clamp(g.value, 4, 80); step2(); };
}
function step2() {
  let t = [];
  show(`<h1>세 단만 떠 볼까요?</h1><p class="lead">첫 코를 뜨기 시작할 때 한 번, 그다음부터 한 단이 끝날 때마다 눌러 주세요.</p>
  <div class="grow"><button type="button" class="tap" id="tap">뜨기 시작<small>누르면 시간을 재요</small></button></div>
  <div class="links"><button type="button" id="hand">직접 넣을래요</button><button type="button" id="back">이전</button></div>`);
  const b = box.querySelector('#tap');
  b.onclick = () => {
    const now = performance.now(); if (t.length && now - t.at(-1) < 2000) { toast('너무 빨리 눌렸어요. 한 단을 다 뜬 뒤 눌러 주세요.'); return; }
    t.push(now); const n = t.length - 1; if (n < 3) { b.innerHTML = `${n + 1}번째 단을 떴어요<small>${n ? `방금 ${secText((t[n] - t[n - 1]) / 1000)} 걸렸어요` : '한 단이 끝나면 누르세요'}</small>`; return; }
    const d = [1, 2, 3].map((i) => (t[i] - t[i - 1]) / 1000).sort((a, c) => a - c); sec = clamp(d[1], 5, 1800); done();
  };
  box.querySelector('#hand').onclick = hand; box.querySelector('#back').onclick = step1;
}
function hand() {
  show(`<h1>한 단 뜨는 데 얼마나 걸려요?</h1><div class="grow"><div class="time"><input id="m" type="number" inputmode="numeric" min="0" max="30" value="${Math.floor(sec / 60)}" aria-label="분">분 <input id="s" type="number" inputmode="numeric" min="0" max="59" value="${sec % 60}" aria-label="초">초</div></div><button type="button" class="btn" id="ok">다음</button><div class="links"><button type="button" id="back">눌러서 잴래요</button></div>`);
  box.querySelector('#ok').onclick = () => { const v = Number(box.querySelector('#m').value) * 60 + Number(box.querySelector('#s').value); if (!(v >= 5 && v <= 1800)) { toast('5초에서 30분 사이로 넣어 주세요.'); return; } sec = Math.round(v); done(); };
  box.querySelector('#back').onclick = step2;
}
function done() {
  const ok = save({ sec, gauge, measured: true }); const cm = Math.round(cmFor(rowsFor(120)));
  show(`<h1>한 단에 ${secText(sec)} 걸려요</h1><p class="lead">이 속도면 두 시간짜리 영화 한 편에 약 ${cm}cm를 떠요.</p><div class="grow"><p class="num">${cm}<small>cm</small></p></div>${ok ? '' : '<p class="note">이 브라우저에는 저장할 수 없어서, 창을 닫으면 속도가 사라져요.</p>'}<a class="btn" href="${BASE}">이 속도로 영화 고르기</a><div class="links"><button type="button" id="again">다시 재기</button></div>`);
  box.querySelector('#again').onclick = step2;
}
step1();
