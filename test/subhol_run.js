// 대체공휴일 유급 시험 (2027-01-01) — RM=…/rm node test/subhol_run.js  (가명)
//   10/5 출근자 1일 · 2027 부터 1.5일 누적 · 만근 미달 자동 소진 · 되돌리기 · 정산 · 엑셀 · 인쇄
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); }, sleep = ms => new Promise(r => setTimeout(r, ms));
// ---------- ① 셈만 (2027: 1.5일)
const W = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT.hub, 'jbr/subhol.js'), 'utf8'), W); const H = W.window.SUBH;
console.log('① 셈 (2027년 1.5일 누적)');
ok(H.rate(2026) === 1 && H.rate(2027) === 1.5 && H.rate(2028) === 1.5, '2026 = 1일, 2027부터 1.5일');
ok(H.daysOf(2026, { days: [{ date: '2026-10-05', name: '대체공휴일' }] }).join() === '2026-10-05', '2026 은 10/5 하나');
ok(H.daysOf(2027).length === 7 && H.daysOf(2028, { days: [{ date: '2028-05-08', name: '대체공휴일' }, { date: '2028-01-01', name: '신정' }] }).join() === '2028-05-08', '2027 일곱 날, 2028 은 국공휴 표에서');
const src = { y: '2027', today: '2027-05-10', ppl: [{ name: '가람', alias: ['가람A'] }], days: [{ d: '2027-02-09', list: ['가람', '나래'] }, { d: '2027-05-03', list: ['가람'] }], cfg: { '2027-02': { kt: { mk: [['가람A', 20, '유급'], ['나래', 22, '유급0.5']] } }, '2026-12': { kt: { mk: [['가람', 20, '유급']] } } }, sub: {} };
let C = H.calc(src); ok(C.by['가람'].have === 3 && C.by['가람'].used === 1 && C.by['가람'].left === 2, '가람 1.5 + 1.5 − 1 = 2 (다른 표기 합침, 지난해 것 안 섞임)'); ok(C.by['나래'].left === 1, '나래 1.5 − 반일 0.5 = 1');
const mon = (m, n) => Array.from({ length: n }, (_, i) => m + '-' + String(i + 1).padStart(2, '0')), TT = (m, n, rows) => ({ m, cal: mon(m, n), lastD: m + '-' + n, rows: rows.map(([nn, tk, off]) => ({ n: nn, tk, cells: mon(m, n).map((d, i) => (off.includes(i + 1) ? { k: 'h' } : { k: 'n', u: 8 })) })) });
let P = H.plan(TT('2027-02', 28, [['가람', -3, [3, 4, 11, 12]], ['나래', -2, [5, 8]]]), H.calc(Object.assign({}, src, { days: src.days.slice(0, 1), cfg: {} })), []);
ok(P.add.length === 1 && P.add[0].days.length === 1 && P.add[0].days[0] > '2027-02-09', '대체공휴일 다음 날부터만, 1.5일이면 하루만 넣고 0.5 이월 → ' + JSON.stringify(P.add.map(a => [a.n, a.days, a.after]))); ok(P.why.cell.includes('나래'), '부여 전 휴뿐이면 「넣을 칸 없음」');
C = H.calc(Object.assign({}, src, { cfg: {} })); P = H.plan(TT('2027-05', 31, [['가람', -5, [10, 11, 12, 13, 14, 15]]]), C, []); ok(P.add[0].days.length === 3 && P.add[0].after === 0, '1.5 + 1.5 = 3일 모이면 사흘');
P = H.plan(TT('2027-02', 28, [['가람', -5, [10, 11, 12]]]), H.calc(Object.assign({}, src, { cfg: { '2027-05': { kt: { mk: [['가람', 20, '유급'], ['가람', 21, '유급']] } } } })), []); ok(P.add[0].days.length === 1, '지난달을 나중에 고쳐도 이미 쓴 5월 몫까지 당겨 쓰지 않음');
const wk = H.workers('2027-02-09', { r: { 501: ['1', '가람'], 2901: ['1', '나래, 다솜'], 502: ['1', '교육생'], 503: ['1', '라온'] } }, null, { kt: { mk: [['마루', 9, '교육'], ['바다', 9, '연차']] } }, [{ name: '라온', out: true }]);
ok(wk.list.slice().sort().join() === '가람,나래,다솜,마루' && wk.src === '정비보고서', '출근자 = 정비한 분 + 교육, 유아이티, 교육생, 연차 뺌');
// ---------- ② 화면 (2026년 12월, 1/2 에 봄)
const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다'], ROOMS = []; for (let f = 10; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
// 12월 평일 23일. 휴무 수: 가람 10(−2) 나래 9(−1) 다솜 8(0) 라온 10(−2, 이미 유급 1) 마루 9(−1, 대상 아님) 바다 12/10 퇴사
const OFF = { 가람: [5, 6, 12, 13, 19, 20, 25, 26, 28, 29], 나래: [5, 6, 12, 13, 19, 20, 26, 27, 29], 다솜: [5, 6, 12, 13, 19, 20, 26, 27], 라온: [5, 6, 12, 13, 19, 20, 26, 27, 21, 22], 마루: [5, 6, 12, 13, 19, 20, 26, 27, 30], 바다: [] };
const SEED = { 'meta/rsync': { on: true, at: 1 }, 'rmsched/hol-2026': { year: 2026, days: [{ date: '2026-10-05', name: '대체공휴일' }, { date: '2026-12-25', name: '성탄절' }], rows: NAMES.concat('사랑').map(n => ({ name: n, v: { '2026-10-05': n === '마루' ? '휴무' : '출근' } })) },
  'rmsched/hol-2027': { year: 2027, days: [], rows: [] }, 'leave_people/p7': { name: '사랑', hire: '2022-01-01', quit: '2026-11-07', target: true },
  'jbr/cfg-2026-12': { awards: [], kt: { v: 2, mk: [{ n: '라온', d: 21, v: '유급' }, { n: '다솜', d: 27, v: '휴' }], gb: [], io: [] } } };
NAMES.forEach((n, i) => { SEED['leave_people/p' + i] = { name: n, hire: '2020-01-01', quit: n === '바다' ? '2026-12-10' : '', target: true }; });
for (let d = 1; d <= 31; d++) { const ds = '2026-12-' + String(d).padStart(2, '0'), on = NAMES.filter(n => !OFF[n].includes(d) && !(n === '바다' && d > 10)), r = {}; ROOMS.forEach((rm, i) => { r[rm] = i < 40 ? ['1', on[i % on.length], '', '', 1, 0] : ['', '', '', '', 0, 1]; });
  SEED['jbr/' + ds] = { date: ds, src: 'app', rooms: ROOMS, r, xl: {}, cards: NAMES.map(n => ({ n, u: '8', in: false })), groups: [], roster: NAMES, at: 1 }; }
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1440, height: 950 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR', acceptDownloads: true });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; const D = Date, off = D.UTC(2027, 0, 2, 1, 0) - D.now(); window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + off); } static now() { return D.now() + off; } }; }, SEED);
  await ctx.route('**/*', r => { const u = r.request().url(); if (!u.startsWith(BASE)) return r.fulfill({ status: 200, body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: 'nf' });
    r.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) }); });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept());
  const SH = process.env.SHOTS || '/tmp/subhol_shots'; fs.mkdirSync(SH, { recursive: true });
  const T = s => p.$eval(s, x => x.innerText.replace(/\s+/g, ' ')).catch(() => ''), mk = () => p.evaluate(() => window.__seed['jbr/cfg-2026-12'].kt.mk.map(a => a.n + a.d + a.v).sort().join(' ')), sub = () => p.evaluate(() => window.__seed['rmsched/sub-2026'] || {});
  const yes = async () => { await sleep(150); const q = await p.$('.ui-ask .pri, .uiask .pri, dialog[open] .pri, [data-uiok]'); if (q) await q.click(); await sleep(500); };
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('[data-jwho="1"]', { timeout: 8000 }); await p.click('[data-jwho="1"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]'); await p.waitForSelector('.c[data-i]');
  await p.evaluate(() => { const b = document.querySelector('[data-mon="2026-12"]'); if (b) b.click(); else { document.querySelector('[data-mtog]').click(); document.querySelector('[data-mon="2026-12"]').click(); } });
  await p.click('[data-t="close"]'); await sleep(300); await p.click('[data-ctab="att"]'); await sleep(900);
  console.log('② 단추와 미리 보기');
  ok(/대체공휴일 2명 소진 가능/.test(await T('.subb')), '단추에 소진 가능 인원 → ' + await T('.subb'));
  await p.click('.subb'); await sleep(700); let t = await T('.subx');
  ok(/대상 6명/.test(t) && /보유 \(쌓인 유급\) 6일/.test(t) && /소진 1일/.test(t), '10/5 출근 6명(마루 휴무 빼고), 손으로 넣어 둔 「유급」 1칸 이미 셈');
  const A = await T('.suba'); console.log('    ' + A);
  ok(/가람 미달 2일 → 12\/(28|29)/.test(A) && /나래 미달 1일 → 12\/29|나래 미달 1일 → 12\/28/.test(A), '가람 평일 휴(12/25 성탄절 피함), 나래 12/29'); ok(!/라온 미달/.test(A), '라온은 이미 씀'); ok(/만근을 채워 남는 분 1명 다솜/.test(A) && /없는 분 1명 사랑/.test(A), '못 쓰는 분 까닭'); ok(!/마루/.test(A), '마루는 대상 아님');
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 1100 }); await sleep(200); await p.evaluate(() => document.querySelector('.ctabs').scrollIntoView()); await p.screenshot({ path: SH + '/1_자동소진_' + w + '.png' }); ok(!(await p.$eval('.subx', x => x.scrollWidth > x.clientWidth + 1)), w + 'px 넘치지 않음'); }
  console.log('③ 자동 소진과 되돌리기');
  const before = await mk(); await p.click('[data-subskip="나래"]'); await sleep(150); ok(/^1명/.test(await T('[data-sub="run"]')), '이름 눌러 빼기 → ' + await T('[data-sub="run"]')); await p.click('[data-subskip="나래"]'); await sleep(150);
  await p.click('[data-sub="run"]'); await yes(); let m1 = await mk(); console.log('    ' + m1); ok(/가람2[89]유급/.test(m1) && /나래29유급/.test(m1) && /다솜27휴/.test(m1) && /라온21유급/.test(m1), '「유급」 저장, 있던 칸 그대로'); ok(((await sub()).auto || []).length >= 2 && !(await p.evaluate(() => Object.keys(window.__seed).some(k => k.startsWith('leave_recs/')))), '자동 칸 기록, 연차대장 안 건드림');
  ok(/더 소진할 수 있는 분이 없어요/.test(await T('.suba')), '다시 누를 것 없음 (중복 안 됨)');
  await p.click('[data-sub="undo"]'); await yes(); ok(await mk() === before, '되돌리면 처음과 같음 (손으로 넣은 라온 유급 남음)'); await p.click('[data-sub="run"]'); await yes(); ok(await mk() === m1, '다시 넣기');
  console.log('④ 대상자 고치기');
  await p.click('[data-sub="edit"]'); await sleep(150); await p.selectOption('#subn', '마루'); await p.click('[data-sub="addp"]'); await sleep(400); ok(/마루 미달 1일 → 12\/30/.test(await T('.suba')), '빠진 분 넣으면 바로 소진 대상'); await p.click('[data-subg="마루:2026-10-05"]'); await sleep(400); ok(!/마루/.test(await T('.subt')), '다시 빼기'); await p.click('[data-sub="edit"]');
  console.log('⑤ 정산 · 출력');
  await p.click('[data-sub="done"]'); await yes(); const D = (await sub()).done; ok(D && D.rows.map(r => r.n).sort().join() === '다솜,바다,사랑', '정산 확정 → ' + JSON.stringify(D)); ok(/정산 확정/.test(await T('.subx')) && !(await p.$('[data-sub="run"]')), '확정 뒤 자동 소진 닫힘');
  await p.screenshot({ path: SH + '/2_정산뒤.png' });
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-sub="xl"]')]); await dl.saveAs(SH + '/현황_가명.xlsx'); ok(/^(대체공휴일_유급_현황_2026\.xlsx|download)$/.test(dl.suggestedFilename()), '엑셀 → ' + dl.suggestedFilename());
  await p.evaluate(() => { HTMLIFrameElement.prototype.__x = 1; }); await p.click('[data-sub="print"]'); await sleep(600); const html = await p.$eval('#subpr', f => f.srcdoc); ok(/대체공휴일 유급 현황/.test(html) && !/·/.test(html), '인쇄본 (가운뎃점 없음)'); const q = await ctx.newPage(); await q.setContent(html); await q.pdf({ path: SH + '/현황_가명.pdf', preferCSSPageSize: true }); await q.close();
  console.log('⑥ 명단에서 빼기 · 되돌리기');
  await p.click('[data-subout="바다"]'); await yes(); await sleep(200); let z = await T('.subx'); ok(/대상 5명/.test(z) && /명단에서 뺀 분 1명 바다 1일, 1\/2 소장/.test(z) && !/바다/.test(await T('.subt')), '정산 확정 뒤에도 빼짐, 누가 언제 뺐는지 남음'); ok((await sub()).done.rows.map(r => r.n).join() === '다솜,사랑' && !/바뀌었어요/.test(z), '정산 명단에서도 같이 빠짐');
  await p.click('[data-subback="바다"]'); await sleep(400); z = await T('.subx'); ok(/대상 6명/.test(z) && /바뀌었어요/.test(z), '되돌리기, 정산 확정이 달라졌다고 알림');
  await p.click('[data-sub="undone"]'); await yes(); await p.click('[data-subout="바다"]'); await yes(); await p.click('[data-subout="사랑"]'); await yes(); z = await T('.subx'); ok(/정산 대상 1일 1명/.test(z) && /2026년 남은 1명 1일 정산 확정/.test(z), '두 분 빼면 정산 1명'); ok(!/바다|사랑/.test(await T('.suba')), '자동 소진 까닭 줄에서도 빠짐');
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 1100 }); await sleep(200); ok(!(await p.$eval('.subx', x => x.scrollWidth > x.clientWidth + 1)), w + 'px 넘치지 않음'); await p.evaluate(() => document.querySelector('.ctabs').scrollIntoView()); await p.screenshot({ path: SH + '/4_빼기_' + w + '.png' }); }
  await p.click('[data-sub="print"]'); await sleep(500); ok(!/바다|사랑/.test(await p.$eval('#subpr', f => f.srcdoc)), '인쇄본에서도 빠짐');
  console.log('⑦ 실시간으로 다시 그려도 스크롤 자리 그대로 (1/1 소장님)');
  await p.setViewportSize({ width: 420, height: 600 }); await sleep(200);
  const pos = () => p.evaluate(() => { const k = document.querySelector('table.kt').closest('.scroll'), s = document.querySelector('.subt'); return [Math.round(scrollY), k.scrollLeft, s.scrollLeft, s.scrollHeight > s.clientHeight + 1].join(); });
  await p.evaluate(() => { scrollTo(0, 700); document.querySelector('table.kt').closest('.scroll').scrollLeft = 90; document.querySelector('.subt').scrollLeft = 60; }); await sleep(150); const q0 = await pos(); for (let i = 0; i < 3; i++) { await p.evaluate(() => window.JBR.redraw()); await sleep(250); } ok(await pos() === q0 && /^700,90,60,false$/.test(q0), '화면, 근태표, 누적 표 자리 그대로, 누적 표 안쪽 세로 스크롤 없음 → ' + q0 + ' / ' + await pos());
  await p.setViewportSize({ width: 1440, height: 950 });
  await p.click('[data-suby="2027"]'); await sleep(600); ok(/유급 1.5일/.test(await T('.subx')) && /12\/27\(월\) 예정/.test(await T('.subx')), '2027년 보기: 1.5일, 일곱 날 예정'); await p.screenshot({ path: SH + '/3_2027년.png' });
  ok(!errs.length, '화면 오류 없음 ' + errs.join(' | ')); console.log('\n' + pass + ' 통과 · ' + fail + ' 실패'); await b.close(); process.exit(fail ? 1 : 0);
})();
