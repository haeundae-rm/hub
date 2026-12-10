// 📊 주간회의 「이번 주 핵심 요약」 ✨ 요약하기 (2026-12-10 소장님: 빈칸으로 두지 말고, 작성 끝나면 단추 하나로 앱이 스스로 요약 → 소장님이 고침)
//   AI(Gemini)엔 이번 주 숫자 · 파트별 업무(결과 · 메모) · 차주 할 일 · 진도율 · Shift Log TOP 5 만 보냄 (사람 이름 · 사진 · 원문 글은 안 보냄)
//   AI 설정은 인스펙션 · 오늘 요청 · 습득물과 같은 meta/insp_ai (model · siteKey · backend · location). 규칙 변경 없음
//   AI 가 안 되면(인터넷 · 설정) 앱 규칙으로 만든 후보(완료 항목 · 진도율 · 차주)로 채움
// 시험: window.__fakeWeekAI = async (prompt) => ({ good: [{ t, s }], risk: [...], next: [...] })
const FB = 'https://www.gstatic.com/firebasejs/12.19.0/';
const MODELS = ['gemini-3.5-flash', 'gemini-2.5-flash'];
const SITE_KEY = '6LfI2yAuAAAAAEj0vYWJZS1XP7bhatqp7XudI08E';   // 인스펙션 AI 와 같은 App Check 키
const ST = { done: '완료', cont: '차주 계속', part: '일부 진행', drop: '빼기', '': '결과 미선택' };

// facts = { per: '12월 1주차 (12/4~12/10)', nums: [..글], parts: [[파트, [{t, sub, memo, st}]]], next: [[파트, [{t, sub}]]], acts: [글], sl: 글, so: 글, note: 글 }
export function prompt(f) {
  const it = x => '- ' + (x.topic ? '[' + x.topic + '] ' : '') + (x.t || '') + (x.st != null ? ' 〔' + (ST[x.st] || x.st) + '〕' : '') + ((x.sub || []).length ? ' : ' + x.sub.join(' / ') : '') + (x.memo ? ' (메모: ' + x.memo + ')' : '');
  return `리조트 객실관리(하우스키핑 · 룸메이드 · 미화 · 사우나) 주간회의 보고서의 「이번 주 핵심 요약」 한 장을 만듭니다. 읽는 사람은 총지배인입니다.
아래 자료만 보고 세 칸을 각각 3개씩 채우세요.
- good (핵심 성과): 이번 주 잘된 일 · 완료한 일 · 좋아진 숫자
- risk (이슈 · 리스크): 늦어지는 일 · 진도 낮은 활동 · 많이 들어온 요청 · 인원 문제. 자료에 근거 없는 걱정은 지어내지 말기
- next (차주 중점 사항): 다음 주 꼭 챙길 일 (차주 할 일 중 중요한 것)
규칙:
- t = 굵은 제목, 22자 안쪽, 명사로 끝 (예: "비데 세척 50% 돌파", "창고 2차 정리 완료")
- s = 한 줄 설명, 45자 안쪽, 숫자가 있으면 숫자를 넣기 (예: "240 / 476실, 이번 주 +60실")
- 자료에 있는 숫자 · 사실만. 지어내지 말기. 같은 일을 두 칸에 겹쳐 쓰지 않기
- 쉬운 보고서 말투, 마침표 없이
JSON 하나만 답하세요: {"good":[{"t":"","s":""}],"risk":[{"t":"","s":""}],"next":[{"t":"","s":""}]}

기간: ${f.per}

[숫자]
${(f.nums || []).join('\n') || '(없음)'}

[파트별 금주 업무 — 〔결과〕]
${(f.parts || []).map(([p, L]) => p + '\n' + (L.length ? L.map(it).join('\n') : '- (없음)')).join('\n')}

[파트별 차주 할 일]
${(f.next || []).map(([p, L]) => p + '\n' + (L.length ? L.map(it).join('\n') : '- (없음)')).join('\n')}

[객실 활동 진도율]
${(f.acts || []).join('\n') || '(없음)'}

[고객 요청 (Shift Log · 스마트오더)]
${[f.sl, f.so].filter(Boolean).join('\n') || '(올리지 않음)'}
${f.note ? '\n[인원 메모]\n' + f.note : ''}`;
}

const cut = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().replace(/[.。]$/, '').slice(0, n);
/** AI 답 → { good, risk, next } 각 3개 이하 { t, s } */
export function clean(j) {
  j = j && typeof j === 'object' ? j : {};
  const out = {};
  ['good', 'risk', 'next'].forEach(k => { out[k] = (Array.isArray(j[k]) ? j[k] : []).map(x => ({ t: cut(x && x.t, 30), s: cut(x && x.s, 70) })).filter(x => x.t || x.s).slice(0, 3); });
  return out;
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
  return AI.getGenerativeModel(ai, { model: name, generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } });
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
export async function summarize(S, facts) {
  const p = prompt(facts);
  let cfg = {}; try { cfg = (S && (await S.get('meta/insp_ai'))) || {}; } catch (e) {}
  const raw = window.__fakeWeekAI ? JSON.stringify(await window.__fakeWeekAI(p)) : await Promise.race([callAI(cfg, p), new Promise((_, no) => setTimeout(() => no(new Error('시간 초과')), 45000))]);
  return clean(JSON.parse(String(raw).replace(/^```(json)?|```$/g, '').trim()));
}

// ✨ 문장 다듬기 (weekcheck.polishPrompt) — 같은 AI 설정 · 같은 모델. 시험: window.__fakeWeekPolish = async (prompt) => ({ fix: [{ k, t, why }] })
export async function ask(S, p) {
  let cfg = {}; try { cfg = (S && (await S.get('meta/insp_ai'))) || {}; } catch (e) {}
  const raw = window.__fakeWeekPolish ? JSON.stringify(await window.__fakeWeekPolish(p)) : await Promise.race([callAI(cfg, p), new Promise((_, no) => setTimeout(() => no(new Error('시간 초과')), 60000))]);
  return JSON.parse(String(raw).replace(/^```(json)?|```$/g, '').trim());
}
