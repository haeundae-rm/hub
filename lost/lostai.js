// 🔍 습득물 「비슷한 물건」 AI (2026-12-04) — 단어가 정확하지 않아도 가능성 있는 물건을 골라 줌
//   AI(Gemini)엔 물건 이름 · 분류만 보냄 (호실 · 메모 · 접수자 · 사진은 안 보냄). 같은 이름은 한 번만
//   AI 설정은 인스펙션 · 오늘 요청과 같은 meta/insp_ai (model · siteKey · backend · location). 규칙 변경 없음
// 시험: window.__fakeLostAI = async (prompt, names) => ({ match: [{ i, why }] })
const FB = 'https://www.gstatic.com/firebasejs/12.19.0/';
const MODELS = ['gemini-3.5-flash', 'gemini-2.5-flash'];
const SITE_KEY = '6LfI2yAuAAAAAEj0vYWJZS1XP7bhatqp7XudI08E';   // 인스펙션 AI 와 같은 App Check 키
export const MAX = 400;

export function prompt(q, names) {
  return `리조트 객실에서 주운 습득물 대장입니다. 손님이나 직원이 잃어버린 물건을 아래처럼 말했습니다. 말이 정확하지 않을 수 있습니다.
대장의 물건 이름 목록에서 「그 물건일 가능성이 있는 것」을 고르세요.
- 다른 말 · 줄임말 · 브랜드 · 영어 · 오타 · 사투리도 같은 물건이면 고름 (예: 「폰」 = 휴대폰 · 아이폰, 「에어팟」 = 무선 이어폰)
- 담는 것 · 비슷하게 생긴 것도 헷갈릴 만하면 고름 (예: 「파우치」 → 화장품 가방 · 손가방 · 지갑)
- 색 · 크기 · 모양이 말과 분명히 다르면 빼기. 관계없는 물건은 절대 고르지 말기. 지어내지 말기
- 가능성 높은 순서로, 많아야 15개
- why 는 쉬운 한국어로 15자 안쪽 (예: "아이폰도 휴대폰")
JSON 하나만 답하세요: {"match":[{"i":번호,"why":"이유"}]}  고를 게 없으면 {"match":[]}

찾는 물건: ${q}

물건 목록 (번호. 이름 [분류]):
${names.map((n, i) => i + '. ' + n).join('\n')}`;
}

/** AI 답 → [{ i, why }] (번호가 목록 밖이면 버림) */
export function clean(j, n) {
  const seen = new Set();
  return (j && Array.isArray(j.match) ? j.match : []).map(m => ({ i: Math.round(Number(m && m.i)), why: String((m && m.why) || '').slice(0, 30) }))
    .filter(m => Number.isInteger(m.i) && m.i >= 0 && m.i < n && !seen.has(m.i) && seen.add(m.i)).slice(0, 15);
}

let modelP = null;
async function getModel(cfg, name) {
  const [A, AI, AC] = await Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-ai.js'), import(FB + 'firebase-app-check.js')]);
  const app = A.getApp();
  const key = cfg.siteKey || SITE_KEY;
  if (key && !window.__inspAppCheck) {
    const P = cfg.acType === 'v3' ? AC.ReCaptchaV3Provider : AC.ReCaptchaEnterpriseProvider;
    try { AC.initializeAppCheck(app, { provider: new P(key), isTokenAutoRefreshEnabled: true }); } catch (e) { console.warn('App Check', e); }
    window.__inspAppCheck = 1;
  }
  const ai = AI.getAI(app, { backend: cfg.backend === 'dev' ? new AI.GoogleAIBackend() : new AI.VertexAIBackend(cfg.location || 'global') });
  return AI.getGenerativeModel(ai, { model: name, generationConfig: { responseMimeType: 'application/json', temperature: 0 } });
}
async function callAI(cfg, text) {
  const names = cfg.model ? [cfg.model] : MODELS;
  let err = null;
  for (const n of names) {
    try {
      if (!modelP || modelP.name !== n) modelP = { name: n, m: getModel(cfg, n) };
      const r = await (await modelP.m).generateContent(text);
      return r.response.text();
    } catch (e) { err = e; modelP = null; if (!/not found|404|unsupported|is not supported|requires the Firebase AI API/i.test(String(e && e.message))) break; }
  }
  throw err;
}
/**
 * 찾는 말 q · 대장 줄들 L → [{ x, why }] (L 의 줄, 가능성 높은 순)
 *  같은 「이름 [분류]」 는 한 번만 묻고, 고른 이름의 줄은 모두 돌려 줌 (최근 날짜 먼저)
 */
export async function similar(S, q, L) {
  const by = new Map();
  L.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).forEach(x => { const k = String(x.item || '').trim().slice(0, 40) + ' [' + (x.cat || '') + ']'; if (!by.has(k)) by.set(k, []); by.get(k).push(x); });
  const names = [...by.keys()].slice(0, MAX);
  if (!names.length) return [];
  const p = prompt(String(q).slice(0, 80), names);
  let cfg = {}; try { cfg = (S && (await S.get('meta/insp_ai'))) || {}; } catch (e) {}
  const raw = window.__fakeLostAI ? JSON.stringify(await window.__fakeLostAI(p, names)) : await callAI(cfg, p);
  const M = clean(JSON.parse(String(raw).replace(/^```(json)?|```$/g, '').trim()), names.length);
  const out = [];
  M.forEach(m => by.get(names[m.i]).forEach(x => out.push({ x, why: m.why })));
  return out;
}
