// 🗂 배정 탭만 늦은 중계 오류 (12/15) — 허브 첫 화면 「지금 확인할 것」
// 실행: node test/sheet_only_run.js [사진폴더]   (hub · rm · dirty 저장소가 나란히 있어야 함, test/run.js 와 같음) · 이름은 모두 예시
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm'), dirty: process.env.DIRTY || path.resolve(__dirname, '../../dirty') };
const BASE = 'https://haeundae-rm.github.io/', OUT = process.argv[2] || path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const DAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), now = Date.now();
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NM = ['김하늘', '이바다', '박구름', '최별빛', '정노을', '한파도', '윤모래', '조햇살'];
// 12/15 「배정표 반영 실패 — 드라이브에는 저장했지만 배정 탭 반영 확인이 안 됐어요」: 휴대폰 배정이 다 들어갔으면 금색 안내 한 줄로
const MSG = '드라이브에는 저장했지만 배정 탭 반영 확인이 안 됐어요: 다른 저장 중이라 다음에 반영';
function seed(o) {
  const s = {};
  s['meta/relay'] = o.relayOk ? { ok: true, at: now - 60000 } : { ok: false, at: now - 60000, err: '정비보고서 올림 → 배정: 정비보고서 반영: ' + MSG };
  s['sup_meta/relay'] = { ok: true, at: now - 60000 };
  s['uploads/latest'] = { date: DAY, state: 'error', msg: o.msg || MSG, at: now - 300000, doneAt: now - 200000, who: '하우스키퍼', rooms: 6, units: 6, maids: 2 };
  (o.plans || []).forEach((n, i) => { s['days/' + DAY + '/plans/' + NM[i]] = { rooms: Array.from({ length: n }, (_, k) => ({ room: String(1001 + i * 10 + k) })) }; });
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
  const b = await chromium.launch(), vp = { viewport: { width: 1440, height: 900 } };
  console.log('① 휴대폰 배정 다 들어감 (2명 · 6실) → 금색 안내 · 빨간 줄 없음');
  let p = await open(b, vp, { plans: [3, 3] }), T = (await todo(p)).map(t => t.replace(/\n/g, ' '));
  ok(T.some(t => /메이드 휴대폰 배정 정상 · 시트 배정 탭만 늦어요/.test(t) && /휴대폰 2명 · 6실/.test(t)), '안내: ' + T.join(' | '));
  ok(!T.some(t => /배정표 반영 실패|시트 중계 오류/.test(t)), '빨간 「반영 실패」 · 「중계 오류」 없음');
  ok(p.errs.length === 0, '화면 오류 없음 ' + p.errs.join(' / '));
  await p.screenshot({ path: path.join(OUT, 'sheet_only_ok.png') }); await p.context().close();
  console.log('② 휴대폰 배정이 모자람 (1명 · 3실) → 그대로 빨간 줄');
  p = await open(b, vp, { plans: [3] }); T = (await todo(p)).map(t => t.replace(/\n/g, ' '));
  ok(T.some(t => /오늘 배정표 반영 실패/.test(t)), '「반영 실패」 그대로');
  ok(T.some(t => /정비 레포트 시트 중계 오류/.test(t)), '「중계 오류」 그대로'); await p.context().close();
  console.log('③ 다른 오류 문구 → 그대로 빨간 줄');
  p = await open(b, vp, { plans: [3, 3], msg: 'CSV 를 읽지 못했어요' }); T = (await todo(p)).map(t => t.replace(/\n/g, ' '));
  ok(T.some(t => /오늘 배정표 반영 실패/.test(t)), '「반영 실패」 그대로'); await p.context().close();
  await b.close();
  console.log('\n' + pass + ' 통과 · ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
