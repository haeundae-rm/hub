// 🏢 층별 미완 · 공실 (2026-12-05) — node test/floor_stat_run.js (가명)
//   격자 각 층 오른쪽 칸 = 미완(배정됐는데 완료 안 됨) · 공실(상태 없음, 연박 · 🚧 뺌) — 0이면 숨김 · 다 끝난 층 ✓ · 층 이름 아래 진행 막대
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const NM = ['가람', '나래', '다솜', '마루', '바다', '사랑', '아라', '자람', '하늘', '별빛'];
// [상태, 정비자, 메모1, 메모2, 완료, 연박]
const r = {};
ROOMS.forEach((x, k) => { const f = Math.floor(+x / 100), s = +x % 100, n = NM[f % 10];
  if (f === 31) r[x] = ['1', n, '', '', s <= 5 ? 1 : 0, 0];                         // 미완 12
  else if (f === 30) r[x] = s <= 10 ? ['1', n, '', '', 1, 0] : ['', '', '', '', 0, 0];   // ✓ + 공실 7
  else if (f === 29) r[x] = s <= 6 ? ['4', n, '', '', s <= 2 ? 1 : 0, 0] : s <= 9 ? ['2', n, '', '', 0, 0] : s === 10 ? ['1', '', '', '', 0, 0] : ['', '', '', '', 0, 1];   // 미완 7 (정비자 없는 1 은 빼고)
  else if (f === 28) r[x] = ['', '', '', '', 0, 1];                                   // 모두 연박 → 빈 칸
  else { const k2 = (f * 7 + s * 3) % 10; r[x] = k2 < 4 ? ['1', n, '', '', (f + s) % 3 === 0 ? 0 : 1, 0] : k2 < 6 ? ['4', n, '', '', (f % 4 === 0) ? 1 : 0, 0] : k2 < 8 ? ['', '', '', '', 0, 1] : ['', '', '', '', 0, 0]; } });
const cards = NM.map(n => ({ n, u: '12' }));
const SEED = { 'meta/rsync': { on: true, at: Date.now() },
  ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r, xl: {}, cards, groups: [], roster: NM, at: Date.now() } };
(async () => {
  const b = await chromium.launch();
  for (const w of [1000, 1093, 1288, 1440, 390]) {
    const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: w < 500 ? 844 : 900 }, deviceScaleFactor: 2 });
    await ctx.addInitScript(([s, V0]) => { window.__seed = s; window.__live = 1; if (V0) { window.__fsv = V0; document.addEventListener('DOMContentLoaded', () => document.body.classList.add('fsv' + V0)); } sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, [SEED, process.env.FSV || '']);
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
    const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  ❌ ERR', String(e)); }); p.on('dialog', x => x.accept());
    await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 });
    await p.locator('#days button', { hasText: (+TODAY.slice(8)) + '일' }).first().click().catch(() => {}); await sleep(400);
    const st = await p.$$eval('.g .fs', L => L.map(e => e.innerText.replace(/\s+/g, ' ').trim()));
    ok(st.length === 28, w + 'px 층 칸 28개 (' + st.length + ')');
    if (w === 1288) {
      ok(st[0] === '12 미완', '31층 미완 12: ' + st[0]);
      ok(st[1] === '✓ 7 공실', '30층 ✓ · 공실 7: ' + st[1]);
      ok(st[2] === '7 미완', '29층 미완 7 (정비자 없는 방 · 연박 뺌): ' + st[2]);
      ok(st[3] === '', '28층 모두 연박 → 빈 칸: "' + st[3] + '"');
      const bar = await p.$$eval('.g .fl', L => L.slice(0, 4).map(e => { const i = e.querySelector('.fb i'); return i ? i.style.width : '-'; }));
      ok(bar.join(',') === '29%,100%,20%,-', '진행 막대 31·30·29·28층: ' + bar.join(','));
      ok(/3106/.test(await p.getAttribute('.g .fs >> nth=0', 'title')), '마우스 올리면 방 번호');
      // 완료 찍으면 바로 줄어듦
      await p.locator('.c[data-i="' + ROOMS.indexOf('3106') + '"]').click(); await p.keyboard.press('Control+Enter').catch(() => {}); await sleep(300);
    }
    const over = await p.evaluate(() => { const g = document.querySelector('.g'), gb = document.querySelector('#gridbox'); return [g.scrollWidth, gb.clientWidth]; });
    if (w >= 1001) ok(over[0] <= over[1] + 1, w + 'px 격자 안 넘침 ' + over.join('/'));
    const gb = await p.locator('#gridbox').boundingBox();
    await p.screenshot({ fullPage: true, path: OUT + '/' + (process.env.FSV || '') + 'fs_' + (w < 500 ? '휴대폰' : w + 'px') + '.png', clip: { x: 0, y: Math.max(0, gb.y - 10), width: w, height: Math.min(620, gb.height + 20) } });
    if (w === 1093 || w === 1000) {   // 오른쪽 단체 칸 열었을 때 (격자가 가장 좁음)
      await p.locator('[data-drawer="grp"]').first().click(); await sleep(300);
      const o2 = await p.evaluate(() => { const g = document.querySelector('.g'), gb = document.querySelector('#gridbox'), f = [...document.querySelectorAll('.g .fs')].map(e => e.scrollWidth > e.clientWidth + 1).filter(Boolean).length; return [g.scrollWidth, gb.clientWidth, f]; });
      if (w === 1093) ok(o2[0] <= o2[1] + 1 && !o2[2], w + 'px 단체 칸 열어도 안 넘침 ' + o2.join('/'));
      const gb2 = await p.locator('#gridbox').boundingBox();
      await p.screenshot({ fullPage: true, path: OUT + '/' + (process.env.FSV || '') + 'fs_' + w + 'px_옆칸.png', clip: { x: 0, y: Math.max(0, gb2.y - 10), width: w, height: Math.min(620, gb2.height + 20) } });
    }
    await ctx.close();
  }
  await b.close();
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
