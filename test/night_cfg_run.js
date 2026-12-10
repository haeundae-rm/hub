// 🌙 야간 보고서 재고 품목 추가 시험 (2026-12-11) — node test/night_cfg_run.js (가명 · 가짜 자료)
//   하우스키퍼도 「＋ 재고 품목 추가」 · 있던 품목은 잠김(이름 · 기준 · 지우기 X) · 저장하면 meta/night 뒤에 붙고 이 보고서에도 바로 · 소장은 예전처럼 전부 고침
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
const DRAFT = Object.assign({}, REP, { state: '작성중', subAt: null, ok: {} });
let SEED = { ['night/' + ND]: DRAFT, 'meta/night': { items: ITEMS } };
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
const open = async (b, who, opt) => { const p = await page(b, who, opt); await p.goto(BASE + 'hub/night/#' + ND); await p.waitForSelector('.datebar', { timeout: 8000 }); await sleep(250); return p; };
const shot = async (p, f) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await p.screenshot({ path: path.join(SHOT, f) }); } };
(async () => {
  const b = await chromium.launch();
  console.log('① 하우스키퍼: 품목 추가 단추');
  let p = await open(b, '하우스키퍼');
  ok(await p.locator('[data-cfg]').count() === 1 && /재고 품목 추가/.test(await p.innerText('[data-cfg]')), '「＋ 재고 품목 추가」 단추가 보임');
  await p.locator('[data-cfg]').scrollIntoViewIfNeeded(); await shot(p, '0_단추_1440.png');
  await p.click('[data-cfg]'); await sleep(200);
  ok(/재고 품목 추가/.test(await p.innerText('#main h2')), '창 제목 「재고 품목 추가」');
  ok(await p.locator('.cfg input[disabled]').count() === ITEMS.length * 4, '있던 품목 ' + ITEMS.length + '줄은 잠김');
  ok(await p.locator('[data-cdel]').count() === 1, '✕ 는 새 줄에만');
  const n = ITEMS.length;
  await p.fill('[data-c="' + n + '.name"]', '방향제'); await p.fill('[data-c="' + n + '.unit"]', 'EA'); await p.fill('[data-c="' + n + '.low"]', '10'); await p.fill('[data-c="' + n + '.high"]', '30');
  await p.click('[data-cadd]'); await p.fill('[data-c="' + (n + 1) + '.name"]', '샴푸');   // 이미 있는 이름 → 빠짐
  await shot(p, '1_추가창_1440.png');
  await p.click('[data-cfgs]'); await sleep(500);
  const m = await p.evaluate(() => window.__seed['meta/night']);
  ok(m && m.items.length === n + 1 && m.items[n].name === '방향제' && m.items[n].low === 10 && m.items[n].high === 30 && m.by === '하우스키퍼', 'meta/night 뒤에 「방향제」만 붙음 (같은 이름 샴푸는 빠짐)');
  ok(JSON.stringify(m.items.slice(0, n)) === JSON.stringify(ITEMS), '있던 품목은 한 글자도 그대로');
  ok(/방향제/.test(await p.innerText('.stk')), '이 보고서 ② 재고에도 바로 「방향제」 줄');
  await p.locator('.stk').getByText('방향제').scrollIntoViewIfNeeded(); await shot(p, '2_저장뒤_1440.png');
  ok(!p.errs.length, '화면 오류 없음 ' + p.errs.join(' | '));
  await p.context().close();
  console.log('② 화면 폭');
  for (const w of [1000, 1093, 1288, 1440]) {
    SEED = { ['night/' + ND]: DRAFT, 'meta/night': { items: ITEMS } };
    const s = await open(b, '하우스키퍼', { viewport: { width: w, height: 900 } });
    await s.click('[data-cfg]'); await sleep(200);
    const ov = await s.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    ok(!ov, w + 'px: 옆으로 넘침 없음');
    await shot(s, '3_추가창_' + w + '.png'); await s.context().close();
  }
  SEED = { ['night/' + ND]: DRAFT, 'meta/night': { items: ITEMS } };
  const mb = await open(b, '하우스키퍼', devices['Galaxy S9+']); await mb.click('[data-cfg]'); await sleep(200);
  ok(!(await mb.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), '휴대폰: 옆으로 넘침 없음');
  await shot(mb, '4_추가창_휴대폰.png'); await mb.context().close();
  console.log('③ 확인 붙은 보고서: 하우스키퍼 단추 없음');
  SEED = { ['night/' + ND]: Object.assign({}, REP, { ok: { 파트장: { at: SUB, by: '파트장' } } }), 'meta/night': { items: ITEMS } };
  p = await open(b, '하우스키퍼'); ok(await p.locator('[data-cfg]').count() === 0, '잠긴 보고서엔 단추 없음'); await p.context().close();
  console.log('④ 소장: 예전처럼 전부 고침');
  SEED = { ['night/' + ND]: DRAFT, 'meta/night': { items: ITEMS } };
  p = await open(b, '소장');
  if (await p.locator('[data-view="form"]').count()) { await p.click('[data-view="form"]'); await sleep(200); }
  ok(/품목 · 기준 고치기/.test(await p.innerText('[data-cfg]')), '「품목 · 기준 고치기」 그대로');
  await p.click('[data-cfg]'); await sleep(200);
  ok(await p.locator('.cfg input[disabled]').count() === 0 && await p.locator('[data-cdel]').count() === ITEMS.length, '잠긴 칸 없음 · 모든 줄 ✕');
  await p.fill('[data-c="0.low"]', '25'); await p.click('[data-cdel="1"]'); await p.click('[data-cfgs]'); await sleep(500);
  const m2 = await p.evaluate(() => window.__seed['meta/night']);
  ok(m2.items.length === ITEMS.length - 1 && m2.items[0].low === 25, '소장은 기준 고치기 · 지우기 됨');
  await p.context().close();
  await b.close();
  console.log('\n' + pass + ' 통과 · ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
