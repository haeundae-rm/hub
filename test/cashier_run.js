// 💳 사우나 캐셔 월간 휴무 신청 시험 (2026-12-05) — node test/cashier_run.js [사진 폴더]   (가명)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/cashier_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SEED = {
  'misched/pin_cashier': { kind: 'hubpin', csv: '', salt: 's1', h: crypto.createHash('sha256').update('s1:2468').digest('hex') },
  'misched/cashier_2026-11': { ym: '2026-11', names: ['한가람', '윤다솜'], off: { 0: [3], 1: [4] }, memo: {}, st: 'ok', log: [] }
};
const WHO = { boss: { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'x+admin@x' }, sub: { uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2', anon: false, email: 'x+sub@x' }, hk: { uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'x+hk@x' } };
let shared = JSON.parse(JSON.stringify(SEED));
async function page(b, vp, who, url) {
  const ctx = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul' }, vp));
  await ctx.addInitScript(([s, w]) => { window.__seed = s; if (w && !sessionStorage.getItem('fu')) sessionStorage.setItem('fu', JSON.stringify(w)); window.confirm = () => true; }, [shared, WHO[who] || null]);
  await ctx.route('**/*', async route => {
    const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    if (!ROOT[app]) return route.fulfill({ status: 404, body: 'nf' });
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app], f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('dialog', d => d.accept());
  await p.goto(BASE + url); await sleep(700); return p;
}
const grab = async p => { shared = await p.evaluate(() => JSON.parse(JSON.stringify(window.__seed))); return shared['misched/cashier_2026-12']; };
const tapDay = async (p, d) => { await p.click(`button.day[data-d="${d}"]`); await sleep(120); };
(async () => {
  const b = await chromium.launch();
  const PH = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  console.log('① 하우스키퍼 계정 = 보기 · 캐셔는 4자리로 신청');
  let p = await page(b, PH, 'hk', 'hub/misched/cashier.html');
  ok(/2026년 12월/.test(await p.innerText('main')) && /확정 전/.test(await p.innerText('main')), '12월 · 아직 확정 전');
  await p.click('[data-tab="edit"]'); await p.waitForSelector('.pn-in'); await p.fill('.pn-in', '2468'); await sleep(500);
  ok(/한가람/.test(await p.innerText('.who')) && /윤다솜/.test(await p.innerText('.who')), '지난달 두 분 이름 이어 옴');
  for (const d of [1, 8, 16, 22]) await tapDay(p, d);
  await p.click('[data-me="1"]'); for (const d of [2, 9, 16, 24]) await tapDay(p, d);
  await sleep(700); let D = await grab(p);
  ok(D.off[0].join() === '1,8,16,22' && D.off[1].join() === '2,9,16,24', '두 분 휴무 저장');
  ok(/같은 날 쉼 · 16일/.test(await p.innerText('main')), '같은 날(16일) 경고');
  ok(/윤다솜 · 5주차/.test(await p.innerText('main')) === false && /한가람 · 5주차\(28~31일\)/.test(await p.innerText('main')) === false, '4일짜리 마지막 주는 점검 안 함');
  await tapDay(p, 16); await tapDay(p, 17);
  ok(!/같은 날 쉼/.test(await p.innerText('main')) && /주 1회 휴무 모두 지킴/.test(await p.innerText('main')), '고치면 경고 사라짐');
  await p.click('[data-me="0"]'); await tapDay(p, 22);
  ok(/한가람 · 4주차\(21~27일\) 휴무 없음/.test(await p.innerText('main')), '주 1회 빠진 주 경고');
  await p.evaluate(() => scrollTo(0, 380)); await p.screenshot({ path: path.join(OUT, '1_신청_폰.png') });
  await p.click('[data-submit]'); await p.waitForSelector('#askIn'); await p.fill('#askIn', '4주차는 다음 주 2회'); await p.click('.dlg [data-ok]'); await sleep(700);
  D = await grab(p); ok(D.st === 'sub' && /점검 사유/.test(D.log[D.log.length - 1].what), '점검 사유 적고 제출');
  ok(!p.errs.length, '오류 없음 ' + p.errs.join(' | ')); await p.context().close();
  console.log('② 부소장 검토 → 소장 확정');
  p = await page(b, { viewport: { width: 1093, height: 900 } }, 'sub', 'hub/misched/cashier.html');
  await p.click('[data-rev]'); await sleep(700); D = await grab(p); ok(D.st === 'rev' && D.rev.by === '부소장', '부소장 검토 완료'); await p.context().close();
  for (const w of [1000, 1093, 1288, 1440]) {
    p = await page(b, { viewport: { width: w, height: 900 } }, 'boss', 'hub/misched/cashier.html');
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(ov <= 0 && !p.errs.length, w + 'px 넘침 없음 · 오류 없음');
    await p.screenshot({ path: path.join(OUT, '2_소장_' + w + '.png') });
    if (w === 1440) { await p.click('[data-conf]'); await sleep(700); D = await grab(p); ok(D.st === 'ok' && D.pub && D.pub.off[0].length === 3, '소장 확정 · 확정본'); }
    await p.context().close();
  }
  console.log('③ 확정 뒤 바꾸기 = 변경 요청 · 보기는 확정본');
  p = await page(b, PH, 'hk', 'hub/misched/cashier.html');
  ok(/소장 확정/.test(await p.innerText('main')) && await p.$$eval('.day .tag', x => x.length) === 7, '보기: 확정본 7일');
  await p.screenshot({ path: path.join(OUT, '3_확정보기_폰.png') });
  await p.click('[data-tab="edit"]'); await p.waitForSelector('.pn-in'); await p.fill('.pn-in', '2468'); await sleep(500);
  await tapDay(p, 23); await p.waitForSelector('#askIn'); await p.fill('#askIn', '가족 행사'); await p.click('.dlg [data-ok]'); await sleep(700);
  D = await grab(p); ok(D.st === 'chg' && D.off[0].includes(23) && !D.pub.off[0].includes(23), '변경 요청 · 확정본은 그대로');
  await p.click('[data-tab="view"]'); await sleep(200);
  ok(/다시 확정을 기다려요/.test(await p.innerText('main')) && await p.$$eval('.day .tag', x => x.length) === 7, '보기: 「다시 확정 기다림」 · 확정본');
  await p.context().close();
  console.log('④ 허브 버튼');
  p = await page(b, PH, 'hk', 'hub/#cs'); await sleep(500);
  ok(await p.$('a[href="./misched/cashier.html"]') != null, '「미화 / 사우나」 안에 사우나 캐셔 휴무');
  await p.screenshot({ path: path.join(OUT, '4_허브.png') });
  console.log(`\n${pass} 통과 · ${fail} 실패 · 사진 ${OUT}`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
