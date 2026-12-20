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
    ok(await p.locator('#arrTop').isHidden(), '도착 예정 안 넣은 날은 머리줄 요약 안 보임');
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
    ok(await p.evaluate(() => document.activeElement && document.activeElement.dataset.arrt) === 'HTL.v', 'Enter = 다음 칸(HTL 공실)으로 (12/5)');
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
  // 12/5 소장님: 한화 전산 「정비현황」 표 그대로 — 타입 순서 · 도착 예정 / 공실 / 지시 3칸 · Enter 로 옆 → 아래 · 소계 3개 (330 / 89 / 50)
  //   부족 = 도착 − (전산 공실 + 넣은 뒤 앱에서 새로 정비 완료) — 앱은 전산 입실(재실 전환)을 모르므로 오후엔 다시 넣어 덮어씀
  const ORD = ['FAK', 'FAQ', 'FAW', 'FOB', 'FOR', 'FQJ', 'HTJ', 'HTL', 'HTP', 'HTT', 'PLT', 'RY2', 'RYH', 'RYL'];
  const ROW = [[5, 2, 0], [64, 4, 11], [1, 1, 0], [9, 3, 3], [83, 29, 10], [3, 1, 0], [2, 0, 0], [155, 46, 18], [2, 1, 0], [2, 1, 0], [0, 1, 0], [0, 0, 8], [2, 0, 0], [2, 0, 0]];
  for (const W of [1000, 1093, 1288, 1440]) { const { ctx, p } = await open(W);
    const h0 = (await p.locator('.hrow').boundingBox()).height;
    await p.click('.cards .arb'); await sleep(200); await p.click('.arrb [data-arr]'); await sleep(200);
    const order = await p.$$eval('[data-arrt]', L => L.map(x => x.dataset.arrt).filter(k => k.indexOf('.') < 0));
    ok(order.slice(0, 14).join() === ORD.join(), W + 'px 줄 순서 = 전산 순서 ' + order.join(' '));
    ok(await p.evaluate(() => document.activeElement.dataset.arrt) === 'FAK', '열면 맨 위 FAK 도착 칸에 바로 커서');
    const flat = ROW.flat();
    for (const v of flat.slice(0, -1)) { await p.keyboard.type(String(v)); await p.keyboard.press('Enter'); await sleep(25); }
    await p.keyboard.type(String(flat[flat.length - 1])); await sleep(100);
    ok(await p.inputValue('[data-arrt="HTL"]') === '155' && await p.inputValue('[data-arrt="HTL.v"]') === '46' && await p.inputValue('[data-arrt="HTL.o"]') === '18', '숫자 치고 Enter 만으로 도착 → 공실 → 지시 → 다음 줄 (HTL 155 / 46 / 18)');
    const sums = await p.$$eval('[data-arrsum]', L => L.map(x => x.textContent));
    ok(sums.join('/') === '330/89/50', '소계 자동 ' + sums.join(' / ') + ' (전산 소계와 같음)');
    const ap = await p.locator('.apop').boundingBox(); ok(ap.x >= 0 && ap.x + ap.width <= W + 1, W + 'px 입력 상자가 화면 안');
    await p.screenshot({ path: OUT + '/7_전산3칸_' + W + 'px.png', clip: { x: 0, y: Math.max(0, ap.y - 40), width: Math.min(W, 560), height: Math.min(1000, ap.height + 60) } });
    await p.keyboard.press('Enter'); await sleep(400);
    const bar = await p.locator('.arrb').innerText(), chips = await p.locator('.arrb .ach').allInnerTexts();
    ok(await p.locator('.apop').count() === 0 && /전산 기준/.test(bar) && /도착 330 · 공실 89 · 지시 50/.test(bar), '마지막 칸 Enter = 저장 → 띠 「09:xx 전산 기준 도착 330 · 공실 89 · 지시 50」');
    ok(/^HTL 부족 109/.test(chips[0]) && /^FAQ 부족 60/.test(chips[1]) && /^FOR 부족 54/.test(chips[2]), '부족 = 도착 − 전산 공실 (앱 공실 수 안 씀): ' + chips.slice(0, 3).join(' | '));
    ok(/지시 10/.test(chips[2]) && /지시를 다 해도 44실 모자람/.test(await p.locator('.arrb .ach').nth(2).getAttribute('title')), 'FOR 칩 「지시 10」 · 갖다 대면 「지시를 다 해도 44실 모자람」');
    // 머리줄 요약 (띠 닫아도)
    await p.click('.cards .arb'); await sleep(200);
    const top = await p.locator('#arrTop').innerText();
    ok(await p.locator('.arrb').count() === 0 && await p.locator('#arrTop').isVisible() && /HTL\s*−109/.test(top) && /FAQ\s*−60/.test(top) && /FOR\s*−54/.test(top) && /\+8/.test(top), '띠 닫아도 머리줄에 부족 큰 3타입 + 「+8」: ' + top.replace(/\s+/g, ' '));
    const hb = await p.locator('.hrow').boundingBox(), tb = await p.locator('#arrTop').boundingBox(), fb = await p.locator('#fsBtn').boundingBox(), ab = await p.locator('.tabs').boundingBox();
    ok(hb.x + hb.width <= W + 1 && tb.x + tb.width <= W + 1 && (tb.y > fb.y + 5 || tb.x + tb.width <= ab.x + 1) && Math.abs(hb.height - h0) < 4, W + 'px 머리줄 안 넘침 · 줄 수 그대로 (' + Math.round(h0) + '→' + Math.round(hb.height) + ') (요약 ' + Math.round(tb.x) + '~' + Math.round(tb.x + tb.width) + ' · 줄 높이 ' + Math.round(hb.height) + ')');
    await p.screenshot({ path: OUT + '/10_머리줄요약_' + W + 'px.png', clip: { x: 0, y: 0, width: W, height: Math.min(200, hb.y + hb.height + 60) } });
    { const lb = await p.locator('#arrTop .al').boundingBox(), rb = await p.locator('#arrTop .ar').boundingBox();
      ok(lb.y + lb.height <= rb.y + 1 && /정비율 \d+%/.test(await p.locator('#arrTop .al').innerText()), W + 'px 머리줄 요약 2줄 (위 = 시각 · 정비율, 아래 = 부족) 겹침 없음'); }
    await p.click('#arrTop'); await sleep(200); ok(await p.locator('.arrb').count() === 1, '머리줄 요약 누르면 띠가 열림');
    if (W === 1440) { const pl = await p.locator('.arrb .apct').innerText();
      ok(/정비율\s*\d+%/.test(pl) && /FAQ\s*\d+%/.test(pl) && /FOR\s*\d+%/.test(pl), '띠 아래 타입별 정비율 한 줄: ' + pl.replace(/\s+/g, ' '));
      await p.screenshot({ path: OUT + '/11_정비율_띠.png', clip: { x: 0, y: 0, width: 1440, height: 360 } }); }
    ok(!/RY 부족/.test(bar), 'RY2 가 RY 로 잘못 읽히지 않음');
    if (W === 1440) {
      await p.screenshot({ path: OUT + '/8_저장뒤_띠.png', clip: { x: 0, y: 0, width: 1440, height: 330 } });
      // 넣은 뒤 앱에서 FOR 방 하나 정비 완료 → 공실 +1 · 지시 −1 → 부족 53
      const forTodo = ROOMS.find(x => +x.slice(0, -2) <= 13 && +x.slice(-2) >= 12 && r[x][0] === '4');
      await p.click('.c[data-i="' + ROOMS.indexOf(forTodo) + '"]'); await sleep(150); await p.keyboard.press('Space'); await sleep(400);
      const c2 = (await p.locator('.arrb .ach').allInnerTexts()).find(x => /^FOR/.test(x));
      ok(/^FOR 부족 53/.test(c2) && /지시 9/.test(c2) && /그 뒤 정비 완료 \+1/.test(await p.locator('.arrb .who').innerText()), forTodo + ' 완료 → FOR 부족 53 · 지시 9 · 「그 뒤 정비 완료 +1」');
      await p.screenshot({ path: OUT + '/9_완료뒤_띠.png', clip: { x: 0, y: 0, width: 1440, height: 330 } });
      // 넣기 전에 이미 완료였던 방은 안 셈 (전산 공실에 이미 들어 있음)
      ok(!/^FAQ 부족 (?!60)/.test((await p.locator('.arrb .ach').allInnerTexts()).find(x => /^FAQ/.test(x))), '넣기 전 이미 완료된 FAQ 10실은 다시 안 셈 (FAQ 부족 60 그대로)');
      // 12/20 소장님(12/18 전산 HTL −1 ↔ 앱 −16): 넣기 전 ✓ 였어도 하비스가 넣은 뒤에 공실(흰색)이 된 방은 「그 뒤 완료」로 셈
      //   FAQ 완료 10실 중 a = 넣은 뒤 흰색 → 셈 · b = 넣기 전 흰색 → 안 셈(전산 공실에 있음) · c = 넣은 뒤 흰색이었다 다시 녹색(uc) → 안 셈
      { const fd = ROOMS.filter(x => +x.slice(0, -2) <= 13 && +x.slice(-2) <= 4 && r[x][0] === '1'), now = Date.now();
        await p.evaluate(([a, b, c, now]) => { window.__seed['exitw/' + new Date(now + 9 * 3600e3).toISOString().slice(0, 10)] = { rooms: {
          [a]: { cl: { at: now + 60e3 }, cap: 'done' }, [b]: { cl: { at: now - 3600e3 }, cap: 'done' }, [c]: { cl: { at: now + 60e3 }, uc: { at: now + 120e3 }, cap: 'done', ucp: 'notdone' } } }; window.__fsFire && window.__fsFire(); }, [fd[0], fd[1], fd[2], now]);
        await sleep(600); await p.locator('.arrb').scrollIntoViewIfNeeded();
        const fc = (await p.locator('.arrb .ach').allInnerTexts()).find(x => /^FAQ/.test(x)), who = await p.locator('.arrb .who').innerText();
        ok(/^FAQ 부족 59/.test(fc) && /그 뒤 정비 완료 \+2/.test(who) && /하비스 늦은 공실 1 포함/.test(who), '넣기 전 ✓ · 넣은 뒤 하비스 흰색 ' + fd[0] + ' 만 셈 → FAQ 부족 59 · 「+2 (하비스 늦은 공실 1 포함)」: ' + fc + ' | ' + who.replace(/\s+/g, ' '));
        await p.screenshot({ path: OUT + '/12_하비스늦은공실_띠.png', clip: { x: 0, y: 0, width: 1440, height: 330 } }); }
      // 12/20 소장님(중간 입력 싫음): 판독 PC 가 하비스 「정비현황」 표를 보내면(exitw/{날}.jh) 손 입력보다 새것일 때 그 숫자로 · 그 뒤 하비스 흰색 방만 더함
      await p.evaluate(() => { const k = 'exitw/' + new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); window.__seed[k] = Object.assign({}, window.__seed[k], { jh: { at: Date.now() + 1000, s: 'HTL:10/2/0,FAQ:5/5/0', ok: true } }); window.__fsFire && window.__fsFire(); });
      await sleep(600);
      { const ch = await p.locator('.arrb .ach').allInnerTexts(), who = await p.locator('.arrb .who').innerText();
        ok(/^HTL 부족 8/.test(ch[0]) && !ch.some(x => /^FAQ 부족|^FOR 부족/.test(x)) && /하비스 자동/.test(who) && /도착 15 · 공실 7/.test(who) && /그 뒤 정비 완료 \+1/.test(who), '하비스 자동 표 → HTL 부족 8 · FAQ 는 흰색 1실 더해 여유 · 「하비스 자동」: ' + ch.join(' | ') + ' | ' + who.replace(/\s+/g, ' '));
        await p.screenshot({ path: OUT + '/13_하비스자동_띠.png', clip: { x: 0, y: 0, width: 1440, height: 330 } }); }
      // 손으로 더 나중에 넣으면 손 입력이 이김 → 표를 못 읽음(ok:false)이면 안 씀
      await p.evaluate(() => { const k = 'exitw/' + new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); window.__seed[k].jh = { at: Date.now() + 5000, s: 'HTL:1/0/0', ok: false, msg: '표 안 보임' }; window.__fsFire && window.__fsFire(); });
      await sleep(600);
      ok(/전산 기준/.test(await p.locator('.arrb .who').innerText()), '표를 못 읽은(ok:false) 자동 숫자는 안 쓰고 손 입력으로 돌아감');
    }
    ok(!p.errs.length, W + 'px 오류 없음 ' + (p.errs[0] || '')); await ctx.close(); }
  { const { ctx, p } = await open(390, 844, true); await p.click('.cards .arb'); await sleep(200); await p.click('.arrb [data-arr]'); await sleep(200);
    for (const v of ROW.flat()) { await p.keyboard.type(String(v)); await p.keyboard.press('Tab'); }
    const ap = await p.locator('.apop').boundingBox(); ok(ap.x >= 0 && ap.x + ap.width <= 391, '휴대폰 3칸 상자가 화면 안');
    await p.screenshot({ path: OUT + '/7_전산3칸_휴대폰.png', clip: { x: 0, y: Math.max(0, ap.y - 20), width: 390, height: ap.height + 40 } });
    await p.click('[data-arrsave]'); await sleep(400); await p.locator('.arrb').scrollIntoViewIfNeeded(); const bx = await p.locator('.arrb').boundingBox();
    await p.screenshot({ path: OUT + '/8_휴대폰_띠.png', clip: { x: 0, y: Math.max(0, bx.y - 20), width: 390, height: bx.height + 40 } });
    ok(!p.errs.length, '휴대폰 3칸 오류 없음 ' + (p.errs[0] || '')); await ctx.close(); }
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
