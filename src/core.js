// 저장, 목도리 그리기. 계산은 shared.js에 있고, 여기서는 저장해 둔 내 속도를 넣어 씁니다
import { rowsFor as rows, cmFor as length } from './shared.js';
export { esc } from './shared.js';
export const BASE = document.body.dataset.base || '/';
const KEY = 'knit.v1';
const init = { sec: 90, gauge: 20, measured: false, color: '#d6473a', scarf: [], now: null, plan: null };
let mem = null;
export function load() {
  if (mem) return mem;
  try { mem = { ...init, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { mem = { ...init }; }
  if (!(mem.sec >= 5 && mem.sec <= 1800)) mem.sec = init.sec;
  if (!(mem.gauge >= 4 && mem.gauge <= 80)) mem.gauge = init.gauge;
  if (!Array.isArray(mem.scarf)) mem.scarf = [];
  if (!Array.isArray(mem.plan?.films) || !mem.plan.films[mem.plan.at]) mem.plan = null; // 이어 뜨는 묶음: { films: [[번호, 제목, 실 색]], at: 다음 순서 }
  return mem;
}
export function save(patch) {
  mem = { ...load(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(mem)); return true; } catch { return false; }
}
export const rowsFor = (min) => rows(min, load());
export const cmFor = (n) => length(n, load());
export const secText = (sec) => { const r = Math.round(sec); return `${r >= 60 ? Math.floor(r / 60) + '분 ' : ''}${r % 60 ? (r % 60) + '초' : ''}`.trim(); };
let tt; export function toast(m) { const t = document.querySelector('.toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2600); }
export async function films() {
  const r = await fetch(`${BASE}films.json`); if (!r.ok) throw new Error(r.status); return r.json();
}

const mix = (hex, to, k) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const a = p(hex), b = p(to); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join()})`; };
// 실 굵기가 조금씩 다른 느낌. 무늬가 뭉치지 않게 섞되 다시 그려도 같은 자리에 같은 색이 나옵니다.
const toneAt = (i, j) => { let h = Math.imul(i + 1, 374761393) ^ Math.imul(j + 1, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) % 3; };
const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

// segs: [{rows, cm, color}] 뜬 순서. shown: 보여 줄 전체 단수(움직임용). 한 단을 한 줄로 그리되, 너무 가늘면 몇 단씩 묶습니다.
export function drawScarf(cv, segs, { vertical = false, shown = Infinity, minCm = 60, ruler = true, needle = true } = {}) {
  const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const total = segs.reduce((a, s) => a + s.cm, 0);
  const L = vertical ? h : w, B = vertical ? w : h, pad = vertical ? 6 : 20, tail = needle ? 34 : 8;
  const span = Math.max(minCm, Math.ceil(total / 10) * 10);
  const px = (L - pad - tail) / span; // 1cm
  const wide = vertical ? Math.min(210, B * 0.5) : Math.min(72, B - (ruler ? 38 : 8));
  const off = vertical ? (B - wide) / 2 + (ruler ? 16 : 0) : 8;
  if (vertical) c.setTransform(0, dpr, dpr, 0, 0, 0); // 가로로 그린 뒤 세로로 뒤집기
  // 자
  if (ruler) {
    c.strokeStyle = css('--line'); c.fillStyle = css('--sub'); c.lineWidth = 1; c.font = '500 12px Pretendard,sans-serif';
    const rp = vertical ? off - 14 : off + wide + 8; const dir = vertical ? -1 : 1;
    const step = span > 300 ? 100 : span > 120 ? 50 : span > 60 ? 20 : 10;
    for (let k = 0; k <= span; k += step / 10 >= 5 ? step / 5 : step / 10 >= 2 ? 5 : 1) {
      const x = pad + k * px, big = k % step === 0; c.beginPath(); c.moveTo(x, rp); c.lineTo(x, rp + dir * (big ? 9 : 4)); c.stroke();
      if (big) { c.save(); if (vertical) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(k + (k ? '' : 'cm'), rp - 13, Math.max(8, x)); } else { c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(k + (k ? '' : 'cm'), x, rp + 11); } c.restore(); }
    }
  }
  // 코
  let x = pad, left = shown; const legs = Math.max(6, Math.round(wide / 11)), sw = wide / legs; let last = segs.at(-1)?.color;
  for (const s of segs) {
    if (left <= 0) break;
    const r = Math.min(s.rows, left), len = (s.cm * px * r) / s.rows; left -= r; last = s.color;
    const each = (s.cm * px) / s.rows, group = Math.max(1, Math.ceil(5 / each)), n = Math.max(1, Math.round(r / group)), step = len / n;
    c.fillStyle = mix(s.color, '#000000', 0.42); c.fillRect(x, off, len, wide);
    c.lineCap = 'round'; c.lineWidth = Math.min(sw * 0.44, step * 0.72);
    for (let tone = 0; tone < 3; tone++) {
      c.strokeStyle = tone ? mix(s.color, tone === 1 ? '#ffffff' : '#000000', 0.055) : s.color; c.beginPath();
      for (let i = 0; i < n; i++) for (let j = 0; j < legs; j++) {
        if (toneAt(i, j) !== tone) continue;
        const x0 = x + i * step + step * 0.1, y = off + j * sw + sw / 2, d = sw * 0.27, l = step * 0.95;
        c.moveTo(x0, y - d * 1.25); c.lineTo(Math.min(x0 + l, x + len), y - d * 0.45); c.moveTo(x0, y + d * 1.25); c.lineTo(Math.min(x0 + l, x + len), y + d * 0.45);
      }
      c.stroke();
    }
    x += len;
  }
  // 바늘과 걸린 코
  if (needle) {
    const col = last || '#d6473a', nx = x + 5; c.lineCap = 'round';
    c.strokeStyle = css('--wood-d'); c.lineWidth = 8; c.beginPath(); c.moveTo(nx + 1, off - 5); c.lineTo(nx + 1, off + wide + 5); c.stroke();
    c.strokeStyle = css('--wood'); c.lineWidth = 5; c.beginPath(); c.moveTo(nx, off - 5); c.lineTo(nx, off + wide + 5); c.stroke();
    c.strokeStyle = col; c.lineWidth = Math.min(4, sw * 0.36);
    for (let j = 0; j < legs; j++) { const y = off + j * sw + sw / 2; c.beginPath(); c.moveTo(x - 2, y - sw * 0.2); c.quadraticCurveTo(nx + 9, y - sw * 0.3, nx + 4, y + sw * 0.16); c.stroke(); }
    c.lineWidth = 2; c.beginPath(); c.moveTo(nx + 4, off + wide * 0.92); c.bezierCurveTo(nx + 26, off + wide * 0.8, nx + 10, off + wide * 0.4, Math.min(L - 3, nx + 28), off + wide * 0.25); c.stroke();
  }
}
export function animate(cv, segs, opt = {}, from = 0) {
  cancelAnimationFrame(cv._raf); const total = segs.reduce((a, s) => a + s.rows, 0);
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || document.hidden) return drawScarf(cv, segs, opt);
  const t0 = performance.now(), ms = 650;
  const f = (t) => { const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3; drawScarf(cv, segs, { ...opt, shown: k < 1 ? Math.max(1, Math.round(from + (total - from) * e)) : Infinity }); if (k < 1) cv._raf = requestAnimationFrame(f); };
  cv._raf = requestAnimationFrame(f);
}
export function onResize(fn) { let r; addEventListener('resize', () => { cancelAnimationFrame(r); r = requestAnimationFrame(fn); }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', fn); document.fonts?.ready.then(fn); }
