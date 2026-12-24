// 🧹 「전원 9유닛 이하 · 더티 지원 없음」 금색 안내 (12/9) — 허브 첫 화면 「지금 확인할 것」
// 실행: node test/dirty_none_run.js [사진폴더]   (hub · rm · dirty 저장소가 나란히 있어야 함, test/run.js 와 같음) · 이름은 모두 예시
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm'), dirty: process.env.DIRTY || path.resolve(__dirname, '../../dirty') };
const BASE = 'https://haeundae-rm.github.io/', OUT = process.argv[2] || path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const DAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), now = Date.now();
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NM = ['김하늘', '이바다', '박구름', '최별빛', '정노을', '한파도', '윤모래', '조햇살'];
// units: 메이드별 실제 배정수 · rule: 정비 지원 더티 기준표(없으면 기본 9 이하 0) · plan: 더티 배분 했는지
function seed(o) {
  const s = {};
  s['meta/relay'] = { ok: true, at: now - 60000 }; s['sup_meta/relay'] = { ok: true, at: now - 60000 };
  s['uploads/latest'] = { date: DAY, state: 'done', doneAt: now - 3600e3, at: now - 3600e3, who: '소장', rooms: 60, units: 62, maids: 8 };
  const rooms = []; let r = 1001;
  o.units.forEach((u, i) => { for (let k = 0; k < u; k++) rooms.push({ room: String(r++), st: '', name: NM[i] }); });
  s['uploads/rep_' + DAY] = { date: DAY, kind: 'report', rooms, cards: o.units.map((u, i) => ({ label: '', name: NM[i], unit: 9, actual: u })) };
  if (o.rule) s['sup_meta/distcfg'] = { rule: o.rule };
  if (o.plan) s['sup/' + DAY] = { plan: [{ d: DAY, w: '보조예시', m: NM[0], n: 4, r: '1001' }] };
  return s;
}
async function open(browser, vp, o) {
  const ctx = await browser.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', deviceScaleFactor: 2 }, vp));
  await ctx.addInitScript(s => { window.__seed = s; window.__hubFast = 1; }, seed(o));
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
  p.on('pageerror', e => p.errs.push(String(e)));
  await p.goto(BASE + 'hub/');
  await p.waitForSelector('#pw'); await p.fill('#pw', 'pw'); await p.click('[data-login]');
  await p.waitForFunction(() => document.querySelector('.hm-todo li, .hb7-hero .meta'));
  await sleep(900);
  return p;
}
const todo = p => p.locator('.hm-todo li').allInnerTexts().catch(() => []);
(async () => {
  const b = await chromium.launch();
  const all = [9, 8, 9, 7, 9, 6, 9, 8];
  console.log('① 전원 9유닛 이하 → 금색 안내');
  let p = await open(b, { viewport: { width: 1440, height: 900 } }, { units: all });
  let T = await todo(p);
  ok(T.some(t => /전원 9유닛 이하 · 더티 지원 없음/.test(t) && /룸메이드 8명 · 가장 많은 분 9유닛/.test(t)), '안내 문구: ' + T.join(' | ').replace(/\n/g, ' '));
  ok(!T.some(t => /더티 배분이 아직/.test(t)), '「더티 배분이 아직」 안 나옴');
  ok(await p.evaluate(() => !!document.querySelector('.hm-todo li.info .hm-i.info')), '금색 점 (info)');
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('.hm-todo li.info b')).color === 'rgb(140, 106, 31)'), '제목 금색');
  ok(!/주의|확인 필요/.test(await p.locator('#hline').innerText()), '머리줄 「모두 정상」 그대로 (안내는 경고 수에 안 셈)');
  ok(/더티 지원 없음/.test(await p.locator('.hb-k').innerText().catch(() => '')), '위 숫자 칸 「정비 보조」도 「더티 지원 없음」');
  ok(p.errs.length === 0, '화면 오류 없음 ' + p.errs.join(' / '));
  for (const w of [1000, 1093, 1288, 1440]) {
    await p.setViewportSize({ width: w, height: 900 }); await sleep(400);
    await p.screenshot({ path: path.join(OUT, '1_더티없음_' + w + 'px.png') });
  }
  await p.locator('.hm-todo').screenshot({ path: path.join(OUT, '2_확인할것_칸.png') });
  await p.context().close();

  console.log('② 10유닛 한 분 → 지금 문구 그대로');
  p = await open(b, { viewport: { width: 1440, height: 900 } }, { units: [9, 10, 9, 8, 9, 7, 9, 8] });
  T = await todo(p);
  ok(T.some(t => /오늘 더티 배분이 아직이에요/.test(t)), '「더티 배분이 아직」 유지');
  ok(!T.some(t => /더티 지원 없음/.test(t)), '안내 안 나옴');
  await p.locator('.hm-todo').screenshot({ path: path.join(OUT, '3_10유닛있음_그대로.png') });
  await p.context().close();

  console.log('③ 기준표에서 9개도 더티 2실로 바꾼 날 → 지금 문구');
  const rule = {}; for (let u = 4; u <= 19; u++) rule[u] = u >= 9 ? 2 : 0;
  p = await open(b, { viewport: { width: 1440, height: 900 } }, { units: all, rule });
  T = await todo(p);
  ok(T.some(t => /더티 배분이 아직/.test(t)), '기준표를 따라감 (9개 = 더티 2 → 배분 필요)');
  await p.context().close();

  console.log('④ 기준표 8개 이하만 0 → 「8유닛 이하」');
  const r8 = {}; for (let u = 4; u <= 19; u++) r8[u] = u >= 9 ? 3 : 0;
  p = await open(b, { viewport: { width: 1440, height: 900 } }, { units: [8, 7, 8, 6] , rule: r8 });
  T = await todo(p);
  ok(T.some(t => /전원 8유닛 이하 · 더티 지원 없음/.test(t)), '문구 숫자도 기준표대로');
  await p.context().close();

  console.log('⑤ 더티 배분 이미 함 → 「더티 배분 확정」 그대로');
  p = await open(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, { units: all, plan: 1 });
  T = await todo(p);
  ok(!T.some(t => /더티 지원 없음|더티 배분이 아직/.test(t)), '확정된 날은 안내도 경고도 없음');
  await p.context().close();

  console.log('⑥ 휴대폰 사진');
  p = await open(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, { units: all });
  await p.screenshot({ path: path.join(OUT, '4_휴대폰.png') });
  await p.context().close();
  await b.close();
  console.log('통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
