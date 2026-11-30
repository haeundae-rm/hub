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
  await p.click('[data-sa="prev"]'); await sleep(100);
  await p.click('[data-sa="make"]'); await p.waitForSelector('table.sa-t', { timeout: 8000 });
  return p;
}
const cellOf = (p, n, day) => p.evaluate(([n, i]) => { const td = document.querySelector('td[data-sacell="' + n + '|' + i + '"]'); return td ? { cls: td.className, txt: td.innerText.replace(/\n/g, ' ') } : null; }, [n, day - 1]);
(async () => {
  const b = await chromium.launch();
  console.log('① PC 1288px: 지난달 표');
  let p = await open(b, { viewport: { width: 1288, height: 900 } });
  const main = await p.innerText('main');
  ok(/정비보조 근태현황/.test(main) && !/월 출역표/.test(main) && /연차 대장/.test(main), '결산 안: 근태현황 카드 (예전 출역표 자리) + 연차 대장');
  ok(await p.locator('table.sa-t thead th').count() === NAMES.length + 2, '가로 = 사람 ' + NAMES.length + '명 + 일자 + 출근 인원');
  ok(await p.locator('table.sa-t tbody tr').count() === ND, '세로 = ' + ND + '일');
  const c1 = await cellOf(p, '가람', 6);
  ok(c1 && /\bw\b/.test(c1.cls) && /07:5\d 16:5\d/.test(c1.txt), '출근한 날 = 출근 · 퇴근 시각 (' + (c1 && c1.txt) + ')');
  const off = await cellOf(p, '가람', 7);
  ok(off && /\be\b/.test(off.cls) && off.txt === '', '쉬는 날 = 빈칸');
  const no = await cellOf(p, '나래', 12);
  ok(no && /\bno\b/.test(no.cls) && /퇴근\?/.test(no.txt), '퇴근 기록 없음 = 주황 「퇴근?」');
  const sg = await cellOf(p, '다솜', 18);
  ok(sg && /\bsg\b/.test(sg.cls) && /출근\?/.test(sg.txt), '출근 기록 없는데 더티 체크 = 「출근?」');
  const fx = await cellOf(p, '라온', 20);
  ok(fx && /\bfx\b/.test(fx.cls) && /17:30/.test(fx.txt), '앱에서 관리자가 고친 날 = ✎ + 고친 시각');
  ok(/1\/5|11\/1 ~ 11\/4|1 ~ /.test(await p.innerText('.sa-warn')) || /기록이 하나도 없어요/.test(await p.innerText('.sa-warn')), '1~4일 기록 없음 안내');
  ok(/확인할 칸 2개/.test(await p.innerText('.sa-chk')), '🔎 확인할 칸 2개');
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(200); await p.screenshot({ path: path.join(OUT, '1_근태현황_' + w + '.png') });
    const ov = await p.evaluate(() => { const c = document.querySelector('.sa-card').getBoundingClientRect(); return c.left >= 0 && c.right <= innerWidth + 1; }); ok(ov, w + 'px: 카드가 화면 안'); }
  await p.setViewportSize({ width: 1288, height: 900 });

  console.log('② 「출근?」 칸 눌러 출근 넣기');
  await p.click('td[data-sacell="다솜|17"]'); await p.waitForSelector('.sa-pop');
  const pv = await p.evaluate(() => [document.getElementById('sa-in').value, document.getElementById('sa-out').value]);
  ok(/더티 5실/.test(await p.innerText('.sa-pop')) && pv[0] && pv[1], '창: 더티 5실 체크 안내 + 평소 시각 미리 (' + pv.join('~') + ')');
  await p.screenshot({ path: path.join(OUT, '2_출근넣기_창.png') });
  await p.fill('#sa-in', '08:00'); await p.fill('#sa-out', '17:00'); await p.click('[data-sa="save"]'); await sleep(500);
  const sg2 = await cellOf(p, '다솜', 18);
  ok(sg2 && /\bw\b/.test(sg2.cls) && /\bfx\b/.test(sg2.cls) && /08:00 17:00/.test(sg2.txt), '저장 → 출근 칸 + ✎ (' + (sg2 && sg2.txt) + ')');
  const rows = await p.evaluate(d => Object.entries(window.__seed).filter(([k, v]) => k.startsWith('sup/' + d + '/rows/') && v.by === '관리자').map(([, v]) => v.row), D(18));
  ok(rows.length === 2 && rows[0][3] === '출근' && rows[0][6] === '관리자' && rows[0][7] === "'08:00" && rows[1][3] === '퇴근' && rows[1][7] === "'17:00", '정비 지원 앱과 같은 모양 줄 (입력 관리자 · 지정시각) ' + JSON.stringify(rows));

  console.log('③ 퇴근 없음 고치기 · 출근 지우기');
  await p.click('.sa-chip'); await p.waitForSelector('.sa-pop');
  ok(/나래/.test(await p.innerText('.sa-pop h3')), '확인할 칸 누르면 그 칸 창');
  await p.fill('#sa-out', '07:00'); await p.click('[data-sa="save"]'); await sleep(200);
  ok(/빨라요/.test(await p.innerText('.sa-pop .er')), '퇴근이 출근보다 빠르면 막음');
  await p.fill('#sa-out', '17:10'); await p.click('[data-sa="save"]'); await sleep(500);
  const no2 = await cellOf(p, '나래', 12);
  ok(no2 && /\bw\b/.test(no2.cls) && /17:10/.test(no2.txt), '퇴근 넣음 → 정상 칸');
  ok(!(await p.$('.sa-chk')) && /없음 ✓/.test(await p.innerText('.sa-kpis')), '확인할 칸 모두 끝 → 「없음 ✓」');
  await p.click('td[data-sacell="마루|10"]'); await p.waitForSelector('.sa-pop'); await p.click('[data-sa="clear"]'); await sleep(500);
  const cl = await cellOf(p, '마루', 11);
  ok(cl && /\be\b/.test(cl.cls) && cl.txt === '', '이날 출근 지우기 → 빈칸 (휴무)');
  await p.click('td[data-sacell="마루|10"]'); await p.waitForSelector('.sa-pop');
  ok(/출근취소/.test(await p.innerText('.sa-pop .his')), '창에 기록(이력) — 지운 것도 남음');
  await p.keyboard.press('Escape'); await sleep(100);

  console.log('④ 이름 추가 · 「출근」 글자만');
  await p.fill('#sa-add', '사랑'); await p.click('[data-sa="add"]'); await sleep(200);
  ok(await p.locator('table.sa-t thead th', { hasText: '사랑' }).count() === 1, '이름 추가 → 빈 칸 열');
  await p.click('[data-samode="mark"]'); await sleep(200);
  ok(/^출근/.test((await cellOf(p, '가람', 6)).txt), '「출근」 글자만 보기');
  await p.screenshot({ path: path.join(OUT, '3_출근글자만_1288.png') });

  console.log('⑤ 엑셀');
  await p.click('[data-samode="time"]'); await sleep(100);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-sa="xlsx"]')]);
  const xf = path.join(OUT, '정비보조_근태현황_예시.xlsx'); await dl.saveAs(xf);
  let G = {};
  try { G = JSON.parse(cp.execFileSync('python3', ['-c', 'import openpyxl,sys,json;wb=openpyxl.load_workbook(sys.argv[1]);print(json.dumps({ws.title:[[c for c in r] for r in ws.iter_rows(values_only=True)] for ws in wb},ensure_ascii=False,default=str))', xf]).toString()); } catch (e) { console.log(e.message); }
  const A = G['근태현황'] || [], hi = A.findIndex(r => r && r[0] === '일자');
  ok(A.length && /정비보조 근태현황/.test(A[0][0]) && hi > 0 && A[hi][2] === '가람', '엑셀: 제목 · 머리줄 (openpyxl 로 열림)');
  const rowD = i => A[hi + i] || [];
  ok(/^07:5\d~16:5\d$/.test(rowD(6)[2]) && (rowD(7)[2] == null || rowD(7)[2] === ''), '엑셀: 출근 = 시각 · 휴무 = 빈칸 (' + rowD(6)[2] + ')');
  ok(rowD(18)[2 + NAMES.indexOf('다솜')] === '08:00~17:00', '엑셀: 넣은 출근 반영');
  const foot = A.find(r => r && r[0] === '근무일수');
  ok(foot && Number(foot[2]) > 15, '엑셀: 근무일수 줄 (' + (foot && foot[2]) + ')');
  ok((G['근태 요약'] || []).some(r => r && r[1] === '다솜' && /18/.test(String(r[8]))), '엑셀 요약: 관리자가 넣은 날');
  try { cp.execFileSync('soffice', ['--headless', '--convert-to', 'pdf', '--outdir', OUT, xf], { stdio: 'ignore', timeout: 90000 }); } catch (e) {}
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
