// ✍️ 서명 받기 (2026-12-13) — node test/sign_run.js [사진 폴더] (가명). rm 저장소가 ../../rm 에 있어야 함
//   허브: 새 서명 받기(교육 · 파트 고르기 · 빼기 · 이름 쓰기) → 링크 · QR · 메이드 알림(공지 hub-sign-…)
//   근로자: 링크 → 이름 → 확인 칸 → 손가락 서명 → 제출 (같은 휴대폰 다시 열면 「서명했어요」)
//   메이드: 정비 레포트 알림 「서명하러 가기」 → 이름 고르기 없이 서명 → 돌아가면 알림 안 뜸
//   관리자 기기 돌려가며 받기 · 서명부 인쇄 · 서약서 1인 1장 · 마감하면 서명 못 함 · 4가지 폭 사진
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/sign_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ymd = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
const TODAY = ymd(Date.now()), YM = TODAY.slice(0, 7);
const BOSS = { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' };
const SEED = {
  'staff/a': { name: '가람', job: '룸메이드', status: '재직' }, 'staff/b': { name: '나래', job: '룸메이드', status: '재직' },
  'staff/c': { name: '다 솜', job: '룸메이드', status: '재직' }, 'staff/d': { name: '라온', job: '룸메이드', status: '퇴사' },
  'staff/e': { name: '마루', job: '정비보조', status: '재직' }, 'staff/f': { name: '바다', job: '하우스맨', status: '재직' },
  ['misched/mihwa_' + YM]: { rows: [{ name: '새봄' }, { name: '아름' }] }, ['misched/sauna_' + YM]: { rows: [{ name: '자람' }, { name: '가람' }] },
  'devices/uidMaid': { name: '가람', date: TODAY }, 'devices/uidOld': { name: '차돌', date: '2026-01-01' }, 'devices/uidNew': { name: '파랑', date: TODAY },
  'leave_people/p1': { name: '타래', hire: '2020-01-01' }, 'leave_people/p2': { name: '차돌', hire: '2019-01-01', quit: '2026-03-31' }, 'leave_people/p3': { name: '하윤', grp: 'hk', hire: '2021-01-01' }, ['days/' + TODAY]: { label: '오늘', maids: ['가람', '나래'] },
  ['days/' + TODAY + '/plans/가람']: { rooms: [{ room: '1201', tags: [], note: '', due: '', after: '', memo: '' }] }
};
async function ctxOf(b, vp, seed, o) {
  o = o || {};
  const ctx = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', deviceScaleFactor: 1 }, vp));
  await ctx.addInitScript(([s, a, u, ls]) => {
    const kept = sessionStorage.getItem('seedx'); window.__seed = kept ? JSON.parse(kept) : s; window.__live = 1;
    addEventListener('pagehide', () => { try { sessionStorage.setItem('seedx', JSON.stringify(window.__seed)); } catch (e) {} });
    if (a) window.__anonUid = a; if (u && !sessionStorage.getItem('fu')) sessionStorage.setItem('fu', JSON.stringify(u));
    window.UI = { ask: async () => true, isBad: () => false, say: async () => {} }; window.print = () => { window.__printed = (window.__printed || 0) + 1; };
    if (ls) Object.keys(ls).forEach(k => localStorage.setItem(k, ls[k]));
  }, [seed, o.anon || '', o.user || null, o.ls || null]);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => { p.errs.push(String(e)); fail++; console.log('  ❌ ERR', String(e)); });
  p.on('console', m => { if (m.type() === 'error' && /규칙 거절/.test(m.text())) { fail++; console.log('  ❌ ' + m.text()); } });
  return p;
}
const seedOf = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__seed)));
async function draw(p) {   // 서명 칸에 손가락(마우스)으로 지그재그
  const c = await p.$('#pad'); const r = await c.boundingBox();
  await p.mouse.move(r.x + r.width * .15, r.y + r.height * .6); await p.mouse.down();
  for (let i = 1; i <= 12; i++) await p.mouse.move(r.x + r.width * (.15 + i * .055), r.y + r.height * (i % 2 ? .3 : .7), { steps: 3 });
  await p.mouse.up(); await sleep(100);
}
async function signAs(p, name) {
  if (name) { await p.click('.names button[data-name="' + name + '"]'); await sleep(150); }
  ok(await p.$eval('#send', b => b.disabled) && !(await p.$('#agree')), '서명 전엔 제출 못 누름 · 확인 칸 없음');
  await draw(p);
  ok(!(await p.$eval('#send', b => b.disabled)), '서명하면 제출 켜짐');
  await p.click('#send'); await p.waitForSelector('.done', { timeout: 5000 });
}
(async () => {
  const b = await chromium.launch();
  let seed = JSON.parse(JSON.stringify(SEED)), id = '';
  // ---------- 1. 허브: 새 서명 받기
  { const p = await ctxOf(b, { viewport: { width: 1288, height: 900 } }, seed, { user: BOSS });
    await p.goto(BASE + 'hub/sign/'); await p.waitForSelector('a[href="#new"]', { timeout: 6000 });
    ok(/아직 만든 서명 요청이 없어요/.test(await p.textContent('main')), '처음엔 빈 목록 안내');
    await p.click('a[href="#new"]'); await p.waitForSelector('#f-title');
    await p.screenshot({ path: OUT + '/1_새서명_빈칸_1288.png', fullPage: true });
    ok(!(await p.$('[data-kind]')) && !(await p.$('#f-body')) && !(await p.$('#f-place')) && !(await p.$('#f-due')), '새 서명 = 제목 · 대상만 (종류 · 날짜 · 내용 · 마감 칸 없음)');
    await p.fill('#f-title', '12월 산업안전 보건교육');
    await p.click('[data-save]'); await sleep(150);
    ok(/서명받을 분을 골라/.test(await p.textContent('main')), '대상 없이 저장하면 안내');
    await p.click('[data-part="룸메이드"]'); await sleep(100);
    const rm = await p.$$eval('.pp button', bs => bs.map(x => x.textContent));
    ok(rm.join(',') === '가람,나래,다솜,타래,파랑', '룸메이드 = 직원 명단 재직 + 연차 명단 + 등록 휴대폰 (퇴사 라온 · 퇴사일 지난 차돌 없음): ' + rm.join(','));
    await p.click('[data-off="타래"]'); await p.click('[data-off="파랑"]'); await sleep(80);
    await p.click('[data-part="미화"]'); await sleep(100);
    await p.click('[data-off="나래"]'); await sleep(100);
    await p.fill('#f-extra', '하늘, 가람'); await sleep(50);
    ok(/4명/.test(await p.textContent('.card:nth-of-type(2) h2')), '대상 4명 (가람 · 다솜 · 새봄 · 아름 + 하늘 = 빼기 · 겹침 반영)' + (await p.textContent('.card:nth-of-type(2) h2')));
    for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(60); await p.screenshot({ path: OUT + '/2_새서명_채움_' + w + '.png', fullPage: true }); }
    await p.setViewportSize({ width: 1288, height: 900 });
    await p.click('[data-save]'); await p.waitForSelector('.share', { timeout: 5000 });
    const s = await seedOf(p); const k = Object.keys(s).filter(x => /^sign_req\/[^/]+$/.test(x))[0]; id = k.split('/')[1]; const r = s[k];
    ok(r && r.kind === 'sign' && r.open === true && /^\d{4}-\d{2}-\d{2}$/.test(r.due) && r.due > r.day && r.popup === true && r.by === '소장', '요청 저장 (교육 · 진행 중 · 만든 분)');
    ok(JSON.stringify(r.names) === JSON.stringify(['가람', '다솜', '새봄', '아름', '하늘']), '명단: ' + JSON.stringify(r.names));
    ok(r.part['다솜'] === '룸메이드' && r.part['새봄'] === '미화' && r.part['하늘'] === '기타', '파트 기록');
    ok(/^s\d{6}[a-z2-9]{8}$/.test(id), '요청 번호는 짐작 못 하게 (' + id + ')');
    const n = s['notices/hub-sign-' + id];
    ok(n && n.sign === id && n.popup && JSON.stringify(n.targets) === '["가람","다솜"]' && n.to === r.due, '메이드 알림 공지 = 룸메이드 대상만 · 마감까지');
    ok(/go\.html\?id=/.test(await p.inputValue('#url')) && !!(await p.$('.qr svg')), '링크 · QR 보임');
    await p.click('.qr'); await sleep(100); ok(!!(await p.$('.qrbig svg')), 'QR 크게'); await p.screenshot({ path: OUT + '/3_QR_크게_1288.png' });
    await p.click('.qrbig'); await sleep(100);
    seed = s; await p.context().close(); }
  // ---------- 2. 근로자 (링크 · 익명)
  { const p = await ctxOf(b, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, seed, { anon: 'uidW1' });
    await p.goto(BASE + 'hub/sign/go.html?id=' + id); await p.waitForSelector('.names button');
    ok((await p.$$('.names button')).length === 5, '이름 5개');
    await p.screenshot({ path: OUT + '/4_근로자_이름고르기_폰.png', fullPage: true });
    await p.fill('#q', '새'); await sleep(100);
    ok((await p.$$eval('.names button', bs => bs.map(x => x.dataset.name))).join() === '새봄', '이름 찾기');
    // 1/2 한글 조합: 진짜 자판처럼 조합 중인 글자를 보냄 (칸을 새로 그리면 조합이 끊겨 「ㅅㅐㅂㅗㅁ」)
    const NM = () => p.$$eval('.names button', bs => bs.map(x => x.dataset.name).join());
    const ime = await p.context().newCDPSession(p); const comp = t => ime.send('Input.imeSetComposition', { text: t, selectionStart: t.length, selectionEnd: t.length });
    await p.fill('#q', ''); await p.click('#q'); await p.evaluate(() => { window.__q = document.getElementById('q'); });
    for (const t of ['ㅅ', '시', '사', '새', '샙']) await comp(t);
    ok(await p.inputValue('#q') === '샙' && await NM() === '새봄', '조합 중 「샙」 → 새봄: ' + await p.inputValue('#q') + ' / ' + await NM());
    await ime.send('Input.insertText', { text: '새' }); for (const t of ['ㅂ', 'ㅂㆍ', '보', '봄']) await comp(t); 
    ok(await p.inputValue('#q') === '새봄' && await NM() === '새봄' && await p.evaluate(() => window.__q === document.getElementById('q')), '한글이 안 흩어짐 · 입력 칸 그대로: ' + await p.inputValue('#q'));
    await p.screenshot({ path: OUT + '/4b_근로자_이름치기_폰.png', fullPage: true });
    await ime.send('Input.insertText', { text: '봄' }); ok(await p.inputValue('#q') === '새봄', '조합 끝 = 새봄');
    for (const [t, want] of [['ㅅㅂ', '새봄'], ['ㄱㄹ', '가람'], ['가ㄹ', '가람'], ['갈', '가람'], ['다소', '다솜'], ['ㅅㆍ', '다솜,새봄'], ['김', ''], ['', '가람,다솜,새봄,아름,하늘']]) { await p.fill('#q', t); const g = await NM(); ok(g === want, '찾기 「' + t + '」 → ' + (g || '없음')); }
    await p.fill('#q', 'ㅅㅂ'); await p.screenshot({ path: OUT + '/4c_근로자_초성_폰.png', fullPage: true });
    await p.fill('#q', ''); await p.click('#q'); await comp('새');   // 조합이 안 끝난 채로 이름을 누름
    await p.click('.names button[data-name="새봄"]'); await sleep(150);
    ok(/산업안전/.test(await p.textContent('main')) && !/지하 교육장|미끄럼/.test(await p.textContent('main')) && !(await p.$('#agree')), '제목만 · 장소 · 내용 · 확인 칸 없음 (서명만)');
    await draw(p);
    await p.screenshot({ path: OUT + '/5_근로자_서명_폰.png', fullPage: true });
    await p.click('#send'); await p.waitForSelector('.done');
    const s = await seedOf(p), d = s['sign_req/' + id + '/by/새봄'];
    ok(d && d.name === '새봄' && /^M \d+ \d+ L/.test(d.sig) && d.how === 'link' && d.uid === 'uidW1' && d.at > 0, '서명 저장 (선 · 방법 링크 · 내 uid · 서버 시각)');
    await p.screenshot({ path: OUT + '/6_근로자_완료_폰.png' });
    await p.reload(); await p.waitForSelector('.done'); ok(/새봄/.test(await p.textContent('.done')), '같은 휴대폰 다시 열면 「서명했어요」');
    seed = s; await p.context().close(); }
  // ---------- 3. 메이드: 정비 레포트 알림 → 서명
  { const p = await ctxOf(b, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, seed, { anon: 'uidMaid', ls: { ['rm2_ackscan_가람']: TODAY } });
    await p.goto(BASE + 'rm/app/'); await p.waitForSelector('.npanel', { timeout: 8000 });
    const a = await p.$('.npanel a.big');
    ok(a && /서명하러 가기/.test(await a.textContent()) && /\/hub\/sign\/go\.html\?id=.+&n=%EA%B0%80%EB%9E%8C&from=rm/.test(await a.getAttribute('href')), '정비 레포트 알림에 「서명하러 가기」 (내 이름)');
    await p.screenshot({ path: OUT + '/7_정비레포트_알림_폰.png' });
    await a.click(); await p.waitForSelector('#pad', { timeout: 6000 });
    ok(!(await p.$('.names')) && /성명 가람/.test(await p.textContent('.me')) && !(await p.$('[data-act="rename"]')), '이름 고르기 없이 내 이름으로 · 바꾸기 없음');
    await signAs(p, '');
    const s = await seedOf(p); ok(s['sign_req/' + id + '/by/가람'] && s['sign_req/' + id + '/by/가람'].how === 'maid', '메이드 서명 저장 (방법 정비 레포트)');
    ok(await p.evaluate(i => !!JSON.parse(localStorage.getItem('rm2_acks_가람') || '{}')['hub-sign-' + i], id), '이 휴대폰 알림 확인 표시');
    await p.click('.done a.go'); await p.waitForSelector('.clkband, .room, main', { timeout: 8000 }); await sleep(1200);
    ok(!(await p.$('.npanel')), '정비 레포트로 돌아가면 알림 안 뜸');
    seed = s; await p.context().close(); }
  // ---------- 4. 관리자 기기 돌려가며 받기 + 현황 · 인쇄
  for (const w of [1000, 1093, 1288, 1440]) {
    const p = await ctxOf(b, { viewport: { width: w, height: 900 } }, seed, { user: BOSS });
    await p.goto(BASE + 'hub/sign/#r/' + id); await p.waitForSelector('.sum4');
    if (w === 1288) {
      ok((await p.$$eval('.sum4 b', x => x.map(e => e.textContent))).join() === '5,2,3', '현황 대상 5 · 서명 2 · 아직 3');
      await p.click('a[href^="go.html"]'); await p.waitForSelector('.names button');
      ok((await p.$$('.names button:disabled')).length === 2, '돌려가며 받기: 서명한 2명은 ✓ 로 막힘');
      await signAs(p, '하늘');
      ok(/다음 분/.test(await p.textContent('.done')), '다음 분 단추'); await p.click('[data-act="next"]'); await p.waitForSelector('.names button');
      ok((await p.$$('.names button:disabled')).length === 3, '다음 분 화면에서 3명 ✓');
      seed = await seedOf(p); ok(seed['sign_req/' + id + '/by/하늘'].how === 'tablet', '방법 = 관리자 기기');
      await p.goto(BASE + 'hub/sign/#r/' + id); await p.waitForSelector('.sum4'); await p.click('[data-filt="done"]'); await sleep(100);
      ok((await p.$$('table.ls .sigimg')).length === 3, '서명함 3명 서명 그림');
      await p.click('[data-print="all"]'); await sleep(200);
      ok(await p.evaluate(() => window.__printed) === 1 && (await p.$$('#print table.sg50 tbody tr')).length === 25 && (await p.$$('#print table.sg50 td.no')).length === 50 && (await p.$$('#print .sigimg')).length === 3 && !(await p.$('#print .info')), '서명부 = 순번 · 이름 · 서명만, 한 장 50칸(25줄 × 두 단) · 서명 3개 · 교육 정보 없음');
      await p.emulateMedia({ media: 'print' }); await p.pdf({ path: OUT + '/8_서명부.pdf', preferCSSPageSize: true }).catch(() => {}); await p.screenshot({ path: OUT + '/8_서명부_인쇄모양.png', fullPage: true }); await p.emulateMedia({ media: 'screen' });
      // 목록
      await p.goto(BASE + 'hub/sign/'); await p.waitForSelector('.rq'); ok(/3 \/ 5/.test(await p.textContent('.rq')), '목록 3 / 5');
      await p.screenshot({ path: OUT + '/9_목록_1288.png' });
      await p.goto(BASE + 'hub/sign/#r/' + id); await p.waitForSelector('.sum4');
    }
    await p.screenshot({ path: OUT + '/10_현황_' + w + '.png', fullPage: true });
    const over = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1); ok(!over, w + 'px 가로 넘침 없음');
    await p.context().close();
  }
  // ---------- 5. 고치기 (서명 있으면 제목 · 내용 잠김) · 마감 → 서명 못 함 · 알림 내려감
  { const p = await ctxOf(b, { viewport: { width: 1288, height: 900 } }, seed, { user: BOSS });
    await p.goto(BASE + 'hub/sign/#e/' + id); await p.waitForSelector('#f-title');
    ok(await p.$eval('#f-title', i => i.disabled), '서명 있으면 제목 잠김');
    ok(/하늘/.test(await p.inputValue('#f-extra')), '쓰기 칸 이름 그대로');
    await p.click('[data-part="미화"]'); await sleep(80);   // 미화 빼도 서명한 새봄은 남음
    await p.click('[data-save]'); await p.waitForSelector('.share');
    let s = await seedOf(p); const r = s['sign_req/' + id];
    ok(r.names.indexOf('새봄') >= 0 && r.names.indexOf('아름') < 0 && r.title === '12월 산업안전 보건교육', '서명한 분은 안 빠짐 · 안 한 분만 빠짐 · 제목 그대로');
    await p.click('[data-open="0"]'); await sleep(300);
    s = await seedOf(p); ok(s['sign_req/' + id].open === false && !s['notices/hub-sign-' + id], '마감 = 닫힘 · 메이드 알림 내려감');
    seed = s; await p.context().close(); }
  { const p = await ctxOf(b, { viewport: { width: 390, height: 844 } }, seed, { anon: 'uidW2' });
    await p.goto(BASE + 'hub/sign/go.html?id=' + id); await sleep(800);
    ok(/마감된 서명/.test(await p.textContent('main')), '마감 뒤 링크 = 마감 안내'); await p.context().close(); }
  // ---------- 6. 서약서 1인 1장
  const pid = 'p261213oldpledge';   // 예전에 만든 서약서 요청 (종류 고르기는 없어졌지만 1인 1장 인쇄는 그대로)
  seed['sign_req/' + pid] = { kind: 'pledge', title: '고객 정보 보호 서약서', body: '본인은 객실 정비 중 알게 된 고객의 개인 정보와 소지품 정보를 외부에 알리지 않으며, 습득물은 즉시 사무실에 신고할 것을 서약합니다.', day: '2026-12-13', time: '', place: '', lead: '', due: '2026-12-20', names: ['마루'], part: { 마루: '정비보조' }, parts: ['정비보조'], off: [], extra: '', popup: false, open: true, by: '소장', at: 1 };
  { const p = await ctxOf(b, { viewport: { width: 1288, height: 900 } }, seed, { user: BOSS });
    await p.goto(BASE + 'hub/sign/#r/' + pid); await p.waitForSelector('.share');
    await p.click('a[href^="go.html"]'); await signAs(p, '마루');
    await p.goto(BASE + 'hub/sign/#r/' + pid); await p.waitForSelector('.sum4');
    await p.click('[data-print="one"]'); await sleep(200);
    ok((await p.$$('#print .pg.one')).length === 1 && /서약합니다/.test(await p.textContent('#print')) && !!(await p.$('#print .pg.one .sigimg')), '1인 1장 = 서명한 1명 · 전문 · 서명');
    await p.emulateMedia({ media: 'print' }); await p.screenshot({ path: OUT + '/11_서약서_1인1장.png', fullPage: true }); await p.emulateMedia({ media: 'screen' });
    await p.click('[data-delreq]'); await sleep(400);
    const s2 = await seedOf(p); ok(!Object.keys(s2).some(x => x.indexOf('sign_req/' + pid) === 0), '지우기 = 요청 · 서명 모두 지움');
    await p.context().close(); }
  // ---------- 7. 하우스키퍼 계정은 못 봄
  { const p = await ctxOf(b, { viewport: { width: 1288, height: 900 } }, seed, { user: { uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' } });
    await p.goto(BASE + 'hub/sign/'); await sleep(600); ok(/소장 · 부소장만/.test(await p.textContent('main')), '하우스키퍼 계정 = 로그인 안내'); await p.context().close(); }
  await b.close();
  console.log('\n' + (fail ? '❌' : '✅') + ' 통과 ' + pass + ' · 실패 ' + fail + ' · 사진 ' + OUT);
  process.exit(fail ? 1 : 0);
})();
