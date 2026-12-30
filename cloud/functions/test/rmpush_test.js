// node test/rmpush_test.js — 메이드 휴대폰 서버 푸시 판단 시험 (예시 이름만)
const assert = require('assert');
const R = require('../rmpush');
const now = Date.parse('2026-12-18T05:00:00Z');
let ok = 0; const t = (name, fn) => { fn(); ok++; console.log('✓', name); };
const ph = (id, name, token, ago) => ({ id, data: { name, token, at: now - (ago || 0) } });
const phones = [ph('u1', '김가람', 'T1'), ph('u2', '이나래', 'T2'), ph('u3', '김가람', 'T1'), ph('u4', '박다솜', 'T4', R.KEEP + 1), ph('u5', '최라온', 'T5'), ph('u6', '최바다', 'T6')];
const plans = { 김가람: [{ room: '1203' }, { room: '1205' }], 이나래: [{ room: '1301' }], 박다솜: [{ room: '1401' }], 최라온: [{ room: '1501' }] };
const C = (id, at, d) => ({ id, data: Object.assign({ clientAt: at }, d) });

t('meta 문서 이름 가리기', () => {
  assert.deepStrictEqual(R.kindOf('xwn_2026-12-18'), { kind: 'xwn', day: '2026-12-18' });
  assert.deepStrictEqual(R.kindOf('late_2026-12-18'), { kind: 'late', day: '2026-12-18' });
  assert.deepStrictEqual(R.kindOf('prio_2026-12-18'), { kind: 'prio', day: '2026-12-18' });
  ['rsync_srv', 'teams', 'xwn_', 'push_fn', 'rmpush_fn'].forEach(x => assert.strictEqual(R.kindOf(x), null));
});
t('하비스 퇴실: 새 방만, first(켤 때 이미 퇴실) 제외, 30분 지난 것 제외', () => {
  const b = { rooms: { '1203': { hm: '10:01', at: now - 60e3 } } };
  const a = { rooms: { '1203': { hm: '10:01', at: now - 60e3 }, '1205': { hm: '10:05', at: now - 10e3 }, '1301': { hm: '09:00', at: now - 5e3, first: true }, '1401': { hm: '08:00', at: now - 31 * 60e3 }, '1501': null } };
  assert.deepStrictEqual(R.fresh('xwn', b, a, now).map(e => e.room), ['1205']);
  assert.deepStrictEqual(R.fresh('xwn', null, a, now).map(e => e.room), ['1203', '1205']);
  assert.deepStrictEqual(R.fresh('xwn', a, null, now), []);
});
t('하비스 퇴실: 재실 됐다 다시 퇴실(at 바뀜) → 다시 보냄', () => {
  const b = { rooms: { '1203': { hm: '10:01', at: now - 600e3 } } }, a = { rooms: { '1203': { hm: '10:20', at: now - 5e3 } } };
  assert.strictEqual(R.fresh('xwn', b, a, now).length, 1);
});
t('늦은 퇴실: out 켜진 순간만', () => {
  const b = { rooms: { '1203': { at: '13:00', out: false, outAt: 0 } } }, a = { rooms: { '1203': { at: '13:00', out: true, outAt: now - 5e3, outHm: '13:02' } } };
  assert.deepStrictEqual(R.fresh('late', b, a, now).map(e => e.room), ['1203']);
  assert.deepStrictEqual(R.fresh('late', a, a, now), []);
  assert.deepStrictEqual(R.fresh('late', null, b, now), []);
});
t('우선정비: 새 지정 · 시간 바뀜만', () => {
  const p1 = { id: 'p1', rooms: ['1203'], until: '14:00', at: now - 60e3, upd: 0 };
  assert.deepStrictEqual(R.fresh('prio', null, { list: [p1] }, now).map(e => [e.room, e.chg]), [['1203', false]]);
  assert.deepStrictEqual(R.fresh('prio', { list: [p1] }, { list: [p1] }, now), []);
  const p2 = Object.assign({}, p1, { until: '13:00', upd: now });
  const f = R.fresh('prio', { list: [p1] }, { list: [p2] }, now);
  assert.deepStrictEqual(f.map(e => [e.room, e.chg, e.until]), [['1203', true, '13:00']]);
  assert.ok(R.text(f[0]).body.includes('13:00까지로 바뀌었어요'));
  assert.deepStrictEqual(R.fresh('prio', null, { list: [Object.assign({}, p1, { at: now - 7 * 3600e3 })] }, now), []);
});
t('담당 계산: 넘김 · 교환 · 추가 · 제외 (시간 순)', () => {
  const ch = [C('c3', now - 1e3, { kind: '추가', maid: '이나래', room: '1999' }), C('c1', now - 3e3, { kind: '넘김', maid: '김가람', room: '1203', to: '이나래' }),
    C('c2', now - 2e3, { kind: '교환', maid: '이나래', room: '1301', to: '박다솜', toRoom: '1401' }), C('c4', now, { kind: '제외', maid: '최라온', room: '1501' })];
  const o = R.owners(plans, ch);
  assert.deepStrictEqual(o['1203'], ['이나래']); assert.deepStrictEqual(o['1301'], ['박다솜']); assert.deepStrictEqual(o['1401'], ['이나래']);
  assert.deepStrictEqual(o['1999'], ['이나래']); assert.strictEqual(o['1501'], undefined); assert.deepStrictEqual(o['1205'], ['김가람']);
});
t('보내기: 담당 휴대폰 한 번(같은 토큰 묶음), 3주 지난 폰 X, 담당 없음 · 완료 · 늦은 퇴실 방은 안 보냄', () => {
  const own = R.owners(plans, []);
  const evs = [{ room: '1203', kind: 'xwn', hm: '10:01' }, { room: '1401', kind: 'xwn' }, { room: '1777', kind: 'xwn' }, { room: '1301', kind: 'xwn' }, { room: '1205', kind: 'xwn' }];
  const p = R.plan(evs, own, { '1301_이나래': true }, {}, { '1205': { at: '13:00' } }, phones, now);
  assert.deepStrictEqual(p.msgs.map(m => [m.room, m.token, m.ids.join()]), [['1203', 'T1', 'u1,u3']]);
  assert.strictEqual(p.msgs[0].title, '🟢 1203호 퇴실'); assert.strictEqual(p.msgs[0].body, '10:01 퇴실, 입실 전 벨, 노크 해 주세요'); assert.strictEqual(p.msgs[0].tag, 'xwn-1203');
  assert.deepStrictEqual(p.none, ['1777']); assert.deepStrictEqual(p.skip.sort(), ['1205', '1301']);
});
t('늦은 퇴실 방도 늦은 퇴실 알림은 감', () => {
  const p = R.plan([{ room: '1205', kind: 'late' }], R.owners(plans, []), {}, {}, { '1205': {} }, phones, now);
  assert.strictEqual(p.msgs.length, 1); assert.strictEqual(p.msgs[0].title, '🔔 1205호 퇴실');
});
t('2인 1조: 짝 휴대폰에도', () => {
  const p = R.plan([{ room: '1501', kind: 'xwn' }], R.owners(plans, []), {}, { 최라온: '최바다', 최바다: '최라온' }, {}, phones, now);
  assert.deepStrictEqual(p.msgs.map(m => m.token).sort(), ['T5', 'T6']);
});
t('시험 알림: test 새로 찍힌 때만, 2분 안', () => {
  const a = { name: '김가람', token: 'T1', test: now - 5e3 };
  assert.ok(R.testOf(null, a, now)); assert.ok(R.testOf({ test: now - 600e3 }, a, now));
  assert.strictEqual(R.testOf(a, a, now), null); assert.strictEqual(R.testOf(null, { name: '김가람', token: 'T1' }, now), null);
  assert.strictEqual(R.testOf(null, Object.assign({}, a, { test: now - 300e3 }), now), null);
  assert.strictEqual(R.testOf(null, a, now).url, R.URL);
});
t('보낸 번호: 최근 12개, 사흘 지난 것은 뺌', () => {
  assert.strictEqual(R.sidOf(now, 2), now + '-2');
  assert.deepStrictEqual(R.sidsAdd([(now - 4 * 864e5) + '-0', (now - 1000) + '-0'], [now + '-0'], now), [(now - 1000) + '-0', now + '-0']);
  assert.strictEqual(R.sidsAdd(Array.from({ length: 12 }, (_, i) => (now - i) + '-0'), [now + '-1', now + '-2'], now).length, 12);
  assert.deepStrictEqual(R.sidsAdd(undefined, [now + '-0'], now), [now + '-0']);
});
t('Firestore Timestamp 모양', () => assert.strictEqual(R.fresh('xwn', null, { rooms: { '1203': { hm: '10:00', at: { toMillis: () => now } } } }, now).length, 1));
console.log(ok + '개 통과');
