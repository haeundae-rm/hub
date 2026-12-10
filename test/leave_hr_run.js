// 🧾 연차 관리 ← 입퇴사 서류 (2026-12-10 소장님 「입사일은 입퇴사 앱에서 가져오면 되지 않나 · 사직서 쓰면 빼 줘」)
//   node test/leave_hr_run.js [사진 폴더]   (가명)
//   ① 정비 배정에 처음 나온 이름이 입퇴사 서류(staff, 룸메이드)에 있으면 근로계약 입사일로 자동 등록 → 위 노란 칸에서 빠짐
//   ② 서류에 없는 이름 · 같은 이름 둘은 그대로 노란 칸 (점선)
//   ③ 명단 입사일 빈칸 → 서류 입사일로 채움 (이미 적힌 입사일은 안 바꿈, 창에 「서류와 달라요」만)
//   ④ 사직서 퇴사일 → 퇴사일 칸 자동 · 지난 분은 현황 · 명단에서 「퇴사한 분」 접기로 빠짐 · 퇴사 예정은 배지
//   ⑤ 서류가 넣은 퇴사일은 서류 정정을 따라감 · 사직 취소면 지움 · 손으로 적은 퇴사일은 안 건드림
//   ⑥ 두 번 열어도 다시 쓰지 않음 · 하우스키핑은 안 건드림
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/leave_hr_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const add = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const P = (o) => Object.assign({ pre: false, target: true, alias: [], minus: 0, quit: '' }, o);
const SEED = () => ({
  'leave_people/p1': P({ name: '가람', hire: '' }),                                         // 입사일 빈칸 → 서류로
  'leave_people/p2': P({ name: '나래', hire: '2022-03-02', pre: true }),                     // 사직서 (지난 날) → 빠짐
  'leave_people/p3': P({ name: '다솜', hire: '2019-05-01' }),                                // 사직서 (앞으로) → 퇴사 예정 배지
  'leave_people/p4': P({ name: '보람', hire: '2023-01-02', quit: '2026-01-31' }),            // 손으로 적은 퇴사일 → 서류와 달라도 안 바꿈
  'leave_people/p5': P({ name: '새봄', hire: '2024-02-01', quit: add(TODAY, 5), quitSrc: 'hr' }),   // 서류가 넣었는데 사직 취소 → 지움
  'leave_people/p6': P({ name: '한빛', hire: '2021-07-01', alias: ['빛나'] }),               // 서류 입사일과 다름 → 그대로, 창에 표시
  'leave_people/p7': P({ name: '하늘', hire: '2020-01-01', grp: 'hk', part: '하우스', pre: true }),   // 하우스키핑 → 안 건드림
  'staff/s1': { name: '가람', job: '룸메이드', status: '재직', hired: '2025-04-07' },
  'staff/s2': { name: '나래', job: '룸메이드', status: '퇴사', hired: '2022-03-02', left: add(TODAY, -3) },
  'staff/s3': { name: '다솜', job: '룸메이드', status: '재직', hired: '2019-05-01', left: add(TODAY, 20) },
  'staff/s4': { name: '보람', job: '룸메이드', status: '퇴사', hired: '2023-01-02', left: '2026-02-28' },
  'staff/s5': { name: '새봄', job: '룸메이드', status: '재직', hired: '2024-02-01' },
  'staff/s6': { name: '빛나', job: '룸메이드', status: '재직', hired: '2021-06-15' },
  'staff/s7': { name: '라온', job: '룸메이드', status: '재직', hired: add(TODAY, -8) },        // 신입 → 자동 등록
  'staff/s8': { name: '바다', job: '룸메이드', status: '재직', hired: '2025-01-01' },         // 같은 이름 둘 → 자동 안 함
  'staff/s9': { name: '바다', job: '룸메이드', status: '입사 진행', hired: add(TODAY, -2) },
  'staff/s10': { name: '하늘', job: '룸메이드', status: '퇴사', hired: '2020-01-01', left: add(TODAY, -10) },  // 하우스키핑 하늘 ≠ 이 줄
  'staff/s11': { name: '사랑', job: '미화', status: '재직', hired: add(TODAY, -5) },          // 룸메이드 아님
  ['days/' + TODAY]: { maids: ['가람', '라온', '마루', '바다', '사랑', '한빛'] }
});
async function page(b, vp, seed) {
  const ctx = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', deviceScaleFactor: 1 }, vp));
  await ctx.addInitScript(s => { if (!sessionStorage.getItem('seeded')) { window.__seed = s; sessionStorage.setItem('seeded', '1'); } else window.__seed = JSON.parse(sessionStorage.getItem('seed2') || 'null') || s; window.__hubFast = 1; localStorage.clear(); if (!sessionStorage.getItem('fu')) sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'x+admin@x' })); sessionStorage.setItem('hub_pin_ok', String(Date.now() + 9e5)); }, seed);
  await ctx.route('**/*', async route => {
    const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    if (!ROOT[app]) return route.fulfill({ status: 404, body: 'nf' });
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app], f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = []; p.dlg = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('dialog', d => { p.dlg.push(d.message()); d.accept(); });
  await p.goto(BASE + 'hub/leave/'); await p.waitForSelector('#tabs', { state: 'visible' }); await sleep(400); return p;
}
const seedOf = (p) => p.evaluate(() => JSON.parse(JSON.stringify(window.__seed)));
const lp = (S, name) => Object.keys(S).filter(k => k.startsWith('leave_people/')).map(k => S[k]).filter(x => x.name === name);
(async () => {
  const b = await chromium.launch();
  for (const w of [1000, 1093, 1288, 1440]) {
    const p = await page(b, { viewport: { width: w, height: 1000 } }, SEED());
    await p.click('[data-tab="sum"]'); await sleep(200);
    if (w === 1288) {
      const S = await seedOf(p), t = await p.innerText('#main');
      ok(lp(S, '라온').length === 1 && lp(S, '라온')[0].hire === add(TODAY, -8) && lp(S, '라온')[0].target === true && !lp(S, '라온')[0].pre && lp(S, '라온')[0].src === 'hr', '① 신입 라온: 근로계약 입사일로 자동 등록 (선지급 꺼짐)');
      const chips = await p.$$eval('.unk [data-unk]', a => a.map(e => e.getAttribute('data-unk') + (e.classList.contains('nohr') ? '*' : '')));
      ok(chips.indexOf('라온') < 0 && chips.indexOf('가람') < 0, '① 자동 등록된 분은 노란 칸에서 빠짐 ' + chips.join(','));
      ok(chips.indexOf('마루*') >= 0 && chips.indexOf('바다*') >= 0 && chips.indexOf('사랑*') >= 0, '② 서류에 없음 · 같은 이름 둘 · 룸메이드 아님 → 노란 칸에 남음 (점선)');
      ok(lp(S, '바다').length === 0 && lp(S, '마루').length === 0, '② 그분들은 자동으로 안 만듦');
      ok(lp(S, '가람')[0].hire === '2025-04-07', '③ 가람 빈 입사일 → 서류 입사일');
      ok(lp(S, '한빛')[0].hire === '2021-07-01', '③ 한빛(서류엔 빛나) 이미 적힌 입사일은 그대로');
      ok(lp(S, '나래')[0].quit === add(TODAY, -3) && lp(S, '나래')[0].quitSrc === 'hr', '④ 나래 사직서 퇴사일 → 퇴사일 칸');
      ok(lp(S, '다솜')[0].quit === add(TODAY, 20), '④ 다솜 앞으로 퇴사일도 들어감');
      ok(lp(S, '보람')[0].quit === '2026-01-31', '⑤ 손으로 적은 퇴사일은 서류와 달라도 안 바꿈');
      ok(lp(S, '새봄')[0].quit === '' && lp(S, '새봄')[0].quitSrc === '', '⑤ 서류가 넣은 퇴사일 → 사직 취소면 지움');
      ok(lp(S, '하늘')[0].quit === '' || lp(S, '하늘')[0].quit === undefined, '⑥ 하우스키핑 하늘은 안 건드림');
      ok(/입퇴사 서류에서 자동으로 가져왔어요/.test(t) && /새로 등록 1명: 라온/.test(t) && /빈 입사일 채움 1명: 가람/.test(t) && /사직서 퇴사일 넣음 2명/.test(t) && /사직 취소로 퇴사일 지움: 새봄/.test(t), '알림: 한 일이 한 번에 보임');
      const main = await p.$$eval('#main > .tw tbody tr', a => a.map(e => e.getAttribute('data-p')));
      ok(main.indexOf('나래') < 0 && main.indexOf('보람') < 0 && main.indexOf('라온') >= 0 && main.indexOf('다솜') >= 0, '④ 현황 표: 퇴사 지난 분 빠짐 · 신입 들어옴 ' + main.join(','));
      ok(/퇴사한 분 2명/.test(t), '④ 아래 「퇴사한 분 2명」 접기');
      ok(/퇴사 \d\d\.\d\d/.test(await p.innerText('[data-p="다솜"]')), '④ 다솜 「퇴사 MM.DD」 예정 배지');
      ok(!p.errs.length, '화면 오류 없음 ' + p.errs.join(' | '));
    }
    await p.screenshot({ path: path.join(OUT, '1_현황_' + w + '.png'), fullPage: true });
    await p.click('[data-tab="people"]'); await sleep(200);
    if (w === 1288) {
      const t = await p.innerText('#main');
      ok(/연차 명단 5명/.test(t) && /퇴사 2명은 아래 접기/.test(t), '④ 명단 탭: 재직 5명 + 퇴사 2명 접기');
      ok(/서류/.test(await p.innerText('#main > .tw [data-p="라온"]')), '명단: 자동 등록 「서류」 배지');
      await p.click('#main > .tw [data-p="한빛"]'); await sleep(200);
      ok(/입퇴사 서류\(근로계약\): 2021\.06\.15 — 여기와 달라요/.test(await p.innerText('#dlg')), '③ 창: 입사일이 서류와 다르면 알려 줌');
      await p.screenshot({ path: path.join(OUT, '3_창_서류와다름.png') });
      await p.click('#dlg [data-x="1"].btn'); await sleep(100);
      await p.click('[data-tab="sum"]'); await sleep(100);
      await p.click('#main > .tw [data-p="다솜"]'); await sleep(200);
      ok(/사직서에서 자동으로 넣은 날/.test(await p.innerText('#dlg')), '④ 창: 퇴사일은 사직서에서 자동');
      // 저장해도 quitSrc 유지
      await p.click('#dok'); await sleep(500);
      ok(lp(await seedOf(p), '다솜')[0].quitSrc === 'hr', '⑤ 창에서 저장해도 퇴사일을 안 바꾸면 계속 서류를 따라감');
      // ⑤ 서류 정정 → 따라감 · ⑥ 그 밖엔 다시 안 씀
      const before = await seedOf(p);
      await p.evaluate(d => { window.__seed['staff/s3'].left = d; }, add(TODAY, 25));
      await p.click('[data-tab="people"]'); await p.evaluate(() => { document.querySelector('#asof').value = ''; }); await p.evaluate(() => { const b = document.querySelector('#asof'); b.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(600);
      const after = await seedOf(p);
      ok(lp(after, '다솜')[0].quit === add(TODAY, 25), '⑤ 서류 퇴사일 정정 → 따라 바뀜');
      ok(['가람', '나래', '라온', '보람', '새봄', '한빛'].every(n => JSON.stringify(lp(after, n)) === JSON.stringify(lp(before, n))) && lp(after, '라온').length === 1, '⑥ 다시 열어도 다른 분은 다시 안 씀 · 중복 등록 없음');
      ok(!p.errs.length, '화면 오류 없음 ' + p.errs.join(' | '));
      await p.click('[data-tab="people"]'); await sleep(200);
      await p.click('details.qfold summary'); await sleep(100);
      await p.screenshot({ path: path.join(OUT, '4_명단_퇴사접기_펼침.png'), fullPage: true });
      await p.click('details.qfold summary'); await sleep(100);
    }
    await p.screenshot({ path: path.join(OUT, '2_명단_' + w + '.png'), fullPage: true });
    await p.context().close();
  }
  // 휴대폰 폭
  const q = await page(b, { viewport: { width: 390, height: 900 }, isMobile: true, hasTouch: true }, SEED());
  await q.screenshot({ path: path.join(OUT, '5_휴대폰.png'), fullPage: true });
  ok(!q.errs.length, '휴대폰 화면 오류 없음');
  await q.context().close();
  // 입퇴사 서류를 못 읽어도 (권한 · 오류) 화면은 그대로
  const r = await page(b, { viewport: { width: 1288, height: 900 } }, Object.assign(SEED(), { 'staff/s1': null }));
  ok(!r.errs.length && await r.$('#main .kpis'), '서류 한 줄이 이상해도 화면 그대로');
  await r.context().close();
  await b.close();
  console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
