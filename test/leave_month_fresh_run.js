// 🔁 월 사용 입력 저장 = 저장 직전 서버에서 새로 읽기 (2026-12-03 「+1개 적용 · 근태현황 확정 둘 다 → 선지급 2개?」)
//   node test/leave_month_fresh_run.js [사진 폴더]   (가명)
//   ① 연차 관리 화면을 켜 둔 채 → 정비보고서 근태현황 확정이 선지급 1개를 먼저 넣음 → 옛 화면에서 「선지급 1개씩 채우기 + 저장」 → 2개가 되면 안 됨
//   ② 평소처럼 저장은 그대로 (차이만큼 한 줄)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/leave_month_fresh_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const YM = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7);
const SEED = () => ({
  'leave_people/p1': { name: '가람', hire: '2022-03-02', pre: true, target: true, alias: [], minus: 0 },
  'leave_people/p2': { name: '나래', hire: '2025-06-01', pre: true, target: true, alias: [], minus: 0 },
  'leave_people/p3': { name: '다솜', hire: '2019-05-01', pre: false, target: true, alias: [], minus: 0 }
});
async function page(b, vp, seed) {
  const ctx = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', deviceScaleFactor: 1 }, vp));
  await ctx.addInitScript(s => { window.__seed = s; window.__hubFast = 1; localStorage.clear(); if (!sessionStorage.getItem('fu')) sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'x+admin@x' })); sessionStorage.setItem('hub_pin_ok', String(Date.now() + 9e5)); }, seed);
  await ctx.route('**/*', async route => {
    const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    if (!ROOT[app]) return route.fulfill({ status: 404, body: 'nf' });
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app], f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = []; p.dlg = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('dialog', d => { p.dlg.push(d.message()); d.accept(); });
  await p.goto(BASE + 'hub/leave/'); await p.waitForSelector('#tabs', { state: 'visible' }); await sleep(300); return p;
}
const total = (p, pid) => p.evaluate(([pid, ym]) => Object.keys(window.__seed).filter(k => k.startsWith('leave_recs/')).map(k => window.__seed[k]).filter(r => r.pid === pid && r.ym === ym && r.kind === '연차').reduce((s, r) => s + r.days, 0), [pid, YM]);
(async () => {
  const b = await chromium.launch();
  for (const w of [1000, 1093, 1288, 1440]) {
    const p = await page(b, { viewport: { width: w, height: 900 } }, SEED());
    await p.click('[data-tab="month"]'); await sleep(300);
    // 정비보고서 근태현황 확정이 그사이 먼저 넣음 (가람 선지급 1 · 나래 선지급 1 + 연차 1)
    await p.evaluate(ym => { const at = Date.now(); window.__seed['leave_recs/k1'] = { pid: 'p1', name: '가람', ym, days: 1, kind: '연차', memo: '근태현황 확정', by: '소장', at };
      window.__seed['leave_recs/k2'] = { pid: 'p2', name: '나래', ym, days: 2, kind: '연차', memo: '근태현황 확정', by: '소장', at }; }, YM);
    await p.click('#fillpre'); await sleep(200);
    await p.click('#savem'); await sleep(800);
    if (w === 1288) {
      ok(await total(p, 'p1') === 1, '가람: 근태현황 확정 1 뒤 옛 화면 「1개씩 채우기 + 저장」 → 그대로 1 (2 아님)');
      ok(await total(p, 'p2') === 2, '나래: 근태현황 확정 2 → 옛 화면이 1로 덮지 않음');
      ok(p.dlg.some(m => /먼저 바뀐 칸/.test(m) && /나래/.test(m)), '덮지 않은 칸 알림에 이름 · 지금 값');
      ok(/가람/.test(await p.innerText('#main')) && /\b1\b/.test(await p.$eval('[data-m="가람"] [data-k="used"]', e => e.value)), '저장 뒤 화면에 새 값 (가람 1)');
      ok(await p.$eval('[data-m="나래"] [data-k="used"]', e => e.value) === '2', '저장 뒤 화면에 새 값 (나래 2)');
      // ② 평소 저장: 다솜 연차 +0.5 두 번 → 1
      await p.click('[data-m="다솜"] [data-st="used"][data-d="0.5"]'); await p.click('[data-m="다솜"] [data-st="used"][data-d="0.5"]'); await sleep(100);
      await p.click('#savem'); await sleep(800);
      ok(await total(p, 'p3') === 1, '평소 저장 그대로: 다솜 1');
      ok(p.dlg.length === 1, '평소 저장엔 알림 없음');
      // ③ 아무도 안 바꿨을 때 「1개씩 채우기」는 그대로 동작
      ok(!p.errs.length, '화면 오류 없음 ' + p.errs.join(' | '));
    }
    await p.screenshot({ path: path.join(OUT, '1_월사용입력_저장뒤_' + w + '.png') });
    await p.context().close();
  }
  const q = await page(b, { viewport: { width: 1288, height: 900 } }, SEED());
  await q.click('[data-tab="month"]'); await sleep(300); await q.click('#fillpre'); await sleep(200); await q.click('#savem'); await sleep(800);
  ok(await total(q, 'p1') === 1 && await total(q, 'p2') === 1 && !q.dlg.length, '겹친 것 없을 때 「선지급 1개씩 채우기」 저장은 그대로 (가람 1 · 나래 1)');
  await q.context().close();
  await b.close();
  console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
