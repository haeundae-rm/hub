// 🚪 옛 연차 입구 닫기 시험 (2026-12-03) — node test/leave_close_run.js [사진 폴더]   (가명)
//   명단이 있으면 옮기기 탭의 「구글 시트 옮기기」는 닫힘 안내만 (엑셀 고르기·대조 단추 없음) · 하우스키핑 대장 가져오기는 그대로 · 명단이 비면 옮기기 그대로
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/leave_close_shots'; fs.mkdirSync(OUT, { recursive: true });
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
  for (const w of [1000, 1093, 1288, 1440]) {
    const p = await page(b, { viewport: { width: w, height: 900 } }, SEED);
    await p.click('[data-tab="imp"]'); await sleep(400);
    const t = await p.innerText('#main');
    if (w === 1288) {
      ok(!!(await p.$('#imp-closed')) && /닫힘/.test(t) && /이 화면이 원본/.test(t), '명단 있음 → 「구글 시트 옮기기 (닫힘)」 안내');
      ok(!(await p.$('#imp-file-btn')) && !(await p.$('#imp-check')) && !(await p.$('#imp-go')), '엑셀 고르기 · 대조 · 옮기기 단추 없음');
      ok(/하우스키핑 연차 대장 가져오기/.test(t), '하우스키핑 대장 가져오기는 그대로');
      ok(!p.errs.length, '화면 오류 없음 ' + p.errs.join(' | '));
    }
    const el = await p.$('#imp-closed'); if (el) await el.scrollIntoViewIfNeeded();
    await p.screenshot({ path: path.join(OUT, '1_옮기기_닫힘_' + w + '.png') });
    await p.context().close();
  }
  const e = await page(b, { viewport: { width: 1288, height: 900 } }, {});
  await e.click('[data-tab="imp"]'); await sleep(400);
  ok(!!(await e.$('#imp-file-btn')) && !(await e.$('#imp-closed')), '명단이 비어 있으면 처음 옮기기는 그대로');
  await b.close();
  console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
