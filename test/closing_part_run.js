// 📋 결산마감 특이사항 파트별 정렬 시험 (2026-12-03) — node test/closing_part_run.js   (SHOT=폴더 → 화면 사진)
//   ① 목록이 파트(룸메이드 → … → 사우나 → 미화 → 관리자 → 전체 → 기타) 순으로 묶이고 파트마다 머리 줄('룸메이드 2건')
//   ② 파트 안에서는 예전 순서 그대로(이월 먼저 → 넣은 순) · 옛 글자(목록에 없는 부서)는 '기타'로
//   ③ 새로 넣으면 바로 그 파트 자리로 · 부서 고르기에 '관리자' 있음
//   ④ 엑셀 · PDF 도 같은 순서 + 파트 머리 줄 · ⑤ 1000 · 1093 · 1288 · 1440px 넘침 없음
// 준비: hub · rm 저장소 나란히 (RM=경로). 이름은 모두 예시
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const SHOT = process.env.SHOT || '';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NOW = Date.parse('2026-12-20T10:00:00+09:00'), DAY = '2026-12-20', YM = '2026-12';   // 10일 뒤 = 이번 달 결산이 열림 (12/3 지난달 기본)
const ymAdd = (ym, n) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
const M1 = ymAdd(YM, -1);
function seed() {
  const s = { 'meta/relay': { ok: true, at: Date.now() }, 'sup_meta/relay': { ok: true, at: Date.now() } };
  s['uploads/hubpin_close'] = { csv: '', kind: 'hubpin', salt: 'tst0', h: 'a79afebc0f318cc6bcd1bd6d3ab1acc57eefefd9cb8cda02e8f9030f757d2c92' };   // 결산 비밀번호 1234
  let t = 1000;
  const it = (id, o) => { s['close_items/' + id] = Object.assign({ kind: 'once', start: YM, st: {}, del: false, at: t++, docs: [], memo: '', amount: 0 }, o); };
  it('m1', { dept: '미화', name: '미화가', type: '근태정정', text: '미화 출근 누락 정정' });
  it('r1', { dept: '룸메이드', name: '룸가', type: '인센티브', text: '키즈방 인센티브', amount: 50000 });
  it('a1', { dept: '관리자', name: '관리가', type: '안내', text: '관리자 교육 일정 안내' });
  it('s1', { dept: '사우나', name: '사우나가', type: '특근', text: '사우나 특근 2일', days: 2 });
  it('x1', { dept: '옛부서', name: '옛가', type: '기타', text: '옛 부서 글자' });
  it('r0', { dept: '룸메이드', name: '룸나', type: '소개비', text: '지난달부터 매월 소개비', start: M1, kind: 'monthly', at: 999 });       // 먼저 넣은 건 → 룸메이드 안에서 먼저
  it('m2', { dept: '미화', name: '미화나', type: '경조', text: '미화 경조비', amount: 100000 });
  it('w1', { dept: '전체', name: '전 근무자', type: '안내', text: '유니폼 신청 안내' });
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
const list = p => p.evaluate(() => [...document.querySelector('.cs .cs-list').children].map(li => li.classList.contains('cs-part') ? '#' + li.innerText.replace(/\s+/g, ' ') : li.querySelector('.cs-body b').innerText));
const overflow = p => p.evaluate(() => { const W = document.documentElement.clientWidth, bad = []; document.querySelectorAll('.cs-part, .cs-part *, .cs-it, .cs-it *').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) bad.push(el.className || el.tagName); }); return { bad, sw: document.documentElement.scrollWidth, W }; });
(async () => {
  if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  try {
    console.log('① ② 화면 목록');
    let p = await open(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    let L = await list(p);
    const want = ['#룸메이드 2건', '룸나', '룸가', '#사우나 1건', '사우나가', '#미화 2건', '미화가', '미화나', '#관리자 1건', '관리가', '#전체 1건', '전 근무자', '#기타 1건', '옛가'];
    ok(JSON.stringify(L) === JSON.stringify(want), '파트별로 묶임 + 머리 줄 ' + JSON.stringify(L));
    await shot(p, '1_파트별_휴대폰.png');
    await p.click('[data-cs="filter"][data-v="open"]'); await sleep(100);
    ok((await list(p)).filter(x => x[0] === '#').length === 6, '「미완료」로 걸러도 파트 머리 그대로');
    await p.click('[data-cs="filter"][data-v="all"]'); await sleep(100);
    console.log('③ 새로 넣기');
    await p.click('[data-cs="add"]'); await p.waitForSelector('#cs-ftext');
    const opts = await p.$$eval('[data-csf="dept"] option', o => o.map(x => x.textContent));
    ok(opts.includes('관리자') && opts[0] === '룸메이드', '부서 고르기에 관리자 있음 ' + opts.join(','));
    await p.fill('#cs-fname', '관리나'); await p.dispatchEvent('#cs-fname', 'input'); await p.selectOption('[data-csf="dept"]', '관리자'); await p.fill('#cs-ftext', '관리자 회의 자료'); await p.dispatchEvent('#cs-ftext', 'input');
    await p.click('[data-cs="save"]'); await sleep(400);
    L = await list(p);
    ok(L.indexOf('#관리자 2건') >= 0 && L[L.indexOf('관리가') + 1] === '관리나' && L.indexOf('관리나') < L.indexOf('#전체 1건'), '새 건이 관리자 파트 끝에 바로 들어감');
    ok(p.errs.length === 0, '화면 오류 없음 ' + p.errs.join(' | '));
    console.log('④ 엑셀 · PDF');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-cs="xlsx"]')]);
    const buf = fs.readFileSync(await dl.path()).toString('utf8');
    const xs = ['■ 룸메이드', '룸나', '룸가', '■ 사우나', '사우나가', '■ 미화', '미화가', '미화나', '■ 관리자', '관리가', '관리나', '■ 전체', '전 근무자', '■ 기타', '옛가'].map(k => buf.indexOf(k));
    ok(xs.every(x => x >= 0) && xs.every((x, i) => !i || x > xs[i - 1]), '엑셀도 같은 순서 + 파트 머리 줄 ' + JSON.stringify(xs));
    const [pop] = await Promise.all([p.waitForEvent('popup'), p.click('[data-cs="pdf"]')]);
    await pop.waitForLoadState(); await sleep(200);
    const pr = await pop.evaluate(() => [...document.querySelectorAll('table')[1].tBodies[0].rows].map(r => r.classList.contains('pt') ? '#' + r.innerText.trim().replace(/\s+/g, ' ') : r.cells[2].innerText));
    ok(JSON.stringify(pr) === JSON.stringify(['#룸메이드 2건', '룸나', '룸가', '#사우나 1건', '사우나가', '#미화 2건', '미화가', '미화나', '#관리자 2건', '관리가', '관리나', '#전체 1건', '전 근무자', '#기타 1건', '옛가']), 'PDF 도 같은 순서 ' + JSON.stringify(pr));
    const nums = await pop.evaluate(() => [...document.querySelectorAll('table')[1].tBodies[0].rows].filter(r => !r.classList.contains('pt')).map(r => r.cells[0].innerText).join(','));
    ok(nums === '1,2,3,4,5,6,7,8,9', 'PDF 번호는 머리 줄 빼고 1부터 이어짐');
    if (SHOT) { await pop.setViewportSize({ width: 1123, height: 794 }); await pop.screenshot({ path: path.join(SHOT, '3_PDF.png'), fullPage: true }); }
    await pop.close(); await p.context().close();
    console.log('⑤ 테트리스');
    for (const w of [1000, 1093, 1288, 1440]) {
      p = await open(b, { viewport: { width: w, height: 900 } });
      const o = await overflow(p); await shot(p, '2_목록_' + w + 'px.png');
      ok(!o.bad.length && o.sw <= o.W, w + 'px 넘침 없음 ' + JSON.stringify(o).slice(0, 120));
      ok(p.errs.length === 0, w + 'px 화면 오류 없음 ' + p.errs.join(' | '));
      await p.context().close();
    }
  } catch (e) { fail++; console.log('  ❌ 멈춤: ' + (e && e.stack || e)); }
  await b.close();
  console.log('\n' + pass + '개 통과 · ' + fail + '개 실패'); process.exit(fail ? 1 : 0);
})();
