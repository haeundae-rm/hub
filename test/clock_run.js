// 🕘 룸메이드 출퇴근 (2026-12-09) — node test/clock_run.js (가명). rm 저장소가 ../../rm 에 있어야 함
//   메이드 휴대폰: 출근 전 띠 · 객실 누르면 「출근부터」 → 출근하면 바로 객실 창 · 퇴근(남은 방 안내, 사유 선택) · 퇴근 취소 · 어제 퇴근 깜빡 → 시각 고르기
//   허브 출퇴근 이력: 날짜별 · 사람별 · 한 달 · 고치기(줄 더 쌓임) · 본인 입력 확인 · 설정 · 4가지 폭 사진
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ymd = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
const TODAY = ymd(Date.now()), Y1 = ymd(Date.now() - 864e5), Y2 = ymd(Date.now() - 2 * 864e5);
const at = (d, hm) => Date.parse(d + 'T' + hm + ':00+09:00');
const row = (maid, kind, d, hm, o) => Object.assign({ maid, kind, set: '', by: '본인', who: '', reason: '', apv: true, at: at(d, hm), clientAt: at(d, hm), uid: 'u-' + maid }, o || {});
const rooms = ['1201', '1202', '1203', '1305'].map(r => ({ room: r, tags: [], note: '', due: '', after: '', memo: '' }));
const MAID = { 'meta/clock': { on: true, from: Y2, lock: true, strict: false, outT: '17:30' }, 'devices/uidA': { name: '가람', date: TODAY },
  ['days/' + TODAY]: { label: '오늘', maids: ['가람', '나래'] }, ['days/' + TODAY + '/plans/가람']: { rooms },
  ['days/' + Y1 + '/clock/c1']: row('가람', 'in', Y1, '08:21') };
const HUB = { 'meta/clock': { on: true, from: Y2, lock: true, strict: false, outT: '17:30' },
  ['days/' + TODAY]: { maids: ['가람', '나래', '다솜', '마루'] }, ['days/' + Y1]: { maids: ['가람', '나래', '다솜'] },
  ['days/' + TODAY + '/clock/a']: row('가람', 'in', TODAY, '08:12'), ['days/' + TODAY + '/clock/b']: row('나래', 'in', TODAY, '08:25', { apv: false }),
  ['days/' + TODAY + '/clock/c']: row('다솜', 'in', TODAY, '07:58'), ['days/' + TODAY + '/clock/d']: row('다솜', 'out', TODAY, '16:40', { reason: '다른 업무로 이동' }),
  ['days/' + Y1 + '/clock/a']: row('가람', 'in', Y1, '08:20'), ['days/' + Y1 + '/clock/b']: row('가람', 'out', Y1, '17:35'),
  ['days/' + Y1 + '/clock/c']: row('나래', 'in', Y1, '08:31'), ['days/' + Y1 + '/clock/d']: row('나래', 'out', TODAY, '08:40', { set: '17:50', reason: '다음 날 본인 입력' }),
  ['days/' + Y1 + '/clock/e']: row('다솜', 'in', Y1, '08:10'),
  ['meta/clk_' + TODAY]: { names: ['가람', '나래', '다솜', '마루', '바다'] }, ['days/' + TODAY + '/clock/z']: row('하늘', 'in', TODAY, '08:40'),
  ['days/' + Y2 + '/clock/a']: row('가람', 'in', Y2, '08:15'), ['days/' + Y2 + '/clock/b']: row('가람', 'out', Y2, '17:20'),
  ['days/' + Y2 + '/clock/c']: row('가람', 'in', Y2, '09:00', { by: '관리자', who: '소장', set: '08:05', apv: false, reason: '휴대폰 꺼짐' }) };
async function ctxOf(b, w, seed, anon, user) {
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: w < 500 ? 844 : 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(([s, a, u]) => { window.__seed = s; window.__live = 1; if (a) window.__anonUid = a; if (u) sessionStorage.setItem('fu', JSON.stringify(u)); window.UI = { ask: async () => true, isBad: () => false }; }, [JSON.parse(JSON.stringify(seed)), anon || '', user || null]);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  ❌ ERR', String(e)); });
  p.on('console', m => { if (m.type() === 'error' && /규칙 거절/.test(m.text())) { fail++; console.log('  ❌ ' + m.text()); } });
  return p;
}
const rowsOf = (p, d) => p.evaluate(d => Object.keys(window.__seed).filter(k => k.startsWith('days/' + d + '/clock/')).map(k => window.__seed[k]), d);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  // ---------- 메이드 휴대폰
  { const p = await ctxOf(b, 390, MAID, 'uidA');
    await p.goto(BASE + 'rm/app/'); await p.waitForSelector('.clkband', { timeout: 8000 }); await sleep(400);
    ok(await p.isVisible('[data-clkin="가람"]'), '출근 전: [출근하기] 보임');
    ok(await p.isVisible('.band.clkpast'), '어제 퇴근 안 누름 → 노란 안내');
    await p.screenshot({ path: OUT + '/1_메이드_출근전.png' });
    await p.click('[data-room="1202"]'); await sleep(200);
    ok(/출근부터/.test(await p.innerText('#sheet')), '객실 누르면 「출근부터 눌러 주세요」 창');
    await p.screenshot({ path: OUT + '/2_메이드_출근부터창.png' });
    await p.click('[data-clkdo="in"]'); await sleep(400);
    ok(/1202/.test(await p.innerText('#sheet')) && await p.isVisible('#sheet .rno'), '출근하면 바로 1202호 창');
    let rs = await rowsOf(p, TODAY);
    ok(rs.length === 1 && rs[0].kind === 'in' && rs[0].by === '본인' && rs[0].maid === '가람' && rs[0].apv === false && rs[0].set === '', '출근 줄 1개 (본인 · 미승인 폰 apv false · 서버 시각)');
    await p.click('#sheet [data-x="1"]').catch(() => {}); await p.evaluate(() => { document.querySelector('#sheet').innerHTML = ''; }); await sleep(200);
    await p.keyboard.press('Escape'); await sleep(200);
    ok(await p.isVisible('[data-clkout="가람"]'), '출근 뒤: 한 줄 + [퇴근]');
    await p.screenshot({ path: OUT + '/3_메이드_출근뒤.png' });
    await p.click('[data-clkout="가람"]'); await sleep(200);
    const tx = await p.innerText('#sheet');
    ok(/남은 객실이 4실/.test(tx) && /안 골라도 돼요/.test(tx), '퇴근 창: 남은 4실 안내 · 이유는 선택');
    await p.screenshot({ path: OUT + '/4_메이드_퇴근창.png' });
    await p.click('[data-clkdo="out"]'); await sleep(400);
    rs = await rowsOf(p, TODAY);
    ok(rs.length === 2 && rs[1].kind === 'out' && rs[1].reason === '', '이유 안 골라도 퇴근 저장');
    ok(await p.isVisible('[data-clkoutx="가람"]') && /퇴근 \d\d:\d\d ✔/.test(await p.innerText('.clkband')), '퇴근 ✔ · [퇴근 취소]');
    await p.screenshot({ path: OUT + '/5_메이드_퇴근뒤.png' });
    await p.click('[data-clkoutx="가람"]'); await sleep(300);
    ok((await rowsOf(p, TODAY)).slice(-1)[0].kind === 'outx' && await p.isVisible('[data-clkout="가람"]'), '퇴근 취소 → 다시 [퇴근]');
    await p.click('[data-clkpast]'); await sleep(200);
    await p.selectOption('#clkpastt', '17:40'); await p.screenshot({ path: OUT + '/6_메이드_어제퇴근입력.png' });
    await p.click('[data-clkdo="past"]'); await sleep(300);
    const y = (await rowsOf(p, Y1)).slice(-1)[0];
    ok(y.kind === 'out' && y.set === '17:40' && y.reason === '다음 날 본인 입력', '어제 퇴근 17:40 (본인 나중 입력)');
    ok(!(await p.isVisible('.band.clkpast')), '안내 사라짐');
    // 잠금 끔 → 출근 안 해도 객실 창
    await p.evaluate(() => { window.__seed['meta/clock'].lock = false; }); }
  // 🕘 출근 대상자만 (12/9): 출근 카드 명단(meta/clk_)에도 · 보낸 배정 명단에도 없으면 [출근하기] 대신 안내 → 인원 추가로 명단에 들면 바로 버튼
  { const s = JSON.parse(JSON.stringify(MAID)); s['days/' + TODAY].maids = ['나래']; s['meta/clk_' + TODAY] = { names: ['나래'] }; delete s['days/' + Y1 + '/clock/c1'];
    const p = await ctxOf(b, 390, s, 'uidA');
    await p.goto(BASE + 'rm/app/'); await p.waitForSelector('.clkband'); await sleep(300);
    ok(!(await p.$('[data-clkin]')) && /출근 명단에 없어요/.test(await p.innerText('.clkband')), '명단에 없으면 [출근하기] 없음 · 안내');
    await p.screenshot({ path: OUT + '/13_메이드_명단없음.png' });
    await p.click('[data-room="1202"]'); await sleep(200);
    ok(!/출근부터/.test(await p.innerText('#sheet')), '명단 밖이면 객실 잠금도 안 걸림 (배정 받은 방은 그대로 완료 가능)');
    await p.keyboard.press('Escape'); await p.evaluate(() => { document.querySelector('#sheet').innerHTML = ''; });
    await p.evaluate(async t => { const S = await import('/rm/app/store.js'); await S.set('meta/clk_' + t, { names: ['나래', '가람'] }); }, TODAY); await sleep(500);
    ok(await p.isVisible('[data-clkin="가람"]'), '인원 추가로 명단에 들면 바로 [출근하기]'); }
  // 명단이 아예 없으면 막지 않음
  { const s = JSON.parse(JSON.stringify(MAID)); s['days/' + TODAY].maids = []; const p = await ctxOf(b, 390, s, 'uidA');
    await p.goto(BASE + 'rm/app/'); await p.waitForSelector('.clkband'); await sleep(300);
    ok(await p.isVisible('[data-clkin="가람"]'), '명단이 아직 없으면 막지 않음'); }
  // 잠금 끔이면 출근 전에도 객실 바로
  { const s = JSON.parse(JSON.stringify(MAID)); s['meta/clock'].lock = false; const p = await ctxOf(b, 390, s, 'uidA');
    await p.goto(BASE + 'rm/app/'); await p.waitForSelector('.clkband'); await sleep(300); await p.click('[data-room="1202"]'); await sleep(200);
    ok(await p.isVisible('#sheet .rno'), '잠금 끔: 출근 전에도 객실 창'); }
  // 꺼짐이면 아무것도 없음
  { const s = JSON.parse(JSON.stringify(MAID)); s['meta/clock'].on = false; const p = await ctxOf(b, 390, s, 'uidA');
    await p.goto(BASE + 'rm/app/'); await p.waitForSelector('[data-room="1202"]'); await sleep(300);
    ok(!(await p.$('.clkband')), '꺼짐: 출퇴근 칸 없음 (지금과 같음)'); }
  // ---------- 허브
  const boss = { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' };
  for (const w of [1000, 1093, 1288, 1440, 390]) {
    const p = await ctxOf(b, w, HUB, '', boss);
    await p.goto(BASE + 'hub/clock/'); await p.waitForSelector('.tb', { timeout: 8000 }); await sleep(300);
    const t = await p.innerText('.tb');
    ok(/가람/.test(t) && /08:12/.test(t) && /마루/.test(t) && /기록 없음/.test(t) && /미승인 휴대폰/.test(t), w + 'px 날짜별: 출근 · 기록 없음(마루) · 미승인 표시');
    ok(!/지각|조퇴/.test(await p.innerText('main')), '지각 · 조퇴 표시 없음');
    ok(/바다/.test(t) && /하늘[\s\S]*명단 밖/.test(t), '출근 카드에 있는 바다 = 기록 없음 · 명단에 없는 하늘 = 명단 밖');
    await p.screenshot({ path: OUT + '/7_허브_날짜별_' + w + '.png', fullPage: false });
    if (w !== 1440) continue;
    await p.selectOption('#pick-day', Y1); await sleep(200);
    const t1 = await p.innerText('.tb');
    ok(/본인 나중 입력/.test(t1) && /퇴근 없음/.test(t1), '어제: 나래 본인 나중 입력 · 다솜 퇴근 없음');
    await p.click('tr[data-open="' + Y1 + '|나래"]'); await sleep(200);
    await p.screenshot({ path: OUT + '/8_허브_기록창.png' });
    await p.click('[data-q="ok"]'); await sleep(400);
    ok(!/본인 나중 입력/.test(await p.innerText('.tb')), '✔ 확인 → 표시 사라짐');
    await p.click('tr[data-open="' + Y1 + '|다솜"]'); await sleep(200);
    await p.fill('#fx-out', '17:30'); await p.click('[data-fixs]'); await sleep(300);
    ok(/고친 이유/.test(await p.innerText('#sheet .err')), '이유 없으면 안 됨');
    await p.fill('#fx-why', '깜빡함'); await p.click('[data-fixs]'); await sleep(500);
    const last = (await rowsOf(p, Y1)).filter(r => r.maid === '다솜').slice(-1)[0];
    ok(last.kind === 'out' && last.by === '관리자' && last.who === '소장' && last.set === '17:30' && last.reason === '깜빡함', '소장 고침 줄 쌓임 (지우지 않음)');
    await p.click('[data-mode="who"]'); await sleep(200);
    ok(/출근한 날/.test(await p.innerText('main')) && /관리자 고침/.test(await p.innerText('.tb')), '사람별: 가람 3일 · 관리자 고침 표시');
    await p.screenshot({ path: OUT + '/9_허브_사람별.png' });
    await p.click('[data-mode="all"]'); await sleep(200); await p.screenshot({ path: OUT + '/10_허브_한달.png' });
    await p.click('[data-cfg]'); await sleep(200); await p.locator('.card:has(#cf-from)').scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + '/11_허브_설정.png' });
    await p.click('[data-cf="strict:1"]'); await p.click('[data-cfgs]'); await sleep(300);
    ok((await p.evaluate(() => window.__seed['meta/clock'])).strict === true, '설정: 승인 휴대폰만 저장');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-xlsx]')]);
    await dl.saveAs(OUT + '/룸메이드_출퇴근_예시_가명.xlsx'); ok(fs.statSync(OUT + '/룸메이드_출퇴근_예시_가명.xlsx').size > 2000, '엑셀 받기');
    await p.emulateMedia({ media: 'print' }); await p.screenshot({ path: OUT + '/12_인쇄.png' }); await p.emulateMedia({ media: 'screen' });
    // 허브 현장 관리 카드
    await p.goto(BASE + 'hub/#field'); await sleep(1200);
    ok(/룸메이드 출퇴근 이력/.test(await p.innerText('body')), '허브 현장 관리에 「🕘 룸메이드 출퇴근 이력」 카드');
    const c = p.locator('.card:has-text("룸메이드 출퇴근 이력")').first(); if (await c.count()) { await c.scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + '/0_허브_현장관리.png' }); }
  }
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
