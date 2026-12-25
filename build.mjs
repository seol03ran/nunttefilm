// data/ 의 자료로 정적 사이트를 dist/ 에 만듭니다. 외부 패키지는 쓰지 않습니다.
// lib/ 자료 읽기와 계산, pages/ 화면(HTML), design/ 모양과 글꼴, src/ 브라우저에서 도는 코드
import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { css, day } from './design/tokens.mjs';
import { NAME, SITE, BASE } from './lib/text.mjs';
import { pick, nKo, CATS, FACT } from './lib/data.mjs';
import { page, ogFiles } from './pages/layout.mjs';
import { home, categories } from './pages/home.mjs';
import { setPage, sets } from './pages/set.mjs';
import { filmPages } from './pages/film.mjs';
import { questionPages, questionIndex } from './pages/question.mjs';
import { speed, knit, scarf, about, missing } from './pages/tools.mjs';

const at = (p) => new URL(p, import.meta.url);
const out = at('dist/');
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const from of ['src/', 'design/']) await cp(at(from), out, { recursive: true, filter: (f) => !f.endsWith('.mjs') });
await writeFile(new URL('style.css', out), css + await readFile(at('design/style.css'), 'utf8'));
if (ogFiles.size) await cp(at('og/'), new URL('og/', out), { recursive: true });

// 영화, 질문, 분류마다 주소와 제목, 설명, 공유 그림이 다른 HTML을 하나씩 만듭니다
const indexed = [home, setPage, questionIndex, about, ...categories, ...filmPages, ...questionPages];
for (const p of [...indexed, speed, knit, scarf]) {
  await mkdir(new URL(p.path, out), { recursive: true });
  await writeFile(new URL(`${p.path}index.html`, out), page(p));
}
await writeFile(new URL('404.html', out), page(missing));

const icons = [192, 512].map((n) => ({ src: `${BASE}icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' }));
await writeFile(new URL('manifest.webmanifest', out), JSON.stringify({ name: NAME, short_name: NAME, lang: 'ko', start_url: BASE, display: 'standalone', background_color: day.bg, theme_color: day.bg, icons }));
// 단수 세기와 내 목도리 화면이 읽는 영화 목록: [제목, 분, 언어, GenRank.com 주소 이름]
await writeFile(new URL('films.json', out), JSON.stringify(Object.fromEntries(pick.map((f) => [f.id, [f.title, f.minutes, f.kind, f.slug]]))));
// 공유 그림(scripts/og.mjs)이 읽는 목록: 제목, 숫자, 줄무늬는 화면마다 정한 share를 그대로 씁니다
await writeFile(new URL('og-list.json', out), JSON.stringify(indexed.filter((p) => p.share).map((p) => ({ file: p.og, ...p.share }))));
if (SITE) {
  const urls = indexed.map((p) => `<url><loc>${SITE}${BASE}${p.path}</loc></url>`).join('');
  await writeFile(new URL('sitemap.xml', out), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
  await writeFile(new URL('robots.txt', out), `User-agent: *\nAllow: /\nSitemap: ${SITE}${BASE}sitemap.xml\n`);
}
console.log(`영화 ${pick.length}편(한국어 ${nKo}), 질문 ${questionPages.length}개, 묶음 ${sets.length}개, 분류 ${CATS.map((c) => `${c.label} ${c.ko}`).join(', ')}, 통계`, FACT);
