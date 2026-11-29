// 🚨 인수인계 지시등 시험 (2026-11-29) — node test/hkho_lights_run.js
//   ① '정비 전' 칸이 있음 · 손으로 숫자 · 호실 적기  ② 호실을 고치거나 지우면 숫자도 다시 셈 (예전엔 늘기만 했음)
//   ③ 손으로 더 크게 적은 숫자는 그대로  ④ 1000 · 1093 · 1288 · 1440px 에서 지시등 칸이 넘치지 않음
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const SHOT = process.env.SHOT || '';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
async function open(browser, w) {
  const ctx = await browser.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 });
  await ctx.addInitScript(() => { window.__seed = {}; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); });
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.json$/.test(file) ? 'application/json' : 'text/plain';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); 
  await p.goto(BASE + 'hub/hkho/#' + TODAY); await p.waitForSelector('.lights');
  return { p, ctx };
}
const chip = (p, k) => p.evaluate(k => { const el = [...document.querySelectorAll('.lt')].find(x => x.firstChild.textContent.trim() === k); return el ? { n: Number(el.querySelector('b').textContent), r: (el.querySelector('i') || {}).textContent || '' } : null; }, k);
const lt = (p, k) => p.evaluate(([k, d]) => { const x = ((window.__seed['hkho/' + d] || {}).lights || {})[k]; return x || null; }, [k, TODAY]);
async function typeIn(p, sel, v) { const el = p.locator(sel); await el.fill(v); await el.press('Tab'); await p.waitForTimeout(150); }
(async () => {
  const browser = await chromium.launch();
  try {
    console.log('① 정비 전 칸');
    let { p, ctx } = await open(browser, 1288);
    ok(!!(await chip(p, '정비 전')), "지시등에 '정비 전' 칸이 보임");
    await p.locator('.lt').first().click();
    ok(await p.locator('[data-ln="정비 전"]').count() === 1 && await p.locator('[data-lr="정비 전"]').count() === 1, "'정비 전' 숫자 · 호실 적는 칸 있음");
    await typeIn(p, '[data-ln="정비 전"]', '3');
    ok((await chip(p, '정비 전')).n === 3 && (await lt(p, '정비 전')).n === 3, '정비 전 숫자 3 손으로 적음 → 화면 · 저장 3');
    await typeIn(p, '[data-lr="정비 전"]', '1203 1507');
    ok((await chip(p, '정비 전')).n === 3, '손으로 적은 3 은 호실 2개 적어도 그대로');
    ok(!!(await chip(p, 'RC 미정비')) && await p.locator('[data-lr="RC 미정비"]').count() === 1, "'RC 미정비' 칸 · 적는 칸 있음");
    await typeIn(p, '[data-lr="RC 미정비"]', '1601 1602');
    ok((await chip(p, 'RC 미정비')).n === 2, 'RC 미정비 호실 2개 → 2');
    await typeIn(p, '[data-lr="RC 미정비"]', '1601');
    ok((await chip(p, 'RC 미정비')).n === 1 && (await lt(p, 'RC 미정비')).n === 1, 'RC 미정비 하나 지우면 → 1');

    console.log('② 기타: 호실 고치기 · 지우기');
    await typeIn(p, '[data-lr="기타"]', '1203, 1204, 1305');
    ok((await chip(p, '기타')).n === 3, '호실 3개 → 3');
    await typeIn(p, '[data-lr="기타"]', '1203, 1204');
    ok((await chip(p, '기타')).n === 2 && (await lt(p, '기타')).n === 2, '하나 지우면 → 2 (예전엔 3 그대로)');
    await typeIn(p, '[data-lr="기타"]', '1203 1204 1305 1406');
    ok((await chip(p, '기타')).n === 4, '다시 늘리면 → 4');
    await typeIn(p, '[data-lr="기타"]', '');
    const e0 = await lt(p, '기타');
    ok((await chip(p, '기타')).n === 0 && e0.n == null && !e0.r, '다 지우면 → 0 (숫자 칸도 빈칸)');
    await typeIn(p, '[data-lr="기타"]', '2911');
    ok((await chip(p, '기타')).n === 1, '다시 적으면 → 1');
    await typeIn(p, '[data-lr="기타"]', '2912');
    ok((await chip(p, '기타')).n === 1 && /2912/.test((await chip(p, '기타')).r), '호실만 바꾸면 → 1 그대로, 호실 2912');

    console.log('③ 손으로 적은 숫자');
    await typeIn(p, '[data-ln="미정비"]', '5'); await typeIn(p, '[data-lr="미정비"]', '1101 1102');
    ok((await chip(p, '미정비')).n === 5, '숫자 5 먼저 적고 호실 2개 → 5 그대로');
    await typeIn(p, '[data-lr="미정비"]', '');
    ok((await chip(p, '미정비')).n === 5, '호실 지워도 손으로 적은 5 는 그대로');
    const sum = await p.evaluate(() => Number(document.querySelector('.lt.sum b').textContent));
    ok(sum === 3 + 1 + 1 + 5, '합계 = 정비 전 3 + RC 미정비 1 + 기타 1 + 미정비 5 = ' + sum);
    if (SHOT) { await p.locator('.lights-card').screenshot({ path: SHOT + '/1_지시등_정비전_고치는칸.png' }); }
    ok(!p.errs.length, '화면 오류 없음 ' + p.errs.slice(0, 1)); await ctx.close();

    console.log('④ 화면 폭 (테트리스)');
    for (const w of [1000, 1093, 1288, 1440]) {
      ({ p, ctx } = await open(browser, w));
      await p.evaluate(d => { }, 0);
      await p.locator('.lt').first().click(); await typeIn(p, '[data-ln="정비 전"]', '2'); await typeIn(p, '[data-lr="RC 미정비"]', '1601'); await typeIn(p, '[data-lr="기타"]', '1203 1204');
      await p.locator('[data-ltok]').click(); await p.waitForTimeout(100);
      const m = await p.evaluate(() => {
        const card = document.querySelector('.lights-card').getBoundingClientRect(), L = [...document.querySelectorAll('.lt')];
        const out = L.filter(x => { const r = x.getBoundingClientRect(); return r.right > card.right + 0.5 || r.left < card.left - 0.5; }).length;
        const tops = [...new Set(L.map(x => Math.round(x.getBoundingClientRect().top)))].length;
        const wrapIn = L.filter(x => x.getBoundingClientRect().height > 40).length;   // 칸 안에서 글자가 두 줄로
        const g = [...document.querySelectorAll('.glance > .card')].map(c => Math.round(c.getBoundingClientRect().top));
        return { out, tops, wrapIn, sameRow: new Set(g).size === 1, doc: document.documentElement.scrollWidth <= innerWidth };
      });
      ok(!m.out && !m.wrapIn && m.sameRow && m.doc, w + 'px: 지시등 칸 넘침 0 · 칸 안 줄바꿈 0 · 난방/당직/지시등 한 줄 · 가로 스크롤 없음 (지시등 ' + m.tops + '줄)');
      if (SHOT) { await p.locator('.lt').first().click(); await p.waitForTimeout(100); await p.screenshot({ path: SHOT + '/2_' + w + 'px.png', clip: { x: 0, y: 0, width: w, height: 420 } }); }
      ok(!p.errs.length, w + 'px 화면 오류 없음 ' + p.errs.slice(0, 1)); await ctx.close();
    }
  } finally { await browser.close(); }
  console.log('\n통과 ' + pass + ' · 실패 ' + fail);
  process.exit(fail ? 1 : 0);
})();
