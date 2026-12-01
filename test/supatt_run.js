// 📅 정비보조 근태현황 시험 (2026-12-01) — node test/supatt_run.js [사진 폴더]   (가명 · 가짜 store)
//   지난달(11월) 출퇴근 기록 → 표 (출근한 날만 · 쉬는 날 빈칸) · 퇴근 없음 / 「출근?」(더티 체크만 있음) 확인 칸 · 칸 눌러 넣기 · 고치기 · 지우기 · 엑셀
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm'), dirty: process.env.DIRTY || path.resolve(__dirname, '../../dirty') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const seoul = t => new Date(t + 9 * 3600e3).toISOString();
const NOW = Date.now(), THIS = seoul(NOW).slice(0, 7);
const PREV = (() => { const d = new Date(Date.UTC(+THIS.slice(0, 4), +THIS.slice(5, 7) - 2, 1)); return d.toISOString().slice(0, 7); })();
const ND = new Date(Date.UTC(+PREV.slice(0, 4), +PREV.slice(5, 7), 0)).getUTCDate();
const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다'];
const D = i => PREV + '-' + String(i).padStart(2, '0');
const T = (d, hm) => Date.parse(d + 'T' + hm + ':00+09:00');
function seed() {
  const s = { 'meta/relay': { ok: true, at: NOW }, 'sup_meta/relay': { ok: true, at: NOW } };
  s['uploads/hubpin_close'] = { csv: '', kind: 'hubpin', salt: 'tst0', h: 'a79afebc0f318cc6bcd1bd6d3ab1acc57eefefd9cb8cda02e8f9030f757d2c92' };   // 1234
  let id = 0; const add = (d, tab, row, at, by) => { s['sup/' + d + '/rows/r' + (id++)] = { tab, row: [null, d].concat(row), at, clientAt: at, by: by || '본인' }; };
  for (let i = 5; i <= ND; i++) {   // 1~4일 = 앱 옮기기 전 (기록 없음)
    const d = D(i);
    NAMES.forEach((n, k) => {
      if ((i + k) % 7 === 0 || (i + k) % 7 === 3) return;   // 주 2일 휴무
      if (n === '다솜' && i === 18) { ['1001', '1002', '1003', '1004', '1005'].forEach((r, j) => add(d, '체크', ["'" + r, '메이드1', n, '완료', ''], T(d, '09:' + (10 + j * 7)))); return; }   // 출근 체크를 빠뜨림
      const m = String((k * 3 + i) % 10).padStart(2, '0');
      add(d, '근태', [n, '출근', '더티', '', '본인', ''], T(d, '07:5' + m.slice(1)));
      if (n === '나래' && i === 12) return;   // 퇴근 체크를 빠뜨림
      add(d, '근태', [n, '퇴근', '', '', '본인', ''], T(d, '16:5' + m.slice(1)));
      if (n === '라온' && i === 20) add(d, '근태', [n, '퇴근', '', '', '관리자', "'17:30"], T(d, '18:00'), '관리자');   // 정비 지원 앱에서 관리자가 고친 날
    });
    if (i % 7 && i % 7 !== 3) add(d, '체크', ["'1101", '메이드2', '가람', '완료', ''], T(d, '10:00'));   // 출근한 날 더티 체크 (「출근?」 안 뜸)
  }
  return s;
}
async function open(b, opt) {
  const ctx = await b.newContext(Object.assign({ acceptDownloads: true, timezoneId: 'Asia/Seoul', locale: 'ko-KR' }, opt));
  await ctx.addInitScript(s => { window.__seed = s; window.__hubFast = 1; }, seed());
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    if (!ROOT[app]) return route.fulfill({ status: 404, body: 'nf' });
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app], f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.json$/.test(file) ? 'application/json' : 'application/octet-stream';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  await p.goto(BASE + 'hub/');
  await p.waitForSelector('#pw'); await p.fill('#pw', 'pw'); await p.click('[data-login]');
  await p.waitForFunction(() => document.querySelector('.hm-tile, .hm-sec')); await sleep(400);
  await p.click('[data-go="close"]'); await p.waitForSelector('.pn-in'); await p.type('.pn-in', '1234'); await sleep(500);
  await p.click('[data-cmenu="sup"]'); await sleep(200);   // 12/1 결산 = 항목 목록
  await p.click('[data-sa="prev"]'); await sleep(100);
  await p.click('[data-sa="make"]'); await p.waitForSelector('table.sa-t', { timeout: 8000 });
  return p;
}
const cellOf = (p, n, day) => p.evaluate(([n, i]) => { const td = document.querySelector('td[data-sacell="' + n + '|' + i + '"]'); return td ? { cls: td.className, txt: td.innerText.replace(/\n/g, ' '), tip: td.title || '' } : null; }, [n, day - 1]);
const rowAmt = (p, n) => p.evaluate(n => { const tr = [...document.querySelectorAll('table.sa-p tbody tr')].find(r => r.querySelector('td.sa-n b').innerText === n); return tr ? Number(tr.querySelector('td.amt').innerText.replace(/,/g, '')) : null; }, n);
const DAILY = 55728;
(async () => {
  const b = await chromium.launch();
  console.log('① PC 1288px: 지난달 출역표 (10월 양식 · 금액)');
  let p = await open(b, { viewport: { width: 1288, height: 900 } });
  const main = await p.innerText('main');
  ok(/#close\/sup/.test(p.url()) && /정비보조 근태현황/.test(main) && !/결산마감 특이사항/.test(main), '결산 목록 → 정비보조 근태현황만 따로 열림');
  ok(await p.locator('table.sa-p tbody tr').count() === NAMES.length, '세로 = 사람 ' + NAMES.length + '명');
  ok(await p.locator('table.sa-p thead th.dy').count() === ND, '가로 = ' + ND + '일');
  const c1 = await cellOf(p, '가람', 6);
  ok(c1 && /\bw\b/.test(c1.cls) && c1.txt === '출근' && /07:5\d~16:5\d/.test(c1.tip), '출근한 날 = 「출근」 (시각은 마우스 올리면) ' + (c1 && c1.tip));
  const off = await cellOf(p, '가람', 7);
  ok(off && /\be\b/.test(off.cls) && off.txt === '', '쉬는 날 = 빈칸');
  const no = await cellOf(p, '나래', 12);
  ok(no && /\bno\b/.test(no.cls) && no.txt === '출근' && /퇴근 없음/.test(no.tip), '퇴근 기록 없음 = 주황 출근 (출근으로 셈)');
  const sg = await cellOf(p, '다솜', 18);
  ok(sg && /\bsg\b/.test(sg.cls) && sg.txt === '?', '출근 기록 없는데 더티 체크 = 「?」');
  const fx = await cellOf(p, '라온', 20);
  ok(fx && /\bfx\b/.test(fx.cls) && /17:30/.test(fx.tip), '앱에서 관리자가 고친 날 = ✎');
  ok(/기록이 하나도 없어요/.test(await p.innerText('.sa-warn')), '1~4일 기록 없음 안내');
  ok(/확인할 칸 2개/.test(await p.innerText('.sa-chk')), '🔎 확인할 칸 2개');
  const att0 = await p.evaluate(() => [...document.querySelectorAll('table.sa-p tbody tr')].map(r => +r.children[r.children.length - 2].innerText));
  const amt0 = await rowAmt(p, '가람');
  ok(amt0 === att0[0] * DAILY, '지급 금액 = 출근일수 × 정시 일급 55,728 (' + amt0 + ')');
  const tot0 = await p.evaluate(() => document.querySelector('.sa-kpi.pay b').innerText);
  ok(tot0.replace(/[^\d]/g, '') == att0.reduce((a, b) => a + b, 0) * DAILY, '총 지급 금액 ' + tot0);
  const foot = await p.evaluate(() => [...document.querySelectorAll('table.sa-p tfoot tr')].map(r => r.children[6].innerText));
  ok(Number(foot[0]) === 4 && Number(foot[1]) === Math.round(4 * DAILY / 1000), '일자별 출근 인원 · 지급 금액(천원) ' + foot.join(' / '));
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(200); await p.screenshot({ path: path.join(OUT, '1_출역현황_' + w + '.png') });
    const ov = await p.evaluate(() => { const c = document.querySelector('.sa-card').getBoundingClientRect(); return c.left >= 0 && c.right <= innerWidth + 1; }); ok(ov, w + 'px: 카드가 화면 안'); }
  await p.setViewportSize({ width: 1288, height: 900 });

  console.log('② 「?」 칸 눌러 출근 넣기');
  await p.click('td[data-sacell="다솜|17"]'); await p.waitForSelector('.sa-pop');
  const pv = await p.evaluate(() => [document.getElementById('sa-in').value, document.getElementById('sa-out').value]);
  ok(/더티 5실/.test(await p.innerText('.sa-pop')) && pv[0] && pv[1], '창: 더티 5실 체크 안내 + 평소 시각 미리 (' + pv.join('~') + ')');
  await p.fill('#sa-in', '08:00'); await p.fill('#sa-out', '17:00'); await p.click('[data-sa="save"]'); await sleep(500);
  const sg2 = await cellOf(p, '다솜', 18);
  ok(sg2 && /\bw\b/.test(sg2.cls) && /\bfx\b/.test(sg2.cls) && /08:00~17:00/.test(sg2.tip), '저장 → 출근 칸 + ✎');
  const rows = await p.evaluate(d => Object.entries(window.__seed).filter(([k, v]) => k.startsWith('sup/' + d + '/rows/') && v.by === '관리자').map(([, v]) => v.row), D(18));
  ok(rows.length === 2 && rows[0][3] === '출근' && rows[0][6] === '관리자' && rows[0][7] === "'08:00" && rows[1][3] === '퇴근' && rows[1][7] === "'17:00", '정비 지원 앱과 같은 모양 줄 (입력 관리자 · 지정시각)');

  console.log('③ 시간제 · 금액 직접 · 추가 지급');
  const b0 = await rowAmt(p, '바다');
  await p.click('td[data-sacell="바다|5"]'); await p.waitForSelector('.sa-pop');
  await p.click('[data-sapk="h"]'); await p.fill('#sa-pv', '2.25'); await p.screenshot({ path: path.join(OUT, '2_시간제_창.png') });
  await p.click('[data-sa="save"]'); await sleep(400);
  const h1 = await cellOf(p, '바다', 6);
  ok(h1 && /\bvr\b/.test(h1.cls) && h1.txt === '2.25h', '시간제 칸 = 2.25h (노랑)');
  ok(await rowAmt(p, '바다') === b0 - DAILY + Math.round(2.25 * 12384), '금액: 정시 대신 2.25 × 12,384');
  await p.click('td[data-sacell="바다|6"]'); await p.waitForSelector('.sa-pop'); await p.click('[data-sapk="a"]'); await p.fill('#sa-pv', '70,000'); await p.click('[data-sa="save"]'); await sleep(400);
  ok((await cellOf(p, '바다', 7)).txt === '7만' && await rowAmt(p, '바다') === b0 - 2 * DAILY + 27864 + 70000, '금액 직접 70,000 = 「7만」');
  const pay = await p.evaluate(ym => window.__seed['uploads/suppay_' + ym], PREV);
  ok(pay && pay.csv === '' && pay.cell['바다'][6] === 2.25 && pay.cell['바다'][7] === 70000 && pay.rate === 12384, '저장 uploads/suppay_' + PREV + ' (관리자만 읽는 곳)');
  await p.click('td[data-saper="가람"]'); await p.waitForSelector('.sa-pop');
  await p.click('[data-sasx="여"]'); await p.fill('#sa-ad', '27864'); await p.click('[data-sa="persave"]'); await sleep(200);
  ok(/사유/.test(await p.innerText('.sa-pop .er')), '추가 지급엔 사유가 있어야');
  await p.fill('#sa-wy', '1.5배 수당 적용'); await p.screenshot({ path: path.join(OUT, '3_사람설정_창.png') }); await p.click('[data-sa="persave"]'); await sleep(400);
  ok(await rowAmt(p, '가람') === amt0 + 27864 && /여 · 재직/.test(await p.innerText('td[data-saper="가람"]')), '추가 지급 더함 · 성별 · 구분 표시');
  // 초과 근로: 출근(정시)한 날 1시간 더
  const g0 = await rowAmt(p, '가람');
  await p.click('td[data-sacell="가람|5"]'); await p.waitForSelector('#sa-ot'); await p.fill('#sa-ot', '1.5'); await p.screenshot({ path: path.join(OUT, '6_초과근로_창.png') }); await p.click('[data-sa="save"]'); await sleep(400);
  const oc = await cellOf(p, '가람', 6);
  ok(oc && /출근/.test(oc.txt) && /\+1\.5h/.test(oc.txt) && /초과 1.5시간/.test(oc.tip), '초과 근로 칸 = 출근 +1.5h (' + (oc && oc.txt.replace(/\n/g, ' ')) + ')');
  ok(await rowAmt(p, '가람') === g0 + Math.round(1.5 * 12384), '금액: 정시 일급 + 1.5 × 12,384');
  ok((await p.evaluate(ym => window.__seed['uploads/suppay_' + ym], PREV)).ot['가람'][6] === 1.5, '초과 시간 저장 (ot)');
  await p.click('td[data-sacell="가람|5"]'); await p.waitForSelector('#sa-ot'); await p.fill('#sa-ot', '15'); await p.click('[data-sa="save"]'); await sleep(200);
  ok(/초과 근로 시간/.test(await p.innerText('.sa-pop .er')), '초과 시간 이상하면 막음'); await p.click('[data-sa="close"]');

  console.log('④ 퇴근 없음 고치기 · 출근 지우기 · 단가');
  await p.click('.sa-chip'); await p.waitForSelector('.sa-pop');
  ok(/나래/.test(await p.innerText('.sa-pop h3')), '확인할 칸 누르면 그 칸 창');
  await p.fill('#sa-out', '07:00'); await p.click('[data-sa="save"]'); await sleep(200);
  ok(/빨라요/.test(await p.innerText('.sa-pop .er')), '퇴근이 출근보다 빠르면 막음');
  await p.fill('#sa-out', '17:10'); await p.click('[data-sa="save"]'); await sleep(500);
  ok(/\bw\b/.test((await cellOf(p, '나래', 12)).cls) && !(await p.$('.sa-chk')), '퇴근 넣음 → 확인할 칸 끝');
  await p.click('td[data-sacell="마루|10"]'); await p.waitForSelector('.sa-pop'); await p.click('[data-sa="clear"]'); await sleep(500);
  const cl = await cellOf(p, '마루', 11);
  ok(cl && /\be\b/.test(cl.cls) && cl.txt === '', '이날 출근 지우기 → 빈칸 (휴무)');
  ok(!(await p.$('#sa-rate')) && /시급 12,384원/.test(await p.innerText('.sa-gear')), '시급은 작은 ⚙ 단추 하나 (평소엔 입력칸 없음)');
  const gA = await rowAmt(p, '가람');
  await p.click('[data-sa="rateopen"]'); await p.waitForSelector('#sa-rate'); await p.fill('#sa-rate', '13000'); await sleep(100);
  ok(/58,500원/.test(await p.innerText('#sa-dly')), '시급 넣는 대로 정시 일급 미리 13,000 × 4.5 = 58,500');
  await p.screenshot({ path: path.join(OUT, '7_시급설정_창.png') }); await p.click('[data-sa="rate"]'); await sleep(400);
  ok(!(await p.$('.sa-pop')) && /13,000/.test(await p.innerText('.sa-gear')) && await rowAmt(p, '가람') === gA + (58500 - DAILY) * att0[0] + Math.round(1.5 * 13000) - Math.round(1.5 * 12384), '시급 저장 → 일급 · 초과 금액 모두 자동으로 바뀜');
  await p.click('[data-sa="rateopen"]'); await p.waitForSelector('#sa-rate'); await p.fill('#sa-rate', '12384'); await p.click('[data-sa="rate"]'); await sleep(400);
  await p.fill('#sa-add', '사랑'); await p.click('[data-sa="add"]'); await sleep(200);
  ok(await p.locator('td[data-saper="사랑"]').count() === 1, '이름 추가 → 빈 줄');
  await p.screenshot({ path: path.join(OUT, '4_고친뒤_1288.png') });

  console.log('⑤ 엑셀 (10월 출역현황 배치)');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-sa="xlsx"]')]);
  const xf = path.join(OUT, '정비보조_출역현황_예시.xlsx'); await dl.saveAs(xf);
  let G = {};
  try { G = JSON.parse(cp.execFileSync('python3', ['-c', 'import openpyxl,sys,json;wb=openpyxl.load_workbook(sys.argv[1]);print(json.dumps({ws.title:[[c for c in r] for r in ws.iter_rows(values_only=True)] for ws in wb},ensure_ascii=False,default=str))', xf]).toString()); } catch (e) { console.log(e.message); }
  const A = G['출역현황'] || [], hi = A.findIndex(r => r && r[0] === '순번');
  ok(A.length && /정비보조 출역 현황/.test(A[0][0]) && hi > 0 && A[hi][1] === '성    명' && A[hi][4] === 1 && A[hi + 1][4] && A[hi].includes('지 급 금 액'), '엑셀: 제목 · 머리줄 (순번 · 성명 · 성별 · 구분 · 1~' + ND + '일 · 금액 칸)');
  const per = n => A.find(r => r && r[1] === n) || [];
  ok(per('가람')[4 + 5] === 1 && (per('가람')[4 + 6] == null), '엑셀: 출근 = 1 (「출근」으로 보임) · 휴무 = 빈칸');
  ok(per('바다')[4 + 5] === 2.25 && per('바다')[4 + 6] === 70000, '엑셀: 시간제 · 금액 칸');
  ok(/^=?COUNT\(/.test(String(per('가람')[4 + ND])) && /SUMPRODUCT/.test(String(per('가람')[4 + ND + 4])), '엑셀: 합계 칸은 수식 (10월 파일처럼)');
  ok(A.some(r => r && /일자별 출근 인원/.test(r[0])) && A.some(r => r && /일자별 지급 금액/.test(r[0])) && /총 지급 금액/.test(JSON.stringify(A[0])), '엑셀: 일자별 출근 인원 · 지급 금액 · 총 지급 금액');
  ok(per('가람')[4 + 5] === 1 && /초과근로/.test(String(per('가람')[4 + ND + 5])) && /ROUND/.test(String(per('가람')[4 + ND + 6])), '엑셀: 초과 시간 · 초과 근로액 칸 (수식)');
  const OS = G['초과근로'] || [], og = OS.find(r => r && r[1] === '가람') || [];
  ok(og[4 + 5] === 1.5 && OS.indexOf(og) === A.indexOf(per('가람')), '엑셀: 초과근로 시트 (출역현황과 같은 줄)');
  ok(G['설정'] && G['설정'][3][1] === 12384 && G['설정'][4][1] === 4.5, '엑셀: 설정 시트 (시급 · 정시 시간)');
  ok(!JSON.stringify(G).match(/\d\d:\d\d~/), '엑셀 어디에도 출퇴근 시각 없음');
  try { cp.execFileSync('soffice', ['--headless', '--convert-to', 'pdf', '--outdir', OUT, xf], { stdio: 'ignore', timeout: 90000 }); } catch (e) {}
  // 엑셀 프로그램이 계산한 값 = 앱 값 (LibreOffice 로 다시 계산)
  try { cp.execFileSync('soffice', ['--headless', '--convert-to', 'xlsx:Calc MS Excel 2007 XML', '--outdir', path.join(OUT, 'calc'), xf], { stdio: 'ignore', timeout: 90000 });
    const V = JSON.parse(cp.execFileSync('python3', ['-c', 'import openpyxl,sys,json;ws=openpyxl.load_workbook(sys.argv[1],data_only=True)["출역현황"];print(json.dumps([[c for c in r] for r in ws.iter_rows(values_only=True)],ensure_ascii=False,default=str))', path.join(OUT, 'calc', path.basename(xf))]).toString());
    const tr = V.find(r => r && /일자별 출근 인원/.test(r[0])), appTot = Number((await p.evaluate(() => document.querySelector('.sa-kpi.pay b').innerText)).replace(/[^\d]/g, ''));
    const vg = V.find(r => r && r[1] === '가람') || [];
    ok(vg[4 + ND + 5] === 1.5 && vg[4 + ND + 6] === Math.round(1.5 * 12384), '엑셀 다시 계산: 가람 초과 1.5시간 = ' + vg[4 + ND + 6] + '원');
    ok(tr && Math.round(tr[4 + ND + 9]) === appTot, '엑셀 수식으로 다시 계산한 총액 = 앱 총액 (' + (tr && tr[4 + ND + 9]) + ' / ' + appTot + ')');
  } catch (e) { ok(false, '다시 계산 ' + e.message); }
  ok(p.errs.length === 0, '화면 오류 없음 ' + p.errs.join(' | '));

  console.log('⑥ 휴대폰');
  const q = await open(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await q.screenshot({ path: path.join(OUT, '4_휴대폰.png') });
  await q.click('td[data-sacell="나래|11"]'); await q.waitForSelector('.sa-pop'); await q.screenshot({ path: path.join(OUT, '5_휴대폰_창.png') });
  ok(await q.evaluate(() => document.querySelector('.sa-pop').getBoundingClientRect().right <= innerWidth), '휴대폰: 창이 화면 안');
  ok(q.errs.length === 0, '화면 오류 없음 ' + q.errs.join(' | '));
  await b.close();
  console.log('\n통과 ' + pass + ' / 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
