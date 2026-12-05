// 🕛 자정 넘김 시험 (2026-12-05) — node test/midnight_run.js : 화면을 켜 둔 채 0시가 지나면 오늘 · 🌙 초안 · 앞날이 새 날로 (해 넘김 포함)
// (아래 준비는 y2027_run.js 와 같음) — node test/y2027_run.js (가명 · 만든 자료)
//   12/31 밤 · 1/2 밤으로 시계를 맞추고: 정비보고서 달 · 날짜 · 🌙 초안(다음 해 1/1) · 앞날 미리 표기 · 자동 배정 날짜 · 기간 작업 메시지 · 습득물 달 단추
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const add = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const MAIDS = ['가람', '나래', '다솜', '라온'];
function seed(TODAY) {
  const s = { 'meta/rsync': { on: true, at: 0 } };
  [-2, -1].forEach(k => { const d = add(TODAY, k); s['jbr/' + d] = { date: d, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => [r, ['1', '가람', '', '', 1, 0]])), xl: {}, cards: [], groups: [], roster: MAIDS, at: 0 }; });
  s['jbr/' + TODAY] = { date: TODAY, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => [r, ['1', '나래', '', '', 0, 0]])), xl: {}, cards: [], groups: [], roster: MAIDS, at: 0 };
  s['rmsched_hk/' + add(TODAY, 1)] = { date: add(TODAY, 1), rm: MAIDS.map(n => ({ n, u: 9 })), all: MAIDS.map(n => ({ n, d: '', out: false })), mon: add(TODAY, 1), sum: {}, note: '', helpers: [] };
  const L = (date, room, item) => { s['lost/' + date + '_' + room + '_t'] = { v: 1, date, no: '', room, item, cat: '기타', police: false, place: '', note: '', by: '', src: 'hub', n: 0, chk: true, act: '', actDay: '', actBy: '', memo: '', clientAt: Date.parse(date + 'T10:00:00+09:00') }; };
  L('2026-10-05', '1201', '우산'); L('2026-11-20', '1305', '충전기'); L('2026-12-31', '2201', '모자'); if (TODAY >= '2027-01-01') L('2027-01-01', '803', '장갑');
  return s;
}
async function open(browser, TODAY, url) {
  const ctx = await browser.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1500, height: 950 } });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, seed(TODAY));
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  await ctx.clock.install({ time: Date.parse(TODAY + 'T23:58:00+09:00') });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('dialog', x => x.accept());
  await p.goto(BASE + url);
  return p;
}
const GO = async (p, ds) => { await p.evaluate(ds => { if (!document.querySelector('#days [data-d="' + ds + '"]')) { document.querySelector('[data-mtog]').click(); document.querySelector('[data-mon="' + ds.slice(0, 7) + '"]').click(); } document.querySelector('#days [data-d="' + ds + '"]').click(); }, ds); await sleep(200); };
(async () => {
  const b = await chromium.launch();
  for (const TODAY of ['2026-12-05', '2026-12-31']) {
    const T1 = add(TODAY, 1), T2 = add(TODAY, 2);
    console.log('■ ' + TODAY + ' 23:58 에 켜 둔 화면');
    const p = await open(b, TODAY, 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(300);
    ok(await p.getAttribute('#days button.today', 'data-d') === TODAY, '처음 오늘 = ' + TODAY);
    ok(!!(await p.$('[data-jnew="' + T1 + '"]')), '🌙 ' + T1 + ' 초안 단추');
    await p.click('[data-jnew="' + T1 + '"]'); await sleep(400); await GO(p, TODAY);   // 밤에 내일 초안을 만들어 두고 오늘을 보던 중
    ok(!(await p.$('[data-jnew="' + T2 + '"]')), '자정 전엔 🌙 ' + T2 + ' 단추 없음');
    await p.evaluate(() => { window.__mark = 1; }); await p.clock.runFor(6 * 60e3); await sleep(800);   // 0시 3분 · 5분 동안 안 만짐
    if (TODAY.slice(0, 7) !== T1.slice(0, 7)) { await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(500); ok(await p.evaluate(() => !window.__mark), '달이 바뀌어 안 만지는 순간 새로 고침'); }
    ok(await p.evaluate(() => window.JBR.today()) === T1, '0시 지나면 오늘 = ' + T1);
    if (TODAY.slice(0, 7) !== T1.slice(0, 7)) {   // 시험 저장소는 새로 고치면 처음 자료로 돌아가 1/1 초안이 사라짐 → 1/1 초안 단추가 다시 보이는지만
      ok(!!(await p.$('[data-jnew="' + T1 + '"]')), '새로 고친 뒤 🌙 ' + T1 + ' 초안 단추 (아직 없는 오늘)');
    } else {
      ok(await p.getAttribute('#days button.today', 'data-d') === T1, '날짜 줄 오늘 표시 = ' + T1);
      ok(await p.getAttribute('#days button.on', 'data-d') === T1, '안 만지고 있었으면 보는 날도 ' + T1 + ' 로');
      ok(!(await p.$('[data-jnew]')), '0시~9시는 🌙 초안 단추 없음 (새 오늘 ' + T1 + ' 초안이 이미 있음 — 원래 규칙)');
      await p.clock.runFor(9 * 3600e3); await sleep(500);
      ok(!!(await p.$('[data-jnew="' + T2 + '"]')), '아침 9시 넘으면 🌙 ' + T2 + ' 초안 단추');
    }
    ok(!p.errs.length, '오류 없음 ' + p.errs.join(' | '));
    await p.close();
    if (TODAY.slice(0, 7) !== T1.slice(0, 7)) continue;
    console.log('■ ' + TODAY + ' 23:58 · 일하는 중이면 보던 날 그대로');
    const q = await open(b, TODAY, 'hub/jbr/'); await q.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(300);
    await q.click('[data-jnew="' + T1 + '"]'); await sleep(400); await GO(q, TODAY);
    await q.clock.runFor(150e3); await q.mouse.click(5, 700); await q.clock.runFor(60e3); await sleep(400);
    ok(await q.evaluate(() => window.JBR.today()) === T1 && await q.getAttribute('#days button.on', 'data-d') === TODAY, '오늘은 ' + T1 + ' · 보던 ' + TODAY + ' 는 그대로');
    ok(!q.errs.length, '오류 없음 ' + q.errs.join(' | '));
    await q.close();
  }
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
