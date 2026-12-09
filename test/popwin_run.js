// 🪟 습득물 · 하우스키핑 인수인계 따로 창 (12/9) — node test/popwin_run.js [사진폴더]  (hub · rm 저장소 나란히, 이름은 예시)
//   노트북(마우스) = 허브에서 누르면 따로 창(lost_window · hkho_window) + 「✕ 창 닫기」 · 휴대폰(터치) = 그 자리에서 이동
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = process.argv[2] || path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const now = Date.now();
async function open(browser, vp) {
  const ctx = await browser.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', deviceScaleFactor: 1 }, vp));
  await ctx.addInitScript(s => { window.__seed = window.__seed || s; window.__hubFast = 1; }, { 'meta/relay': { ok: true, at: now }, 'sup_meta/relay': { ok: true, at: now } });
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    if (!ROOT[app]) return route.fulfill({ status: 404, body: 'nf' });
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app], f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.json$/.test(file) ? 'application/json' : /\.css$/.test(file) ? 'text/css' : 'application/octet-stream';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('dialog', x => x.accept());
  await p.goto(BASE + 'hub/');
  await p.waitForSelector('#pw'); await p.fill('#pw', 'pw'); await p.click('[data-login]');
  await p.waitForSelector('a.hb-row[href="./lost/"]'); await sleep(600);
  return p;
}
async function login(q) {   // 따로 창 안 로그인 (가짜 저장소)
  if (await q.$('[data-who="0"]')) { await q.click('[data-who="0"]'); await q.fill('#pw', 'pw'); await q.click('[data-login]'); await sleep(700); }
}
(async () => {
  const b = await chromium.launch();
  console.log('① 노트북: 🧳 습득물 → 따로 창');
  let p = await open(b, { viewport: { width: 1440, height: 900 } });
  let [w] = await Promise.all([p.context().waitForEvent('page'), p.click('a.hb-row[href="./lost/"]')]);
  await w.waitForLoadState(); await sleep(500); await login(w);
  ok(await w.evaluate(() => window.name) === 'lost_window', '창 이름 lost_window');
  ok(/\/hub\/$/.test(new URL(p.url()).pathname), '허브는 원래 창에 그대로');
  ok(/창 닫기/.test(await w.innerText('.top a.back')), '「✕ 창 닫기」');
  for (const wd of [1000, 1093, 1288, 1440]) { await w.setViewportSize({ width: wd, height: 800 }); await sleep(300); await w.screenshot({ path: path.join(OUT, '1_습득물창_' + wd + 'px.png') }); }
  console.log('② 다시 누르면 같은 창 (새 창 안 늘어남)');
  const n0 = p.context().pages().length;
  await p.click('a.hb-row[href="./lost/"]'); await sleep(800);
  ok(p.context().pages().length === n0, '창 수 그대로 ' + p.context().pages().length);
  console.log('③ ✕ 창 닫기');
  await w.click('.top a.back'); await sleep(500);
  ok(w.isClosed(), '창이 닫힘');
  console.log('④ 노트북: 하우스키퍼 → 📝 하우스키핑 인수인계 → 따로 창');
  await p.click('[data-go="hk"]'); await p.waitForSelector('a.go[href="./hkho/"]');
  [w] = await Promise.all([p.context().waitForEvent('page'), p.click('a.go[href="./hkho/"]')]);
  await w.waitForLoadState(); await sleep(600); await login(w);
  ok(await w.evaluate(() => window.name) === 'hkho_window', '창 이름 hkho_window');
  ok(/창 닫기/.test(await w.innerText('.top a.back')), '「✕ 창 닫기」');
  ok(await w.evaluate(() => (document.querySelector('.top a.hk') || {}).target) === '_blank', '「📣 HK 배정」은 새 탭 (이 창은 그대로)');
  for (const wd of [1000, 1093, 1288, 1440]) { await w.setViewportSize({ width: wd, height: 800 }); await sleep(300); await w.screenshot({ path: path.join(OUT, '2_인수인계창_' + wd + 'px.png') }); }
  ok(p.errs.length === 0 && w.errs === undefined, '허브 오류 없음 ' + p.errs.join(' / '));
  await p.context().close();
  console.log('⑤ 휴대폰(터치): 그 자리에서 이동');
  p = await open(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const pages0 = p.context().pages().length;
  await p.click('a.hb-row[href="./lost/"]'); await p.waitForURL(/\/hub\/lost\//); await sleep(500);
  ok(p.context().pages().length === pages0, '새 창 없음 · 같은 화면에서 이동');
  await login(p);
  ok(/처음으로/.test(await p.innerText('.top a.back')), '「‹ 처음으로」 그대로');
  await p.screenshot({ path: path.join(OUT, '3_휴대폰_습득물.png') });
  await p.context().close();
  await b.close();
  console.log('\n' + pass + '개 통과 · ' + fail + '개 실패'); process.exit(fail ? 1 : 0);
})();
