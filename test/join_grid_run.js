// 🙋 보낸 뒤 격자에서 방을 받은 분이 메이드 앱 명단에 들어가는지 (2026-12-30) — node test/join_grid_run.js (가명)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); }; const sleep = ms => new Promise(r => setTimeout(r, ms));
const DAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), rooms = []; for (let s = 1; s <= 17; s++) rooms.push(String(1200 + s));
const r = Object.fromEntries(rooms.map(k => [k, ['1', '', '', '', 0, 0]])); r['1201'][1] = '가람'; r['1202'][1] = '나래'; r['1203'][1] = '오타람';
const seed = sent => ({ ['jbr/' + DAY]: { date: DAY, src: 'app', rooms, r, xl: {}, cards: [{ n: '가람', u: 9 }, { n: '나래', u: 9 }, { n: '다솜', u: 9 }], groups: [], roster: ['가람', '나래', '다솜'], asg: sent ? { sentAt: 1 } : {}, at: 1 },
  ['days/' + DAY]: { maids: ['가람'] }, ['days/' + DAY + '/plans/가람']: { rooms: [{ room: '1201', tags: [] }] }, 'meta/rsync_srv': { day: DAY, hash: 'h', planned: 'h', mode: 'live' } });
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const sent of [true, false]) {
    const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, seed(sent));
    await ctx.route('**/*', route => { const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...q] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = q.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
      return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) }); });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
    const doc = k => p.evaluate(k => JSON.parse(JSON.stringify(window.__seed[k] || null)), k);
    await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 15000 }); await sleep(7500);
    if (sent) {
      ok((await doc('days/' + DAY)).maids.join() === '가람,나래', '창을 열면: 격자에만 있던 나래 → 메이드 앱 명단에 (오타 이름은 안 들어감)');
      ok(((await doc('days/' + DAY + '/plans/나래')) || {}).rooms.length === 0 && (await doc('days/' + DAY + '/plans/가람')).rooms.length === 1, '나래 빈 방 목록 생김 · 가람은 그대로');
      ok((await doc('meta/rsync_srv')).planned === '', '서버 연동이 한 번 더 계산하도록 표시');
      await p.evaluate(D => { window.JBR.sv.rooms(D, { 1204: { b: ['1', '', '', '', 0, 0], a: ['1', '다솜', '', '', 0, 0] } }); }, DAY); await sleep(4500);
      ok((await doc('days/' + DAY)).maids.join() === '가람,나래,다솜' && !!(await doc('days/' + DAY + '/plans/다솜')), '카드는 있고 방이 없던 다솜에게 방을 주면 → 3초 뒤 명단에');
    } else ok((await doc('days/' + DAY)).maids.join() === '가람', '아직 안 보낸 날은 안 건드림');
    ok(!errs.length, '오류 없음 ' + errs.slice(0, 2).join(' | ')); await ctx.close();
  }
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
