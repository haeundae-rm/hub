// 📋 근태현황 → 연차대장 시험 (2026-12-03) — node test/att_leave_run.js  (가명)
//   근태현황 연차 1 · 반차 0.5 → 연차 관리 그 달 사용 연차 (leave_recs 차이만큼 한 줄) · 선지급제 +1 · 확정 뒤 고치면 자동으로 다시 맞춤 · 중복 없음
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['가람', '나래', '다솜', '라온', '마루'];
const ROOMS = []; for (let f = 10; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
function day(ds, offs) { const on = NAMES.filter(n => !offs.includes(n)), r = {}; ROOMS.forEach((rm, i) => { r[rm] = i < 40 ? ['1', on[i % on.length], '', '', 1, 0] : ['', '', '', '', 0, 1]; });
  return { date: ds, src: 'excel', rooms: ROOMS, r, xl: {}, cards: NAMES.map(n => ({ n, u: '8', in: false })), groups: [], roster: NAMES, at: Date.now() }; }
const OFF = { 2: ['나래', '다솜'], 3: ['나래', '다솜', '마루'], 4: ['가람'], 5: [], 6: ['라온'] };
const SEED = { 'meta/rsync': { on: true, at: Date.now() },
  'leave_people/p1': { name: '가람', hire: '2019-05-01', pre: true, target: true },
  'leave_people/p2': { name: '나래', hire: '2021-03-01', pre: true, target: true, alias: [] },
  'leave_people/p3': { name: '다솜', hire: '2020-01-01', pre: false, target: true },
  'leave_people/p4': { name: '라온', hire: '', target: false },
  'leave_people/p6': { name: '사랑', hire: '2022-01-01', pre: true, target: true },          // 선지급인데 이번 달 근태현황에 없음
  'leave_people/p7': { name: '하늘', hire: '2022-01-01', pre: true, target: true, grp: 'hk' }, // 하우스키핑 = 안 건드림
  'leave_recs/r1': { pid: 'p1', name: '가람', ym: '2026-11', days: 1, kind: '연차', memo: '월 입력', by: '소장', at: 1 },      // 선지급 1 미리 넣어 둠
  'leave_recs/r2': { pid: 'p3', name: '다솜', ym: '2026-11', days: 2, kind: '무급', memo: '월 입력', by: '소장', at: 1 },      // 무급은 그대로
  'leave_recs/r3': { pid: 'p3', name: '다솜', ym: '2026-10', days: 3, kind: '연차', memo: '월 입력', by: '소장', at: 1 },      // 다른 달 그대로
  'leave_apps/a1': { id: 'a1', pid: 'p3', name: '다솜', status: '승인', kind: '연차', start: '2026-11-02', end: '2026-11-02', days: 1, asked: 1 },
  'leave_apps/a2': { id: 'a2', pid: 'p3', name: '다솜', status: '승인', kind: '무급', start: '2026-11-03', end: '2026-11-03', days: 1, asked: 1 } };
for (const d in OFF) { const ds = '2026-11-' + String(d).padStart(2, '0'); SEED['jbr/' + ds] = day(ds, OFF[d]); }
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1500, height: 950 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; }, SEED);
  await ctx.route('**/*', r => { const u = r.request().url(); if (!u.startsWith(BASE)) return r.fulfill({ status: 200, body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: 'nf' });
    r.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); let dlg = 0; p.on('dialog', d => { dlg++; d.accept(); });
  const SH = process.env.SHOTS || '/tmp/att_leave_shots'; fs.mkdirSync(SH, { recursive: true });
  // 연차대장 그 달 사용 연차 (leave_recs 합) · 줄 수
  const LED = (m) => p.evaluate(m => { const s = window.__seed, o = {}, n = {}; Object.keys(s).filter(k => k.startsWith('leave_recs/')).forEach(k => { const x = s[k]; if (x.ym !== m || x.kind !== '연차') return; o[x.name] = Math.round(((o[x.name] || 0) + x.days) * 10) / 10; n[x.name] = (n[x.name] || 0) + 1; }); return { o, n }; }, m);
  const box = () => p.$eval('.ktlv', x => x.innerText).catch(() => '');
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('[data-jwho="1"]', { timeout: 8000 });
  await p.click('[data-jwho="1"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
  await p.waitForSelector('.c[data-i]'); await p.click('#days [data-d="2026-11-06"]'); await p.click('[data-t="close"]'); await sleep(300);
  await p.click('[data-ctab="att"]'); await sleep(800);
  const col = async n => p.$$eval('table.kt', (t, n) => { const T = t[0], hd = [...T.tHead.rows[0].cells].map(c => c.childNodes[0].textContent.trim()), j = hd.indexOf(n); return j < 0 ? null : [...T.tBodies[0].rows].map(r => r.cells[j].innerText.trim()); }, n);
  const cell = async (n, d) => { const j = await p.$$eval('table.kt', (t, n) => [...t[0].tHead.rows[0].cells].map(c => c.childNodes[0].textContent.trim()).indexOf(n), n); await p.click('table.kt tbody tr:nth-child(' + d + ') td:nth-child(' + (j + 1) + ')'); await sleep(200); };
  console.log('① 확정 전 미리 보기');
  let t = await box();
  ok(/📋 연차대장 반영/.test(t), '근태현황에 「📋 연차대장 반영」 칸');
  const ds = await col('다솜'); ok(ds && /연차/.test(ds[1]) && /무급/.test(ds[2]), '다솜 11/2 승인 연차 = 「연차」 · 11/3 무급 신청서 = 「무급」 (예전엔 연차로 보였음) → ' + (ds || []).slice(1, 3).join(','));
  ok(/나래 0 → 1 \(선지급 1\)/.test(t), '나래 선지급 0 → 1 (연차 안 써도 1개)');
  ok(/다솜 0 → 1 \(연차 1\)/.test(t), '다솜(선지급 아님) 0 → 1 · 무급은 연차로 안 셈');
  ok(!/가람 1 →/.test(t), '가람 이미 대장에 1 (선지급) = 같음 → 안 나옴');
  ok(/명단에 없는 분/.test(t) === false, '연차 안 쓴 명단 밖(마루)은 경고 없음');
  ok(/선지급 대상인데 이번 달 근태현황 표에 없는 분[^]*사랑 0/.test(t) && !/하늘/.test(t), '사랑(표에 없는 선지급)은 「그대로」 안내 · 하우스키핑 하늘은 안 나옴');
  ok(!/라온/.test(t), '라온(연차 대상 아님 · 연차 없음) 안 나옴');
  console.log('② 칸에 연차 · 반차 넣기 (확정 전 = 대장 안 바뀜)');
  await cell('나래', 2); await p.click('#ktpop [data-ktset="연차"]'); await sleep(250);
  await cell('나래', 3); await p.click('#ktpop [data-ktset="반차"]'); await sleep(250);
  await cell('마루', 3); await p.click('#ktpop [data-ktset="연차"]'); await sleep(250);
  t = await box(); ok(/나래 0 → 2\.5 \(선지급 1 \+ 연차 1\.5\)/.test(t), '나래 연차 1 + 반차 0.5 + 선지급 1 = 2.5');
  ok(/명단에 없는 분: 마루 연차 1/.test(t), '마루(명단에 없음) 연차 1 → 경고 · 안 넣음');
  let L = await LED('2026-11'); ok(!L.o['나래'] && L.o['가람'] === 1, '확정 전엔 연차대장 그대로');
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 950 }); await sleep(250);
    const bx = await p.$('.ktlv'); await bx.scrollIntoViewIfNeeded(); const r = await bx.boundingBox(); await p.screenshot({ path: SH + '/1_확정전_' + w + '.png', clip: { x: 0, y: Math.max(0, r.y - 10), width: w, height: Math.min(950 - Math.max(0, r.y - 10), r.height + 20) } });
    ok(!(await p.$eval('.ktlv', x => x.scrollWidth > x.clientWidth + 1)), w + 'px: 연차대장 칸 넘치지 않음'); }
  await p.setViewportSize({ width: 1500, height: 950 }); await sleep(200);
  console.log('③ ✅ 확정');
  await p.click('[data-klv="ok"]'); await sleep(900);
  ok(dlg === 1, '확정 전에 한 번 묻기');
  L = await LED('2026-11'); ok(L.o['나래'] === 2.5 && L.o['다솜'] === 1 && L.o['가람'] === 1 && L.n['가람'] === 1, '연차대장 11월: 나래 2.5 · 다솜 1 · 가람 1 (가람은 새 줄 없음) → ' + JSON.stringify(L.o));
  ok(!L.o['사랑'] && !L.o['마루'] && !L.o['하늘'], '사랑 · 마루 · 하늘 안 건드림');
  const un = await p.evaluate(() => window.__seed['leave_recs/r2'].days); ok(un === 2, '다솜 무급 2 그대로');
  const L10 = await LED('2026-10'); ok(L10.o['다솜'] === 3, '10월 기록 그대로');
  const memo = await p.evaluate(() => Object.values(window.__seed).filter(x => x && x.memo === '근태현황 확정').map(x => Object.keys(x).sort().join(',')));
  ok(memo.length === 2 && memo.every(k => k === 'at,by,days,kind,memo,name,pid,ym'), '새 줄 2개 · 규칙 칸(pid name ym days kind memo by at)만');
  t = await box(); ok(/✓ 11월 확정/.test(t) && /같아요 ✓/.test(t) && !(await p.$('[data-klv]')), '확정 표시 · 「같아요 ✓」 · 단추 사라짐');
  const ktc = await p.evaluate(() => window.__seed['jbr/cfg-2026-11'].ktc); ok(ktc && ktc.rows.length >= 3 && ktc.hist.length === 1, '확정 기록 cfg-2026-11.ktc');
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 950 }); await sleep(250);
    const bx = await p.$('.ktlv'); await bx.scrollIntoViewIfNeeded(); const r = await bx.boundingBox(); await p.screenshot({ path: SH + '/2_확정뒤_' + w + '.png', clip: { x: 0, y: Math.max(0, r.y - 10), width: w, height: Math.min(950 - Math.max(0, r.y - 10), r.height + 20) } });
    ok(!(await p.$eval('.ktlv', x => x.scrollWidth > x.clientWidth + 1)), w + 'px: 확정 뒤 칸 넘치지 않음'); }
  await p.setViewportSize({ width: 1500, height: 950 }); await sleep(200);
  console.log('④ 확정 뒤 고치면 자동으로 다시 맞춤 (덮어쓰기 · 중복 없음)');
  await cell('나래', 3); await p.click('#ktpop .del'); await sleep(900);
  L = await LED('2026-11'); ok(L.o['나래'] === 2, '나래 반차 지움 → 대장 2.5 → 2');
  await cell('가람', 4); await p.click('#ktpop [data-ktset="연차"]'); await sleep(900);
  await cell('가람', 5); await p.click('#ktpop [data-ktset="교육"]'); await sleep(900);
  L = await LED('2026-11'); ok(L.o['가람'] === 2, '가람 연차 1 넣음 → 선지급 1 + 1 = 2 (교육은 연차 아님)');
  await cell('나래', 2); await p.click('#ktpop [data-ktset="연차"]'); await sleep(900);
  L = await LED('2026-11'); const n0 = L.n['나래']; ok(L.o['나래'] === 2, '같은 값 다시 넣어도 그대로 2 (중복 없음)');
  // 빨리 두 번
  await cell('다솜', 4); await p.click('#ktpop [data-ktset="연차"]'); await cell('다솜', 5); await p.click('#ktpop [data-ktset="반차"]'); await sleep(1500);
  L = await LED('2026-11'); ok(L.o['다솜'] === 2.5, '빨리 두 번 고쳐도 겹치지 않음: 다솜 = 11/2 📋 연차 1 + 11/4 연차 1 + 11/5 반차 0.5 = 2.5 → ' + L.o['다솜']);
  ok(L.n['나래'] === n0, '바뀐 게 없으면 새 줄 안 씀');
  console.log('⑤ 다른 곳(연차 관리 월 사용 입력)에서 바꾼 경우');
  await p.evaluate(() => { window.__seed['leave_recs/zz'] = { pid: 'p2', name: '나래', ym: '2026-11', days: 1, kind: '연차', memo: '월 입력', by: '소장', at: Date.now() }; });
  await p.click('[data-ctab="unit"]'); await sleep(200); await p.click('[data-ctab="att"]'); await sleep(900);   // 탭을 다시 열면 새로 읽음
  t = await box(); ok(/연차대장과 다른 분 1명/.test(t) && /나래 3 → 2/.test(t) && !!(await p.$('[data-klv="ok"]')), '대장 3 ≠ 근태 2 → 「다른 분 1명」 · 🔄 다시 맞추기');
  await p.click('[data-klv="ok"]'); await sleep(900); L = await LED('2026-11'); ok(L.o['나래'] === 2 && dlg === 1, '🔄 다시 맞추기 (묻지 않음) → 2');
  await p.screenshot({ path: SH + '/3_근태표.png' });
  console.log('⑥ 연차 관리 화면에 그대로 보임');
  ok(errs.length === 0, '화면 오류 없음 ' + errs.join(' | '));
  console.log('\n' + pass + ' 통과 · ' + fail + ' 실패'); await b.close(); process.exit(fail ? 1 : 0);
})();
