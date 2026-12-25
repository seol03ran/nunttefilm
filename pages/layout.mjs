// 모든 화면의 틀: 화면마다 다른 제목, 설명, 대표 주소, 공유 그림을 머리에 넣습니다.
import { readdir } from 'node:fs/promises';
import { day, night } from '../design/tokens.mjs';
import { NAME, SITE, BASE, GC, esc } from '../lib/text.mjs';
import { WEEK, STALE } from '../lib/data.mjs';

// 화면마다 따로 그린 공유 그림(scripts/og.mjs). 아직 안 그린 화면은 og.png를 씁니다
export const ogFiles = new Set(await readdir(new URL('../og/', import.meta.url)).catch(() => []));

const share = (path, og) => {
  if (!SITE) return '';
  const url = `${SITE}${BASE}${path}`, image = `${SITE}${BASE}${ogFiles.has(`${og}.jpg`) ? `og/${og}.jpg` : 'og.png'}`;
  return `<link rel="canonical" href="${url}"><meta property="og:url" content="${url}"><meta property="og:image" content="${image}">`
    + '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">';
};
const header = `<header class="top"><a class="brand" href="${BASE}">${NAME}</a><nav><a href="${BASE}set/">영화 묶음</a><a href="${BASE}scarf/">내 목도리</a></nav></header>`;

export const page = ({ path, title, desc, body, cls = '', js = '', og = '', ld = null, tag = '' }) => `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website">
${share(path, og)}
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
<meta name="theme-color" content="${day.bg}" media="(prefers-color-scheme: light)"><meta name="theme-color" content="${night.bg}" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${BASE}icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${BASE}icon-192.png"><link rel="manifest" href="${BASE}manifest.webmanifest">
<link rel="preload" href="${BASE}fonts/Pretendard-Bold.subset.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${BASE}style.css">
</head>
<body class="${cls}" data-base="${BASE}"${tag ? ` data-tag="${tag}"` : ''}>
<a class="skip" href="#main">본문으로 건너뛰기</a>
${header}
<main id="main">${body}</main>
<div class="toast" role="status" aria-live="polite"></div>
<script type="module" src="${BASE}${js || 'app.js'}"></script>
</body>
</html>
`;

export const foot = `<footer class="foot"><p>출처: <a href="${GC}">GenRank.com</a> · ${WEEK} 측정${STALE && ` · ${STALE}`}</p><p>상영 시간과 언어는 위키데이터와 위키백과에서 확인했어요. 원어 기준이라 더빙판은 표시하지 않아요.</p><p class="more"><a href="${BASE}q/">AI에게 물은 질문</a><a href="${BASE}about/">계산 방법</a></p></footer>`;
