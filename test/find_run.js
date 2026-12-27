// 🔎 찾기 시험 (12/27) — 호실 · 층 · 이름 · 메뉴 · 단축키 · 4자리 · 휴대폰 뒤로. 가짜 store, 실제 Firebase 안 씀
// 실행: node test/find_run.js   (SHOT=폴더 → 가명 화면 사진)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const BASE = 'https://haeundae-rm.github.io/', HUB = path.join(__dirname, '..'), RM = path.join(HUB, '..', 'rm'), SHOT = process.env.SHOT;
const D = '2026-12-27', at = (h, d) => Date.parse((d || D) + 'T' + h + ':00+09:00');
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const src = fs.readFileSync(path.join(__dirname, 'home_fit_run.js'), 'utf8');
const base = new Function(src.slice(src.indexOf('const D = '), src.indexOf('(async () =>')) + ';return seed')();
function seed() {
  const s = base({}), r = (s['jbr/' + D] = s['jbr/' + D] || { r: {} }).r;
  Object.assign(r, { 1205: ['1', '메이드가', '침대 가드', '', 1, 0], 1206: ['1', '메이드가', '', '', 0, 0], 1207: ['2', '메이드가,메이드나', '', '', 0, 0], 1208: ['', '', '', '', 0, 0] });
  s['days/' + D + '/recs/zz1'] = { room: '1205', maid: '메이드가', status: '정상', at: at('09:42') };
  s['days/2026-12-21/recs/z1'] = { room: '1205', maid: '메이드나', status: '이상', issues: ['샤워기 물샘'], memo: '', at: at('13:00', '2026-12-21') };
  s['days/2026-12-24/recs/z2'] = { room: '1205', maid: '메이드다', status: '정상', at: at('13:00', '2026-12-24') };
  s['days/2026-12-24/recs/z3'] = { room: '1206', maid: '메이드라', status: '정상', at: at('13:00', '2026-12-24') };
  s['lost/l1'] = { date: '2026-12-18', room: '1205', item: '휴대폰 충전기', cat: '일반', chk: true, act: '', by: '메이드가', at: 1 };
  s['insp/2026-12-15_a'] = { v: 2, date: '2026-12-15', room: '1205', maid: '메이드나', by: '점검자', photos: [{ t: '1205호', plate: true }, { t: '욕실 거울 얼룩' }], extra: [], n: 1, close: '', state: '확인' };
  s['voc/v1'] = { date: '2026-12-10', room: '1205', text: '객실이 깨끗했어요', cat: '객실', kind: '칭찬' };
  s['exitw/' + D] = { date: D, rooms: { 1205: { hm: '08:31' } }, at: at('08:31') };
  s['staff/f1'] = { name: '메이드가', job: '룸메이드', status: '재직', hired: '2024-03-02', left: '' }; s['staff/f2'] = { name: '<b>홍가명</b>', job: '사우나', status: '퇴사', hired: '2023-01-02', left: '2026-10-01' };
  s['meta/late_' + D] = { date: D, rooms: { 1205: { at: '12:00' } } };
  return s;
}
(async () => {
  const b = await chromium.launch(), errs = [];
  async function open(w, h, o = {}) {
    const c = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h }, deviceScaleFactor: SHOT ? 2 : 1, isMobile: !!o.phone, hasTouch: !!o.phone });
    await c.addInitScript(([s, o]) => { window.__seed = s; window.__live = 1; window.__hubFast = 1; if (o.deny) window.__denyQ = 1; if (!o.nopin) ['hub_pin_ok', 'hub_pin_ok_close', 'hub_pin_ok_insp'].forEach(k => sessionStorage.setItem(k, '9999999999999'));
      sessionStorage.setItem('fu', JSON.stringify({ uid: o.hk ? 'nBL2QYezEmRNRmBRMXN6LNPJO2s2' : 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+' + (o.hk ? 'hk' : 'admin') + '@gmail.com' })); }, [seed(), o]);
    await c.route('**/*', r => { const x = r.request().url(); if (!x.startsWith(BASE)) return r.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...y] = x.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = y.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(HUB, 'test/fake_store.js') : path.join(app === 'rm' ? RM : HUB, f);
      if (!fs.existsSync(file)) return r.fulfill({ status: 404, body: '' });
      const ty = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' }[path.extname(file)] || 'application/json';
      r.fulfill({ status: 200, contentType: ty + (ty === 'image/png' ? '' : '; charset=utf-8'), body: fs.readFileSync(file) }); });
    await c.clock.install({ time: at('10:23') }); const p = await c.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + 'hub/' + (o.at || '')); await p.clock.runFor(3000); await p.waitForTimeout(250); await p.clock.runFor(1500); return p;
  }
  const type = async (p, t) => { await p.fill('#fdq', t); await p.clock.runFor(900); await p.waitForTimeout(80); return p.evaluate(() => document.querySelector('.fd-l').innerText); };
  const shot = (p, n) => SHOT && p.screenshot({ path: path.join(SHOT, n + '.png') });
  await Promise.all([[1000, 720], [1093, 720], [1288, 800], [1440, 738]].map(async ([w, h]) => {
    const p = await open(w, h), o = await p.evaluate(() => { const a = document.querySelector('.fd-top').getBoundingClientRect(), m = document.querySelector('.ml-top').getBoundingClientRect(); return { x: document.documentElement.scrollWidth - innerWidth, y: document.documentElement.scrollHeight - innerHeight, over: a.right > m.left && a.left < m.right && a.bottom > m.top && a.top < m.bottom, r: a.right <= innerWidth && m.right <= innerWidth, line: Math.abs(a.top + a.height / 2 - m.top - m.height / 2) }; });
    ok(o.x <= 0 && !o.over && o.r && o.line < 8, w + ': 찾기 칸이 겹침 · 넘침 없이 한 줄 ' + JSON.stringify(o));
    await shot(p, '첫화면_' + w); await p.keyboard.press('Control+k'); const t = await type(p, '1205'); ok(/정비 완료 09:42/.test(t), w + ': Ctrl+K → 1205'); await shot(p, '호실_' + w); await p.context().close();
  }));
  { const p = await open(1440, 738); await p.keyboard.press('/'); ok(await p.evaluate(() => document.activeElement.id === 'fdq' && document.activeElement.value === ''), '/ 로 열리고 바로 적음');
    let t = await type(p, '1205호'); ok(['침대 가드', '메이드가', '늦은퇴실', '퇴실 감지 08:31', '샤워기 물샘', '휴대폰 충전기', '욕실 거울 얼룩', '객실이 깨끗했어요', '최근 14일 2번'].every(x => t.includes(x)) && !t.includes('메이드라'), '호실: 오늘 · 메모 · 지난 기록 모두, 옆방 기록은 안 섞임 ' + t.replace(/\n/g, ' ').slice(0, 260));
    const r0 = await p.evaluate(() => window.__reads); await type(p, '1206'); const r1 = await p.evaluate(() => window.__reads); await type(p, '1205'); const r2 = await p.evaluate(() => window.__reads); ok(r1 - r0 <= 24 && r2 === r1, '읽기: 새 호실 ' + (r1 - r0) + '건, 다시 찾으면 ' + (r2 - r1) + '건');
    t = await type(p, '12층'); ok(/12층/.test(t) && /1205/.test(t), '층: ' + t.replace(/\n/g, ' ').slice(0, 80)); await p.click('.fd-c >> text=1207'); await p.clock.runFor(500); ok((await p.inputValue('#fdq')) === '1207', '층 → 호실 누르기');
    t = await type(p, '메이드가'); ok(/오늘 \d+실 중 완료/.test(t) && t.includes('1205') && t.includes('입사 2024-03-02'), '이름: 오늘 배정 방 + 명단'); await shot(p, '이름_1440');
    t = await type(p, '홍가명'); ok(t.includes('<b>홍가명</b>') && /퇴사/.test(t), '이름에 기호가 있어도 글자로만');
    for (const [q, w] of [['식단', '주간 식단'], ['경위서', '문서 양식'], ['ㅅㄷㅁ', '습득물'], ['분실물', '습득물'], ['재고', '재고조사'], ['티비', '냉장고 · TV 현황']]) { t = await type(p, q); ok(t.includes(w), '메뉴 ' + q + ' → ' + w); if (q === '재고') await shot(p, '메뉴_1440'); }
    t = await type(p, '없는말임'); ok(/찾지 못했어요/.test(t), '없으면 안내'); t = await type(p, '9999'); ok(/찾지 못했어요/.test(t), '없는 호실 안내');
    await p.keyboard.press('Escape'); ok(!(await p.$('.fd')), 'Esc 로 닫힘');
    await p.keyboard.press('Control+k'); await type(p, '식단'); await p.keyboard.press('Enter'); await p.clock.runFor(500); ok(await p.evaluate(() => location.hash === '#meal' && !document.querySelector('.fd')), 'Enter 로 첫 결과 열기 ' + await p.evaluate(() => location.hash));
    ok(await p.evaluate(() => { scrollTo(200, 0); return scrollX === 0; }), '주간 식단: 옆으로 안 밀림');
    await p.keyboard.press('Control+k'); await type(p, '1205'); const [w] = await Promise.all([p.context().waitForEvent('page'), p.click('.fd-r >> text=담당')]); await w.waitForURL(/jbr/); ok(/fl=12/.test(w.url()), '오늘 줄 → 정비보고서 그 층(따로 창)'); await w.close();
    await p.keyboard.press('Control+k'); await type(p, '1205'); const [l] = await Promise.all([p.context().waitForEvent('page'), p.click('.fd-r >> text=충전기')]); await l.waitForURL(/lost/); await l.clock.runFor(3000); await l.waitForTimeout(400); ok(await l.evaluate(() => document.querySelector('#fq') && document.querySelector('#fq').value === '1205' && document.body.innerText.includes('휴대폰 충전기')), '습득물 줄 → 대장에서 1205 찾기'); await p.context().close(); }
  { const p = await open(1440, 738, { nopin: 1 }); await p.keyboard.press('Control+k'); let t = await type(p, '메이드가'); ok(!t.includes('입사') && /4자리/.test(t), '4자리 전: 명단 안 나옴'); t = await type(p, '1205'); ok(!t.includes('거울') && /4자리/.test(t), '4자리 전: 인스펙션 내용 안 나옴');
    await type(p, '결산마감'); await p.keyboard.press('Enter'); await p.clock.runFor(500); ok(await p.evaluate(() => !!document.querySelector('.pn-bg') && location.hash !== '#close'), '결산은 4자리 먼저'); await p.click('.pn-bg h3'); await p.keyboard.press('Control+k'); ok(!(await p.$('.fd')), '4자리 창 위에는 안 열림'); await p.context().close(); }
  { const p = await open(1440, 738, { hk: 1 }); await p.keyboard.press('Control+k'); let t = ''; for (const q of ['인사', '결산', '연차', '수불서', '면담', '편성', '서명']) t += await type(p, q) + '|'; ok(!/직원 명단|결산마감|룸메이드 연차|객실\/사우나 수불서|면담 기록|스케줄 편성|서명 받기/.test(t), '하우스키퍼: 안 보이는 메뉴는 찾기에도 없음'); t = await type(p, '1205'); ok(/정비 완료/.test(t), '하우스키퍼: 호실 찾기'); await p.context().close(); }
  { const p = await open(390, 844, { phone: 1 }); await shot(p, '휴대폰_첫화면'); ok(await p.evaluate(() => { const a = document.querySelector('.fd-top').getBoundingClientRect(); return document.documentElement.scrollWidth <= 390 && a.top < 300 && a.right <= 390 && Math.abs(a.top - document.querySelector('.ml-top').getBoundingClientRect().top) < 8; }), '휴대폰: 위쪽에 찾기, 옆 넘침 없음');
    await p.tap('.fd-top'); await type(p, '1205'); await shot(p, '휴대폰_호실'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= 390 && document.querySelector('.fd-b').getBoundingClientRect().right <= 390), '휴대폰: 결과 창 폭');
    await p.evaluate(() => history.back()); await p.waitForTimeout(200); ok(await p.evaluate(() => !document.querySelector('.fd') && /hub\/$/.test(location.pathname)), '휴대폰 뒤로 = 찾기만 닫힘');
    await p.tap('.fd-top'); await type(p, '식단'); await p.tap('.fd-r'); await p.waitForTimeout(200); await p.clock.runFor(500); ok(await p.evaluate(() => location.hash === '#meal'), '휴대폰: 메뉴 누르면 이동'); await p.evaluate(() => history.back()); await p.waitForTimeout(200); await p.clock.runFor(300); ok(await p.evaluate(() => location.hash === ''), '휴대폰: 거기서 뒤로 = 첫 화면'); await p.context().close(); }
  ok(!errs.length, '오류 없음 ' + errs.slice(0, 3)); await b.close();
  console.log('결과: ' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
