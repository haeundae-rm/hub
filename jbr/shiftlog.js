// hub/jbr/shiftlog.js — 📋 Shift Log 요청 분류 (2026-12-18 소장님 규칙: 고객 / 룸메이드 / 사우나 구분 + 세부 내역)
//   규칙은 shiftlog_rules.json 한 곳에서만 고침 (코드에 단어 넣지 말 것). 시험 = node test/shiftlog_run.js (실제 문장 76개)
//   원본 = 소장님이 준 shiftlogClassifier.js 그대로 옮김. 다른 점: ① 허브 「단어 추가」(meta/wk_kw)를 유형 규칙 뒤에 덧붙일 수 있게 extra 받음
//   ② 날짜 · 시각은 week.js 가 한국 시간으로 넣어 줌 (원본 buildWeeklyStats 의 UTC 날짜는 안 씀)
const cache = new Map();
function rx(rule) {
  const key = rule.pattern + '/' + (rule.flags || '');
  if (!cache.has(key)) cache.set(key, new RegExp(rule.pattern, rule.flags || ''));
  return cache.get(key);
}
const test = (rule, s) => rx(rule).test(s);
const uniq = a => [...new Set(a)];

// 1) 유형 분류 (여러 개 가능) · extra = [{ name, pattern }] (허브에서 소장님이 더한 단어)
export function categoryLabels(rules, text, category, extra) {
  const cats = rules.categories.concat(extra || []), names = uniq(rules.categories.map(c => c.name));
  let hit = uniq(cats.filter(c => test(c, text)).map(c => c.name));
  let out = names.filter(n => hit.includes(n)).concat(hit.filter(n => !names.includes(n)));   // 순서 = 규칙 순서
  if (out.includes('에어컨 리모컨') && !/에어컨/.test(text) && /티비|TV/.test(text)) out = out.filter(l => l !== '에어컨 리모컨');
  if (category === '시설하자' && !out.includes('시설 하자')) out = ['시설 하자', ...out];
  return out.length ? out : ['기타'];
}
// 2) 요청자: 'cust' | 'maid' | 'sauna' (순서가 중요)
export function requester(rules, text) {
  const q = rules.requester;
  if (test(q.sauna, text) && !/\d{3,4}\s?호?/.test(text)) return 'sauna';
  if (test(q.maidMark, text)) return 'maid';
  if (test(q.custMark, text)) return 'cust';
  if (['maidRetrieve', 'maidAttach', 'maidLinen', 'maidSite'].some(k => test(q[k], text))) return 'maid';
  return 'cust';
}
// 3) 룸메이드 요청이면 유형 이름을 메이드용으로
export function maidLabels(rules, text, base) {
  const q = rules.requester, m = rules.maidLabelRules;
  const ret = test(q.maidRetrieve, text), att = test(q.maidAttach, text), lin = test(q.maidLinen, text);
  let out = [];
  if (ret) out.push('대여물품 회수');
  if (att) out.push('부착 작업');
  if (lin) out.push('린넨 요청');
  let rest = base.filter(l => !(out.length && l === '침구·린넨'));
  if (ret) rest = rest.filter(l => !['비품 대여', '유아용품', '침구·린넨'].includes(l));
  if (att) rest = rest.filter(l => l !== '시설 하자');
  out = out.concat(rest.filter(l => !out.includes(l)));
  if (ret || att) out = out.filter(l => l !== '소모품·어메니티');
  const consumable = m.consumableSplit.find(c => test(c, text)).label;
  const ren = { '비품 대여': '비품 보충·교체', '침구·린넨': '린넨 요청', '소모품·어메니티': consumable };
  out = uniq(out.map(l => ren[l] || l));
  return out.length ? out : ['기타'];
}
// 4) 세부 내역 (TOP 5 카드용)
export function subItem(rules, label, text) {
  const hit = (rules.subItems[label] || []).find(s => test(s, text));
  return hit ? hit.label : '기타';
}
// 한 건: { requester, labels, subs }
export function classifyEntry(rules, { text, category }, extra) {
  const t = String(text || '');
  const base = categoryLabels(rules, t, category, extra);
  const who = requester(rules, t);
  const labels = who === 'maid' ? maidLabels(rules, t, base) : base;
  const subs = {};
  for (const l of labels) if ((rules.subItems[l] || []).length > 1) subs[l] = subItem(rules, l, t);
  return { requester: who, labels, subs };
}
