// 🔔 메이드 휴대폰 서버 푸시 (2026-12-18, 소장님 「시작합시다」) — 앱이 꺼져 있거나 폰이 잠겨 있어도 알림
//   정비보고서(허브)가 쓰는 meta/xwn_{날}(하비스 퇴실) · meta/late_{날}(늦은 퇴실) · meta/prio_{날}(우선정비) 가 바뀌면
//   새로 생긴 방만 골라 → 그 방 지금 담당 메이드(+ 2인 1조 짝) 휴대폰(push_rm/{uid}, 메이드 레포트 앱이 등록)에 보냄
//   앱이 켜져 있을 때 하던 판단과 같게: 이미 완료한 방 X, 늦은 퇴실 방은 하비스 퇴실 X, 켤 때 이미 퇴실(first) X, 30분 지난 소식 X
//   이 파일은 Firebase 없이 시험할 수 있게 판단만 (보내기 · 읽기는 index.js)

const DAY = 24 * 3600e3;
const FRESH = 30 * 60e3;      // 30분보다 오래된 소식은 보내지 않음 (앱의 xwnCheck · lateCheck 와 같음)
const PRIO_FRESH = 6 * 3600e3; // 우선정비는 6시간 (앱 prioCheck 와 같음)
const KEEP = 21 * DAY;        // 3주 넘게 앱을 안 연 휴대폰은 빼고 보냄
const TEST_FRESH = 2 * 60e3;  // 「시험 알림」 단추는 2분 안 것만
const URL = 'https://haeundae-rm.github.io/rm/app/';

const ms = v => {
  if (v == null) return 0;
  if (typeof v === 'number') return v;
  if (typeof v.toMillis === 'function') return v.toMillis();
  if (v instanceof Date) return v.getTime();
  const n = Date.parse(v); return isNaN(n) ? 0 : n;
};
const clip = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const isRoom = r => /^[0-9]{3,4}$/.test(String(r || ''));

// meta 문서 이름 → { kind, day } (다른 meta 문서는 null → 함수가 바로 끝남)
function kindOf(id) {
  const m = /^(xwn|late|prio)_([0-9]{4}-[0-9]{2}-[0-9]{2})$/.exec(String(id || ''));
  return m ? { kind: m[1], day: m[2] } : null;
}

// 새로 알릴 방 [{ room, kind, text }] — before/after = 문서 (없으면 null)
function fresh(kind, before, after, now) {
  if (!after) return [];
  const out = [];
  if (kind === 'xwn') {
    const B = (before && before.rooms) || {}, A = after.rooms || {};
    Object.keys(A).forEach(room => {
      const e = A[room], b = B[room];
      if (!isRoom(room) || !e || !e.hm || e.first) return;                       // 켤 때 이미 퇴실 = 표시만 (소리 X)
      if (b && b.hm && ms(b.at) === ms(e.at)) return;                             // 이미 알린 것 (다른 방만 바뀜)
      if (e.at && now - ms(e.at) > FRESH) return;
      out.push({ room, kind, hm: clip(e.hm, 5) });
    });
  } else if (kind === 'late') {
    const B = (before && before.rooms) || {}, A = after.rooms || {};
    Object.keys(A).forEach(room => {
      const e = A[room], b = B[room];
      if (!isRoom(room) || !e || !e.out) return;
      if (b && b.out && ms(b.outAt) === ms(e.outAt)) return;
      if (e.outAt && now - ms(e.outAt) > FRESH) return;
      out.push({ room, kind, hm: clip(e.outHm, 5), duty: !!e.duty });
    });
  } else if (kind === 'prio') {
    const B = {}; ((before && before.list) || []).forEach(p => { if (p && p.id) B[p.id] = p; });
    (after.list || []).forEach(p => {
      if (!p || !Array.isArray(p.rooms)) return;
      const b = p.id ? B[p.id] : null, until = clip(p.until, 5);
      if (now - Math.max(ms(p.at), ms(p.upd)) > PRIO_FRESH) return;
      p.rooms.filter(isRoom).forEach(room => {
        if (b && (b.rooms || []).indexOf(room) >= 0 && clip(b.until, 5) === until) return;   // 그대로
        const chg = !!(b && (b.rooms || []).indexOf(room) >= 0);
        out.push({ room, kind, until, chg });
      });
    });
  }
  return out;
}

// 오늘 객실 → 지금 담당 메이드 (메이드 앱 buildAll 과 같은 계산: 배정표 plans + 변경 changes 순서대로)
//   plans = { 이름: [{room…}] }, chg = [{ id, data }]
function owners(plans, chg) {
  const by = {};
  Object.keys(plans || {}).forEach(n => { by[n] = (plans[n] || []).map(x => String(x && x.room || '')).filter(Boolean); });
  const t = c => ms(c.data.clientAt) || ms(c.data.at) || 0;
  const list = (chg || []).slice().sort((a, b) => t(a) - t(b) || ms(a.data.at) - ms(b.data.at) || (a.id < b.id ? -1 : 1));
  const steps = c => { const d = c.data; return d.kind !== '교환' ? [{ kind: d.kind, maid: d.maid, room: d.room, to: d.to }]
    : [{ kind: '넘김', maid: d.maid, room: d.room, to: d.to }, { kind: '넘김', maid: d.to, room: d.toRoom, to: d.maid }]; };
  list.forEach(cd => steps(cd).forEach(c => {
    const m = by[c.maid], room = String(c.room || '');
    if (!m || !room) return;
    const i = m.indexOf(room);
    if (c.kind === '넘김') { const to = by[c.to]; if (!to || i < 0) return; m.splice(i, 1); if (to.indexOf(room) < 0) to.push(room); return; }
    if (c.kind === '추가') { if (i < 0) m.push(room); }
    else if (c.kind === '제외' && i >= 0) m.splice(i, 1);
  }));
  const out = {};
  Object.keys(by).forEach(n => by[n].forEach(r => { (out[r] = out[r] || []).push(n); }));
  return out;
}

// 알림 글 (앱이 켜져 있을 때 띄우던 것과 같은 말)
function text(e) {
  if (e.kind === 'xwn') return { title: '🟢 ' + e.room + '호 퇴실', body: (e.hm ? e.hm + ' 퇴실, ' : '') + '입실 전 벨, 노크 해 주세요', tag: 'xwn-' + e.room };
  if (e.kind === 'late' && e.duty) return { title: '🔔 ' + e.room + '호 정비 가능', body: '직원 퇴실을 확인했어요. 입실 전 벨, 노크 해 주세요', tag: 'late-' + e.room };
  if (e.kind === 'late') return { title: '🔔 ' + e.room + '호 퇴실', body: '늦은 퇴실 손님이 퇴실하셨어요. 정비 가능해요', tag: 'late-' + e.room };
  return { title: '🟠 ' + (e.chg ? '우선정비 시간 변경' : '우선정비'), body: e.room + '호 ' + (e.chg ? '우선정비 시간이 ' + e.until + '까지로 바뀌었어요' : '우선정비, ' + e.until + '까지 먼저 해 주세요'), tag: 'prio-' + e.room };
}

/**
 * 누구에게 무엇을 — evs = fresh() 결과, own = owners() 결과, done = { 'room_name': true } 완료 기록,
 * mate = meta/teams.mate { 이름: 짝 }, late = 늦은 퇴실 문서 rooms (하비스 퇴실은 늦은 퇴실 방이면 안 보냄),
 * phones = [{ id, data }] push_rm 문서들
 * → { msgs: [{ token, ids, title, body, tag, url, room, names }], none: [방…] 담당 없음, skip: [방…] 완료 · 늦은 퇴실 }
 */
function plan(evs, own, done, mate, lateRooms, phones, now) {
  const msgs = [], none = [], skip = [];
  const tok = {};   // 이름 → [{ token, ids }]
  (phones || []).forEach(p => {
    const d = p && p.data; if (!d) return;
    const name = clip(d.name, 20), t = String(d.token || '');
    if (!name || !t || now - ms(d.at) > KEEP) return;
    const L = tok[name] = tok[name] || [], x = L.filter(y => y.token === t)[0];
    if (x) x.ids.push(p.id); else L.push({ token: t, ids: [p.id] });
  });
  (evs || []).forEach(e => {
    if (e.kind === 'xwn' && lateRooms && lateRooms[e.room]) { skip.push(e.room); return; }
    const names = (own[e.room] || []).filter(n => !(done && done[e.room + '_' + n]));
    if (!(own[e.room] || []).length) { none.push(e.room); return; }
    if (!names.length) { skip.push(e.room); return; }
    const to = [], seen = {};
    names.forEach(n => { [n, (mate && mate[n]) || ''].filter(Boolean).forEach(x => { if (!seen[x]) { seen[x] = 1; to.push(x); } }); });
    const tx = text(e), sent = {};
    to.forEach(n => (tok[n] || []).forEach(t => {
      if (sent[t.token]) return; sent[t.token] = 1;
      msgs.push(Object.assign({ token: t.token, ids: t.ids, url: URL, room: e.room, names: to }, tx));
    }));
  });
  return { msgs, none, skip };
}

// 「시험 알림」: 휴대폰이 push_rm/{uid}.test 를 새로 찍으면 그 휴대폰에만
function testOf(before, after, now) {
  if (!after || !after.token || !after.test) return null;
  if (before && ms(before.test) === ms(after.test)) return null;
  if (now - ms(after.test) > TEST_FRESH) return null;
  return { token: String(after.token), title: '🔔 시험 알림', body: clip(after.name, 20) + ' 님, 서버 알림이 잘 와요. 앱을 꺼 둬도 이렇게 울려요', tag: 'rm-test', url: URL };
}

// 📭 보낸 번호 (12/30): 메시지마다 「보낸 시각-순번」 → 휴대폰 sw.js 가 받으면 적어 두고, 앱이 push_sent/{uid}.sids 와 견줘 못 받은 것을 알림
const SIDS = 12;
const sidOf = (now, i) => now + '-' + i;
// 지난 목록 + 새 번호 (최근 12개, 사흘 지난 것은 뺌)
const sidsAdd = (old, add, now) => (Array.isArray(old) ? old : []).concat(add).filter(x => now - parseInt(x, 10) < 3 * DAY).slice(-SIDS);

const DEAD = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'];
const dead = code => DEAD.indexOf(code) >= 0;

module.exports = { sidOf, sidsAdd, kindOf, fresh, owners, plan, text, testOf, dead, FRESH, KEEP, URL };
