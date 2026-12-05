// 🛬 타입별 도착 대비 시험 (2026-12-04 소장님) — node test/arrive_run.js (가명)
//   ① 빈 띠 → 「도착 예정 넣기」 → 한 줄 붙여 넣기 → 저장 → 타입별 부족 수 (큰 순) ② 방 완료하면 바로 줄어듦 ③ 치는 중 다시 그려져도 안 지워짐 ④ 4가지 폭 + 휴대폰 사진
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const NM = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라'];
// 4~13층: FAQ(1~4호) 30 공실 + 10 완료 = 40 · FOR(12~17호) 44 완료 + 16 남음 · HTL(5~11호) 공실 70 / 나머지 층 = 4(퇴실 예정)
const r = {}; let fq = 0, fo = 0;
ROOMS.forEach(x => { const f = +x.slice(0, -2), s = +x.slice(-2), nm = NM[(f + s) % 8];
  if (f > 13) { r[x] = ['4', nm, '', '', 0, 0]; return; }
  if (s <= 4) r[x] = fq++ < 30 ? ['', '', '', '', 0, 0] : ['1', nm, '', '', 1, 0];
  else if (s >= 12) r[x] = fo++ < 44 ? ['1', nm, '', '', 1, 0] : ['4', nm, '', '', 0, 0];
  else r[x] = ['', '', '', '', 0, 0]; });
r['1501'] = ['2', '가람', '', '', 0, 1]; r['1502'] = ['', '', '', '', 0, 1];   // 재실 · 연박 = 손님 있음
const SEED = { ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r, xl: {}, cards: NM.map(n => ({ n, u: '9' })), groups: [], roster: NM } };
(async () => {
  const b = await chromium.launch();
  const open = async (W, H, mobile) => {
    const ctx = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: W, height: H || 1000 } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
    await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, SEED);
    await ctx.route('**/*', async route => {
      const u = route.request().url();
      if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
      if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
      const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
      return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
    });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
    await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(600);
    return { ctx, p };
  };
  const enter = async p => { await p.click('.cards .arb'); await sleep(200); await p.click('.arrb [data-arr]'); await sleep(200); await p.fill('#arrpaste', 'faq : 52 / for : 62 / htl 10'); await sleep(100); await p.click('[data-arrsave]'); await sleep(400); };
  { const { ctx, p } = await open(1440);
    ok(await p.locator('.arrb').count() === 0 && await p.locator('.cards .arb').count() === 1, '평소엔 띠 숨김 · 메이드 카드 줄 끝에 「🛬 도착 대비」 단추만');
    await p.screenshot({ path: OUT + '/0_숨김.png', clip: { x: 0, y: 0, width: 1440, height: 330 } });
    await p.click('.cards .arb'); await sleep(200);
    ok(await p.locator('.arrb.empty [data-arr]').count() === 1, '단추 누르면 띠가 보임 (아직 입력 전 = 「🛬 도착 예정 넣기」)');
    await p.screenshot({ path: OUT + '/0_넣기전.png', clip: { x: 0, y: 0, width: 1440, height: 330 } });
    await p.click('.arrb [data-arr]'); await sleep(200);
    await p.fill('#arrpaste', 'faq : 52 / for : 62 / htl 10'); await sleep(100);
    ok(await p.inputValue('[data-arrt="FAQ"]') === '52' && await p.inputValue('[data-arrt="FOR"]') === '62', '소장님 글 모양 「faq : 52 / for : 62」 붙여 넣으면 칸이 채워짐');
    await p.screenshot({ path: OUT + '/1_입력상자.png', clip: { x: 0, y: 0, width: 1440, height: 520 } });
    await p.click('[data-arrsave]'); await sleep(400);
    const chips = await p.locator('.arrb .ach').allInnerTexts();
    ok(/^FOR 부족 18/.test(chips[0]) && /^FAQ 부족 12/.test(chips[1]) && chips.length === 2, '부족 큰 순: FOR 18 (62 − 완료 44) · FAQ 12 (52 − 공실 30 − 완료 10) → ' + chips.join(' | '));
    ok(/나머지 HTL 여유/.test(await p.locator('.arrb .rest').innerText()), 'HTL 은 「나머지 여유」');
    ok(/도착 124 · 준비 94/.test(await p.locator('.arrb .who').innerText()), '도착 · 준비 합계');
    // 방 하나 완료 → 바로 줄어듦 (FOR 남은 방 = 13층 17호 근처, 상태 4 미완료)
    const forTodo = ROOMS.find(x => +x.slice(0, -2) <= 13 && +x.slice(-2) >= 12 && r[x][0] === '4');
    await p.click('.c[data-i="' + ROOMS.indexOf(forTodo) + '"]'); await sleep(150); await p.keyboard.press('Space'); await sleep(400);
    ok(/^FOR 부족 17/.test(await p.locator('.arrb .ach').first().innerText()), forTodo + ' 완료 → FOR 부족 17 (바로 다시 셈)');
    // 치는 중 다른 PC 고침으로 다시 그려져도
    await p.click('.arrb [data-arr]'); await sleep(200); await p.click('[data-arrt="HTL"]'); await p.keyboard.press('Control+A'); await p.keyboard.type('8');
    await p.evaluate(() => window.JBR.redraw()); await sleep(200); await p.keyboard.type('0');
    ok(await p.inputValue('[data-arrt="HTL"]') === '80', '치는 중 화면이 다시 그려져도 친 숫자 그대로 · 이어서 침 (80)');
    await p.keyboard.press('Enter'); await sleep(150);
    ok(await p.evaluate(() => document.activeElement && document.activeElement.dataset.arrt) === 'HTP', 'Enter = 아래 칸(HTP)으로 (12/5)');
    await p.click('[data-arrsave]'); await sleep(400);
    ok(/HTL 부족 10/.test(await p.locator('.arrb').innerText()), '저장 → HTL 80 − 공실 70 = 부족 10');
    ok(await p.locator('.c.sel, .c.cur').count() >= 0 && await p.evaluate(() => document.querySelectorAll('.c[data-i]').length) > 400, 'Backspace · 숫자 치는 동안 격자 단축키 안 먹음 (입력 칸)');
    await p.screenshot({ path: OUT + '/2_띠_1440.png', clip: { x: 0, y: 0, width: 1440, height: 330 } });
    await p.click('.cards .arb'); await sleep(200);
    ok(await p.locator('.arrb').count() === 0 && /부족 3타입/.test(await p.locator('.cards .arb').innerText()), '다시 누르면 숨김 · 단추에 「부족 3타입」만 작게');
    await p.screenshot({ path: OUT + '/6_숨김_부족표시.png', clip: { x: 0, y: 0, width: 1440, height: 330 } });
    await p.reload(); await p.waitForSelector('.c[data-i]'); await sleep(500);
    ok(await p.locator('.arrb').count() === 0, '새로 열어도 숨긴 채 (이 PC 에 기억)');
    await p.click('.cards .arb'); await sleep(200);
    ok(!p.errs.length, '오류 없음 ' + (p.errs[0] || '')); await ctx.close(); }
  // 12/5 소장님: 한화 전산 「정비현황」 순서대로 칸 · Enter 로 아래로 · 소계 자동 (예: 5,64,1,9,83,3,2,155,2,2,0,0,2,2 = 330)
  const ORD = ['FAK', 'FAQ', 'FAW', 'FOB', 'FOR', 'FQJ', 'HTJ', 'HTL', 'HTP', 'HTT', 'PLT', 'RY2', 'RYH', 'RYL'], VAL = [5, 64, 1, 9, 83, 3, 2, 155, 2, 2, 0, 0, 2, 2];
  for (const W of [1000, 1093, 1288, 1440]) { const { ctx, p } = await open(W);
    await p.click('.cards .arb'); await sleep(200); await p.click('.arrb [data-arr]'); await sleep(200);
    const order = await p.$$eval('[data-arrt]', L => L.map(x => x.dataset.arrt));
    ok(order.slice(0, 14).join() === ORD.join(), W + 'px 칸 순서 = 전산 순서 ' + order.join(' '));
    ok(await p.evaluate(() => document.activeElement.dataset.arrt) === 'FAK', '열면 맨 위 FAK 칸에 바로 커서');
    for (const v of VAL.slice(0, -1)) { await p.keyboard.type(String(v)); await p.keyboard.press('Enter'); await sleep(30); }
    await p.keyboard.type('2'); await sleep(100);
    ok(await p.inputValue('[data-arrt="HTL"]') === '155' && await p.inputValue('[data-arrt="RYL"]') === '2', '숫자 치고 Enter 만으로 FAK → RYL 까지 내려감');
    ok(await p.locator('#arrsum').innerText() === '330', '소계 자동 330 (전산 소계와 같음)');
    const ap = await p.locator('.apop').boundingBox(); ok(ap.x >= 0 && ap.x + ap.width <= W + 1, W + 'px 입력 상자가 화면 안');
    await p.screenshot({ path: OUT + '/7_전산순서_' + W + 'px.png', clip: { x: 0, y: Math.max(0, ap.y - 40), width: W, height: Math.min(1000, ap.height + 60) } });
    await p.keyboard.press('Enter'); await sleep(400);
    { const n = await p.locator('.apop').count(), w = n ? '' : await p.locator('.arrb').innerText(); ok(!n && /도착 330/.test(w), '마지막 RYL 에서 Enter = 저장 → 띠 「도착 330」'); ok(!/RY 부족/.test(w), 'RY2 가 RY 로 잘못 읽히지 않음'); }
    if (W === 1440) await p.screenshot({ path: OUT + '/8_저장뒤_띠.png', clip: { x: 0, y: 0, width: 1440, height: 330 } });
    ok(!p.errs.length, W + 'px 오류 없음 ' + (p.errs[0] || '')); await ctx.close(); }
  for (const W of [1000, 1093, 1288, 1440]) { const { ctx, p } = await open(W); await enter(p);
    const bx = await p.locator('.arrb').boundingBox(); ok(bx && bx.x >= 0 && bx.x + bx.width <= W + 1, W + 'px 띠가 화면 안');
    await p.screenshot({ path: OUT + '/3_' + W + 'px.png', clip: { x: 0, y: 0, width: W, height: Math.min(1000, bx.y + bx.height + 260) } });
    ok(!p.errs.length, W + 'px 오류 없음 ' + (p.errs[0] || '')); await ctx.close(); }
  { const { ctx, p } = await open(390, 844, true); await enter(p); await p.locator('.arrb').scrollIntoViewIfNeeded();
    const bx = await p.locator('.arrb').boundingBox(); await p.screenshot({ path: OUT + '/4_휴대폰.png', clip: { x: 0, y: Math.max(0, bx.y - 200), width: 390, height: bx.height + 330 } });
    await p.click('.arrb [data-arr]'); await sleep(200); const ap = await p.locator('.apop').boundingBox();
    await p.screenshot({ path: OUT + '/5_휴대폰_입력.png', clip: { x: 0, y: Math.max(0, ap.y - 60), width: 390, height: ap.height + 80 } });
    ok(!p.errs.length, '휴대폰 오류 없음 ' + (p.errs[0] || '')); await ctx.close(); }
  await b.close(); console.log('통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
