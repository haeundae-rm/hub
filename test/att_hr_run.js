// 🧾 근태현황 × 입퇴사 서류 시험 (2026-11-29) — node test/att_hr_run.js  (가명)
//   입퇴사 서류(staff, 룸메이드) 입사 · 퇴사일 → 「확인할 사람」 · 「교육?」 칸 · 교육으로 채우기 · 퇴사일 vs 마지막 정비 · 명단 밖 입사자 줄 · 같은 이름 두 분
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['가람', '나래', '다솜', '라온'];
const ROOMS = []; for (let f = 10; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
function day(ds, offs) { const on = NAMES.filter(n => !offs.includes(n)), r = {}; ROOMS.forEach((rm, i) => { r[rm] = i < 40 ? ['1', on[i % on.length], '', '', 1, 0] : ['', '', '', '', 0, 1]; });
  return { date: ds, src: 'excel', rooms: ROOMS, r, xl: {}, cards: NAMES.map(n => ({ n, u: '9', in: false })), groups: [], roster: NAMES, at: Date.now() }; }
const OFF = { 2: ['나래'], 3: ['나래'], 4: ['나래'], 5: ['나래'], 6: ['나래'], 7: [], 8: ['다솜'], 9: ['다솜'], 10: ['다솜', '라온'] };
const SEED = { 'meta/rsync': { on: true, at: Date.now() }, 'jbr/cfg-2026-10': { kt: { gb: [['라온', '직원']] } },
  'leave_people/p1': { name: '나래', hire: '2026-11-03' }, 'leave_people/p2': { name: '다솜', hire: '2020-01-01' }, 'leave_people/p5': { name: '라온', hire: '', target: false },
  'staff/s1': { name: '나래', job: '룸메이드', hired: '2026-11-04', left: '', status: '재직' },          // 서류 입사 11/4 (연차 관리 11/3 보다 먼저 씀)
  'staff/s2': { name: '다솜', job: '룸메이드', hired: '2020-01-01', left: '2026-11-08', status: '퇴사' }, // 마지막 정비 11/7 → 다름
  'staff/s3': { name: '라온', job: '룸메이드', hired: '2019-05-01', left: '2026-11-09', status: '퇴사' }, // 마지막 정비 11/9 → 같음
  'staff/s4': { name: '바 다', job: '룸메이드', hired: '2026-11-05', left: '2026-11-06', status: '퇴사' }, // 명단 밖 · 교육 2일 뒤 퇴사
  'staff/s5': { name: '하늘', job: '하우스키퍼', hired: '2026-11-05', left: '', status: '재직' },        // 룸메이드 아님 → 안 나옴
  'staff/s6': { name: '가람', job: '룸메이드', hired: '2019-05-01', left: '', status: '재직' }, 'staff/s7': { name: '가람', job: '룸메이드', hired: '2026-11-02', left: '', status: '입사 진행' } };   // 같은 이름 두 분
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
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept());
  const KT = () => p.evaluate(() => { const k = (window.__seed['jbr/cfg-2026-11'] || {}).kt; if (!k) return null; const ar = (L, f) => (L || []).map(a => Array.isArray(a) ? 'NESTED' : f(a)); return { mk: ar(k.mk, a => [a.n, a.d, a.v]), gb: ar(k.gb, a => [a.n, a.g]), io: ar(k.io, a => [a.n, a.h, a.q]) }; });   // 저장본 {n,d,v} (12/1)
  const SH = process.env.SHOTS || '/tmp/att_hr_shots'; fs.mkdirSync(SH, { recursive: true });
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('[data-jwho="1"]', { timeout: 8000 });
  await p.click('[data-jwho="1"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
  await p.waitForSelector('.c[data-i]'); await p.click('#days [data-d="2026-11-10"]'); await p.click('[data-t="close"]'); await sleep(300);
  await p.click('[data-ctab="att"]'); await sleep(600);
  const col = async n => p.$$eval('table.kt', (t, n) => { const T = t[0], hd = [...T.tHead.rows[0].cells].map(c => c.childNodes[0].textContent.trim()), j = hd.indexOf(n); if (j < 0) return null;
    return { body: [...T.tBodies[0].rows].map(r => r.cells[j].innerText.trim()), foot: Object.fromEntries([...T.tFoot.rows].map(r => [r.cells[0].innerText.trim(), r.cells[j - 1] ? r.cells[j - 1].innerText.trim() : ''])) }; }, n);
  const box = () => p.$eval('.kti', x => x.innerText).catch(() => '');
  const line = n => p.$$eval('.kti .ktir', (xs, n) => { const x = xs.find(x => x.querySelector('b') && x.querySelector('b').innerText === n); return x ? { t: x.innerText, ok: x.classList.contains('ok') } : null; }, n);
  console.log('① 확인할 사람');
  let t = await box();
  ok(/확인할 사람 — 이번 달 입사 · 퇴사 4명/.test(t) && /✓ 1 \/ 4/.test(t), '이번 달 입사 · 퇴사 4명 (나래 · 다솜 · 라온 · 바다) · ✓ 1/4 → ' + (t.match(/✓ \d+ \/ \d+/) || [''])[0]);
  let L = await line('나래'); ok(L && /입사 11\/4/.test(L.t) && /입퇴사 서류/.test(L.t) && /「교육\?」 3일 \(11\/4 · 11\/5 · 11\/6\)/.test(L.t) && /첫 정비 11\/7/.test(L.t) && !L.ok, '나래: 서류 입사 11/4 (연차 관리 11/3 대신) · 교육? 3일 · 첫 정비 11/7');
  L = await line('다솜'); ok(L && /퇴사 11\/8/.test(L.t) && /다름/.test(L.t) && /마지막 정비 11\/7/.test(L.t) && !L.ok, '다솜: 서류 퇴사 11/8 vs 마지막 정비 11/7 → 다름');
  L = await line('라온'); ok(L && /퇴사 11\/9/.test(L.t) && /같아요/.test(L.t) && L.ok, '라온: 퇴사 11/9 = 마지막 정비 → ✓');
  L = await line('바다'); ok(L && /입사 11\/5/.test(L.t) && /교육\?」 2일/.test(L.t) && /아직 정비 없음/.test(L.t) && /퇴사 11\/6/.test(L.t) && /명단에 없는 분/.test(L.t), '바다(명단 밖): 입사 11/5 · 교육? 2일 · 퇴사 11/6 · 표에 줄 추가');
  ok(/같은 이름이 두 분[^]*가람/.test(t), '가람: 서류에 같은 이름 두 분 → 날짜 안 가져옴 안내');
  ok(!/하늘/.test(await p.innerText('#main')), '하우스키퍼(하늘)는 안 나옴');
  let na = await col('나래'), ba = await col('바다'), ga = await col('가람');
  ok(na && na.body[2] === '휴' && na.body[3] === '교육?' && na.body[5] === '교육?' && na.body[6] !== '교육?' && na.foot['근무일수'] === '4', '나래 표: 11/3 빗금 휴 · 11/4~6 「교육?」 · 아직 휴로 셈 (근무 4)');
  ok(ba && ba.body[4] === '교육?' && ba.body[5] === '교육?' && ba.body[6] === '휴' && ba.foot['근무일수'] === '0', '바다 줄: 11/5 · 11/6 교육? · 그 뒤 빗금');
  ok(ga && !ga.body.includes('교육?') && ga.foot['근무일수'] === '9', '가람: 서류 날짜 안 씀 → 그대로');
  ok(await p.$eval('table.kt thead', x => /바다\s*입사 11\/5\s*퇴사 11\/6\s*명단 밖/.test(x.innerText)), '머리칸 「바다 입사 11/5 퇴사 11/6 명단 밖」');
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 950 }); await sleep(250);
    const bx = await p.$('.kti'); await bx.scrollIntoViewIfNeeded(); await p.screenshot({ path: SH + '/1_확인할사람_' + w + '.png', clip: await (async () => { const r = await bx.boundingBox(); return { x: 0, y: Math.max(0, r.y - 10), width: w, height: Math.min(950 - Math.max(0, r.y - 10), r.height + 420) }; })() });
    const ov = await p.$$eval('.kti .ktir', xs => xs.some(x => x.scrollWidth > x.clientWidth + 1)); ok(!ov, w + 'px: 확인 칸 넘치지 않음'); }
  await p.setViewportSize({ width: 1500, height: 950 }); await sleep(200);
  console.log('② 교육으로 처리하기 → 며칠?');
  await p.click('[data-ktedu="나래"]'); await sleep(250);
  let ask = await p.$$eval('.ktask', xs => xs.map(x => x.innerText));
  ok(ask.length === 1 && /교육을 며칠 하셨나요\?/.test(ask[0]) && /1일[^]*2일[^]*3일/.test(ask[0]) && !/4일/.test(ask[0]) && /입사일 11\/4부터/.test(ask[0]), '「교육을 며칠 하셨나요?」 1~3일 · 교육 없음 · 취소');
  cfg = await KT(); ok(!cfg || !(cfg.mk || []).some(a => a[0] === '나래'), '묻기만 하고 아직 저장 안 함');
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 950 }); await sleep(250);
    const bx = await p.$('.kti'); await bx.scrollIntoViewIfNeeded(); const r = await bx.boundingBox(); await p.screenshot({ path: SH + '/3_며칠_' + w + '.png', clip: { x: 0, y: Math.max(0, r.y - 10), width: w, height: Math.min(950 - Math.max(0, r.y - 10), r.height + 20) } });
    ok(!(await p.$$eval('.kti .ktir', xs => xs.some(x => x.scrollWidth > x.clientWidth + 1))), w + 'px: 며칠 묻는 칸 넘치지 않음'); }
  await p.setViewportSize({ width: 1500, height: 950 }); await sleep(200);
  await p.click('[data-ktedn="나래:2"]'); await sleep(300);
  cfg = await KT();
  ok([4, 5].every(d => cfg.mk.some(a => a[0] === '나래' && a[1] === d && a[2] === '교육')) && cfg.mk.some(a => a[0] === '나래' && a[1] === 6 && a[2] === '휴'), '2일 → 11/4 · 5 교육 · 11/6 휴 저장');
  na = await col('나래'); ok(na.body[3] === '교육' && na.body[4] === '교육' && na.body[5] === '휴' && na.foot['근무일수'] === '6' && na.foot['연차 · 교육 등'] === '2', '나래 표: 교육 교육 휴 · 근무 6 · 연차·교육 2');
  const sameCol = await p.$$eval('table.kt', (t) => { const T = t[0], hd = [...T.tHead.rows[0].cells].map(c => c.childNodes[0].textContent.trim()), j = hd.indexOf('나래'), k = hd.indexOf('다솜');
    const a = T.tBodies[0].rows[5].cells[j], b = T.tBodies[0].rows[7].cells[k], g = x => { const s = getComputedStyle(x); return [x.className.replace(/\s*on\b/, ''), s.color].join('|'); }; return [g(a), g(b)]; });
  ok(sameCol[0] === sameCol[1], '넣은 「휴」 = 원래 휴 칸과 같은 모양 · 글자색 (' + sameCol.join(' / ') + ')');
  L = await line('나래'); ok(L && L.ok && /교육 2일 · 휴 1일 들어감/.test(L.t) && /일수 고치기/.test(L.t), '나래 줄 ✓ 「교육 2일 · 휴 1일 들어감」 · 일수 고치기');
  await p.screenshot({ path: SH + '/4_교육2일_휴.png' });
  await p.click('[data-ktedu="나래"]'); await sleep(250); await p.click('[data-ktedn="나래:3"]'); await sleep(300);
  na = await col('나래'); cfg = await KT(); ok(na.body[5] === '교육' && na.foot['근무일수'] === '7' && na.foot['연차 · 교육 등'] === '3' && !cfg.mk.some(a => a[0] === '나래' && a[2] === '휴'), '일수 고치기 3일 → 교육 3 · 휴 없음 · 근무 7');
  await p.click('[data-ktedu="바다"]'); await sleep(250); await p.click('[data-ktedn="바다:2"]'); await sleep(300); ba = await col('바다'); ok(ba.body[4] === '교육' && ba.foot['근무일수'] === '2', '바다 교육 2일 → 근무 2 (교육비 대상)');
  console.log('②-2 칸 단추: 공가 · 출장 빠짐 · 휴무');
  const cell = async (n, d) => { const j = await p.$$eval('table.kt', (t, n) => [...t[0].tHead.rows[0].cells].map(c => c.childNodes[0].textContent.trim()).indexOf(n), n); await p.click('table.kt tbody tr:nth-child(' + d + ') td:nth-child(' + (j + 1) + ')'); await sleep(200); };
  await cell('가람', 2);
  const btns = await p.$$eval('#ktpop button[data-ktset]', xs => xs.map(x => x.innerText.trim()));
  ok(!btns.includes('공가') && !btns.includes('출장') && btns.includes('휴무') && btns.includes('대체휴무'), '단추: ' + btns.join(' '));
  await p.screenshot({ path: SH + '/5_휴무단추.png', clip: await p.$eval('#ktpop', x => { const r = x.getBoundingClientRect(); return { x: r.x - 10, y: r.y - 10, width: r.width + 20, height: r.height + 20 }; }) });
  let ga0 = await col('가람'); await p.click('#ktpop [data-ktset="휴"]'); await sleep(300);
  ga = await col('가람'); cfg = await KT();
  ok(ga.body[1] === '휴' && +ga.foot['근무일수'] === +ga0.foot['근무일수'] - 1 && +ga.foot['휴무일수'] === +ga0.foot['휴무일수'] + 1 && cfg.mk.some(a => a[0] === '가람' && a[1] === 2 && a[2] === '휴'), '가람 11/2 휴무 → 「휴」 · 근무 −1 · 휴무 +1');
  const cl = await p.$$eval('table.kt', t => { const T = t[0], j = [...T.tHead.rows[0].cells].map(c => c.childNodes[0].textContent.trim()).indexOf('가람'); return T.tBodies[0].rows[1].cells[j].className; });
  ok(/\bkh\b/.test(cl), '휴무 칸 = 다른 휴 칸과 같은 모양 (kh)');
  { const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-xlc="att"]')]); await dl.saveAs(SH + '/근태_휴무.xlsx');
    const py = require('child_process').spawnSync('python3', ['-c', "import openpyxl,sys;ws=openpyxl.load_workbook(sys.argv[1])['근태현황'];h=[r for r in ws.iter_rows() if r[0].value=='일자'][0];j=[c.value for c in h].index('가람');r=[r for r in ws.iter_rows() if r[0].value=='11/2'][0];c=r[j];print(c.value,'|',c.number_format,'|',c.font.color.rgb if c.font.color else '')", SH + '/근태_휴무.xlsx'], { encoding: 'utf8' });
    const xo = (py.stdout || py.stderr).trim(); ok(/^0 \|.*휴/.test(xo), '엑셀 가람 11/2 = 0 (「휴」로 보임 · 다른 휴 칸과 같은 모양) → ' + xo); }
  await cell('가람', 2); ok(await p.$eval('#ktpop [data-ktset="휴"]', x => x.classList.contains('on')) && !!(await p.$('#ktpop .del')), '휴무 칸 다시 누르면 「휴무」 켜짐 · 지우기 있음');
  await p.click('#ktpop .del'); await sleep(300); ga = await col('가람'); ok(ga.body[1] === ga0.body[1], '지우기 → 원래 정비 유닛으로');
  console.log('③ 퇴사일 맞추기');
  await p.click('[data-ktqlw="다솜"]'); await sleep(300); cfg = await KT();
  ok(cfg.io.some(a => a[0] === '다솜' && a[1] === '2020-01-01' && a[2] === '2026-11-07'), '다솜 퇴사일 → 마지막 정비일 11/7 저장 (입사일 그대로)');
  L = await line('다솜'); ok(L && L.ok && /직접 정함/.test(L.t), '다솜 ✓ 직접 정함');
  await p.click('[data-ktqok="바다"]'); await sleep(300); L = await line('바다'); ok(L && L.ok, '바다 「서류 날짜 맞음」 → ✓');
  t = await box(); ok(/✓ 4 \/ 4/.test(t), '모두 확인 ✓ 4/4');
  await p.screenshot({ path: SH + '/2_다확인.png' });
  await p.click('details.ktset summary'); await sleep(150); const st = await p.innerText('details.ktset'); ok(/입퇴사 서류/.test(st) && /바다/.test(st), '👥 칸: 날짜 출처 「입퇴사 서류」 · 바다 줄');
  ok(errs.length === 0, '화면 오류 없음 ' + errs.slice(0, 2).join(' | '));
  console.log('\n' + pass + ' 통과 · ' + fail + ' 실패');
  await b.close(); process.exit(fail ? 1 : 0);
})();
