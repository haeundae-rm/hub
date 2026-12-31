// 📱 보내기 전 전체 확인 (2026-12-31 소장님 「레포트가 휴대폰으로 들어갈 때는 필히 전체 한번 다시 확인하게」)
//   메이드 휴대폰으로 보내기 직전에 지금 정비보고서 전 객실을 지금 하비스 색 · 전날 정비보고서와 맞춰 봄. 읽기만 하고 아무것도 안 고침
//   발단: 2215호 손님이 계신데 「전날 퇴실, 미정비 이월」로 뜸 (판독 PC 를 바꾸는 사이 입실)
import * as DF from './draftfill.js?v=2026.12.31-5';
const prevDay = ds => new Date(Date.parse(ds + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
const seoul = now => new Date(now + 9 * 3600e3).toISOString().slice(0, 10);
const ST = { 1: '퇴실', 2: '재실', 3: '이월', 4: '퇴실 예정' };
// 계산만. r 오늘 방들 {호실: [상태, 정비자, 메모1, 메모2, 완료, 연박]} · y 전날 방들 · s 하비스 색 {호실: 색} · at 색 시각 · xt 오늘 감지
//   → bad = 손님이 계신데 나간 방으로 적힌 방 (들어가면 안 됨) · chk = 서로 안 맞아 볼 방 · n = 맞춰 본 방 수
export function compare({ r, y, s, at, xt, late }) {
  const bad = [], chk = [], duty = []; let n = 0;
  Object.keys(r || {}).forEach(k => {
    const a = r[k]; if (!Array.isArray(a)) return;
    const st = String(a[0] || ''), nm = a[1], done = !!a[4], yl = !!a[5], c = DF.nowColor((s || {})[k], (xt || {})[k], at); n++;
    const add = (L, w) => L.push({ r: k, nm: nm || '', w });
    if (done) return;                                                             // 정비가 끝난 방은 새 손님이 드셔도 맞음
    const yr = (y || {})[k], yMij = !!yr && !yr[4] && !yr[5] && /^[134]$/.test(String(yr[0] || ''));
    if (c === 'o' || c === 'x' || c === 'e') {
      if (st === '1' || st === '3') add(bad, '「' + ST[st] + '」인데 하비스는 ' + (c === 'o' ? '재실' : c === 'x' ? '외출' : '비상 벨'));
      else if (!st && !yl && nm) add(bad, '공실인데 하비스는 ' + (c === 'o' ? '재실' : c === 'x' ? '외출' : '비상 벨'));
      return;
    }
    const dk = DF.dutyOf((a[2] || '') + '\n' + (a[3] || '')), l = (late || {})[k];   // 🛏 전산 없이 쓰는 방: 하비스 색과 안 맞는 게 당연 → 퇴실 확인 전인지만 봄
    if (dk) { if (nm && !(l && l.duty && l.out)) add(duty, dk); return; }
    if (!nm) return;                                                              // 아래는 메이드에게 가는 방만
    if (c === 'g') { if (st === '2' || (yl && st !== '1' && st !== '3')) add(chk, '「' + (ST[st] || '연박') + '」인데 하비스는 퇴실'); else if (st === '3' && !yMij) add(chk, '「이월」인데 전날 미정비 기록이 없음'); return; }
    if (c === 'w') { if (/^[1-4]$/.test(st)) add(chk, '「' + ST[st] + '」인데 하비스는 공실'); return; }
    add(chk, '하비스 색을 못 읽음');
  });
  const by = (a, b) => a.r - b.r; return { bad: bad.sort(by), chk: chk.sort(by), duty: duty.sort(by), n };
}
// 저장소에서 지금 값을 새로 읽어 맞춰 봄 → { ok: 맞춰 봤음, why: 못 맞춘 까닭 'day' | 'board', bad, chk, n }
export async function sendCheck(S, ds, now) {
  now = now || Date.now(); if (ds !== seoul(now)) return { ok: false, why: 'day', bad: [], chk: [], n: 0 };
  const g = async p => { try { const x = await S.get(p); return x && !x.__err ? x : null; } catch (e) { return null; } };
  const [d, y, b, x, l] = await Promise.all([g('jbr/' + ds), g('jbr/' + prevDay(ds)), g('exitw_board/now'), g('exitw/' + ds), g('meta/late_' + ds)]);
  if (!d || !d.r || !DF.boardOk(b, now)) return { ok: false, why: 'board', bad: [], chk: [], n: 0 };
  return Object.assign({ ok: true }, compare({ r: d.r, y: y && y.r, s: b.s, at: b.at, xt: (x && x.rooms) || {}, late: (l && l.rooms) || {} }));
}
// 확인 창에 넣을 글과 단추
const list = (L, m) => L.slice(0, m).map(o => '· ' + o.r + '호' + (o.nm ? ' (' + o.nm + ')' : '') + ' ' + o.w).join('\n') + (L.length > m ? '\n· 그 밖에 ' + (L.length - m) + '실: ' + L.slice(m).map(o => o.r).join(', ') : '');
export function words(q) {
  if (q.why === 'day') return { t: '· 아직 오늘이 아니어서 하비스와는 못 맞춰 봐요. 그날 아침에 정비보고서를 한 번 더 봐 주세요', btn: '보내기', stop: false };
  if (!q.ok) return { t: '⚠ 하비스 판독 소식이 없어 전체 확인을 못 했어요\n· 1 퇴실, 3 이월인 방에 손님이 안 계신지 하비스에서 직접 확인한 뒤 보내세요', btn: '직접 확인함, 보내기', stop: true };
  const h = [], du = (q.duty || []).length ? '\n\n🛏 직원 투숙 방 ' + q.duty.length + '실\n' + list(q.duty, 6) + '\n· 직원 퇴실을 확인하고 「1」을 넣기 전까지 메이드 휴대폰에 「들어가지 마세요」로 떠요' : '';
  if (q.bad.length) h.push('⛔ 손님이 계신데 나간 방으로 적힌 방 ' + q.bad.length + '실\n' + list(q.bad, 8));
  if (q.chk.length) h.push('⚠ 하비스와 안 맞는 방 ' + q.chk.length + '실\n' + list(q.chk, 6));
  if (!h.length) return { t: '✅ 전 객실 ' + q.n + '실을 지금 하비스와 맞춰 봤어요. 안 맞는 방이 없어요' + du, btn: '보내기', stop: false };
  return { t: h.join('\n\n') + du + '\n\n「돌아가기」로 고친 뒤 다시 보내는 게 안전해요', btn: '그대로 보내기', stop: true };
}
