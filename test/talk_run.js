// 📝 면담 기록 (2026-12-26) — node test/talk_run.js [사진 폴더] (가명). rm 저장소가 ../../rm 에 있어야 함
//   인사 화면 칸 · 4자리 · 새 기록 → 관리자 서명 등록 → 저장 → 근로자 서명 → 잠김 · 거부 · 정정 · 고치기 · 지우기 · 이력 · 찾기 · 인쇄 · 쓰던 글 이어쓰기 · 하우스키퍼 못 봄 · 네 폭 + 휴대폰 사진
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = process.argv[2] || '/tmp/talk_shots'; fs.mkdirSync(OUT, { recursive: true });
const FONTS = !!process.env.FONTS;   // 사진용: 진짜 글꼴 받기
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NOW = Date.now(), ymd = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10), D = n => ymd(NOW + n * 864e5), TODAY = D(0);
const BOSS = { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' }, HK = { uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' };
const SG = 'M 20 70 L 45 25 L 60 80 L 85 30 L 105 78 L 130 40 L 150 66 L 190 50 L 235 58', MS = 'M 30 30 L 60 85 L 95 28 L 120 80 L 160 45 L 220 60';
const T = (no, name, part, day, kind, o) => Object.assign({ no, name, part, hire: '2025-04-14', kind, day, t1: '14:00', t2: '14:25', place: '관리사무실', by: '소장', uid: BOSS.uid, att: '', fact: '', say: '', guide: '', plan: '', next: '', c1: '', c2: '', d1: '', d2: '', memo: '', msig: MS, at: Date.parse(day + 'T14:26:00+09:00'), st: 'ok', sig: SG, op: '', sat: Date.parse(day + 'T14:28:00+09:00') }, o);
const Y = TODAY.slice(0, 4);
const SEED = {
  'staff/a': { name: '김나래', job: '룸메이드', status: '재직', hired: '2025-04-14' }, 'staff/b': { name: '이다솜', job: '룸메이드', status: '재직', hired: '2024-09-02' }, 'staff/c': { name: '박라온', job: '정비보조', status: '재직' }, 'staff/d': { name: '한새봄', job: '하우스맨', status: '재직', hired: '2026-03-23' }, 'staff/e': { name: '옛사람', job: '룸메이드', status: '퇴사' },
  'leave_people/p1': { name: '최마루', hire: '2023-05-01' },
  'talks/t1': T(Y + '-001', '김나래', '룸메이드', D(-60), '근무 개선', { fact: '지난달 인스펙션에서 욕실 물기 4건, 비품 누락 3건이 지적됨.', say: '“급하게 하다 보니 놓친 것 같습니다.”', guide: '욕실 마무리 순서를 다시 설명하고 사진 예시를 보여 줌.', plan: '한 달 뒤까지 같은 지적을 절반으로 줄이기로 함.', next: D(-28) }),
  'talks/t2': T(Y + '-002', '김나래', '룸메이드', D(-28), '근무 개선', { fact: '앞선 면담 뒤 욕실 물기 3건, 비품 누락 2건이 다시 지적됨.', say: '“바쁜 날에는 마지막 확인을 빠뜨렸습니다.”', guide: '방을 나오기 전 확인표를 보며 점검하도록 안내하고 확인표를 드림.', plan: '한 달 동안 같은 지적 2건 이하로 줄이기로 함.', next: D(5) }),
  'talks/t3': T(Y + '-003', '한새봄', '하우스맨', D(-9), '근무 개선', { fact: '세 차례 근무 시작 20분 이상 지난 뒤 출근. 사전 연락은 한 번 있었음.', say: '“버스가 자주 늦어서 그랬고, 매번은 아니었습니다.”', guide: '늦을 때는 근무 시작 전에 전화로 알리도록 안내함.', plan: '한 달 동안 출근 시각을 함께 확인하기로 함.', next: D(-1), st: 'no', sig: '', why: '“매번은 아니라서 서명은 하지 않겠습니다.”', wit: '부소장' }),
  'talks/t4': T(Y + '-004', '박라온', '정비보조', D(-2), '고충 · 건의', { by: '부소장', fact: '린넨 카트 두 대의 바퀴가 뻑뻑해 짐이 많을 때 밀기 어렵다고 함.', say: '“카트를 바꿔 쓰는 것만으로도 나을 것 같아요.”', guide: '상태가 좋은 카트를 먼저 쓰도록 안내함.', plan: '바퀴 교체를 알아보고 결과를 알려 주기로 함.', st: 'wait', sig: '', sat: undefined, memo: '교체 견적 확인' })
};
Object.keys(SEED).forEach(k => Object.keys(SEED[k]).forEach(x => SEED[k][x] === undefined && delete SEED[k][x]));
async function open(b, w, h, u, url, pin) {
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1) });
  await ctx.addInitScript(([s, u, pin]) => {
    const kept = sessionStorage.getItem('seedx'); window.__seed = kept ? JSON.parse(kept) : s;
    addEventListener('pagehide', () => sessionStorage.setItem('seedx', JSON.stringify(window.__seed)));
    if (u) sessionStorage.setItem('fu', JSON.stringify(u)); if (pin) sessionStorage.setItem('hub_pin_ok', String(Date.now() + 9e5));
    window.UI = { ask: async () => true, isBad: () => false, say: async () => {}, input: async () => '새 이름' }; window.print = () => { window.__printed = document.title; };
  }, [SEED, u, pin]);
  await ctx.route('**/*', async route => {
    const url = route.request().url(); if (!url.startsWith(BASE)) return FONTS && /fonts\./.test(url) ? route.continue() : route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = url.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/'); if (!f || f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : /\.png$/.test(file) ? 'image/png' : 'application/json') + (/png$/.test(file) ? '' : '; charset=utf-8'), body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  ❌ ERR', String(e)); });
  p.on('console', m => { if (m.type() === 'error' && /규칙 거절/.test(m.text())) { fail++; console.log('  ❌ ' + m.text()); } });
  await p.goto(BASE + (url || 'hub/talk/')); await sleep(500); return p;
}
const DB = (p, k) => p.evaluate(k => Object.entries(window.__seed).filter(x => x[0].startsWith(k)).map(x => ({ p: x[0], d: x[1] })), k);
async function scribble(p) { const r = await (await p.$('#pad')).boundingBox(); await p.mouse.move(r.x + r.width * .15, r.y + r.height * .6); await p.mouse.down(); for (let i = 1; i <= 10; i++) await p.mouse.move(r.x + r.width * (.15 + i * .06), r.y + r.height * (i % 2 ? .3 : .7), { steps: 3 }); await p.mouse.up(); await sleep(60); }
const txt = (p, s) => p.innerText(s);
(async () => {
  const b = await chromium.launch();
  console.log('① 들어가기');
  let p = await open(b, 1288, 860, null, '', false);
  ok(/관리자 로그인/.test(await txt(p, '#main')), '로그인 전엔 로그인 화면'); await p.context().close();
  p = await open(b, 1288, 860, HK, '', true);
  ok(/소장 · 부소장만/.test(await txt(p, '#main')) && !/김나래/.test(await p.content()), '하우스키퍼 계정은 못 봄'); await p.context().close();
  p = await open(b, 1288, 860, BOSS, '', false);
  ok(await p.$('.pn-box') && !/김나래/.test(await txt(p, '#main')), '소장님도 4자리를 먼저 물음'); await p.context().close();
  p = await open(b, 1288, 860, BOSS, 'hub/#people', true); await sleep(500);
  ok(await p.$('a[href="./talk/"]'), '허브 인사 화면에 「면담 기록 열기」'); await p.context().close();
  p = await open(b, 1288, 860, HK, 'hub/#people', true); ok(!(await p.$('a[href="./talk/"]')), '하우스키퍼 허브에는 없음'); await p.context().close();

  console.log('② 목록');
  p = await open(b, 1288, 860, BOSS, '', true);
  ok((await p.$$('.row')).length === 4, '기록 4건');
  const todo = await txt(p, '.todo'); ok(/박라온/.test(todo) && /1일 지남/.test(todo) && /5일 뒤/.test(todo) && (await p.$$('.todo li')).length === 3, '챙길 일: 서명 대기 1 · 지난 약속 1 · 다가올 약속 1 (이미 다시 만난 약속은 빠짐)');
  await p.fill('#q', '카트'); ok((await p.$$('.row')).length === 1, '내용으로 찾기'); await p.fill('#q', '');
  await p.click('[data-kf="근무 개선"]'); ok((await p.$$('.row')).length === 3, '종류로 고르기'); await p.click('[data-kf=""]');
  await p.click('[data-tab=who]'); ok((await p.$$('.ppl button')).length === 3, '사람별 3명'); await p.click('[data-tab=date]');

  console.log('③ 새 기록 → 서명');
  await p.click('#add'); await sleep(100);
  ok(!/옛사람/.test(await txt(p, '#f-name')) && /최마루/.test(await txt(p, '#f-name')), '명단: 퇴사한 분 빠짐 · 연차 명단 합침');
  await p.selectOption('#f-name', '김나래'); await p.click('[data-kind="계약 만료 · 갱신"]');
  ok(/앞선 면담 2회/.test(await txt(p, '#past')), '앞선 면담 횟수');
  await p.fill('#f-c1', '2026-04-14 ~ 2027-04-13'); await p.selectOption('#f-c2', '계약 만료로 종료');
  await p.fill('#f-fact', '항상 불성실함'); ok(/느낌으로/.test(await txt(p, '[data-tip=fact]')), '느낌 말 알림');
  await p.fill('#f-fact', '앞선 두 번의 면담 뒤에도 같은 지적 4건 확인.'); ok(!(await txt(p, '[data-tip=fact]')), '고치면 알림 사라짐');
  await p.fill('#f-say', '“결과는 이해하지만 아쉽습니다.”'); await p.fill('#f-guide', '의견이 있으면 일주일 안에 말하거나 글로 낼 수 있다고 안내함.'); await p.fill('#f-memo', '비밀메모');
  await p.reload(); await sleep(500); ok(await p.inputValue('#f-guide') !== '' && await p.inputValue('#f-name') === '김나래', '새로고침해도 쓰던 글 그대로');
  ok(!/비밀메모/.test(await txt(p, '#lp')), '미리 보기 종이에 메모 없음');
  await p.click('#save'); await sleep(200); ok(/서명을 한 번 등록/.test(await txt(p, '#over')), '처음엔 관리자 서명 등록');
  await scribble(p); await p.click('#ok'); await sleep(400);
  ok(/김나래 님, 내용을 읽고/.test(await txt(p, '#over')) && !/비밀메모/.test(await txt(p, '#over')), '저장되고 근로자 서명 화면 (메모 안 보임)');
  await p.screenshot({ path: OUT + '/sign_1288.png' });
  await p.click('#ok'); ok(/서명 칸/.test(await txt(p, '.toast')), '빈 서명은 안 됨');
  await scribble(p); await p.fill('#op', '수고하셨습니다'); await p.click('#ok'); await sleep(300);
  ok(/기기를 소장님께/.test(await txt(p, '#over')), '끝나면 기기 돌려주기 화면'); await p.click('#fin');
  let r = (await DB(p, 'talks/')).find(x => x.d.kind === '계약 만료 · 갱신').d;
  ok(r.st === 'ok' && r.no === Y + '-005' && r.sig && r.msig && r.sat && r.op === '수고하셨습니다' && r.hire === '2025-04-14', '저장된 값 (번호 005 · 서명 둘 · 시각 · 의견)');
  ok(!(await p.$('[data-edit]')) && !(await p.$('[data-del]')) && await p.$('[data-fix]'), '잠긴 뒤 고치기 · 지우기 단추 없음');
  await p.click('[data-fix]'); await p.fill('#tx', '같은 지적은 4건이 아니라 3건.'); await p.click('#ok'); await sleep(300);
  ok(/정정 기록[\s\S]*3건/.test(await txt(p, '.sheet')) && (await DB(p, 'talks/')).some(x => /\/fix\//.test(x.p)), '정정은 아래에 덧붙음');
  await p.click('[data-print]'); await sleep(50); ok(/^면담기록_/.test(await p.evaluate(() => window.__printed)) && !/비밀메모/.test(await p.$eval('#print', e => e.textContent)), '인쇄 (파일 이름 · 메모 없음)');
  await p.click('.view [data-go^="#p/"]'); await sleep(200); ok((await p.$$('.sheet .hs tbody tr')).length === 3 && /정정 기록 1건/.test(await txt(p, '.sheet')), '이력 한 장: 3회 · 정정 표시');
  await p.click('[data-newfor]'); await sleep(100); await p.click('[data-clear]'); await p.selectOption('#f-name', '이다솜'); await p.fill('#f-fact', '최근 3개월 결근 없음.'); await p.click('#save'); await sleep(400);
  ok(/이다솜 님, 내용을/.test(await txt(p, '#over')), '두 번째부터는 관리자 서명 안 물음');

  console.log('④ 거부 · 고치기 · 지우기');
  await p.click('#no'); await p.click('#ok'); ok(/모두 적어/.test(await txt(p, '.toast')), '거부는 이유 · 함께 있던 사람 필수');
  await p.fill('#why', '생각해 보겠다고 함'); await p.fill('#wit', '부소장'); await p.click('#ok'); await sleep(300);
  r = (await DB(p, 'talks/')).find(x => x.d.name === '이다솜').d; ok(r.st === 'no' && r.sat && r.wit === '부소장', '거부 기록');
  await p.goto(BASE + 'hub/talk/#r/t4'); await sleep(200); await p.click('[data-edit]'); await sleep(100); await p.fill('#f-plan', '새 카트를 들이기로 함.'); await p.click('#save'); await sleep(400);
  r = (await DB(p, 'talks/t4'))[0].d; ok(r.plan === '새 카트를 들이기로 함.' && r.by === '부소장' && r.no === Y + '-004' && r.st === 'wait', '서명 전엔 고치기 (쓴 사람 · 번호 그대로)');
  await p.click('#later'); await p.click('[data-del]'); await sleep(300); ok(!(await DB(p, 'talks/t4')).length, '서명 전엔 지우기');
  await p.click('#add'); await sleep(100); await p.fill('#f-fact', 'x'); await p.click('#save'); ok(/이름을 골라/.test(await txt(p, '.toast')), '이름 없으면 저장 안 됨');
  await p.selectOption('#f-name', '박라온'); await p.evaluate(() => { window.__deny = () => true; }); await p.click('#save'); await sleep(300);
  ok(/쓴 글은 그대로/.test(await txt(p, '.toast')) && await p.inputValue('#f-fact') === 'x', '저장 실패해도 글 그대로'); await p.context().close();

  console.log('⑤ 네 폭 · 휴대폰 · A4');
  for (const [w, h] of [[1000, 800], [1093, 800], [1288, 860], [1440, 900], [390, 844]]) {
    p = await open(b, w, h, BOSS, '', true); let over = 0;
    for (const [n, hash] of [['list', '#'], ['new', '#new'], ['rec', '#r/t2'], ['no', '#r/t3'], ['per', '#p/' + encodeURIComponent('김나래')]]) {
      await p.evaluate(x => { location.hash = x; }, hash); await sleep(250); if (FONTS) await p.evaluate(() => document.fonts.ready);
      if (n === 'new') { await p.selectOption('#f-name', '이다솜'); await p.fill('#f-fact', '최근 3개월 결근 없음. 인스펙션 지적 1건, 당일 고침.'); await p.fill('#f-say', '“주말 근무가 이어질 때가 조금 힘듭니다.”'); await p.evaluate(() => scrollTo(0, 0)); }
      over = Math.max(over, await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await p.screenshot({ path: OUT + '/' + n + '_' + w + '.png' });
    }
    ok(over <= 0, w + 'px 가로 넘침 없음');
    if (w === 1288) for (const [n, hash] of [['면담기록', '#r/t3'], ['면담이력', '#p/' + encodeURIComponent('김나래')]]) {
      await p.evaluate(x => { location.hash = x; }, hash); await sleep(300); const f = OUT + '/' + n + '.pdf'; await p.pdf({ path: f, preferCSSPageSize: true, printBackground: true });
      ok((fs.readFileSync(f).toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length === 1, n + ' A4 한 장');
    }
    await p.context().close();
  }
  await b.close(); console.log('\n통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
