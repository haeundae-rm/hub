// 🏷️ 하우스맨 근무 스케줄 — 반차 · 연차 · 대휴(절반) · 대휴 표시 + 메모 시험 (2026-12-01) — node test/hk_tag_run.js (가명)
//   편성 화면: 꾹 누르기 → 고르기 · 휴무 칸에도 · 오른쪽 클릭 · '반차·연차·메모' 상태 · 보통 누르기(휴무신청)는 그대로 · 저장(tags · notes)
//   보기 화면(하우스키퍼): 칸 위 작은 글씨 · 메모 목록 · 휴무신청 탭 · 사진 (1000 · 1093 · 1288 · 1440 · 휴대폰)
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..') };
const BASE = 'https://haeundae-rm.github.io/';
const SHOT = process.env.SHOT || '';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라'];
const KINDS = ['ot', 'rot', 'rot', 'rot', 'rot', 'rot', 'rot', 'day'];
const CARRY = [['O', 1], ['O', 1], ['C', 4], ['A', 1], ['C', 3], ['A', 5], ['A', 3], ['A', 1]];
const staff = NAMES.map((n, i) => ({ name: n, kind: KINDS[i], nightKey: i >= 1 && i <= 4, carry: { type: CARRY[i][0], n: CARRY[i][1] }, cum: { m: 8, C: 10, E: 7.4, work: .77, holW: 10, holT: 14 } }));
const SEED = {
  'hksched/cfg': { staff, managers: ['하늘', '구름'], need: { A: 2, E: 2, C: 2, O: 2 }, eDay: 15, hist: { ec: {}, hol: [] }, cur: '2026-12', pastImported: true },
  'hksched/2026-12': { year: 2026, month: 12, staff, managers: ['하늘', '구름'], forced: { '다솜': [10] }, locks: {}, mgr: { '하늘': { 6: 'O' } }, holidays: [25], extra: [], notes: {}, autoOff: {}, grid: null, leaveMode: 'inO', seed: 1, need: { A: 2, E: 2, C: 2, O: 2 }, state: '작성중' }
};
const BOSS = { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' };
const HK = { uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' };
async function ctxOf(browser, who, opt) {
  const ctx = await browser.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1440, height: 900 } }, opt || {}));
  await ctx.addInitScript(([s, u]) => { window.__seed = s; sessionStorage.setItem('fu', JSON.stringify(u)); }, [SEED, who]);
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
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  return p;
}
const seed = (p, k) => p.evaluate(k => JSON.parse(JSON.stringify(window.__seed[k] || null)), k);
const cell = (p, i, d) => p.locator(`#grid td.c[data-p="${i}"][data-d="${d}"]`);
async function longPress(p, loc, ms = 650) { const b = await loc.boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await sleep(ms); await p.mouse.up(); }

(async () => {
  const b = await chromium.launch();
  // ---------- 편성 화면 (소장)
  let p = await ctxOf(b, BOSS);
  await p.goto(BASE + 'hub/sched/#2026-12'); await p.waitForSelector('#grid td.c', { timeout: 8000 }); await sleep(300);
  ok(await p.locator('#mTag').isVisible(), "'반차·연차·메모' 단추 보임");
  await p.click('#gen'); await p.waitForFunction(() => document.getElementById('gen').textContent === '자동 편성', null, { timeout: 120000 }); await sleep(300);   // 진짜 편성 엔진으로 표 채우기

  // 1) A 칸 꾹 누르기 → 반차
  const c1 = cell(p, 1, 2); const code1 = (await c1.innerText()).trim();
  await longPress(p, c1);
  ok(await p.locator('#pop').isVisible() && /반차/.test(await p.innerText('#pop')), '꾹 누르면 표시 창 (반차 · 연차 · 대휴(절반) · 대휴 · 메모)');
  ok(!((await seed(p, 'hksched/2026-12')).forced['나래'] || []).includes(3), '꾹 누르기 뒤 보통 누르기(휴무신청)는 안 됨');
  await p.locator('#pop [data-tg="반차"]').click(); await sleep(1100);
  ok((await c1.locator('s.tp').innerText()) === '반차' && (await c1.innerText()).includes(code1), '칸 위에 「반차」 작은 글씨 · 근무 글자 그대로 (' + code1 + ')');
  ok(((await seed(p, 'hksched/2026-12')).tags || {})['나래']?.[3] === '반차', '서버에 저장 (tags.나래.3 = 반차)');

  // 2) 휴무(O) 칸 오른쪽 클릭 → 메모 + 연차
  const offD = await p.evaluate(() => [...document.querySelectorAll('#grid td.c[data-p="2"]')].findIndex(td => td.classList.contains('O') && !td.classList.contains('tg')));
  const c2 = cell(p, 2, offD);
  await c2.click({ button: 'right' }); await sleep(150);
  await p.fill('#tgMemo', '병원'); await p.locator('#pop [data-tg="연차"]').click(); await sleep(1100);
  const s2 = await seed(p, 'hksched/2026-12');
  ok(s2.tags['다솜'][offD + 1] === '연차' && s2.notes['다솜'][offD + 1] === '병원', '휴무 칸에도 연차 + 메모 저장');
  ok((await c2.getAttribute('title')).includes('연차 · 병원'), '칸에 마우스 올리면 「연차 · 병원」');

  // 3) 메모만 (표시 없이) → 칸 위에 메모 앞글자
  const c3 = cell(p, 4, 5);
  await longPress(p, c3); await p.fill('#tgMemo', '교육 오후'); await p.locator('#pop [data-tgx="ok"]').click(); await sleep(200);
  ok((await c3.locator('s.tp').innerText()) === '교육 오후', '메모만 넣으면 칸 위에 메모 글자');

  // 4) 같은 표시 다시 누르면 빠짐 · 모두 지우기
  await longPress(p, c1); await p.locator('#pop [data-tg="반차"]').click(); await sleep(200);
  ok(await c1.locator('s.tp').count() === 0, '같은 표시를 다시 누르면 빠짐');
  await longPress(p, c3); await p.locator('#pop [data-tgx="clr"]').click(); await sleep(200);
  ok(await c3.locator('s.tp').count() === 0, '모두 지우기');

  // 5) '반차·연차·메모' 상태 → 관리자 칸 누르면 창 · 대휴(절반)
  await p.click('#mTag');
  const m1 = p.locator('#grid td.c.m[data-m="0"][data-d="6"]'); await m1.click(); await sleep(150);
  await p.locator('#pop [data-tg="대휴½"]').click(); await sleep(200);
  ok((await m1.locator('s.tp').innerText()) === '대휴½', '관리자 칸: 대휴(절반) → 「대휴½」');
  const m2 = p.locator('#grid td.c.m[data-m="0"][data-d="5"]'); await m2.click(); await p.locator('#pop [data-tg="대휴"]').click(); await sleep(200);
  ok((await m2.locator('s.tp').innerText()) === '대휴' && (await m2.innerText()).includes('O'), '관리자 휴무(O) 칸에 대휴');
  ok(!(await seed(p, 'hksched/2026-12')).mgr['하늘'][7], '표시 상태에서 눌러도 근무 글자는 안 바뀜');

  // 6) 원래 누르기(휴무신청) 그대로
  await p.click('#mOff'); const c4 = cell(p, 5, 8); await c4.click(); await sleep(1100);
  ok(((await seed(p, 'hksched/2026-12')).forced['바다'] || []).includes(9), "'휴무신청 표시' 상태 보통 누르기는 예전처럼 휴무");
  await c4.click(); await sleep(200);

  // 다시 넣어서 사진용 표시 몇 개
  await p.click('#mTag');
  for (const [i, d, t, memo] of [[1, 2, '반차', ''], [3, 11, '연차', ''], [6, 15, '대휴', ''], [7, 20, '반차', '오전']]) { await cell(p, i, d).click(); if (memo) await p.fill('#tgMemo', memo); await p.locator(`#pop [data-tg="${t}"]`).click(); await sleep(120); }
  await p.click('#mOff'); await sleep(1000);
  ok(/표시 · 메모/.test(await p.innerText('#memoL')) && /다솜/.test(await p.innerText('#memoL')), '표 아래 「표시 · 메모」 목록');
  // 확정본 아래 엑셀·인쇄 함수 오류 없는지 (인쇄 미리 그리기)
  const prt = await p.evaluate(async () => { const m = await import('./print.js?v=x'); return typeof m.printSchedule; });
  ok(prt === 'function', '인쇄 부품 불러짐');
  await p.click('#conf'); await sleep(400);

  if (SHOT) {
    fs.mkdirSync(SHOT, { recursive: true });
    for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(200); await p.locator('.board').screenshot({ path: path.join(SHOT, `1_편성_${w}.png`) }); }
    await p.setViewportSize({ width: 1288, height: 900 }); await longPress(p, cell(p, 4, 9)); await p.fill('#tgMemo', '병원'); await sleep(100);
    await p.screenshot({ path: path.join(SHOT, '2_꾹누르기_창.png'), clip: { x: 0, y: 150, width: 1288, height: 620 } });
    await p.keyboard.press('Escape'); await p.mouse.click(5, 5);
  }
  ok(!p.errs.length, '편성 화면 오류 없음' + (p.errs.length ? ': ' + p.errs.join(' | ') : ''));
  const saved = await seed(p, 'hksched/2026-12');
  await p.context().close();

  // ---------- 보기 화면 (하우스키퍼) — 저장된 걸로
  SEED['hksched/2026-12'] = saved;
  p = await ctxOf(b, HK);
  await p.goto(BASE + 'hub/sched/view.html#2026-12'); await p.waitForSelector('td.c', { timeout: 8000 }); await sleep(200);
  ok(await p.locator('td.c s.tp', { hasText: '반차' }).count() >= 2, '보기 화면에도 칸 위 「반차」');
  ok(/연차 · 병원/.test(await p.innerText('.memo')) && /대휴\(절반\)/.test(await p.innerText('.memo')), '보기 화면 메모 목록에 표시 · 메모');
  if (SHOT) for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(150); await p.locator('main .card').nth(1).screenshot({ path: path.join(SHOT, `3_보기_${w}.png`) }); }
  await p.locator('[data-tab="off"]').click(); await sleep(150);
  ok(/3일 반차/.test(await p.innerText('.offl')), '휴무신청 탭에도 「3일 반차」');
  ok(!p.errs.length, '보기 화면 오류 없음' + (p.errs.length ? ': ' + p.errs.join(' | ') : ''));
  await p.context().close();

  // ---------- 휴대폰
  if (SHOT) {
    p = await ctxOf(b, HK, devices['Galaxy S9+']);
    await p.goto(BASE + 'hub/sched/view.html#2026-12'); await p.waitForSelector('td.c', { timeout: 8000 }); await sleep(200);
    await p.screenshot({ path: path.join(SHOT, '4_휴대폰_보기.png'), fullPage: false });
    await p.context().close();
    p = await ctxOf(b, BOSS, devices['Galaxy S9+']);
    await p.goto(BASE + 'hub/sched/#2026-12'); await p.waitForSelector('#grid td.c', { timeout: 8000 }); await sleep(300);
    const t = cell(p, 1, 2); await t.scrollIntoViewIfNeeded(); const bb = await t.boundingBox();
    await p.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y, pointerType: 'touch', button: 0 })); }, [bb.x + 10, bb.y + 10]);
    await sleep(600); ok(await p.locator('#pop').isVisible(), '휴대폰 꾹 누르기(터치) → 표시 창');
    await p.screenshot({ path: path.join(SHOT, '5_휴대폰_꾹누르기.png') });
    await p.context().close();
  }
  await b.close();
  console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
