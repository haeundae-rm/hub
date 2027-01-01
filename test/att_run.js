// 📅 근태현황 시험 (2026-11-29) — node test/att_run.js  (가명)
//   유닛 있는 날 = 출근 · 없는 날 = 휴 · 🔀 시상 나눔 · ➖ VOC 차감은 출근일에 영향 없음 · 연차 관리(입사일 · 승인 연차) 미리 채움 · 칸 눌러 교육 넣기 · 지우기 · 결산 제외 · 공휴일 · 엑셀
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['가람', '나래', '다솜', '라온'];
const ROOMS = []; for (let f = 10; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
// 하루 40실: 교육생 10실 + 네 분 · off = 그날 쉬는 분 (그분 방은 가람이)
function day(ds, off) { const r = {}; ROOMS.forEach((rm, i) => { const n = NAMES[i % 4]; r[rm] = i < 40 ? ['1', i < 10 ? '교육생' : n === off ? '가람' : n, '', '', 1, 0] : ['', '', '', '', 0, 1]; });
  return { date: ds, src: 'excel', rooms: ROOMS, r, xl: {}, cards: NAMES.map(n => ({ n, u: '9', in: false })), groups: [], roster: NAMES, at: Date.now() }; }
const SEED = { 'meta/rsync': { on: true, at: Date.now() }, 'jbr/2026-11-02': day('2026-11-02', '나래'), 'jbr/2026-11-03': day('2026-11-03'), 'jbr/2026-11-04': day('2026-11-04', '라온'),
  'jbr/cfg-2026-11': { awards: [{ id: 'a1', k: '우수사원 시상', n: '라온', why: '칭찬 VOC', c: 4, u: 28, x: 0, st: '당월 지급 대상' }],   // 교육생 30유닛 중 28 → 쉬는 날(11/4)에도 나눔
    deduct: [{ id: 'd1', n: '다솜', why: '위생 · 청결 VOC', u: 1, d: '2026-11-03', room: '1003' }] },
  'leave_people/p1': { name: '나래', hire: '2026-11-03', quit: '' }, 'leave_people/p2': { name: '다솜', hire: '2020-01-01', quit: '' }, 'leave_people/p3': { name: '가람', hire: '2019-05-01' }, 'leave_people/p4': { name: '보라', hire: '2019-05-01', grp: 'hk' },
  'leave_people/p5': { name: '라온', hire: '', target: false }, 'jbr/cfg-2026-10': { kt: { gb: [['라온', '직원']] } },   // 라온 = 연차 대상 아님(→ 외주 추정)이지만 지난달 구분(직원)이 먼저
  'leave_apps/L1': { name: '다솜', status: '승인', kind: '연차', start: '2026-11-05', end: '2026-11-06', days: 2 }, 'leave_apps/L2': { name: '가람', status: '대기', kind: '연차', start: '2026-11-05', end: '2026-11-05', days: 1 } };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1500, height: 950 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; const D = Date, off = D.UTC(2026, 11, 2, 1, 0) - D.now(); window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + off); } static now() { return D.now() + off; } }; }, SEED);
  await ctx.route('**/*', r => { const u = r.request().url(); if (!u.startsWith(BASE)) return r.fulfill({ status: 200, body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: 'nf' });
    r.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept());
  // 저장본은 {n,d,v} 묶음 (12/1 — Firestore 는 배열 안 배열 못 받음) → 비교하기 쉽게 배열로
  const KT = () => p.evaluate(() => { const k = window.__seed['jbr/cfg-2026-11'].kt; if (!k) return null; const ar = (L, f) => (L || []).map(a => Array.isArray(a) ? 'NESTED' : f(a)); return { v: k.v, mk: ar(k.mk, a => [a.n, a.d, a.v]), gb: ar(k.gb, a => [a.n, a.g]), io: ar(k.io, a => [a.n, a.h, a.q]) }; });
  const SH = process.env.SHOTS || '/tmp/att_shots'; fs.mkdirSync(SH, { recursive: true });
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('[data-jwho="1"]', { timeout: 8000 }).catch(() => console.log('ERR', errs));
  await p.click('[data-jwho="1"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');   // 소장
  await p.waitForSelector('.c[data-i]'); await p.click('#days [data-d="2026-11-04"]'); await p.click('[data-t="close"]'); await sleep(300);
  // 객실정비현황에서 라온 11/4(쉬는 날)에 시상 나눔이 들어갔는지 먼저 확인 (보라 칸)
  const rowR = n => p.$$eval('.box table tr', (trs, n) => { const r = trs.find(tr => tr.cells[0] && tr.cells[0].innerText.trim().startsWith(n)); return r ? [...r.cells].map(c => c.innerText.trim()) : null; }, n);
  const ra = await rowR('라온');
  ok(ra && +ra[3] > 0, '전제: 객실정비현황 라온 11/4(쉬는 날)에 🔀 시상 나눔 ' + (ra && ra[3]) + '유닛 (보라 칸)');
  await p.click('[data-ctab="att"]'); await sleep(500);
  const col = async n => p.$$eval('table.kt', (t, n) => { const T = t[0], hd = [...T.tHead.rows[0].cells].map(c => c.childNodes[0].textContent.trim()), j = hd.indexOf(n); if (j < 0) return null;
    const body = [...T.tBodies[0].rows].map(r => r.cells[j].innerText.trim()), foot = {}; [...T.tFoot.rows].forEach(r => { foot[r.cells[0].innerText.trim()] = r.cells[j - 1] ? r.cells[j - 1].innerText.trim() : ''; }); return { body, foot }; }, n);
  console.log('① 출근 · 휴');
  let ga = await col('가람'), na = await col('나래'), da = await col('다솜'), la = await col('라온');
  ok(ga && ga.body[1] !== '휴' && ga.body[2] !== '휴' && ga.body[3] !== '휴' && ga.body[0] === '', '가람 11/2~4 출근 숫자 · 11/1(자료 없는 날) = 빈칸 → ' + (ga && ga.body.slice(0, 4).join(',')));
  ok(la && la.body[3] === '휴', '라온 11/4 = 휴 (시상 나눔 보라 칸이 있어도 출근 아님) → ' + (la && la.body[3]));
  const dr = await p.evaluate(() => 0); ok(da && da.body[2] === '8', '다솜 11/3 = 8 (VOC 차감 전 실제 유닛, 객실정비현황은 7) → ' + (da && da.body[2]));
  ok(na && na.body[1] === '휴' && na.body[2] === '7', '나래 입사 11/3 → 11/2 은 입사 전 (빗금 휴) · 11/3 출근');
  ok(await p.$eval('table.kt thead', t => /나래\s*입사 11\/3/.test(t.innerText)), '이름 아래 「입사 11/3」 표시');
  ok(da && da.body[4] === '연차' && da.body[5] === '연차', '다솜 11/5 · 11/6 = 📋 연차 관리 승인 연차로 미리 채움');
  ok(ga && ga.body[4] === '', '가람 11/5 = 대기 중 신청은 안 채움');
  ok(na && na.foot['만근 기준'] === '21', '나래 만근 기준 = 모두 같은 21 (입사는 표시만 — 소장님 11/29) → ' + (na && na.foot['만근 기준']));
  ok(ga && ga.foot['만근 기준'] === '21' && ga.foot['근무일수'] === '3' && ga.foot['특근 (±)'] === '-18', '가람 만근 21 · 근무 3 · 특근 −18');
  ok(da && da.foot['근무일수'] === '5' && da.foot['연차 · 교육 등'] === '2', '다솜 근무 5 (출근 3 + 연차 2)');
  ok(la && la.foot['휴무일수'] === '1', '라온(지난달 구분 직원 이어받음) 휴무일수 1');
  const bg = await p.$$eval('table.kt tbody tr', trs => [getComputedStyle(trs[0].cells[0]).backgroundColor, getComputedStyle(trs[2].cells[0]).backgroundColor]);
  ok(bg[0] === 'rgb(253, 242, 242)' && bg[1] !== bg[0], '토 · 일 줄 연분홍 (11/1 일요일)');
  const tm = await p.$$eval('table.kt tfoot td.tm', x => x.length); ok(tm >= 4, '만근 미달 빨간 칸 ' + tm);
  let t = await p.innerText('#main'); ok(/만근 기준일\s*21일/.test(t) && /결산 대상\s*4명/.test(t) && /만근 미달 4명/.test(t), '위 칸: 만근 21 · 대상 4명 · 미달 4명');
  await p.screenshot({ path: SH + '/1_근태현황.png', fullPage: false });
  console.log('② 칸 눌러 교육 넣기');
  await p.click('table.kt td[data-kc="0:8"]'); await sleep(200);   // 가람 11/9
  await p.screenshot({ path: SH + '/2_칸누르면_고르기.png' });
  await p.click('#ktpop [data-ktset="교육"]'); await sleep(300);
  let cfg = await KT();
  ok(cfg && cfg.mk.some(a => a[0] === '가람' && a[1] === 9 && a[2] === '교육'), '저장: kt.mk [가람, 9, 교육]');
  ga = await col('가람'); ok(ga.body[8] === '교육' && ga.foot['근무일수'] === '4', '가람 11/9 교육 → 근무 4');
  ok(await p.evaluate(() => window.__seed['jbr/cfg-2026-11'].awards.length === 1 && window.__seed['jbr/cfg-2026-11'].deduct.length === 1), '시상 · 차감 자료는 그대로');
  console.log('③ 연차 관리 것 지우기');
  await p.click('table.kt td[data-kc="2:4"]'); await sleep(200); await p.click('#ktpop [data-ktset=""]'); await sleep(300);
  cfg = await KT(); da = await col('다솜');
  ok(cfg.mk.some(a => a[0] === '다솜' && a[1] === 5 && a[2] === '×') && da.body[4] === '' && da.foot['근무일수'] === '4', '다솜 11/5 지움 → × 저장 · 근무 4');
  console.log('④ 다른 글자 · 쉬는 날 칸');
  await p.click('table.kt td[data-kc="3:3"]'); await sleep(200); await p.fill('#ktother', '대체휴무'); await p.click('#ktpop [data-ktset="?"]'); await sleep(300);
  la = await col('라온'); ok(la.body[3] === '대체휴무' && la.foot['휴무일수'] === '0', '라온 11/4 휴 → 대체휴무 (엑셀처럼 출근으로 셈)');
  console.log('⑤ 구분 · 퇴사일');
  await p.click('details.ktset summary'); await sleep(100);
  t = await p.innerText('details.ktset'); ok(/지난달 그대로/.test(t), '라온 구분 「지난달 그대로」 표시');
  await p.selectOption('[data-ktgb="라온"]', '유아이티'); await sleep(300);
  cfg = await KT();
  ok(cfg.gb && cfg.gb.length === 4 && cfg.gb.find(a => a[0] === '라온')[1] === '유아이티' && cfg.gb.find(a => a[0] === '가람')[1] === '직원', '구분 저장: 이번 달 명단 4명 전체 (라온 외주, 저장 글자는 예전 그대로 유아이티)');
  ok(!(await col('라온')) && /결산 대상\s*3명/.test(await p.innerText('#main')) && /외주\(그루 인사이트\) 1명 제외/.test(await p.innerText('#main')), '라온 외주 → 표에서 빠짐 · 3명');
  ok(!!(await p.$('details.ktset[open]')), '고친 뒤에도 설정 칸 열린 채');
  await p.fill('[data-ktio="가람:1"]', '2026-11-20'); await p.dispatchEvent('[data-ktio="가람:1"]', 'change'); await sleep(300);
  ga = await col('가람'); ok(ga && ga.foot['만근 기준'] === '21' && ga.body[25] === '휴' && await p.$eval('table.kt thead', t => /퇴사 11\/20/.test(t.innerText)), '가람 퇴사 11/20 → 표시만 (만근 21 그대로 · 그 뒤 빗금 휴)');
  await p.screenshot({ path: SH + '/3_사람별설정.png', fullPage: true });
  await p.selectOption('[data-ktgb="라온"]', '직원'); await sleep(300); await p.click('table.kt td[data-kc="3:3"]'); await sleep(200); await p.click('#ktpop [data-ktset=""]'); await sleep(300);
  la = await col('라온'); ok(la && la.body[3] === '휴', '라온 다시 넣고 대체휴무 지움 → 다시 휴');
  console.log('⑥ 엑셀');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-xlc="att"]')]);
  const fx = SH + '/근태현황_시험.xlsx'; await dl.saveAs(fx);
  const py = execFileSync('python3', ['-W', 'ignore', '-I', '-c', `
import openpyxl,sys,json
wb=openpyxl.load_workbook(sys.argv[1]); a=wb['근태현황']; s=wb['근태 요약']
hd=[c.value for c in a[7]]; j=hd.index('가람')+1; jr=hd.index('라온')+1
cells=[a.cell(r,j) for r in range(8,38)]
h=a.cell(11,jr)
foot={a.cell(r,1).value:a.cell(r,j).value for r in range(38,46)}
print(json.dumps({'sheets':wb.sheetnames,'hd':hd[:6],'fmt':h.number_format,'hfont':h.font.color.rgb,'we':a.cell(8,1).fill.fgColor.rgb,'tx':[c.value for c in cells if isinstance(c.value,str)],'foot':foot,'tk':a.cell(41,j).font.color.rgb,'sum':[c.value for c in s[9]][:8]},ensure_ascii=False))`, fx]).toString();
  const X = JSON.parse(py); console.log('    ' + py.trim().slice(0, 400));
  ok(X.sheets.join() === '근태현황,근태 요약', '시트 2장: 근태현황 · 근태 요약');
  ok(X.hd[0] === '일자' && X.hd[1] === '요일' && X.hd.includes('가람'), '머리줄 일자 · 요일 · 이름');
  ok(/휴/.test(X.fmt) && X.hfont === 'FF9AA7B4', '휴 칸 = 숫자 0 + 「휴」 표시 · 회색 글씨');
  ok(X.we === 'FFFDF2F2', '일요일 줄 연분홍');
  ok(X.tx.includes('교육'), '교육 글자 칸');
  ok(X.foot['근무일수'] === 4 && X.foot['만근 기준'] === 21 && X.foot['특근 (±)'] === -17, '아래 합계 근무 4 · 만근 21 · 특근 −17 (화면과 같음)');
  ok(X.tk === 'FFB3261E', '특근 음수 빨강');
  console.log('⑥-2 창 닫고 다시 열기 (12/1 소장님: 넣은 연차 · 교육이 사라짐)');
  const kept = await p.evaluate(() => window.__seed['jbr/cfg-2026-11']), kk = await KT();
  ok(kk && kk.v === 2 && !JSON.stringify(kk).includes('NESTED'), '저장본 = 배열 안 배열 없음 (Firestore 가 받는 모양)');
  const p3 = await ctx.newPage(); p3.on('pageerror', e => errs.push(String(e)));
  await p3.addInitScript(k => { window.__seed['jbr/cfg-2026-11'] = k; }, kept);
  await p3.goto(BASE + 'hub/jbr/'); await p3.waitForSelector('.c[data-i]').catch(async () => { await p3.click('[data-jwho="1"]'); await p3.fill('#jpw', 'pw'); await p3.click('[data-jlogin]'); await p3.waitForSelector('.c[data-i]'); });
  await p3.click('#days [data-d="2026-11-04"]'); await p3.click('[data-t="close"]'); await sleep(300); await p3.click('[data-ctab="att"]'); await sleep(500);
  const col3 = n => p3.$$eval('table.kt', (t, n) => { const T = t[0], hd = [...T.tHead.rows[0].cells].map(c => c.childNodes[0].textContent.trim()), j = hd.indexOf(n); return j < 0 ? null : [...T.tBodies[0].rows].map(r => r.cells[j].innerText.trim()); }, n);
  const g3 = await col3('가람'), d3 = await col3('다솜');
  ok(g3 && g3[8] === '교육' && d3 && d3[4] === '', '다시 연 창에도 가람 11/9 교육 · 다솜 11/5 지움 그대로');
  ok(await p3.$eval('table.kt thead', t => /퇴사 11\/20/.test(t.innerText)), '다시 연 창에도 가람 퇴사 11/20 그대로');
  for (const w of [1000, 1093, 1288, 1440]) { await p3.setViewportSize({ width: w, height: 900 }); await sleep(150); await p3.screenshot({ path: SH + '/7_다시연창_' + w + '.png' }); }
  await p3.close();
  console.log('⑦ 하우스키퍼 계정 (연차 관리 못 읽음 → 손으로 넣은 것만)');
  const p2 = await ctx.newPage(); p2.on('pageerror', e => errs.push(String(e)));
  await p2.evaluate(() => sessionStorage.clear()).catch(() => {});
  await p2.goto(BASE + 'hub/jbr/'); await p2.evaluate(() => { sessionStorage.removeItem('fu'); }); await p2.reload();
  await p2.click('[data-jwho="0"]'); await p2.fill('#jpw', 'pw'); await p2.click('[data-jlogin]'); await p2.waitForSelector('.c[data-i]');
  await p2.click('#days [data-d="2026-11-04"]'); await p2.click('[data-t="close"]'); await sleep(300); await p2.click('[data-ctab="att"]'); await sleep(400);
  t = await p2.innerText('#main'); ok(/소장 · 부소장 계정에서만/.test(t), '하우스키퍼: 안내 문구 · 화면은 그대로');
  ok(errs.length === 0, '화면 오류 없음 ' + errs.slice(0, 2).join(' | '));
  console.log('\n' + pass + ' 통과 · ' + fail + ' 실패');
  await b.close(); process.exit(fail ? 1 : 0);
})();
