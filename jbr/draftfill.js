// 🪄 초안 자동 채우기 (2026-12-30 소장님) — 하비스 인디게이터 색 × 전날 정비보고서 → 방마다 상태. 화면 · 저장 없는 계산만
//   소장님 기준: 재실 · 외출은 모두 「4」 · 공실은 공실 · 청소지시(녹색)는 전날 정비보고서와 대조 — 전날 정비를 안 했으면 「3 미정비 이월」 · 전날 정비를 했는데 퇴실이면 「1 금일 퇴실」 · 재실은 「4 퇴실 예정」 · 사람은 연박(· 재입)만 표시
//   색: exitw_board/now = { at, day, ver, n, s: { 호실: 'o' 재실 | 'x' 외출 | 'g' 퇴실 | 'w' 공실 | 'e' 비상 } } — 판독 PC 0.8.0 이 씀 (규칙 v65)
export const FRESH = 8 * 60e3, MIN_ROOMS = 350;   // 소식이 8분 넘게 묵었거나 읽은 방이 350실 아래면 안 씀 (예전처럼 전 객실 4)
export const boardOk = (b, now) => !!(b && b.s && Math.abs(now - Number(b.at || 0)) < FRESH && Object.keys(b.s).length >= MIN_ROOMS);
// 그날 하비스 퇴실 감지: seen = 다시 재실로 되돌려지지 않음 · fresh = 그중 0시 뒤에 새로 나간 것 (감시를 켤 때 이미 녹색이던 「처음」 빼고)
export const seen = e => !!(e && e.hm && !(e.rv && e.rv.at > (e.at || 0))), fresh = e => seen(e) && e.from !== '처음';
// ⚡ 실시간 자동 반영과 안 엇갈리게 (12/30 소장님 「충돌 가능성도 봐줘」): 색 한 장(board.at)보다 나중에 온 감지가 있으면 그 감지가 지금 색
export function nowColor(c, e, at) {
  if (!e) return c; let t = Number(at) || 0, v = c;
  [[e.hm && e.at, 'g'], [e.cl && e.cl.at, 'w'], [e.uc && e.uc.at, 'g'], [e.rv && e.rv.at, 'o']].forEach(([a, x]) => { if (a && a > t) { t = a; v = x; } });
  return v;
}
// 🚧 일부러 미정비로 둔 방 (12/30 소장님): 정비완료(또는 공실)인데 시설 작업, 악취 때문에 전산에서 지시등을 띄워 둠 → 하비스는 퇴실과 같은 녹색
//   소장님 기준: 「밤새 한 번도 전산이 들어간 적이 없는데 지시등이 뜨는 건 넌센스」 → 정비 뒤 손님이 들어왔다 나간 감지가 없으면 퇴실이 아님
//   → 'no' = 손님 기록 없음(공실로 둠) · '?' = 판독 PC 를 껐다 켜서 모름(1 + 확인) · '' = 진짜 퇴실이거나 해당 없음. y = 전날 방, eY 전날 · eT 그날 감지
export const HOLD = '손님 기록이 없어 공실로 둠. 일부러 미정비로 둔 방인지 확인', HOLDQ = '판독이 끊겨 손님 기록을 모름. 일부러 미정비로 둔 방인지 확인', HOLDC = '정비완료가 풀린 방. 일부러 미정비로 둔 방인지 확인';
const at0 = x => (x && Number(x.at)) || 0;
export function held(y, eT, eY) {
  if (!y || y[5]) return ''; const st = String(y[0] || '');
  if (y[4] ? !(st === '1' || st === '3' || st === '4') : st !== '') return '';   // 정비완료된 방이거나 전날부터 공실이던 방만
  const late = e => seen(e) && at0(e) > at0(e.cl);                                // 정비(흰색) 뒤에 온 녹색 감지
  if (late(eT)) return eT.from === '처음' ? '?' : '';                             // 처음 = 감시를 켤 때 이미 녹색 → 그 사이를 못 봄
  if (!late(eY)) return 'no';
  if (y[4] && !at0(eY.cl)) return eY.from === '처음' || eY.rv ? '?' : 'no';       // 흰색이 된 적 없이 완료 → 그 감지는 정비 전에 나간 손님
  return eY.from === '처음' ? '?' : '';
}
// 전날 메모에 까닭이 적혀 있으면 같이 보여 줌 (이름은 안 넣음)
const why = y => { const m = ((y[2] || '') + ' ' + (y[3] || '')).match(/시설|악취|쉰내|회수|미정비/g); return m ? ' (전날 메모: ' + [...new Set(m)].join(', ') + ')' : ''; };
// 🛏 직원 투숙 방 (12/31 소장님 401호): 당직 · 하우스유즈는 전산 없이 써서 하비스에 안 잡힘 → 하비스 색을 믿지 않음
//   ⚠ 같은 판정이 네 곳: jbr/index.html dutyOf · cloud/functions/exitsrv.js · rm/app/app.js · 여기
export const DUTY_RX = /당직|하우스\s*유즈|house\s*use|(^|[^A-Za-z])H\s*[\/.\\]?\s*U(?![A-Za-z])/i;
export const dutyOf = t => (!DUTY_RX.test(String(t || '')) ? '' : /당직/.test(t) ? '당직' : '하우스유즈');
// 한 방: c 색 · y 전날 [상태, 정비자, 메모1, 메모2, 완료, 연박] · eT 그날 하비스 감지 → { v 상태('' = 공실), w 확인할 까닭 }
//   12/30 소장님 확인: 정비를 끝내면 하비스가 바로 흰색 · 단체 방도 손님이 있으면 주황 · 늦은 퇴실도 오후 3시까지(3시면 연박 아니면 퇴실로 확정)
//   occ = 지난번 채울 때 손님이 있던 방(4)이거나 이미 퇴실로 본 방(1) → 그 뒤 녹색이면 감지 기록이 아직 안 왔어도 진짜 퇴실
export function fillRoom(c, y, eT, eY, occ) {
  // 전날 정비완료(또는 공실) + 지금 공실 = 미판매 → 공실. 전날 정비가 안 끝난 방이 공실이면 서로 안 맞으니 공실로 두고 확인
  if (c === 'w') return { v: '', w: y && !y[4] && (y[0] || y[5]) ? '공실인데 전날 정비완료가 아님' : '' };
  if (c === 'o' || c === 'x') return { v: '4' };
  if (c === 'e') return { v: '4', w: '비상 벨 표시' };
  if (c !== 'g') return { v: '4', w: '색을 못 읽음' };
  if (!y) return { v: '1', w: '전날 보고서에 없음' };
  const st = String(y[0] || '');
  if (!y[4] && !y[5] && (st === '1' || st === '3' || st === '4')) return { v: '3', w: fresh(eT) ? '이월인데 0시 뒤 퇴실 감지' : eY && eY.uc && at0(eY.uc) > at0(eY.cl) && at0(eY.cl) > at0(eY) ? HOLDC + why(y) : '' };
  const h = occ ? '' : held(y, eT, eY); if (h) return h === 'no' ? { v: '', w: HOLD + why(y) } : { v: '1', w: HOLDQ + why(y) };
  return { v: '1' };   // 전날 정비완료 · 공실(팔린 뒤 나감) · 연박 · 재실(하루 더 묵고 나감, 12/30 14:47 소장님 「1번으로」)
}
// 전체: rooms 순서대로 v 한 글자씩 ('4' '3' '1' '0' 공실 '-' 기간 작업 · 장기 투숙 'x' 사람이 표시함). keep(호실) → '-' | 'x' = 자동으로 안 채움
export function fillAll(o) {
  const r = {}, chk = []; let v = '';
  o.rooms.forEach(k => { k = String(k); const kp = o.keep && o.keep(k); if (kp) { v += kp; return; }
    const f = fillRoom(nowColor(o.s[k], (o.xt || {})[k], o.at), (o.prev || {})[k], (o.xt || {})[k], (o.xy || {})[k], !!(o.occ && o.occ(k)));
    if (o.duty && o.duty(k)) { if (f.v !== '3') f.v = '4'; f.w = '당직, 하우스유즈 방. 전산에 안 잡혀 퇴실 예정으로 둠'; }   // 공실로 채우면 직원이 있는 방이 빈 방으로 보임
    else if (f.v === '' && !f.w && o.dutyY && o.dutyY(k)) f.w = '어제 당직, 하우스유즈로 적힌 방. 직원이 아직 있는지 확인';
    r[k] = f.v; v += f.v || '0'; if (f.w) chk.push({ r: k, w: f.w }); });
  return { r, v, chk, n: count(v) };
}
// 0시 전에 채운 초안 = 전날 정비가 아직 안 끝난 때 것 → 새벽에 한 번 더 맞춰야 함 (12/30 소장님 「실수로 주간에 누르면?」)
export const early = (dr, ds) => !!(dr && dr.at && Number(dr.at) < Date.parse(ds + 'T00:00:00+09:00'));
export const count = v => { const n = { g: 0, c: 0, o: 0, e: 0 }; for (const c of v) if (c === '0') n.g++; else if (c === '3') n.c++; else if (c === '1') n.o++; else if (c === '4') n.e++; return n; };
// 사람이 손댄 방인지: 자동으로 넣은 값 그대로면 안 손댄 것. 한 번 손댄 방('x')은 그 뒤로도 안 건드림. 자동으로 넣은 적 없으면(앞날 미리 표기 등) 4 그대로인 방만. 시설 메모 방은 늘 그대로 둠
//   ap = 정비보고서가 하비스 퇴실 감지로 스스로 4 → 1 로 바꾼 방 (사람이 바꾼 게 아님)
export function touched(x, c, ap) {
  if (!x || c === 'x') return true;
  if (x[1] || x[4] || x[5] || /시설/.test((x[2] || '') + (x[3] || ''))) return true;
  const st = String(x[0] || ''), was = !c || c === '-' ? '4' : c === '0' ? '' : c;
  return !(st === was || (ap && st === '1' && was === '4'));
}
