// 🖥 따로 열리는 화면 PC 배치 시험 (12/27 2차) — 플로어 키 · 출퇴근 · 야간 보고서 · 습득물 · 퇴실 감지 · 서명. 가짜 store, 실제 Firebase 안 씀
//   노트북 · 큰 모니터: 폭 95% 이상, 가로 넘침 없음, 표가 있는 화면은 한 화면 / 휴대폰 390: 새 배치가 안 걸림 / 다시 그려도 칸 안 스크롤 자리 그대로
// 실행: node test/wide_run.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const BASE = 'https://haeundae-rm.github.io/', HUB = path.join(__dirname, '..'), RM = path.join(HUB, '..', 'rm');
const D = '2026-12-27', at = h => Date.parse(D + 'T' + h + ':00+09:00'), N = i => '메이드' + i;
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
function seed() {
  const M = Array.from({ length: 60 }, (_, i) => N(i)), s = { ['days/' + D]: { maids: M }, 'meta/keys': { from: '2026-12-01', on: true }, 'meta/clock': { on: true, from: '2026-12-01', lock: true, strict: false, outT: '17:30' } };
  M.forEach((m, i) => { const t = at('08:' + String(i).padStart(2, '0'));
    s['days/' + D + '/clock/c' + i] = { maid: m, kind: 'in', set: '', by: '본인', who: '', reason: '', apv: i % 7 > 0, at: t, clientAt: t, uid: 'u' + i };
    if (i < 56) s['days/' + D + '/keys/k' + i] = { floor: 4 + i % 28, maid: m, key: i < 28 ? 'A' : 'B', reason: '', by: '본인', who: '', at: t, clientAt: t, uid: 'u' + i };
    s['lost/' + D + '_' + (501 + i) + '_z'] = { v: 1, date: D, no: '', room: String(501 + i), item: '우산', cat: '잡화', police: false, by: m, src: 'app', n: 0, chk: false, act: '', actDay: '', actBy: '', memo: '', note: '', place: '', clientAt: t }; });
  const R = {}; for (let i = 0; i < 60; i++) R[String(1201 + i)] = { hm: '09:10', at: at('09:10') + i, from: '재실', ap: '1' };
  s['exitw/' + D] = { date: D, at: at('10:20'), rooms: R }; s['exitw/hb'] = { at: at('10:23'), ok: true, n: 480 };
  s['sign_req/q0'] = { kind: 'edu', title: '안전 교육', body: '', day: D, due: '2026-12-31', by: '소장', names: M, part: {}, open: true, at: at('08:00') };
  return s;
}
const PAGES = [['keys/', '플로어 키', 1], ['clock/', '출퇴근', 1], ['lost/', '습득물', 1], ['exitw/', '퇴실 감지', 1], ['sign/', '서명 목록', 1], ['sign/#r/q0', '서명 한 건', 0], ['night/', '야간 보고서', 0]];
(async () => {
  const b = await chromium.launch(), errs = [];
  async function open(u, w, h, user) {
    const c = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h } });
    await c.addInitScript(([s, on]) => { window.__seed = s; window.__live = 1; window.__hubFast = 1; if (on) sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' })); }, [seed(), user !== false]);
    await c.route('**/*', r => { const x = r.request().url(); if (!x.startsWith(BASE)) return r.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...y] = x.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = y.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(HUB, 'test/fake_store.js') : path.join(app === 'rm' ? RM : HUB, f);
      if (!fs.existsSync(file)) return r.fulfill({ status: 404, body: '' });
      const ty = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' }[path.extname(file)] || 'application/json';
      r.fulfill({ status: 200, contentType: ty + (ty === 'image/png' ? '' : '; charset=utf-8'), body: fs.readFileSync(file) }); });
    await c.clock.install({ time: at('10:23') }); const p = await c.newPage(); p.on('pageerror', e => errs.push(u + ' ' + e));
    await p.goto(BASE + 'hub/' + u); await p.clock.runFor(3000); await p.waitForTimeout(250); await p.clock.runFor(1500); return p;
  }
  const M = p => p.evaluate(() => { let l = 1e9, r = 0; document.querySelectorAll('.card').forEach(e => { const q = e.getBoundingClientRect(); if (q.width) { l = Math.min(l, q.left); r = Math.max(r, q.right); } });
    const cut = [...document.querySelectorAll('.card')].filter(e => e.scrollWidth > e.clientWidth + 2).map(e => e.className);
    return { w: (r - l) / innerWidth, over: document.documentElement.scrollWidth - innerWidth, h: document.documentElement.scrollHeight / innerHeight, cut, n: document.querySelectorAll('.card').length }; });
  await Promise.all([[1000, 720], [1093, 720], [1288, 800], [1440, 738], [1920, 950]].map(async ([w, h]) => {
    for (const [u, t, one] of PAGES) { const p = await open(u, w, h), m = await M(p);
      ok(m.n > 1 && m.w > .95 && m.over <= 0 && !m.cut.length && (!one || w < 1440 || m.h <= 1.02), t + ' ' + w + ': 폭 ' + Math.round(m.w * 100) + '% · 높이 ' + m.h.toFixed(2) + (m.cut.length ? ' 넘침 ' + m.cut : ''));
      await p.context().close(); } }));
  { const p = await open('keys/', 390, 844), x = await p.evaluate(() => [getComputedStyle(document.querySelector('#main')).display, getComputedStyle(document.querySelector('.lr')).gridTemplateColumns.split(' ').length, document.documentElement.scrollWidth]);
    ok(x[0] === 'flex' && x[1] === 3 && x[2] <= 390, '휴대폰: 예전 한 줄 배치 그대로 ' + x); await p.context().close(); }
  { const p = await open('lost/', 1440, 738), sc = () => p.evaluate(() => document.querySelector('.l-list .rws').scrollTop);
    await p.evaluate(() => { document.querySelector('.l-list .rws').scrollTop = 400; }); const y = await sc();
    await p.evaluate(() => document.querySelectorAll('.l-list [data-chk]')[20].click()); await p.clock.runFor(800); await p.waitForTimeout(150);
    ok(y > 300 && await sc() === y, '[확인] 눌러 다시 그려도 목록 자리 그대로 ' + y);
    ok(await p.locator('.cal').count() === 1, 'PC: 왼쪽 달력이 펴져 있음'); await p.context().close(); }
  { const p = await open('keys/', 1440, 738); await p.click('[data-ck="4:A:in"]'); await p.clock.runFor(1500); await p.waitForTimeout(200);
    ok(await p.locator('[data-ck="4:A:in"][aria-pressed="true"]').count() === 1, '키 대조 [있음] 눌림');
    await p.click('[data-fix="4"]'); const q = await p.locator('.panel').boundingBox(); ok(q && q.y > 40 && q.y + q.height < 700, '고치기 창이 가운데'); await p.context().close(); }
  { const p = await open('keys/', 1440, 738, false), q = await p.locator('#main .card').boundingBox(); ok(q.width < 480 && Math.abs(q.x + q.width / 2 - 720) < 12, '로그인 칸은 가운데 좁게'); await p.context().close(); }
  ok(!errs.length, '오류 없음 ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log('결과: ' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
