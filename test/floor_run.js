// 🏢 카드 담당층 시험 (2026-11-29) — node test/floor_run.js (가명)
//   정비보고서 위 메이드 카드 아래 줄 = 층별 담당표(meta/assign.cfg aKey·bKey) 기준 — 그날 배정 방과 무관 · B키 표시 · 휴무도 층 보임 · 표에 없으면 '담당층 없음' · 4가지 폭에서 카드 높이 같음
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const PLAN = { 가람: [[31, 6], [30, 5]], 나래: [[29, 11]], 다솜: [[27, 5], [26, 6]], 마루: [[24, 10]], 바다: [[22, 4], [21, 4], [20, 3]], 사랑: [[18, 11]], 아라: [[15, 6], [14, 5]], 자람: [[12, 10]], 하늘: [[9, 5], [8, 6]], 별빛: [[6, 11]] };
const r = Object.fromEntries(ROOMS.map(x => [x, ['', '', '', '', 0, 1]]));
Object.entries(PLAN).forEach(([n, L]) => L.forEach(([f, k]) => { for (let s = 1; s <= k; s++) r[String(f * 100 + s)] = ['1', n, '', '', s <= 2 ? 1 : 0, 0]; }));
const names = Object.keys(PLAN);
const cards = names.map(n => ({ n, u: String(PLAN[n].reduce((a, x) => a + x[1], 0)), in: n === '사랑' }));
cards.splice(3, 0, { n: '라온', u: '휴' });
cards[1].h = 10;   // 나래 +1
const CFG = { aKey: { 31: '가람', 30: '나래', 29: '다솜', 28: '마루', 27: '바다', 26: '사랑', 25: '아라', 24: '자람', 23: '하늘', 22: '별빛', 21: '라온', 4: '가람' }, bKey: { 26: '구름', 25: '노을', 24: '이슬' } };
cards.push({ n: '구름', u: '9' }, { n: '노을', u: '9' }, { n: '새봄', u: '6' });
const SEED = { 'meta/rsync': { on: true, at: Date.now() }, 'meta/assign': { cfg: CFG },
  ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r, xl: {}, cards, groups: [], roster: names.concat('라온'), at: Date.now() } };
const FL = Object.fromEntries(Object.entries(PLAN).map(([n, L]) => [n, L.map(x => x[0])]));
async function mock(p, v) {   // 시안 비교용 (MOCK=1): 진짜 화면(B)을 A · C 모양으로 바꿔 찍기
  await p.evaluate(v => {
    const st = document.createElement('style'); st.textContent = v === 'A' ? '.card .fc{font:800 11px Inter,sans-serif;color:#1C4E80;background:#EAF1FA;border-radius:999px;padding:0 7px;line-height:18px}.card.off .fc{background:#ffffff33;color:#fff}.card .fc.no{color:#9AA3AE;background:#F3F4F6}' :
      '.cards .card.c3{padding:0 10px 0 0;overflow:hidden;gap:0}.card.c3>.fc+span{margin-left:9px}.card.c3>.u{margin-left:7px}.card.c3>.hd,.card.c3>i{margin-left:6px}.card .fc{align-self:stretch;display:flex;align-items:center;justify-content:center;min-width:40px;padding:0 7px;background:#10233F;color:#fff;font:800 12px Inter,sans-serif}.card.off .fc{background:#5F6975}.card.in .fc{background:#1E7F4D}.card .fc.no{background:#CBD5E1;color:#475569}'; document.head.appendChild(st);
    document.querySelectorAll('.cards .card.cfl').forEach(c => { const f = c.querySelector('.flr'), r1 = c.querySelector('.r1'), t = f.innerText.replace(/[▸\s]/g, '');
      const fl = /없음/.test(t) ? '' : t.replace(/B키/, 'B').replace(/층/g, '').replace(/·/g, '·') + (/B/.test(t) ? '' : 'F');
      c.classList.remove('cfl'); if (v === 'C') c.classList.add('c3'); f.remove(); const e = document.createElement('span'); e.className = 'fc' + (fl ? '' : ' no'); e.textContent = fl || '—';
      c.append(...r1.childNodes); r1.remove(); c.prepend(e); });
  }, v);
}
(async () => {
  const b = await chromium.launch();
  for (const w of [1000, 1093, 1288, 1440]) {
    const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
    await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, SEED);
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
    const box = await p.locator('.cards').boundingBox();
    const clip = { x: 0, y: Math.max(0, box.y - 70), width: w, height: box.height + 130 };
    for (const v of (process.env.MOCK ? ['A', 'B', 'C'] : ['0'])) {
      await p.evaluate(() => window.JBR.redraw()); await sleep(150); if (v === 'A' || v === 'C') await mock(p, v); await sleep(150);
      const bb = await p.locator('.cards').boundingBox();
      await p.screenshot({ path: OUT + '/fl_' + v + '_' + w + '.png', clip: { ...clip, height: bb.height + 130 } });
      // 줄마다 카드 높이 같은지
      const hs = await p.$$eval('.cards .card[data-n]', L => [...new Set(L.map(e => Math.round(e.getBoundingClientRect().height)))]);
      ok(hs.length === 1, w + 'px 카드 높이 모두 같음 (' + hs.join(',') + ')');
      const fl = process.env.MOCK ? {} : await p.$$eval('.cards .card[data-n]', L => Object.fromEntries(L.map(e => [e.dataset.n, e.querySelector('.flr').innerText.replace(/\s+/g, ' ').trim()])));
      if (w === 1288 && !process.env.MOCK) {
        ok(fl['가람'] === '▸ 31 · 4층', '가람 A키 31·4층 (배정 방 30층과 무관): ' + fl['가람']);
        ok(fl['나래'] === '▸ 30층', '나래 30층 (배정은 29층): ' + fl['나래']);
        ok(/26층\s*B키/.test(fl['구름']), '구름 B키: ' + fl['구름']);
        ok(fl['라온'] === '▸ 21층', '휴무 라온도 담당층: ' + fl['라온']);
        ok(fl['새봄'] === '담당층 없음', '표에 없는 분: ' + fl['새봄']);
        ok(await p.locator('.cards .card[data-n="가람"] .hd.up').count() === 1 && await p.locator('.cards .card[data-n="사랑"] i').count() === 1, '인계 배지 · IN 그대로');
        const over = await p.$$eval('.cards .card[data-n]', L => L.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.dataset.n)); ok(!over.length, '글자 넘침 없음 ' + over.join(','));
        await p.locator('.cards .card[data-n="나래"]').click(); await sleep(150);
        ok(/나래/.test(await p.innerText('.ctip')), '카드 누르면 말풍선 그대로');
      }
    }
    await ctx.close();
  }
  await b.close();
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
