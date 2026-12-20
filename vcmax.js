// 🏨 체크인 전 최대 VC (2026-12-20 소장님): 아침 6시 ~ 14:00 직전 exitw/hb.vc(판독 PC, 흰색 = 공실 칸 수) 중 가장 큰 값
//   → meta/vcmax_{YYYY-MM-DD} = { date, vc, at, from(그날 처음 본 시각), by } (meta 는 관리자 쓰기 — 규칙 변경 없음)
//   허브 · 정비보고서가 exitw/hb 를 들을 때마다 불러 줌. 더 큰 값일 때만 씀 (하루 몇 번)
const KNOWN = {};
export const dayOf = ms => new Date(Number(ms) + 9 * 36e5).toISOString().slice(0, 10);
export const minOf = ms => { const t = new Date(Number(ms) + 9 * 36e5); return t.getUTCHours() * 60 + t.getUTCMinutes(); };
export const inWindow = ms => { const m = minOf(ms); return m >= 6 * 60 && m < 14 * 60; };
export async function keepVcMax(S, hb, who, now) {
  try {
    if (!hb || typeof hb.vc !== 'number' || !hb.at) return false;
    const at = Number(hb.at), t = now || Date.now();
    if (Math.abs(t - at) > 5 * 60e3 || !inWindow(at)) return false;   // 오래된 값 · 시간 밖은 안 셈
    const d = dayOf(at);
    if (KNOWN[d] == null) { let x = null; try { x = await S.get('meta/vcmax_' + d); } catch (e) {} KNOWN[d] = x && typeof x.vc === 'number' ? { vc: x.vc, from: Number(x.from || x.at) } : { vc: -1, from: at }; }
    if (hb.vc <= KNOWN[d].vc) return false;
    KNOWN[d] = { vc: hb.vc, from: Math.min(KNOWN[d].from || at, at) };
    await S.set('meta/vcmax_' + d, { date: d, vc: hb.vc, at, from: KNOWN[d].from, by: String(who || '').slice(0, 20) });
    return true;
  } catch (e) { return false; }
}
