// 🌙 야간 보고서 승인 시험 (2026-12-09) — node test/night_ok_run.js (가명 · 가짜 자료)
//   소장 · 부소장 중 한 분만 승인하면 「승인됨」(누가 · 언제) · 관리자는 출력본 모양으로 보고 승인 · ✏ 고치기 ↔ 📄 출력본 · 파트장은 확인 · 하우스키퍼는 잠김
//   SHOT=폴더 → 1000 · 1093 · 1288 · 1440 · 휴대폰 사진
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..') };
const BASE = 'https://haeundae-rm.github.io/';
const SHOT = process.env.SHOT || '';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fmt = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
const ND = (() => { const t = new Date(Date.now() + 9 * 3600e3); return t.getUTCHours() < 15 ? fmt(Date.now() - 864e5) : fmt(Date.now()); })();
const addD = (d, n) => fmt(Date.parse(d + 'T12:00:00+09:00') + n * 864e5);
const SUB = Date.parse(addD(ND, 1) + 'T06:40:00+09:00');
const ITEMS = [{ name: '롤휴지', unit: 'PACK', low: 20, high: 50 }, { name: '갑티슈', unit: 'BOX', low: 10, high: 30 }, { name: '샴푸', unit: 'EA', low: 20, high: 60 }, { name: '비누', unit: 'BOX', low: 5, high: 15 }, { name: '생수', unit: 'EA', low: 2000, high: 4000 }];
const REP = { date: ND, rdate: addD(ND, 1), main: '하키A', sub: '하키B', rm: 38, state: '제출', subAt: SUB, at: SUB, by: '하우스키퍼', ok: {},
  items: ITEMS, stock: { 롤휴지: { qty: 60, place: '9F 창고' }, 갑티슈: { qty: 17, place: '9F 창고' }, 샴푸: { qty: 50 }, 비누: { qty: 3.5, memo: '2박스 요청' }, 생수: { qty: 5000, place: '9F 1,000 · B1 4,000' } },
  linen: { dirty: { zone: ['고층', '저층'], s: [true, true, true, true], memo: '' }, waste: { zone: ['저층'], s: [true, true, false, false], memo: '내일 이동' } },
  short: [{ item: '페이스타월', qty: '40', catchers: '30', memo: '' }], clean: [{ kind: '창고 정리', where: '7층', who: '하키A', what: '렉 위 정리' }, { kind: '사무실 청소', where: '사무실', who: '하키B', what: '바닥 · 책상' }],
  sup: { hk: 6, dirty: 2, etc: 0, names: '보조A, 보조B' }, notes: [{ t: '방향제 재고 없음', st: '확인요망' }, { t: '오더용 수건 적재', st: '인계' }] };
const UID = { 소장: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', 부소장: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2', 파트장: '4sVIUKcXtYg28Lm7Qw41UqI6hRX2', 하우스키퍼: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2' };
const EM = { 소장: 'admin', 부소장: 'sub', 파트장: 'insp', 하우스키퍼: 'hk' };
let SEED = { ['night/' + ND]: REP };
async function page(browser, who, opt) {
  const ctx = await browser.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1440, height: 900 } }, opt || {}));
  await ctx.addInitScript(([s, u]) => { window.__seed = s; sessionStorage.setItem('fu', JSON.stringify(u)); }, [SEED, { uid: UID[who], anon: false, email: 'unieshaeundae+' + EM[who] + '@gmail.com' }]);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.png$/.test(file) ? 'image/png' : /\.css$/.test(file) ? 'text/css' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  return p;
}
const open = async (b, who, opt) => { const p = await page(b, who, opt); await p.goto(BASE + 'hub/night/#' + ND); await p.waitForSelector('.datebar', { timeout: 8000 }); await p.waitForSelector('.apv, .okbar', { timeout: 8000 }); await sleep(250); return p; };
const shot = async (p, f) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await p.screenshot({ path: path.join(SHOT, f) }); } };
(async () => {
  const b = await chromium.launch();
  console.log('① 소장: 출력본 모양으로 열림 · 승인');
  let p = await open(b, '소장');
  ok(await p.locator('.sheet .xl table').count() === 1 && await p.locator('[data-f="main"]').count() === 0, '입력 양식 대신 출력본(표)이 보임');
  ok(/승인 대기/.test(await p.innerText('.apv')) && await p.locator('.apv [data-ok="소장"]').count() === 1, '「승인 대기」 + 승인 단추');
  const z = await p.evaluate(() => Number(document.querySelector('.sheet').style.zoom || 1));
  ok(z > 0.9 && z <= 1, '1440px: 거의 실제 크기 (' + z.toFixed(2) + ')');
  await shot(p, '1_승인전_1440.png');
  await p.click('.apv [data-ok="소장"]'); await sleep(500);
  const d1 = await p.evaluate(d => window.__seed['night/' + d], ND);
  ok(d1.ok['소장'] && d1.ok['소장'].by === '소장' && d1.stock['비누'].qty === 3.5, '승인 저장 (내용 그대로)');
  ok(/승인됨/.test(await p.innerText('.datebar')) && /✓ 승인됨[\s\S]*소장 \d+\/\d+ \d\d:\d\d/.test(await p.innerText('.apv')), '「승인됨 · 소장 시각」');
  ok(/승인됨 · 소장/.test(await p.innerText('.sheet td.title')), '출력본 제목 아래에도 승인됨 · 소장');
  ok(await p.locator('.apv [data-unok="소장"]').count() === 1, '내 승인은 풀 수 있음');
  await shot(p, '2_승인뒤_1440.png');
  console.log('② 부소장: 이미 승인됨 → 단추 없음');
  SEED = { ['night/' + ND]: d1 };
  let q = await open(b, '부소장');
  ok(/✓ 승인됨/.test(await q.innerText('.apv')) && await q.locator('[data-ok]').count() === 0 && await q.locator('[data-unok]').count() === 0, '승인됨 · 승인 단추 · 풀기 없음 (소장 승인으로 끝)');
  await q.click('[data-view="form"]'); await sleep(200);
  ok(await q.locator('[data-f="main"]').count() === 1 && /승인됨/.test(await q.innerText('.okbar')) && await q.locator('[data-ok]').count() === 0, '✏ 고치기 → 입력 양식 · 결재 칸 부소장 「승인됨」');
  await q.click('[data-view="sheet"]'); await sleep(200);
  ok(await q.locator('.sheet').count() === 1, '📄 출력본 → 다시 출력본');
  await q.emulateMedia({ media: 'print' });
  ok(await q.evaluate(() => getComputedStyle(document.querySelector('main')).display === 'none' && getComputedStyle(document.querySelector('#print')).display === 'block'), '인쇄: 출력본만 (화면용은 숨김)');
  await q.emulateMedia({ media: 'screen' });
  console.log('③ 부소장만 승인해도 승인됨');
  SEED = { ['night/' + ND]: REP };
  q = await open(b, '부소장');
  await q.click('.apv [data-ok="부소장"]'); await sleep(500);
  ok(/✓ 승인됨[\s\S]*부소장/.test(await q.innerText('.apv')), '부소장 승인 → 승인됨 · 부소장');
  const d2 = await q.evaluate(d => window.__seed['night/' + d], ND);
  console.log('④ 파트장 · 하우스키퍼');
  SEED = { ['night/' + ND]: REP };
  let r = await open(b, '파트장');
  ok(await r.locator('.apv [data-ok="파트장"]').count() === 1 && /확인/.test(await r.innerText('.apv [data-ok]')) && await r.locator('[data-view="form"]').count() === 0, '파트장: 출력본 + 확인 단추 · 고치기 없음');
  SEED = { ['night/' + ND]: d2 };
  r = await open(b, '하우스키퍼');
  ok(await r.locator('.lock').count() === 1 && /승인됨/.test(await r.innerText('.datebar')) && await r.locator('.sheet').count() === 0, '하우스키퍼: 입력 양식 그대로 · 잠김 · 승인됨 표시');
  for (const x of [p, q, r]) ok(x.errs.length === 0, '화면 오류 없음 ' + x.errs.join(' | '));
  console.log('⑤ 폭별 · 휴대폰');
  SEED = { ['night/' + ND]: d1 };
  for (const w of [1000, 1093, 1288, 1440]) {
    const s = await open(b, '부소장', { viewport: { width: w, height: 900 } });
    const over = await s.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(over <= 1, w + 'px: 옆으로 안 넘침 (' + over + ')');
    await shot(s, '3_' + w + '.png'); await s.context().close();
  }
  SEED = { ['night/' + ND]: REP };
  const m = await open(b, '소장', devices['Galaxy S9+']);
  ok(await m.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, '휴대폰: 옆으로 안 넘침');
  await shot(m, '4_휴대폰.png');
  await b.close();
  console.log('\n통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
