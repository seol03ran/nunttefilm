import { load, save, drawScarf, onResize, toast, esc, BASE } from './core.js';
import { pieces } from './shared.js';
const box = document.querySelector('#mine'); const s = load(); const $ = (q) => box.querySelector(q);
const count = () => new Set(s.scarf.map((x) => x.title)).size;
const total = () => Math.round(s.scarf.reduce((a, x) => a + x.cm, 0));
function render() {
  if (!s.scarf.length) { box.innerHTML = `<h1>아직 뜬 목도리가 없어요</h1><p class="big">영화 한 편을 보면서 뜨면 첫 줄무늬가 생겨요.</p><a class="btn wide" href="${BASE}">볼 영화 고르기</a><p class="links"><a href="${BASE}set/">목도리 하나를 끝내는 영화 묶음 보기</a></p>`; return; }
  const next = s.plan?.films[s.plan.at]; // 묶음을 뜨는 중이면 다음 영화
  box.innerHTML = `<h1>영화 ${count()}편으로 ${total()}cm를 떴어요</h1><p class="big">영화를 볼 때마다 줄무늬가 하나씩 늘어요.</p><div class="mine"><canvas id="c" style="height:120px" role="img" aria-label="줄무늬 ${s.scarf.length}개인 목도리 ${total()}cm"></canvas></div>
  <ul class="stripes">${s.scarf.map((x, i) => `<li style="--c:${/^#[0-9a-f]{6}$/i.test(x.color) ? x.color : '#d6473a'}"><i></i><div><b>${esc(x.title)}</b><span class="sub">${esc(x.at)} · ${x.rows}단 · ${Math.round(x.cm)}cm</span></div><button type="button" data-i="${i}" aria-label="${esc(x.title)} 줄무늬 풀기">풀기</button></li>`).reverse().join('')}</ul>
  ${next ? `<p class="center">다음 영화: <b>${esc(next[1])}</b> · 목도리 하나까지 ${pieces(s.plan.films.length - s.plan.at)}</p><a class="btn wide" href="${BASE}knit/?film=${encodeURIComponent(next[0])}">다음 영화로 뜨기</a><p class="links"><a href="${BASE}">다른 영화 고르기</a></p>` : `<a class="btn" href="${BASE}">다음 영화 고르기</a>`}<div class="two"><button type="button" class="btn quiet" id="img">그림으로 저장</button><button type="button" class="btn quiet" id="txt">글로 복사</button></div>`;
  draw();
  box.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { const i = Number(b.dataset.i), [x] = s.scarf.splice(i, 1); save({ scarf: s.scarf }); render(); toast(`${x.title} 줄무늬를 풀었어요.`); box.insertAdjacentHTML('beforeend', '<div class="links"><button type="button" id="undo">방금 푼 줄무늬 되돌리기</button></div>'); $('#undo').onclick = () => { s.scarf.splice(i, 0, x); save({ scarf: s.scarf }); render(); }; }; });
  $('#txt').onclick = async () => { const t = `영화 ${count()}편 보면서 목도리 ${total()}cm 떴어요.\n${s.scarf.map((x) => `${x.title} ${Math.round(x.cm)}cm`).join('\n')}\n출처: GenRank.com · 눈 떼도 되는 영화`; try { await navigator.clipboard.writeText(t); toast('복사했어요.'); } catch { toast('복사가 막혀 있어요. 브라우저 설정을 확인해 주세요.'); } };
  $('#img').onclick = saveImage;
}
const draw = () => { const c = $('#c'); if (c) drawScarf(c, s.scarf); };
async function saveImage() {
  await document.fonts?.ready; const W = 1080, H = 1350, o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
  const k = document.createElement('canvas'); k.style.cssText = 'position:fixed;left:-9999px;width:360px;height:900px'; document.body.append(k); drawScarf(k, s.scarf, { vertical: true, ruler: false }); g.drawImage(k, 0, 0, k.width, k.height, 40, 60, 480, 1200); k.remove();
  g.fillStyle = '#191f28'; g.font = '700 58px Pretendard,sans-serif'; g.fillText(`영화 ${count()}편으로`, 540, 150); g.fillText(`${total()}cm`, 540, 225);
  const list = s.scarf.slice(-14); g.font = '500 32px Pretendard,sans-serif'; list.forEach((x, i) => { const y = 320 + i * 60; g.fillStyle = x.color; g.fillRect(540, y - 27, 14, 34); g.fillStyle = '#191f28'; let t = x.title; while (g.measureText(t).width > 340 && t.length > 3) t = t.slice(0, -2) + '…'; g.fillText(t, 572, y); g.fillStyle = '#5c6672'; g.textAlign = 'right'; g.fillText(`${Math.round(x.cm)}cm`, 1030, y); g.textAlign = 'left'; });
  if (s.scarf.length > 14) { g.fillStyle = '#5c6672'; g.fillText(`그 전에 뜬 줄무늬 ${s.scarf.length - 14}개`, 572, 320 + 14 * 60); }
  g.fillStyle = '#5c6672'; g.font = '500 28px Pretendard,sans-serif'; g.fillText('눈 떼도 되는 영화 · 출처: GenRank.com', 540, 1290);
  o.toBlob((b) => { if (!b) { toast('그림을 만들지 못했어요. 다시 눌러 주세요.'); return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '내목도리.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/png');
}
render(); onResize(draw);
