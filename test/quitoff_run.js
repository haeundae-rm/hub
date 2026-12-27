// 🔌 퇴사하면 휴대폰 연결 끊기 (12/27) — node test/quitoff_run.js  (가명 · 만든 자료, 시계 흉내)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = process.env.OUT || '/tmp/quitoff'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const D = '2026-12-27', at = (d, h) => Date.parse(d + 'T' + h + ':00+09:00');
const BOSS = { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' }, HK = { uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' };
const dev = (n, d) => ({ name: n, date: d || '2026-11-10', at: at(d || '2026-11-10', '09:00') });
const st = (name, job, left, x) => Object.assign({ name, job, status: '재직', hired: '2025-01-02', left: left || '' }, x || {});
const lp = (name, quit, x) => Object.assign({ name, hire: '2025-01-02', quit: quit || '', alias: [] }, x || {});
function base() {
  return { 'meta/relay': { ok: true, at: at(D, '09:59') }, 'sup_meta/relay': { ok: true, at: at(D, '09:59') }, ['days/' + D]: { maids: ['김하나', '이두리'] }, 'uploads/latest': { date: D, state: 'done', doneAt: at(D, '08:20'), who: '소장', rooms: 0, maids: 2 },
    'staff/a': st('김하나', '룸메이드'), 'staff/b': st('이두리', '룸메이드'), 'staff/c': st('박가명', '룸메이드', '2026-12-26'), 'staff/d': st('최예정', '룸메이드', D),
    'leave_people/pa': lp('김하나'), 'leave_people/pb': lp('이두리'), 'leave_people/pc': lp('박가명'), 'leave_people/pd': lp('최예정'),
    'devices/ua': dev('김하나'), 'devices/ub': dev('이두리'), 'devices/uc': dev('박가명'), 'devices/uc2': dev('박가명', '2026-12-01'), 'devices/ud': dev('최예정'),
    'leave_dev/ua': { name: '김하나', pids: ['pa'] }, 'leave_dev/ub': { name: '이두리', pids: ['pb', 'pc'] }, 'leave_dev/uc': { name: '박가명', pids: ['pc'] }, 'leave_dev/ud': { name: '최예정', pids: ['pd'] },
    'push_rm/uc': { name: '박가명', token: 'x' }, 'push_rm/ua': { name: '김하나', token: 'y' },
    'meta/teams': { pairs: ['이두리,박가명', '김하나,최예정'], mate: { 이두리: '박가명', 박가명: '이두리', 김하나: '최예정', 최예정: '김하나' } } };
}
(async () => {
  const b = await chromium.launch();
  const open = async (seed, who, vp, day) => {
    const c = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul' }, vp || { viewport: { width: 1288, height: 900 } }));
    await c.addInitScript(([s, u]) => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify(u)); }, [seed, who || BOSS]);
    await c.route('**/*', route => {
      const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...x] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = x.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
    });
    await c.clock.install({ time: at(day || D, '10:00') });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (/규칙 거절/.test(m.text())) p.errs.push(m.text()); });
    await p.goto(BASE + 'hub/'); await p.clock.runFor(4000); await p.waitForSelector('.hb7-hero', { timeout: 15000 }); await p.clock.runFor(2000); return p;
  };
  const has = (p, k) => p.evaluate(x => !!window.__seed[x], k), doc = (p, k) => p.evaluate(x => window.__seed[x], k);
  const todo = async p => (await p.locator('.hm-todo').count()) ? (await p.innerText('.hm-todo')).replace(/\s+/g, ' ') : '';
  const step = async p => { await p.clock.runFor(1500); };

  console.log('① 마지막 근로일 다음 날 저절로');
  let p = await open(base()), t = await todo(p);
  ok(!await has(p, 'devices/uc') && !await has(p, 'devices/uc2') && !await has(p, 'leave_dev/uc') && !await has(p, 'push_rm/uc'), '어제까지 일한 분: 휴대폰 2대 · 승인 · 알림 풀림');
  ok(await has(p, 'devices/ud') && await has(p, 'leave_dev/ud'), '오늘이 마지막 근로일인 분: 그대로');
  ok(await has(p, 'devices/ua') && await has(p, 'leave_dev/ua') && await has(p, 'push_rm/ua') && await has(p, 'devices/ub'), '재직 중인 분: 그대로');
  let tm = await doc(p, 'meta/teams'); ok(tm.pairs.join() === '김하나,최예정' && !tm.mate['이두리'] && tm.mate['김하나'] === '최예정', '2인 1조는 그 조만 풀림');
  ok((await doc(p, 'leave_dev/ub')).pids.join() === 'pb', '짝 휴대폰에서 퇴사자 연차 보기만 빠짐');
  ok(/퇴사자 휴대폰 연결 끊음 박가명/.test(t), '첫 화면 안내: ' + t);
  ok(!/비밀번호|4자리/.test(t), '룸메이드 퇴사는 비밀번호 알림 없음');
  const lg = await doc(p, 'uploads/quitoff'); ok(lg.log.length === 1 && lg.log[0].dev === 2 && lg.log[0].auto && lg.csv === '', '기록 남음');
  ok(await has(p, 'staff/c') && await has(p, 'leave_people/pc'), '직원 명단 · 연차 기록은 그대로');
  const r0 = await p.evaluate(() => window.__reads); await p.evaluate(() => { window.__seed['devices/zz'] = { name: '박가명', date: '2026-11-01' }; });
  await p.reload(); await p.clock.runFor(4000); ok(/연결 끊음/.test(await todo(p)), '다시 열어도 (명단 다시 안 읽고) 안내 보임');
  ok(!p.errs.length, '오류 없음 ' + p.errs.join()); await p.context().close();

  console.log('② 저절로 안 끊고 물어보기');
  let s = base(); s['staff/c2'] = st('박가명', '룸메이드', '', { hired: '2026-12-27' }); p = await open(s); t = await todo(p);
  ok(await has(p, 'devices/uc') && /퇴사자 휴대폰 확인 · 박가명/.test(t), '같은 이름 재직자 있음 → 물어봄'); await p.context().close();
  s = base(); s['days/' + D].maids.push('박가명'); p = await open(s); ok(await has(p, 'devices/uc') && /확인 · 박가명/.test(await todo(p)), '오늘 배정에 있음 → 물어봄');
  await p.click('.hm-todo [data-quit]'); await step(p); t = await p.innerText('.qo'); ok(/오늘 배정에 이름이 있어요/.test(t), '창에 까닭');
  await p.click('[data-qo=keep]'); await step(p); ok(await has(p, 'devices/uc') && !/확인이 필요한 분/.test(await p.innerText('.qo')), '「그대로 두기」 → 안 끊고 안 물음');
  await p.context().close();
  s = base(); s['devices/uc2'].date = '2026-12-27'; p = await open(s); ok(await has(p, 'devices/uc'), '퇴사일 뒤 등록한 휴대폰 → 물어봄');
  p.on('dialog', d => d.accept()); await p.click('.hm-todo [data-quit]'); await step(p); await p.click('[data-qo=cut]'); await step(p);
  ok(!await has(p, 'devices/uc') && !await has(p, 'devices/uc2') && !await has(p, 'leave_dev/uc'), '「연결 끊기」 누르면 끊김'); await p.context().close();
  s = base(); for (let i = 0; i < 8; i++) { s['staff/m' + i] = st('여럿' + i, '룸메이드', '2026-12-20'); s['devices/m' + i] = dev('여럿' + i); } p = await open(s);
  ok(await has(p, 'devices/m0') && await has(p, 'devices/uc') && /확인 · /.test(await todo(p)), '한꺼번에 9명 → 저절로 안 끊음');
  p.on('dialog', d => d.accept()); await p.click('.hm-todo [data-quit]'); await step(p); await p.click('[data-qo=all]'); await step(p); ok(!await has(p, 'devices/m0') && !await has(p, 'devices/m7') && await has(p, 'devices/ua'), '「모두 끊기」'); await p.context().close();
  s = base(); s['staff/c'].left = ''; s['leave_people/pc'].quit = '2026-12-20'; p = await open(s); ok(await has(p, 'devices/uc') && /확인 · 박가명/.test(await todo(p)), '연차 명단만 퇴사 → 물어봄'); await p.context().close();
  s = base(); delete s['staff/c']; s['leave_people/pc'].quit = '2026-12-20'; p = await open(s); ok(!await has(p, 'devices/uc'), '직원 명단에 없고 연차 명단 퇴사 → 끊음'); await p.context().close();

  console.log('③ 공용 비밀번호 알림');
  s = base(); s['staff/h'] = st('정가명', '하우스키퍼', '2026-12-24'); s['staff/s'] = st('한가명', '사우나', '2026-12-20'); s['staff/o'] = st('옛가명', '미화', '2026-10-01'); s['misched_secret/code'] = { code: '0000', at: at('2026-12-05', '10:00') };
  p = await open(s); t = await todo(p); ok(/공용 계정 비밀번호 바꾸기 퇴사 정가명/.test(t) && /근무자 공통 4자리 바꾸기 퇴사 한가명 ·/.test(t), '하우스키퍼 → 계정, 사우나 → 4자리, 두 달 전 퇴사는 뺌: ' + t);
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await step(p); await p.screenshot({ path: OUT + '/home_' + w + '.png' });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + 'px 안 넘침'); }
  await p.setViewportSize({ width: 1288, height: 900 }); await p.click('.hm-todo [data-quit]'); await step(p); await p.screenshot({ path: OUT + '/dlg.png' });
  await p.evaluate(() => { window.__seed['misched_secret/code'].at = Date.now(); }); await p.click('[data-qo=pw][data-t=acct]'); await step(p); t = await p.innerText('.qo');
  ok(!/비밀번호 바꾸기/.test(t), '「바꿨어요」 → 계정 알림 없어짐'); ok(!/공통 4자리 바꾸기/.test(t), '4자리는 실제로 바꾸면 저절로 없어짐');
  await p.click('[data-qo=x]'); await step(p); ok(!/바꾸기/.test(await todo(p)), '첫 화면에서도 없어짐'); ok(!p.errs.length, '오류 없음 ' + p.errs.join()); await p.context().close();

  console.log('④ 하우스키퍼 계정 · 휴대폰');
  p = await open(base(), HK); ok(await has(p, 'devices/uc') && !/퇴사/.test(await todo(p)), '하우스키퍼 계정에서는 아무 일도 안 함'); await p.context().close();
  s = base(); s['days/' + D].maids.push('박가명'); s['staff/h'] = st('정가명', '하우스키퍼', '2026-12-24');
  p = await open(s, BOSS, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); await p.click('.hm-todo [data-quit]'); await step(p); await p.screenshot({ path: OUT + '/phone.png' });
  ok(await p.evaluate(() => document.querySelector('.qo').scrollWidth <= document.querySelector('.qo').clientWidth), '휴대폰 창 안 넘침'); await p.context().close();
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
