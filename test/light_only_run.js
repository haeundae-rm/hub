// 휴대폰이 다크 모드(브라우저의 자동 어둡게)여도 허브 모든 화면이 밝게 나오는지 (2027-01-01) — node test/light_only_run.js  (가명 · 만든 자료)
//   크롬의 「자동 다크 모드」를 켠 화면과 끈 화면을 찍어 밝기를 견줌. HUB=옛 폴더 로 주면 고치기 전 화면도 볼 수 있음
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const HUB = process.env.HUB || path.resolve(__dirname, '..');
const ROOT = { hub: HUB, rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = process.env.OUT || '/tmp/light_only'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const D = '2027-01-01', AT = Date.parse(D + 'T18:46:00+09:00');
const rooms = Array.from({ length: 344 }, (_, i) => ({ room: String((4 + i % 28) * 100 + 5 + Math.floor(i / 28)), name: '메이드' + i % 38 }));
const S = { 'meta/relay': { ok: true, at: AT }, 'sup_meta/relay': { ok: true, at: AT }, 'meta/rsync_srv': { mode: 'live', runMode: 'live', state: 'ok', at: AT },
  'uploads/latest': { date: D, state: 'done', doneAt: AT - 36e6, who: '소장', rooms: 344, maids: 38 }, ['days/' + D]: { maids: Array.from({ length: 38 }, (_, i) => '메이드' + i) },
  ['uploads/rep_' + D]: { rooms }, ['sup/' + D]: { plan: [{ d: D, w: '정비보조A', m: '메이드1', n: 10, r: '405' }] }, ['errors/e1']: { day: D, name: '메이드1' } };
rooms.slice(0, 342).forEach((x, i) => { S['days/' + D + '/recs/r' + i] = { room: x.room, maid: x.name, status: '완료', issues: [], memo: '', at: AT - 3e7 + i * 6e4 }; });
function pages(d, pre = '') { return fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (/^(test|tools|node_modules|\.git|cloud)$/.test(e.name) ? [] : pages(path.join(d, e.name), pre + e.name + '/')) : e.name.endsWith('.html') ? [pre + e.name] : []); }
(async () => {
  const b = await chromium.launch();
  const look = await (await b.newContext()).newPage();
  const lum = png => look.evaluate(async s => { const i = new Image(); i.src = s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let t = 0; for (let k = 0; k < d.length; k += 4) t += .2126 * d[k] + .7152 * d[k + 1] + .0722 * d[k + 2]; return t / (d.length / 4); }, 'data:image/png;base64,' + png.toString('base64'));
  const shot = async (f, w, h, dark, name) => {
    const c = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h }, colorScheme: dark ? 'dark' : 'light', deviceScaleFactor: +(process.env.DPR || 1), reducedMotion: 'reduce', serviceWorkers: 'block' });
    await c.addInitScript(s => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' })); }, S);
    await c.route('**/*', route => {
      const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...x] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let q = x.join('/') || 'index.html'; if (q.endsWith('/')) q += 'index.html';
      const file = app === 'rm' && q === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', q);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: ({ '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' }[path.extname(file)] || 'application/json') + (/png$/.test(file) ? '' : '; charset=utf-8'), body: fs.readFileSync(file) });
    });
    await c.clock.install({ time: AT });
    const p = await c.newPage();
    if (dark) await (await c.newCDPSession(p)).send('Emulation.setAutoDarkModeOverride', { enabled: true });
    await p.goto(BASE + 'hub/' + f); await p.clock.runFor(4000); await new Promise(r => setTimeout(r, 400)); await p.clock.runFor(2000);
    const scheme = await p.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
    const png = await p.screenshot(name ? { path: OUT + '/' + name } : {}); await c.close(); return { l: await lum(png), scheme };
  };
  const cmp = async (f, w, h, name) => {
    const a = await shot(f, w, h, false, name && name + '_light.png'), d = await shot(f, w, h, true, name && name + '_dark.png');
    ok(/only/.test(d.scheme) && Math.abs(a.l - d.l) < 4, f + ' ' + w + '×' + h + ' 밝기 ' + a.l.toFixed(0) + ' → 다크 모드 ' + d.l.toFixed(0) + ' (' + d.scheme + ')');
  };
  console.log('① 허브 첫 화면 (휴대폰 · PC 네 폭)');
  for (const [w, h] of [[393, 852], [1000, 800], [1093, 800], [1288, 860], [1440, 900]]) await cmp('index.html', w, h, 'home_' + w);
  console.log('② 허브 안 모든 화면 (휴대폰 폭)');
  for (const f of pages(HUB).filter(f => f !== 'index.html')) await cmp(f, 393, 852, f.replace(/\W/g, '_'));
  await b.close(); console.log('\n통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
