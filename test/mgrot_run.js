// 🕗 관리자 대휴, OT 시험 (2027-01-01) — node test/mgrot_run.js [사진 폴더]   (가명. 숫자는 소장님 10월 대휴 현황표와 같은 값)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/mgrot_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const U = { 소장: ['iw2orXgIgPgTbLUQa0b41XJ9Dvd2', 'x+admin@x'], 부소장: ['Fz4T5ZzIxShOdVkNpF9gzMmOLED2', 'x+sub@x'], 파트장: ['4sVIUKcXtYg28Lm7Qw41UqI6hRX2', 'x+insp@x'], 하우스키퍼: ['nBL2QYezEmRNRmBRMXN6LNPJO2s2', 'x+hk@x'] };
let DB = { 'meta/relay': { ok: true, at: 0 }, 'uploads/hubpin_close': { csv: '', kind: 'hubpin', salt: 'tst0', h: 'a79afebc0f318cc6bcd1bd6d3ab1acc57eefefd9cb8cda02e8f9030f757d2c92' } };   // 1234
async function open(b, who, now, url, vp) {
  const ctx = await b.newContext(Object.assign({ acceptDownloads: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul' }, vp));
  const u = who && { uid: U[who][0], email: U[who][1], anon: false };
  await ctx.addInitScript(([s, u]) => { window.__seed = s; window.__live = 1; window.__hubFast = 1; if (u) sessionStorage.setItem('fu', JSON.stringify(u)); }, [DB, u]);
  await ctx.route('**/*', async route => {
    const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = !ROOT[app] ? '' : app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app], f);
    if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); await p.clock.setFixedTime(new Date(now + 'T10:00:00+09:00')); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  await p.goto(BASE + url); await sleep(700);
  if (url.includes('#close')) { await p.click('[data-unlock="close"]').catch(() => {}); await p.waitForSelector('.pn-in'); await p.type('.pn-in', '1234'); await sleep(700); if (!/#close\/mgr/.test(p.url())) await p.click('[data-cmenu="mgr"]'); await sleep(500); }
  return p;
}
const done = async p => { DB = await p.evaluate(() => JSON.parse(JSON.stringify(window.__seed))); ok(!p.errs.length, '콘솔 오류 없음 ' + p.errs.slice(0, 2).join(' | ')); await p.context().close(); };
const card = (p, n) => p.locator('[data-person="' + n + '"]'), txt = async l => (await l.innerText()).replace(/\s+/g, ' ');
const fillE = async (p, d, v, m) => { if (d) await p.fill('#mo-d', d); await p.fill('#mo-v', String(v)); if (m) await p.fill('#mo-m', m); };
(async () => {
  const PC = { viewport: { width: 1288, height: 900 } }, PH = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  console.log('⓪ 셈 = 소장님 엑셀');
  { const M = await import('data:text/javascript;base64,' + Buffer.from(fs.readFileSync(path.join(ROOT.hub, 'ot/core.js'), 'utf8').replace(/^document\.addEventListener.*$|^window\.addEventListener.*$/gm, '')).toString('base64'));
    const r = { '2026-10': { a: 8, b: 6, c: 8 } }, E = [['b', 6.5], ['c', 1]].map(([p, v], i) => ({ id: i, p, k: 'ot', d: '2026-10-31', v, ok: true })), T = '2026-10';
    const f = (id, d0, h0) => M.flow(id, { from: T, d0, h0 }, r, E, '2026-11');
    const a = f('a', 16, 2.9), b = f('b', 14.5, 6), c = f('c', -4, 3);
    ok(M.weekends(T) === 9 && M.weekends('2026-11') === 9 && M.weekends('2027-01') === 10, '토일수 10월 9, 11월 9, 1월 10');
    ok(a[T].out === 17 && a[T].hOut === 2.9 && b[T].out === 18.5 && b[T].hOut === 4.5 && b[T].k === 1 && c[T].out === -3 && c[T].hOut === 4, '세 분 익월이월 17 / 18.5 / −3, 잔여시간 2.9 / 4.5 / 4');
    ok(b['2026-11'].carry === 18.5 && b['2026-11'].hIn === 4.5 && b['2026-11'].out === 18.5, '다음 달 이월 자동, 쉰 날 안 적은 달은 0');
    const z = M.flow('a', { from: T, d0: 0, h0: 2.9 }, {}, [{ p: 'a', k: 'ot', d: '2026-10-02', v: 5.1, ok: true }], T)[T]; ok(z.k === 1 && z.hOut === 0, '2.9 + 5.1 = 딱 8시간 → 1일'); }
  const b = await chromium.launch();
  console.log('① 소장: 처음 숫자 넣기 (10월부터)');
  let p = await open(b, '소장', '2026-10-31', 'hub/#close/mgr', PC);
  await p.fill('[data-ms="from"]', '2026-10');
  for (const [i, n, d, h] of [[0, '김소장', '16', '2.9'], [1, '박부장', '14.5', '6'], [2, '이파트', '-4', '3']]) { await p.fill('[data-ms="nm"][data-i="' + i + '"]', n); await p.fill('[data-ms="d0"][data-i="' + i + '"]', d); await p.fill('[data-ms="h0"][data-i="' + i + '"]', h); }
  await p.screenshot({ path: path.join(OUT, '0_처음한번.png') });
  await p.click('[data-mg="setup"]'); await p.waitForSelector('.mg-p'); ok(await p.locator('.mg-p').count() === 3, '세 분 카드');
  for (const [n, v] of [['김소장', 8], ['박부장', 6], ['이파트', 8]]) { await card(p, n).locator('[data-mg="rest"]').click(); await p.fill('.mo-step input', String(v)); if (n === '박부장') { ok(/대휴 3일 생겨요/.test(await p.innerText('.mo-pv')), '쉰 날 6일 → 대휴 3일 미리 보기'); await p.screenshot({ path: path.join(OUT, '2_쉰날.png') }); } await p.click('.mo-pop .mo-go'); await p.waitForSelector('.mo-pbg', { state: 'detached' }); }
  ok(await p.locator('.hm-sec .hm-ic.ln svg').count() === 1, '제목 아이콘 = 선 아이콘');
  await p.click('[data-cback]'); await p.waitForSelector('.hm-tile'); ok(await p.evaluate(() => [...document.querySelectorAll('.hm-tile .hm-ic')].every(e => e.querySelector('svg') && e.classList.contains('ln'))), '결산 목록 아이콘이 모두 같은 선 아이콘'); await sleep(200); await p.screenshot({ path: path.join(OUT, '8_결산목록.png') });
  await done(p);
  console.log('② 부소장: 휴대폰에서 OT 적기 → 확인 전');
  p = await open(b, '부소장', '2026-10-31', 'hub/ot/', PH);
  ok(/박부장/.test(await p.innerText('main')) && /17\.5/.test(await p.innerText('.big')), '본인 대휴 17.5일');
  await p.click('[data-new="ot"]'); await p.click('.mo-chips [data-v="6"]'); ok(/대휴 1일이 생겨요/.test(await p.innerText('.mo-pv')) , '6 + 6시간 → 대휴 1일 미리 보기');
  await p.click('.mo-pop .mo-go'); ok(/무슨 일로/.test(await p.innerText('.mo-er')), '사유 없으면 안내');
  await fillE(p, '', 6.5, '단체 퇴실 정비 지원'); await p.screenshot({ path: path.join(OUT, '3_휴대폰_OT적기.png') }); await p.click('.mo-pop .mo-go'); await p.waitForSelector('.r');
  ok(/확인 전/.test(await p.innerText('.r')) && /17\.5/.test(await p.innerText('.big')), '확인 전이라 대휴는 그대로'); await sleep(200); await p.screenshot({ path: path.join(OUT, '4_휴대폰_적은뒤.png') });
  await done(p);
  console.log('③ 파트장: 이름만 보이고 대휴 숫자는 안 보임');
  p = await open(b, '파트장', '2026-10-31', 'hub/ot/', PH);
  ok(/이파트/.test(await p.innerText('main')) && await p.locator('.big').count() === 0 && !/박부장|단체 퇴실/.test(await p.innerText('main')), '본인 것만'); await p.click('[data-new="ot"]'); await fillE(p, '2026-10-20', 1, '마감 정리'); await p.click('.mo-pop .mo-go'); await p.waitForSelector('.r');
  await p.click('[data-ed]'); await p.fill('#mo-v', '2'); await p.click('.mo-pop .mo-go'); await sleep(300); await p.click('[data-ed]'); await p.fill('#mo-v', '1'); await p.click('.mo-pop .mo-go'); await sleep(300); ok(/OT 1시간/.test(await p.innerText('.r')), '확인 전에는 본인이 고침');
  await p.click('[data-new="ot"]'); await fillE(p, '2026-10-20', 3, 'x'); ok(/이미 1시간/.test(await p.innerText('.mo-pv')), '같은 날 두 번 적으면 알려 줌'); await p.click('[data-x]');
  await done(p);
  console.log('④ 소장: 확인 → 10월 결과 = 엑셀');
  p = await open(b, '소장', '2026-10-31', 'hub/#close/mgr', PC);
  ok(/확인할 기록 2건/.test(await p.innerText('main')), '확인할 기록 2건');
  for (const w of [1000, 1093, 1288, 1440, 390]) { await p.setViewportSize({ width: w, height: 1000 }); await sleep(250); await p.screenshot({ path: path.join(OUT, '1_결산_' + w + '.png'), fullPage: w === 1288 || w === 390 }); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.mg-p,.mg-l b,.mg-b button')].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).display === 'inline'; })), w + 'px 안 잘림'); }
  await p.setViewportSize({ width: 1288, height: 900 });
  await p.click('[data-mg="okall"]'); await sleep(500);
  const t = {}; for (const n of ['김소장', '박부장', '이파트']) t[n] = await txt(card(p, n));
  ok(/17일 ?남은 대휴/.test(t.김소장) && /OT 2\.9시간 모임/.test(t.김소장), '김소장 17일, 2.9시간'); ok(/18\.5일 ?남은/.test(t.박부장) && /OT 4\.5시간/.test(t.박부장), '박부장 18.5일, 4.5시간'); ok(/−3일 ?미리/.test(t.이파트) && /OT 4시간/.test(t.이파트), '이파트 −3일, 4시간');
  await p.screenshot({ path: path.join(OUT, '5_확인뒤.png'), fullPage: true });
  await p.click('[data-mg="img"]'); await p.waitForSelector('.mg-cv'); fs.writeFileSync(path.join(OUT, '6_현황이미지.png'), Buffer.from((await p.evaluate(() => document.querySelector('.mg-cv').toDataURL())).split(',')[1], 'base64')); await p.click('[data-x]');
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-mg="xlsx"]')]); await d.saveAs(path.join(OUT, '대휴관리.xlsx'));
  await done(p);
  console.log('⑤ 확인 끝난 기록은 부소장이 못 고침, 다음 달 이월');
  p = await open(b, '부소장', '2026-11-03', 'hub/#close/mgr', PC);
  ok(/지난달까지 ?18\.5일/.test(await txt(card(p, '박부장'))), '11월 시작 = 18.5일'); await p.click('[data-mg="prev"]'); await p.locator('[data-mg="edit"]').first().click(); ok(await p.locator('.mo-pop').count() === 0 && /소장님만/.test(await p.innerText('.mo-toast')), '부소장 막힘');
  await p.click('[data-mg="next"]'); await card(p, '박부장').locator('[data-mg="use"]').click(); await p.click('.mo-chips [data-v="1"]'); ok(/18\.5일에서 17\.5일/.test(await p.innerText('.mo-pv')), '대휴 1일 쓰기 미리 보기'); await p.click('.mo-pop .mo-go'); await sleep(300); ok(/쓴 대휴 1일/.test(await txt(card(p, '박부장'))), '확인 기다림');
  await done(p);
  p = await open(b, '소장', '2026-12-02', 'hub/#close/mgr', PC);
  ok(/11월에 쉰 날을 아직/.test(await txt(p.locator('.mg-note'))) || /2026년 11월에 쉰 날/.test(await txt(p.locator('.mg-note'))), '지난달 쉰 날 안 적으면 알림');
  await p.click('[data-mg="edit"]'); await p.click('.mo-del'); await p.click('.mo-del'); await sleep(300); ok(!/확인할 기록/.test(await p.innerText('main')), '소장 지우기 (두 번 눌러)');
  await done(p); ok(Object.values(DB).some(x => x && x.x === true), '지운 줄도 서버엔 남음');
  p = await open(b, '하우스키퍼', '2026-12-02', 'hub/ot/', PH); ok(/쓸 수 없어요/.test(await p.innerText('main')), '하우스키퍼 계정은 막힘'); await p.screenshot({ path: path.join(OUT, '7_로그인.png') }); await done(p);
  await b.close(); console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
