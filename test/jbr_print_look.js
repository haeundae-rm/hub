// 🖨 정비보고서 인쇄 모양 확인 (2026-12-03) — node test/jbr_print_look.js [출력폴더]  (가명 · 만든 자료)
//   긴 메모 · 단체 줄이 있는 날을 실제 인쇄(A4 가로) PDF 로 뽑아 쪽 수 · 메모 잘림을 확인하고 쪽 그림을 남김
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM_DIR || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = process.argv[2] || '/tmp/print_look';
const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라', '자람', '하늘', '한별', '보람'];
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) { if (f >= 30 && s > 6) continue; ROOMS.push(String(f * 100 + s)); }
const LONG = { '2515': ['', '시설 · 객실 줄눈작업 일정 12/5까지 (욕실 사용 불가, 프런트 판매 금지)'], '913': ['', '시설(객실 줄눈 작업 일정) · 미정비'], '2215': ['SR100양생중 : 지시 1', ''], '2513': ['룸체→2614', ''], '2614': ['2513에서 옴', ''],
  '1708': ['VIP 과일 · 꽃', '17시 입실 · 엑베 2개 · 아기침대 요청 (체크인 전까지 꼭 확인)'] };
function dayDoc(ds, k, src) { const r = {};
  ROOMS.forEach((rm, i) => { const v = (i * 7 + k * 3) % 11;
    r[rm] = v === 0 ? ['', '', '', '', 0, 1] : v === 1 ? ['', '', '', '', 0, 0] : v === 2 ? ['2', '', '', '', 0, 0] : [String((v % 4) + 1), NAMES[(i + k) % NAMES.length], v === 5 ? 'VIP 과일' : v === 8 ? '엑베 요청' : '', v === 9 ? '17시 입실' : '', v % 3 === 0 ? 1 : 0, 0];
    if (LONG[rm]) { r[rm][0] = rm === '2515' || rm === '913' ? '3' : '1'; r[rm][2] = LONG[rm][0]; r[rm][3] = LONG[rm][1]; } });
  return { date: ds, src, rooms: ROOMS, r, xl: {}, cards: NAMES.map((n, j) => ({ n, u: j === 11 ? '휴' : '9', in: j === 2 })), groups: [{ name: '가나상사', time: '15:00', rooms: '712,713,714,715,812,813,814,815,614,615' }, { name: '다라학교', time: '16:30', rooms: '905,906,907' }], roster: src === 'excel' ? NAMES : undefined, at: Date.now() - 864e5 }; }
const SEED = { 'meta/rsync': { on: true, at: Date.now() } };
['2026-11-25', '2026-11-26', '2026-11-27'].forEach((d, k) => { SEED['jbr/' + d] = dayDoc(d, k, d === '2026-11-27' ? 'app' : 'excel'); });
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1440, height: 950 }, acceptDownloads: true });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; }, SEED);
  await ctx.route('**/*', async route => { const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(BASE + 'hub/jbr/'); await p.click('[data-jwho="0"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
  await p.waitForSelector('.c[data-i]'); await p.click('#days [data-d="2026-11-26"]'); await new Promise(r => setTimeout(r, 300));
  await p.evaluate(() => buildReport());
  // 메모 잘림 검사: 메모 글이 칸 밖으로 넘친 방
  const cut = await p.evaluate(() => { const pv = document.getElementById('pv'); pv.style.display = 'block'; pv.style.width = '283mm';
    const o = []; pv.querySelectorAll('table.qg td').forEach(td => { const m = td.querySelector('.qo'); if (!m) return; const w = td.querySelector('.qw') || td;
      if (m.scrollHeight > m.clientHeight + 1 || m.getBoundingClientRect().bottom > w.getBoundingClientRect().bottom + 0.5) o.push((td.querySelector('.qn') || {}).textContent); });
    pv.style.display = ''; pv.style.width = ''; return o; });
  const listed = await p.evaluate(() => [...document.querySelectorAll('#pv .qcutl td:first-child')].map(t => t.textContent));
  const lost = cut.filter(r => !listed.includes(r));
  console.log((lost.length ? '❌ 잘렸는데 4쪽 목록에 없음: ' + lost.join(', ') : '✅ 메모 잘림 없음') + ' (4쪽 전문 목록 ' + listed.length + '실: ' + listed.join(', ') + ')');
  await p.emulateMedia({ media: 'print' });
  await p.pdf({ path: path.join(OUT, 'print.pdf'), preferCSSPageSize: true, printBackground: true });
  const n = +execFileSync('pdfinfo', [path.join(OUT, 'print.pdf')]).toString().match(/Pages:\s+(\d+)/)[1];
  console.log((n === 4 ? '✅' : '❌') + ' 인쇄 쪽 수 ' + n);
  execFileSync('pdftoppm', ['-r', '130', '-png', path.join(OUT, 'print.pdf'), path.join(OUT, 'pg')]);
  // 월 전체 엑셀도 (날짜 시트 = 같은 4쪽) → LibreOffice PDF
  await p.emulateMedia({ media: 'screen' });
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-exp]').then(() => p.click('[data-xlm]'))]); const fx = path.join(OUT, 'month.xlsx'); await dl.saveAs(fx);
  console.log(errs.length ? '❌ ' + errs.join('\n') : '✅ 오류 없음');
  await b.close();
  execFileSync('soffice', ['--headless', '--convert-to', 'pdf', '--outdir', OUT, fx], { stdio: 'ignore' });
  const xt = execFileSync('pdftotext', ['-layout', path.join(OUT, 'month.pdf'), '-']).toString().split('\f');
  const mine = xt.map((t, k) => [k + 1, t]).filter(([, t]) => /정비보고서 2026-11-26/.test(t));
  console.log((mine.length === 4 ? '✅' : '❌') + ' 엑셀 11/26 시트 ' + mine.length + '쪽 (PDF ' + mine.map(x => x[0]).join(',') + '쪽)' + (/객실 메모 전문/.test(mine.map(x => x[1]).join('')) ? ' · 메모 전문 표 있음' : ''));
  if (mine.length) execFileSync('pdftoppm', ['-r', '110', '-f', String(mine[0][0]), '-l', String(mine[mine.length - 1][0]), '-png', path.join(OUT, 'month.pdf'), path.join(OUT, 'xl')]);
})();
