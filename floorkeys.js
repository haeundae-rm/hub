// 🛏 층별 담당(A키 · B키) 한 곳에서 (2026-12-20 소장님: 「층별 담당 현황」을 고쳤는데 정비보고서 카드 담당층이 그대로)
//   으뜸 = floors/current (허브 → 층별 담당 현황, 소장 · 부소장이 고침). 정비보고서 카드 · 자동 배정 · 키즈 18층 제외가 모두 이것을 먼저 봄
//   floors/current 가 아직 없을 때만 예전 meta/assign.cfg aKey · bKey (없으면 엔진 기본값)
export function floorKeys(doc) {
  const rows = doc && Array.isArray(doc.rows) ? doc.rows : null;
  if (!rows || !rows.length) return null;
  const noB = (doc.noB || []).map(Number), aKey = {}, bKey = {}, nm = v => String(v || '').trim();
  rows.forEach(r => { const f = +(r && r.f); if (!f) return; const a = nm(r.a), b = nm(r.b);
    if (a) aKey[f] = a; if (b && !noB.includes(f)) bKey[f] = b; });
  return Object.keys(aKey).length + Object.keys(bKey).length ? { aKey, bKey } : null;
}
