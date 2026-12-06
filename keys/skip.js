// 🔑 키 서명 누락에서 뺄 메이드 (12/6 소장님): 노쇼 처리됐거나 지금 정비보고서(앱)에 방이 하나도 없는 분
//   야간 자동 배정으로 방을 받았다가 노쇼 → 방은 남은 분들께 갔는데, 옛 배정(plans)이 남아 「객실 시작함」으로 잡히던 문제
//   jd = jbr/{오늘} 문서 (정비보고서 앱). 없으면(엑셀 날) 아무도 안 뺌
export function skipNames(jd) {
  const out = {};
  if (!jd || jd.__err) return out;
  ((jd.asg && jd.asg.noshow) || []).forEach(n => { if (n) out[n] = 'noshow'; });
  const r = jd.r && typeof jd.r === 'object' ? jd.r : null;
  if (jd.src === 'app' && r && Object.keys(r).length) {
    const has = {};
    Object.keys(r).forEach(k => String((r[k] || [])[1] || '').split(',').map(x => x.trim()).filter(Boolean).forEach(n => { has[n] = 1; }));
    out.__has = has;   // 방이 있는 분 — 이 목록에 없으면 「배정 0개」
  }
  return out;
}
// 요약(K.summary 결과)에서 뺄 분을 걸러냄: 노쇼 · 배정 0개. 단 본인 이름으로 정비 기록(recs)이 하나라도 있으면 일하는 중 → 빼지 않음
export function dropSkipped(sum, sk, recs) {
  if (!sum || !sk) return sum;
  const has = sk.__has, worked = {};
  (Array.isArray(recs) ? recs : []).forEach(x => { const d = (x && x.data) || x; if (d && d.maid && d.status) worked[d.maid] = 1; });
  const gone = n => !worked[n] && ((n !== '__has' && !!sk[n]) || (!!has && !has[n]));
  const f = L => (L || []).filter(u => !gone(u.name));
  return Object.assign({}, sum, { unanswered: f(sum.unanswered), waiting: f(sum.waiting) });
}
