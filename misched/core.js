// hub/misched/core.js — 🧹 미화 · 🧖 사우나 근무 편성: 계산만 (화면 · 저장소 모름, node 시험 가능)
// 종이 양식과 같은 글자: handatt.js KINDS (미화 P/A 스케줄 · 사우나 출근부). 한 달 = 문서 하나 misched/{part}_{YYYY-MM}
//   doc = { part, ym, rows: [{ id, name, grp, base, v: [그달 날수만큼 글자] }], min, sent: { at, by } | null, upd, updBy }
import { KINDS, nDays, wdOf, isHol, norm, counts } from '../handatt.js?v=2026.12.26-1';
export { KINDS, nDays, wdOf, isHol, norm, counts };

export const PARTS = {
  mihwa: { t: '미화', ic: '🧹', base: 'A', rest: ['주', '연', '공', '대휴'], grps: ['외부조', '내부조', '객실', '지원', '로비조', '공조'], gl: '조' },
  sauna: { t: '사우나', ic: '🧖', base: 'A', rest: ['/'], grps: ['캐셔', '남탕', '여탕'], gl: '직무', blank: true, open: true }   // 12/5 소장님: 사우나 = 빈칸에서 근무자가 직접 표기 · 누구나 편성
};
export const WD = '일월화수목금토';
export const workCodes = part => KINDS[part].codes.filter(c => c && !KINDS[part].rest.includes(c) && !/^교/.test(c) && c !== '교육');
export const isRest = (part, c) => KINDS[part].rest.includes(c);
export const isWork = (part, c) => !!c && !isRest(part, c);
export const shiftYm = (ym, n) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
let seq = 0; export const newId = () => 'p' + Date.now().toString(36) + (seq++).toString(36);

// 쉬는 날 넣기: 고른 글자(brush)로 칸을 누르면 그 글자 · 같은 글자를 또 누르면 다시 근무 (사우나는 / 하나)
// 12/5 소장님: 미화 쉬는 글자 주 · 연 · 공 · 대휴 넷
export function cycle(part, base, cur, brush) {
  const R = PARTS[part].rest, b = R.includes(brush) ? brush : R[0];
  return cur === b ? mainOf(part, base) : b;
}

// 월요일 시작 주 (달 안쪽만): [{ from, to }] (1부터)
export function weeksOf(ym) {
  const nd = nDays(ym), out = []; let from = 1;
  for (let d = 1; d <= nd; d++) if (wdOf(ym, d) === 0 || d === nd) { out.push({ from, to: d }); from = d + 1; }
  return out;
}
export const weekOfDay = (ym, d) => weeksOf(ym).findIndex(w => w.from <= d && d <= w.to);

// 기본 근무조 「A+C」 = A 또는 C 를 할 수 있는 분 (12/5 소장님: A 와 C 를 같이가 아니라 둘 중 하나). 첫 글자 = 평소 근무
export const mainOf = (part, b) => String(b || '').split('+').filter(Boolean)[0] || PARTS[part].base;
export const canDo = b => String(b || '').split('+').filter(Boolean);
export function emptyDoc(part, ym) { return { part, ym, rows: [], min: null, sent: null }; }
export function newRow(part, ym, o = {}) {
  const base = o.base || (PARTS[part].blank && o.base === '' ? '' : PARTS[part].base), m = PARTS[part].blank ? '' : mainOf(part, base);
  return { id: newId(), name: o.name || '', grp: o.grp || '', base, v: Array.from({ length: nDays(ym) }, (_, i) => (o.v && o.v[i]) || m) };
}

// 새 달: 지난달 사람 · 조 · 기본 근무 그대로 + 지난달 마지막 7일의 요일별 글자를 이어 감 (주휴 요일이 같게)
export function newMonth(part, ym, prev) {
  const D = emptyDoc(part, ym), nd = nDays(ym);
  if (!prev || !prev.rows) return D;
  D.min = prev.min == null ? null : prev.min;
  const pn = nDays(prev.ym);
  prev.rows.forEach(r => {
    if (!r.name || (r.v || []).includes('퇴사')) return;
    const byWd = {};
    for (let d = Math.max(1, pn - 6); d <= pn; d++) byWd[wdOf(prev.ym, d)] = r.v[d - 1];
    const v = Array.from({ length: nd }, (_, i) => { const c = byWd[wdOf(ym, i + 1)]; return PARTS[part].blank ? (r.alba ? PARTS[part].rest[0] : '') : c === '주' || c === '/' ? c : mainOf(part, r.base); });
    const nr = { id: newId(), name: r.name, grp: r.grp || '', base: r.base || PARTS[part].base, v }; if (r.alba) nr.alba = true;   // 12/5 아르바이트 = 새 달도 휴무를 깔고 시작
    D.rows.push(nr);
  });
  return D;
}

// 지난주 그대로: 이 주 각 날 = 7일 전 같은 사람 글자 (달 첫 주는 지난달 문서에서). 바뀐 칸 수를 돌려줌
export function copyPrevWeek(doc, wi, prevDoc) {
  const W = weeksOf(doc.ym)[wi]; if (!W) return 0;
  let n = 0;
  const pByName = {}; (prevDoc && prevDoc.rows || []).forEach(r => { if (r.name) pByName[r.name] = r; });
  const pn = prevDoc ? nDays(prevDoc.ym) : 0;
  doc.rows.forEach(r => {
    for (let d = W.from; d <= W.to; d++) {
      const s = d - 7;
      let c = null;
      if (s >= 1) c = r.v[s - 1];
      else if (pByName[r.name] && pn + s >= 1) c = pByName[r.name].v[pn + s - 1];
      if (c == null || c === '' || c === '퇴사') continue;
      if (r.v[d - 1] !== c) { r.v[d - 1] = c; n++; }
    }
  });
  return n;
}

export const dayCount = (doc, d) => doc.rows.filter(r => r.name && isWork(doc.part, r.v[d - 1])).length;
export function personCount(doc, r) {
  const o = { work: 0 }; PARTS[doc.part].rest.forEach(k => { o[k] = 0; });
  r.v.forEach(c => { if (isWork(doc.part, c)) o.work++; else if (c in o) o[c]++; });
  return o;
}
// 12/5 소장님: 사우나는 하루 근무 인원이 정해져 있음 → 전체(min) + 직무별(minJ: {캐셔, 남탕, 여탕}) 모자라면 경고, 확정 막기
export function lack(doc, d) {
  const out = [], n = dayCount(doc, d);
  if (doc.min > 0 && n < doc.min) out.push({ j: '전체', n, m: doc.min });
  const J = doc.minJ || {};
  Object.keys(J).forEach(j => { if (!(J[j] > 0)) return; const k = doc.rows.filter(r => r.name && r.grp === j && isWork(doc.part, r.v[d - 1])).length; if (k < J[j]) out.push({ j, n: k, m: J[j] }); });
  return out;
}
export const short = (doc, d) => lack(doc, d).length > 0;
export const lackDays = doc => Array.from({ length: nDays(doc.ym) }, (_, i) => ({ d: i + 1, x: lack(doc, i + 1) })).filter(o => o.x.length);
export const lackWord = x => x.map(o => `${o.j} ${o.m - o.n}명`).join(' · ');
export const hasMin = doc => doc.min > 0 || Object.values(doc.minJ || {}).some(v => v > 0);


