// 🗓️ 사우나 · 미화 확정 스케줄 보기 · 고치기 시험 (2026-12-01) — node test/hand_view_run.js [사진 폴더]   (가명)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || '/tmp/hand_view_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const YM = '2026-11', ND = 30, NAMES = ['가나다', '나다라', '다라마', '라마바', '마바사'];
const sv = (i) => Array.from({ length: ND }, (_, d) => (d + i) % 7 === 0 ? '/' : ['A', 'B', 'C'][(d + i) % 3]);
const mv = (i) => Array.from({ length: ND }, (_, d) => (d + i) % 7 === 0 ? '주' : (d + i) % 11 === 0 ? '연' : ['A', 'A1', 'C', 'E'][i % 4]);
const SAUNA = { kind: 'hand', sub: 'sauna', ym: YM, done: '2026-12-01T10:00:00.000Z', by: '소장', n: 5, hist: [{ done: '2026-12-01T10:00:00.000Z', by: '소장', n: 5 }],
  D: { rows: NAMES.map((n, i) => ({ id: 's' + i, no: String(i + 1), name: n, sub: '출근', v: sv(i) })), flag: { 's1|3': { t: 'ai', why: '애매' } }, notes: [], review: null, xname: '', done: '2026-12-01T10:00:00.000Z' } };
const MIHWA = { kind: 'hand', sub: 'mihwa', ym: YM, done: '2026-12-01T10:05:00.000Z', by: '부소장', n: 4, hist: [],
  D: { rows: NAMES.slice(0, 4).map((n, i) => ({ id: 'm' + i, no: '', name: n, grp: ['외부조', '내부조', '로비조', '공조'][i], v: mv(i), paper: { x: '', 주: '', 연: '', 공: '', 계: '' } })), flag: {}, notes: [], review: null, xname: '', done: '2026-12-01T10:05:00.000Z' } };
const SEED = { ['close_rec/hand_sauna_' + YM]: SAUNA, ['close_rec/hand_mihwa_' + YM]: MIHWA };
async function page(b, vp, who, more) {
  const ctx = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', acceptDownloads: true }, vp));
  await ctx.addInitScript(([s, w]) => { window.__seed = s; if (w && !sessionStorage.getItem('fu')) sessionStorage.setItem('fu', JSON.stringify(w)); sessionStorage.setItem('hub_pin_ok_close', String(Date.now() + 9e5)); },
    [Object.assign({}, SEED, more || {}), who === 'hk' ? { uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'x+hk@x' } : who === 'none' ? null : { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'x+admin@x' }]);
  await ctx.route('**/*', async route => {
    const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    if (!ROOT[app]) return route.fulfill({ status: 404, body: 'nf' });
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app], f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('dialog', d => d.accept());
  await p.goto(BASE + 'hub/hand/view.html#' + YM); await sleep(700); return p;
}
(async () => {
  const b = await chromium.launch();
  console.log('① 소장 계정 · 다른 기기 (이 기기엔 아무것도 없음)');
  const p = await page(b, { viewport: { width: 1288, height: 900 } });
  await p.waitForSelector('table.g', { timeout: 6000 }).catch(() => {});
  ok(/2026년 11월/.test(await p.innerText('main')) && /확정/.test(await p.innerText('.stc')), '11월 · 「확정」 표시');
  ok(await p.$$eval('table.g tbody tr', t => t.length) === 5 && /12\/01 10:00 · 소장/.test(await p.innerText('.info')), '사우나 5명 · 확정 12/01 10:00 · 소장');
  ok(await p.$$eval('td.c.y', t => t.length) === 1, '확인 안 끝난 칸 노란색 1');
  await p.screenshot({ path: path.join(OUT, '1_사우나_1288.png') });
  console.log('② 칸 고치기 → 앱 기록에 바로');
  await p.click('td.c[data-r="2"][data-i="4"]'); await p.waitForSelector('#pick');
  const before = await p.$eval('td.c[data-r="2"][data-i="4"]', t => t.innerText);
  const to = before === 'C' ? 'B' : 'C';
  await p.screenshot({ path: path.join(OUT, '2_칸고르기.png') });
  await p.click('#pick [data-pv="' + to + '"]'); await sleep(400);
  const R = await p.evaluate(y => window.__seed['close_rec/hand_sauna_' + y], YM);
  ok(R.D.rows[2].v[4] === to && R.updBy === '소장' && R.upd && R.hist.length === 2 && new RegExp('다라마 11/5 ' + before + '→' + to).test(R.hist[1].what), '저장: 다라마 11/5 ' + before + '→' + to + ' · 고친 사람 · 기록');
  ok(R.D.ch['s2|4'] === 1 && await p.$('td.c.ch[data-r="2"][data-i="4"]'), '바꾼 칸 파란 테두리');
  ok(R.done === SAUNA.done && R.D.rows.length === 5, '확정 시각 · 다른 줄 그대로');
  await p.click('td.c[data-r="1"][data-i="3"]'); await p.fill('#pin2', 'A'); await p.press('#pin2', 'Enter'); await sleep(400);
  ok(await p.$$eval('td.c.y', t => t.length) === 0, '노란 칸 고치면 노란색 풀림');
  console.log('③ 미화 탭 · 엑셀 · 빈 달');
  await p.click('[data-k="mihwa"]'); await sleep(200);
  ok(await p.$$eval('table.g tbody tr', t => t.length) === 4 && /외부조/.test(await p.innerText('table.g')) && /부소장/.test(await p.innerText('.info')), '미화 4명 · 조 · 확정한 사람');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#xl')]); const fx = path.join(os.tmpdir(), 'hv.xlsx'); await dl.saveAs(fx);
  const X = JSON.parse(cp.execFileSync('python3', ['-W', 'ignore', '-c', "import openpyxl,json,sys\nwb=openpyxl.load_workbook(sys.argv[1]); print(json.dumps(wb.sheetnames))", fx]).toString());
  ok(X.length === 3 && /P·A/.test(X[0]), '엑셀 받기 (미화 3장 · P/A 스케줄 포함)');
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 860 }); await sleep(150);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), w + 'px: 화면이 가로로 안 넘침 (표는 안에서 스크롤)'); await p.screenshot({ path: path.join(OUT, '3_미화_' + w + '.png') }); }
  await p.click('[data-m="-1"]'); await sleep(500);
  ok(/10월/.test(await p.innerText('.mbar')) && /확정본이 없어요/.test(await p.innerText('main')) && /12\/1 전에 확정한 달/.test(await p.innerText('main')), '빈 달: 「확정본이 없어요」 + 12/1 전 확정 안내');
  ok(!p.errs.length, '화면 오류 없음 ' + p.errs.join(' | ').slice(0, 200));
  console.log('④ 다시 열기 · 휴대폰 · 다른 계정');
  const R2 = await p.evaluate(y => window.__seed['close_rec/hand_sauna_' + y], YM);
  const q = await page(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, null, { ['close_rec/hand_sauna_' + YM]: R2 });
  await q.click('[data-k="sauna"]').catch(() => {}); await sleep(300);
  ok(await q.$eval('td.c[data-r="2"][data-i="4"]', t => t.innerText).catch(() => '') === to, '다른 기기에서 열어도 고친 값 그대로');
  await q.screenshot({ path: path.join(OUT, '4_휴대폰.png') });
  const h = await page(b, { viewport: { width: 1288, height: 900 } }, 'hk'); await sleep(300);
  ok(/볼 수 없어요/.test(await h.innerText('main')) && !(await h.$('table.g')), '하우스키퍼 계정: 못 봄 → 로그인 화면');
  const n = await page(b, { viewport: { width: 1288, height: 900 } }, 'none'); await sleep(300);
  ok(!!(await n.$('#pw')) && /소장/.test(await n.innerText('main')), '로그인 안 했으면 소장 · 부소장 로그인');
  ok(!q.errs.length && !h.errs.length && !n.errs.length, '오류 없음 ' + q.errs.concat(h.errs, n.errs).join(' | ').slice(0, 200));
  console.log('\n' + pass + ' 통과 · ' + fail + ' 실패'); await b.close(); process.exit(fail ? 1 : 0);
})();
