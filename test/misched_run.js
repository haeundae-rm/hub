// 🧹 미화 · 🧖 사우나 근무 편성 시험 (2026-12-05) — node test/misched_run.js [사진 폴더]   (가명)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const PINDOC = { kind: 'hubpin', csv: '', salt: 'abc123', h: crypto.createHash('sha256').update('abc123:1234').digest('hex') };
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/misched_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['강가을', '나봄', '도여름', '류하늘', '문새벽', '박이슬'], GRP = ['외부조', '외부조', '내부조', '내부조', '로비조', '공조'], BASES = ['A', 'A1', 'C', 'E', 'A', 'D'];
// 11월(30일): 사람마다 주휴 요일 하나 · 가끔 연차
const nov = i => Array.from({ length: 30 }, (_, d) => { const wd = new Date(Date.UTC(2026, 10, d + 1)).getUTCDay(); return wd === (i % 6) + 1 ? '주' : d === 10 + i ? '연' : BASES[i]; });
const SEED = {
  'misched_crew/crewuid': { code: '0000', at: 1 },
  'misched/pin': PINDOC,
  'misched/mihwa_2026-11': { part: 'mihwa', ym: '2026-11', min: 4, sent: { at: 1764000000000, by: '반장' }, rows: NAMES.map((n, i) => ({ id: 'm' + i, name: n, grp: GRP[i], base: BASES[i], v: nov(i) })) },
  'misched/sauna_2026-12': { part: 'sauna', ym: '2026-12', min: 5, sent: null, pub: null, rows: NAMES.slice(0, 5).map((n, i) => ({ id: 's' + i, name: n, grp: '', base: ['A', 'B', 'C'][i % 3], v: Array.from({ length: 31 }, (_, d) => (d + i) % 7 === 0 ? '/' : ['A', 'B', 'C'][i % 3]) })) }
};
const WHO = { cs: { uid: 'csuid', anon: false, email: 'unieshaeundae+cs@gmail.com' }, boss: { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'x+admin@x' }, hk: { uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'x+hk@x' }, crew: { uid: 'crewuid', anon: true } };   // 12/6: 하우스키퍼 = 보기만 → 편성 시험은 근무자 앱(crew)으로
async function page(b, vp, who, url, seed, live) {
  const ctx = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul' }, vp));
  if (live) await ctx.addInitScript(() => { window.__live = 1; });
  await ctx.addInitScript(([s, w]) => { window.__seed = s; if (w && !sessionStorage.getItem('fu')) sessionStorage.setItem('fu', JSON.stringify(w)); window.confirm = () => true; }, [seed || SEED, WHO[who] || null]);
  await ctx.route('**/*', async route => {
    const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/') || f === '') f += 'index.html';
    if (!ROOT[app]) return route.fulfill({ status: 404, body: 'nf' });
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app], f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('dialog', d => d.accept());
  await p.goto(BASE + url); await sleep(700); return p;
}
const doc = (p, k) => p.evaluate(k => window.__seed[k], k);
(async () => {
  const b = await chromium.launch();
  console.log('⓪ 하우스키퍼 계정 · 보기만 · 편성은 4자리');
  const PH = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  const p0 = await page(b, PH, 'crew', 'hub/misched/?p=mihwa', Object.assign({}, SEED, { 'misched/pin': null }));
  ok(/아직 편성 중이에요/.test(await p0.innerText('main')), '보기 탭: 완료본 없으면 「아직 편성 중」');
  await p0.click('[data-tab="edit"]'); await sleep(400);
  ok(!/근무표가 아직 없어요/.test(await p0.innerText('main')) && /비밀번호를 정하지/.test(await p0.innerText('#toast')), '4자리 안 정했으면 편성 못 엶');
  await p0.context().close();
  { // 12/6 소장님: 하우스키퍼 계정 = 편성 없이 스케줄표 보기만 (미화 · 사우나 · 캐셔 휴무)
    for (const u of ['hub/misched/?p=mihwa', 'hub/misched/?p=sauna', 'hub/misched/cashier.html']) {
      const h0 = await page(b, PH, 'hk', u);
      await sleep(400); ok(!(await h0.$('[data-tab="edit"]')), '하우스키퍼: 편성 · 신청 탭 없음 (' + u.split('/').pop() + ')');
      await h0.screenshot({ path: path.join(OUT, '0b_하우스키퍼_' + (u.split('=')[1] || 'cashier') + '_폰.png') });
      await h0.context().close();
    }
  }
  console.log('① 반장(하우스키퍼 계정 + 4자리) · 휴대폰 · 12월 미화 근무표 없음 → 지난달 이어서');
  const p = await page(b, PH, 'crew', 'hub/misched/?p=mihwa');
  await p.click('[data-tab="edit"]'); await p.waitForSelector('.pn-in');
  await p.fill('.pn-in', '9999'); await sleep(300);
  ok(/맞지 않아요/.test(await p.innerText('.pn-err')), '틀린 4자리 거절');
  await p.fill('.pn-in', '1234'); await sleep(500);
  ok(/12월 근무표가 아직 없어요/.test(await p.innerText('main')), '빈 달 안내');
  await p.screenshot({ path: path.join(OUT, '0_빈달_폰.png') });
  await p.click('[data-new]'); await sleep(900);
  let D = await doc(p, 'misched/mihwa_2026-12');
  ok(D && D.rows.length === 6 && D.min === 4, '6명 · 최소 인원 이어 옴');
  const wdOf = d => new Date(Date.UTC(2026, 11, d)).getUTCDay();
  ok(D.rows.every((r, i) => r.v.every((c, d) => (wdOf(d + 1) === (i % 6) + 1 ? c === '주' : c === BASES[i]))), '주휴 요일 이어감 · 나머지는 기본 근무조 (연차는 안 이어감)');
  ok(await p.$$eval('.p', x => x.length) === 6 && await p.$$eval('.wchips button', x => x.length) === 5, '사람 카드 6 · 12월 5주');
  ok(/1주/.test(await p.innerText('.wchips button.on')), '오늘(12/5)이 든 1주 먼저');
  console.log('② 칸 톡 → 카드: 주 · 연 · 공 · 대휴');
  await p.click('.wchips [data-wi="1"]'); await sleep(200);
  const cell = '[data-r="' + D.rows[0].id + '"][data-d="9"]';
  const pick = async c => { await p.click(cell); await p.waitForSelector('.dlg .codes'); await p.click('.dlg [data-c="' + c + '"]'); await sleep(150); };
  const now = () => p.innerText(cell + ' em');
  await p.click(cell); await p.waitForSelector('.dlg .codes');
  ok(await p.$$eval('.dlg [data-c]', x => ['주', '연', '공', '대휴', 'A', 'E1', '병가', '교육'].every(c => x.some(b => b.dataset.c === c))), '휴대폰 카드: 근무조 전부 + 주 연 공 대휴 병가 교육');
  await p.screenshot({ path: path.join(OUT, '1_주별_폰_카드.png'), fullPage: false });
  await p.click('.dlg [data-c="주"]'); await sleep(150); ok(await now() === '주', '주 누르면 바로 들어감');
  await pick('공'); ok(await now() === '공', '공');
  ok(await p.$eval(cell, e => getComputedStyle(e).backgroundColor) === 'rgb(207, 224, 245)', '공 = 파란색');
  await pick('대휴'); ok(await now() === '대휴', '대휴');
  ok(await p.$eval(cell, e => getComputedStyle(e).backgroundColor) === 'rgb(253, 226, 200)', '대휴 = 주황색');
  await pick('연'); ok(await now() === '연', '연');
  await p.screenshot({ path: path.join(OUT, '1_주별_폰.png'), fullPage: false });
  await p.click(cell); await p.waitForSelector('.dlg .codes'); await p.click('.dlg [data-c="A"]'); await sleep(900);
  D = await doc(p, 'misched/mihwa_2026-12'); ok(D.rows[0].v[8] === 'A' && D.updBy === '반장', '다시 A 넣기 · 저장됨 (반장)');
  await pick('주'); await sleep(900); D = await doc(p, 'misched/mihwa_2026-12'); ok(D.rows[0].v[8] === '주', '주 저장');
  console.log('③ 다른 글자 고르기 · 지난주 그대로');
  await p.click('[data-r="' + D.rows[1].id + '"][data-d="10"]'); await p.waitForSelector('.codes');
  await p.screenshot({ path: path.join(OUT, '2_글자고르기_폰.png') });
  await p.click('.codes [data-c="공"]'); await sleep(900); D = await doc(p, 'misched/mihwa_2026-12'); ok(D.rows[1].v[9] === '공', '나봄 12/10 = 공');
  console.log('③-2 A 또는 C: 할 수 있는 근무조 여러 개 · 칸에는 하나');
  ok(!/\b[A-E]1?\b/.test(await p.innerText('.p .nm')), '이름 칸에 알파벳 없음 (이름만)');
  await p.click('[data-person="' + D.rows[2].id + '"]'); await p.waitForSelector('#pBase');
  await p.click('#pBase [data-c="E"]'); await sleep(100);
  ok(/평소 C · 필요하면 E/.test(await p.innerText('.dlg')), '할 수 있는 근무조 C · E → 「평소 C · 필요하면 E」');
  await p.screenshot({ path: path.join(OUT, '2b_여러개_폰.png') });
  await p.click('.dlg [data-ok]'); await sleep(900); D = await doc(p, 'misched/mihwa_2026-12');
  ok(D.rows[2].base === 'C+E' && D.rows[2].v.every(c => !c.includes('+')), '저장 base C+E · 날짜 칸은 「C+E」로 안 바뀜');
  await p.click('[data-r="' + D.rows[2].id + '"][data-d="11"]'); await p.waitForSelector('.codes.mine');
  ok(await p.$$eval('.codes.mine [data-c]', x => x.map(b => b.dataset.c).join()) === 'C,E', '카드 맨 위 = 이 분 근무조 C · E');
  await p.screenshot({ path: path.join(OUT, '2_글자고르기_폰.png') });
  await p.click('.codes.mine [data-c="E"]'); await sleep(900); D = await doc(p, 'misched/mihwa_2026-12');
  ok(D.rows[2].v[10] === 'E', '도여름 12/11 = E (누르면 바로 · 하나만)');
  await p.$eval('[data-r="' + D.rows[2].id + '"][data-d="11"]', e => e.scrollIntoView({ block: 'center' })); await p.screenshot({ path: path.join(OUT, '2c_여러개칸_폰.png') });

  await p.click('.wchips [data-wi="2"]'); await p.click('[data-copy]'); await sleep(900); D = await doc(p, 'misched/mihwa_2026-12');
  ok(D.rows[0].v[15] === '주' && D.rows[1].v[16] === '공', '지난주 그대로 (강가을 12/16 주 · 나봄 12/17 공)');
  ok(await p.$$eval('.d.chg', x => x.length) > 0, '바뀐 칸 주황 테두리');
  console.log('④ 사람 넣기 · 보내기');
  await p.click('[data-add]'); await p.fill('#pName', '서다온'); await p.selectOption('#pGrp', '내부조'); await p.click('#pBase [data-c="A"]'); await p.click('#pBase [data-c="B"]'); await p.click('[data-ok]'); await sleep(900);
  D = await doc(p, 'misched/mihwa_2026-12'); const nr = D.rows.find(r => r.name === '서다온');
  ok(nr && nr.grp === '내부조' && nr.base === 'B' && nr.v.every(c => c === 'B') && D.rows.findIndex(r => r.name === '서다온') <= 4, '서다온 · 내부조 · B · 조 순서 자리');
  await p.click('[data-send]'); await sleep(900); D = await doc(p, 'misched/mihwa_2026-12');
  ok(D.sent && D.sent.by === '반장' && !D.sent.edited && D.pub && D.pub.rows.length === 7, '편성 완료 → 완료본(pub) 저장');
  ok(/편성 완료 \(근무자에게 보임\)/.test(await p.innerText('.foot')), '버튼 「편성 완료」');
  await p.click('[data-r="' + D.rows[0].id + '"][data-d="18"]'); await p.waitForSelector('.dlg .codes'); await p.click('.dlg [data-c="연"]'); await sleep(900); D = await doc(p, 'misched/mihwa_2026-12');
  ok(D.sent.edited && /다시 완료하기/.test(await p.innerText('.foot')) && D.pub.rows[0].v[17] !== D.rows[0].v[17], '완료 뒤 고치면 「다시 완료하기」 · 완료본은 그대로');
  await p.click('[data-tab="view"]'); await sleep(300);
  ok(/편성 완료/.test(await p.innerText('main')) && /고치는 중/.test(await p.innerText('main')) && await p.$$eval('button.d', x => x.length) === 0, '보기 탭: 완료본 · 「고치는 중」 · 누를 칸 없음');
  await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: path.join(OUT, '3b_보기_폰.png') });
  await p.click('[data-tab="edit"]'); await sleep(300);
  ok(await p.$('.pn-in') == null && await p.$$eval('button.d', x => x.length) > 0, '30분 안엔 4자리 다시 안 물음');
  await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: path.join(OUT, '3_보낸뒤_폰.png') });
  ok(await p.$('[data-photo]') == null && await p.$('#picIn') == null, '종이 사진 버튼 없음 (앱으로만 작성)');
  ok(!p.errs.length, '오류 없음 ' + p.errs.join(' | '));
  console.log('⑥ 소장 · PC 한 달 표 네 폭');
  for (const w of [1000, 1093, 1288, 1440]) {
    const q = await page(b, { viewport: { width: w, height: 760 } }, 'boss', 'hub/misched/?p=sauna');
    await q.waitForSelector('table.g', { timeout: 5000 }).catch(() => {});
    const ov = await q.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(await q.$$eval('table.g tbody tr', x => x.length) === 5 && ov <= 0, w + 'px 사우나 한 달 표 5명 · 가로 넘침 없음 (' + ov + ')');
    if (w === 1288) {
      const v = await page(b, { viewport: { width: w, height: 760 } }, 'hk', 'hub/misched/?p=sauna', Object.assign({}, SEED, { 'misched/sauna_2026-12': Object.assign({}, SEED['misched/sauna_2026-12'], { sent: { at: 1764900000000, by: '반장' }, pub: { at: 1764900000000, by: '반장', rows: SEED['misched/sauna_2026-12'].rows } }) }));
      await v.waitForSelector('table.g', { timeout: 5000 }).catch(() => {});
      ok(await v.$$eval('table.g tbody tr', x => x.length) === 5 && await v.$$eval('td.c[data-r]', x => x.length) === 0, 'PC 보기(하우스키퍼): 완료본 한 달 표 · 고칠 칸 없음');
      await v.screenshot({ path: path.join(OUT, '5b_PC_보기_1288.png') }); await v.context().close();
    }
    if (w === 1000) {
      ok(await q.$$eval('tfoot td.low', x => x.length) > 0, '최소 인원(5) 모자란 날 빨간색');
      await q.click('td.c[data-r="s0"][data-d="2"]'); await q.click('.codes [data-c="/"]'); await sleep(900);
      ok((await doc(q, 'misched/sauna_2026-12')).rows[0].v[1] === '/' && (await doc(q, 'misched/sauna_2026-12')).updBy === '소장', 'PC 칸 고르기 저장 (소장)');
      for (const [id, g] of [['s0', '캐셔'], ['s1', '남탕'], ['s2', '여탕'], ['s3', '남탕'], ['s4', '여탕']]) { await q.click('td.nmc[data-person="' + id + '"]'); await q.selectOption('#pGrp', g); await q.click('.dlg [data-ok]'); await sleep(250); }
      await sleep(700); const sd = await doc(q, 'misched/sauna_2026-12');
      ok(sd.rows.map(r => r.grp).join() === '캐셔,남탕,남탕,여탕,여탕' && await q.$$eval('tbody td.nmc .job', x => x.length) === 5, '사우나 직무 캐셔 · 남탕 · 여탕 · 이름 옆 표시 · 직무 순서');
      ok(!/\b[ABC]\b/.test(await q.$$eval('tbody td.nmc', x => x.map(t => t.textContent).join(' '))), '사우나 이름 칸 알파벳 없음');
      console.log('  사우나 최소 인원 · 확정 막기');
      ok(/근무 인원이 모자란 날 \d+일/.test(await q.innerText('.lack')), '모자란 날 알림 (최소 5명)');
      await q.click('.pcbar [data-send]'); await q.waitForSelector('.dlg .ld');
      ok(/확정할 수 없어요/.test(await q.innerText('.dlg')), '확정 누르면 「인원 부족 · 확정할 수 없어요」');
      await q.screenshot({ path: path.join(OUT, '7_부족_안내_1000.png') });
      await q.click('.dlg .ld [data-lk]'); await sleep(200);
      ok(await q.$$eval('td.c.lk', x => x.length) === 5 && !(await doc(q, 'misched/sauna_2026-12')).sent, '날짜 누르면 그 날 칸 빨간 테두리 · 저장 안 됨');
      await q.click('[data-min]'); await q.fill('#minN', '4'); await q.fill('#minJ0', '1'); await q.fill('#minJ1', '1'); await q.fill('#minJ2', '1'); await q.click('.dlg [data-ok]'); await sleep(300);
      ok(/캐셔 1명/.test(await q.innerText('.lack')), '직무별 최소 (캐셔 1) → 캐셔 쉬는 날 부족');
      await q.screenshot({ path: path.join(OUT, '7_부족_직무_1000.png') });
      await q.click('[data-min]'); await q.fill('#minJ0', ''); await q.click('.dlg [data-ok]'); await sleep(300);
      ok(/다 찼어요/.test(await q.innerText('.lack')), '최소 인원 다 참 → 초록 알림');
      await q.click('.pcbar [data-send]'); await sleep(900);
      const sd2 = await doc(q, 'misched/sauna_2026-12'); ok(sd2.sent && sd2.pub && sd2.min === 4 && sd2.minJ.남탕 === 1, '다 차면 확정됨');
    }
    await q.screenshot({ path: path.join(OUT, '5_PC_' + w + '.png') });
    ok(!q.errs.length, w + ' 오류 없음 ' + q.errs.join(' | ')); await q.context().close();
  }
  for (const w of [1000, 1093, 1288, 1440]) {
    const q = await page(b, { viewport: { width: w, height: 760 } }, 'boss', 'hub/misched/?p=mihwa');
    await q.waitForSelector('[data-new]', { timeout: 5000 }); await q.click('[data-new]');
    await q.waitForSelector('table.g', { timeout: 5000 }).catch(() => {}); await sleep(300);
    const ov = await q.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const th = await q.$$eval('table.g thead th', x => x.slice(-4).map(t => t.textContent).join());
    ok(th === '주,연,공,대휴' && ov <= 0, w + 'px 미화 한 달 표 · 합계 칸 주 연 공 대휴 · 가로 넘침 없음 (' + ov + ')');
    if (w === 1288) {
      await q.click('td.c[data-d="3"]'); await q.click('.codes [data-c="공"]'); await sleep(200);
      await q.click('td.c[data-d="4"]'); await q.click('.codes [data-c="대휴"]'); await sleep(200);
    }
    await q.screenshot({ path: path.join(OUT, '5c_PC_미화_' + w + '.png') });
    ok(!q.errs.length, w + ' 미화 오류 없음 ' + q.errs.join(' | ')); await q.context().close();
  }
  { // 휴대폰 사우나: 부족 → 확정 누르면 안내 → 날짜 누르면 그 주 · 그 날
    const q = await page(b, PH, 'boss', 'hub/misched/?p=sauna'); await q.waitForSelector('.foot [data-send]');
    ok(/인원 부족 \d+일/.test(await q.innerText('.foot')), '휴대폰 확정 버튼 「인원 부족 · 확정 못 해요」');
    await q.screenshot({ path: path.join(OUT, '7_부족_폰.png') });
    await q.click('.foot [data-send]'); await q.waitForSelector('.dlg .ld'); await q.screenshot({ path: path.join(OUT, '7_부족_안내_폰.png') });
    await q.click('.dlg .ld [data-lk="20"]'); await sleep(300);
    ok(await q.$$eval('.d.lk', x => x.length) === 5 && /20일|14~20/.test(await q.innerText('.wchips button.on')), '20일 누르면 그 주로 · 그 날 빨간 테두리');
    await q.screenshot({ path: path.join(OUT, '7_부족_위치_폰.png') });
    ok(!q.errs.length, '휴대폰 사우나 오류 없음 ' + q.errs.join(' | ')); await q.context().close();
  }
  { // 12/5 사우나 실시간: 완료 안 해도 보기에 적힌 만큼 보이고, 다른 분이 적으면 새로고침 없이 바뀜
    console.log('⑥-3 사우나 실시간 공유');
    const q = await page(b, PH, 'crew', 'hub/misched/?p=sauna&tab=view', null, true);
    await q.waitForSelector('[data-tab="view"].on'); await q.waitForSelector('.p .d', { timeout: 5000 }).catch(() => {});
    ok(await q.$('.pill.live') && await q.$$eval('.p', x => x.length) === 5, '편성 완료 전에도 보기에 5명 · 「실시간」 표시');
    const remote = async (id, d, c) => q.evaluate(async ([id, d, c]) => {
      const u = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('store.js')); const M = await import(u);
      const D = JSON.parse(JSON.stringify(window.__seed['misched/sauna_2026-12'])); D.rows.find(r => r.id === id).v[d - 1] = c; D.upd = Date.now(); D.updBy = '근무자';
      await M.set('misched/sauna_2026-12', D);
    }, [id, d, c]);
    const W = await q.$$eval('.wchips [data-wi]', x => x.length); await q.click('.wchips [data-wi="0"]').catch(() => {});
    await remote('s1', 2, 'C'); await sleep(400);
    ok(await q.$eval('.d[data-r="s1"][data-d="2"] em', e => e.textContent) === 'C', '다른 분이 적은 칸이 보기에 바로 보임 (새로고침 없이)');
    await q.screenshot({ path: path.join(OUT, '9_사우나_실시간_보기_폰.png') });
    await q.click('[data-tab="edit"]'); await q.waitForSelector('.foot');
    await remote('s2', 3, '/'); await sleep(400);
    ok(await q.$eval('.d[data-r="s2"][data-d="3"]', e => e.classList.contains('chg') && e.querySelector('em').textContent === '/'), '편성 화면도 남이 적은 칸 바로 바뀜 · 테두리 표시');
    await q.click('.d[data-r="s0"][data-d="4"]'); await q.waitForSelector('.dlg .codes');
    await remote('s3', 4, 'A'); await sleep(300);
    ok(await q.$('.dlg .codes'), '카드 열려 있을 땐 화면 안 바꿈 (카드 유지)');
    await q.click('.dlg [data-c="B"]'); await sleep(900);
    const SD = await doc(q, 'misched/sauna_2026-12');
    ok(SD.rows[0].v[3] === 'B' && SD.rows[3].v[3] === 'A' && SD.rows[1].v[1] === 'C' && SD.rows[2].v[2] === '/', '내 칸(B) 저장 · 남의 칸 셋 그대로');
    ok(await q.$eval('.d[data-r="s3"][data-d="4"] em', e => e.textContent) === 'A', '카드 닫은 뒤 남의 칸도 화면에 보임');
    ok(W >= 4 && !q.errs.length, '실시간 오류 없음 ' + q.errs.join(' | ')); await q.context().close();
  }
  { // 12/5 사우나: 누구나 편성 (4자리 없음) · 새 달은 빈칸 · A B C 색 · 지우기 · 입력하면 바로 저장 · 동시에 적어도 남의 칸 안 지움
    console.log('⑥-2 사우나 빈칸 · 누구나 · 바로 저장');
    const s11 = Object.assign({}, SEED['misched/sauna_2026-12'], { ym: '2026-11', rows: SEED['misched/sauna_2026-12'].rows.map(r => Object.assign({}, r, { v: r.v.slice(0, 30) })) });
    const q = await page(b, PH, 'crew', 'hub/misched/?p=sauna', Object.assign({}, SEED, { 'misched/sauna_2026-12': null, 'misched/sauna_2026-11': s11 }));
    await q.waitForSelector('[data-tab="edit"]'); ok(!/🔒/.test(await q.innerText('[data-tab="edit"]')), '사우나 편성 탭 자물쇠 없음');
    await q.click('[data-tab="edit"]'); await q.waitForSelector('[data-new]'); ok(!(await q.$('.pin, #pinIn')), '4자리 안 물음');
    await q.click('[data-new]'); await sleep(900);
    let SD = await doc(q, 'misched/sauna_2026-12'); ok(SD && SD.rows.length === 5 && SD.rows.every(r => r.v.every(c => c === '')), '새 달 = 모두 빈칸 (A B C 미리 안 넣음)');
    const R0 = SD.rows[0].id, R1 = SD.rows[1].id, cell = d => '[data-r="' + R0 + '"][data-d="' + d + '"]';
    ok(!(await q.$('[data-save]')), '저장 버튼 없음 (입력하면 바로 저장)');
    await q.click(cell(3)); await q.waitForSelector('.dlg [data-clr]'); await q.click('.dlg [data-c="A"]'); await sleep(300);
    ok((await doc(q, 'misched/sauna_2026-12')).rows[0].v[2] === 'A', '누르자마자 저장 (A)');
    await q.evaluate(([k, id]) => { const d = window.__seed[k]; d.rows.find(r => r.id === id).v[4] = 'C'; d.upd = Date.now(); }, ['misched/sauna_2026-12', R1]);
    await q.click(cell(4)); await q.waitForSelector('.dlg .codes'); await q.click('.dlg [data-c="B"]'); await sleep(300);
    await q.click(cell(2)); await q.waitForSelector('.dlg .codes'); await q.click('.dlg [data-c="C"]'); await sleep(300);
    SD = await doc(q, 'misched/sauna_2026-12');
    ok(SD.rows[0].v[1] === 'C' && SD.rows[0].v[2] === 'A' && SD.rows[0].v[3] === 'B' && SD.rows[1].v[4] === 'C' && SD.updBy === '근무자', '다른 분이 적은 칸(C) 그대로 · 내 칸 A B C 저장 · 「근무자」');
    const bg = async d => q.$eval(cell(d), e => getComputedStyle(e).backgroundColor);
    ok(await bg(3) === 'rgb(255, 241, 194)' && await bg(4) === 'rgb(214, 241, 224)' && await bg(2) === 'rgb(231, 221, 250)', 'A 노랑 · B 초록 · C 보라');
    await q.screenshot({ path: path.join(OUT, '8_사우나_빈칸_폰.png') });
    await q.click(cell(3)); await q.waitForSelector('.dlg [data-clr]'); await q.screenshot({ path: path.join(OUT, '8_사우나_카드_폰.png') }); await q.click('.dlg [data-clr]'); await sleep(300);
    ok((await doc(q, 'misched/sauna_2026-12')).rows[0].v[2] === '', '지우기 = 빈칸');
    ok(!q.errs.length, '사우나 빈칸 오류 없음 ' + q.errs.join(' | ')); await q.context().close();
  }
  console.log('⑦ 허브 첫 화면 버튼');
  const h = await page(b, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }, 'boss', 'hub/');
  await h.waitForSelector('.hm-grid', { timeout: 6000 }).catch(() => {});
  ok(await h.$('[data-go="cs"]') != null, '「미화 / 사우나」 버튼');
  await h.click('[data-go="cs"]'); await sleep(500);
  ok(await h.$('a[href="./misched/?p=mihwa"]') && await h.$('a[href="./misched/?p=sauna"]'), '안에 미화 스케줄 · 사우나 스케줄');
  await h.screenshot({ path: path.join(OUT, '6_허브_미화사우나.png') });
  const k = await page(b, { viewport: { width: 390, height: 844 } }, 'hk', 'hub/');
  await k.waitForSelector('.hm-grid', { timeout: 6000 }).catch(() => {});
  ok(await k.$('[data-go="cs"]') != null, '하우스키퍼 계정에도 보임 (누구나)');
  await k.click('[data-go="cs"]'); await sleep(500);
  ok(await k.$('a[href="./misched/?p=mihwa"]') && await k.$('a[href="./misched/?p=sauna"]') && !(await k.$('a[href="./cs/"]')) && /근무표 보기/.test(await k.innerText('.hm-grid')), '하우스키퍼: 안에 미화 · 사우나 스케줄 보기 (근무자 앱 · 편성 설명 없음)');
  await k.screenshot({ path: path.join(OUT, '6b_허브_미화사우나_하우스키퍼.png') });
  console.log(`\n${pass} 통과 · ${fail} 실패 · 사진 ${OUT}`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
