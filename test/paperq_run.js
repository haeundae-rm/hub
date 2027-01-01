// 📄 종이 사직서 반영 (2027-01-01)   node test/paperq_run.js [사진 폴더]   (가명)
//   ① 글 읽기(날짜 여러 모양 · 연도 없음 · 설명 글 섞임) ② 연차 명단 + 직원 명단 + 결산 한 번에 ③ 틀린 이름 · 같은 이름 · 입사 전 날짜는 막음
//   ④ 되돌리기 ⑤ 입퇴사 앱이 퇴사일을 비워도 되살림 ⑥ 저장 실패면 아무것도 안 바뀜 ⑦ 연차 관리에서도 같은 창
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/paperq_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), BOT = 'wytSL9o4vvN4U2G3z6R64hafC9t2';
const add = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const D1 = add(TODAY, -70), D2 = add(TODAY, -7), D3 = add(TODAY, 12), nextYm = add(D1.slice(0, 7) + '-01', 32).slice(0, 7);
const ko = d => d.slice(2, 4) + '년 ' + +d.slice(5, 7) + '월 ' + +d.slice(8) + '일';
const P = o => Object.assign({ pre: false, target: true, alias: [], minus: 0, quit: '' }, o);
const SEED = () => ({
  'leave_people/p1': P({ name: '홍가람', hire: '2022-03-02', pre: true }), 'leave_people/p2': P({ name: '김나래', hire: '2023-05-01' }), 'leave_people/p3': P({ name: '박다솜', hire: '2024-01-02' }),
  'leave_people/p4': P({ name: '이마루', hire: '2021-01-01' }), 'leave_people/p5': P({ name: '이마루', hire: '2020-01-01', grp: 'hk', part: '미화' }), 'leave_people/p6': P({ name: '최보람', hire: '2020-06-01' }),
  'leave_recs/r1': { pid: 'p1', name: '홍가람', ym: nextYm, days: 1, kind: '연차', at: 1 },
  'staff/s2': { name: '김나래', job: '룸메이드', status: '재직', hired: '2023-05-01', left: '', src: 'hr', hrId: 'W1', uid: BOT, docs: { c: 1 } },
  'staff/s3': { name: '박다솜', job: '룸메이드', status: '재직', hired: '2024-01-02', src: '관리자', hrId: '' },
  'staff/s7': { name: '정하늘', job: '정비보조', status: '재직', hired: '2024-01-02', src: '관리자', hrId: '' }, 'sup_meta/roster': { add: ['정하늘'], hide: [], hm: [] },
  ['days/' + TODAY]: { maids: ['최보람'] }
});
async function page(b, vp, seed, url) {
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
  await p.goto(BASE + url); await sleep(900); return p;
}
const seedOf = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__seed)));
const fill = async (p, t) => { await p.fill('#pq-ta', t); await sleep(150); };
const stf = (S, n) => Object.keys(S).filter(k => k.startsWith('staff/')).map(k => S[k]).filter(x => x.name === n);
(async () => {
  const M = await import('data:text/javascript;base64,' + Buffer.from(fs.readFileSync(path.join(ROOT.hub, 'paperq.js'))).toString('base64')), K = { 홍가람: 1, 김나래: 1, 가람: 1 }, T = '2027-01-01';
  const one = s => { const r = M.parse(s, K, T); return r.map(x => x.name + ' ' + x.date).join('|'); };
  [['홍가람 퇴사 26년 10월 21일', '홍가람 2026-10-21'], ['홍가람님 2026.12.6', '홍가람 2026-12-06'], ['홍 가람 12/25', '홍가람 2026-12-25'], ['김나래 1월 20일 퇴사 예정', '김나래 2027-01-20'], ['20261206 김나래', '김나래 2026-12-06'],
    ['홍가람 10/21, 김나래 12/25', '홍가람 2026-10-21|김나래 2026-12-25'], ['이가람 퇴사 26-12-06', '이가람 2026-12-06'], ['이분들은 관리자들이 용지 출력해서 받은 분들', ''], ['홍가람', '홍가람 '], ['홍가람 26년 2월 30일', '홍가람 '], ['룸메이드 홍가람 퇴사일 2026년12월25일', '홍가람 2026-12-25']]
    .forEach(([s, w]) => ok(one(s) === w, '① 「' + s + '」 → ' + (one(s) || '건너뜀')));
  const b = await chromium.launch();
  for (const w of [1000, 1093, 1288, 1440, 390]) {
    const p = await page(b, w === 390 ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: w, height: 900 } }, SEED(), 'hub/#people');
    await p.waitForSelector('[data-paperq]');
    if (w === 1288) await p.screenshot({ path: path.join(OUT, '0_인사화면.png'), fullPage: true });
    await p.click('[data-paperq]'); await p.waitForSelector('#pq-ta:not([disabled])');
    await fill(p, '홍가람 퇴사 ' + ko(D1) + '\n김나래 퇴사 ' + ko(D2) + '\n박다솜 퇴사 ' + ko(D3) + '\n\n이분들은 종이로 받은 분들');
    await p.screenshot({ path: path.join(OUT, '1_확인_' + w + '.png') });
    ok(await p.evaluate(() => document.querySelector('.pq').scrollWidth <= document.querySelector('.pq').clientWidth && document.querySelector('.pq').getBoundingClientRect().bottom <= innerHeight + 1), w + 'px 창이 화면 안에 맞음');
    ok(await p.evaluate(() => [...document.querySelectorAll('.pq-f button')].every(b => b.offsetHeight < 70)), w + 'px 아래 단추 높이 정상 (허브 .go 모양과 안 섞임)');
    if (w !== 1288) { await p.context().close(); continue; }
    const t = await p.innerText('#pq');
    ok((await p.$$('.pq-c.ok')).length === 3 && /3명 한 번에 반영/.test(t), '② 세 분 확인 칸, 설명 글은 건너뜀');
    ok(/직원 명단\s*없던 분/.test(t) && /사용 연차가 적혀 있어요 \(\d+월 1개\)/.test(t), '② 직원 명단에 없던 분 · 퇴사 뒤 적힌 연차 알려 줌');
    await p.evaluate(() => { window.__deny = x => /^staff/.test(x); }); await p.click('[data-pq=go]'); await sleep(300);
    let S = await seedOf(p); ok(!S['leave_people/p1'].quit && /아무것도 바뀌지 않았어요/.test(await p.innerText('#pq')), '⑥ 저장이 막히면 아무것도 안 바뀌고 알려 줌');
    await p.evaluate(() => { window.__deny = null; }); await p.click('[data-pq=go]'); await sleep(500); S = await seedOf(p);
    ok(S['leave_people/p1'].quit === D1 && S['leave_people/p2'].quit === D2 && S['leave_people/p3'].quit === D3 && S['leave_people/p1'].hire === '2022-03-02', '② 연차 명단 퇴사일 셋, 다른 칸 그대로');
    ok(stf(S, '홍가람').length === 1 && stf(S, '홍가람')[0].left === D1 && stf(S, '홍가람')[0].status === '퇴사' && stf(S, '홍가람')[0].hired === '2022-03-02', '② 직원 명단에 없던 분은 퇴사자로 새로');
    ok(S['staff/s2'].left === D2 && S['staff/s2'].status === '퇴사' && S['staff/s2'].docs.c === 1 && S['staff/s3'].status === '재직' && S['staff/s3'].left === D3, '② 지난 날 = 퇴사, 앞날 = 재직 + 퇴사일');
    await p.screenshot({ path: path.join(OUT, '2_반영뒤.png') });
    // ④ 되돌리기 → 다시
    await p.click('[data-pq=undo]'); await sleep(400); S = await seedOf(p);
    ok(!S['leave_people/p1'].quit && !stf(S, '홍가람').length && S['staff/s2'].left === '' && S['staff/s2'].status === '재직', '④ 되돌리기 = 반영 전 그대로');
    await p.click('[data-pq=x].pq-go'); await p.click('[data-paperq]'); await p.waitForSelector('#pq-ta:not([disabled])');
    // ③ 막는 것
    await fill(p, '홍가림 12/25\n이마루 12/25\n최보람 2019-01-01\n정하늘 ' + D2);
    let u = await p.innerText('#pq'); ok(/혹시 홍가람\?/.test(u) && /어느 분인가요/.test(u) && /입사일\(2020\.06\.01\)보다 빨라요/.test(u) && /1명 한 번에 반영 \(3명은 빼고\)/.test(u), '③ 틀린 이름 · 같은 이름 · 입사 전 날짜는 빼고 반영');
    await p.screenshot({ path: path.join(OUT, '3_확인필요.png') });
    await p.click('[data-pq=near]'); await p.click('[data-pq=job][data-v="미화"]'); await sleep(200);
    ok(/3명 한 번에 반영/.test(await p.innerText('#pq')), '③ 눌러서 고르면 반영할 수 있음');
    await fill(p, '이마루 12/25\n정하늘 ' + D2 + '\n김나래 ' + D2 + '\n홍가람 ' + D2); await p.click('[data-pq=go]'); await sleep(600); S = await seedOf(p);
    ok(S['leave_people/p5'].quit && !S['leave_people/p4'].quit, '③ 고른 미화 이마루만, 룸메이드 이마루는 그대로');
    ok(S['sup_meta/roster'].hide.includes('정하늘') && !S['sup_meta/roster'].add.includes('정하늘'), '정비보조는 정비 지원 이름 목록에서도 빠짐');
    await p.click('[data-pq=x].pq-go'); await p.click('[data-paperq]'); await p.waitForSelector('#pq-ta:not([disabled])'); await fill(p, '김나래 ' + D2);
    ok(/이미 모두 반영/.test(await p.innerText('#pq')) && await p.$('[data-pq=go][disabled]'), '이미 된 분은 다시 안 씀'); await p.click('[data-pq=x]');
    // ⑤ 입퇴사 앱이 다시 보내 퇴사일이 비어도 결산 열 때 되살림 + 결산 입퇴사 현황
    await p.evaluate(B => { Object.assign(window.__seed['staff/s2'], { left: '', status: '재직', uid: B }); sessionStorage.setItem('hub_pin_ok_close', String(Date.now() + 9e5)); }, BOT);
    await p.evaluate(() => { location.hash = '#close/notes'; }); await sleep(900); S = await seedOf(p);
    ok(S['staff/s2'].left === D2 && S['staff/s2'].status === '퇴사', '⑤ 비워진 퇴사일을 결산이 되살림');
    const y = D2.slice(0, 7), c = Object.keys(S).filter(k => /^close_items\/res-/.test(k)).map(k => S[k]); ok(c.some(x => x.name === '김나래' && x.start === y) && c.some(x => x.name === '홍가람'), '② 결산 퇴사 특이사항에도 들어감');
    ok(!p.errs.length, '화면 오류 없음 ' + p.errs.join(' | ')); await p.context().close();
  }
  const C = await import('data:text/javascript;base64,' + Buffer.from(fs.readFileSync(path.join(ROOT.hub, 'closing.js'))).toString('base64'));
  const pl = o => C.paperLost([Object.assign({ id: 'a', pleft: D2, left: '', uid: BOT, hrId: 'W1', phr: 'W1' }, o)], TODAY).length;
  ok(pl({}) === 1 && pl({ hrId: 'W2' }) === 0 && pl({ uid: 'x' }) === 0 && pl({ left: D1 }) === 0, '⑤ 재입사(새 계약) · 사람이 지운 퇴사일은 안 되살림');
  // ⑦ 연차 관리
  const q = await page(b, { viewport: { width: 1288, height: 900 } }, SEED(), 'hub/leave/');
  await q.click('[data-tab=people]'); await q.screenshot({ path: path.join(OUT, '4_연차관리_명단.png') }); await q.click('[data-paperq]'); await q.waitForSelector('#pq-ta:not([disabled])');
  await fill(q, '홍가람 ' + D1 + '\n정하늘 ' + D2); ok(/정비보조는 허브 「인사」에서/.test(await q.innerText('#pq')), '⑦ 연차 관리에선 정비보조는 안내만');
  await q.click('[data-pq=go]'); await sleep(900); await q.click('[data-pq=x].pq-go'); await sleep(200);
  ok(/퇴사 1명은 아래 접기/.test(await q.innerText('#main')), '⑦ 연차 명단에서 바로 퇴사로 접힘'); ok(!q.errs.length, '화면 오류 없음 ' + q.errs.join(' | '));
  await b.close(); console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
