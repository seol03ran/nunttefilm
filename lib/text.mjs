// 여러 화면이 같이 쓰는 이름, 주소, 숫자 표기
export const NAME = '눈 떼도 되는 영화';
export const SITE = (process.env.SITE_URL ?? '').replace(/\/$/, '');
export const BASE = process.env.BASE_PATH ?? '/';

const CHAR = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => CHAR[c]);
export const clean = (n) => n.replace(/[〈〉《》]/g, '').trim();

// 예시 속도: 한 단 1분 30초, 10cm에 20단
export const EX = { sec: 90, gauge: 20 };
export const cm = (min) => Math.round((min * 60) / EX.sec / EX.gauge * 10);
export const dur = (m) => `${Math.floor(m / 60) ? Math.floor(m / 60) + '시간 ' : ''}${m % 60 ? (m % 60) + '분' : ''}`.trim();
export const KIND = { ko: '한국어 대사', mix: '가끔 자막', sub: '자막 필요' };

// 자료가 나온 GenRank.com 주소: 영화 분류, 질문, 영화
export const GC = 'https://www.genrank.com/ko-kr/c/content-film';
export const gq = (slug) => `https://www.genrank.com/ko-kr/q/${encodeURIComponent(slug)}`;
export const ge = (slug) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
// 저스트워치 검색
export const watch = (t) => `https://www.justwatch.com/kr/%EA%B2%80%EC%83%89?q=${encodeURIComponent(t)}`;
