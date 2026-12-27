// 🖥 PC 배치 3차 시험 (12/27) — 인사 · 결산 안쪽 · 연차 · 면담 · 문서 양식 · 인스펙션 · 캐셔 휴무 · 층별 담당표 · 수불서. 가짜 store, 실제 Firebase 안 씀
//   밝은 머리띠 · 뒤로 단추 글자, 폭 95% 이상, 가로 넘침 없음, 한 화면 / 다시 그려도 칸 안 스크롤 자리 그대로 / 휴대폰은 예전 배치
// 실행: node test/wide3_run.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const BASE = 'https://haeundae-rm.github.io/', HUB = path.join(__dirname, '..'), RM = path.join(HUB, '..', 'rm');
const D = '2026-12-27', at = h => Date.parse(D + 'T' + h + ':00+09:00'), N = i => '메이드' + i;
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
function seed() {
  const s = {}, M = Array.from({ length: 40 }, (_, i) => N(i));
  M.forEach((m, i) => { s['staff/s' + i] = { name: m, dept: '룸메이드', hired: '2020-01-' + String(i % 28 + 1).padStart(2, '0'), left: '', state: '재직' };
    s['leave_people/p' + i] = { name: m, hire: '2020-01-' + String(i % 28 + 1).padStart(2, '0'), target: true, pre: false, alias: [] };
    if (i < 24) s['close_items/c' + i] = { kind: 'once', start: '2026-12', st: {}, del: false, at: 1000 + i, docs: [], memo: '', amount: 10000, dept: '룸메이드', name: m, type: '인센티브', text: '키즈방 인센티브' }; });
  return s;
}
// [주소, 이름, 뒤로 단추 글자(허브 안쪽 화면은 '')]
const PAGES = [['#people', '인사', ''], ['#close/notes', '결산 특이사항', ''], ['#close/sup', '정비보조 근태', ''], ['#close/hand', '사우나 · 미화 근태', ''], ['leave/', '연차', '처음으로'], ['talk/', '면담', null], ['forms/', '문서 양식', '현장 관리'], ['insp/', '인스펙션', '처음으로'], ['misched/cashier.html', '캐셔 휴무', '미화/사우나'], ['floors/', '층별 담당표', '처음으로'], ['subul/', '수불서', '처음으로']];
const FULL = ['#people', '#close/notes', '#close/hand', 'leave/', 'talk/', 'misched/cashier.html'], ONE = ['#people', '#close/notes', '#close/hand', 'leave/', 'talk/'];
(async () => {
  const b = await chromium.launch(), errs = [];
  async function open(u, w, h, user) {
    const c = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h } });
    await c.addInitScript(([s, on]) => { window.__seed = s; window.__live = 1; window.__hubFast = 1; ['hub_pin_ok', 'hub_pin_ok_close'].forEach(k => sessionStorage.setItem(k, '9999999999999')); if (on) sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' })); }, [seed(), user !== false]);
    await c.route('**/*', r => { const x = r.request().url(); if (!x.startsWith(BASE)) return r.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...y] = x.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = y.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(HUB, 'test/fake_store.js') : path.join(app === 'rm' ? RM : HUB, f);
      if (!fs.existsSync(file)) return r.fulfill({ status: 404, body: '' });
      const ty = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' }[path.extname(file)] || 'application/json';
      r.fulfill({ status: 200, contentType: ty + (ty === 'image/png' ? '' : '; charset=utf-8'), body: fs.readFileSync(file) }); });
    await c.clock.install({ time: at('10:23') }); const p = await c.newPage(); p.on('pageerror', e => errs.push(u + ' ' + e));
    await p.goto(BASE + 'hub/' + u); await p.clock.runFor(3000); await p.waitForTimeout(250); await p.clock.runFor(1500); return p;
  }
  const M = p => p.evaluate(() => { let l = 1e9, r = 0; document.querySelectorAll('main .card, main .tw, main .kpi').forEach(e => { const q = e.getBoundingClientRect(); if (q.width) { l = Math.min(l, q.left); r = Math.max(r, q.right); } });
    const t = document.querySelector('.top'), w = document.querySelector('.top [data-w]'), c = getComputedStyle(t).backgroundColor.match(/[\d.]+/g).map(Number);
    return { w: (r - l) / innerWidth, over: document.documentElement.scrollWidth - innerWidth, h: document.documentElement.scrollHeight / innerHeight, dark: c[0] + c[1] + c[2] < 300 && (c[3] === undefined || c[3] > .5), back: w && getComputedStyle(w, ':after').content.replace(/"/g, '') }; });
  await Promise.all([[1000, 720], [1093, 720], [1288, 800], [1440, 738], [1920, 950]].map(async ([w, h]) => {
    for (const [u, t, bk] of PAGES) { const p = await open(u, w, h), m = await M(p);
      ok(!m.dark && m.over <= 0 && (!bk || m.back === bk) && (!FULL.includes(u) || m.w > .95) && (!ONE.includes(u) || w < 1288 || m.h <= 1.02), t + ' ' + w + ': 밝은 띠 · 폭 ' + Math.round(m.w * 100) + '% · 높이 ' + m.h.toFixed(2) + (bk ? ' · ‹ ' + m.back : ''));
      await p.context().close(); } }));
  { const p = await open('#close/notes', 1440, 738), y = () => p.evaluate(() => document.querySelector('.cs-b').scrollTop);
    await p.evaluate(() => { document.querySelector('.cs-b').scrollTop = 300; }); const y0 = await y();
    await p.evaluate(() => document.querySelector('[data-cs="filter"][data-v="open"]').click()); await p.clock.runFor(300);
    ok(y0 > 100 && (await y()) === y0, '결산 특이사항: 다시 그려도 목록 자리 그대로 ' + y0);
    const x = await p.evaluate(() => { const a = document.querySelector('.cs-a').getBoundingClientRect(), b = document.querySelector('.cs-b').getBoundingClientRect(), c = document.querySelector('.cs-c').getBoundingClientRect(); return b.left > a.right && c.top >= a.bottom && c.right <= b.left; });
    ok(x, '결산 특이사항: 왼쪽 숫자 · 입퇴사, 오른쪽 목록'); await p.context().close(); }
  { const p = await open('leave/', 1440, 738);   // 안쪽을 눌러도 탭이 바뀌면 안 됨 (main 에 data-tab 을 쓰면 생기던 일)
    await p.click('#tabs [data-tab=print]'); await p.click('main .card h2'); await p.clock.runFor(200);
    ok(await p.evaluate(() => document.querySelector('#tabs [aria-pressed=true]').dataset.tab === 'print' && document.querySelector('main').dataset.pg === 'print'), '연차: 탭마다 배치, 안쪽을 눌러도 탭 그대로'); await p.context().close(); }
  for (const [u, t] of PAGES) { const p = await open(u, 390, 844), x = await p.evaluate(() => [document.documentElement.scrollWidth, document.body.classList.contains('sw'), [...document.querySelectorAll('.cs-w')].every(e => getComputedStyle(e).display === 'contents'), document.querySelector('.top [data-w]') ? getComputedStyle(document.querySelector('.top [data-w]'), ':after').content : 'none']);
    ok(x[0] <= 390 && !x[1] && x[2] && x[3] === 'none', '휴대폰 ' + t + ': 예전 배치 ' + x); await p.context().close(); }
  ok(!errs.length, '오류 없음 ' + errs.slice(0, 3)); await b.close();
  console.log('결과: ' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
