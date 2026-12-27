// 허브 안쪽 화면 노트북 · PC 배치 (2026-12-27): 좌우 넓게 · 한 화면 · 휴대폰은 예전 한 줄 그대로 — node test/sec_wide_run.js  (가명 · 만든 자료)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = '/tmp/sec_wide'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const D = '2026-12-27', at = h => Date.parse(D + 'T' + h + ':00+09:00');
const rooms = Array.from({ length: 367 }, (_, i) => ({ room: String((4 + i % 28) * 100 + 5 + Math.floor(i / 28)), name: '메이드' + i % 40 }));
function seed(many) {
  const s = { 'meta/relay': { ok: true, at: at('10:22') }, 'sup_meta/relay': { ok: true, at: at('10:20') }, 'meta/rsync_srv': { mode: 'live', runMode: 'live', state: 'ok', at: at('10:23') },
    'uploads/latest': { date: D, state: 'done', doneAt: at('08:20'), who: '소장', rooms: 367, maids: 40 }, ['days/' + D]: { maids: Array.from({ length: 40 }, (_, i) => '메이드' + i) },
    ['uploads/rep_' + D]: { rooms }, ['sup/' + D]: { plan: [{ d: D, w: '정비보조A', m: '메이드1', n: 10, r: '405' }] }, ['errors/e1']: { day: D, name: '메이드1' } };
  [1, 2, 3].forEach(i => { s['lost/x' + i] = { date: D, room: '50' + i, item: '우산', chk: false, at: at('09:4' + i) }; });
  rooms.slice(0, 27).forEach((x, i) => { s['days/' + D + '/recs/r' + i] = { room: x.room, maid: x.name, status: many && i < 4 ? '이상' : '완료', issues: many && i < 4 ? ['욕실'] : [], memo: '', at: at('09:10') + i * 15e4 }; });
  for (let i = 0; i < 14; i++) s['notices/hub-' + i] = { src: 'hub', title: '시험 공지 ' + i, body: '', from: '2026-12-01', to: '2026-12-31' };
  if (many) { s['meta/relay'].at = s['sup_meta/relay'].at = s['meta/rsync_srv'].at = at('09:50'); s['leave_apps/a'] = { status: '대기', deleted: false }; }
  return s;
}
(async () => {
  const b = await chromium.launch();
  const open = async (w, h, many) => {
    const c = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h } });
    await c.addInitScript(s => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' })); }, seed(many));
    await c.route('**/*', route => {
      const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...x] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = x.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
    });
    await c.clock.install({ time: at('10:23') });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); await p.goto(BASE + 'hub/'); await p.clock.runFor(4000); await p.waitForSelector('.hb7-hero', { timeout: 15000 }); await p.clock.runFor(2000); return p;
  };
  const go = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.clock.runFor(2500); };
  const look = p => p.evaluate(() => {
    const m = document.querySelector('#main'), c = Array.from(document.querySelectorAll('.sg .card,.sg .hm-tile')).map(e => e.getBoundingClientRect());
    const over = Array.from(document.querySelectorAll('.sg .lk,.sg .hm-tile,.sg .go')).filter(e => e.scrollHeight > e.clientHeight + 1 || Array.from(e.querySelectorAll('.note,b,small')).some(x => x.getBoundingClientRect().bottom > e.getBoundingClientRect().bottom + 1)).length;
    return { sw: document.body.classList.contains('sw'), left: Math.round(Math.min(...c.map(r => r.left))), right: Math.round(innerWidth - Math.max(...c.map(r => r.right))), tall: document.documentElement.scrollHeight - innerHeight, wide: document.documentElement.scrollWidth - innerWidth, over };
  });
  console.log('① 노트북 · PC: 좌우 여백 작고 한 화면, 글자가 칸 밖으로 안 나감');
  for (const [w, h] of [[1000, 720], [1093, 720], [1288, 720], [1440, 738], [1920, 950]]) {
    const p = await open(w, h);
    for (const s of ['#field', '#work/now', '#work/up', '#work/dirty', '#hk', '#cs', '#quality']) {
      await go(p, s); if (s === '#work/dirty') { await p.waitForTimeout(300); await p.clock.runFor(1500); } const r = await look(p);
      ok(r.sw && r.left <= 40 && r.right <= 40 && r.tall < 2 && r.wide < 1 && !r.over, w + ' ' + s + ' ' + JSON.stringify(r));
    }
    await go(p, ''); ok(await p.evaluate(() => !document.body.classList.contains('sw') && !/\bs-/.test(document.body.className)), w + ' 첫 화면으로 오면 안쪽 배치가 풀림');
    ok(!p.errs.length, '오류 없음 ' + p.errs.join()); await p.context().close();
  }
  console.log('② 휴대폰 · 좁은 창: 새 배치 안 탐');
  for (const [w, h] of [[390, 844], [820, 1100], [999, 720]]) {
    const p = await open(w, h);
    for (const s of ['#field', '#work/now', '#hk']) { await go(p, s); const r = await look(p); const one = await p.evaluate(() => getComputedStyle(document.querySelector('.sg')).display); ok(!r.sw && one === 'block' && r.wide < 1, w + ' ' + s); }
    await p.context().close();
  }
  console.log('③ 누르기 · 공지 칸');
  const p = await open(1440, 738); await go(p, '#field');
  await p.evaluate(() => { document.querySelector('#ntcard .nt-list').scrollTop = 200; location.hash = '#field'; });
  await p.click('.sg .card.lk:has([data-rm="set"]) .st', { force: true, position: { x: 5, y: 5 } }); await p.clock.runFor(500);
  ok(await p.evaluate(() => !!document.getElementById('rmp')), '칸 아무 데나 눌러도 「정비 레포트 관리」가 열림');
  await p.evaluate(() => document.querySelector('[data-rmclose]').click()); await p.clock.runFor(2500); await p.waitForTimeout(200); await p.clock.runFor(1000);
  ok(await p.evaluate(() => !document.getElementById('rmp') && document.querySelector('#ntcard .nt-list').scrollTop === 200), '닫고 다시 그려도 공지 목록 내려 본 자리 그대로');
  await p.click('[data-nt="new"]'); await p.clock.runFor(500);
  const f = await p.evaluate(() => { const c = document.getElementById('ntcard'), b = c.querySelector('[data-nt="save"]'); b.scrollIntoView(); const r = b.getBoundingClientRect(), k = c.getBoundingClientRect(); return { can: r.bottom <= k.bottom + 1 && r.top >= k.top, tall: document.documentElement.scrollHeight - innerHeight }; });
  ok(f.can && f.tall < 2, '새 공지 쓰기: 칸 안에서 내려 「공지 올리기」까지 보임 ' + JSON.stringify(f));
  await go(p, '#quality'); await p.click('.sg .card.lk:nth-child(2) .note', { force: true, position: { x: 5, y: 5 } }); await p.clock.runFor(800); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !!document.getElementById('vp')), 'VOC 칸을 누르면 열림');
  ok(!p.errs.length, '오류 없음 ' + p.errs.join());
  await b.close(); console.log('\n' + pass + ' 통과 · ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
