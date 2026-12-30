// 📭 허브 첫 화면 「알림을 못 받는 휴대폰」 (2026-12-30) — node test/push_miss_run.js  (가명 · 만든 자료)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = '/tmp/push_miss'; fs.mkdirSync(OUT, { recursive: true });
let fail = 0; const ok = (c, l) => { if (!c) fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const D = '2026-12-30', now = Date.parse(D + 'T14:00:00+09:00');
const seed = miss => Object.assign({ 'meta/relay': { ok: true, at: now }, 'sup_meta/relay': { ok: true, at: now }, 'uploads/latest': { date: D, state: 'done', doneAt: now, who: '소장', rooms: 2, maids: 2 },
  ['days/' + D]: { maids: ['김하나', '이두리'] }, ['uploads/rep_' + D]: { rooms: [{ room: '905', name: '김하나' }, { room: '906', name: '이두리' }] } }, miss);
const M = (name, miss, day = 0) => ({ name, miss, at: now - day * 864e5 - 60e3, ua: '', ver: '' });
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const open = async (miss, w) => {
    const c = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: 800 }, deviceScaleFactor: 2 });
    await c.addInitScript(s => { window.__seed = s; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'admin@example.com' })); }, seed(miss));
    await c.route('**/*', r => {
      const u = r.request().url(); if (!u.startsWith(BASE)) return r.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...x] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = x.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' });
      return r.fulfill({ status: 200, contentType: ({ '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css' }[path.extname(file)] || 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
    });
    await c.clock.install({ time: now }); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
    await p.goto(BASE + 'hub/'); await p.clock.runFor(4000); await p.waitForSelector('.hb7-hero .meta', { timeout: 15000 }); await p.clock.runFor(2000); return p;
  };
  const txt = p => p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  for (const w of [1000, 1093, 1288, 1440]) {
    const p = await open({ 'push_miss/a': M('김하나', 3), 'push_miss/b': M('이두리', 2), 'push_miss/c': M('박세라', 1), 'push_miss/d': M('최네모', 5, 4), 'dreq_miss/a': M('정보조', 2), 'dreq_miss/b': M('한보조', 1) }, w), t = await txt(p);
    ok(/알림을 못 받는 휴대폰 2명/.test(t) && /김하나, 이두리/.test(t) && !/박세라|최네모/.test(t), w + 'px: 2번 이상 · 사흘 안 두 분만');
    ok(/더티 요청 알림을 못 받는 정비보조 1명 정보조/.test(t) && !/한보조/.test(t), w + 'px: 정비보조도 따로');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && !p.errs.length, w + 'px: 가로 넘침 · 오류 없음 ' + p.errs.join());
    await p.screenshot({ path: OUT + '/' + w + '.png' }); await p.context().close();
  }
  const p = await open({ 'push_miss/c': M('박세라', 1) }, 1288); ok(!/알림을 못 받는/.test(await txt(p)), '없으면 안 보임');
  await b.close(); console.log(fail ? '❌ 실패 ' + fail : '✅ 모두 통과'); process.exit(fail ? 1 : 0);
})();
