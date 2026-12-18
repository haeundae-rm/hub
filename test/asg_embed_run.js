// 🧩 정비보고서 창 안 자동 배정 시험 (2026-11-27) — node test/asg_embed_run.js  (가명 · 만든 자료)
//   📑 정비보고서 → 🌙 초안 → 「🧩 자동 배정」(허브 ?embed=asg 겹창) → 불러오기 → 미정비 남기기 → 자동 배정 → 확정 → 닫기 → 정비보고서에 이름
// (아래 준비는 nightflow_run.js 와 같음)
//   정비보고서 「🌙 초안 만들기」(전 객실 4) → 연박 · 공실 표시 → 🧩 자동 배정 「📋 정비보고서 앱에서 불러오기」(출근자 = HK 전파)
//   → 차이 표시 · 자동 배정 꺼짐 → 📦 미정비 남기기(유닛 기준, 엔진이 고릅니다 / 층 누르기) → 차이 0 → 확인 창(초안 숫자) → 엔진 → ✅ 확정 → 정비보고서에 이름 · 미정비 · 카드 · 기록
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const SHOT = process.env.SHOT || '/tmp/jbr_shots'; require('fs').mkdirSync(SHOT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const T1 = new Date(Date.parse(TODAY + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);
const Y1 = new Date(Date.parse(TODAY + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const MAIDS = ['가람', '나래', '다솜', '라온'];
const SEED = {
  'meta/rsync': { on: true, at: Date.now() },
  ['jbr/' + Y1]: { date: Y1, src: 'excel', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => [r, ['1', '가람', '', '', 1, 0]])), xl: {}, cards: [], groups: [], roster: MAIDS, at: Date.now() },
  'meta/blocks': { list: [{ id: 'b1', name: '타일교체', from: T1, to: T1, rooms: ['408'] }] },   // 🚧 기간 작업 = 미정비 숫자에 들어감 (11/29)
  ['meta/late_' + T1]: { date: T1, rooms: { '403': { at: '13:00', out: false } } },   // 🟣 늦은퇴실 · 🟠 우선정비 → 미정비로 못 남김 (11/29)
  ['meta/prio_' + T1]: { date: T1, list: [{ id: 'p1', name: '시험', rooms: ['404'], until: '14:00', rank: 1 }] },
  ['rmsched_hk/' + T1]: { date: T1, rm: MAIDS.map(n => ({ n, u: 9, up: false })), all: MAIDS.map(n => ({ n, d: '', out: false })), mon: T1, sum: {}, note: '', helpers: [] }
};
async function open(browser) {
  const ctx = await browser.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: +(process.env.W || 1500), height: 950 } });
  await ctx.addInitScript(s => { let ps = null; try { if (window.parent !== window) ps = window.parent.__seed; } catch (e) {} window.__seed = ps || (sessionStorage.getItem('__seedKeep') ? JSON.parse(sessionStorage.getItem('__seedKeep')) : s);   // 겹창(iframe)은 정비보고서 창과 같은 가짜 저장소
 window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, SEED);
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
  if (new Date(Date.now() + 9 * 3600e3).getUTCHours() < 9) await ctx.clock.setFixedTime(Date.parse(TODAY + 'T10:00:00+09:00'));   // 09시 전엔 🌙 초안이 오늘 날짜라 시험 날짜(내일)에 맞춰 10시로
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', x => x.accept());
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 }).catch(e => { console.log(p.errs); throw e; });
  return p;
}
const doc = (p, k) => p.evaluate(k => JSON.parse(JSON.stringify(window.__seed[k] || null)), k);
(async () => {
  const b = await chromium.launch(); const p = await open(b);
  await p.click('[data-jnew="' + T1 + '"]'); await sleep(400);
  await p.evaluate(async ([T1, ROOMS]) => { const S = await import('../../rm/app/store.js'); const r = {};
    ROOMS.forEach(k => { const f = Math.floor(k / 100); if (f >= 8 && k !== '3001') r[k] = (k % 2) ? ['', '', '', '', 0, 1] : ['', '', '', '', 0, 0]; });
    r['405'] = ['3', '', '', '', 0, 0]; r['406'] = ['1', '', '', '미정비', 0, 0]; r['407'] = ['2', '', '', '', 0, 1];   // 어제 이월(3) · 하우스맨이 미리 '미정비' 표시한 방 (11/29)
    await S.merge('jbr/' + T1, { r }); }, [T1, ROOMS]);
  await sleep(300);
  console.log('① 「🧩 자동 배정」 단추 → 겹창');
  ok(!!(await p.$('#tabs [data-asgo="asg"]')), '정비보고서 위에 「🧩 자동 배정」');
  await p.click('#tabs [data-asgo="asg"]');
  await p.waitForSelector('#asgx iframe'); const fr = p.frameLocator('#asgx iframe');
  await fr.locator('#asp [data-as="app"]').waitFor({ timeout: 10000 });
  ok(true, '겹창 안에 자동 배정 화면 (허브 머리 없이)');
  ok(await p.frames()[1].evaluate(() => document.body.classList.contains('embed')), 'embed 모드');
  { const W = +(process.env.W || 1500), dk = await p.evaluate(() => ({ dock: document.getElementById('asgx').classList.contains('dock'), body: document.body.classList.contains('asgdock'), gw: document.getElementById('gridbox').getBoundingClientRect().right, pl: document.getElementById('asgx').getBoundingClientRect().left }));
    if (W >= 1200) ok(dk.dock && dk.body && dk.gw <= dk.pl + 1, '넓은 화면 = 옆 패널 · 격자가 패널에 안 가려짐 (격자 오른쪽 ' + Math.round(dk.gw) + ' ≤ 패널 왼쪽 ' + Math.round(dk.pl) + ')');
    else ok(!dk.dock, '좁은 화면 = 전체 화면 (⇥ 옆으로 단추)'); }
  console.log('② 불러오기 → 미정비 → 자동 배정 → 확정');
  await fr.locator('#asp [data-as="date"][data-v="' + T1 + '"]').click(); await fr.locator('#asp [data-as="app"]').click(); await sleep(600);
  ok(/HK 전파.*4명 · 36유닛/.test(await fr.locator('#asp').innerText()), '출근자 = HK 전파 4명 · 36유닛');
  console.log('②-1 📦 미정비 남기기: 타입별 수량 → 👆 직접 선택 = 정비보고서 격자 위 패널');
  await fr.locator('#asp [data-as="carry"]').click(); await sleep(200);
  await p.screenshot({ path: SHOT + '/cp_0_타입별수량_' + (process.env.W || 1500) + '.png' });
  ok(/타입별 수량/.test(await fr.locator('#asp').innerText()), '앱에서도 타입별 수량 창');
  const q0 = await fr.locator('#asp [data-cq]').evaluateAll(L => Object.fromEntries(L.map(x => [x.dataset.cq, +x.value])));
  const ct = await fr.locator('#asp').innerText();
  ok(/이미 '미정비' 표시 · 🚧 기간 작업 2실 포함/.test(ct) && /이미 2/.test(ct) && /오늘 미정비 \d+실 = 이미 표시 2 \+ 더 남길/.test(ct), '이미 표시한 406 · 🚧 기간 작업 408 = 수량에 같이 셈 (오늘 미정비 = 이미 표시 2 + 더 남길 …)');
  ok(await fr.locator('#asp [data-cq="HTL"]').getAttribute('min') === '2', 'HTL 수량은 2(이미 표시)보다 적게 못 적음');
  await fr.locator('#asp [data-as="cqman"]').click(); await sleep(300);
  ok(await p.locator('#asgx.cphide').count() === 1 && await p.locator('#cpbar').count() === 1, '겹창이 숨고 정비보고서 격자 위에 패널 (겹창은 지우지 않음)');

  const cell = async r => p.locator('.c[data-i]:has(> .no:text-is("' + r + '"))');
  const cpSel = () => p.$$eval('.c.cpon:not(.cpfix) .no', L => L.map(x => x.textContent.trim()));
  ok(await (await cell('403')).evaluate(x => x.classList.contains('cpoff')) && await (await cell('404')).evaluate(x => x.classList.contains('cpoff')) && await (await cell('3001')).evaluate(x => x.classList.contains('cpoff')), '늦은퇴실 403 · 우선정비 404 · 로얄 3001 = 흐림 (못 고름)');
  ok(await (await cell('406')).evaluate(x => x.classList.contains('cpfix')) && await (await cell('408')).evaluate(x => x.classList.contains('cpfix')) && /이미 표시 2/.test(await p.locator('#cpbar').innerText()), '406 · 408(기간 작업) = 📌 이미 미정비 (칠해져 있고 수량에 들어감)');
  await (await cell('406')).click(); await sleep(80);
  ok(await (await cell('406')).evaluate(x => x.classList.contains('cpfix')), '406 은 눌러도 안 풀림');
  ok((await cpSel()).length === 0 && /개 남았어요/.test(await p.locator('#cpbar').innerText()), '처음엔 아무것도 안 골라짐 · 타입별 「n개 남았어요」');
  const on1 = await p.$$eval('.gridbox.cpm .c[data-i]:not(.cpoff)', L => L.map(x => x.querySelector('.no').textContent.trim()).find(r => /^5\d\d$/.test(r)));
  await (await cell(on1)).click(); await sleep(80);
  ok((await cpSel()).includes(on1), '격자 방을 누르면 고름 (' + on1 + ' 📦)');
  await p.evaluate(() => { window.scrollTo(0, 0); const L = document.getElementById('left'); if (L) L.scrollTop = 0; });
  await p.screenshot({ path: SHOT + '/cp_1_격자패널_' + (process.env.W || 1500) + '.png' });
  await p.click('#cpbar [data-cp="eng"]'); await sleep(80);
  ok(/다 골랐어요/.test(await p.locator('#cpbar').innerText()) && (await cpSel()).includes(on1), '🤖 남은 것만 엔진이 → 다 골랐어요 · 직접 고른 방은 그대로');
  const ty = (await (await cell(on1)).getAttribute('title')).split(' ')[1];
  await (await cell(on1)).click(); await sleep(100);
  ok(new RegExp(ty + '[^\\n]*1개 남았어요').test(await p.locator('#cpbar').innerText()) && await p.locator('#cpbar [data-cp="ok"]').isDisabled(), on1 + ' 풀면 「' + ty + ' … 1개 남았어요」 · 확정 꺼짐');
  await (await cell('403')).click(); await sleep(100);
  ok(!(await cpSel()).includes('403'), '흐린 방(늦은퇴실)은 눌러도 안 골라짐');
  await (await cell(on1)).click(); await sleep(100);
  const other = await p.$$eval('.gridbox.cpm .c[data-i]:not(.cpoff):not(.cpon)', (L, t) => { const c = L.find(x => (x.title || '').split(' ')[1] === t); return c ? c.querySelector('.no').textContent.trim() : ''; }, ty);
  if (other) { await (await cell(other)).click(); await sleep(100); ok(!(await cpSel()).includes(other), '수량을 다 채운 타입은 더 못 고름 (' + other + ')'); }
  await (await cell(on1)).click(); await sleep(80); await p.click('#cpbar [data-cp="eng"]'); await sleep(100);
  ok(!(await p.locator('#cpbar [data-cp="ok"]').isDisabled()), '🤖 남은 것만 엔진이 → 확정 켜짐');
  ok(/이월 \d+ \+ 퇴실 · 예정/.test(await p.locator('#cpbar').innerText()), '패널에 「이월 n + 퇴실 · 예정 m」 (11/29 저녁: 이월 방도 다른 방과 똑같이 고름)');
  await p.locator('#days button').first().click(); await sleep(100);
  ok(await p.locator('#cpbar').count() === 1, '고르는 중엔 날짜를 못 바꿈 (패널 그대로)');
  const picked = (await cpSel()).sort();
  await p.click('#cpbar [data-cp="ok"]'); await sleep(300);
  ok(await p.locator('#asgx.cphide').count() === 0 && await p.locator('#cpbar').count() === 0, '「✅ 확정」 → 패널 닫힘 · 자동 배정 겹창 다시 보임');
  const ft = await fr.locator('#asp').innerText();
  await p.screenshot({ path: SHOT + '/cp_2_확정뒤_' + (process.env.W || 1500) + '.png' });
  ok(new RegExp('📦 미정비 ' + picked.length + '실 · [\\d.]+유닛 남겼어요 \\(직접 선택\\)').test(ft) && /HK 전파/.test(ft), '겹창에 「미정비 ' + picked.length + '실 남겼어요 (직접 선택)」 · 출근자 그대로 · 합 ' + JSON.stringify(q0));
  ok(/✅ 정비할 방 \d+유닛 = 출근자 유닛 합/.test(ft), '차이 0 → 자동 배정 켜짐');
  { // 12/19 (소장님): 자동 배정 창에서 바로 「＋ 인원 추가」 — 명단에 없는 분도 이름 · 유닛 적어 출근자로
    const n0 = (await fr.locator('#asp .asg-r:not(.off)').count());
    await fr.locator('#asaddn').fill('하늘가명'); await fr.locator('#asaddu').fill('7'); await fr.locator('#asp [data-as="addp"]').click(); await sleep(150);
    const row = fr.locator('#asp .asg-r:not(.off)', { hasText: '하늘가명' });
    ok(await row.count() === 1 && /＋ 추가/.test(await row.innerText()) && /\b7\b/.test(await row.innerText()) && (await fr.locator('#asp .asg-r:not(.off)').count()) === n0 + 1, '＋ 인원 추가 → 출근자 줄에 「＋ 추가」 7유닛');
    ok(/7유닛 출근으로 넣었어요[^\n]*명단에 없는 이름/.test(await fr.locator('#asp').innerText()) && await fr.locator('#asp [data-as="run"]').isDisabled(), '안내 문구 · 유닛이 늘어 차이가 생기면 자동 배정 잠김');
    await row.scrollIntoViewIfNeeded(); await p.screenshot({ path: SHOT + '/add_인원추가_' + (process.env.W || 1500) + '.png' });
    await fr.locator('#asp [data-as="outp"][data-v="하늘가명"]').click(); await sleep(150);
    ok(await fr.locator('#asp .asg-r:not(.off)', { hasText: '하늘가명' }).count() === 0 && /✅ 정비할 방 \d+유닛 = 출근자 유닛 합/.test(await fr.locator('#asp').innerText()), '「－ 인원 빼기 ✕ 하늘가명」 → 휴무 · 차이 0 으로 돌아옴'); }
  await fr.locator('#asp [data-as="run"]').click(); await sleep(200); await fr.locator('#asp [data-as="askyes"]').click();
  await fr.locator('#asp [data-as="send"]').waitFor({ timeout: 120000 });
  { // 12/10 💡 방마다 「왜 이분께」 한 줄
    await fr.locator('#asp .asg-m').first().click(); await sleep(150);
    const li = await fr.locator('#asp .asg-rw li').allInnerTexts();
    ok(li.length > 0 && li.every(t => /^\d{3,4}\s+\S/.test(t.trim())), '메이드를 누르면 방마다 이유 한 줄 (' + li.length + '실 · 예: ' + (li[0] || '').trim() + ')');
    await fr.locator('#asp .asg-chip').first().click(); await sleep(150);
    ok(/이분께 간 이유: \S/.test(await fr.locator('#asp .asg-y').innerText().catch(() => '')), '방을 누르면 「💡 이분께 간 이유」');
    await p.screenshot({ path: SHOT + '/why_방이유_' + (process.env.W || 1500) + '.png' });
    await fr.locator('#asp [data-as="mvx"]').click(); await sleep(100); await fr.locator('#asp .asg-m').first().click(); await sleep(100); }
  await fr.locator('#asp [data-as="send"]').click(); await sleep(1500);
  const d = await doc(p, 'jbr/' + T1); const named = Object.keys(d.r).filter(k => d.r[k][1]);
  ok(picked.every(k => /미정비/.test(d.r[k][3]) && !d.r[k][1]) && !/미정비/.test(d.r['403'][3] + d.r['404'][3]), '직접 고른 방 = 메모 「미정비」 · 이름 없음 · 403 · 404 는 미정비 아님');
  ok(named.length > 30 && d.asg, '확정 → 정비보고서에 이름 ' + named.length + '실 (같은 저장소)');
  ok(/미정비/.test(d.r['406'][3]) && !d.r['406'][1], '이미 표시한 406 은 그대로 미정비');
  const mij = Object.keys(d.r).filter(k => !d.r[k][1] && ['1', '3', '4'].includes(d.r[k][0]) && k !== '2901').length;

  ok(!d.asg.sentAt && !(await doc(p, 'uploads/latest')), '넣기만 — 메이드 휴대폰 올리기 안 함 (11/28 A안)');
  console.log('③ 넣기 → 패널은 그대로 · 격자에 옅은 초안');
  ok(await p.locator('#asgx').count() === 1 && /초안으로 넣었어요/.test(await fr.locator('#asp').innerText()), '넣기 → 패널 안 닫힘 · 「정비보고서에 초안으로 넣었어요」 (12/5)');
  ok(d.asg.put && Object.keys(d.asg.put).length === named.filter(k => k !== '2901' || d.asg.put['2901']).length && Object.keys(d.asg.put).every(k => d.asg.put[k] === d.r[k][1]), 'asg.put = 엔진이 넣은 이름 ' + Object.keys(d.asg.put || {}).length + '실');
  ok(/다시 돌리기/.test(await fr.locator('#asp [data-as="run"]').innerText()), '단추가 「🔁 다시 돌리기」로');
  await p.click('#asgx [data-asgx]'); await sleep(300);
  // 가짜 저장소는 겹창이 쓴 것을 정비보고서 창 구독에 안 알려 줌 (실제 Firestore 는 알려 줌) → 다시 읽기
  await p.evaluate(() => { const s = window.__seed; sessionStorage.setItem('__seedKeep', JSON.stringify(s)); }); await p.reload(); await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(300); await p.locator('#days button', { hasText: (+T1.slice(8)) + '일' }).first().click(); await sleep(300);
  ok(await p.locator('.sndb.wait [data-jsend]').count() === 1, '「📱 메이드 휴대폰 보내기」 단추');
  { const tile = await p.evaluate(() => { const t = [...document.querySelectorAll('.tile')].find(x => /미정비/.test(x.innerText)); return t ? t.querySelector('b').innerText : ''; });
    const one = await p.$$eval('.sum > *', L => new Set(L.map(x => Math.round(x.getBoundingClientRect().top))).size);
    const jaD = Object.keys(d.r).filter(k => d.r[k][0] === '2');
    await p.click('[data-jae]'); await sleep(150);
    const jt = await p.locator('.jpop').innerText().catch(() => '');
    ok(one === 1 && new RegExp('재실 청소 ' + jaD.length + '실').test(jt) && jaD.every(k => jt.includes(k)) && /완료/.test(jt), '위쪽 요약 한 줄 (' + one + '줄) · 「재실」 칸 누르면 재실 청소 목록 ' + jaD.join(','));
    await p.screenshot({ path: SHOT + '/sum_한줄_' + (process.env.W || 1500) + '.png', clip: { x: 0, y: 0, width: +(process.env.W || 1500), height: 420 } }); await p.click('[data-jae]'); await sleep(100);
    ok(+tile === mij, '위쪽 「미정비」 칸 ' + tile + ' = 배정 안 된 1 퇴실 · 3 이월 · 4 퇴실 예정 ' + mij + '실'); }
  ok((await doc(p, 'jbr/' + T1)).cards.some(c => c.n === '가람'), '정비보고서 자료에 출근 카드');
  console.log('③-1 옅은 초안 · 손으로 고친 칸 · 🔁 다시 돌리기');
  { const d0 = await doc(p, 'jbr/' + T1), ks = Object.keys(d0.asg.put).filter(k => k !== '2901' && !/,/.test(d0.asg.put[k]));
    ok(await p.locator('.c.adr').count() === ks.length + (d0.asg.put['2901'] && !/,/.test(d0.asg.put['2901']) ? 1 : 0) || await p.locator('.c.adr').count() >= ks.length, '격자에 옅은 이름(초안) ' + await p.locator('.c.adr').count() + '칸');
    ok(/자동 배정 초안이에요/.test(await p.locator('.sndb.wait').innerText()) && /확정/.test(await p.locator('.sndb.wait [data-jsend]').innerText()), '띠: 「자동 배정 초안」 · 「✅ 확정 · 📱 보내기」');
    // 손으로 고침: 한 방을 다른 분께 (격자에서 고친 것과 같게 저장소에 씀)
    const hk = ks[0], who0 = d0.r[hk][1], who1 = MAIDS.find(n => n !== who0);
    await p.evaluate(async ([T1, hk, who1]) => { const S = await import('../../rm/app/store.js'); const d = window.__seed['jbr/' + T1]; const a = d.r[hk].slice(); a[1] = who1; await S.merge('jbr/' + T1, { r: { [hk]: a } }); }, [T1, hk, who1]);
    await p.evaluate(() => { sessionStorage.setItem('__seedKeep', JSON.stringify(window.__seed)); }); await p.reload(); await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(300); await p.locator('#days button', { hasText: (+T1.slice(8)) + '' }).first().click().catch(() => {}); await sleep(300);
    ok(!(await (await cell(hk)).evaluate(x => x.classList.contains('adr'))), '손으로 고친 ' + hk + ' 은 진하게 (초안 표시 없음)');
    await p.screenshot({ path: SHOT + '/redo_0_초안격자_' + (process.env.W || 1500) + '.png' });
    await (await cell(hk)).scrollIntoViewIfNeeded(); await sleep(100); await p.screenshot({ path: SHOT + '/redo_0b_고친칸_' + (process.env.W || 1500) + '.png' });
    await p.click('#tabs [data-asgo="asg"]'); const f2 = p.frameLocator('#asgx iframe');
    await f2.locator('#asp [data-as="date"][data-v="' + T1 + '"]').click({ timeout: 10000 }); await f2.locator('#asp [data-as="app"]').click(); await sleep(700);
    ok(/초안.*정비보고서에 깔려 있어요/.test(await f2.locator('#asp').innerText()), '다시 열면 「초안이 깔려 있어요」');
    await f2.locator('#asp [data-as="run"]').click(); await f2.locator('#asp [data-as="send"]').waitFor({ timeout: 120000 });
    ok(/손으로 고친 1실은 그대로/.test(await f2.locator('#asp').innerText()), '결과에 「손으로 고친 1실은 그대로」');
    await p.screenshot({ path: SHOT + '/redo_1_다시돌림_' + (process.env.W || 1500) + '.png' });
    await f2.locator('#asp [data-as="send"]').click(); await sleep(1500);
    const d1 = await doc(p, 'jbr/' + T1);
    ok(d1.r[hk][1] === who1 && !(hk in d1.asg.put) && d1.asg.runs === 2, '다시 넣어도 ' + hk + ' = 고친 분 그대로 · put 에서 빠짐 · 2번째');
    ok(!d1.asg.sentAt && /다시 넣었어요/.test(await f2.locator('#asp').innerText()), '다시 넣기 = 아직 안 보냄 · 「🔁 다시 넣었어요」');
    await p.click('#asgx [data-asgx]'); await sleep(300); }
  console.log('③-2 (12/6 사고) 바뀐 방 0개로 다시 넣기 → 격자 그대로 · 지워져도 ⏪ 「이 전으로」로 통째 복구');
  { const before = await doc(p, 'jbr/' + T1), nB = Object.keys(before.r).length, namedB = Object.keys(before.r).filter(k => before.r[k][1]).length;
    await p.click('#tabs [data-asgo="asg"]'); const f3 = p.frameLocator('#asgx iframe');
    await f3.locator('#asp [data-as="date"][data-v="' + T1 + '"]').click({ timeout: 10000 }); await f3.locator('#asp [data-as="app"]').click(); await sleep(700);
    await f3.locator('#asp [data-as="run"]').click(); await f3.locator('#asp [data-as="send"]').waitFor({ timeout: 120000 });
    // 같은 결과 → 바뀐 방 0개. 두 번 빠르게 눌러도 (12/6 같은 초에 2번) 한 번만
    await f3.locator('#asp [data-as="send"]').evaluate(b => { b.click(); b.click(); }); await sleep(1500);
    const after = await doc(p, 'jbr/' + T1), L = await p.evaluate(T1 => Object.keys(window.__seed).filter(k => k.startsWith('jbr/' + T1 + '/log/')).map(k => window.__seed[k]), T1);
    // 시험 시계가 10:00 에 멈춰 있어 기록 시각이 다 같음 → 쓴 순서대로 1분씩 벌림 (되돌리기는 시각으로 찾음)
    await p.evaluate(T1 => { let i = 0; Object.keys(window.__seed).filter(k => k.startsWith('jbr/' + T1 + '/log/')).forEach(k => { window.__seed[k].at = Date.now() - 3600e3 + (i++) * 60000; }); }, T1);
    const L2 = await p.evaluate(T1 => Object.keys(window.__seed).filter(k => k.startsWith('jbr/' + T1 + '/log/')).map(k => window.__seed[k]), T1); L.length = 0; L.push(...L2);
    const re = L.filter(x => x.k === 'reassign'), last = re.slice().sort((a, b) => a.at - b.at).pop(); console.log('   기록: ' + L.map(x => x.k + '(' + (x.n || 0) + ')').join(' '));
    ok(Object.keys(after.r).length === nB && Object.keys(after.r).filter(k => after.r[k][1]).length === namedB, '바뀐 방 ' + (last ? last.n : '?') + '개로 다시 넣어도 격자 그대로 (방 ' + Object.keys(after.r).length + '/' + nB + ' · 이름 ' + namedB + '실)');
    ok(re.length === 1 + 1 && last && last.snap && Object.keys(last.snap).length === nB, '두 번 눌러도 다시 넣기 기록 1건 더 · 기록에 직전 격자 전체(' + (last && last.snap ? Object.keys(last.snap).length : 0) + '실) [다시 넣기 ' + re.length + '건]');
    await p.click('#asgx [data-asgx]'); await sleep(300);
    // 옛 사고처럼 r 이 통째로 비었다고 치고 → 📜 변경 기록에서 그 「다시 넣기」 줄 ⏪
    await p.evaluate(async T1 => { const S = await import('../../rm/app/store.js'); await S.merge('jbr/' + T1, { r: {} }); }, T1);
    ok(Object.keys((await doc(p, 'jbr/' + T1)).r).length === 0, '(시험) 격자 전체가 지워진 상태 만듦');
    await p.evaluate(() => { sessionStorage.setItem('__seedKeep', JSON.stringify(window.__seed)); }); await p.reload(); await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(300); await p.locator('#days button', { hasText: (+T1.slice(8)) + '일' }).first().click().catch(() => {}); await sleep(300);
    await p.evaluate(d => window.JBR.sv.showLog(d), T1); await p.waitForSelector('[data-jrw="' + last.at + '"]', { timeout: 5000 });
    await p.screenshot({ path: SHOT + '/wipe_1_기록_다시넣기단추_' + (process.env.W || 1500) + '.png' });
    await p.click('[data-jrw="' + last.at + '"]'); await sleep(1200);
    const back = await doc(p, 'jbr/' + T1); if (!Object.keys(back.r).length) console.log('   (기록 창) ' + (await p.innerText('#jlogm').catch(() => '')).slice(0, 600) + ' | ' + (await p.innerText('body')).slice(-300));
    ok(Object.keys(back.r).length === nB && ROOMS.every(k => JSON.stringify(back.r[k]) === JSON.stringify(before.r[k])), '⏪ 이 전으로 → 방 ' + Object.keys(back.r).length + '실 모두 그 전 그대로 (상태 · 이름 · 메모)');
    await p.evaluate(() => { const m = document.getElementById('jlogm'); if (m) m.remove(); }); await sleep(200);
    await p.screenshot({ path: SHOT + '/wipe_2_복구뒤_' + (process.env.W || 1500) + '.png' }); }
  console.log('③-3 👥 인원 추가 · 빼기 (12/9)');
  { await p.click('[data-pplo]'); await sleep(200);
    ok(await p.locator('.pplbox').count() === 1, '「👥 인원」 → 추가 · 빼기 창');
    await p.evaluate(T1 => { window.__seed['days/' + T1] = { maids: window.__seed['jbr/' + T1].cards.filter(c => !/휴|퇴사|공란/.test(String(c.u))).map(c => c.n) }; window.__seed['days/' + T1 + '/plans/가람'] = { rooms: [{ room: '1201' }] }; }, T1);   // 이미 휴대폰에 보낸 날
    await p.fill('#pplname', '마루'); await p.fill('#pplu', '7'); await p.click('[data-ppladd]'); await sleep(400);
    let dd = await doc(p, 'jbr/' + T1);
    { const dy = await doc(p, 'days/' + T1), pl = await doc(p, 'days/' + T1 + '/plans/마루'), pg = await doc(p, 'days/' + T1 + '/plans/가람');
      ok(dy && dy.maids[dy.maids.length - 1] === '마루' && dy.maids.filter(n => n === '마루').length === 1 && pl && Array.isArray(pl.rooms) && !pl.rooms.length && pg.rooms.length === 1, '🙋 보낸 날 인원 추가 → 메이드 앱 명단 끝에 마루 · 빈 방 목록 (다시 보내기 없이, 있던 분 방은 그대로) ' + JSON.stringify(dy)); }
    ok(dd.cards.some(c => c.n === '마루' && c.h === 7) && await p.locator('.card[data-n="마루"]').count() === 1, '이름 · 인계 유닛 적고 「＋ 카드 만들기」 → 카드 생김 (저장소에도)');
    await p.fill('#pplname', '가람'); await p.click('[data-ppladd]'); await sleep(200);
    ok((await doc(p, 'jbr/' + T1)).cards.filter(c => c.n === '가람').length === 1, '이미 있는 분은 또 안 만듦');
    await p.screenshot({ path: SHOT + '/ppl_0_인원창_' + (process.env.W || 1500) + '.png', clip: { x: 0, y: 0, width: +(process.env.W || 1500), height: 520 } });
    const who = '라온', had = Object.keys(dd.r).filter(k => dd.r[k][1] === who);
    await p.click('[data-pplrm="' + who + '"]'); await sleep(150); await p.click('#askYes'); await sleep(500);
    dd = await doc(p, 'jbr/' + T1);
    ok(!dd.cards.some(c => c.n === who) && had.length > 0 && had.every(k => !dd.r[k][1]), '「✕ ' + who + '」 → 확인 → 카드 빠지고 그분 ' + had.length + '실 이름 비움');
    await p.click('[data-pplo]'); await sleep(100);
    // 12/19: 👥 로 만든 카드(HK 전파에 없는 분)는 자동 배정 「불러오기」 때 출근자로 들어옴 (카드에 적은 인계 유닛)
    await p.click('#tabs [data-asgo="asg"]'); await sleep(200); const fa = p.frameLocator('#asgx iframe');
    const dt = fa.locator('#asp [data-as="date"][data-v="' + T1 + '"]'); if (await dt.count()) { await dt.click(); await sleep(200); } await fa.locator('#asp [data-as="app"]').click(); await fa.locator('#asp [data-as="addp"]').waitFor({ timeout: 20000 }); await sleep(200);
    const mr = fa.locator('#asp .asg-r:not(.off)', { hasText: '마루' });
    ok(await mr.count() === 1 && /＋ 추가/.test(await mr.innerText()) && /\b7\b/.test(await mr.innerText()), '👥 로 만든 카드 → 자동 배정 다시 불러오면 출근자 「＋ 추가」 7유닛');
    ok(await fa.locator('#asp .asg-r:not(.off)', { hasText: who }).count() === 0 && new RegExp('👥 에서 뺀 분은 휴무로 뒀어요: ' + who).test(await fa.locator('#asp').innerText()), '👥 로 뺀 ' + who + ' → 자동 배정에서도 휴무 (HK 전파에 있어도)');
    await fa.locator('#asp [data-as="addp"]').scrollIntoViewIfNeeded(); await p.screenshot({ path: SHOT + '/add_빼기_' + (process.env.W || 1500) + '.png' }); }
  console.log('④ 그냥 닫기(✕) → 자동으로 정비보고서로');
  if (!(await p.locator('#asgx').count())) await p.click('#tabs [data-asgo="asg"]'); await p.frameLocator('#asgx iframe').locator('#asp [data-as="close"]').click({ timeout: 10000 }); await sleep(600);
  ok(await p.locator('#asgx').count() === 0, '자동 배정 ✕ → 겹창도 닫힘');
  console.log('⑤ 📝 배정 의견');
  await p.click('#tabs [data-asgo="asg"]'); await sleep(300); await p.click('#asgx [data-asgo="notes"]');
  await p.frameLocator('#asgx iframe').locator('#anp').waitFor({ timeout: 10000 }).catch(() => {});
  ok(await p.frameLocator('#asgx iframe').locator('#anp').count() === 1, '📝 배정 의견 창');
  ok(!p.errs.length, '오류 없음 ' + p.errs.slice(0, 3).join(' | '));
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
