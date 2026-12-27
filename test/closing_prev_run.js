// 📋 결산마감 특이사항 지난달 기간 · 이월 기준 · 지난달로 옮기기 시험 (2026-12-03) — node test/closing_prev_run.js   (SHOT=폴더)
//   ① 12/3 에 열면 11월 결산이 먼저 + 안내 띠 · 12월로 넘기면 「지금은 11월 결산 기간」 띠
//   ② 완료 안 한 「이번 한 번」 건은 다음 달로 안 넘어감(이월 없음) · 매월 건만 넘어감
//   ③ 12월 1~10일에 12월로 적은 글 → 11월 화면에 「11월로 옮기기」 (11월에 비슷한 글 있으면 ⚠) · 누르면 옮겨짐
//   ④ 「이번 한 번」 고칠 때 「다음 달에도 보기」 → 매월 · 끝 = 다음 달 · ⑤ 1000 · 1093 · 1288 · 1440px 넘침 없음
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
  const at = d => Date.parse(d + 'T11:00:00+09:00');
  const it = (id, o) => { s['close_items/' + id] = Object.assign({ kind: 'once', st: {}, del: false, docs: [], memo: '', amount: 0, dept: '룸메이드' }, o); };
  it('n1', { dept: '미화', name: '미화가', type: '근태정정', text: '11/5 출근 누락 근태 정정', start: '2026-11', at: at('2026-11-20') });
  it('n0', { name: '시월가', type: '경조', text: '10월 경조비 (완료 안 함)', start: '2026-10', at: at('2026-10-10'), st: { '2026-10': '본사 전달' } });
  it('mo', { name: '매월가', type: '인센티브', text: '키즈방 매월 인센티브', start: '2026-10', kind: 'monthly', at: at('2026-10-01') });
  it('d1', { name: '룸가', type: '특근', text: '11/30 특근 1일', days: 1, start: '2026-12', at: at('2026-12-02') });
  it('d2', { dept: '미화', name: '미화가', type: '근태정정', text: '11/5 출근 누락 근태 정정 요청', start: '2026-12', at: at('2026-12-01') });
  it('d3', { name: '미리가', type: '안내', text: '12월 유니폼 신청 (11월에 미리 씀)', start: '2026-12', at: at('2026-11-28') });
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
const ymTxt = p => p.innerText('.cl-ym');
const overflow = p => p.evaluate(() => { const W = document.documentElement.clientWidth, bad = []; document.querySelectorAll('.cs-prev, .cs-stray, .cs-stray *').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) bad.push(el.className || el.tagName); }); return { bad, sw: document.documentElement.scrollWidth, W }; });
(async () => {
  if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  try {
    console.log('① 10일까지 지난달');
    let p = await open(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    ok(/2026년 11월/.test(await ymTxt(p)), '12/3 에 열면 11월 결산 ' + await ymTxt(p));
    ok(/12월 10일까지는 11월 결산이 먼저/.test(await p.innerText('.cs-prev')), '안내 띠');
    console.log('② 이월 기준');
    let L = await names(p);
    ok(L.includes('미화가') && L.includes('매월가') && !L.includes('시월가'), '11월 목록 = 11월 건 + 매월 건, 10월 미완료 「한 번」 건은 안 넘어옴 ' + JSON.stringify(L));
    ok(!/이월/.test(await p.innerText('.cs-kpi')), '요약 칸에 「이월」 없음');
    console.log('③ 11월로 옮기기');
    let sx = await p.innerText('.cs-stray');
    ok(/12월 1~10일에 12월로 적은 글 2건/.test(sx) && /룸가/.test(sx) && /미화가/.test(sx) && !/미리가/.test(sx), '12월 1~10일에 쓴 2건만 (11/28 에 미리 쓴 건 빠짐)');
    ok(/11월에 비슷한 글이 이미 있어요/.test(sx), '11월에 같은 사람 · 비슷한 글 있으면 ⚠');
    await shot(p, '1_11월_옮기기_휴대폰.png');
    p.on('dialog', () => {});
    await p.click('.cs-stray li:has-text("룸가") [data-cs="moveym"]'); await sleep(500);
    ok(await p.evaluate(() => window.__seed['close_items/d1'].start) === '2026-11', '누르면 서버에 11월로 저장');
    L = await names(p);
    ok(L.includes('룸가') && /1건/.test(await p.innerText('.cs-stray')), '11월 목록에 들어오고 옮길 글 1건 남음');
    console.log('④ 12월 화면');
    await p.click('[data-cs="next"]'); await sleep(300);
    ok(/지금은 11월 결산/.test(await p.innerText('.cs-prev')), '12월로 넘기면 「지금은 11월 결산 정리 기간」 띠');
    L = await names(p);
    ok(L.includes('매월가') && L.includes('미화가') && L.includes('미리가') && !L.includes('룸가') && !L.includes('시월가'), '12월 목록 ' + JSON.stringify(L));
    await shot(p, '2_12월_띠_휴대폰.png');
    await p.click('[data-cs="add"]'); await p.waitForSelector('#cs-ftext');
    ok(/다음 달에도 확인해야 하는 건만/.test(await p.innerText('.cs-khint')), '쓰는 화면에 넘어가는 기준 안내');
    await p.click('[data-cs="nextalso"]'); await sleep(150);
    ok(await p.locator('[data-cs="kind"][data-v="monthly"][aria-pressed="true"]').count() === 1 && await p.inputValue('[data-csf="end"]') === '2027-01', '「1월에도 보기」 → 매월 반복 · 끝 2027-01');
    await shot(p, '3_다음달에도_휴대폰.png');
    ok(p.errs.length === 0, '화면 오류 없음 ' + p.errs.join(' | '));
    await p.context().close();
    console.log('⑤ 테트리스');
    for (const w of [1000, 1093, 1288, 1440]) {
      p = await open(b, { viewport: { width: w, height: 900 } });
      const o = await overflow(p); await shot(p, '4_11월_' + w + 'px.png');
      ok(!o.bad.length && o.sw <= o.W, w + 'px 넘침 없음 ' + JSON.stringify(o).slice(0, 120));
      ok(p.errs.length === 0, w + 'px 화면 오류 없음 ' + p.errs.join(' | '));
      await p.context().close();
    }
  } catch (e) { fail++; console.log('  ❌ 멈춤: ' + (e && e.stack || e)); }
  await b.close();
  console.log('\n' + pass + '개 통과 · ' + fail + '개 실패'); process.exit(fail ? 1 : 0);
})();
