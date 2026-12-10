// 📣 오늘 요청 (2026-11-29, 하우스키퍼 11/27 배정 의견) — 자동 배정 전에 그날 요청을 글로 적으면 AI(Gemini, 인스펙션과 같은 Firebase AI Logic)가 규칙 칩으로 바꿈
//   → 화면에서 칩마다 확인(✅)한 것만 엔진 opts.req 로 들어감. 못 알아들은 줄은 따로 보여 줌 (그 줄은 계산에 안 들어감)
//   규칙 모양 (assign.js 1-0 단계 · costOf 와 같음):
//     {t:'floor', floor, parts:[{name, n} | {name, all:true}]}   층 나누기 · 먼저 줌
//     {t:'grp', uMin, uMax, max}                                 인계 유닛 범위별 단체 상한
//     {t:'no', names:[…], what:[vip|theme|royal|late|grp|spec|plt]}   그분들께 그 종류 안 줌
//     {t:'floors', name, only:[층], not:[층], max}                층 제한
//     {t:'cook', max}                                            (12/3) 오륙도(취사 FOR) 한 분 상한
//     {t:'royal', name, floor, n}                                 (12/10) 그분께 로얄 먼저 (floor 30|31, 없으면 아무 로얄)
//     {t:'grpeven'}                                              (12/10) 단체 객실 고르게 나누기
//   AI 설정은 인스펙션과 같은 meta/insp_ai (model · siteKey · backend · location). 규칙 변경 없음
// 시험: window.__fakeAsgAI = async (prompt) => ({ rules: [...], unknown: [...] })
const FB = 'https://www.gstatic.com/firebasejs/12.19.0/';
const MODELS = ['gemini-3.5-flash', 'gemini-2.5-flash'];
const SITE_KEY = '6LfI2yAuAAAAAEj0vYWJZS1XP7bhatqp7XudI08E';   // 인스펙션 AI 와 같은 App Check 키
export const WHAT = { vip: 'VIP', theme: '테마', royal: '로얄', late: '14시 우선정비', grp: '단체', spec: '특화(23·24F)', plt: '2901' };

export function prompt(text, ctx) {
  ctx = ctx || {};
  const ppl = Object.keys(ctx.ho || {}).map(n => n + ' ' + ctx.ho[n]).join(', ');
  const keys = Object.keys(ctx.aKey || {}).map(Number).sort((a, b) => b - a).map(f => f + 'F A ' + (ctx.aKey[f] || '-') + ' / B ' + ((ctx.bKey || {})[f] || '-')).join('\n');
  return `리조트 하우스키핑 객실 배정 보조입니다. 하우스맨·하우스키퍼가 자동 배정을 돌리기 전에 그날 요청을 글로 적었습니다.
요청을 아래 일곱 가지 규칙으로만 바꾸세요. 일곱 가지로 못 바꾸는 줄은 unknown 에 그 줄 글자 그대로 넣으세요. 지어내지 마세요.

오늘 출근자 (이름 인계유닛): ${ppl || '(모름)'}
층 담당 (A키 / B키):
${keys || '(모름)'}

규칙 종류:
1. 층 나누기 {"t":"floor","floor":23,"parts":[{"name":"박소연","n":7},{"name":"정미감","n":7}]}
   - "24층은 노애영 전부" 처럼 '전부·다·모두'는 {"name":"노애영","all":true}. 남는 방은 엔진이 원래대로(B키·다른 분) 나누므로 따로 적지 않기
2. 단체 상한 {"t":"grp","uMin":9,"uMax":null,"max":5}
   - 인계 유닛 기준. "9유닛 이상" = uMin 9, "8유닛 이하" = uMax 8, "9유닛 미만" = uMax 8
   - "최대 4-5개"처럼 범위면 큰 수(5)
   - 같은 숫자가 두 규칙에 겹치면("9 이상 … / 9 이하 …") 뒤 규칙의 uMax 를 하나 줄여서 겹치지 않게
3. 빼기 {"t":"no","names":["이름"],"what":["vip","theme"]}
   - what: vip=VIP, theme=테마, royal=로얄(30·31층), late=14시 우선정비 전체, grp=단체, spec=특화(23·24층), plt=2901
4. 층 제한 {"t":"floors","name":"이름","only":[12,13],"not":[30,31],"max":2}
   - only = 이 층만, not = 이 층은 안 됨, max = 최대 층 수 (없는 칸은 빼기)
5. 취사(오륙도) 상한 {"t":"cook","max":3}
   - "오륙도" = "취사" = "FOR" 객실 (강도 높음). "오륙도 인당 3실", "취사 고르게 3개씩" → max 3. 범위면 큰 수
6. 로얄 주기 {"t":"royal","name":"홍길동","floor":31}
   - 로얄 = 3001·3002(30층) · 3101·3102(31층). "홍길동 31층 로얄", "로얄은 홍길동", "3101·3102 홍길동" → royal (층 나누기 floor 규칙은 로얄을 안 줌)
   - 층이 없으면 floor 빼기. 실 수가 적혀 있으면 "n":1
7. 단체 고르게 {"t":"grpeven"}
   - "단체 분산", "단체 골고루", "단체 몰지 말고" 처럼 숫자 없이 고르게 나누라는 말. 숫자(최대 n개)가 있으면 2번 단체 상한

이름은 출근자 목록의 글자 그대로 (띄어쓰기 없이). 목록에 없는 이름이면 적힌 그대로 두기. "000"처럼 이름이 비어 있으면 그 규칙은 unknown 으로.
JSON 하나만 답하세요: {"rules":[...],"unknown":["..."]}

요청 글:
${text}`;
}

const nameOf = s => String(s || '').replace(/\s+/g, '').slice(0, 12);
const fl = v => (Array.isArray(v) ? v : []).map(Number).filter(f => f >= 2 && f <= 31 && Number.isInteger(f));
const num = v => (v === null || v === undefined || v === '' || !isFinite(Number(v)) ? null : Number(v));
// AI 답 → 깨끗한 규칙 (모양이 틀린 건 버리고 unknown 으로)
export function clean(j, names) {
  j = j && typeof j === 'object' ? j : {};
  const ok = new Set(names || []), rules = [], unknown = (Array.isArray(j.unknown) ? j.unknown : []).map(s => String(s || '').trim()).filter(Boolean).slice(0, 20).map(s => s.slice(0, 120));
  let bad = 0;
  (Array.isArray(j.rules) ? j.rules : []).slice(0, 30).forEach(q => {
    if (!q || typeof q !== 'object') return;
    let r = null;
    if (q.t === 'floor') { const f = Number(q.floor), parts = (Array.isArray(q.parts) ? q.parts : []).map(p => p && nameOf(p.name) ? (p.all ? { name: nameOf(p.name), all: true } : { name: nameOf(p.name), n: Math.max(1, Math.min(20, Math.round(Number(p.n) || 0))) }) : null).filter(p => p && (p.all || p.n > 0));
      if (f >= 2 && f <= 31 && parts.length) r = { t: 'floor', floor: f, parts }; }
    else if (q.t === 'grp') { const mx = num(q.max), a = num(q.uMin), b = num(q.uMax); if (mx != null && mx >= 0 && mx <= 15) { r = { t: 'grp', max: Math.round(mx) }; if (a != null) r.uMin = a; if (b != null) r.uMax = b; } }
    else if (q.t === 'no') { const ns = (Array.isArray(q.names) ? q.names : [q.names]).map(nameOf).filter(Boolean), w = (Array.isArray(q.what) ? q.what : [q.what]).map(String).filter(x => WHAT[x]);
      if (ns.length && w.length) r = { t: 'no', names: [...new Set(ns)], what: [...new Set(w)] }; }
    else if (q.t === 'royal') { const n = nameOf(q.name), f = Number(q.floor), k = num(q.n); if (n) { r = { t: 'royal', name: n }; if (f === 30 || f === 31) r.floor = f; if (k != null && k >= 1 && k <= 4) r.n = Math.round(k); } }
    else if (q.t === 'grpeven') r = { t: 'grpeven' };
    else if (q.t === 'cook') { const mx = num(q.max); if (mx != null && mx >= 0 && mx <= 15) r = { t: 'cook', max: Math.round(mx) }; }
    else if (q.t === 'floors') { const n = nameOf(q.name), only = fl(q.only), not = fl(q.not), mx = num(q.max);
      if (n && (only.length || not.length || (mx > 0 && mx <= 3))) { r = { t: 'floors', name: n }; if (only.length) r.only = only; if (not.length) r.not = not; if (mx > 0 && mx <= 3) r.max = Math.round(mx); } }
    if (!r) { bad++; return; }
    const who = r.t === 'floor' ? r.parts.map(p => p.name) : r.t === 'no' ? r.names : r.t === 'floors' || r.t === 'royal' ? [r.name] : [];
    const off = who.filter(n => !ok.has(n));
    rules.push(Object.assign(r, { on: false, warn: off.length && names ? off.join('·') + ' 님은 오늘 출근자에 없어요' : '' }));
  });
  if (bad) unknown.push('(AI가 만든 규칙 ' + bad + '개는 뜻이 분명하지 않아 뺐어요 — 숫자·이름을 넣어 다시 적어 주세요)');
  return { rules, unknown };
}
// 칩 글자 (AI 글 말고 규칙에서 직접 만듦 → 화면에 보이는 뜻 = 엔진이 하는 일)
export function label(r) {
  if (r.t === 'floor') return r.floor + '층: ' + r.parts.map(p => p.name + ' ' + (p.all ? '전부' : p.n + '실')).join(', ') + ' 먼저 · 남는 방은 원래대로';
  if (r.t === 'grp') return '단체 상한: 인계 ' + (r.uMin != null && r.uMax != null ? r.uMin + '~' + r.uMax + '유닛' : r.uMin != null ? r.uMin + '유닛 이상' : r.uMax != null ? r.uMax + '유닛 이하' : '모든') + ' 분은 단체 ' + r.max + '실까지';
  if (r.t === 'no') return r.names.join(', ') + ': ' + r.what.map(w => WHAT[w]).join('·') + ' 빼기';
  if (r.t === 'royal') return '로얄: ' + [r.name, r.floor ? r.floor + '층' : '', r.n ? r.n + '실' : ''].filter(Boolean).join(' ') + ' 먼저 · 고정';
  if (r.t === 'grpeven') return '단체: 유닛 비율대로 고르게 나누기 (한 분에게 몰지 않음)';
  if (r.t === 'cook') return '오륙도(취사 FOR): 한 분 ' + r.max + '실까지 · 다 못 지키면 고르게';
  if (r.t === 'floors') return r.name + ': ' + [r.only ? r.only.join('·') + '층만' : '', r.not ? r.not.join('·') + '층 빼기' : '', r.max ? '최대 ' + r.max + '개 층' : ''].filter(Boolean).join(' · ');
  return '';
}
export const strip = r => { const o = Object.assign({}, r); delete o.on; delete o.warn; return o; };

// ---------- AI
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
      const m = await modelP.m;
      const r = await m.generateContent(text);
      return r.response.text();
    } catch (e) { err = e; modelP = null; if (!/not found|404|unsupported|is not supported|requires the Firebase AI API/i.test(String(e && e.message))) break; }
  }
  throw err;
}
// 글 → { rules, unknown }
export async function readReq(S, text, ctx) {
  const p = prompt(text, ctx);
  let cfg = {}; try { cfg = (S && (await S.get('meta/insp_ai'))) || {}; } catch (e) {}
  const raw = window.__fakeAsgAI ? JSON.stringify(await window.__fakeAsgAI(p)) : await callAI(cfg, p);
  return clean(JSON.parse(String(raw).replace(/^```(json)?|```$/g, '').trim()), Object.keys((ctx && ctx.ho) || {}));
}
