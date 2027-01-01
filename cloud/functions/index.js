// 해운대 객실 앱 서버 함수 (Cloud Functions for Firebase, 2세대) — 2026-11-22 처음
// 배포: Google Cloud Shell 에서 소장님 로그인으로 (키 파일 없음). 방법은 cloud/README.md
// 서울(asia-northeast3) = Firestore 와 같은 곳. 동시에 2개까지만 떠서 요금이 튀지 않게
const { setGlobalOptions } = require('firebase-functions/v2');
const { onDocumentWritten } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const logger = require('firebase-functions/logger');
// 12/4: firebase-admin 14 판은 옛 통째 방식(admin 점 firestore · messaging)이 없어짐 → 11/28 배포 뒤 모든 함수가 매번 오류였음. 나눠진 모듈로 가져옴
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const { plan, dead } = require('./dreq');
const B = require('./bday');
const LO = require('./lost');

initializeApp();
setGlobalOptions({ region: 'asia-northeast3', maxInstances: 2, memory: '256MiB', timeoutSeconds: 30 });

const db = () => getFirestore();

// 🔔 메이드 더티 요청 → 담당 정비보조 휴대폰에 푸시 (앱이 꺼져 있어도)
//   요청 문서가 새로 생기거나 n(오늘 몇 번째)이 늘 때만. 휴대폰 목록은 push 에서 app=='dirty' 한 조건으로만 읽고 이름은 여기서 거름 (색인 필요 없음)
exports.dreqPush = onDocumentWritten({ document: 'sup/{date}/req/{maid}', retry: false }, async (ev) => {
  const before = ev.data && ev.data.before && ev.data.before.exists ? ev.data.before.data() : null;
  const after = ev.data && ev.data.after && ev.data.after.exists ? ev.data.after.data() : null;
  if (!after || (before && (Number(before.n) || 0) >= (Number(after.n) || 0))) return;   // 읽기 전에 먼저 걸러 읽기 비용 아낌
  const snap = await db().collection('push').where('app', '==', 'dirty').get();
  const p = plan(before, after, snap.docs.map(d => ({ id: d.id, data: d.data() })), Date.now());
  if (!p) return;
  let sent = 0, fail = 0;
  const gone = [], now = Date.now(), log = {};
  if (p.targets.length) {
    const res = await getMessaging().sendEach(p.targets.map((t, i) => ({
      token: t.token,
      data: { title: p.title, body: p.body, tag: p.tag, url: p.url, sid: R.sidOf(now, i) },   // 데이터만 보냄 → 휴대폰 sw.js 가 알림을 띄움
      webpush: { headers: { Urgency: 'high', TTL: '1800' } }
    })));
    res.responses.forEach((r, i) => {
      if (r.success) { sent++; p.targets[i].ids.forEach(id => { (log[id] = log[id] || []).push(R.sidOf(now, i)); }); return; }
      fail++;
      const code = r.error && r.error.code;
      logger.warn('푸시 실패', { code, ids: p.targets[i].ids });
      if (dead(code)) gone.push(...p.targets[i].ids);
    });
  }
  await Promise.all(gone.map(id => db().doc('push/' + id).delete().catch(() => {})));
  await logSent('dreq_sent', log, now);
  // 허브가 '함수 마지막 실행'을 볼 수 있게 (메이드 이름 · 몇 대 보냄만)
  await db().doc('meta/push_fn').set({
    at: FieldValue.serverTimestamp(), date: ev.params.date, maid: String(after.maid || ''),
    to: p.names, sent, fail, gone: gone.length, none: p.targets.length === 0
  }).catch(e => logger.error('meta/push_fn 저장 실패', e));
  logger.info('더티 요청 푸시', { maid: after.maid, to: p.names, sent, fail, gone: gone.length });
});

// 🎂 생일 축하 (2026-11-22) — 매일 아침 6시(서울) 오늘 생일인 룸메이드에게 본인만 보이는 '꼭 확인' 공지를 올림
//   레포트 앱이 공지를 열면 폭죽. 이름은 연차 명단(leave_people) 기준, 퇴사자 · 하우스키핑 제외, 생년(나이)은 안 씀
exports.bdayNotice = onSchedule({ schedule: '0 6 * * *', timeZone: 'Asia/Seoul', retryCount: 1 }, async () => {
  const day = B.seoulDay(Date.now());
  const snap = await db().collection('leave_people').get();
  const names = B.todays(snap.docs.map(d => ({ id: d.id, data: d.data() })), day);
  for (const n of names) {
    const x = B.notice(n, day);
    await db().doc('notices/' + x.id).set(Object.assign(x.doc, { at: FieldValue.serverTimestamp() }));
  }
  await db().doc('meta/bday_fn').set({ at: FieldValue.serverTimestamp(), day, n: names.length }).catch(e => logger.error('meta/bday_fn 저장 실패', e));
  logger.info('생일 공지', { day, n: names.length });
});

// 🧳 습득물 매일 정리 (2026-11-22) — 아침 6시 10분(서울): 처리 대기 수 → meta/lost_sum, 조치 끝나고 3개월 지난 사진 지움 (소장님 결정)
//   읽기: 보관 중인 줄은 최근 1년 날짜 한 조건 / 사진 정리는 조치일 한 조건 (복합 색인 없음)
exports.lostDaily = onSchedule({ schedule: '10 6 * * *', timeZone: 'Asia/Seoul', retryCount: 1 }, async () => {
  // 11/25 소장님: 허브 첫 화면 연동(처리 대기 수 meta/lost_sum)은 보류 — 조치 끝나고 90일 지난 사진 지우기만 함
  //   (처리 대기는 습득물 대장 화면의 '처리 대기' 탭이 직접 셈)
  const day = B.seoulDay(Date.now());
  const old = await db().collection('lost').where('actDay', '>=', '2000-01-01').where('actDay', '<', LO.addDays(day, -LO.PHOTO_KEEP)).get();   // 같은 칸 범위 두 개 = 색인 필요 없음, 빈 조치일은 안 읽음
  const gone = LO.photoGone(old.docs.map(d => Object.assign({ id: d.id }, d.data())), day);
  let fail = 0;
  for (const x of gone) {
    try { await db().doc('lost_img/' + x.id).delete(); await db().doc('lost/' + x.id).update({ imgGone: true }); }
    catch (e) { fail++; logger.error('습득물 사진 지우기 실패', { id: x.id, err: String(e && e.message || e) }); }
  }
  // 실행 기록 (화면에 안 띄움 · 나중에 아침 점검이 '돌았는지' 확인용)
  await db().doc('meta/lost_fn').set({ day, at: FieldValue.serverTimestamp(), photosGone: gone.length - fail, fail });
  logger.info('습득물 사진 정리', { day, photosGone: gone.length - fail, fail });
});

// 📋 정비보고서(앱) → 메이드 휴대폰 서버 반영 (2026-11-28, 소장님 "반드시 진행") — 1분마다
//   오더테이커 PC 크롬 「정비보고서 연결」이 하던 계산(앱 정비보고서 ↔ 메이드 앱)을 서버가. 계산 부분은 jsync.js
//   meta/rsync_srv.mode: 'shadow'(기본) = 계산만 하고 meta/rsync_cmp 에 남겨 PC 가 실제로 반영한 것과 비교 / 'live' = 서버가 반영 (PC 연결 창은 쉼) / 'off'
//   읽기 아끼기: 매분 jbr/{오늘} · meta/rsync_srv 두 문서만. 앱 정비보고서가 바뀌고 30초 그대로일 때만 메이드 앱 상태(plans · changes · recs · info)를 읽음
//   안전장치(PC 와 같음): 손으로 바꾼 방 · 완료 방 · 관리자 표시 보호(planSync) · 20건 넘으면 보류(허브에서 meta/rsync_srv.go = hash 로 반영) · 기록 uploads/rsync_{날}
const J = require('./jsync');
let RM = null;
const rmMods = async () => { if (!RM) RM = { eng: await import('./rm/engine.mjs'), rs: await import('./rm/rsync.mjs') }; return RM; };
const toMs = o => { const x = Object.assign({}, o); Object.keys(x).forEach(k => { if (x[k] && typeof x[k].toMillis === 'function') x[k] = x[k].toMillis(); }); return x; };
exports.jbrSync = onSchedule({ schedule: 'every 1 minutes', timeZone: 'Asia/Seoul', retryCount: 0, memory: '512MiB', timeoutSeconds: 50 }, async () => {
  const now = Date.now(), day = J.seoulDay(now), F = FieldValue;
  const [jSnap, sSnap] = await Promise.all([db().doc('jbr/' + day).get(), db().doc('meta/rsync_srv').get()]);
  const srv = sSnap.exists ? sSnap.data() : {}, mode = srv.mode === 'live' ? 'live' : srv.mode === 'off' ? 'off' : 'shadow';
  const hb = x => db().doc('meta/rsync_srv').set(Object.assign({ day, at: F.serverTimestamp(), runMode: mode }, x), { merge: true });
  if (mode === 'off') return hb({ state: 'off' });
  const { eng, rs } = await rmMods();
  const c = J.check({ now, day, jd: jSnap.exists ? jSnap.data() : null, srv }, eng, rs);
  if (c.step === 'excel') return hb({ state: 'excel', hash: '', planned: '' });
  if (c.step === 'wait') return hb({ state: 'wait', hash: c.hash, since: c.since });
  if (c.step === 'same' && !(srv.go && srv.go === c.hash && srv.hold)) return hb({ state: 'ok' });
  // 메이드 앱 상태 읽기 (바뀐 뒤 한 번)
  const D = 'days/' + day;
  const [dSnap, pl, ch, rc, inf, lg, pcSnap] = await Promise.all([db().doc(D).get(), db().collection(D + '/plans').get(), db().collection(D + '/changes').get(),
    db().collection(D + '/recs').get(), db().collection(D + '/info').get(), db().doc('uploads/rsync_' + day).get(), db().doc('meta/rsync').get()]);
  const plans = {}; pl.docs.forEach(x => { plans[x.id] = (x.data().rooms || []); });
  const info = {}; inf.docs.forEach(x => { info[x.id] = x.data(); });
  const log = lg.exists ? lg.data() : { ids: [], log: [], ign: {} };
  const p = J.planOps(c.rows, { dayMaids: (dSnap.exists && dSnap.data().maids) || [], plans, chg: ch.docs.map(x => ({ id: x.id, data: toMs(x.data()) })), recs: rc.docs.map(x => x.data()), info, log }, rs);
  if (p.noplan) return hb({ state: 'noplan', hash: c.hash, planned: c.hash });
  const keys = p.ops.map(J.keyOf), entry = { at: now, h: c.hash.length + ':' + keys.length, n: p.lines.length, keys: keys.slice(0, 60), lines: p.lines.slice(0, 30).map(l => l.room + ' ' + l.t + ' ' + l.s), diff: p.diff.length, held: p.held.length, big: p.big };
  // 그림자 비교 기록 (오늘 것만, 최근 60건)
  const cSnap = await db().doc('meta/rsync_cmp').get(), cd = cSnap.exists && cSnap.data().day === day ? cSnap.data() : { day, list: [] };
  const list = (p.ops.length ? cd.list.concat([entry]) : cd.list).slice(-60), cmp = J.compare(list, log.log, now);
  const pc = pcSnap.exists ? pcSnap.data() : {};
  await db().doc('meta/rsync_cmp').set({ day, at: F.serverTimestamp(), list: cmp.list, same: cmp.same, miss: cmp.miss, wait: cmp.wait, pcPend: Number(pc.pend) || 0, pcAt: J.ms(pc.at), last: { n: p.lines.length, diff: p.diff.length, at: now } });
  if (mode !== 'live' || !p.ops.length) return hb({ state: 'ok', planned: c.hash, n: p.lines.length, hold: null });
  // 12/4 소장님: 20건 넘어도 보류하지 않음 (실수는 정비보고서 📜 변경 기록 「⏪ 이 전으로」로 되돌리면 서버가 다시 따라감)
  // 반영 (PC 연결 창과 같은 길: 담당 = days/{날}/changes + sup/{날}/rm, 표시 = days/{날}/info/{객실} by '보고서')
  const done = [];
  for (const o of p.ops) {
    if (o.k === '표시') {
      await db().doc(D + '/info/' + o.room).set({ tags: o.to.tags, after: o.to.after, due: o.to.due, note: o.note || '', by: '보고서', at: F.serverTimestamp() });
      done.push({ k: '표시', room: o.room, from: o.from, to: o.to, prev: o.prev ? { tags: o.prev.tags || [], after: o.prev.after || '', due: o.prev.due || '', note: o.prev.note || '', by: o.prev.by || '' } : null });
    } else {
      const d = { kind: o.k, maid: o.maid, room: o.room, by: '관리자', at: F.serverTimestamp(), clientAt: new Date(), uid: 'server-jbrSync', parties: [o.maid] };
      const ref = await db().collection(D + '/changes').add(d);
      await db().doc('sup/' + day + '/rm/' + ref.id).set(d).catch(e => logger.warn('정비 지원 반영 실패', String(e && e.message || e)));
      done.push({ k: o.k, maid: o.maid, room: o.room, id: ref.id });
    }
  }
  await db().doc('uploads/rsync_' + day).set({ csv: '', kind: 'rsync', date: day, ids: (log.ids || []).concat(done.filter(x => x.id).map(x => x.id)).slice(-2000),
    log: (log.log || []).concat([{ at: now, how: '서버', file: '📋 정비보고서 앱', ops: done, undo: false }]).slice(-100), ign: log.ign || {}, at: F.serverTimestamp() });
  logger.info('정비보고서 서버 반영', { day, n: done.length });
  return hb({ state: 'ok', planned: c.hash, n: 0, hold: null, go: null, lastApply: now, lastN: done.length });
});

// 🔔 메이드 휴대폰 서버 푸시 (2026-12-18, 소장님 「시작합시다」) — 앱을 꺼 두거나 폰이 잠겨 있어도 알림
//   허브 정비보고서가 meta/xwn_{날}(🟢 하비스 퇴실) · meta/late_{날}(🔔 늦은 퇴실) · meta/prio_{날}(🟠 우선정비) 를 고치면
//   새로 생긴 방만 → 지금 담당 메이드(+ 2인 1조 짝) 휴대폰(push_rm/{uid}, 메이드 레포트 앱이 알림 허용된 폰을 저절로 등록)에 보냄
//   meta 의 다른 문서(rsync_srv 등)는 이름만 보고 바로 끝냄 (읽기 0). 계산은 rmpush.js, 결과는 meta/rmpush_fn
const R = require('./rmpush');
// 📭 보낸 번호 적기 (앱이 못 받은 것을 찾음). 실패해도 알림은 이미 나감. push_sent = 메이드 앱, dreq_sent = 정비 지원 앱 (한 휴대폰이 두 앱을 같이 쓰면 uid 가 같아 따로 둠)
async function logSent(col, log, now) {
  await Promise.all(Object.keys(log).map(id => { const ref = db().doc(col + '/' + id);
    return db().runTransaction(async tx => { const s = await tx.get(ref); tx.set(ref, { sids: R.sidsAdd(s.exists ? s.data().sids : [], log[id], now), at: FieldValue.serverTimestamp() }); }).catch(e => logger.error(col + ' 저장 실패', e)); }));
}
async function sendAll(msgs) {
  let sent = 0, fail = 0; const gone = [], now = Date.now(), log = {};
  if (!msgs.length) return { sent, fail, gone };
  const res = await getMessaging().sendEach(msgs.map((m, i) => ({
    token: m.token,
    data: { title: m.title, body: m.body, tag: m.tag, url: m.url, sid: R.sidOf(now, i) },   // 데이터만 → 휴대폰 sw.js 가 띄움 (앱 화면이 보이면 안 띄우고 앱이 소리)
    webpush: { headers: { Urgency: 'high', TTL: '1800' } }
  })));
  res.responses.forEach((r, i) => {
    if (r.success) { sent++; msgs[i].ids.forEach(id => { (log[id] = log[id] || []).push(R.sidOf(now, i)); }); return; }
    fail++;
    const code = r.error && r.error.code;
    logger.warn('메이드 푸시 실패', { code, ids: msgs[i].ids });
    if (R.dead(code)) gone.push(...msgs[i].ids);
  });
  await Promise.all(gone.map(id => db().doc('push_rm/' + id).delete().catch(() => {})));
  await logSent('push_sent', log, now);
  return { sent, fail, gone };
}
exports.rmPush = onDocumentWritten({ document: 'meta/{id}', retry: false }, async (ev) => {
  const k = R.kindOf(ev.params.id);
  if (!k) return;
  const before = ev.data && ev.data.before && ev.data.before.exists ? ev.data.before.data() : null;
  const after = ev.data && ev.data.after && ev.data.after.exists ? ev.data.after.data() : null;
  const now = Date.now(), evs = R.fresh(k.kind, before, after, now);
  if (!evs.length) return;
  const D = 'days/' + k.day, rooms = [...new Set(evs.map(e => e.room))];
  const [pl, ch, tm, lt, ph] = await Promise.all([db().collection(D + '/plans').get(), db().collection(D + '/changes').get(), db().doc('meta/teams').get(),
    k.kind === 'xwn' ? db().doc('meta/late_' + k.day).get() : null, db().collection('push_rm').get()]);
  const plans = {}; pl.docs.forEach(x => { plans[x.id] = x.data().rooms || []; });
  const own = R.owners(plans, ch.docs.map(x => ({ id: x.id, data: x.data() })));
  // 완료 기록은 그 방 · 그 담당만 (recs/{방}_{이름})
  const ids = []; rooms.forEach(r => (own[r] || []).forEach(n => ids.push(r + '_' + n)));
  const done = {};
  await Promise.all(ids.map(id => db().doc(D + '/recs/' + id).get().then(s => { if (s.exists && s.data().status !== '취소') done[id] = true; }).catch(() => {})));
  const p = R.plan(evs, own, done, (tm.exists && tm.data().mate) || {}, lt && lt.exists ? (lt.data().rooms || {}) : {}, ph.docs.map(x => ({ id: x.id, data: x.data() })), now);
  const r = await sendAll(p.msgs);
  await db().doc('meta/rmpush_fn').set({ at: FieldValue.serverTimestamp(), day: k.day, kind: k.kind, rooms, sent: r.sent, fail: r.fail, gone: r.gone.length,
    none: p.none, skip: p.skip, to: [...new Set(p.msgs.map(m => m.names.join('·')))].slice(0, 20) }).catch(e => logger.error('meta/rmpush_fn 저장 실패', e));
  logger.info('메이드 푸시', { kind: k.kind, rooms, sent: r.sent, fail: r.fail, none: p.none, skip: p.skip });
});
// 🔔 「시험 알림」 단추 — 메이드 앱이 push_rm/{uid}.test 를 찍으면 그 휴대폰에만 서버에서 보냄 (진짜 길 그대로 확인)
exports.rmPushTest = onDocumentWritten({ document: 'push_rm/{uid}', retry: false }, async (ev) => {
  const before = ev.data && ev.data.before && ev.data.before.exists ? ev.data.before.data() : null;
  const after = ev.data && ev.data.after && ev.data.after.exists ? ev.data.after.data() : null;
  const t = R.testOf(before, after, Date.now());
  if (!t) return;
  const r = await sendAll([Object.assign({ ids: [ev.params.uid] }, t)]);
  logger.info('메이드 시험 푸시', { name: after.name, sent: r.sent, fail: r.fail });
});

// 🟢 퇴실 감지 처리 (2026-12-24 소장님): 정비보고서 창이 안 열려 있어도 「1 퇴실」 · 정비완료 · 메이드 알림 · 늦은퇴실 · 이월 카드
//   exitWatch = 판독 PC 가 exitw/{날} 을 고칠 때마다 바로 (20초를 기다려야 하는 방이 있으면 기다렸다 한 번 더)
//   exitTick = 1분마다: 살아 있음 표시 + 놓친 것 · 나중에 배정된 방 · 이월
//   meta/exit_srv.mode 없음 · shadow = 계산만 (meta/exit_state 에 비교) / live = 서버가 처리하고 창은 쉼 / off. 계산은 exitsrv.js
const X = require('./exitsrv');
const exRefs = day => ({ jbr: db().doc('jbr/' + day), xw: db().doc('exitw/' + day), late: db().doc('meta/late_' + day), xwn: db().doc('meta/xwn_' + day), xy: db().doc('exitw/' + X.prevDay(day)) });
const dat = s => (s && s.exists ? s.data() : null);
function exPlan(now, jd, xw, late, xwn, xy, seen, tick, board, yj, mk) {
  const base = { now, r: jd.r, xw: (xw && xw.rooms) || {}, late: (late && late.rooms) || {}, seen, asg: jd.asg, mk };
  const s = X.step(base);
  // 이월은 오늘 감지 문서가 아직 없어도(첫 감지 전) 어제 것으로
  const c = tick ? X.carry({ now, r: jd.r, xt: base.xw, xy: (xy && xy.rooms) || {}, cur: (xwn && xwn.rooms) || {}, board, yr: (yj && yj.r) || {} }) : {};
  Object.keys(s.nt).forEach(k => { delete c[k]; });
  return { s, c };
}
async function exitRun(tick) {
  const now = Date.now(), day = X.seoulDay(now), T = exRefs(day), F = FieldValue, sref = db().doc('meta/exit_state');
  const srv = dat(await db().doc('meta/exit_srv').get()), mode = X.modeOf(srv);
  const beat = state => (tick ? db().doc('meta/exit_srv').set({ day, t: now, at: F.serverTimestamp(), runMode: mode, state }, { merge: true }) : null);
  if (mode === 'off') { await beat('off'); return 0; }
  const [j, w, l, n, y, st, bd, yj, mp] = (await Promise.all([T.jbr.get(), T.xw.get(), T.late.get(), T.xwn.get(), tick ? T.xy.get() : null, sref.get(), tick ? db().doc('exitw_board/now').get() : null, tick ? db().doc('jbr/' + X.prevDay(day)).get() : null, db().doc('maidpos/now').get()])).map(dat), mk = mp && mp.day === day ? mp.rooms : null;
  if (!j || j.src !== 'app' || !j.r) { await beat('nodoc'); return 0; }
  if (mode === 'shadow') {
    const wait = await db().runTransaction(async tx => {
      const r = X.shadow({ now, day, r: j.r, xw: (w && w.rooms) || {}, late: (l && l.rooms) || {}, st: dat(await tx.get(sref)), asg: j.asg, mk });
      if (r.changed) tx.set(sref, Object.assign({}, r.next, { at: F.serverTimestamp() }));
      return r.wait;
    });
    await beat('ok'); return wait;
  }
  const seen0 = st && st.day === day ? st.seen : {}, pre = exPlan(now, j, w, l, n, y, seen0, tick, bd, yj, mk);
  let wait = pre.s.wait;
  const newSeen = Object.keys(pre.s.seen).some(k => !seen0 || !seen0[k] || seen0[k].at !== pre.s.seen[k].at || seen0[k].nm !== pre.s.seen[k].nm);
  if (newSeen || X.hasWork(pre.s, pre.c)) {
    // 저장 직전에 지금 값을 다시 읽어 그 값으로 다시 계산 → 사람이 그새 고친 방은 그대로 둠 (읽기 · 쓰기가 한 묶음)
    const done = await db().runTransaction(async tx => {
      const [j2, w2, l2, n2, s2, m2] = (await Promise.all([tx.get(T.jbr), tx.get(T.xw), tx.get(T.late), tx.get(T.xwn), tx.get(sref), tx.get(db().doc('meta/exit_srv'))])).map(dat);
      if (X.modeOf(m2) !== 'live' || !j2 || j2.src !== 'app' || !j2.r) return null;
      const sn = s2 && s2.day === day ? s2.seen : {}, { s, c } = exPlan(now, j2, w2, l2, n2, y, sn, tick, bd, yj, mk), by = '하비스 서버', at = F.serverTimestamp();
      const rooms = {}; Object.keys(s.ch).forEach(k => { if (JSON.stringify(s.ch[k].a) !== JSON.stringify(s.ch[k].b)) rooms[k] = s.ch[k].a; });
      const nr = Object.keys(rooms).length, nt = Object.assign({}, c, s.nt);
      if (nr) {
        tx.set(T.jbr, { date: day, r: rooms, src: 'app', at, by }, { merge: true });
        tx.set(T.jbr.collection('log').doc(), { at, uid: 'server-exit', by, k: 'room', n: nr, ch: Object.fromEntries(Object.keys(rooms).map(k => [k, s.ch[k]])) });
      }
      if (Object.keys(s.mark).length) tx.set(T.xw, { rooms: s.mark }, { merge: true });
      if (Object.keys(nt).length) tx.set(T.xwn, { date: day, rooms: nt, at, by }, { merge: true });
      if (Object.keys(s.late).length) tx.set(T.late, { date: day, rooms: s.late, at, by }, { merge: true });
      tx.set(sref, { day, seen: s.seen, at }, { merge: true });
      return { nr, nt: Object.keys(nt).length, late: Object.keys(s.late).length, wait: s.wait };
    });
    if (done) { wait = done.wait; if (done.nr || done.nt || done.late) logger.info('퇴실 감지 서버 처리', { day, n: done.nr, nt: done.nt, late: done.late }); }
  }
  await beat('ok'); return wait;
}
exports.exitWatch = onDocumentWritten({ document: 'exitw/{id}', retry: false, timeoutSeconds: 60 }, async (ev) => {
  if (ev.params.id !== X.seoulDay(Date.now())) return;   // hb(30초마다) · 지난 날은 바로 끝
  const wait = await exitRun(false);
  if (wait > 0) { await new Promise(r => setTimeout(r, Math.min(wait, 30e3) + 300)); await exitRun(false); }
});
exports.exitTick = onSchedule({ schedule: 'every 1 minutes', timeZone: 'Asia/Seoul', retryCount: 0, timeoutSeconds: 50 }, async () => { await exitRun(true); });

// 📊 메이드 「내 근무」 OT 실시간 (2027-01-01 소장님 「이거 정확해야돼, 실시간으로 안돼?」)
//   예전: 소장 · 부소장이 결산을 열 때만 올라감 → 그 뒤 방이 다른 분께 넘어가면 두 분 다 옛 숫자 (12/31 710호)
//   이제: 정비보고서(jbr/{날}) · 시상 · VOC 차감(jbr/cfg-{달}) 이 바뀌면 바로 그 달을 다시 세서 바뀐 사람만 leave_work/ot_{pid}_{달} 에. 계산은 otcalc.js (결산과 같은 코드)
//   읽기 아끼기: 메모 · 완료만 바뀐 저장은 앞뒤 비교로 바로 끝 (읽기 0). 하루 첫 변경 때는 이번 달 · 지난달을 통째로 다시 맞춤
//   meta/ot_srv { on, day, at, err } — on 이면 결산 창(jbr.js otPub)은 안 올림. 실패하면 on:false → 창이 예전처럼 올림
//   meta/ot_srv_{달} { rt, h } — rt = 자료를 읽은 시각 (늦게 끝난 옛 계산이 새 숫자를 덮지 않게), h = 사람별 지난번 값 표시
const O = require('./otcalc');
const sha = s => require('crypto').createHash('sha1').update(s).digest('hex').slice(0, 16);
let otPpl = { at: 0, list: [] };
async function otPeople(fresh) {
  if (!fresh && Date.now() - otPpl.at < 10 * 60e3) return otPpl.list;
  const s = await db().collection('leave_people').get();
  otPpl = { at: Date.now(), list: s.docs.map(d => ({ id: d.id, d: d.data() })).filter(x => x.d.name && x.d.grp !== 'hk').map(x => ({ pid: x.id, name: O.nm(x.d.name), alias: (x.d.alias || []).map(O.nm).filter(Boolean) })) };
  return otPpl.list;
}
async function otRun(m, all) {
  const last = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate(), refs = [db().doc('jbr/cfg-' + m)];
  for (let k = 1; k <= last; k++) refs.push(db().doc('jbr/' + m + '-' + ('0' + k).slice(-2)));
  const snaps = await db().getAll(...refs), rt = Math.min(...snaps.map(s => s.readTime.toMillis())), cfg = dat(snaps[0]);
  const sched = cfg && (cfg.awards || []).length ? (await db().collection('rmsched_hk').where('date', '>=', m + '-01').where('date', '<=', m + '-31').get()).docs.map(d => d.data()) : [];
  const R = O.month(m, snaps.slice(1).map(dat), cfg, sched);
  if (!R) return 0;
  let D = O.docsOf(m, R, await otPeople(all));
  if (D.miss.length && !all) D = O.docsOf(m, R, await otPeople(true));   // 새로 온 분
  const sref = db().doc('meta/ot_srv_' + m), h = {}; Object.keys(D.out).forEach(p => { h[p] = sha(JSON.stringify(D.out[p])); });
  const n = await db().runTransaction(async tx => {
    const st = dat(await tx.get(sref)) || {}, old = st.h || {};
    if ((Number(st.rt) || 0) > rt) return 0;
    const ch = Object.keys(h).filter(p => all || h[p] !== old[p]), gone = Object.keys(old).filter(p => !h[p]);
    ch.forEach(p => tx.set(db().doc('leave_work/ot_' + p + '_' + m), Object.assign({}, D.out[p], { at: Date.now(), by: '서버' })));
    gone.forEach(p => tx.set(db().doc('leave_work/ot_' + p + '_' + m), { pid: p, ym: m, kind: 'ot', v: 2, upto: R.upto, days: {}, tot: 0, at: Date.now(), by: '서버' }));
    tx.set(sref, { rt, h, at: FieldValue.serverTimestamp() });
    return ch.length + gone.length;
  });
  logger.info('내 근무 OT', { m, n, all: !!all, miss: D.miss.length });
  return n;
}
exports.otLive = onDocumentWritten({ document: 'jbr/{id}', retry: false, timeoutSeconds: 60 }, async (ev) => {
  const id = ev.params.id, m = O.monthOf(id);
  if (!m || m < O.FROM || O.slice(id, dat(ev.data && ev.data.before)) === O.slice(id, dat(ev.data && ev.data.after))) return;
  const sref = db().doc('meta/ot_srv');
  for (let k = 0; ; k++) try {
    const st = dat(await sref.get()) || {}, day = J.seoulDay(Date.now()), first = st.day !== day || st.on !== true;
    const cur = day.slice(0, 7), prev = new Date(Date.UTC(+cur.slice(0, 4), +cur.slice(5) - 2, 1)).toISOString().slice(0, 7);
    if (first) { for (const x of new Set([m, cur, prev])) if (x >= O.FROM) await otRun(x, true); } else await otRun(m, false);
    if (first) await sref.set({ on: true, day, at: FieldValue.serverTimestamp(), err: '' });
    return;
  } catch (e) {
    if (k < 2) { await new Promise(r => setTimeout(r, 1000 * (k + 1))); continue; }   // 잠깐 끊긴 것은 세 번까지 다시
    logger.error('내 근무 OT 실패', e);
    await sref.set({ on: false, err: String(e && e.message || e).slice(0, 200), at: FieldValue.serverTimestamp() }, { merge: true }).catch(() => {});
    throw e;
  }
});
