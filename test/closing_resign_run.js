// 📋 결산마감 특이사항 사직서 접수 → 특이사항 자동 시험 (2026-12-03) — node test/closing_resign_run.js   (SHOT=폴더)
//   ① 결산을 열면 퇴사일이 지난달 ~ 다음 달인 분이 「퇴사」 특이사항으로 들어감 (그 퇴사일 달, 부서 = 파트)
//   ② 오래전 퇴사 · 퇴사일 없는 분은 안 들어감 · 다시 열어도 중복 없음 · 지운 건은 다시 안 들어감
//   ③ 퇴사일이 정정되면 달 · 글을 따라 고침 · 마감된 달엔 안 넣음 · ④ 1000 · 1093 · 1288 · 1440px
// 준비: hub · rm 저장소 나란히 (RM=경로). 이름은 모두 예시
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const SHOT = process.env.SHOT || '';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NOW = Date.parse('2026-12-03T10:00:00+09:00');
function seed() {
  const s = { 'meta/relay': { ok: true, at: Date.now() }, 'sup_meta/relay': { ok: true, at: Date.now() } };
  s['uploads/hubpin_close'] = { csv: '', kind: 'hubpin', salt: 'tst0', h: 'a79afebc0f318cc6bcd1bd6d3ab1acc57eefefd9cb8cda02e8f9030f757d2c92' };   // 결산 비밀번호 1234
  const sf = (id, o) => { s['staff/' + id] = Object.assign({ status: '재직', hired: '2025-03-02', src: 'hr' }, o); };
  sf('a', { name: '퇴사가', job: '룸메이드', left: '2026-11-25', status: '퇴사' });
  sf('b', { name: '퇴사나', job: '미화', left: '2026-12-15' });                  // 12월 퇴사 예정 (퇴사 접수)
  sf('c', { name: '옛퇴사', job: '룸메이드', left: '2026-08-10', status: '퇴사' });  // 오래전 → 안 넣음
  sf('d', { name: '재직가', job: '룸메이드' });
  sf('e', { name: '지운가', job: '사우나', left: '2026-11-03', status: '퇴사' });
  sf('f', { name: '시월말', job: '오더테이커', left: '2026-10-31', status: '퇴사' }); // 10월 = 마감된 달 → 안 넣음
  s['close_month/2026-10'] = { locked: true };
  s['close_items/res-e'] = { name: '지운가', type: '퇴사', kind: 'once', start: '2026-11', text: 'x', del: true, tag: 'resign', resign: { left: '2026-11-03' } };
  s['close_items/k1'] = { name: '룸가', dept: '룸메이드', type: '인센티브', kind: 'once', start: '2026-11', text: '키즈방 인센티브', st: {}, del: false, at: 1 };
  return s;
}
async function open(browser, vp) {
  const ctx = await browser.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', deviceScaleFactor: SHOT ? 2 : 1, acceptDownloads: true }, vp));
  await ctx.clock.setFixedTime(NOW);
  await ctx.addInitScript(s => { window.__seed = s; window.__hubFast = 1; }, seed());
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.json$/.test(file) ? 'application/json' : 'application/octet-stream';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  await p.goto(BASE + 'hub/');
  await p.waitForSelector('#pw'); await p.fill('#pw', 'pw'); await p.click('[data-login]');
  await p.waitForFunction(() => document.querySelector('.hb-row, .hm-tile, .hm-sec')); await sleep(400);
  await p.click('[data-go="close"]'); await p.waitForSelector('.pn-in'); await p.type('.pn-in', '1234'); await sleep(500);
  await p.click('[data-cmenu="notes"]');
  await p.waitForSelector('[data-cs="add"]', { timeout: 6000 }); await sleep(200);
  return p;
}
const shot = (p, n) => SHOT ? p.screenshot({ path: path.join(SHOT, n), fullPage: true }) : null;
const names = p => p.evaluate(() => [...document.querySelectorAll('.cs-b > .cs-list .cs-it .cs-body b')].map(b => b.innerText));
const items = p => p.evaluate(() => Object.keys(window.__seed).filter(k => /^close_items\/res-/.test(k)).sort());
const overflow = p => p.evaluate(() => { const W = document.documentElement.clientWidth, bad = []; document.querySelectorAll('.cs-it, .cs-it *').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) bad.push(el.className || el.tagName); }); return { bad, sw: document.documentElement.scrollWidth, W }; });
(async () => {
  if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  try {
    console.log('① 자동으로 들어감');
    let p = await open(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await sleep(300);
    ok(JSON.stringify(await items(p)) === JSON.stringify(['close_items/res-a', 'close_items/res-b', 'close_items/res-e']), '퇴사가(11월) · 퇴사나(12월)만 새로 저장 (옛 퇴사 · 재직 · 마감된 10월 · 지운 건 빼고) ' + JSON.stringify(await items(p)));
    const a = await p.evaluate(() => window.__seed['close_items/res-a']);
    ok(a.start === '2026-11' && a.type === '퇴사' && a.dept === '룸메이드' && /마지막 근로일 11\/25/.test(a.text) && a.by === '자동 (입퇴사 서류)', '퇴사일 달 · 퇴사 · 파트 · 글 ' + a.text);
    ok(await p.evaluate(() => window.__seed['close_items/res-e'].del) === true, '지운 건은 다시 안 살아남');
    let L = await names(p);
    ok(L.includes('퇴사가') && L.includes('룸가') && !L.includes('퇴사나') && !L.includes('지운가'), '11월 목록에 퇴사가 ' + JSON.stringify(L));
    ok(/사직서 접수된 2명을 특이사항에 넣었어요/.test(await p.innerText('.cs')), '넣었다는 안내');
    ok(await p.evaluate(() => [...document.querySelectorAll('.cs-b > .cs-list .cs-tag')].some(t => t.innerText === '퇴사')), '「퇴사」 유형 꼬리표');
    ok(await p.locator('.cs-stray').count() === 0, '12월 퇴사 예정 자동 건은 「11월로 옮기기」에 안 나옴');
    await shot(p, '1_퇴사_자동_휴대폰.png');
    await p.click('[data-cs="next"]'); await sleep(300);
    ok((await names(p)).includes('퇴사나'), '12월 목록에 12월 퇴사 예정 분 (미화)');
    console.log('② 중복 없음 · ③ 정정');
    const n0 = await p.evaluate(() => Object.keys(window.__seed).filter(k => /^close_items\//.test(k)).length);
    await p.evaluate(() => { window.__seed['staff/b'].left = '2026-12-20'; });
    await p.click('[data-cs="reload"]'); await sleep(800);
    ok(await p.evaluate(() => Object.keys(window.__seed).filter(k => /^close_items\//.test(k)).length) === n0, '다시 읽어도 늘지 않음');
    ok(/12\/20/.test(await p.evaluate(() => window.__seed['close_items/res-b'].text)), '퇴사일 정정 → 글도 12/20 으로');
    ok(p.errs.length === 0, '화면 오류 없음 ' + p.errs.join(' | '));
    await p.context().close();
    console.log('④ 테트리스');
    for (const w of [1000, 1093, 1288, 1440]) {
      p = await open(b, { viewport: { width: w, height: 900 } }); await sleep(300);
      const o = await overflow(p); await shot(p, '2_11월_' + w + 'px.png');
      ok(!o.bad.length && o.sw <= o.W, w + 'px 넘침 없음 ' + JSON.stringify(o).slice(0, 120));
      ok(p.errs.length === 0, w + 'px 화면 오류 없음 ' + p.errs.join(' | '));
      await p.context().close();
    }
  } catch (e) { fail++; console.log('  ❌ 멈춤: ' + (e && e.stack || e)); }
  await b.close();
  console.log('\n' + pass + '개 통과 · ' + fail + '개 실패'); process.exit(fail ? 1 : 0);
})();
