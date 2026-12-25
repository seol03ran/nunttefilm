// 화면(pages/)이 같이 쓰는 이름과 주소. 계산은 브라우저와 같은 것(src/shared.js)을 씁니다
import { rowsFor, cmFor } from '../src/shared.js';
export { esc, dur } from '../src/shared.js';

export const NAME = '눈 떼도 되는 영화';
export const SITE = (process.env.SITE_URL ?? '').replace(/\/$/, '');
export const BASE = process.env.BASE_PATH ?? '/';
export const clean = (n) => n.replace(/[〈〉《》]/g, '').trim();
export const cm = (min) => Math.round(cmFor(rowsFor(min)));
export const KIND = { ko: '한국어 대사', mix: '가끔 자막', sub: '자막 필요' };

// 자료가 나온 GenRank.com 주소: 영화 분류, 질문, 영화
export const GC = 'https://www.genrank.com/ko-kr/c/content-film';
export const gq = (slug) => `https://www.genrank.com/ko-kr/q/${encodeURIComponent(slug)}`;
export const ge = (slug) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
// 저스트워치 검색
export const watch = (t) => `https://www.justwatch.com/kr/%EA%B2%80%EC%83%89?q=${encodeURIComponent(t)}`;
