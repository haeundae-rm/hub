// 📦 객실 수불서 (hub/subul/) 시험 (2026-12-09) — 가짜 저장소(메모리)로 실제 화면을 열어 봄
// 준비: hub · rm 저장소를 같은 폴더에 나란히 (/home/claude/hub, /home/claude/rm). ExcelJS 는 EXCELJS=경로 (없으면 엑셀 받기 시험 건너뜀)
// 실행: node test/subul_run.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const T = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
const FAKE = `export const SERVER_TIME = { __server: 1 }; export const kind = 'fake';
const D = window.__DB = window.__DB || {};
const cp = x => x == null ? null : JSON.parse(JSON.stringify(x));
export function onUser(cb) { setTimeout(() => cb(window.__USER === undefined ? { uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2', email: 'unieshaeundae+sub@gmail.com', anon: false } : window.__USER), 0); return () => {}; }
export async function signInAnon() {} export async function signInEmail() {} export async function signOut() {} export async function idToken() { return ''; }
export async function get(p) { return cp(D[p]); }
export async function set(p, d) { window.__writes = (window.__writes || 0) + 1; D[p] = cp(d); }
`;
const EXCELJS = process.env.EXCELJS || '/home/claude/work/nodetest/node_modules/exceljs/dist/exceljs.min.js';

async function page(browser, opt = {}) {
  const ctx = await browser.newContext({ viewport: opt.vp || { width: 1280, height: 900 }, timezoneId: 'Asia/Seoul', acceptDownloads: true });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') return r.fulfill({ status: 200, body: '' });
    if (u.hostname === 'cdn.jsdelivr.net' && u.pathname.includes('exceljs')) return fs.existsSync(EXCELJS) ? r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(EXCELJS) }) : r.abort();
    if (u.hostname !== 't.local') return r.abort();
    if (u.pathname === '/rm/app/store.js') return r.fulfill({ status: 200, contentType: 'text/javascript', body: FAKE });
    let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: T[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  if (opt.init) await p.addInitScript(opt.init);
  await p.goto('http://t.local/hub/subul/' + (opt.hash || ''));
  return { p, ctx, errs };
}

(async () => {
  const browser = await chromium.launch();
  console.log('1) 부소장 로그인 → 처음 자료(11월 마감)');
  let { p, errs } = await page(browser);
  await p.waitForSelector('#sheetwrap tr[data-id]', { timeout: 15000 });
  ok((await p.textContent('#month')).includes('11월 마감본'), '달 표시: ' + await p.textContent('#month'));
  ok(await p.locator('#sheetwrap tr[data-id]').count() > 100, '소모품 표 줄 ' + await p.locator('#sheetwrap tr[data-id]').count());
  const tot = async () => p.evaluate(() => { const S = window.Subul; return null; });
  // 소모품 TOTAL 행
  const totalText = async () => p.locator('#sheetwrap tr', { hasText: '소모품TOTAL' }).innerText();
  ok((await totalText()).includes('33,582,852'), '소모품 TOTAL 당월재고 33,582,852');

  ok((await p.textContent('.top h1')).includes('객실/사우나 수불서') && (await p.textContent('.ttl h1')) === '객실/사우나 수불서', '허브 모양 머리 · 이름 「객실/사우나 수불서」');
  await p.click('#pSauna'); ok(await p.locator('#saunaBox').isVisible() && await p.locator('#roomBox').isHidden(), '사우나 고르면 준비 중 안내');
  await p.click('#pRoom'); ok(await p.locator('#roomBox').isVisible(), '객실로 돌아옴');
  await p.screenshot({ path: '/tmp/subul_desktop.png' });
  console.log('2) 입고 입력 → 금액 · TOTAL 다시 계산 · 저장');
  const cell = p.locator('#sheetwrap tr[data-id]', { hasText: '헤어캡' }).locator('td.e[data-k="2"]');
  await cell.click(); await p.keyboard.type('10'); await p.keyboard.press('Enter');
  await p.waitForTimeout(1800);
  ok((await totalText()).includes('33,584,852'), '헤어캡 입고 10 × 200 → TOTAL 33,584,852');
  const db = await p.evaluate(() => Object.keys(window.__DB));
  ok(db.includes('subul/s1') && db.includes('subul/meta'), '저장: ' + db.join(', '));
  const meta = await p.evaluate(() => window.__DB['subul/meta']);
  ok(meta && meta.month === '2026-11' && meta.by === '부소장' && Object.keys(meta).every(k => ['month', 'open', 'nextId', 'erp', 'log', 'flags', 'by', 'at'].includes(k)), 'meta 칸이 규칙 목록 안 (v41)');
  const s1 = await p.evaluate(() => window.__DB['subul/s1']);
  ok(s1 && typeof s1.json === 'string' && s1.json.length < 1000000 && Object.keys(s1).every(k => ['json', 'by', 'at'].includes(k)), '시트 문서 칸 · 크기 규칙 안');

  console.log('3) 다시 열면 저장된 것으로');
  const saved = await p.evaluate(() => JSON.stringify(window.__DB));
  await p.context().close();
  ({ p, errs: e2 } = await page(browser, { init: `window.__DB = ${saved};` }));
  await p.waitForSelector('#sheetwrap tr[data-id]', { timeout: 15000 });
  ok((await p.locator('#sheetwrap tr', { hasText: '소모품TOTAL' }).innerText()).includes('33,584,852'), '저장된 입고 그대로');

  console.log('4) 검수 탭');
  await p.click('#tabs button[data-k="sum"]');
  ok(await p.locator('#checks tr').count() === 8, '검수 7줄');

  console.log('4-1) 자료 백업 받기 → 빈 저장소에서 불러오기');
  const [bk] = await Promise.all([p.waitForEvent('download', { timeout: 10000 }), p.click('#bkSave')]);
  await bk.saveAs('/tmp/subul_backup.json');
  const bj = JSON.parse(fs.readFileSync('/tmp/subul_backup.json', 'utf8'));
  ok(bj.app === 'subul' && bj.book && bj.book.sheets.length === 5, '백업 파일 형식 (시트 5개)');
  {
    const q = await page(browser, { init: `window.__DB = {};` });
    await q.p.waitForSelector('#sheetwrap tr[data-id]', { timeout: 15000 });
    await q.p.click('#tabs button[data-k="sum"]');
    await q.p.setInputFiles('#bkIn', '/tmp/subul_backup.json');
    await q.p.click('#dlgA button:has-text("불러오기")'); await q.p.waitForTimeout(1600);
    await q.p.click('#tabs button[data-k="s1"]');
    ok((await q.p.locator('#sheetwrap tr', { hasText: '소모품TOTAL' }).innerText()).includes('33,584,852'), '불러온 뒤 TOTAL 33,584,852 (헤어캡 입고 포함)');
    ok(await q.p.evaluate(() => !!(window.__DB['subul/s1'] && window.__DB['subul/meta'])), '불러온 자료 저장됨');
    ok(!q.errs.length, '백업 화면 오류 없음' + (q.errs.length ? ': ' + q.errs.join(' | ') : ''));
    await q.ctx.close();
  }
  console.log('5) 엑셀 받기');
  if (fs.existsSync(EXCELJS)) {
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.click('#dl')]);
    const f = '/tmp/subul_test.xlsx'; await dl.saveAs(f);
    ok(/^(2026년 11월 객실 수불마감서\.xlsx|download)$/.test(dl.suggestedFilename()) && fs.statSync(f).size > 50000, '파일 ' + fs.statSync(f).size + 'B (Playwright 는 한글 blob 이름을 download 로 보여 줌 — 실제 크롬은 2026년 11월 객실 수불마감서.xlsx)');
  } else console.log('  (ExcelJS 없음 — 건너뜀)');

  console.log('6) 월 마감 이월');
  await p.click('#roll'); await p.click('#dlgA button:has-text("이월하기")'); await p.waitForTimeout(1600);
  ok((await p.textContent('#month')).includes('12월 작성 중'), '달: ' + await p.textContent('#month'));
  await p.click('#tabs button[data-k="s1"]');
  const tr = await p.locator('#sheetwrap tr', { hasText: '소모품TOTAL' }).innerText();
  ok(tr.includes('33,584,852'), '전월이월 = 지난달 당월재고');
  const memo = await p.evaluate(() => JSON.parse(window.__DB['subul/s1'].json).memos);
  ok(Object.values(memo).some(m => m.O && m.O.v === 33584852), '변경 전 금액 메모 자동 기록');

  console.log('7) 휴대폰 — 카드 보기');
  const st = await p.evaluate(() => JSON.stringify(window.__DB)); await p.context().close();
  ({ p, errs: e3 } = await page(browser, { vp: { width: 390, height: 844 }, init: `window.__DB = ${st}; localStorage.removeItem('subul-view');` }));
  await p.waitForSelector('#cardwrap .ic', { timeout: 15000 });
  ok(await p.locator('#cardwrap .ic').count() > 100, '카드 ' + await p.locator('#cardwrap .ic').count() + '장');
  const w = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(w <= 392, '가로 넘침 없음 (' + w + 'px)');
  const inp = p.locator('#cardwrap .ic', { hasText: '헤어캡' }).locator('input[data-f="in"]');
  await inp.fill('5'); await inp.press('Enter'); await p.waitForTimeout(1500);
  const s1b = await p.evaluate(() => JSON.parse(window.__DB['subul/s1'].json));
  const hc = s1b.sections[0].rows.find(r => r.name === '헤어캡');
  ok(hc && hc.v[2] === 5, '카드에서 입고 5 저장');
  await p.screenshot({ path: '/tmp/subul_mobile.png' });

  console.log('8) 하우스키퍼 계정은 못 들어감');
  await p.context().close();
  ({ p } = await page(browser, { init: `window.__USER = { uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', email: 'unieshaeundae+hk@gmail.com', anon: false };` }));
  await p.waitForSelector('#loginBox:not([hidden])', { timeout: 10000 });
  ok((await p.textContent('#loginBox')).includes('소장 · 부소장만'), '로그인 화면 + 안내');
  ok(await p.locator('#appBox').isHidden(), '수불서 화면 안 보임');

  const allErr = [...errs, ...(typeof e2 !== 'undefined' ? e2 : []), ...(typeof e3 !== 'undefined' ? e3 : [])];
  ok(!allErr.length, '화면 오류 없음' + (allErr.length ? ': ' + allErr.join(' | ') : ''));
  await browser.close();
  console.log(`결과: ${pass} 통과 / ${fail} 실패`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
var e2, e3;
