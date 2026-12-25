// 모양 기준. 색, 글자 크기, 모서리는 여기서만 고칩니다.
// build.mjs가 이 값을 CSS 변수로 바꿔 style.css 앞에 붙이고, 공유 그림(scripts/og.mjs)과 앱 정보도 같은 값을 씁니다.

export const WIDE = 960; // 이 너비부터 왼쪽은 목록, 오른쪽은 세로로 걸린 목도리 두 칸

// 글자와 바탕의 대비는 낮과 밤 모두 4.5:1 이상
export const day = {
  bg: '#ffffff', soft: '#f4f5f7', text: '#191f28', sub: '#5c6672', line: '#e5e8eb',
  blue: '#1b67d9', 'blue-soft': '#e9f2ff', 'on-blue': '#ffffff', // 누르는 것과 고른 것에만 씁니다
  stitch: '#c9ced6', wood: '#b98a56', 'wood-d': '#8d6437', // 빈 코, 대바늘
};
export const night = {
  bg: '#17171c', soft: '#212129', text: '#f2f4f6', sub: '#a9b1bc', line: '#34343f',
  blue: '#4b95ff', 'blue-soft': '#1d2c44', 'on-blue': '#0b1420',
  stitch: '#4a4d5a', wood: '#c79a66', 'wood-d': '#94703f',
};

// 글자는 Pretendard 두 굵기(500, 700). 여백은 양옆 20px(넓은 화면 48px), 누르는 것은 높이 44px 이상
export const size = {
  note: '13px', sub: '14px', small: '15px', body: '16px', item: '17px', // 출처, 보조, 짧은 안내, 본문, 목록 제목과 단추
  head: '20px', title: '26px', big: '26px', input: '48px', count: '64px', // 소제목과 길이, 제목, 큰 단추, 속도 입력, 단수
};
export const sizeWide = { head: '22px', title: '36px' };
export const radius = { btn: '14px', pill: '22px', tap: '24px' };

const vars = (o, name = '') => Object.entries(o).map(([k, v]) => `--${name}${k}:${v}`).join(';');
export const css = `:root{color-scheme:light dark;${vars(day)};${vars(size, 'f-')};${vars(radius, 'r-')}}
@media (prefers-color-scheme:dark){:root{${vars(night)}}}
@media (min-width:${WIDE}px){:root{${vars(sizeWide, 'f-')}}}
`;
