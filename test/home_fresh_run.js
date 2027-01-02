// 허브 첫 화면 저절로 새로 읽기 · 저녁 내일 미리보기 · 이상 보고 호수 (2026-12-24) — node test/home_fresh_run.js  (가명 · 만든 자료, 시계 흉내)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = '/tmp/home_fresh'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const D = '2026-12-24', T = '2026-12-25', at = (d, h) => Date.parse(d + 'T' + h + ':00+09:00');
const rooms = Array.from({ length: 60 }, (_, i) => ({ room: String((4 + i % 28) * 100 + 5 + Math.floor(i / 28)), name: '메이드' + i % 12 }));
function seed(left, iss) {
  const s = { 'meta/relay': { ok: true, at: at(D, '23:59') }, 'sup_meta/relay': { ok: true, at: at(D, '23:59') }, ['uploads/latest']: { date: D, state: 'done', doneAt: at(D, '08:20'), who: '소장', rooms: 60, maids: 12 },
    ['days/' + D]: { maids: Array.from({ length: 12 }, (_, i) => '메이드' + i) }, ['uploads/rep_' + D]: { rooms }, ['sup/' + D]: { plan: [{ d: D, w: '정비보조A', m: '메이드1', n: 10, r: '405' }] },
    ['rmsched_hk/' + T]: { date: T, rm: Array.from({ length: 14 }, (_, i) => ({ n: '메이드' + i, u: i < 4 ? 11 : 9 })), sum: { jb: 134, ppl: 14, per: 9.6 } } };
  rooms.slice(0, 60 - left).forEach((x, i) => { s['days/' + D + '/recs/r' + i] = { room: x.room, maid: x.name, status: i < iss ? '이상' : '완료', issues: i < iss ? [['욕실'], ['TV', '기타'], [], ['침구']][i % 4] : [], memo: i < iss ? ['배수구 물이 늦게 내려가요', '리모컨 안 됨', '', '이불 얼룩'][i % 4] : '', at: at(D, '09:30') + i * 7 * 6e4 }; });
  return s;
}
(async () => {
  const b = await chromium.launch();
  const open = async (h, left, iss, vp) => {
    const c = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul' }, vp || { viewport: { width: 1288, height: 900 } }));
    await c.addInitScript(s => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' })); }, seed(left, iss));
    await c.route('**/*', route => {
      const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...x] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = x.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
    });
    await c.clock.install({ time: at(D, h) });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); await p.goto(BASE + 'hub/'); await p.clock.runFor(4000); await p.waitForSelector('.hb7-hero .dn', { timeout: 15000 }); await p.clock.runFor(2000); return p;
  };
  const hero = p => p.evaluate(() => { const m = document.querySelector('.hb7-hero .meta'); return ((m && m.dataset.tl) || '') + ' | ' + (document.querySelector('.hb7-hero').innerText + ' ' + document.querySelector('.hb7-k').innerText).replace(/\s+/g, ' '); });
  const lost = p => p.evaluate(() => (x => x ? x[1] : '0')(/습득물 확인 안 함 (\d+)건/.exec((document.querySelector('.hm-todo') || document.body).innerText)));
  const tick = async (p, m) => { await p.clock.runFor(m * 60e3); await p.clock.runFor(1500); };
  console.log('① 저절로 새로 읽기');
  let p = await open('14:00', 10, 0);
  await p.evaluate(o => { window.__seed['lost/x'] = { date: o, room: '905', item: '우산', chk: false, at: Date.now() }; }, D);
  await tick(p, 5); ok(/^0/.test(await lost(p)), '5분: 아직 (읽기 아끼기)');
  await tick(p, 6); ok(/^1/.test(await lost(p)), '10분 지나면 새 습득물이 저절로 보임');
  await p.evaluate(o => { window.__seed['lost/y'] = { date: o, room: '906', item: '모자', chk: false, at: Date.now() }; }, D);
  await p.evaluate(() => { location.hash = '#people'; }); await tick(p, 1); const r0 = await p.evaluate(() => window.__reads); await tick(p, 15);
  ok(await p.evaluate(() => window.__reads) === r0, '안쪽 화면을 보는 동안은 안 읽음 (쓰던 글 보호)');
  ok(!p.errs.length, '오류 없음 ' + p.errs.join()); await p.context().close();
  p = await open('23:50', 0, 0); ok(/내일 12\/25/.test(await hero(p)), '23:50 내일 = 12/25');
  await p.evaluate(o => { window.__seed['uploads/rep_' + o] = { rooms: [{ room: '905', name: '메이드1' }, { room: '906', name: '메이드2' }] }; }, T);
  await tick(p, 12); ok(/0\s*\/\s*2/.test(await hero(p)) && !/내일/.test(await hero(p)), '자정 지나면 새 날 숫자로 (' + await hero(p) + ')'); await p.context().close();
  p = await open('14:00', 10, 0); const c0 = await p.evaluate(() => window.__reads); await tick(p, 11); const c1 = await p.evaluate(() => window.__reads) - c0;
  ok(c1 > 5 && c1 < 45, '저절로 새로 읽기 한 번 = 읽기 ' + c1 + '건 (완료 기록은 실시간으로 받으니 다시 안 읽음)');
  await p.evaluate(o => { window.__seed['days/' + o + '/recs/new'] = { room: '2606', maid: '메이드1', status: '완료', issues: [], memo: '', at: Date.now() }; window.__fsFire && window.__fsFire(); }, D); await tick(p, 12);
  ok(/51\s*\/\s*60/.test(await hero(p)), '새 완료는 그대로 바로 반영 (' + await hero(p) + ')'); await p.context().close();
  console.log('② 저녁 내일 미리보기');
  p = await open('17:50', 2, 0); ok(/남은 객실 2 ?실/.test(await hero(p)) && !/내일 12/.test(await hero(p)), '17:50 2실 남음 → 남은 객실 · 완료 예상'); 
  await tick(p, 21); ok(/내일 12\/25 \(금\) · 오늘 2실 남음/.test(await hero(p)) && /134 정비 14 출근/.test(await hero(p)), '18시 지나면 저절로 내일 (' + await hero(p) + ')');
  await p.evaluate(o => { delete window.__seed['rmsched_hk/' + o]; }, T); await tick(p, 11); ok(/남은 객실 2 ?실/.test(await hero(p)), '내일 인계가 없으면 남은 객실 그대로'); await p.context().close();
  console.log('③ 이상 보고 호수 · 내용');
  p = await open('15:00', 10, 1); let t = (await p.innerText('.hm-todo')).replace(/\s+/g, ' '); ok(/이상 보고 1실 · 405호/.test(t) && /욕실 · 배수구 물이 늦게 내려가요/.test(t), '1실: ' + t);
  await p.context().close();
  p = await open('19:30', 2, 5); t = (await p.innerText('.hm-todo')).replace(/\s+/g, ' '); ok(/이상 보고 5실/.test(t) && /외 2실/.test(t), '5실: ' + t);
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await p.clock.runFor(500);
    ok(await p.evaluate(() => { const l = document.querySelector('.hb7-hero').getBoundingClientRect(); return [...document.querySelectorAll('.hb7-hero .meta span')].every(x => x.getBoundingClientRect().right <= document.querySelector('.fl-c').getBoundingClientRect().left + 2 && x.getBoundingClientRect().bottom <= l.bottom) && document.documentElement.scrollWidth <= innerWidth; }), w + 'px 안 넘침'); await p.screenshot({ path: OUT + '/' + w + '.png' }); }
  await p.click('.hm-todo [data-go="work/now"]'); await p.clock.runFor(500); t = (await p.innerText('#main')).replace(/\s+/g, ' ');
  ok(/이상 보고 5실 메이드가 적은 내용/.test(t) && /내용 없음/.test(t) && (t.match(/메이드\d+ · \d+:\d\d/g) || []).length === 5, '누르면 5실 모두 · 메이드 · 시각'); await p.screenshot({ path: OUT + '/list.png' });
  ok(!p.errs.length, '오류 없음 ' + p.errs.join()); await p.context().close();
  p = await open('19:30', 2, 5, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); await p.screenshot({ path: OUT + '/phone.png' });
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '휴대폰 안 넘침'); await p.context().close();
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
