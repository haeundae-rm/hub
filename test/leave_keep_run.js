// ✅ 연차관리대장 월 확정본 시험 (2026-12-01) — node test/leave_keep_run.js [사진 폴더]   (가명)
//   대장 미리보기 → 「✅ 이 대장 확정」 → close_rec/ledger_rm_YYYY-MM 저장 → 목록 · 다시 보기 → 기록이 바뀌어도 확정본은 그대로 · 다시 확정 = 덮어쓰기 + 기록 2번
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/leave_keep_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SEED = {
  'leave_people/p1': { name: '가람', hire: '2022-03-02', pre: true, target: true, alias: [], minus: 0 },
  'leave_people/p2': { name: '나래', hire: '2025-06-01', pre: true, target: true, alias: [], minus: 0 },
  'leave_people/p3': { name: '다솜', hire: '2019-05-01', pre: false, target: true, alias: [], minus: 0 },
  'leave_recs/r1': { pid: 'p1', name: '가람', ym: '2026-10', days: 2, kind: '연차', memo: '월 입력', by: '관리자', at: 1 },
  'leave_recs/r2': { pid: 'p3', name: '다솜', ym: '2026-11', days: 1, kind: '연차', memo: '월 입력', by: '관리자', at: 2 }
};
async function page(b, vp, seed) {
  const ctx = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', deviceScaleFactor: 1 }, vp));
  await ctx.addInitScript(s => { window.__seed = s; window.__hubFast = 1; if (!sessionStorage.getItem('fu')) sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'x+admin@x' })); sessionStorage.setItem('hub_pin_ok', String(Date.now() + 9e5)); }, seed);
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
  await p.goto(BASE + 'hub/leave/'); await p.waitForSelector('#tabs', { state: 'visible' }); await sleep(300); return p;
}
(async () => {
  const b = await chromium.launch();
  const p = await page(b, { viewport: { width: 1288, height: 900 } }, SEED);
  await p.fill('#asof', '2026-11-30'); await p.dispatchEvent('#asof', 'change'); await sleep(500);
  await p.click('[data-tab="print"]'); await sleep(400);
  ok(/대장 확정본 \(앱에 보관\)/.test(await p.innerText('#main')) && /아직 확정본이 없어요/.test(await p.innerText('#main')), '대장 출력 탭에 「✅ 대장 확정본」 카드 · 아직 없음');
  await p.click('#pl'); await sleep(400);
  await p.waitForSelector('#lkeep');
  await p.click('#lkeep'); await p.waitForFunction(() => document.querySelector('#lkeep') && document.querySelector('#lkeep').disabled, null, { timeout: 5000 }).catch(() => {});
  const R = await p.evaluate(() => window.__seed['close_rec/ledger_rm_2026-11']);
  ok(R && R.kind === 'ledger' && R.g === 'rm' && R.asOf === '2026-11-30' && R.n === 3 && R.by === '소장' && /연차관리대장/.test(R.html), '확정 → close_rec/ledger_rm_2026-11 (기준일 11.30 · 3명 · 소장 · 대장 모양 그대로)');
  ok(R && R.rows.find(r => r.name === '가람').used === 2, '사람별 합계도 같이 (가람 사용 2)');
  ok(await p.$eval('#lkeep', x => x.disabled && /확정됨/.test(x.textContent)), '단추가 「✅ 확정됨 · 앱에 보관」으로 바뀜');
  await p.click('#pvx'); await sleep(300);
  ok(/2026년 11월/.test(await p.innerText('#main')) && await p.$('[data-lkv="ledger_rm_2026-11"]'), '목록에 「2026년 11월 · 기준일 · 3명 · 확정」');
  await p.screenshot({ path: path.join(OUT, '1_확정본_목록.png') });
  // 나중에 기록이 바뀌어도 확정본은 그대로
  await p.evaluate(() => { window.__seed['leave_recs/r9'] = { pid: 'p1', name: '가람', ym: '2026-11', days: 3, kind: '연차', memo: '월 입력', by: '관리자', at: 9 }; });
  await p.click('[data-lkv="ledger_rm_2026-11"]'); await sleep(300);
  ok(/☁ 확정본 · 2026년 11월/.test(await p.innerText('.pv-bar')) && (await p.innerText('.pv')).includes('가람') && !(await p.$('#lkeep')), '보기 → 확정본 그대로 (확정 단추 없음) · 인쇄 가능');
  await p.screenshot({ path: path.join(OUT, '2_확정본_보기.png') });
  await p.click('#pvx');
  // 다른 컴퓨터 (새로 열기) → 목록 그대로
  const q = await page(b, { viewport: { width: 1288, height: 900 } }, Object.assign({}, SEED, { 'close_rec/ledger_rm_2026-11': R }));
  await q.click('[data-tab="print"]'); await sleep(500);
  ok(!!(await q.$('[data-lkv="ledger_rm_2026-11"]')), '다른 컴퓨터에서도 확정본 목록 보임');
  // 다시 확정 → 덮어쓰기 + 기록 2번
  await p.click('#pl'); await p.waitForSelector('#lkeep'); await p.click('#lkeep'); await sleep(600);
  const R2 = await p.evaluate(() => window.__seed['close_rec/ledger_rm_2026-11']);
  ok(R2 && R2.hist.length === 2, '다시 확정 → 덮어쓰기 · 기록 2번');
  await p.click('#pvx'); await sleep(300);
  ok(/2번째/.test(await p.innerText('#main')), '목록에 「(2번째)」');
  for (const w of [1000, 1093, 1288, 1440]) {
    await p.setViewportSize({ width: w, height: 860 }); await sleep(200);
    const ov = await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
    ok(ov, w + 'px: 가로로 넘치지 않음'); await p.screenshot({ path: path.join(OUT, '3_' + w + '.png') });
  }
  ok(!p.errs.length && !q.errs.length, '화면 오류 없음 ' + p.errs.concat(q.errs).join(' | ').slice(0, 200));
  console.log('\n' + pass + ' 통과 · ' + fail + ' 실패'); await b.close(); process.exit(fail ? 1 : 0);
})();
