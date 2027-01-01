// 🟢 퇴실 감지 → 정비보고서 · 메이드 알림을 서버가 (2026-12-24 소장님 「퇴실 알림을 서버로 옮기기」) — 계산 부분 (Firebase 없이 시험)
//   지금은 정비보고서 창이 열려 있어야 hub/jbr/index.html 의 xwAuto · xwCarry 가 처리함 → 같은 규칙을 서버에
//   ⚠ 규칙을 고칠 땐 두 곳을 같이 (jbr/index.html xwAuto · xwCarry / 이 파일). 시험: test/exitsrv_test.js
//   단계 meta/exit_srv.mode: 없음 · 'shadow' = 계산만 하고 창이 한 일과 비교 (meta/exit_state) / 'live' = 서버가 처리, 창은 쉼 / 'off'
'use strict';

const HOLD = 20e3;            // 녹색이 20초 넘게 이어진 방만 메이드 알림 (XWN_HOLD)
const NM_HOLD = 150e3;       // 감지 뒤 정해지거나 바뀐 담당은 2분 반 뒤 알림 (배정이 메이드 앱에 들어간 뒤)
const UC_WIN = 10 * 60e3;     // 자동 정비완료 뒤 10분 안에 다시 녹색이면 완료 풂
const LATE_CMP = 3 * 60e3;    // 서버가 정한 뒤 3분이 지나도 창 표시가 없으면 「창이 안 함」
const STAGES = ['ap', 'rap', 'cap', 'ucp', 'an'];

const seoulDay = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
const prevDay = d => new Date(Date.parse(d + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
const dayId = id => /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(String(id || ''));
const modeOf = s => (s && s.mode === 'live' ? 'live' : s && s.mode === 'off' ? 'off' : 'shadow');
const obj = a => (Array.isArray(a) ? { st: String(a[0] || ''), nm: String(a[1] || ''), m1: a[2] || '', m2: a[3] || '', done: !!a[4], yl: !!a[5] } : null);
const pack = x => [x.st || '', x.nm || '', x.m1 || '', x.m2 || '', x.done ? 1 : 0, x.yl ? 1 : 0];
// 🛏 직원 투숙 방(당직 · 하우스유즈, 12/31): 전산 없이 써서 하비스 색을 안 믿음 — jbr/index.html dutyNeed 와 같게
const DUTY_RX = /당직|하우스\s*유즈|house\s*use|(^|[^A-Za-z])H\s*[\/.\\]?\s*U(?![A-Za-z])/i;
const dutyNeed = x => !!x && (!!x.nm || /^[1-4]$/.test(x.st)) && DUTY_RX.test(x.m1 + '\n' + x.m2);
const canDone = x => /^[1-4]$/.test(x.st) || /간단/.test(x.st);
const rvOn = e => !!(e.rv && e.rv.at && e.rv.at > (e.at || 0));
const clOn = e => !!(e.cl && e.cl.at && e.cl.at > (e.at || 0));

// 🟠 미정비 입실 (1/1): 퇴실 뒤 청소중 빗자루가 켜졌던 방에 손님이 들면 「1」 그대로 — jbr/index.html 과 같게
const cleanedIn = (e, m) => !!(m && m.at && e.rv && m.at >= (e.at || 0) - (e.from === '처음' ? 60e3 : 0) && m.at <= e.rv.at);
// 1/1 14:18 2502호: 옛 버전으로 켜 둔 다른 창이 같은 순간 「4」로 되돌림 → 8초 기다렸다 「1」로 바로잡음. rap 'mi2' = 바로잡기 끝 (그 뒤 사람이 누른 4는 그대로 둠)
const mijFix = (e, x, rap, pst, cl, m, now) => { const t = now - (e.rv ? e.rv.at : 0); return !!x && x.st === '4' && !x.done && pst === '4' && !cl && t >= 8e3 && ((rap === '1' && t < 10 * 60e3) || (rap === 'mi' && t < 90e3)) && cleanedIn(e, m); };

/**
 * 한 번 계산 (xwAuto 와 같은 순서). now, r = jbr 방들 {호실: [6칸]}, xw = exitw/{날}.rooms, late = meta/late_{날}.rooms,
 * seen = {호실: {at, t}} 서버가 그 감지를 처음 본 시각 (판독 PC 시계가 앞서도 일찍 안 나가게)
 * → { ch, mark, nt, late, seen, wait(ms, 20초를 기다리는 방이 있으면) }
 */
function step({ now, r, xw, late, seen, asg, mk }) {   // mk = maidpos/now.rooms (오늘 것)
  const draft = !!(asg && asg.put && !asg.sentAt);   // 초안(「📱 보내기」 전)이면 메이드 알림은 기다림
  const ch = {}, mark = {}, nt = {}, lt = {}, sn = {}; let wait = 0;
  Object.keys(xw || {}).forEach(k => {
    const e = xw[k]; if (!e) return;
    const x = obj((r || {})[k]), m = {};
    const edit = f => { const b = ch[k] ? ch[k].b : pack(x); f(x); ch[k] = { b, a: pack(x) }; };
    const rv = rvOn(e), cl = clOn(e);
    if (dutyNeed(x)) { const l = (late || {})[k] || {};
      if (e.hm && !e.ap) m.ap = 'duty'; if (rv && !e.rap) m.rap = 'duty'; if (e.hm && e.at && e.anAt !== e.at) { m.anAt = e.at; m.an = 'duty'; }
      if (e.cl && e.cl.at && !e.cap) { if (l.duty && l.out && e.cl.at > l.outAt && x.nm && !x.done && canDone(x)) { edit(y => { y.done = true; }); m.cap = '1'; } else m.cap = 'duty'; }
      if (Object.keys(m).length) mark[k] = m; return; }
    if (e.hm && (!e.ap || e.ap === 'duty')) {
      if (x && (x.st === '4' || x.st === '2')) { m.ap = '1'; m.pst = x.st + (x.yl ? 'y' : ''); edit(y => { y.st = '1'; y.yl = false; }); }
      else m.ap = x ? 'st' + (x.st || '0') : 'none';
    }
    if (rv && (!e.rap || e.rap === 'duty')) {
      const ap = m.ap || e.ap, pst = m.pst || e.pst;
      if (x && ap === '1' && pst === '4' && x.st === '1' && !x.done && !cl && cleanedIn(e, (mk || {})[k.replace(/^0+/, '')])) m.rap = 'mi';
      else if (x && ap === '1' && pst && x.st === '1' && !x.done && !cl) { edit(y => { y.st = pst.charAt(0); y.yl = pst.charAt(1) === 'y'; }); m.rap = '1'; }
      else m.rap = !x ? 'none' : cl ? 'cl' : ap !== '1' ? 'noap' : x.done ? 'done' : 'st' + (x.st || '0');
    }
    { const rp = m.rap || e.rap; if (rv && mijFix(e, x, rp, e.pst, cl, (mk || {})[k.replace(/^0+/, '')], now)) { edit(y => { y.st = '1'; y.yl = false; }); m.rap = rp === 'mi' ? 'mi2' : 'mi'; } }
    if (e.cl && e.cl.at && (!e.cap || e.cap === 'duty')) {
      if (x && x.nm && !x.done && canDone(x)) { edit(y => { y.done = true; }); m.cap = '1'; }
      else m.cap = !x ? 'none' : x.done ? 'done' : !x.nm ? 'nomaid' : 'st' + (x.st || '0');
    }
    if (e.uc && e.uc.at && e.cl && e.cl.at && e.uc.at > e.cl.at && !e.ucp) {
      const cap = m.cap || e.cap;
      if (x && cap === '1' && x.done && e.uc.at - e.cl.at <= UC_WIN) { edit(y => { y.done = false; }); m.ucp = '1'; }
      else m.ucp = !x ? 'none' : cap !== '1' ? 'nocap' : !x.done ? 'notdone' : 'late';
    }
    if (e.hm && e.at) {
      const s = seen && seen[k] && seen[k].at === e.at ? Object.assign({}, seen[k]) : { at: e.at, t: now, nm: (x && x.nm) || '', n: 0 }; sn[k] = s;
      const nm = (x && x.nm) || ''; if (s.nm == null) { s.nm = nm; s.n = 0; } if (s.nm !== nm) { s.nm = nm; s.n = now; }
      const nmOk = !draft && (!nm || now - s.n >= NM_HOLD);
      const left = Math.max(e.at + HOLD - now, s.t + HOLD - now), held = left <= 0, l = (late || {})[k];
      const okRoom = x && x.nm && !x.done && !cl, first = e.from === '처음';
      if (!rv && e.anAt !== e.at) {
        if (held && nmOk) { if (okRoom) nt[k] = { hm: e.hm, at: e.at, first, carry: false };
          m.anAt = e.at; m.an = okRoom ? '1' : !x ? 'none' : x.done ? 'done' : !x.nm ? 'nomaid' : 'cl'; }
        else if (!held) wait = Math.max(wait, left);
      } else if (!rv && (e.an === 'nomaid' || e.an === 'duty') && okRoom && nmOk) { nt[k] = { hm: e.hm, at: e.at, first, carry: false }; m.anAt = e.at; m.an = '1'; m.an2 = 1; }   // 창도 같음(12/27): 감지 때 배정이 없던 방에 나중에 메이드가 정해지면 그때 보냄 (30분 지난 소식은 카드만, rmpush FRESH)
      else if (rv && e.an === '1' && e.anAt === e.at && e.rvn !== e.rv.at) { nt[k] = null; m.rvn = e.rv.at; }
      if (l && !l.out && !first && !rv && !cl && x && x.st === '1' && !x.done && e.at > (l.set || 0) && l.xa !== e.at) {
        if (held) lt[k] = Object.assign({}, l, { out: true, outAt: e.at, outHm: e.hm, outBy: '하비스 자동', auto: true, xa: e.at }); else wait = Math.max(wait, left);
      } else if (l && l.out && l.auto && l.outAt === e.at && rv && !cl && !(x && x.done)) lt[k] = Object.assign({}, l, { out: false, outAt: 0, outHm: '', outBy: '하비스 자동', auto: false, xa: e.at });
    }
    if (Object.keys(m).length) mark[k] = m;
  });
  return { ch, mark, nt, late: lt, seen: sn, wait };
}

// ⏩ 미정비 이월 (xwCarry 와 같음): 「3 이월」(또는 어제 퇴실한 채 그대로인 4 · 1) + 배정 + 미완료 방 → 메이드 카드만 (소리 없음)
//   ❗ 12/31 2215호: 소장님 조건 「지금 하비스가 녹색 + 전날 미정비」 둘 다일 때만. yr = 전날 정비보고서 방들, board = exitw_board/now — 8분 넘게 묵었거나 350실 아래면 못 믿음(jbr/draftfill.js boardOk 와 같음) → 안 띄움
const mij = a => !!a && !a[4] && !a[5] && /^[134]$/.test(String(a[0] || ''));   // 전날 1 · 3 · 4 인데 정비완료 아님
function carry({ now, r, xt, xy, cur, board, yr }) {
  const put = {}, bs = board && board.s && Math.abs(now - Number(board.at || 0)) < 8 * 60e3 && Object.keys(board.s).length >= 350 ? board.s : null;
  Object.keys(r || {}).forEach(k => {
    const x = obj(r[k]), c = (cur || {})[k], t = (xt || {})[k], y = (xy || {})[k]; if (x && dutyNeed(x)) { if (c) put[k] = null; return; } if (!x || (c && c.hm)) return;
    const src = t && (t.hm || t.rv) ? t : y, left = !!(y && y.hm && !rvOn(y) && !(clOn(y) && !(y.uc && y.uc.at > y.cl.at)) && !(t && (t.hm || t.rv || t.cl))),
      green = !!bs && bs[k] === 'g' && mij((yr || {})[k]),
      want = !x.yl && !!x.nm && green && ((x.st === '3' && !(src && rvOn(src))) || ((x.st === '4' || x.st === '1') && left));
    if (want && !x.done && !(c && c.carry)) put[k] = { carry: true, first: true, at: now };
    else if (!want && c && c.carry) put[k] = null;
  });
  return put;
}
const any = o => Object.keys(o).length > 0;
const hasWork = (s, c) => any(s.ch) || any(s.mark) || any(s.nt) || any(s.late) || any(c || {});

// ---- 계산만 하는 단계: 창이 이미 고친 방은 창이 고치기 전 값으로 돌려 놓고 서버 혼자 정해 봄 → 창 결과와 비교
const keyOf = (s, e) => (s === 'rap' ? (e.rv && e.rv.at) : s === 'cap' ? (e.cl && e.cl.at) : s === 'ucp' ? (e.uc && e.uc.at) : e.at) || 0;
function shadow({ now, day, r, xw, late, st, asg, mk }) {
  const old = st && st.day === day ? st : { day, dec: {}, seen: {}, days: (st && st.days) || {} };
  const dec = JSON.parse(JSON.stringify(old.dec || {})), R2 = Object.assign({}, r), X2 = {}, L2 = {};
  Object.keys(xw || {}).forEach(k => {
    const e = xw[k]; if (!e) return;
    const d = dec[k] = dec[k] || {};
    STAGES.forEach(s => { if (d[s] && d[s].k !== keyOf(s, e)) delete d[s]; });
    if (d.lt && d.lt.k !== (e.at || 0)) delete d.lt;
    const x = obj((r || {})[k]), o = {}; ['hm', 'at', 'from', 'rv', 'cl', 'uc'].forEach(f => { if (e[f] != null) o[f] = e[f]; });
    if (d.ap) { o.ap = d.ap.v; if (d.ap.pst) o.pst = d.ap.pst; }
    if (d.rap) o.rap = d.rap.v; if (d.cap) o.cap = d.cap.v; if (d.ucp) o.ucp = d.ucp.v;
    if (d.an) { o.an = d.an.v; o.anAt = e.at; if (rvOn(e)) o.rvn = e.rv.at; }
    if (x) {
      const w = s => e[s] === '1', me = s => !!(d[s] && d[s].v === '1');
      // 뒤 단계부터 거꾸로: 창이 했는데 서버는 아직 안 정한 것 = 되돌려 놓음, 서버가 정했는데 창이 아직인 것 = 한 셈 침
      if (w('ucp') && !d.ucp) x.done = true; else if (me('ucp') && !e.ucp) x.done = false;
      if (w('cap') && !d.cap) x.done = false; else if (me('cap') && !e.cap && !d.ucp) x.done = true;
      if (w('rap') && !d.rap) { x.st = '1'; x.yl = false; } else if (me('rap') && !e.rap && d.ap) { x.st = d.ap.pst.charAt(0); x.yl = d.ap.pst.charAt(1) === 'y'; }
      if (w('ap') && !d.ap && e.pst) { x.st = e.pst.charAt(0); x.yl = e.pst.charAt(1) === 'y'; } else if (me('ap') && !e.ap && !d.rap) { x.st = '1'; x.yl = false; }
      R2[k] = pack(x);
    }
    X2[k] = o;
    const l = (late || {})[k]; if (l) L2[k] = l.xa === e.at && l.auto && !d.lt ? Object.assign({}, l, { out: false, auto: false, xa: 0 }) : d.lt ? Object.assign({}, l, { xa: e.at, auto: false }) : l;
  });
  const s = step({ now, r: R2, xw: X2, late: L2, seen: old.seen, asg, mk });
  Object.keys(s.mark).forEach(k => STAGES.forEach(q => { const m = s.mark[k]; if (!m[q]) return; const v = { v: m[q], k: keyOf(q, xw[k]), t: now }; if (m.pst && q === 'ap') v.pst = m.pst; if (q === 'an' && m.an2) v.more = 1; dec[k][q] = v; }));
  Object.keys(s.late).forEach(k => { if (s.late[k].out) dec[k].lt = { v: '1', k: xw[k].at || 0, t: now }; });
  // 비교
  const sum = { same: 0, diff: 0, only: 0, more: 0, wait: 0, list: [] };
  Object.keys(dec).forEach(k => { const e = (xw || {})[k]; if (!e) return; STAGES.concat('lt').forEach(q => {
    const d = dec[k][q]; if (!d) return;
    const l = (late || {})[k], w = q === 'lt' ? (l && l.xa === e.at ? '1' : '') : q === 'an' ? (e.anAt === e.at ? e.an : '') : e[q];
    if (d.v !== '1' && w !== '1') return;                          // 둘 다 할 일 없음
    const it = kind => { sum[kind]++; if (kind !== 'same') sum.list.push({ r: k, s: q, v: d.v, w: w || '', t: d.t, k: kind }); };
    if (d.more) return it('more');
    if (!w) { if (now - d.t > LATE_CMP) it('only'); else sum.wait++; return; }
    it(d.v === w ? 'same' : 'diff');
  }); });
  sum.list = sum.list.sort((a, b) => b.t - a.t).slice(0, 40);
  const days = Object.assign({}, old.days, { [day]: { same: sum.same, diff: sum.diff, only: sum.only, more: sum.more } });
  Object.keys(days).sort().slice(0, -7).forEach(d => { delete days[d]; });
  const next = { day, dec, seen: s.seen, days, sum };
  const sig = o => JSON.stringify([o.dec, o.seen, o.sum, o.day], (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((a, q) => { a[q] = v[q]; return a; }, {}) : v));
  return { next, changed: !st || sig(st) !== sig(next), wait: s.wait };
}

module.exports = { step, carry, shadow, hasWork, seoulDay, prevDay, dayId, modeOf, HOLD };
