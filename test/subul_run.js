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
export async function getQuery(c, w) { return Object.keys(D).filter(k => k.startsWith(c + '/') && k.split('/').length === 2 && (w || []).every(([f, , v]) => D[k][f] === v)).map(k => ({ id: k.split('/')[1], data: cp(D[k]) })); }
`;
const EXCELJS = process.env.EXCELJS || '/home/claude/work/nodetest/node_modules/exceljs/dist/exceljs.min.js';

async function page(browser, opt = {}) {
  const ctx = await browser.newContext({ viewport: opt.vp || { width: 1280, height: 900 }, hasTouch: !!opt.touch, isMobile: !!opt.touch, timezoneId: 'Asia/Seoul', acceptDownloads: true });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') return r.fulfill({ status: 200, body: '' });
    if (u.hostname === 'cdn.jsdelivr.net' && u.pathname.includes('exceljs')) return fs.existsSync(EXCELJS) ? r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(EXCELJS) }) : r.abort();
    if (u.hostname === 'cdn.jsdelivr.net' && /tesseract/.test(u.pathname)) {   // 무료 글자인식: 이 컴퓨터에 받아 둔 파일로 (없으면 막힘)
      const base = path.basename(u.pathname); const OCR = process.env.OCR_DIR || '/home/claude/ocr/node_modules';
      const f = u.pathname.includes('@tesseract.js-data/') ? path.join(OCR, '@tesseract.js-data', u.pathname.split('@tesseract.js-data/')[1].split('/')[0], '4.0.0_best_int', base)
        : u.pathname.includes('tesseract.js-core') ? path.join(OCR, 'tesseract.js-core', base) : path.join(OCR, 'tesseract.js/dist', base);
      return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: base.endsWith('.wasm') ? 'application/wasm' : base.endsWith('.js') ? 'text/javascript' : 'application/octet-stream', body: fs.readFileSync(f) }) : r.abort();
    }
    if (u.hostname === 'cdnjs.cloudflare.com' && /xlsx\.full/.test(u.pathname) && process.env.XLSX) return r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(process.env.XLSX) });
    if (u.hostname !== 't.local') return r.abort();
    if (u.pathname === '/rm/app/store.js') return r.fulfill({ status: 200, contentType: 'text/javascript', body: FAKE });
    let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: T[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  if (opt.init) await p.addInitScript(opt.init);
  await p.goto('http://t.local/hub/subul/' + (opt.hash ?? '#s1'));
  return { p, ctx, errs };
}

// ① 마감하기 → ② 이어서 뜨는 창에서 새로 만들기
async function attNext(p, opened) {
  if (!opened) await p.click('#attRoll');
  await p.click('#dlgA button:has-text("마감하기")'); await p.waitForFunction(() => document.querySelector('#dlg').open && /새로 만들기/.test(document.querySelector('#dlgT').textContent));
  await p.click('#dlgA button:has-text("새로 만들기")');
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

  ok((await p.textContent('.top h1')).includes('객실/사우나 수불서') && await p.isVisible('.top #month') && !(await p.locator('.hd:not(.ic .hd), .ttl').count()), '허브 모양 머리 · 이름 「객실/사우나 수불서」');
  await p.click('#pSauna'); ok(await p.locator('#menu button[data-m="sso"]').isVisible() && await p.locator('#tabs').isHidden(), '사우나 고르면 소모품 · 저장품 메뉴');
  await p.click('#pRoom'); ok(await p.locator('#menu').isVisible() && await p.locator('#menu.big').count() === 1, '객실로 돌아옴 (메뉴)'); await p.click('#menu button[data-m="subul"]'); await p.waitForSelector('#sheetwrap tr[data-id]');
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
  await p.keyboard.press('Escape'); await p.keyboard.press('Control+z'); await p.waitForTimeout(400);
  ok((await totalText()).includes('33,582,852'), '수불서도 Ctrl+Z 로 되돌리기 (TOTAL 33,582,852)');
  await cell.click(); await p.keyboard.type('10'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await p.waitForTimeout(1800);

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
  ok(await p.textContent('#roll') === '＋ 12월 새로 만들기', '마감본(11월)이면 단추 = ' + await p.textContent('#roll'));
  await p.click('#roll'); await p.click('#dlgA button:has-text("12월 새로 만들기")'); await p.waitForTimeout(1600);
  ok((await p.textContent('#month')).includes('12월 작성 중'), '달: ' + await p.textContent('#month'));
  await p.click('#tabs button[data-k="s1"]');
  const tr = await p.locator('#sheetwrap tr', { hasText: '소모품TOTAL' }).innerText();
  ok(tr.includes('33,584,852'), '전월이월 = 지난달 당월재고');
  const memo = await p.evaluate(() => JSON.parse(window.__DB['subul/s1'].json).memos);
  ok(Object.values(memo).some(m => m.O && m.O.v === 33584852), '변경 전 금액 메모 자동 기록');
  { const hs = await p.evaluate(() => { const j = JSON.parse(window.__DB['subul/s1'].json); const h = j.hist || {}; const ids = Object.keys(h); return { n: ids.length, m: ids.length ? Object.keys(h[ids[0]]) : [], col: document.querySelectorAll('#sheetwrap td.hs[data-hs]').length }; });
    ok(hs.n > 50 && hs.m.includes('2026-11') && hs.col > 50, '📈 이월 때 11월 수량이 달별 기록으로 쌓이고 표에 월평균 출고 칸 (' + hs.n + '줄 · ' + hs.col + '칸)');
    await p.evaluate(() => document.querySelectorAll('#sheetwrap td.hs[data-hs]')[5].click()); await p.waitForTimeout(300);
    ok(/월평균|평균 출고/.test(await p.textContent('#dlgB')) && /26년 11월/.test(await p.textContent('#dlgB')), '📈 칸 누르면 달별 기록 창');
    await p.click('#dlgA button'); }
  { // 12/16 📅 수불서 월별: 이월 때 11월 마감본 보관 → 월별 줄에서 다시 보기 (보기만)
    const hm = await p.evaluate(() => [!!window.__DB['subul/h2026-11'], window.__DB['subul/hlist'] && window.__DB['subul/hlist'].json]);
    ok(hm[0] && hm[1] === '["2026-11"]', '11월 마감본 보관 (subul/h2026-11 · hlist)');
    ok((await p.textContent('#histChips')).includes('11월 마감본') && (await p.textContent('#histChips')).includes('12월 (지금)'), '월별 줄: 11월 마감본 · 12월 (지금)');
    await p.click('#histChips button[data-hm="2026-11"]'); await p.waitForTimeout(400);
    const tr2 = await p.locator('#sheetwrap tr', { hasText: '소모품TOTAL' }).innerText();
    ok((await p.textContent('#month')).includes('11월 마감본') && !tr2.includes('33,584,852\t33,584,852'), '11월 마감본 보기: ' + await p.textContent('#month'));
    const w0 = await p.evaluate(() => window.__writes || 0);
    await p.evaluate(() => document.getElementById('roll').click()); await p.waitForTimeout(300);
    ok(!(await p.locator('#dlg').evaluate(d => d.open)) && (await p.evaluate(() => window.__writes || 0)) === w0, '지난달 보기 중엔 이월 · 저장 안 됨');
    await p.click('#histChips button[data-hm="now"]'); await p.waitForTimeout(300);
    ok((await p.textContent('#month')).includes('12월 작성 중'), '(지금) → 12월 작성 중');
  }

  console.log('6-2) ① 12월 마감 → 잠금 · 마감 풀기 → ② 1월 새로 만들기 → 되돌리기');
  {
    const meta = () => p.evaluate(() => window.__DB['subul/meta']), hc = () => p.evaluate(() => JSON.parse(window.__DB['subul/s1'].json).sections[0].rows[0].v[2]);
    const edit = async v => { const c = p.locator('#sheetwrap tr:has(td input), #sheetwrap tr').locator('td[data-k="2"]').first(); await c.click(); const i = p.locator('#sheetwrap td input').first(); if (await i.count()) { await i.fill(v); await i.press('Enter'); } await p.waitForTimeout(1500); };
    await edit('7'); const v0 = await hc(); ok(v0 === 7, '작성 중엔 고쳐짐 (입고 7) ' + v0);
    ok(await p.textContent('#roll') === '1월이 됐어요 · 12월 마감' && await p.locator('#roll.due').count() === 1 && await p.isHidden('#unlock'), '작성 중 단추: ' + await p.textContent('#roll'));
    await p.click('#roll'); await p.click('#dlgA button:has-text("마감하기")'); await p.waitForTimeout(1600);
    ok(/1월 새로 만들기/.test(await p.textContent('#dlgT')), '마감하면 이어서 물어봄: ' + await p.textContent('#dlgT')); await p.click('#dlgA button:has-text("나중에")');
    ok((await p.textContent('#month')) === '2026년 12월 마감본' && (await meta()).month === '2026-12' && (await meta()).open === false && (await p.evaluate(() => window.__DB['subul/hlist'].json)) === '["2026-11","2026-12"]', '12월 마감본 · 보관 · 아직 12월');
    ok(await p.textContent('#roll') === '＋ 1월 새로 만들기' && await p.isVisible('#unlock') && await p.isDisabled('#undo'), '단추: 1월 새로 만들기 · 마감 풀기 · 되돌리기 꺼짐');
    await p.screenshot({ path: '/tmp/subul_closed.png' });
    await edit('99'); ok(await hc() === 7 && /마감 풀기/.test(await p.textContent('#banner')) && !(await p.locator('#sheetwrap').innerText()).includes('99\t99'), '마감한 달은 안 고쳐짐 ' + await hc());
    await p.click('#unlock'); await p.click('#dlgA button:has-text("마감 풀기")'); await p.waitForTimeout(1500);
    ok((await meta()).open === true, '마감 풀기 → 작성 중'); await edit('8'); ok(await hc() === 8, '풀면 다시 고쳐짐');
    await p.click('#roll'); await p.click('#dlgA button:has-text("마감하기")'); await p.waitForTimeout(300); await p.click('#dlgA button:has-text("1월 새로 만들기")'); await p.waitForTimeout(1600);
    ok((await meta()).month === '2027-01' && (await meta()).open === true && !(await hc()), '1월 새로 만들기 → 2027년 1월 작성 중 · 입고 빈칸');
    ok((await p.evaluate(() => JSON.parse(JSON.parse(JSON.stringify(window.__DB['subul/h2026-12'])).json).sheets[0].sections[0].rows[0].v[2])) === 8, '다시 마감한 보관본 = 고친 숫자 8');
    await p.click('#undo'); await p.waitForTimeout(1600); ok((await meta()).month === '2026-12' && (await meta()).open === false && await hc() === 8, '되돌리기 → 12월 마감본');
    await p.evaluate(() => { window.__set = 1; }); await p.click('#unlock'); await p.click('#dlgA button:has-text("마감 풀기")'); await p.waitForTimeout(1500);
  }

  if (process.env.XLSX) {
    console.log('6-3) 🔎 마감 전 점검 · 📝 입고 규격 → 비고');
    const X = require(process.env.XLSX), book = (rows, f) => { const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['상태', '창고명', '자재명', '규격', '구매단위', '입고수량', '입고매입단가', '입고금액'], ...rows]), 'S'); fs.writeFileSync(f, X.write(wb, { type: 'buffer', bookType: 'xlsx' })); return f; };
    const cx = await page(browser, { init: `window.__DB = { 'inv_rounds/2026-12': { status: '진행' }, 'inv_items/r1': { part: '객실', order: 1, name: '헤어캡', unit: '개', use: true }, 'inv_items/r2': { part: '객실', order: 2, name: '비누', unit: '개', use: true }, 'inv_counts/c1': { round: '2026-12', part: '객실', item: 'r1', qty: 5, clientAt: 1 } };` }), v = cx.p;
    await v.waitForSelector('#sheetwrap tr[data-id]'); await v.click('#roll'); await v.click('#dlgA button:has-text("12월 새로 만들기")'); await v.waitForTimeout(1500);
    const s1 = () => v.evaluate(() => JSON.parse(window.__DB['subul/s1'].json)), item = async n => { const b = await s1(); const r = b.sections.flatMap(x => x.rows).find(x => x.name === n); return [r.v[2], (b.memos[r.id] || {})[b.memoCol]?.v ?? '', r.id]; };
    const f1 = book([['완료', '소모품(객실)', '헤어캡', '100EA(1BOX=10EA)', 'EA', 30, 200, 6000], ['완료', '소모품(객실)', '리조트-면도기set', '면도기/크림', 'EA', 2, 420, 840]], '/tmp/buy1.xlsx');
    await v.click('#tabs button[data-k="buy"]'); await v.setInputFiles('#xlsxIn', f1); await v.waitForSelector('#lines select'); await v.click('#apply'); await v.waitForTimeout(1500);
    let hc = await item('헤어캡'); ok(hc[0] === 30 && hc[1] === '100EA(1BOX=10EA)', '입고 30 · 비고에 규격 ' + hc.slice(0, 2)); ok((await item('리조트-면도기set'))[1] === '', '단위 칸에 이미 있는 규격은 비고에 또 안 적음');
    await v.setInputFiles('#xlsxIn', f1); await v.waitForSelector('#lines select'); ok(await v.locator('#lines input[data-on]:checked').count() === 0 && /이미 반영한/.test(await v.textContent('#readStat')), '같은 파일을 또 올리면 체크 꺼짐'); await v.click('#clearLines');
    await v.setInputFiles('#xlsxIn', book([['완료', '소모품(객실)', '헤어캡', '신형 50EA', 'EA', 1, 200, 200]], '/tmp/buy2.xlsx')); await v.waitForSelector('#lines select'); await v.click('#apply'); await v.waitForTimeout(1500);
    hc = await item('헤어캡'); ok(hc[0] === 31 && hc[1] === '100EA(1BOX=10EA) / 신형 50EA', '이미 적힌 비고는 두고 뒤에 붙임: ' + hc[1]);
    await v.click('#tabs button[data-k="s1"]'); const oc = v.locator(`#sheetwrap tr[data-id="${hc[2]}"] td[data-k="4"]`); await oc.click(); await v.locator('#sheetwrap td input').first().fill('9999'); await v.keyboard.press('Enter'); await v.waitForTimeout(400);
    await v.click('#roll'); await v.waitForFunction(() => !/맞춰 보는 중/.test(document.querySelector('#preBox').textContent)); const pre = await v.textContent('#preBox');
    ok(/재고가 마이너스: 헤어캡/.test(pre) && /검수 불일치/.test(pre) && /안 센 품목 1개비누/.test(pre) && /재고조사와 다른 품목 1개헤어캡/.test(pre), '점검: 마이너스 · 검수 · 안 센 품목 · 재고조사와 다름');
    ok(/그래도 마감하기/.test(await v.textContent('#dlgA')), '이상이 있으면 단추 = 그래도 마감하기'); await v.screenshot({ path: '/tmp/subul_pre.png' });
    await v.click('#preBox button:has-text("마이너스")'); await v.waitForTimeout(400); ok(!(await v.locator('#dlg').evaluate(d => d.open)) && await v.locator(`#sheetwrap tr.hit[data-id="${hc[2]}"]`).count() === 1, '누르면 그 줄로 감'); ok((await v.evaluate(() => window.__DB['subul/meta'].open)) === true, '점검만 해서는 마감 안 됨');
    // 사우나
    await v.evaluate(() => { location.hash = '#att-sso'; }); await v.waitForSelector('#attWrap td[data-a="L6"]'); const cell = a => v.locator(`#attWrap td[data-a="${a}"]`).innerText(); const f0 = +(await cell('F4')) || 0;
    const fs1 = book([['완료', '소모품(사우나)', '도루코 엠케이 로션', '350ml(1BOX=20EA)', 'BOX', 3, 118000, 354000], ['완료', '소모품(사우나)', '꽃을 든 남자 옴므(로션)', '130ml', 'EA', 5, 3700, 18500], ['완료', '소모품(사우나)', '처음 보는 물건', 'x', 'EA', 5, 1, 5], ['완료', '저장품(사우나)', '롤빗', '대', 'EA', 2, 1000, 2000]], '/tmp/buy3.xlsx');
    await v.setInputFiles('#attIn', fs1); await v.waitForSelector('#sbBox table'); await v.screenshot({ path: '/tmp/subul_sauna_buy.png' });
    ok(/줄을 못 찾았어요/.test(await v.textContent('#sbBox')) && /다른 창고 1줄/.test(await v.textContent('#dlgB')), '못 찾은 품목 · 다른 창고 안내'); await v.click('#dlgA button:has-text("반영")'); await v.waitForTimeout(1400);
    ok(+(await cell('F4')) === f0 + 3 && await cell('L4') === '1박스 20개 / 350ml(1BOX=20EA)' && await cell('F6') === '5' && await cell('L6') === '130ml', '사우나 소모품: 입고 더함 · 비고 규격 ' + [await cell('F4'), await cell('L4'), await cell('F6'), await cell('L6')].join(' | '));
    await v.setInputFiles('#attIn', fs1); await v.waitForSelector('#sbBox table'); ok(await v.locator('#sbBox input:checked').count() === 0, '사우나도 같은 파일 두 번 막음'); await v.click('#dlgA button:has-text("취소")');
    await v.click('#attUndo'); await v.waitForTimeout(300); ok(await cell('L6') === '' && (+(await cell('F4')) || 0) === f0, '되돌리기');
    await v.evaluate(() => { location.hash = '#att-sst'; }); await v.waitForSelector('#attWrap td[data-a="D8"]'); await v.setInputFiles('#attIn', fs1); await v.waitForSelector('#sbBox table'); await v.click('#dlgA button:has-text("반영")'); await v.waitForTimeout(300); ok(await cell('D8') === '2' && await cell('H8') === '대', '사우나 저장품: 롤빗 입고 2 · 비고');
    ok(!cx.errs.length, '오류 없음 ' + cx.errs.slice(0, 2)); await cx.ctx.close();
  }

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

  console.log('7-0) 첫 화면: 객실 · 사우나 → 객실 메뉴 6가지');
  await p.context().close();
  ({ p, errs: e5 } = await page(browser, { hash: '' }));
  await p.waitForSelector('#pRoom', { timeout: 15000 });
  await p.waitForFunction(() => document.querySelector('#month').textContent.includes('11월'));
  ok(await p.locator('#place.big').count() === 1 && await p.locator('#roomBox').isHidden(), '처음엔 객실 · 사우나 큰 버튼만');
  await p.waitForFunction(() => !/불러오는 중/.test(document.querySelector('#closeBoard').textContent), null, { timeout: 20000 });
  { const cb = await p.textContent('#closeBoard');
    ok(await p.locator('#closeBoard').isVisible() && await p.locator('#closeBoard [data-cb]').count() === 10 && /✗생수 입출고 현황2026년 → 12월 마감 필요/.test(cb) && /객실\/사우나 수불서/.test(cb), '✅ 월 마감 현황판: 수불서 + 서류 9개 · 생수 2026년 ✗ ' + cb.slice(0, 160)); }
  ok(!/2027년 1월 → 월 마감 필요|27년 1월 → 월 마감 필요/.test(await p.textContent('#closeBoard')), '두 자리 해(27년 1월)도 이번 달로 맞게 봄');
  await p.click('#pRoom');
  ok(await p.locator('#menu.big button[data-m]').count() === 8 && await p.locator('#tabs').isHidden(), '객실 → 수불서 · 어메니티 · 구매신청서 · 생수 · 냉장고TV · 폐기 체크리스트 · 고객 대여물품 · 린넨 재고조사');
  await p.click('#menu button[data-m="water"]'); await p.waitForSelector('#attWrap table.att');
  ok((await p.locator('#attWrap').innerText()).includes('생수 일일 재고관리 기록부'), '생수 누르면 생수 기록부');
  ok((await p.evaluate(() => document.querySelector('#roll').classList.contains('due'))) === true, '수불서: 작성 중인데 달이 바뀌었을 때만 ‘N월이 됐어요 · 마감 이월’ 안내 ' + await p.evaluate(() => document.querySelector('#histChips').textContent.slice(0, 80)));
  { // 🗓 새해로 넘기기 (2027-01-01)
    const wc = a => p.locator(`#attWrap td[data-a="${a}"]`).innerText();
    { // 1/2 한 해짜리 서류도 달마다 마감
      const lockd = async () => { await p.click('#attWrap td[data-a="C5"]'); await p.waitForTimeout(150); const n = await p.locator('#attWrap input').count(); await p.keyboard.press('Escape'); return !n; };
      await p.click('#attTabs button:has-text("11월")'); ok(await p.textContent('#attRoll') === '11월 마감' && !(await p.locator('#attRoll.due').count()), '생수: 보는 달 마감 단추 ' + await p.textContent('#attRoll'));
      await p.click('#attTabs button:has-text("총괄")').catch(() => {}); await p.click('#attTabs button >> nth=0'); ok(await p.textContent('#attRoll') === '12월 마감' && await p.locator('#attRoll.due').count() === 1, '총괄에서는 가장 가까운 지난달 (주황)');
      ok(await (async () => { await p.click('#attTabs button:has-text("12월")'); return !(await lockd()); })(), '마감 전엔 고칠 수 있음');
      await p.click('#attRoll'); await p.click('#dlgA button:has-text("마감하기")'); await p.waitForFunction(() => /새로 만들기/.test(document.querySelector('#dlgT').textContent)); await p.click('#dlgA button:has-text("취소")');
      ok(await lockd() && await p.isHidden('#attRoll') && await p.isVisible('#attUnlock') && (await p.textContent('#month')) === '2026년 12월 마감본' && /12월 ✓/.test(await p.textContent('#attTabs')), '12월 마감 → 잠김 · 탭에 ✓ · ' + await p.textContent('#month'));
      await p.click('#attTabs button:has-text("11월")'); ok(!(await lockd()) && await p.isVisible('#attRoll'), '11월은 그대로 고칠 수 있음');
      await p.click('#attTabs button:has-text("12월")'); await p.click('#attUnlock'); await p.click('#dlgA button:has-text("마감 풀기")'); ok(!(await lockd()), '마감 풀기');
      await p.click('#attRoll'); await p.click('#dlgA button:has-text("마감하기")'); await p.waitForFunction(() => /새로 만들기/.test(document.querySelector('#dlgT').textContent)); await p.click('#dlgA button:has-text("취소")'); }
    ok(await p.locator('#attYear.due').isVisible() && /2026년 \(지금\)/.test(await p.textContent('#attMonths')), '생수 2026년 서류 → ‘2027년 새로 만들기’ 단추 ' + await p.textContent('#attMonths'));
    await p.click('#attTabs button:has-text("12월")'); const d12 = await wc('D35');
    await p.click('#attYear'); await p.waitForSelector('#dlg[open]');
    ok(/12월 마지막 재고/.test(await p.textContent('#dlgB')), '넘기기 안내 (12월 마지막 재고 → 1월 전월이월) ' + d12);
    await p.click('#dlgA button:has-text("2027년 새로 만들기")'); await p.waitForTimeout(400);
    ok(await p.locator('#attTabs button[aria-selected=true]').innerText() === '1월', '넘기면 1월 시트');
    ok(/^2027년 생수/.test(await wc('A1')) && await wc('D3') === d12 && await wc('C5') === '' && await wc('E5') === '', '1월: 제목 2027년 · 전월이월 = 12월 재고 ' + d12 + ' · 적는 칸 비움 (' + [await wc('A1'), await wc('D3'), await wc('C5')].join('|') + ')');
    ok(/2026년/.test(await p.textContent('#attMonths')) && /2027년 \(지금\)/.test(await p.textContent('#attMonths')) && !(await p.locator('#attYear.due').count()), '📅 연도별: 2026년 · 2027년(지금)');
    await p.click('#attMonths button[data-mi="0"]'); await p.waitForTimeout(300);
    ok(await wc('D3') === '6000' && /^2026년/.test(await wc('A1')), '2026년 누르면 지난해 자료 그대로 (1월 전월이월 6,000) ' + [await wc('D3'), await wc('A1'), await p.locator('#attTabs button[aria-selected=true]').innerText()].join('|'));
    await p.click('#attMonths button[data-mi="now"]'); await p.waitForTimeout(1500);
    const wj = JSON.parse((await p.evaluate(() => window.__DB['subul/att_water'])).json);
    ok(wj.h && wj.h[0].mon === '2026년' && wj.v['1월'].A1.startsWith('2027년'), '저장: 2026년 자료(h) + 2027년 새 기록 (' + Math.round(JSON.stringify(wj).length / 1024) + 'KB)');
    await p.click('#attUndo'); await p.waitForTimeout(1500);
    ok(/^2026년/.test(await wc('A1')), '되돌리기로 취소');
  }
  { // 🔴 생수 재고 부족 (1/1)
    const wc = a => p.locator(`#attWrap td[data-a="${a}"]`);
    await p.click('#attTabs button:has-text("1월")');
    ok(await p.locator('#waterLow').inputValue() === '1500', '재고 부족 기준 기본 1,500');
    await p.click('#attWrap td[data-a="C5"]'); await p.keyboard.press('Control+a'); await p.keyboard.type('5000'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    ok(await wc('D5').evaluate(td => td.classList.contains('lowstk') && getComputedStyle(td).color === 'rgb(212, 22, 27)'), '재고 ' + await wc('D5').innerText() + ' < 1,500 → 빨간 글씨 칸');
    ok(await p.locator('#attLow').isHidden(), '마지막 날 재고가 기준 위면 빨간 띠 없음');
    await p.fill('#waterLow', '99999'); await p.dispatchEvent('#waterLow', 'change'); await p.waitForTimeout(300);
    ok(await p.locator('#attLow').isVisible() && /생수 재고 부족/.test(await p.textContent('#attLow')), '마지막 날 재고가 기준 아래면 빨간 띠 ' + (await p.textContent('#attLow')).slice(0, 70));
    await p.fill('#waterLow', '500'); await p.press('#waterLow', 'Enter'); await p.dispatchEvent('#waterLow', 'change'); await p.waitForTimeout(300);
    ok(!(await wc('D5').evaluate(td => td.classList.contains('lowstk'))) && JSON.parse(JSON.stringify(1)) && await p.locator('#waterLow').inputValue() === '500', '기준을 500 으로 바꾸면 빨간색 꺼짐');
    await p.waitForTimeout(1500); ok(JSON.parse((await p.evaluate(() => window.__DB['subul/att_water'])).json).x.low === 500, '기준 저장 (x.low = 500)');
    // 하우스키퍼 첫 화면 표시 (dailychk.js)
    const st = await p.evaluate(async () => { const m = await import('/hub/dailychk.js'); let D; await new Promise(res => { D = m.setupDaily({ S: { get: async k => window.__DB[k] }, draw: res, ver: 't' }); D.badge(); }); return { st: D.state(), html: D.badge() }; });
    ok(st.st && st.st.low === 500 && typeof st.st.stock === 'number' && /새해로 넘기기/.test(st.html), '매일 기록 표시: 기준 · 마지막 재고 · 새해 넘기기 ' + JSON.stringify(st.st));
    await p.fill('#waterLow', '1500'); await p.dispatchEvent('#waterLow', 'change');
    await p.click('#attWrap td[data-a="C5"]'); await p.keyboard.press('Control+a'); await p.keyboard.type('1000'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await p.waitForTimeout(1500);
  }
  await p.click('#menu button[data-m="subul"]'); await p.waitForSelector('#sheetwrap tr[data-id]');
  ok(await p.locator('#tabs').isVisible() && await p.locator('.bar').isVisible(), '수불서 누르면 시트 탭 · 엑셀 받기');
  await p.click('#pSauna');
  ok(await p.locator('#menu.big button[data-m]').count() === 4, '사우나 → 소모품 · 저장품 · 사우나 결산 · 사우나 구매신청서');
  await p.click('#menu button[data-m="settle"]');
  ok(await p.locator('#v-inv.on').count() === 1 && (await p.getAttribute('#invFrame', 'src')) === '../../inventory/?embed=settle' && (await p.evaluate(() => location.hash)) === '#inv-settle', '사우나 결산 → 재고조사 앱 결산 화면을 끼움 (#inv-settle)');
  await p.click('#menu button[data-m="sbuy"]');
  ok((await p.getAttribute('#invFrame', 'src')) === '../../inventory/?embed=buy' && await p.locator('#menu button[data-m="sbuy"][aria-pressed=true]').count() === 1, '사우나 구매신청서 → 구매신청서 화면');
  await p.evaluate(() => window.postMessage({ invH: 1500 }, location.origin)); await p.waitForTimeout(200);
  ok((await p.locator('#invFrame').evaluate(f => f.style.height)) === '1508px', '끼운 화면 높이에 맞춰 늘어남 (안쪽 스크롤 없음)');
  await p.click('#pSauna');
  await p.click('#menu button[data-m="sso"]'); await p.waitForSelector('#attWrap table.att');
  const sc = a => p.locator(`#attWrap td[data-a="${a}"]`).innerText();
  ok(await sc('E52') === '4,986,660' && await sc('K52') === '3,848,130' && await sc('J52') === '1,370', '사우나 소모품 합계 = PDF (전월 4,986,660 · 재고 3,848,130)');
  await attNext(p); await p.waitForTimeout(1400);
  ok((await sc('A1')).startsWith('26년 12월') && await sc('E52') === '3,848,130' && await sc('L52') === '3,848,130' && await sc('F52') === '-' && await sc('H52') === '-', '사우나 소모품 월 마감 이월: 12월 · 재고→전월 · 메모 3,848,130 · 입출고 비움');
  const sso = await p.evaluate(() => window.__DB['subul/att_sso']);
  ok(sso && JSON.parse(sso.json).v['소모품'].D4 === 1, 'subul/att_sso 저장');
  await p.click('#menu button[data-m="sst"]'); await p.waitForSelector('#attWrap td[data-a="G24"]');
  ok(await sc('G24') === '5,204,550' && await sc('F27') === '3,329', '사우나 저장품: 타올 5,204,550 · 운영수량 3,329');
  await p.screenshot({ path: '/tmp/subul_home.png' });

  console.log('7-1) 첨부 서류 — 고치기 · 계산 · 저장 · 엑셀 받기/올리기');
  await p.context().close();
  ({ p, errs: e4 } = await page(browser, { hash: '#att' }));
  await p.waitForSelector('#menu button', { timeout: 15000 });
  ok(await p.locator('#menu button[data-m]').count() === 8 && await p.locator('#menu button.home').count() === 0, '객실 메뉴: 수불서 · 서류 7가지 (‘객실 목록’ 버튼 없음)');
  await p.waitForSelector('#attWrap table.att', { timeout: 15000 });
  ok(await p.locator('#attTabs button[aria-selected=true]').innerText() === '11월', '어메니티: 마감 달(11월) 시트가 먼저');
  const cellTxt = a => p.locator(`#attWrap td[data-a="${a}"]`).innerText();
  ok(await cellTxt('L33') === '74' && await cellTxt('I35') === '9', '11월 30일 재고 74 · 샴푸 출고 합계 9 (PDF 와 같음)');
  await p.click('#attWrap td[data-a="I24"]'); await p.keyboard.type('2'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape');
  await p.waitForTimeout(1500);
  ok(await cellTxt('I35') === '11' && await cellTxt('L33') === '72', '출고 2 넣으면 합계 11 · 재고 72');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
  ok(await cellTxt('I35') === '9', 'Ctrl+Z 로 되돌리기 (합계 11 → 9)');
  await p.click('#attWrap td[data-a="I24"]'); await p.keyboard.type('2'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await p.waitForTimeout(1500);
  await p.click('#attWrap td[data-a="L33"]'); await p.keyboard.press('Control+a'); await p.keyboard.type('70'); await p.keyboard.press('Escape');
  await p.click('#attWrap td[data-a="L33"]'); await p.keyboard.press('Control+a'); await p.keyboard.type('70'); await p.keyboard.press('Tab'); await p.waitForTimeout(300);
  ok(await cellTxt('L33') === '70' && await p.locator('#attWrap td[data-a="L33"].ov').count() === 1 && await cellTxt('C34') === '70', '계산 칸(재고)도 직접 고침 → 70 고정 · 주황 표시 · 다음 줄 전월 70');
  await p.click('#attWrap td[data-a="L33"]'); await p.keyboard.press('Control+a'); await p.keyboard.press('Delete'); await p.keyboard.press('Tab'); await p.waitForTimeout(300);
  ok(await cellTxt('L33') === '72' && await p.locator('#attWrap td.ov').count() === 0, '비우면 다시 자동 계산 (72)');
  await p.click('#attWrap td[data-a="B5"]'); await p.keyboard.press('Control+a'); await p.keyboard.type('11/02 수정'); await p.keyboard.press('Tab'); await p.waitForTimeout(300);
  ok(await cellTxt('B5') === '11/02 수정', '날짜 같은 글자 칸도 직접 고침');
  // 💾 저장 단추 (12/17): 칸을 쓰는 중에 누르면 그 칸까지 바로 저장
  ok(await p.locator('#attSaveNow').isVisible(), '첨부 서류에 💾 저장 단추');
  await p.click('#attWrap td[data-a="I25"]'); await p.keyboard.type('7'); await p.waitForTimeout(100);
  await p.click('#attSaveNow'); await p.waitForTimeout(500);
  ok(/저장됨/.test(await p.textContent('#attSave')) && JSON.parse((await p.evaluate(() => window.__DB['subul/att_amen'])).json).v['11월'].I25 === 7, '쓰던 칸 + 저장 → 바로 저장 (기다림 없이) · ‘✓ 저장됨’ ' + await p.textContent('#attSave'));
  ok(!(await p.locator('#attSaveNow.need').count()), '저장 뒤 주황 표시 꺼짐');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(1500);
  const sv = await p.evaluate(() => window.__DB['subul/att_amen']);
  ok(sv && Object.keys(sv).every(k => ['json', 'by', 'at'].includes(k)) && JSON.parse(sv.json).v['11월'].I24 === 2, 'subul/att_amen 저장 (json · by · at 만 — 규칙 v43)');
  await p.click('#attTabs button:has-text("총괄")');
  ok((await cellTxt('H18')) === '48' && (await cellTxt('I18')) === '3,336,000', '총괄: 출고 합계 48 · 3,336,000');
  await p.click('#menu button[data-m="rent"]'); await p.waitForSelector('#attWrap table.att');
  ok(await p.locator('#attRoll.due').isVisible(), '월별 서류(대여물품)도 지난달이면 ‘마감 이월’ 주황 단추 ' + await p.textContent('#attMonths'));
  await p.click('#attRoll'); ok(await p.locator('#dlg[open]').count() === 1 && /월 마감/.test(await p.textContent('#dlgT')), '누르면 월 마감 이월 창'); await p.click('#dlgA button:has-text("취소")');
  await p.click('#menu button[data-m="tvfr"]'); await p.waitForSelector('#attTabs button:has-text("냉장고")');
  ok(await cellTxt('X21') === '417' && await cellTxt('X19') === '370', 'TV 요약 417대 · 65_LG 370');
  await p.click('#attTabs button:has-text("냉장고")');
  const tdfr = p.locator('#attWrap td.e', { hasText: '하이얼 대' }).first(); await tdfr.click();
  await p.click('#dlgB .attopt button[data-o="대우 대"]'); await p.click('#attMk'); await p.click('#dlgA button:has-text("적용")');
  await p.waitForTimeout(1300);
  const fr = JSON.parse((await p.evaluate(() => window.__DB['subul/att_tvfr'])).json);
  ok(Object.values(fr.v['냉장고 현황'] || {}).includes('대우 대') && Object.values(fr.m['냉장고 현황'] || {}).includes(true), '냉장고: 기종 고르기 + 교체완료 표시 저장');
  if (fs.existsSync(EXCELJS)) {
    await p.click('#menu button[data-m="linen"]'); await p.waitForSelector('#attTabs button:has-text("통합")');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#attDl')]);
    const f = '/tmp/subul_att_linen.xlsx'; await dl.saveAs(f);
    ok(fs.statSync(f).size > 30000, '폐기 린넨 엑셀 받기 ' + fs.statSync(f).size + 'B');
    // 받은 파일의 11월 1일 스프레드 훼손 칸을 7 로 고쳐서 다시 올림
    const ExcelJS = require(path.dirname(EXCELJS) + '/../');
    const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(f); wb.getWorksheet('11월').getCell('B5').value = 7; await wb.xlsx.writeFile('/tmp/subul_att_linen2.xlsx');
    await p.setInputFiles('#attIn', '/tmp/subul_att_linen2.xlsx'); await p.waitForSelector('#dlg[open]');
    ok((await p.textContent('#dlgB')).includes('1칸'), '엑셀 올리기: 1칸 바뀜');
    await p.click('#dlgA button'); await p.click('#attTabs button:has-text("11월")');
    ok(await cellTxt('B37') === '20', '11월 스프레드 훼손 합계 13 → 20');
  } else ok(true, '(ExcelJS 없음 — 엑셀 시험 건너뜀)');
  await p.screenshot({ path: '/tmp/subul_att.png', fullPage: false });

  { // 1/2 상단 통일: 어느 서류든 서류 고르기 → 달 · 마감(왼쪽) · 도구 · 저장(오른쪽) 한 줄 → 시트 탭, 표가 바로 시작
    const seen = [];
    for (const k of ['subul', 'amen', 'buy', 'water', 'tvfr', 'linen', 'rent', 'lnv']) { await p.click(`#menu button[data-m="${k}"]`); await p.waitForTimeout(500);
      seen.push(await p.evaluate(k => { const g = s => [...document.querySelectorAll(s)].find(e => e.getClientRects().length)?.getBoundingClientRect() || null, m = g('#menu'), c = g('#dock .mchips'), s = g('#dock .savebtn'), t = g('#dock .tabs'), d = g('#dock'); return [k, !!(m && c && s) && m.bottom <= c.top && Math.abs((c.top + c.bottom) / 2 - (s.top + s.bottom) / 2) < 6 && s.left > c.right && (!t || t.top >= s.bottom), Math.round(d.height)]; }, k)); }
    ok(seen.every(x => x[1] && x[2] <= 160), '상단 순서 · 높이 통일 ' + JSON.stringify(seen)); }
  console.log('7-5) 🧳 고객 대여물품 — 전수조사에서 고르면 종합 수량이 저절로');
  await p.click('#menu button[data-m="rent"]'); await p.waitForSelector('#attWrap td[data-a="Q16"]');
  const rq = async a => (await p.locator(`#attWrap td[data-a="${a}"]`).innerText()).trim();
  ok(await rq('Q16') === '8' && await rq('F16') === '8' && await rq('K21') === '19' && await rq('H21') === '1' && await rq('I21') === '3' && await rq('Q19') === '11', '종합: 원본과 같은 수 (스틱 14F 8 · 제습기 19 · 객실 1 · 부서 3, 온수매트 가용 11)');
  await p.click('#attTabs button:has-text("전수 조사")'); await p.waitForSelector('#attWrap td[data-a="H57"]');
  await p.click('#attWrap td[data-a="H57"]'); await p.click('#dlgB .attopt button[data-o="15F"]'); await p.waitForTimeout(300);
  ok(!(await p.locator('#dlg').evaluate(d => d.open)) && await rq('H57') === '15F', '범보의자 5번: 15F 누르면 바로 적용 (적용 단추 안 눌러도)');
  await p.click('#attWrap td[data-a="E21"]'); await p.waitForTimeout(300);
  ok(await rq('E21') === 'O' && !(await p.locator('#dlg').evaluate(d => d.open)), 'A/S대기: 한 번 누르면 O (창 없이)');
  await p.click('#attWrap td[data-a="E21"]'); await p.waitForTimeout(300);
  ok(await rq('E21') === '', '한 번 더 누르면 지워짐');
  await p.click('#attWrap td[data-a="F59"]'); await p.waitForTimeout(200); await p.keyboard.type('사우나'); await p.keyboard.press('Enter'); await p.waitForTimeout(1300);
  await p.click('#attTabs button:has-text("종합")'); await p.waitForSelector('#attWrap td[data-a="Q22"]');
  ok(await rq('E22') === '3' && await rq('H22') === '1' && await rq('I22') === '1' && await rq('K22') === '5', '종합 범보의자: 15F 3 · 객실 1 · 부서(사우나) 1 · 총 5 — 저절로 셈 ' + [await rq('E22'), await rq('H22'), await rq('I22'), await rq('K22')].join(','));
  const rsv = JSON.parse((await p.evaluate(() => window.__DB['subul/att_rent'])).json);
  ok(rsv.v && rsv.v['전수조사'] && rsv.v['전수조사'].H57 === '15F', '저장됨 (subul/att_rent)');
  if (fs.existsSync(EXCELJS)) {
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#attDl')]);
    const f = '/tmp/subul_att_rent.xlsx'; await dl.saveAs(f);
    const ExcelJS = require(path.dirname(EXCELJS) + '/../'); const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(f);
    const ws = wb.getWorksheet('종합'), c = ws.getCell('E22');
    ok(wb.worksheets.map(w => w.name).join(',') === '종합,전수조사' && c.formula && /COUNTIF/.test(c.formula) && c.result === 3, '엑셀 받기: 종합 · 전수조사 두 시트, 수식 그대로 (결과 3)');
  }
  console.log('7-7) 📅 구매신청서 · 냉장고TV 월별 — 월 마감 이월 → 월별 줄에서 지난달 보기');
  await p.click('#menu button[data-m="buy"]'); await p.waitForSelector('#attWrap td[data-a="A2"]');
  ok(await p.isVisible('#attRoll') && (await p.textContent('#attMonths')).includes('9월 (지금)'), '구매신청서: 월 마감 이월 · 월별 줄 (9월 지금)');
  await attNext(p); await p.waitForTimeout(400);
  ok((await p.locator('#attWrap td[data-a="A2"]').innerText()).includes('2026년 10월') && (await p.textContent('#attMonths')).includes('10월 (지금)'), '이월 → 신청일자 10월 · 월별 줄에 9월');
  await p.click('#attMonths button[data-mi="0"]'); await p.waitForTimeout(300);
  ok((await p.locator('#attWrap td[data-a="A2"]').innerText()).includes('9월') && await p.isVisible('#attHist'), '9월 누르면 9월 구매신청서 (보기만)');
  await p.click('#attMonths button[data-mi="now"]'); await p.waitForTimeout(200);
  { // 12/16 ✔ 입고 확인: 화면에서만 (엑셀 받기에는 없음), 누르면 ✔ ↔ 빈칸, 이월하면 지워짐
    const bq = async a => (await p.locator(`#attWrap td[data-a="${a}"]`).innerText()).trim();
    ok(await bq('I3') === '입고\n확인' || (await bq('I3')).replace(/\s/g, '') === '입고확인', '구매신청서 오른쪽에 입고 확인 칸');
    await p.click('#attWrap td[data-a="I5"]'); await p.waitForTimeout(300);
    ok(await bq('I5') === '✔', '각티슈 입고 확인: 누르면 ✔');
    await p.click('#attWrap td[data-a="I5"]'); await p.waitForTimeout(300);
    ok(await bq('I5') === '', '한 번 더 누르면 지워짐');
    await p.click('#attWrap td[data-a="I25"]'); await p.waitForTimeout(1300);
    ok(JSON.parse((await p.evaluate(() => window.__DB['subul/att_buy'])).json).v['구매신청서'].I25 === '✔', '입고 확인 저장됨 (건전지AA)');
    if (fs.existsSync(EXCELJS)) {
      const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#attDl')]);
      const f = '/tmp/subul_att_buy.xlsx'; await dl.saveAs(f);
      const ExcelJS = require(path.dirname(EXCELJS) + '/../'); const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(f); const ws = wb.worksheets[0];
      ok(ws.getCell('I3').value == null && ws.getCell('I25').value == null && ws.getCell('G3').value === '낱개수량', '엑셀 받기에는 입고 확인 칸 없음');
      await p.setInputFiles('#attIn', f); await p.waitForSelector('#dlg[open]'); await p.click('#dlgA button'); await p.waitForTimeout(300);
      ok(await bq('I25') === '✔', '받은 엑셀을 다시 올려도 입고 확인은 그대로');
    }
    await attNext(p); await p.waitForTimeout(300);
    ok(await bq('I25') === '', '월 마감 이월하면 입고 확인 지워짐');
    await p.click('#attUndo'); await p.waitForTimeout(200);
    // 1/2 되돌리기 → 마감한 달(잠김) → 마감 풀기
    ok(/새로 만들기$/.test(await p.textContent('#attRoll')) && / 마감본$/.test(await p.textContent('#month')) && await p.isDisabled('#attUndo'), '되돌리기 → 마감본 상태: ' + await p.textContent('#attRoll') + ' · ' + await p.textContent('#month'));
    const nb = (await p.textContent('#attMonths')); ok((nb.match(/10월/g) || []).length <= 2, '마감한 달이 월별 줄에 두 번 안 나옴 ' + nb);
    await p.click('#attWrap td[data-a="I25"]'); await p.waitForTimeout(200);
    ok(await bq('I25') === '✔' && /마감 풀기/.test(await p.textContent('#banner')) && !(await p.locator('#attWrap input').count()), '마감한 서류는 안 고쳐짐');
    ok(await p.locator('#attPaint').evaluate(b => getComputedStyle(b).pointerEvents) === 'none' && await p.locator('#attRoll').evaluate(b => getComputedStyle(b).pointerEvents) !== 'none', '마감하면 사진 · 색칠 · 합치기 단추도 꺼짐');
    await p.screenshot({ path: '/tmp/subul_att_closed.png' });
    await p.click('#attUnlock'); await p.click('#dlgA button:has-text("마감 풀기")'); await p.waitForTimeout(200);
    ok(/월 마감$/.test(await p.textContent('#attRoll')) && await p.isHidden('#attUnlock'), '마감 풀기 → ' + await p.textContent('#attRoll'));
  }
  await p.click('#menu button[data-m="tvfr"]'); await p.waitForSelector('#attWrap table');
  ok((await p.textContent('#attMonths')).includes('(지금)') && await p.isVisible('#attRoll'), '냉장고 · TV: 월별 줄 · 월 마감 이월');
  const tv0 = await p.textContent('#attRoll'); await p.click('#attRoll'); await p.click('#dlgA button:has-text("마감하기")'); await p.waitForFunction(() => /새로 만들기/.test(document.querySelector('#dlgT').textContent));
  ok((await p.textContent('#dlgB')).includes('냉장고 · TV 현황 내용은 그대로') && !(await p.textContent('#dlgB')).includes('제목의 달'), '냉장고 · TV 이월 안내 (제목 달 없음)');
  await p.click('#dlgA button:has-text("새로 만들기")'); await p.waitForTimeout(300);
  ok(tv0 !== await p.textContent('#attRoll'), '제목에 달이 없어도 다음 달로: ' + tv0 + ' → ' + await p.textContent('#attRoll'));
  ok(await p.locator('#attMonths button[data-mi="0"]').count() === 1, '냉장고 · TV 월별 줄에 한 달 쌓임');
  console.log('7-6) 🛏 린넨 재고조사 — 11/28 조사값 · 회전량 · 충족/부족 · 이월하면 린넨실 · 캐쳐스 0');
  await p.click('#menu button[data-m="lnv"]'); await p.waitForSelector('#attWrap td[data-a="B7"]');
  const lq = async a => (await p.locator(`#attWrap td[data-a="${a}"]`).innerText()).trim();
  ok(await lq('B7') === '2,004' && await lq('B8') === '4.30' && await lq('L7') === '8,495' && await lq('N8') === '' && await lq('T11') === '3.07' && await lq('B18') === '93.0' && await lq('G18') === '923.5', '데이터 입력: 운영합계 · 회전량 · 필요 수량이 출력물과 같음 ' + [await lq('B7'), await lq('B8'), await lq('G18')].join(','));
  await p.click('#attTabs button:has-text("회전량 현황")'); await p.waitForSelector('#attWrap td[data-a="J11"]');
  ok(await lq('B2') === '2026.11.28' && await lq('C5') === '0 / 7 품목' && await lq('E5') === '1.03회전' && await lq('G5') === '0 품목' && await lq('I5') === '12 품목' && await lq('J11') === '부족' && await lq('J12') === '해당없음' && await lq('D21') === '4,110' && await lq('H27') === '4.07', '회전량 현황: 기준일 · 충족 0/7 · 최저 1.03 · 부족 12 ' + [await lq('C5'), await lq('E5'), await lq('I5')].join(','));
  await p.click('#attTabs button:has-text("데이터 입력")'); await p.waitForSelector('#attWrap td[data-a="B4"]');
  await p.click('#attWrap td[data-a="B4"]'); await p.keyboard.press('Control+a'); await p.keyboard.type('1000'); await p.keyboard.press('Enter'); await p.waitForTimeout(1300);
  ok(await lq('B7') === '2,102' && await lq('B18') === '-5.0', '시트 린넨실 1000 → 운영합계 2,102 · 필요 수량 -5.0 (잉여 → 마이너스) ' + [await lq('B7'), await lq('B18')].join(','));
  await p.click('#attTabs button:has-text("회전량 현황")'); await p.waitForSelector('#attWrap td[data-a="J11"]');
  ok(await lq('J11') === '충족' && await lq('C5') === '1 / 7 품목' && await lq('F35') === '충족', '시트 충족 · 기준 충족 1/7 · 과부족 충족 ' + [await lq('J11'), await lq('C5'), await lq('F35')].join(','));
  const lsv = JSON.parse((await p.evaluate(() => window.__DB['subul/att_lnv'])).json);
  ok(lsv.v && lsv.v['데이터입력'] && lsv.v['데이터입력'].B4 === 1000, '저장됨 (subul/att_lnv)');
  if (fs.existsSync(EXCELJS)) {
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#attDl')]);
    const f = '/tmp/subul_att_lnv.xlsx'; await dl.saveAs(f);
    const ExcelJS = require(path.dirname(EXCELJS) + '/../'); const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(f);
    const c = wb.getWorksheet('회전량 현황').getCell('J11'), b = wb.getWorksheet('데이터입력').getCell('B8');
    ok(wb.worksheets.map(w => w.name).join(',') === '데이터입력,회전량 현황' && /IF\(H11>=I11/.test(c.formula) && c.result === '충족' && /B7\/B3/.test(b.formula), '엑셀 받기: 두 시트 · 수식 그대로 (충족)');
  }
  await p.click('#attTabs button:has-text("데이터 입력")'); await p.waitForSelector('#attWrap td[data-a="B4"]');
  await p.click('#attRoll'); await p.click('#dlgA button:has-text("마감하기")'); await p.waitForFunction(() => /새로 만들기/.test(document.querySelector('#dlgT').textContent));
  ok((await p.textContent('#dlgB')).includes('린넨실 · 캐쳐스 숫자를 모두 0'), '이월 안내: 린넨실 · 캐쳐스 0');
  await p.click('#dlgA button:has-text("새로 만들기")'); await p.waitForTimeout(400);
  ok(await lq('B4') === '0' && await lq('L5') === '0' && await lq('T6') === '0' && await lq('N1') === '' && (await lq('A1')).includes('2026년 12월') && await lq('B3') === '466' && await lq('B7') === '466', '이월: 린넨실 · 캐쳐스 0 · 조사일 비움 · 12월 · 객실 세팅 그대로');
  { // 12/16 📅 이전 월: 이월 때 남긴 11월 자료를 보기만
    await p.waitForTimeout(1300);
    const hs = JSON.parse((await p.evaluate(() => window.__DB['subul/att_lnv'])).json);
    ok(Array.isArray(hs.h) && hs.h.length === 1 && hs.h[0].mon === '2026년 11월' && hs.h[0].v['데이터입력'].B4 === 1000, '이월 때 11월 자료 저장 (json h)');
    await p.click('#attMonths button:has-text("11월")'); await p.waitForTimeout(300);
    ok(await p.isVisible('#attHist') && (await p.textContent('#attHist')).includes('2026년 11월') && await lq('B4') === '1,000' && await lq('N1') === '2026.11.28' && (await lq('A1')).includes('11월'), '이전 월: 11월 자료 (린넨실 1,000 · 조사일 11.28)');
    await p.click('#attTabs button:has-text("회전량 현황")'); await p.waitForTimeout(200);
    ok(await lq('J11') === '충족', '이전 월: 회전량 현황도 11월 기준');
    await p.click('#attTabs button:has-text("데이터 입력")'); await p.waitForTimeout(200);
    await p.click('#attWrap td[data-a="C4"]'); await p.waitForTimeout(300);
    ok(await p.locator('#attWrap input').count() === 0 && await lq('C4') === '160', '이전 월은 고칠 수 없음 (보기만)');
    if (fs.existsSync(EXCELJS)) {
      await p.evaluate(() => { const o = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { window.__dlName = this.download; return o.call(this); }; });
      await Promise.all([p.waitForEvent('download'), p.click('#attDl')]);
      const nm = await p.evaluate(() => window.__dlName);
      ok(nm === '2026년11월_린넨 재고 회전량 조사.xlsx', '이전 월 엑셀 받기: 파일 이름에 달 ' + nm);
    }
    await p.click('#attHist button[data-h="now"]'); await p.waitForTimeout(300);
    ok(await p.isHidden('#attHist') && await lq('B4') === '0' && (await lq('A1')).includes('12월'), '이번 달로 돌아가기 → 12월 (린넨실 0)');
    // 📈 월별 누적: 9월(앱 전 엑셀) · 11월(이월 때 남김) · 12월(작성 중) — 줄을 누르면 그 달 재고조사표
    await p.click('#attTabs button[data-s="__sum"]'); await p.waitForSelector('#attWrap table.sumt');
    const rows = await p.$$eval('#attWrap table.sumt tbody tr', t => t.map(r => r.innerText.replace(/\s+/g, ' ').trim()));
    ok(rows.length === 3 && rows[0].startsWith('2026년 9월 2026.9.18 2,178') && rows[1].startsWith('2026년 11월 2026.11.28 2,102') && rows[2].startsWith('2026년 12월') && rows[2].includes('조사 전'), '월별 누적: 9월 · 11월 · 12월(작성 중) ' + rows.map(r => r.slice(0, 26)).join(' | '));
    ok(rows[1].includes('▼76'), '11월 시트 총 합계 2,178 → 2,102 ▼76');
    await p.click('#attWrap tr[data-hm="0"]'); await p.waitForTimeout(300);
    ok((await p.textContent('#attHist')).includes('2026년 9월') && await lq('B4') === '1,391' && await lq('L9') === '1,600' && await lq('N1') === '2026.9.18', '9월 줄 누르면 9월 재고조사표 (린넨실 1,391 · 페이스타올 창고 1,600)');
    await p.click('#attTabs button[data-s="__sum"]'); await p.click('#attWrap tr[data-hm="now"]'); await p.waitForTimeout(300);
    ok(await p.isHidden('#attHist') && (await lq('A1')).includes('12월'), '작성 중 줄 → 이번 달 데이터 입력');
    await p.click('#attTabs button[data-s="__sum"]'); await p.waitForTimeout(200); await p.locator('#attWrap').screenshot({ path: '/tmp/lnv_sum.png' });
    await p.click('#attTabs button[data-s="데이터입력"]'); await p.waitForTimeout(200);
  }
  await p.click('#attUndo'); await p.waitForTimeout(300);
  ok(await lq('B4') === '1,000', '되돌리기로 이월 취소');
  { // 12/16 상단 고정: 서류를 열고 아래로 내려도 도구 · 시트 탭이 화면 위에 남음
    await p.evaluate(() => window.scrollTo(0, 3000)); await p.waitForTimeout(200);
    const t = await p.evaluate(() => { const r = document.getElementById('attDl').getBoundingClientRect(), m = document.querySelector('#menu button[aria-pressed=true]').getBoundingClientRect(); return [Math.round(r.top), Math.round(m.top), document.body.classList.contains('docopen'), Math.round(document.getElementById('dock').getBoundingClientRect().height)]; });
    ok(t[2] && t[0] >= 0 && t[0] < 260 && t[1] >= 0 && t[1] < 200, '아래로 내려도 서류 고르기 · 도구 줄이 위에 붙어 있음 ' + t.join(','));
    await p.screenshot({ path: '/tmp/subul_dock.png' }); await p.evaluate(() => window.scrollTo(0, 0));
  }
  { // 12/16 ⌨ 화살표로 칸 옮기기 (엑셀처럼)
    await p.click('#menu button[data-m="rent"]'); await p.waitForSelector('#attWrap td[data-a="E18"]');
    await p.click('#attWrap td[data-a="E18"]'); await p.keyboard.press('Control+a'); await p.keyboard.type('14'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300);
    ok(await p.locator('#attWrap td[data-a="F18"] input').count() === 1 && await p.locator('#attWrap td[data-a="F18"].sel').count() === 1 && (await p.locator('#attWrap td[data-a="E18"]').innerText()).trim() === '14', '→ : 14 적고 오른쪽 칸 입력으로');
    await p.keyboard.press('Escape'); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(200);
    ok(await p.locator('#attWrap td[data-a="F19"].sel').count() === 1 && await p.locator('#attWrap input').count() === 0, 'Esc 뒤 ↓ : 아래 칸을 고르기만 (초록 테두리)');
    await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(200);
    ok(await p.locator('#attWrap td[data-a="D19"].sel').count() === 1, '← ← : 두 칸 왼쪽');
    await p.keyboard.press('ArrowUp'); await p.keyboard.type('7'); await p.waitForTimeout(200);
    ok(await p.locator('#attWrap td[data-a="D18"] input').count() === 1 && (await p.locator('#attWrap td[data-a="D18"] input').inputValue()) === '7', '고른 칸에서 글자 치면 바로 적기 시작');
    await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    ok((await p.locator('#attWrap td[data-a="D18"]').innerText()).trim() === '7' && (await p.locator('#attWrap td[data-a="K18"]').innerText()).trim() === '28', 'Enter 로 저장 · 총 운영 수량 다시 계산 (20 → 28)');
    await p.keyboard.press('Escape'); await p.click('#attWrap td[data-a="D18"]'); await p.keyboard.press('Escape'); await p.keyboard.press('Delete'); await p.waitForTimeout(300);
    ok((await p.locator('#attWrap td[data-a="D18"]').innerText()).trim() === '', 'Delete 로 지우기');
    await p.click('#attWrap td[data-a="E18"]'); await p.keyboard.press('Control+a'); await p.keyboard.type('13'); await p.keyboard.press('Tab'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  }
  console.log('7-4) 🎨 칸 색칠 — 구매신청서 · 냉장고TV · 수불서');
  await p.click('#menu button[data-m="water"]'); await p.waitForSelector('#attWrap table.att');
  ok(await p.locator('#attPaint').isVisible(), '생수에도 색칠 단추 (서류 전부)');
  await p.click('#menu button[data-m="buy"]'); await p.waitForSelector('#attWrap table.att');
  ok(await p.locator('#attPaint').isVisible(), '구매신청서에 색칠 단추');
  await p.click('#attPaint'); await p.click('#attPal .sw[aria-label="초록"]');
  const bcell = await p.evaluate(() => { const td = [...document.querySelectorAll('#attWrap td[data-a]')].find(t => t.textContent.trim() && t.getBoundingClientRect().width > 30); return td.dataset.a; });
  const bTxt0 = await cellTxt(bcell);
  await p.click(`#attWrap td[data-a="${bcell}"]`); await p.waitForTimeout(1300);
  const bg = await p.locator(`#attWrap td[data-a="${bcell}"]`).evaluate(td => getComputedStyle(td).backgroundColor);
  ok(bg === 'rgb(146, 208, 80)' && await p.locator('#attWrap input').count() === 0 && await cellTxt(bcell) === bTxt0, '색칠 중 칸 누르면 초록으로 칠함 (글자는 그대로, 입력칸 안 열림) ' + bcell + ' ' + bg);
  const bsv = JSON.parse((await p.evaluate(() => window.__DB['subul/att_buy'])).json);
  ok(Object.values(bsv.c || {}).some(o => o[bcell] === '#92D050'), '색이 저장됨 (subul/att_buy json 안 c)');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
  ok(await p.locator(`#attWrap td[data-a="${bcell}"]`).evaluate(td => getComputedStyle(td).backgroundColor) !== 'rgb(146, 208, 80)', 'Ctrl+Z 로 색 되돌리기');
  await p.click(`#attWrap td[data-a="${bcell}"]`); await p.waitForTimeout(300);
  await p.click('#attPal button[data-end]');
  await p.click('#attPaint'); await p.screenshot({ path: '/tmp/subul_paint.png' }); await p.click('#attPal button[data-end]');
  ok(await p.locator('#attPal').isHidden(), '‘색칠 끝’ 누르면 팔레트 닫힘');
  if (fs.existsSync(EXCELJS)) {
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#attDl')]);
    const f = '/tmp/subul_att_buy.xlsx'; await dl.saveAs(f);
    const ExcelJS = require(path.dirname(EXCELJS) + '/../'); const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(f);
    const argb = wb.worksheets.map(w => w.getCell(bcell).fill).find(x => x && x.fgColor);
    ok(argb && argb.fgColor.argb === 'FF92D050', '엑셀 받기에도 초록 칸 그대로');
  }
  await p.click('#menu button[data-m="tvfr"]'); await p.waitForSelector('#attTabs button:has-text("냉장고")');
  ok(await p.locator('#attPaint').isVisible(), '냉장고·TV에도 색칠 단추');
  await p.click('#menu button[data-m="subul"]'); await p.waitForSelector('#sheetwrap tr[data-id]');
  await p.click('#shPaint'); await p.click('#shPal .sw[aria-label="노랑"]');
  const hd = p.locator('#sheetwrap tr[data-id]', { hasText: '헤어캡' }).locator('td[data-c="2"]');
  await hd.click(); await p.waitForTimeout(1300);
  ok(await hd.evaluate(td => getComputedStyle(td).backgroundColor) === 'rgb(255, 255, 0)' && await p.locator('#sheetwrap input').count() === 0, '수불서: 품목 칸을 노랑으로 칠함');
  const ps1 = JSON.parse((await p.evaluate(() => window.__DB['subul/s1'])).json);
  const hrw = ps1.sections.flatMap(x => x.rows).find(r => r.name === '헤어캡');
  ok(hrw && hrw.fills[2] === 'FFFF00', '수불서 색 저장 (subul/s1)');
  await p.click('#shPal .sw[aria-label="색 없애기"]'); await hd.click(); await p.waitForTimeout(300);
  ok(await hd.evaluate(td => getComputedStyle(td).backgroundColor) !== 'rgb(255, 255, 0)', '색 없애기');
  // 끌어서 여러 칸: 헤어캡 줄 품목 → 단가 칸까지 (같은 줄 3칸)
  await p.click('#shPal .sw[aria-label="하늘"]');
  const hr = p.locator('#sheetwrap tr[data-id]', { hasText: '헤어캡' });
  const b1 = await hr.locator('td[data-c="2"]').boundingBox(), b2 = await hr.locator('td[data-c="4"]').boundingBox();
  await p.mouse.move(b1.x + 5, b1.y + b1.height / 2); await p.mouse.down();
  await p.mouse.move(b1.x + b1.width + 10, b1.y + b1.height / 2, { steps: 4 }); await p.mouse.move(b2.x + 5, b2.y + b2.height / 2, { steps: 6 }); await p.mouse.up();
  await p.waitForTimeout(1300);
  const sky = await hr.evaluate(tr => ['2', '3', '4'].map(c => getComputedStyle(tr.querySelector(`td[data-c="${c}"]`)).backgroundColor));
  ok(sky.every(x => x === 'rgb(157, 195, 230)'), '끌어서 3칸 한 번에 하늘색 ' + sky.join(','));
  await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
  const sky2 = await hr.evaluate(tr => ['3', '4'].map(c => getComputedStyle(tr.querySelector(`td[data-c="${c}"]`)).backgroundColor));
  ok(sky2.every(x => x !== 'rgb(157, 195, 230)'), '끌어 칠한 것도 Ctrl+Z 한 번에 되돌림');
  await p.click('#shPaint');
  // 품목 · 단위 직접 고치기
  await hr.locator('td[data-k="u"]').click(); await p.keyboard.press('Control+a'); await p.keyboard.type('EA'); await p.keyboard.press('Tab'); await p.waitForTimeout(300);
  await p.locator('#sheetwrap tr[data-id]', { hasText: '헤어캡' }).locator('td[data-k="n"]').click(); await p.keyboard.press('Control+a'); await p.keyboard.type('헤어캡(신)'); await p.keyboard.press('Tab'); await p.waitForTimeout(1300);
  const ps2 = JSON.parse((await p.evaluate(() => window.__DB['subul/s1'])).json);
  const hr2 = ps2.sections.flatMap(x => x.rows).find(r => r.name === '헤어캡(신)');
  ok(hr2 && hr2.unit === 'EA', '수불서 품목 · 단위 직접 고침 → 저장 (헤어캡(신) · EA)');
  const hin = p.locator('#sheetwrap tr[data-id]', { hasText: '헤어캡(신)' }).locator('td.e[data-k="2"]'); await hin.click();
  ok(await p.locator('#sheetwrap input').count() === 1, '색칠 끄면 다시 눌러서 숫자 고치기'); await p.keyboard.press('Escape');

  { // 12/16 ⌨ 수불서 표: 화살표로 옮기기
    const tr = p.locator('#sheetwrap tr[data-id]', { hasText: '헤어캡(신)' }); const id = await tr.getAttribute('data-id');
    const cellOf = k => p.locator(`#sheetwrap tr[data-id="${id}"] td.e[data-k="${k}"]`);
    await cellOf('2').click(); await p.keyboard.press('Control+a'); await p.keyboard.type('3'); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(400);
    const sel1 = await p.evaluate(() => { const t = document.querySelector('#sheetwrap td.sel'); return t ? [t.closest('tr').dataset.id, t.dataset.k, !!t.querySelector('input')] : null; });
    ok(sel1 && sel1[0] !== id && sel1[1] === '2' && sel1[2] && (await cellOf('2').innerText()).trim() === '3', '수불서: 3 적고 ↓ → 아래 줄 같은 칸 입력 ' + JSON.stringify(sel1));
    await p.keyboard.press('Escape'); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(200);
    ok(await p.locator(`#sheetwrap tr[data-id="${id}"] td.e.sel[data-k="2"]`).count() === 1 && await p.locator('#sheetwrap input').count() === 0, 'Esc 뒤 ↑ : 고르기만');
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200);
    const k2 = await p.evaluate(() => { const t = document.querySelector('#sheetwrap td.sel'); return t && t.dataset.k; });
    ok(k2 && k2 !== '2', '→ : 같은 줄 다음 파란 칸 (' + k2 + ')');
    await p.keyboard.press('ArrowLeft'); await p.keyboard.type('5'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    ok((await cellOf('2').innerText()).trim() === '5', '← 뒤 글자 치고 Enter → 5 저장');
    await p.keyboard.press('Escape');
    await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
  }
  console.log('7-2) 휴대폰: 눌러서 고치는 중 글자판이 올라와도(화면 높이 줄어듦) 입력 유지');
  await p.context().close();
  ({ p, errs: e6 } = await page(browser, { vp: { width: 390, height: 844 }, touch: true, hash: '#att-water' }));
  await p.waitForSelector('#attWrap table.att');
  await p.locator('#attTabs button:has-text("11월")').tap();
  const wc = p.locator('#attWrap td[data-a="C6"]'); await wc.scrollIntoViewIfNeeded(); await wc.tap(); await p.waitForTimeout(100);
  await p.setViewportSize({ width: 390, height: 480 }); await p.waitForTimeout(500);
  ok(await p.locator('#attWrap td input').count() === 1, '글자판이 올라와도 입력 칸 그대로');
  await p.keyboard.press('Control+a'); await p.keyboard.type('555'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  ok(await p.locator('#attWrap td[data-a="C6"]').innerText() === '555', '휴대폰에서 생수 출고 555 로 고침');
  const fc = p.locator('#attWrap td[data-a="D6"]'); await fc.tap(); await p.waitForTimeout(100); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(400);
  await p.keyboard.press('Control+a'); await p.keyboard.type('1234'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  ok(await fc.innerText() === '1234', '휴대폰에서 계산 칸(재고량)도 고침');

  console.log('7-3) 📷 사진 읽기 (무료 글자인식 — 앱 화면 캡처를 사진처럼 올림)');
  await p.context().close();
  if (fs.existsSync('/home/claude/ocr/node_modules/tesseract.js')) {
    // ① 생수 11월: 출고 1일 700→650, 3일 300→350 으로 고친 화면을 캡처 (= 종이 서류 사진 대신)
    ({ p, errs: e7 } = await page(browser, { hash: '#att-water', vp: { width: 1280, height: 1600 } }));
    await p.waitForSelector('#attWrap table.att'); await p.click('#attTabs button:has-text("11월")');
    await p.evaluate(() => { const AT = window.SubulAtt; }); 
    for (const [a, v] of [['C5', '650'], ['C7', '350']]) { await p.click(`#attWrap td[data-a="${a}"]`); await p.keyboard.press('Control+a'); await p.keyboard.type(v); await p.keyboard.press('Escape'); }
    await p.click(`#attWrap td[data-a="C5"]`); await p.keyboard.press('Control+a'); await p.keyboard.type('650'); await p.keyboard.press('Tab');
    await p.click(`#attWrap td[data-a="C7"]`); await p.keyboard.press('Control+a'); await p.keyboard.type('350'); await p.keyboard.press('Tab'); await p.waitForTimeout(300);
    await p.locator('#attWrap table.att').screenshot({ path: '/tmp/subul_shot_water.png' });
    await p.context().close();
    // ② 새로 열어(원래 값) 그 캡처를 올림
    ({ p, errs: e7 } = await page(browser, { hash: '#att-water' }));
    await p.waitForSelector('#attWrap table.att'); await p.click('#attTabs button:has-text("11월")');
    await p.setInputFiles('#attIn', '/tmp/subul_shot_water.png');
    await p.waitForSelector('#dlg[open]', { timeout: 120000 });
    const pv = await p.textContent('#dlgB');
    ok(/C5[\s\S]*650/.test(pv) && /C7[\s\S]*350/.test(pv), '사진에서 바뀐 칸 찾음: 1일 출고 650 · 3일 출고 350');
    ok(pv.includes('2칸'), '같은 값인 칸은 빼고 2칸만 (' + (pv.match(/(\d+)칸/) || [])[1] + '칸)');
    ok(pv.includes('자동 계산'), '계산 칸(재고량)이 사진과 다르면 ⚠ 메모');
    await p.click('#dlgA button:has-text("반영")'); await p.waitForTimeout(1300);
    ok(await p.locator('#attWrap td[data-a="C5"]').innerText() === '650' && await p.locator('#attWrap td[data-a="D5"]').innerText() === '3650', '반영: 출고 650 → 재고 3650 다시 계산');
    if (fs.existsSync(EXCELJS)) {   // Claude 「수불서 사진 읽기」 가 만든 파일 (읽은 칸만 + _사진읽기 시트) 올리기
      const ExcelJS = require(path.dirname(EXCELJS) + '/../'); const wb = new ExcelJS.Workbook();
      wb.addWorksheet('11월').getCell('C8').value = 444; wb.addWorksheet('_사진읽기').getCell('A1').value = 'x';
      await wb.xlsx.writeFile('/tmp/subul_partial.xlsx');
      await p.setInputFiles('#attIn', '/tmp/subul_partial.xlsx'); await p.waitForSelector('#dlg[open]');
      ok((await p.textContent('#dlgB')).includes('1칸') && !(await p.textContent('#dlgB')).includes('못 찾은 시트'), 'Claude 사진 읽기 엑셀: 읽은 칸만 바뀜 (나머지 그대로)');
      await p.click('#dlgA button'); await p.waitForTimeout(300);
      ok(await p.locator('#attWrap td[data-a="C8"]').innerText() === '444' && await p.locator('#attWrap td[data-a="C5"]').innerText() === '650', '4일 출고 444 · 1일 650 그대로');
    }
    const net = await p.evaluate(() => performance.getEntriesByType('resource').map(r => new URL(r.name).hostname));
    ok(!net.some(h => /anthropic|googleapis\.com$/.test(h) && !/firebase|fonts/.test(h)), '사진은 밖으로 안 보냄 (글자인식 도구만 받음)');
    // ③ 수불서 소모품: 헤어캡 출고 5 로 고친 화면 캡처 → 새 화면에 올림
    await p.click('#menu button[data-m="subul"]'); await p.click('#tabs button:has-text("소모품")'); await p.waitForSelector('#sheetwrap tr[data-id]');
    const hc = p.locator('#sheetwrap tr[data-id]', { hasText: '헤어캡' }).locator('td.e[data-k="4"]');
    await hc.click(); await p.keyboard.type('5'); await p.keyboard.press('Escape');
    await hc.click(); await p.keyboard.type('5'); await p.keyboard.press('Tab'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    const hrow = p.locator('#sheetwrap tr[data-id]', { hasText: '헤어캡' });
    await hrow.scrollIntoViewIfNeeded();
    const tbox = await p.locator('#sheetwrap table').boundingBox(); const rbox = await hrow.boundingBox();
    await p.screenshot({ path: '/tmp/subul_shot_sheet.png', clip: { x: tbox.x, y: Math.max(tbox.y, rbox.y - 260), width: tbox.width, height: 520 }, fullPage: true });
    await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
    await p.setInputFiles('#shPhotoIn', '/tmp/subul_shot_sheet.png');
    await p.waitForSelector('#dlg[open]', { timeout: 120000 });
    const pv2 = await p.textContent('#dlgB');
    ok(pv2.includes('헤어캡 · 출고수량'), '수불서 사진: 헤어캡 출고수량 5 찾음 — ' + JSON.stringify(await p.evaluate(() => window.__ocrLast)));
    await p.click('#dlgA button:last-child');
  } else ok(true, '(글자인식 파일 없음 — 사진 시험 건너뜀)');
  await p.click('#menu button[data-m="subul"]').catch(() => {});

  console.log('7-9) 📥 재고조사 불러오기 → 출고 = 전월 + 입고 − 현재고 (근무자 입력은 재고조사 앱 그대로)');
  await p.context().close();
  {
    const INV = { 'inv_rounds/2026-11': { status: '진행' },
      'inv_items/r001': { part: '객실', order: 1, name: '전기포트', unit: '개', wh: 'w14', use: true },
      'inv_items/r015': { part: '객실', order: 15, name: '냄비 (대)', unit: '개', wh: 'w14', use: true },
      'inv_items/r099': { part: '객실', order: 99, name: '안쓰는품목', unit: '개', wh: 'skip', use: true },
      'inv_items/s01': { part: '사우나', order: 1, name: '냄비 (대)', unit: 'EA', use: true },
      'inv_counts/c1': { round: '2026-11', part: '객실', item: 'r015', qty: 3, clientAt: 1 },
      'inv_counts/c2': { round: '2026-11', part: '객실', item: 'r015', qty: 2, clientAt: 2 },
      'inv_counts/c3': { round: '2026-11', part: '객실', item: 'r001', qty: 4, clientAt: 1 },
      'inv_counts/c4': { round: '2026-10', part: '객실', item: 'r001', qty: 99, clientAt: 3 } };
    const q = await page(browser, { init: `window.__DB = ${JSON.stringify(INV)};` }); e7 = (e7 || []).concat(q.errs);
    await q.p.waitForSelector('#sheetwrap tr[data-id]', { timeout: 15000 });
    await q.p.click('#invLoad'); await q.p.waitForSelector('#invBody table');
    const body = await q.p.textContent('#invBody');
    ok(body.includes('조사된 품목 2/2') && body.includes('냄비 (대) 2개'), '마지막 입력값(2)으로 · 미조사(skip) 품목 뺌: ' + body.slice(0, 60));
    ok(body.includes('新 리조트-냄비(대)') && body.includes('냄비(대) · 35,400원'), '이름이 같은 소모품 줄 2개(新 · 옛 단가)를 묶어 계산');
    ok(body.includes('못 찾았어요'), '전기포트 → 수불서에서 못 찾음 안내');
    await q.p.click('#invBody [data-ipk="r001"]'); await q.p.selectOption('#invBody [data-iadd="r001"]', '81');
    ok((await q.p.textContent('#invBody')).includes('新필립스 전기 주전자'), '짝 바꾸기 → 新필립스 전기 주전자 줄 고름');
    ok(/아직 안 센 품목/.test(body) === false, '다 셌으면 미조사 안내 없음');
    await q.p.click('#dlgA button:has-text("반영")');
    await q.p.waitForSelector('#dlgT:has-text("저장품관리")', { timeout: 5000 });
    const mb = await q.p.textContent('#dlgB');
    ok(/이어서 저장품관리도/.test(mb), '반영 뒤 이어서 저장품관리 채우기 열림');
    await q.p.click('#dlgA button:has-text("건너뛰기")'); await q.p.waitForTimeout(1800);
    const s1 = await q.p.evaluate(() => JSON.parse(window.__DB['subul/s1'].json));
    const out = id => { for (const sec of s1.sections) for (const r of sec.rows) if (r.id === id) return r.v[4]; };
    ok(out(81) === 20 && out(86) === 5 && out(87) === 0, `출고: 주전자 ${out(81)} (전월+입고 24 − 4) · 新냄비 ${out(86)} · 냄비 ${out(87)} (합산 7 − 2)`);
    ok(s1.invMap && s1.invMap.r001 && s1.invMap.r001.rows.includes(81) && !s1.invMap.r015, '직접 고른 짝만 소모품 시트에 남음 (다음 달에도)');
    ok(Object.keys(await q.p.evaluate(() => window.__DB['subul/meta'])).every(k => ['month', 'open', 'nextId', 'erp', 'log', 'flags', 'by', 'at'].includes(k)), 'meta 칸은 그대로 (규칙 v46 안 바꿔도 됨)');
    ok(!Object.keys(await q.p.evaluate(() => window.__DB)).some(k => k.startsWith('inv_') && !(k in INV)), '재고조사 자료는 읽기만 (안 씀)');
    await q.p.click('#invLoad'); await q.p.waitForSelector('#invBody table');
    ok((await q.p.textContent('#invBody')).includes('(고른 짝)'), '다시 열면 고른 짝 그대로');
    await q.ctx.close();
  }
  {
    // 12월: 이월 뒤 (지난달 출고 보관) → 미조사 안내 · 지난달보다 크게 다름 빨간 표시 · 저장품관리 채우기
    const INV = { 'inv_rounds/2026-12': { status: '진행' },
      'inv_items/r061': { part: '객실', order: 61, name: '페이스타올', unit: '장', wh: 'b4', use: true },
      'inv_items/r005': { part: '객실', order: 5, name: '주방 디스펜서', unit: '개', wh: 'w14', use: true },
      'inv_items/r026': { part: '객실', order: 26, name: '비누', unit: '개', wh: 'b4', use: true },
      'inv_counts/c1': { round: '2026-12', part: '객실', item: 'r061', qty: 40, clientAt: 1 },
      'inv_counts/c2': { round: '2026-12', part: '객실', item: 'r026', qty: 5990, clientAt: 1 } };
    const q = await page(browser, { init: `window.__DB = ${JSON.stringify(INV)};` }); e7 = (e7 || []).concat(q.errs);
    await q.p.waitForSelector('#sheetwrap tr[data-id]', { timeout: 15000 });
    await q.p.evaluate(() => { const S = window.Subul; });
    await q.p.click('#roll'); await q.p.waitForSelector('#dlgA button'); await q.p.click('#dlgA button.pri'); await q.p.waitForTimeout(600);
    ok((await q.p.textContent('#month')).includes('12월'), '12월로 이월: ' + await q.p.textContent('#month'));
    await q.p.click('#invLoad'); await q.p.waitForSelector('#invBody table');
    const body = await q.p.textContent('#invBody');
    ok(/아직 안 센 품목 1개/.test(body) && /14층 저장품 창고 · 주방 디스펜서/.test(body), '미조사 안내: 14층 저장품 창고 · 주방 디스펜서');
    ok(await q.p.locator('#invBody tr.odd').count() === 1 && /지난달 출고 9,000 → 이번 10/.test(body), '비누 지난달 9,000 → 이번 10 빨간 표시');
    ok(/지난달 600/.test(body) && !/지난달 출고 600/.test(body), '페이스타올(600 → 560)은 보통 표시');
    await q.p.click('#dlgA button:has-text("반영")');
    await q.p.waitForSelector('#dlgT:has-text("저장품관리")', { timeout: 5000 });
    const mb = await q.p.textContent('#dlgB');
    ok(/페이스타올/.test(mb) && /560/.test(mb), '저장품관리: 페이스타올 560 채움 예정');
    await q.p.click('#dlgA button:has-text("반영")'); await q.p.waitForTimeout(1800);
    const chk = await q.p.evaluate(() => { const S = window.Subul; return null; });
    await q.p.click('#tabs button[data-k="sum"]'); await q.p.waitForTimeout(300);
    const sum = await q.p.textContent('#checks');
    ok(!/불일치/.test(sum), '요약·검수 7줄 모두 일치' + (/불일치/.test(sum) ? ': ' + sum.slice(0, 300) : ''));
    ok(await q.p.evaluate(() => !!window.__DB['subul/s3'] && !!window.__DB['subul/s5']), '저장품관리 실재고 · 전산재고 저장');
    await q.ctx.close();
  }
  ({ p } = await page(browser));
  await p.waitForSelector('#sheetwrap tr[data-id]', { timeout: 15000 });
  console.log('7-9) 수불서 💾 저장 단추');
  ok(await p.locator('#saveNow').isVisible(), '수불서에 💾 저장 단추');
  { const td = p.locator('#sheetwrap tr[data-id] td.e[data-k="2"]').first(); const id = await td.evaluate(t => t.closest('tr').dataset.id);
    await td.click(); await p.keyboard.press('Control+a'); await p.keyboard.type('321'); await p.waitForTimeout(100);
    await p.click('#saveNow'); await p.waitForTimeout(600);
    const got = await p.evaluate(() => Object.keys(window.__DB).filter(k => /^subul\/s\d$/.test(k)).some(k => window.__DB[k].json.includes('321')));
    ok(got && /저장됨/.test(await p.textContent('#save')), '쓰던 칸 + 저장 → 바로 저장 · ‘✓ 저장됨’ (' + await p.textContent('#save') + ')'); }
  console.log('8) 하우스키퍼 계정은 못 들어감');
  await p.context().close();
  ({ p } = await page(browser, { init: `window.__USER = { uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', email: 'unieshaeundae+hk@gmail.com', anon: false };` }));
  await p.waitForSelector('#loginBox:not([hidden])', { timeout: 10000 });
  ok((await p.textContent('#loginBox')).includes('소장 · 부소장만'), '로그인 화면 + 안내');
  ok(await p.locator('#appBox').isHidden(), '수불서 화면 안 보임');

  const allErr = [...errs, ...(typeof e2 !== 'undefined' ? e2 : []), ...(typeof e3 !== 'undefined' ? e3 : []), ...(e4 || []), ...(e5 || []), ...(e6 || []), ...(e7 || [])];
  ok(!allErr.length, '화면 오류 없음' + (allErr.length ? ': ' + allErr.join(' | ') : ''));
  await browser.close();
  console.log(`결과: ${pass} 통과 / ${fail} 실패`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
var e2, e3, e4, e5, e6, e7;
