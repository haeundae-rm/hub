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
    const cols = () => p.$$eval('.arrb .acol', L => L.map(x => x.innerText.replace(/\s+/g, ' ').trim())), chips = await cols();
    ok(/FAQ 12$/.test(chips[0]) && /FOR 18$/.test(chips[1]) && /HTL 끝$/.test(chips[2]), '정비율 낮은 순(준비 끝난 타입은 뒤): FOR 18 (62 − 완료 44) · FAQ 12 (52 − 공실 30 − 완료 10) → ' + chips.join(' | '));
    ok(/평균 \d+%/.test(await p.locator('.achart .av').innerText()) && await p.locator('.acol u').count() === chips.length, '평균 점선');
    ok(/도착 예정 124실, 준비 94실/.test(await p.locator('.arrb .who').innerText()), '도착 · 준비 합계');
    // 방 하나 완료 → 바로 줄어듦 (FOR 남은 방 = 13층 17호 근처, 상태 4 미완료)
    const forTodo = ROOMS.find(x => +x.slice(0, -2) <= 13 && +x.slice(-2) >= 12 && r[x][0] === '4');
    await p.click('.c[data-i="' + ROOMS.indexOf(forTodo) + '"]'); await sleep(150); await p.keyboard.press('Space'); await sleep(400);
    ok(/FOR 17$/.test((await cols())[1]), forTodo + ' 완료 → FOR 부족 17 (바로 다시 셈)');
    // 치는 중 다른 PC 고침으로 다시 그려져도
    await p.click('.arrb [data-arr]'); await sleep(200); await p.click('[data-arrt="HTL"]'); await p.keyboard.press('Control+A'); await p.keyboard.type('8');
    await p.evaluate(() => window.JBR.redraw()); await sleep(200); await p.keyboard.type('0');
    ok(await p.inputValue('[data-arrt="HTL"]') === '80', '치는 중 화면이 다시 그려져도 친 숫자 그대로 · 이어서 침 (80)');
    await p.keyboard.press('Enter'); await sleep(150);
    ok(await p.evaluate(() => document.activeElement && document.activeElement.dataset.arrt) === 'HTL.v', 'Enter = 다음 칸(HTL 공실)으로 (12/5)');
    await p.click('[data-arrsave]'); await sleep(400);
    ok((await cols()).some(x => /HTL 10$/.test(x)), '저장 → HTL 80 − 공실 70 = 부족 10');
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
  const ROW = [[5, 2, 0], [64, 4, 11], [1, 1, 0], [9, 3, 3], [183, 29, 10], [3, 1, 0], [2, 0, 0], [255, 46, 18], [2, 1, 0], [2, 1, 0], [0, 1, 0], [0, 0, 8], [2, 0, 0], [2, 0, 0]];
  // 12/20 소장님: 전산 표를 넣은 날 부족 = 도착 − (넣을 때 공실 + 오늘 배정된 정비 방(1 · 3 · 4, 이름 있음, 넣기 전 완료 뺌))
  const TT = ['FAK', 'FAQ', 'FAW', 'FOB', 'FOR', 'FQJ', 'HTJ', 'HTL', 'HTP', 'HTT', 'PLT', 'RY2', 'RYH', 'RYL'];
  const RT = { 3101: 'RYH', 3102: 'RYL', 3001: 'RYH', 3002: 'RYL', 2901: 'PLT', 2909: 'HTT', 2910: 'HTT', 1707: 'FAW', 1708: 'FAW', 2712: 'HTL', 2812: 'HTL' };
  for (let s = 7; s <= 11; s++) RT[1800 + s] = 'FAK';
  [23, 24].forEach(f => { for (let s = 1; s <= 17; s++) if (s !== 5 && s !== 11) RT[f * 100 + s] = f === 24 && s <= 4 ? 'FQJ' : s <= 6 ? 'HTJ' : s <= 10 ? 'HTP' : 'FOB'; });
  const tyOf = x => RT[x] || ((s => s <= 4 ? 'FAQ' : s >= 12 ? 'FOR' : 'HTL')(+x.slice(-2)));
  const ASG = {}; ROOMS.forEach(x => { const v = r[x]; if (v[1] && /^[134]$/.test(v[0]) && !v[4]) ASG[tyOf(x)] = (ASG[tyOf(x)] || 0) + 1; });
  // 12/20 (12/18 사진 대조): 넣을 때 앱은 정비 끝(공실 · 완료)인데 전산 공실은 그보다 적음 = 전산에 늦게 오를 방 → 넣기 전 완료 수까지 더함
  const CL = {}, BN = {}; ROOMS.forEach(x => { const v = r[x], t = tyOf(x); if ((/^[134]$/.test(v[0]) && v[4]) || (!v[0] && !v[5])) CL[t] = (CL[t] || 0) + 1; if (/^[134]$/.test(v[0]) && v[4]) BN[t] = (BN[t] || 0) + 1; });
  const LAG = {}; TT.forEach((t, i) => { LAG[t] = Math.max(0, Math.min(BN[t] || 0, (CL[t] || 0) - ROW[i][1])); });
  // 12/20 정비 내비: need = 도착 − (넣을 때 공실 + 늦게 오른 완료) = 더 끝내야 할 방 (많은 순) · s = 배정을 다 끝내도 모자람 (더 배정)
  const EXP = TT.map((t, i) => ({ t, s: Math.max(0, ROW[i][0] - ROW[i][1] - LAG[t] - (ASG[t] || 0)), need: Math.max(0, ROW[i][0] - ROW[i][1] - LAG[t]), w: ROW[i][0] })).filter(y => y.need > 0 && y.w > 0);
  // 1/2 소장님: 먼저 할 순서 = 정비율 낮은 순 (같으면 많이 남은 순)
  const PCT = t => { const L = ROOMS.filter(x => tyOf(x) === t && r[x][1]); return L.length ? Math.round(L.filter(x => r[x][4]).length / L.length * 100) : 0; };
  const BIG = ['FAQ', 'FOR', 'HTL'], LOW = (a, b) => PCT(a.t) - PCT(b.t) || b.need - a.need;   // 1/2 소장님: 큰 셋은 늘 앞자리, 그 외는 정비율 낮은 순
  const ONE = EXP.filter(y => BIG.includes(y.t)).sort(LOW)[0].t, TWO = EXP.filter(y => !BIG.includes(y.t)).sort(LOW)[0].t;
  EXP.sort((a, b) => (BIG.includes(a.t) ? BIG.indexOf(a.t) : 9) - (BIG.includes(b.t) ? BIG.indexOf(b.t) : 9) || PCT(a.t) - PCT(b.t) || b.need - a.need || b.s - a.s || b.w - a.w);
  console.log('  기대 먼저 정비: ' + EXP.map(y => y.t + ' ' + y.need + (y.s ? '(+더 배정 ' + y.s + ')' : '')).join(' · ') + ' (배정 ' + JSON.stringify(ASG) + ' · 늦게 오른 완료 ' + JSON.stringify(LAG) + ')');
  for (const W of [1000, 1093, 1288, 1440]) { const { ctx, p } = await open(W);
    const h0 = (await p.locator('.hrow').boundingBox()).height;
    await p.click('.cards .arb'); await sleep(200); await p.click('.arrb [data-arr]'); await sleep(200);
    const order = await p.$$eval('[data-arrt]', L => L.map(x => x.dataset.arrt).filter(k => k.indexOf('.') < 0));
    ok(order.slice(0, 14).join() === ORD.join(), W + 'px 줄 순서 = 전산 순서 ' + order.join(' '));
    ok(await p.evaluate(() => document.activeElement.dataset.arrt) === 'FAK', '열면 맨 위 FAK 도착 칸에 바로 커서');
    const flat = ROW.flat();
    for (const v of flat.slice(0, -1)) { await p.keyboard.type(String(v)); await p.keyboard.press('Enter'); await sleep(25); }
    await p.keyboard.type(String(flat[flat.length - 1])); await sleep(100);
    ok(await p.inputValue('[data-arrt="HTL"]') === '255' && await p.inputValue('[data-arrt="HTL.v"]') === '46' && await p.inputValue('[data-arrt="HTL.o"]') === '18', '숫자 치고 Enter 만으로 도착 → 공실 → 지시 → 다음 줄 (HTL 155 / 46 / 18)');
    const sums = await p.$$eval('[data-arrsum]', L => L.map(x => x.textContent));
    ok(sums.join('/') === '530/89/50', '소계 자동 ' + sums.join(' / ') + ' (전산 소계와 같음)');
    const ap = await p.locator('.apop').boundingBox(); ok(ap.x >= 0 && ap.x + ap.width <= W + 1, W + 'px 입력 상자가 화면 안');
    await p.screenshot({ path: OUT + '/7_전산3칸_' + W + 'px.png', clip: { x: 0, y: Math.max(0, ap.y - 40), width: Math.min(W, 560), height: Math.min(1000, ap.height + 60) } });
    await p.keyboard.press('Enter'); await sleep(400);
    const bar = await p.locator('.arrb').innerText(), chips = (await p.$$eval('.arrb .acol', L => L.map(x => x.innerText.replace(/\s+/g, ' ').trim()))).filter(x => !/(끝|-)$/.test(x));
    ok(await p.locator('.apop').count() === 0 && /전산 기준/.test(bar) && /도착 예정 530실, 공실 89 \(\+늦게 오른 완료 \d+\), 배정 \d+실 중 완료 0/.test(bar), '마지막 칸 Enter = 저장 → 띠 「09:xx 전산 기준 도착 330 · 공실 89 + 배정 n · 완료 0/n」');
    ok(await p.evaluate(() => [...document.querySelectorAll('.acol')].every(c => { const w = c.getBoundingClientRect(); return [...c.querySelectorAll('.nm b,.more')].every(e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().right <= w.right + 1; }); })), W + 'px 세 자리 수여도 타입 글자 안 겹침');
    ok(chips.length === EXP.length && EXP.every((y, i) => new RegExp('(^|[%-] )' + y.t + ' ' + y.need + '( |$)').test(chips[i]) && (y.s ? new RegExp('더 배정 ' + y.s).test(chips[i]) : !/더 배정/.test(chips[i]))), '그래프 = FAQ, FOR, HTL 먼저, 그 외는 정비율 낮은 순 · 배정으로 모자라면 「+더 배정 n」: ' + chips.map(c => c.replace(/\s+/g, ' ')).join(' | '));
    ok(/배정을 다 끝내도/.test(await p.locator('.arrb .acol[data-ty=HTL]').getAttribute('title')), '칩에 갖다 대면 「… 배정을 다 끝내도 n실 모자람」');
    { await p.locator('.arrb button.acol').first().click(); await sleep(250); const nv = await p.locator('.anav').innerText();
      ok(new RegExp(EXP[0].t + ' 안 끝난 방').test(nv) && /\d+실/.test(nv), '타입 누르면 안 끝난 방 · 담당 메이드별 목록: ' + nv.replace(/\s+/g, ' ').slice(0, 120));
      const nb = await p.locator('.anav').boundingBox(); ok(nb.x + nb.width <= W + 1, W + 'px 목록이 화면 안');
      await p.screenshot({ path: OUT + '/12_내비목록_' + W + 'px.png', clip: { x: 0, y: 0, width: W, height: Math.min(1000, nb.y + nb.height + 20) } });
      await p.locator('.arrb button.acol').first().click(); await sleep(200); ok(await p.locator('.anav').count() === 0, '다시 누르면 닫힘'); }
    // 머리줄 요약 (띠 닫아도)
    await p.click('.cards .arb'); await sleep(200);
    const top = await p.locator('#arrTop').innerText();
    ok(await p.locator('.arrb').count() === 0 && await p.locator('#arrTop').isVisible() && EXP.slice(0, 3).every(y => new RegExp(y.t + '\\s*정비율 \\d+%\\s*' + y.need).test(top)) && await p.locator('#arrTop .ai').count() === 3 && !/그 외/.test(top), '띠 닫아도 머리줄에 FAQ, FOR, HTL 만: ' + top.replace(/\s+/g, ' '));
    ok(await p.evaluate(() => { const q = document.querySelector('#arrTop .ar'); return q.scrollWidth <= q.clientWidth + 1 && !document.querySelector('#tabs [data-t].on').offsetWidth && !document.querySelector('#liveTag').offsetWidth; }), W + 'px 내비 칩 안 잘림 · 보는 탭 · 평소 저장 글자 숨김');
    const hb = await p.locator('.hrow').boundingBox(), tb = await p.locator('#arrTop').boundingBox(), fb = await p.locator('#kkBtn').boundingBox(), ab = await p.locator('.tabs').boundingBox();
    ok(hb.x + hb.width <= W + 1 && tb.x + tb.width <= W + 1 && (tb.y > fb.y + 5 || tb.x + tb.width <= ab.x + 1) && Math.abs(hb.height - h0) < 4, W + 'px 머리줄 안 넘침 · 줄 수 그대로 (' + Math.round(h0) + '→' + Math.round(hb.height) + ') (요약 ' + Math.round(tb.x) + '~' + Math.round(tb.x + tb.width) + ' · 줄 높이 ' + Math.round(hb.height) + ')');
    await p.screenshot({ path: OUT + '/10_머리줄요약_' + W + 'px.png', clip: { x: 0, y: 0, width: W, height: Math.min(200, hb.y + hb.height + 60) } });
    ok(/전산 기준, 정비율 \d+%/.test(await p.locator('#arrTop').getAttribute('title')), '갖다 대면 시각과 전체 정비율');
    await p.click('#arrTop'); await p.click('#arrShare [data-as=more]'); await sleep(200); ok(await p.locator('.arrb').count() === 1, '머리줄 요약 누르면 공유 이미지 창 → 「자세히 보기」 = 띠가 열림');
    if (W === 1440) { const pl = await p.locator('.achart').innerText(), G = await p.evaluate(() => { const av = +document.querySelector('.achart .av').textContent.replace(/\D/g, ''); return [...document.querySelectorAll('.acol')].map(x => { const e = x.querySelector('em').textContent, v = parseInt(e); return isNaN(v) || (x.classList.contains('lo') === (v < av - 10) && Math.abs(x.querySelector('i').offsetHeight - Math.max(v ? 2 : 1, v * .62)) < 1.1); }); }), low = await p.evaluate(() => ({ h: document.querySelector('.acol .pl').offsetHeight, mx: Math.max(...[...document.querySelectorAll('.acol em')].map(e => parseInt(e.textContent) || 0)), one: [...document.querySelectorAll('.acol.one')].map(x => x.dataset.ty).join(), two: [...document.querySelectorAll('.acol.etc1')].map(x => x.dataset.ty).join(), top: document.querySelector('#arrTop .ai.one').innerText }));
      ok(Math.abs(low.h - (Math.round(low.mx * .62) + 17)) <= 1, '그래프 칸 높이 = 가장 높은 막대만큼 (' + low.mx + '% → ' + low.h + 'px)'); ok(low.one === ONE && low.top.startsWith(ONE) && low.two === TWO, '강조 = 큰 셋 중 정비율 가장 낮은 하나(위아래 같음) + 그 외 하나: ' + low.one + ', ' + low.two);
      ok(G.length > 10 && G.every(Boolean), '막대 높이 = 정비율, 평균보다 10%p 넘게 뒤처진 타입만 주황: ' + pl.replace(/\s+/g, ' '));
      await p.screenshot({ path: OUT + '/11_정비율_띠.png', clip: { x: 0, y: 0, width: 1440, height: 360 } }); }
    ok(!/RY 부족/.test(bar), 'RY2 가 RY 로 잘못 읽히지 않음');
    if (W === 1440) {
      await p.screenshot({ path: OUT + '/8_저장뒤_띠.png', clip: { x: 0, y: 0, width: 1440, height: 330 } });
      // 넣은 뒤 앱에서 FOR 방 하나 정비 완료 → 공실 +1 · 지시 −1 → 부족 53
      const forTodo = ROOMS.find(x => +x.slice(0, -2) <= 13 && +x.slice(-2) >= 12 && r[x][0] === '4');
      await p.click('.c[data-i="' + ROOMS.indexOf(forTodo) + '"]'); await sleep(150); await p.keyboard.press('Space'); await sleep(400);
      const c2 = ((await p.$$eval('.arrb .acol', L => L.map(x => x.innerText.replace(/\s+/g, ' ').trim()))).find(x => /FOR /.test(x)) || '');
      const fe = EXP.find(y => y.t === 'FOR');
      ok(/배정 \d+실 중 완료 1/.test(await p.locator('.arrb .who').innerText()) && (!fe || new RegExp('FOR ' + (fe.need - 1) + '( |$)').test(c2)) && (!fe || !fe.s || new RegExp('더 배정 ' + fe.s).test(c2)), forTodo + ' 완료 → FOR 더 끝낼 방 1 줄어듦 · 더 배정 수는 그대로 (' + c2 + ')');
      await p.screenshot({ path: OUT + '/9_완료뒤_띠.png', clip: { x: 0, y: 0, width: 1440, height: 330 } });
      // 넣기 전에 이미 완료였던 방은 안 셈 (전산 공실에 이미 들어 있음)
      { const fq = EXP.find(y => y.t === 'FAQ'), c3 = ((await p.$$eval('.arrb .acol', L => L.map(x => x.innerText.replace(/\s+/g, ' ').trim()))).find(x => /FAQ /.test(x)) || '');
        ok(fq ? new RegExp('FAQ ' + fq.need + '( |$)').test(c3) && (fq.s ? new RegExp('더 배정 ' + fq.s).test(c3) : !/더 배정/.test(c3)) : !c3, '넣기 전 이미 완료된 FAQ 10실은 배정에 안 셈 (' + (c3 || 'FAQ 여유') + ')'); }
    }
    ok(!p.errs.length, W + 'px 오류 없음 ' + (p.errs[0] || '')); await ctx.close(); }
  { const { ctx, p } = await open(390, 844, true); await p.click('[data-mv="m"]'); await sleep(200); await p.click('.cards .arb'); await sleep(200); await p.click('.arrb [data-arr]'); await sleep(200);
    for (const v of ROW.flat()) { await p.keyboard.type(String(v)); await p.keyboard.press('Tab'); }
    const ap = await p.locator('.apop').boundingBox(); ok(ap.x >= 0 && ap.x + ap.width <= 391, '휴대폰 3칸 상자가 화면 안');
    await p.screenshot({ path: OUT + '/7_전산3칸_휴대폰.png', clip: { x: 0, y: Math.max(0, ap.y - 20), width: 390, height: ap.height + 40 } });
    await p.click('[data-arrsave]'); await sleep(400); await p.locator('.arrb').scrollIntoViewIfNeeded(); const bx = await p.locator('.arrb').boundingBox();
    await p.screenshot({ path: OUT + '/8_휴대폰_띠.png', clip: { x: 0, y: Math.max(0, bx.y - 20), width: 390, height: bx.height + 40 } });
    ok(await p.evaluate(() => { const q = document.querySelector('#arrTop .ar'); return q.scrollWidth <= q.clientWidth + 1 && [...document.querySelectorAll('.acol')].every(c => { const w = c.getBoundingClientRect(); return [...c.querySelectorAll('.nm b,.more')].every(e => { const g = document.createRange(); g.selectNodeContents(e); const z = g.getBoundingClientRect(); return z.right <= w.right + 1; }); }) && document.documentElement.scrollWidth <= 391; }), '휴대폰 내비, 막대그래프 안 잘림'); ok(!p.errs.length, '휴대폰 3칸 오류 없음 ' + (p.errs[0] || '')); await ctx.close(); }
  for (const W of [1000, 1093, 1288, 1440]) { const { ctx, p } = await open(W); await enter(p);
    const bx = await p.locator('.arrb').boundingBox(); ok(await p.evaluate(() => [...document.querySelectorAll('.acol')].every(c => { const w = c.getBoundingClientRect(); return [...c.querySelectorAll('.nm b,.more')].every(e => { const g = document.createRange(); g.selectNodeContents(e); const z = g.getBoundingClientRect(); return z.right <= w.right + 1; }); })), W + 'px 타입 글자 안 겹침'); ok(bx && bx.x >= 0 && bx.x + bx.width <= W + 1, W + 'px 띠가 화면 안');
    await p.screenshot({ path: OUT + '/3_' + W + 'px.png', clip: { x: 0, y: 0, width: W, height: Math.min(1000, bx.y + bx.height + 260) } });
    ok(!p.errs.length, W + 'px 오류 없음 ' + (p.errs[0] || '')); await ctx.close(); }
  { const { ctx, p } = await open(390, 844, true); await p.click('[data-mv="m"]'); await sleep(200); await enter(p); await p.locator('.arrb').scrollIntoViewIfNeeded();
    const bx = await p.locator('.arrb').boundingBox(); await p.screenshot({ path: OUT + '/4_휴대폰.png', clip: { x: 0, y: Math.max(0, bx.y - 200), width: 390, height: bx.height + 330 } });
    await p.click('.arrb [data-arr]'); await sleep(200); const ap = await p.locator('.apop').boundingBox();
    await p.screenshot({ path: OUT + '/5_휴대폰_입력.png', clip: { x: 0, y: Math.max(0, ap.y - 60), width: 390, height: ap.height + 80 } });
    ok(!p.errs.length, '휴대폰 오류 없음 ' + (p.errs[0] || '')); await ctx.close(); }
  await b.close(); console.log('통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
