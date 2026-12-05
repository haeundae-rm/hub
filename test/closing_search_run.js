// 🔍 결산마감 특이사항 검색 시험 (2026-11-29) — node test/closing_search_run.js   (SHOT=폴더 → 화면 사진)
//   ① 🔍 검색: 지난 달 것까지 이름 · 내용 · 유형 · 달로 찾음, 낱말 여러 개는 다 들어간 것만, 지운 건 안 나옴, 찾은 글 노랗게
//   ② 검색 칸에 쓰는 중 커서 안 빠짐 · 읽기 더 안 씀 · '그 달 결산 보기'로 그 달 이동
//   ③ 새로 쓸 때 비슷한 글 알림 + 거의 같은 글 저장하면 한 번 물어봄 (취소하면 저장 안 됨)
//   ④ 1000 · 1093 · 1288 · 1440px + 휴대폰에서 칸이 넘치지 않음
// 준비: hub · rm 저장소 나란히. 이름은 모두 예시
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm'), dirty: process.env.DIRTY || path.resolve(__dirname, '../../dirty') };
const BASE = 'https://haeundae-rm.github.io/';
const SHOT = process.env.SHOT || '';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), YM = DAY.slice(0, 7);
const ymAdd = (ym, n) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
const M1 = ymAdd(YM, -1), M2 = ymAdd(YM, -2), M5 = ymAdd(YM, -5);
function seed() {
  const s = { 'meta/relay': { ok: true, at: Date.now() }, 'sup_meta/relay': { ok: true, at: Date.now() } };
  s['uploads/hubpin_close'] = { csv: '', kind: 'hubpin', salt: 'tst0', h: 'a79afebc0f318cc6bcd1bd6d3ab1acc57eefefd9cb8cda02e8f9030f757d2c92' };   // 결산 비밀번호 1234 (11/30 잠금)
  const it = (id, o) => { s['close_items/' + id] = Object.assign({ dept: '룸메이드', kind: 'once', st: {}, del: false, at: Date.now(), docs: [], memo: '' }, o); };
  it('a1', { name: '홍길순', type: '인센티브', text: '키즈방 정비 인센티브 지급', amount: 100000, start: M2, kind: 'monthly', st: { [M2]: '완료', [M1]: '완료' } });
  it('a2', { name: '김예시', type: '경조', text: '자녀 결혼 경조비', amount: 100000, start: M5, st: { [M5]: '완료' }, docs: ['청첩장'] });
  it('a3', { name: '박예시', dept: '미화', type: '근태정정', text: '10/3 출근 누락 근태 정정 요청', start: M1, st: { [M1]: '본사 전달' } });
  it('a4', { name: '이예시', type: '소개비', text: '소개비 10만원 (3회 나눠 지급)', start: M1, kind: 'times', n: 3, memo: '소개자 김예시' });
  it('a5', { name: '지운분', type: '경조', text: '지운 경조 건', start: M1, del: true });
  return s;
}
async function open(browser, vp) {
  const ctx = await browser.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', deviceScaleFactor: SHOT ? 2 : 1 }, vp));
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
  const p = await ctx.newPage(); p.errs = []; p.dlg = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', d => { p.dlg.push(d.message()); p.dlgAns === false ? d.dismiss() : d.accept(); });
  await p.goto(BASE + 'hub/');
  await p.waitForSelector('#pw'); await p.fill('#pw', 'pw'); await p.click('[data-login]');
  await p.waitForFunction(() => document.querySelector('.hb-row, .hm-tile, .hm-sec')); await sleep(400);
  await p.click('[data-go="close"]'); await p.waitForSelector('.pn-in'); await p.type('.pn-in', '1234'); await sleep(500);
  await p.click('[data-cmenu="notes"]');
  await p.waitForSelector('[data-cs="add"]', { timeout: 6000 }); await sleep(200);
  return p;
}
const shot = (p, n) => SHOT ? p.screenshot({ path: path.join(SHOT, n), fullPage: true }) : null;
const res = p => p.evaluate(() => [...document.querySelectorAll('#cs-sres .cs-it')].map(li => li.innerText.replace(/\s+/g, ' ')));
const overflow = p => p.evaluate(() => { const W = document.documentElement.clientWidth, bad = []; document.querySelectorAll('.cs-qbox, .cs-qbox *, .cs-sim, .cs-sim *').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) bad.push(el.className || el.tagName); }); return { bad, sw: document.documentElement.scrollWidth, W }; });
(async () => {
  if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  try {
    console.log('① 🔍 검색');
    let p = await open(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    ok(await p.locator('[data-cs="search"]').count() === 1 && await p.locator('#cs-q').count() === 0, '검색 단추 있음 · 처음엔 칸 닫힘');
    await p.click('[data-cs="search"]'); await sleep(150);
    ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'cs-q'), '누르면 검색 칸이 열리고 바로 쓸 수 있음');
    const r0 = await p.evaluate(() => window.__reads);
    await p.type('#cs-q', '경조', { delay: 40 }); await sleep(100);
    let r = await res(p);
    ok(r.length === 1 && /김예시/.test(r[0]) && /완료/.test(r[0]), '「경조」 → 5달 전 김예시 1건 (지운 건 안 나옴) ' + JSON.stringify(r));
    ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'cs-q'), '쓰는 중 커서 그대로');
    ok(await p.evaluate(() => /<mark>경조<\/mark>/.test(document.getElementById('cs-sres').innerHTML)), '찾은 글 노랗게');
    await p.fill('#cs-q', '김예시'); await p.dispatchEvent('#cs-q', 'input'); await sleep(100); r = await res(p);
    ok(r.length === 2 && r.some(x => /소개비/.test(x)), '「김예시」 → 이름 + 비고(소개자 김예시)까지 2건');
    await p.fill('#cs-q', '키즈 인센'); await p.dispatchEvent('#cs-q', 'input'); await sleep(100); r = await res(p);
    ok(r.length === 1 && /홍길순/.test(r[0]) && /매월/.test(r[0]), '낱말 두 개 → 둘 다 들어간 것만 (매월 건)');
    await p.fill('#cs-q', '근태 정정'); await p.dispatchEvent('#cs-q', 'input'); await sleep(100); r = await res(p);
    ok(r.length === 1 && /미완료/.test(r[0]), '「근태 정정」 → 지난달 본사 전달 건 = 미완료');
    await p.fill('#cs-q', +M1.slice(5) + '월 소개비'); await p.dispatchEvent('#cs-q', 'input'); await sleep(100); r = await res(p);
    ok(r.length === 1 && /이예시/.test(r[0]) && /3회/.test(r[0]), '「' + +M1.slice(5) + '월 소개비」 → 달로도 찾음');
    await p.fill('#cs-q', '없는말'); await p.dispatchEvent('#cs-q', 'input'); await sleep(100);
    ok(/들어간 특이사항이 없어요/.test(await p.innerText('#cs-sres')), '없으면 "없어요 · 새로 넣어도 돼요"');
    ok(await p.evaluate(() => window.__reads) === r0, '검색은 읽기 더 안 씀 (' + r0 + ' → ' + (await p.evaluate(() => window.__reads)) + ')');
    await p.fill('#cs-q', '경조'); await p.dispatchEvent('#cs-q', 'input'); await sleep(100);
    await shot(p, '1_검색_휴대폰.png');
    await p.click('#cs-sres [data-cs="goym"]'); await sleep(400);
    ok(new RegExp(M5.replace('-', '년 ') + '월').test(await p.innerText('.cl-ym')) && await p.locator('#cs-q').count() === 0, '「그 달 결산 보기」 → ' + M5 + ' 로 이동, 검색 닫힘');
    ok(p.errs.length === 0, '화면 오류 없음 ' + p.errs.join(' | '));
    await p.context().close();

    console.log('② 새로 쓸 때 비슷한 글 알림');
    p = await open(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await p.click('[data-cs="add"]'); await p.waitForSelector('#cs-ftext');
    ok(await p.locator('.cs-sim').count() === 0, '처음엔 알림 없음');
    await p.click('#cs-ftext'); await p.type('#cs-ftext', '자녀 결혼 경조', { delay: 30 }); await sleep(100);
    let sim = await p.locator('.cs-sim').innerText().catch(() => '');
    ok(/비슷한 특이사항이 이미 있어요/.test(sim) && /김예시/.test(sim), '내용만 써도 → 5달 전 김예시 경조 알림');
    ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'cs-ftext'), '알림이 떠도 쓰던 칸 그대로');
    await shot(p, '2_비슷한글_알림.png');
    await p.fill('#cs-ftext', '복도 카트 정리 안내'); await p.dispatchEvent('#cs-ftext', 'input'); await sleep(100);
    ok(await p.locator('.cs-sim').count() === 0, '다른 내용이면 알림 없어짐');
    await p.fill('#cs-fname', '홍길순'); await p.dispatchEvent('#cs-fname', 'input'); await p.selectOption('[data-csf="type"]', '인센티브'); await p.fill('#cs-ftext', '키즈방 인센티브'); await p.dispatchEvent('#cs-ftext', 'input'); await sleep(150);
    sim = await p.locator('.cs-sim').innerText().catch(() => '');
    ok(/홍길순/.test(sim) && /매월/.test(sim), '같은 사람 · 같은 유형 · 비슷한 내용 → 매월 인센티브 건 알림');
    const n0 = await p.evaluate(() => Object.keys(window.__seed).filter(k => /^close_items\//.test(k)).length);
    p.dlgAns = false; await p.click('[data-cs="save"]'); await sleep(300);
    ok(p.dlg.some(m => /비슷한 특이사항이 이미 있어요/.test(m) && /그래도 새로 넣을까요/.test(m)) && await p.evaluate(() => Object.keys(window.__seed).filter(k => /^close_items\//.test(k)).length) === n0 && await p.locator('#cs-ftext').count() === 1, '저장 → 한 번 물어봄 → 취소하면 저장 안 되고 쓰던 화면 그대로');
    await p.click('.cs-sim [data-cs="edit"]'); await sleep(200);
    ok(/특이사항 고치기/.test(await p.innerText('.cs-form h3')) && await p.inputValue('#cs-ftext') === '키즈방 정비 인센티브 지급', '「그 건 열기」 → 기존 건 고치기 화면');
    await p.click('[data-cs="cancel"]'); await sleep(150);
    await p.click('[data-cs="add"]'); await p.waitForSelector('#cs-ftext');
    await p.fill('#cs-fname', '최예시'); await p.dispatchEvent('#cs-fname', 'input'); await p.fill('#cs-ftext', '자녀 결혼 경조비'); await p.dispatchEvent('#cs-ftext', 'input');
    p.dlg = []; p.dlgAns = true; await p.click('[data-cs="save"]'); await sleep(400);
    ok(p.dlg.length === 1 && await p.evaluate(() => Object.keys(window.__seed).filter(k => /^close_items\//.test(k)).length) === n0 + 1, '"그래도 넣기" 고르면 저장됨 (다른 분 같은 경조 같은 경우)');
    await p.click('[data-cs="add"]'); await p.waitForSelector('#cs-ftext');
    await p.fill('#cs-fname', '정예시'); await p.dispatchEvent('#cs-fname', 'input'); await p.fill('#cs-ftext', '12월 유니폼 신청 안내'); await p.dispatchEvent('#cs-ftext', 'input');
    p.dlg = []; await p.click('[data-cs="save"]'); await sleep(400);
    ok(p.dlg.length === 0 && await p.evaluate(() => Object.keys(window.__seed).filter(k => /^close_items\//.test(k)).length) === n0 + 2, '비슷한 게 없으면 묻지 않고 바로 저장');
    ok(p.errs.length === 0, '화면 오류 없음 ' + p.errs.join(' | '));
    await p.context().close();

    console.log('③ 테트리스: 폭마다 넘치지 않음');
    for (const w of [1000, 1093, 1288, 1440, 360]) {
      p = await open(b, { viewport: { width: w, height: 900 } });
      await p.click('[data-cs="search"]'); await p.type('#cs-q', '예시'); await sleep(100);
      const o1 = await overflow(p); if (w !== 360) await shot(p, '3_검색_' + w + 'px.png');
      await p.click('[data-cs="add"]'); await p.waitForSelector('#cs-ftext'); await p.fill('#cs-fname', '홍길순'); await p.dispatchEvent('#cs-fname', 'input'); await p.selectOption('[data-csf="type"]', '인센티브'); await p.fill('#cs-ftext', '키즈방 인센티브 지급'); await p.dispatchEvent('#cs-ftext', 'input'); await sleep(100);
      const o2 = await overflow(p); if (w === 1288) await shot(p, '4_비슷한글_' + w + 'px.png');
      ok(!o1.bad.length && !o2.bad.length && o1.sw <= o1.W && o2.sw <= o2.W, w + 'px: 검색 칸 · 결과 · 알림 넘침 없음 ' + JSON.stringify([o1, o2]).slice(0, 160));
      ok(p.errs.length === 0, w + 'px 화면 오류 없음 ' + p.errs.join(' | '));
      await p.context().close();
    }
  } catch (e) { fail++; console.log('  ❌ 멈춤: ' + (e && e.stack || e)); }
  await b.close();
  console.log('\n' + pass + '개 통과 · ' + fail + '개 실패'); process.exit(fail ? 1 : 0);
})();
