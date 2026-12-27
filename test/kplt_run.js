// 📊 PLT · 키즈 배정 현황 시험 (2026-12-04 소장님) — node test/kplt_run.js (가명)
//   ① 엑셀 계산과 같은지 (kplt.js calc) ② 단추 · 창 · 탭 ③ 정비보고서에서 2901 · 키즈 배정하면 바로 숫자가 바뀜 ④ 4가지 폭 사진
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), M = TODAY.slice(0, 7);
const add = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const PLT = ['가람', '나래', '다솜', '라온', '마루', '바다'], ETC = ['사랑', '아라', '자람', '차미', '카라', '타래', '파랑', '하늘', '한결', '보라', '새봄', '이슬'];
const ALL = PLT.concat(ETC);
const day = (ds, set, off) => ({ date: ds, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => [r, set[r] ? ['1', set[r], '', '', 1, 0] : ['', '', '', '', 0, 0]])), xl: {}, cards: ALL.map(n => ({ n, u: (off || []).includes(n) ? '휴' : '9', in: false })), groups: [], roster: ALL, at: Date.now() });
const SEED = {
  ['jbr/' + add(TODAY, -2)]: day(add(TODAY, -2), { 2901: '가람, 나래, 다솜', 1807: '사랑', 1808: '아라' }),
  ['jbr/' + add(TODAY, -1)]: day(add(TODAY, -1), { 2901: '가람, 라온, 마루', 1809: '사랑', 1810: '자람', 1811: '차미' }),
  ['jbr/' + TODAY]: day(TODAY, { 1807: '카라' }, ['바다', '이슬']),
  'meta/assign': { cfg: { royalOk: ['가람', '나래', '다솜'], pltBlue: ['라온', '마루', '바다'], aKey: { 18: '아라' } } },
  'meta/kplt': { plt: { months: { '2026-10': { n: { 가람: 3, 나래: 1, 다솜: 2, 라온: 3, 마루: 2, 바다: 1 }, ppl: PLT }, '2026-11': { n: { 가람: 2, 나래: 3, 다솜: 1, 라온: 4, 마루: 3, 바다: 2 }, ppl: PLT } } },
    kids: { months: { '2026-11': { n: { 사랑: 3, 아라: 1, 자람: 2, 하늘: 1, 한결: 1 }, ppl: ETC.concat(PLT) } } } }
};
(async () => {
  // ① 계산 = 엑셀 공식
  global.window = {}; require('../jbr/kplt.js'); const K = window.KPLT;
  const C = K.calc({ kind: 'plt', base: { months: { '2026-10': { n: { a: 3, b: 1 }, ppl: ['a', 'b', 'c'] }, '2026-11': { n: { a: 1 }, ppl: ['a', 'b'] } } }, from: '2026-12', days: { '2026-12-01': { plt: ['b', 'd'], kids: [], ppl: ['a', 'b', 'd'] } }, pltOk: ['a', 'b', 'd'], upTo: '2026-12-01', onDay: '2026-12-01' });
  const g = n => C.rows.find(r => r.n === n);
  ok(g('a').cum === 4 && Math.abs(g('a').fair - (4 / 3 + 1 / 2 + 2 / 3)) < 1e-9, '누적 · 균등 기준 = 엑셀 공식 (있던 달마다 합계 ÷ 인원)');
  ok(g('b').cum === 2 && g('b').mon === 1 && g('b').now === 1 && g('d').cum === 1 && g('d').mons === 1, '12월은 정비보고서 배정으로 셈 · 신규는 그 달부터');
  ok(!C.rows.find(r => r.n === 'c'), '이번 달 명단 밖(퇴사 등)은 안 보임');
  const b = await chromium.launch();
  for (const W of [1440, 1288, 1093, 1000]) {
    const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: W, height: 1000 } });
    await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; localStorage.setItem('jbr_kpk', 'plt'); sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, SEED);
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
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(600);
    ok(await p.locator('.cards .kpb[data-kp]').count() === 1, W + 'px 메이드 카드 줄 끝에 「📊 PLT · 키즈」 단추');
    await p.click('.kpb[data-kp]'); await sleep(300);
    const cum = async n => +(await p.locator('.kpc[data-kpn="' + n + '"] .a b').innerText()).replace(/\D/g, '');
    if (W === 1440) {
      ok(await cum('가람') === 7 && await cum('나래') === 5, 'PLT 누적 = 엑셀 11월까지 + 12월 배정 (가람 3+2+2 = 7)');
      const names = await p.locator('.kpc').evaluateAll(es => es.map(e => e.dataset.kpn));
      ok(!names.includes('바다'), '휴무인 분은 「이 날 출근한 분만」에서 빠짐');
      await p.click('[data-kpw]'); await sleep(200);
      ok(await p.locator('.kpc.away[data-kpn="바다"]').count() === 1, '「모두」로 바꾸면 휴무인 분도 흐리게');
      await p.click('[data-kpw]'); await sleep(200);
      const before = await cum('바다'.replace('바다', '다솜'));
      // 2901 에 다솜 · 라온 배정 → 바로 반영
      const i2901 = ROOMS.indexOf('2901');
      await p.click('.c[data-i="' + i2901 + '"]'); await p.fill('#cmd', '다솜, 라온'); await p.press('#cmd', 'Enter'); await sleep(500);
      ok(await cum('다솜') === before + 1 && await p.locator('.kpc.now[data-kpn="다솜"]').count() === 1, '2901 배정하면 바로 +1 · 「이 날 배정」 표시');
      ok(/다솜/.test(await p.locator('.kpp .tw').innerText()), '위 줄에 오늘 2901 담당');
      await p.screenshot({ path: OUT + '/1_PLT_배정직후.png', clip: await p.locator('#left').boundingBox().then(bx => ({ x: bx.x, y: bx.y, width: bx.width, height: 560 })) });
      await p.click('[data-kpt="kids"]'); await sleep(300);
      ok(await cum('사랑') === 5 && await cum('카라') === 1, '키즈 누적 (사랑 11월 3 + 12월 2 = 5)');
      ok(await p.locator('.kpc[data-kpn="아라"]').count() === 0 && /빠진 분: 아라/.test(await p.locator('#kpp').innerText()), '키즈: 18층 담당(A키)은 횟수 · 명단에서 빠짐 (빠진 분 표시)');
      const i1808 = ROOMS.indexOf('1808');
      await p.click('.c[data-i="' + i1808 + '"]'); await p.fill('#cmd', '파랑'); await p.press('#cmd', 'Enter'); await sleep(500);
      ok(await cum('파랑') === 1, '키즈 방 배정도 바로 반영');
      const first = await p.locator('.kpc').first().getAttribute('data-kpn'), firstSt = await p.locator('.kpc').first().getAttribute('class');
      ok(/lo/.test(firstSt), '적게 한 분이 맨 앞 (' + first + ')');
      await p.click('.kpc[data-kpn="사랑"]'); await sleep(200);
      ok(await p.locator('.c.dim').count() > 100, '이름 누르면 그분 방만 또렷하게 (다른 방 흐림)');
      await p.click('.kpc[data-kpn="사랑"]'); await sleep(200);
      await p.screenshot({ path: OUT + '/2_키즈.png', clip: await p.locator('#left').boundingBox().then(bx => ({ x: bx.x, y: bx.y, width: bx.width, height: 600 })) });
      await p.click('[data-kpt="plt"]'); await sleep(200);
    }
    const bx = await p.locator('#left').boundingBox(), kp = await p.locator('#kpp').boundingBox();
    ok(kp.x + kp.width <= W + 1 && kp.x >= 0, W + 'px 창이 화면 안 (1000px 좌우 14px 넘침은 원래 있던 아래 도구줄 — 이번 변경과 무관)');
    await p.screenshot({ path: OUT + '/3_PLT_' + W + 'px.png', clip: { x: 0, y: 0, width: W, height: Math.min(1000, kp.y + kp.height + 120) } });
    ok(!errs.length, W + 'px 오류 없음' + (errs.length ? ' ' + errs[0] : ''));
    await ctx.close();
  }
  // 지난 기록 없을 때 안내
  { const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1288, height: 900 } });
    const S2 = Object.assign({}, SEED); delete S2['meta/kplt'];
    await ctx.addInitScript(s => { window.__seed = s; localStorage.setItem('jbr_kpk', 'kids'); sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, S2);
    await ctx.route('**/*', async route => { const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const rel = u.slice(BASE.length).split('?')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
      return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : 'text/html') + '; charset=utf-8', body: fs.readFileSync(file) }); });
    const p = await ctx.newPage(); await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]'); await sleep(500); await p.click('.kpb[data-kp]'); await sleep(300);
    ok(await p.locator('.kpp .imp #kpFile').count() === 1, '지난 기록이 없으면 「엑셀 지난 기록 넣기」 안내');
    await p.screenshot({ path: OUT + '/4_지난기록없음.png', clip: await p.locator('#kpp').boundingBox() });
    await ctx.close(); }
  await b.close(); console.log('통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
