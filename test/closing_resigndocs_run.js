// 📋 결산마감 특이사항 기존 직원 퇴사 = 사직서만 시험 (2026-12-03) — node test/closing_resigndocs_run.js   (SHOT=폴더)
//   ① 입사 한 달 넘은 분 · 「사직서만」(R 번호) · 입사일 모르는 분이 퇴사 → 서류 4종 「-」, 서류 확인 「사직서만」, 서류 미비 수에 안 셈
//   ② 신규 입사 후 한 달 안에 나간 분 · 같은 달 입 · 퇴사는 지금처럼 4종 확인(미비) · ③ PDF 도 같게 · ④ 1000 · 1093 · 1288 · 1440px
// 준비: hub · rm 저장소 나란히 (RM=경로). 이름은 모두 예시
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const SHOT = process.env.SHOT || '';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NOW = Date.parse('2026-12-03T10:00:00+09:00');
function seed() {
  const s = { 'meta/relay': { ok: true, at: Date.now() }, 'sup_meta/relay': { ok: true, at: Date.now() } };
  s['uploads/hubpin_close'] = { csv: '', kind: 'hubpin', salt: 'tst0', h: 'a79afebc0f318cc6bcd1bd6d3ab1acc57eefefd9cb8cda02e8f9030f757d2c92' };   // 결산 비밀번호 1234
  const sf = (id, o) => { s['staff/' + id] = Object.assign({ status: '퇴사', src: 'hr', job: '룸메이드' }, o); };
  sf('old', { name: '기존가', hired: '2025-09-22', left: '2026-11-07', hrId: 'R261127102411' });             // 앱 전 입사 · 사직서만
  sf('mon', { name: '한달가', hired: '2026-09-01', left: '2026-11-20', hrId: 'W260901000000', docs: { c: 1, a: 0, i: 0, b: 0 } });   // 입사 두 달 넘음
  sf('same', { name: '바로가', hired: '2026-11-02', left: '2026-11-07', hrId: 'W261102084332', docs: { c: 1, a: 1, i: 0, b: 0 } });  // 같은 달 입 · 퇴사
  sf('new', { name: '금방가', hired: '2026-10-20', left: '2026-11-10', hrId: 'W261020000000', docs: { c: 1, a: 0, i: 0, b: 0 } });  // 한 달 안에 나감
  return s;
}
async function open(browser, vp) {
  const ctx = await browser.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', deviceScaleFactor: SHOT ? 2 : 1, acceptDownloads: true }, vp));
  await ctx.clock.setFixedTime(NOW);
  await ctx.addInitScript(s => { window.__seed = s; window.__hubFast = 1; }, seed());
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.json$/.test(file) ? 'application/json' : 'application/octet-stream';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  await p.goto(BASE + 'hub/');
  await p.waitForSelector('#pw'); await p.fill('#pw', 'pw'); await p.click('[data-login]');
  await p.waitForFunction(() => document.querySelector('.hb-row, .hm-tile, .hm-sec')); await sleep(400);
  await p.click('[data-go="close"]'); await p.waitForSelector('.pn-in'); await p.type('.pn-in', '1234'); await sleep(500);
  await p.click('[data-cmenu="notes"]');
  await p.waitForSelector('[data-cs="add"]', { timeout: 6000 }); await sleep(200);
  return p;
}
const shot = (p, n) => SHOT ? p.screenshot({ path: path.join(SHOT, n), fullPage: true }) : null;
const hr = p => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.cs-hr')].map(li => [li.querySelector('b').innerText, li.querySelector('.cs-docs b').innerText])));
const overflow = p => p.evaluate(() => { const W = document.documentElement.clientWidth, bad = []; document.querySelectorAll('.cs-hr, .cs-hr *').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) bad.push(el.className || el.tagName); }); return { bad, sw: document.documentElement.scrollWidth, W }; });
(async () => {
  if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  try {
    console.log('① ② 화면');
    let p = await open(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await sleep(300);
    const h = await hr(p);
    ok(h['기존가'] === '사직서만' && h['한달가'] === '사직서만', '기존 직원 · 입사 한 달 넘은 분 → 사직서만 ' + JSON.stringify(h));
    ok(/^미비/.test(h['바로가']) && /^미비/.test(h['금방가']), '같은 달 입·퇴사 · 한 달 안에 나간 분 → 미비 그대로');
    ok(await p.evaluate(() => [...document.querySelectorAll('.cs-hr')].find(li => /기존가/.test(li.innerText)).querySelector('.cs-docs b').className) === 'ok', '사직서만 = 초록');
    ok(/서류 미비 2명/.test(await p.innerText('.cs-kpi')), '요약 「서류 미비 2명」 (사직서만 2명은 안 셈)');
    await p.evaluate(() => [...document.querySelectorAll('.cs-hr')].find(li => /기존가/.test(li.innerText)).scrollIntoView());
    await shot(p, '1_사직서만_휴대폰.png');
    console.log('③ PDF');
    const [pop] = await Promise.all([p.waitForEvent('popup'), p.click('[data-cs="pdf"]')]);
    await pop.waitForLoadState(); await sleep(200);
    const rows = await pop.evaluate(() => [...document.querySelectorAll('table')[0].tBodies[0].rows].map(r => [r.cells[2].innerText, r.cells[7].innerText, r.cells[11].innerText]));
    const old = rows.find(r => r[0] === '기존가'), nw = rows.find(r => r[0] === '금방가');
    ok(old && old[1] === '-' && old[2] === '사직서만' && nw && /미비/.test(nw[2]), 'PDF: 기존가 「-」 · 사직서만, 금방가 미비 ' + JSON.stringify(rows));
    if (SHOT) { await pop.setViewportSize({ width: 1123, height: 794 }); await pop.screenshot({ path: path.join(SHOT, '2_PDF.png') }); }
    await pop.close();
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-cs="xlsx"]')]);
    ok(/사직서만/.test(fs.readFileSync(await dl.path()).toString('utf8')), '엑셀에도 사직서만');
    ok(p.errs.length === 0, '화면 오류 없음 ' + p.errs.join(' | '));
    await p.context().close();
    console.log('④ 테트리스');
    for (const w of [1000, 1093, 1288, 1440]) {
      p = await open(b, { viewport: { width: w, height: 900 } }); await sleep(300);
      const o = await overflow(p); await shot(p, '3_11월_' + w + 'px.png');
      ok(!o.bad.length && o.sw <= o.W, w + 'px 넘침 없음 ' + JSON.stringify(o).slice(0, 120));
      ok(p.errs.length === 0, w + 'px 화면 오류 없음 ' + p.errs.join(' | '));
      await p.context().close();
    }
  } catch (e) { fail++; console.log('  ❌ 멈춤: ' + (e && e.stack || e)); }
  await b.close();
  console.log('\n' + pass + '개 통과 · ' + fail + '개 실패'); process.exit(fail ? 1 : 0);
})();
