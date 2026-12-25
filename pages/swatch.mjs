// AI마다 답 하나를 코 하나로 그린 그림. 첫 화면과 질문별 화면이 같이 씁니다.
import { esc } from '../lib/text.mjs';
import { AIS, least } from '../lib/data.mjs';

const st = (kind, n) => `<i${kind && ` class="${kind}"`}></i>`.repeat(n);
const line = ([name, [no, yes, un]]) => `<li><p><b>${esc(name)}</b><span>답 ${no + yes + un}개 중 ${least([name, [no, yes, un]])}개에 없음</span></p><span class="sts" aria-hidden="true">${st('y', yes)}${st('u', un)}${st('', no)}</span></li>`;
const unsure = AIS.some(([, [, , un]]) => un);

export const swatch = `<ul class="swatch">${AIS.map(line).join('')}</ul>
<p class="key" aria-hidden="true"><span><i class="y"></i>한국어 영화가 있는 답</span><span><i></i>없는 답</span>${unsure ? '<span><i class="u"></i>확인하지 못한 답</span>' : ''}</p>`;
