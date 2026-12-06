// 🖼 월 전체 엑셀 모양 확인 (2026-11-30) — node test/jbr_xl_look.js [출력폴더]  (가명 · 만든 자료)
//   월 전체 엑셀을 내려받아 LibreOffice 로 PDF → 쪽 그림. 같은 날 🖨 인쇄 화면도 그림으로 떠서 나란히 비교
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM_DIR || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = process.argv[2] || '/tmp/xl_look';
const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라', '자람', '하늘', '한별', '보람'];
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) { if (f >= 30 && s > 6) continue; ROOMS.push(String(f * 100 + s)); }
function dayDoc(ds, k, src) { const r = {};
  ROOMS.forEach((rm, i) => { const v = (i * 7 + k * 3) % 11;
    r[rm] = v === 0 ? ['', '', '', '', 0, 1] : v === 1 ? ['', '', '', '', 0, 0] : v === 2 ? ['2', '', '', '', 0, 0] : [String((v % 4) + 1), NAMES[(i + k) % NAMES.length], v === 5 ? 'VIP 과일' : v === 8 ? '엑베 요청' : '', v === 9 ? '17시 입실' : '', v % 3 === 0 ? 1 : 0, 0]; });
  return { date: ds, src, rooms: ROOMS, r, xl: {}, cards: NAMES.map((n, j) => ({ n, u: j === 11 ? '휴' : '9', in: j === 2 })), groups: [{ name: '가나상사', time: '15:00', rooms: '1201,1202,1203,1204' }, { name: '다라학교', time: '16:30', rooms: '905,906,907' }], roster: src === 'excel' ? NAMES : undefined, at: Date.now() - 864e5 }; }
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
  let [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-exp]').then(() => p.click('[data-xlm]'))]);
  const f = path.join(OUT, 'month.xlsx'); await dl.saveAs(f);
  [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-exp]').then(() => p.click('[data-xld]'))]); await dl.saveAs(path.join(OUT, 'day.xlsx'));
  // 🖨 인쇄 쪽 그림 (비교용)
  await p.evaluate(() => { const pv = buildReport(); pv.classList.add('cap'); pv.style.left = '0'; pv.style.position = 'absolute'; pv.style.zIndex = 99999; });
  const pgs = await p.$$('#pv .qpg'); for (let k = 0; k < pgs.length; k++) await pgs[k].screenshot({ path: path.join(OUT, 'print_' + (k + 1) + '.png') });
  console.log(errs.length ? '❌ ' + errs.join('\n') : '✅ 오류 없음');
  await b.close();
  execFileSync('soffice', ['--headless', '--convert-to', 'pdf', '--outdir', OUT, f], { stdio: 'ignore' });
  execFileSync('pdftoppm', ['-r', '110', '-png', path.join(OUT, 'month.pdf'), path.join(OUT, 'xl')]);
  console.log(fs.readdirSync(OUT).join(' '));
})();
