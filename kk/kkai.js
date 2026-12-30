// 💬 카톡 신고 문장 다듬기 (2026-12-30 소장님: 규칙으로 고친 글은 마음에 드는 수준이 아님) — 습득물 · 주간 요약과 같은 Firebase AI(Gemini) · meta/insp_ai 설정
//   보내는 것: 신고 글 한 건뿐 (카톡의 [이름] [시각] 은 kk.js 가 먼저 뺌, 사진은 안 보냄, 전화번호가 있으면 아예 안 보냄)
//   호실이나 숫자가 원래 글과 다르면 버리고 규칙 문장을 그대로 씀. 시험: window.__fakeKkAI = async text => ({ s: '...' })
const FB = 'https://www.gstatic.com/firebasejs/12.19.0/';
const MODELS = ['gemini-3.5-flash', 'gemini-2.5-flash'];
const SITE_KEY = '6LfI2yAuAAAAAEj0vYWJZS1XP7bhatqp7XudI08E';   // 인스펙션 AI 와 같은 App Check 키
const PROMPT = `리조트 하우스키핑 오더테이커를 돕습니다. 룸메이드가 카톡으로 급하게 보낸 글을, 업무 프로그램에 그대로 올릴 한 줄 문장으로 정돈하세요.

규칙
- 맨 앞은 호실: "1312호 "
- 물건을 달라는 글: "품목 수량, 품목 수량 요청 - 룸메이드"
- 고장, 파손, 없어짐 등 시설 문제: "어디가 어떻게 됨, 확인 부탁드립니다". 상태는 "떨어짐, 파손, 고장, 막힘, 없음"처럼 짧은 명사형
- 냄새: "담배 냄새 심함, 확인 부탁드립니다"처럼. 블럭, 탈취 등 부탁한 일이 있으면 그 일을 살리기
- 말버릇, 인사, 되풀이된 "부탁합니다", 잘못 찍힌 마침표, 맞춤법과 띄어쓰기만 고치기
- 글에 없는 내용, 원인, 수량을 지어내지 않기. 뜻을 모르는 말은 그대로 두기. 급함, 손님 대기, 시각 같은 정보는 빼지 않기
- 수량을 안 적었으면 수량 없이. 단, 폐타올(폐타월, 폐수건)만 수량이 없으면 "폐타올 적정수량 (20장)"

예
"1312호. 티포크한개. 부탁합니다. 그리고 폐타올이. 부탁드립니다" → "1312호 티포크 한개, 폐타올 적정수량 (20장) 요청 - 룸메이드"
"406 스프래드 한단만 주세요" → "406호 스프레드 1단 요청 - 룸메이드"
"1204 배수구뚜껑이 없어요" → "1204호 배수구 뚜껑 없음, 확인 부탁드립니다"
"2612호 드라이기 측면에 철조망이 파손됬어요" → "2612호 드라이기 측면 철망 파손, 확인 부탁드립니다"
"1711 하수구 냄새 심해요 블럭 부탁" → "1711호 하수구 냄새 심함, 블럭 부탁드립니다"

JSON 하나만 답하세요: {"s":"정돈한 문장"}

글: `;
let modelP = null;
async function getModel(cfg, name) {
  const [A, AI, AC] = await Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-ai.js'), import(FB + 'firebase-app-check.js')]);
  const app = A.getApp(), key = cfg.siteKey || SITE_KEY;
  if (key && !window.__inspAppCheck) {
    const P = cfg.acType === 'v3' ? AC.ReCaptchaV3Provider : AC.ReCaptchaEnterpriseProvider;
    try { AC.initializeAppCheck(app, { provider: new P(key), isTokenAutoRefreshEnabled: true }); } catch (e) { console.warn('App Check', e); }
    window.__inspAppCheck = 1;
  }
  const ai = AI.getAI(app, { backend: cfg.backend === 'dev' ? new AI.GoogleAIBackend() : new AI.VertexAIBackend(cfg.location || 'global') });
  return AI.getGenerativeModel(ai, { model: name, generationConfig: { responseMimeType: 'application/json', temperature: 0.1 } });
}
async function call(S, text) {
  let cfg = {}; try { cfg = (S && (await S.get('meta/insp_ai'))) || {}; } catch (e) {}
  let err = null;
  for (const n of cfg.model ? [cfg.model] : MODELS) {
    try { if (!modelP || modelP.name !== n) modelP = { name: n, m: getModel(cfg, n) }; return (await (await modelP.m).generateContent(PROMPT + JSON.stringify(text))).response.text(); }
    catch (e) { err = e; modelP = null; if (!/not found|404|unsupported|is not supported|requires the Firebase AI API/i.test(String(e && e.message))) break; }
  }
  throw err;
}
const KN = { 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10 };
const nums = t => [...String(t).matchAll(/\d+/g)].map(m => String(+m[0])).concat([...String(t).matchAll(/(한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)(?=\s*(?:개|장|단|병|매|롤|세트|묶음|벌|켤레|통))/g)].map(m => String(KN[m[1]])));
/** 호실 · 수량이 원래 글과 같은지: 새 숫자가 생겼거나 있던 숫자가 빠졌으면 못 씀 */
export function same(src, out, room) {
  if (room && !out.startsWith(room + '호')) return false;
  const a = nums(src), b = nums(out), waste = /폐\s?(타[월올]|수건)/.test(src);
  return b.every(n => a.includes(n) || (waste && n === '20') || n === String(+room)) && a.every(n => b.includes(n));
}
export async function polish(S, room, text) {
  if (/01\d[-\s.]?\d{3,4}[-\s.]?\d{4}/.test(text)) return '';
  const r = await Promise.race([window.__fakeKkAI ? window.__fakeKkAI(text) : call(S, text).then(x => JSON.parse(String(x).replace(/^```(json)?|```$/g, '').trim())), new Promise((_, no) => setTimeout(() => no(new Error('늦음')), 9000))]);
  const s = String((r && r.s) || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  return s && same(text, s, room) ? s : '';
}
