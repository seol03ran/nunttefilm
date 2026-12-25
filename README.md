# 눈 떼도 되는 영화

뜨개질하면서 볼 영화를 고르는 웹사이트입니다. 손을 보느라 자막을 읽을 수 없으니 한국어 대사인 영화만 먼저 보여 주고, 내 뜨개 속도로 영화가 끝날 때까지 목도리가 몇 cm 자라는지 그려 줍니다.

**바로 써 보기: https://nunttefilm.web.app** (로그인 없음)

**시연 영상: https://www.youtube.com/shorts/0jFgq-J47jA** (57초)

![영화 고르기, 내 속도 재기, 단수 세기, 내 목도리, 질문별로 보기 화면](docs/phone.jpg)

## 찾은 것

2026년 12월 20일 주에 GenRank.com이 AI 6곳에 물은 영화 질문 49개에서 찾았습니다. [첫 화면](https://nunttefilm.web.app)의 제목 아래에 한 줄로 있고, 그 옆 `AI별로 보기`를 누르면 [AI 6곳을 비교한 그림](https://nunttefilm.web.app/#ai)이 나옵니다.

- 나라를 정하지 않고 물은 질문 11개의 답 66개 중 **최소 32개에 한국어 영화가 한 편도 없었습니다.** 뜨개질하면서 보려고 물으면 절반 가까이는 고를 영화가 없는 답을 받습니다.
- 같은 질문인데 AI마다 달랐습니다. 한국어 영화가 없는 답이 Google AI Overviews는 11개 중 8개, Naver AI Tab은 최소 3개였습니다.
- "[역대 최고의 애니메이션 영화는?](https://nunttefilm.web.app/q/animated-films-all-time-ko/)"에는 AI 6곳 모두 한국어 영화를 한 편도 대지 않았습니다.
- "역대 최고의 영화는?"에 나온 영화 가운데 원어를 확인한 15편 중 자막 없이 볼 수 있는 것은 1편뿐이었습니다.
- AI가 추천한 영화를 모두 모으면 한국어 대사 영화가 154편이고, 그중 15편은 지난 3주 답에 없다가 이번 주에 처음 나왔습니다.

## 써 보는 순서

1. 첫 화면에서 영화를 누릅니다. 그 영화를 보는 동안 뜨는 목도리 길이가 바로 그려집니다. `이번 주 처음`을 누르면 이번 주 답에 새로 나온 영화만 보입니다.
2. `내 속도 재기`에서 10cm당 단수를 넣고 세 단을 뜨면서 누릅니다. 모든 영화의 길이가 내 속도로 바뀝니다. 직접 숫자로 넣어도 됩니다.
3. `이 영화로 뜨기`를 누르고, 한 단이 끝날 때마다 큰 버튼이나 스페이스 바를 누릅니다. 닫았다 열어도 이어집니다.
4. `영화 끝났어요`를 누르면 `내 목도리`에 줄무늬 하나로 남습니다. 그림으로 저장하거나 글로 복사할 수 있습니다.
5. `질문별로 보기`에서 AI마다 한국어 영화를 얼마나 빠뜨렸는지, 질문마다 자막 없이 볼 수 있는 영화가 몇 편인지 봅니다.

기록은 쓰는 사람의 브라우저(localStorage)에만 남고 서버로 보내지 않습니다.

## GenRank API를 쓴 곳

| 경로 | 쓰는 곳 |
|---|---|
| `GET /api/v2/runs` | 가장 최근에 끝난 측정 주 찾기 |
| `GET /api/v2/categories/content-film/questions` | 영화 질문 49개 목록 |
| `GET /api/v2/questions/results` | 질문별로 AI 6곳의 답에 나온 영화 이름. 영화 목록, 추천한 AI 수, 질문별 화면, AI별 비교. 영화마다 GenRank.com 주소도 여기서 가져옵니다 |
| `GET /api/v2/questions/{slug}/results`의 `cells_4w` | 최근 4주 동안 어느 AI가 어떤 이름을 몇 주나 댔는지. `이번 주 처음` 고르기 |

응답에는 언어와 상영 시간이 없어서 영화 이름을 위키데이터와 이어 원어와 상영 시간을 찾았습니다. 답변 원문은 저장소에 넣지 않고 이름만 남기며, 원문은 각 페이지의 GenRank.com 링크로 볼 수 있습니다.

## 화면과 코드

| 하는 일 | 화면 | 코드 |
|---|---|---|
| 상영 시간을 목도리 길이로 바꾸기 | [첫 화면](https://nunttefilm.web.app)에서 영화를 누르면 목도리가 그만큼 자랍니다 | `src/core.js`의 `rowsFor`, `cmFor`, `drawScarf` |
| 내 속도를 재고 단수 세기 | [속도 재기](https://nunttefilm.web.app/speed/) → 단수 세기 → [내 목도리](https://nunttefilm.web.app/scarf/)로 이어집니다. 닫았다 열어도 뜨던 단에서 이어집니다 | `src/speed.js`, `src/knit.js`, `src/scarf.js` |
| 영화 이름에 원어와 상영 시간 잇기 | 목록의 연도와 상영 시간. 자료끼리 다르면 영화 화면에 적습니다 | `scripts/match.mjs`, `data/overrides.json` |
| AI 답 비교하기 | [첫 화면의 AI별 그림](https://nunttefilm.web.app/#ai)과 [질문별로 보기](https://nunttefilm.web.app/q/). 코 하나가 답 하나입니다 | `lib/data.mjs`의 `FACT`, `AIS`, `pages/swatch.mjs` |
| 새로 나온 영화 찾기 | [이번 주 처음](https://nunttefilm.web.app/c/new/): 지난 3주 답에 없던 영화 | `lib/data.mjs`의 `H`(4주 기록) |
| 출처와 측정 주 적기 | 영화마다 `GenRank.com에서 보기`, 질문마다 `AI 답 원문 보기`를 붙였습니다. 목록 위와 화면 아래에 측정 주가 있습니다 | `lib/text.mjs`의 `ge`, `gq`. 빠진 화면은 `scripts/check.mjs`가 찾습니다 |
| 안 될 때 알리기 | 새 자료를 받지 못한 날은 첫 화면에 그 사실을 적습니다. 불러오기 실패, 고르지 않은 영화, 빈 분류, 저장이 막힌 브라우저도 각각 알립니다 | `scripts/fetch.mjs`, `lib/data.mjs`의 `STALE`, `src/app.js`, `src/knit.js` |

## 주소

영화 171개, 질문 49개, 분류 9개마다 주소·제목·설명·공유 그림이 다릅니다. 자바스크립트를 꺼도 첫 HTML에 목록과 설명이 있습니다. 틀은 `pages/layout.mjs`, 내용은 `pages/film.mjs`, `pages/question.mjs`, `pages/home.mjs`, 공유 그림은 `scripts/og.mjs`가 만듭니다.

| 주소 | 제목 |
|---|---|
| [/film/Q60685726/](https://nunttefilm.web.app/film/Q60685726/) | 벌새 보면서 뜨개질하면 목도리 몇 cm? |
| [/q/greatest-films-all-time-ko/](https://nunttefilm.web.app/q/greatest-films-all-time-ko/) | 역대 최고의 영화는? 한국어 대사 영화 2편 |
| [/c/romance/](https://nunttefilm.web.app/c/romance/) | 뜨개질하면서 볼 로맨스 영화 17편, 자막 없이 |

## 화면을 정한 방식

뜨개질하는 사람은 두 손이 바쁘고 화면을 멀리 둡니다. 그래서 단수 세기 화면에는 화면 너비를 채운 큰 단추(높이 180px 이상) 하나와 64px 숫자를 두었습니다. 색은 실 색이 도드라지게 흰 바탕에 파랑 하나만 썼습니다.

- 글자: 본문 16px, 제목 26px(넓은 화면 36px), 보조 13~15px, 굵기는 두 가지
- 여백과 단추: 양옆 20px, 영화 한 줄 68px 이상, 단추 높이 44px 이상
- 화면 폭: 320px부터 맞췄습니다. 휴대폰은 목도리가 위에 붙어 있고 큰 단추가 아래에 있습니다. 960px부터는 목록 옆에 목도리가 세로로 걸립니다
- 밤 화면: 색 값만 바뀝니다. 글자와 바탕의 대비는 낮과 밤 모두 4.5:1 이상입니다

모양은 `design/style.css` 한 파일에 있고, 맨 위에 이 기준을 적어 두었습니다.

## 실행

Node 20 이상이면 되고 설치할 패키지는 없습니다. `http://localhost:8792`에서 열립니다.

```bash
npm start
```

배포할 때는 `SITE_URL=https://주소 node build.mjs`로 만들면 공유 그림 주소, 대표 주소, sitemap.xml, robots.txt가 함께 들어갑니다. 하위 경로에 올리면 `BASE_PATH=/경로/`를 더합니다.

- `node scripts/og.mjs`: 영화와 질문마다 공유 그림을 그립니다(크롬 필요). 끝나면 `build.mjs`를 다시 돌립니다. 건너뛰면 모든 페이지가 `og.png`를 같이 씁니다.
- `node scripts/check.mjs`: 깨진 링크, 겹치는 제목과 설명, 빈 값, GenRank.com 링크나 측정 주가 없는 화면을 찾습니다.

## 새 주 자료로 바꾸기

```bash
GENRANK_API_KEY=발급받은키 npm run week
```

받기(`fetch.mjs`), 언어·상영 시간 찾기(`match.mjs`), 화면 만들기(`build.mjs`), 공유 그림(`og.mjs`), 검사(`check.mjs`)를 차례로 돌립니다. 키는 `fetch.mjs`를 돌리는 컴퓨터에서만 쓰고, 화면이나 저장 파일에는 들어가지 않습니다. 받은 응답은 `data/weeks`와 `data/history`에 주마다 한 파일로 남아서 이미 받은 주는 다시 요청하지 않습니다. 받다가 실패하면(키 오류, 요청 제한, 연결 끊김, 30초 넘게 응답 없음) 지난 자료로 화면을 만들고, 첫 화면에 "12월 26일에 새 자료를 받지 못해 지난 자료를 보여 드려요"처럼 적습니다. 다음에 받으면 이 문구는 사라집니다. `match.mjs`가 끝에 보여 주는 '확인할 이름'은 사람이 보고 `data/overrides.json`에 고칠 내용과 근거를 적습니다.

## 자료와 계산

- AI 답: 출처 GenRank.com, 2026년 12월 20일 주 측정, 영화 질문 49개
- 원어와 상영 시간: 위키데이터(CC0), 한국어 위키백과(CC BY-SA). 두 곳에 없는 세 편은 한국영상자료원과 기사로 확인했고 근거 주소를 `data/overrides.json`에 적었습니다.
- 상영 시간이 두 자료에서 1분 안으로 맞으면 그 값을, 다르면 짧은 값을 씁니다. 5분 넘게 다르면 영화 페이지에 두 값을 모두 적습니다.
- 길이(cm) = 상영 시간 ÷ 한 단 시간 ÷ 10cm당 단수 × 10
- 원어 기준이라 외국 영화의 한국어 더빙판은 표시하지 않습니다. 볼 수 있는 곳은 저스트워치 검색으로 연결만 하고, 관람 등급은 확인하지 않았습니다.
- `이번 주 처음`은 최근 4주 기록에서 앞의 3주 동안 AI 6곳 어디에도 없던 영화입니다. 이름이 비슷한 항목이 전에 있었으면 빼며, 새로 개봉했다는 뜻은 아닙니다.
- 영화인지, 어느 나라 말인지 확인하지 못한 이름은 빼고 질문 페이지마다 그 수를 적었습니다.

## 만든 방법

주제와 방향은 만든 사람이 정했고, 기획 검토·코드·문구·그림 작성에 Claude Code(Claude Opus)를 썼습니다. 시연 영상은 Blender로 3D 장면을 만들고 실제 사이트를 녹화해 휴대폰 화면에 넣었습니다. 목소리는 Gemini TTS, 배경 음악은 Lyria로 만들었고, 영상 속 `내 목도리` 기록은 예시입니다.

글꼴은 Pretendard(SIL Open Font License 1.1, `design/fonts/LICENSE.txt`)입니다.

출처: [GenRank.com](https://www.genrank.com/ko-kr)
