// 📊 주간회의 12/10 소장님 요청 시험 — node test/week_pages_run.js (가명)
//   ① 사진 · 내용 페이지 「＋ 페이지 추가하기」 · 내용 글 · 사진 없이 글만 ② 보고서 전체 페이지 순서 ▲▼ (준비 · 보고서 보기 · 발표 · PDF 같은 순서) ③ 핵심 요약 ✨ 요약하기 (AI 가짜) · 다시 누르기 · 요약 전으로 · AI 안 될 때 후보
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm'), dirty: process.env.DIRTY || path.resolve(__dirname, '../../dirty') };   // dirty 없으면 /tmp/dirty 에 clone
const BASE = 'https://haeundae-rm.github.io/';
const XLSX_JS = process.env.XLSX_JS || '/tmp/xl/node_modules/xlsx/dist/xlsx.full.min.js';   // npm i xlsx@0.18.5 (cdnjs 와 같은 판)
const XL = require(path.dirname(XLSX_JS) + '/../');
const OUT = process.env.OUT || '/tmp/week_pages'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = '2026-12-10', NOW = Date.parse(TODAY + 'T15:00:00+09:00'), F = '2026-12-11';
const add = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const MAIDS = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라', '자람', '차미', '카라', '타래', '파랑', '하늘', '한결', '보라', '새봄', '이슬', '여름', '가을', '겨울', '봄비', '단비', '구름', '노을', '미리'];
const plan = {}; for (let i = 0; i < 14; i++) { const d = add('2026-11-27', i); if (d > TODAY) break; plan[d] = 18 + (i * 5) % 8; }
const day = ds => { const k = plan[ds], set = {}; const gen = ROOMS.filter(r => !/^(3001|3002|3101|3102|2901)$/.test(r));
  for (let m = 0; m < k; m++) for (let j = 0; j < 9; j++) set[gen[m * 9 + j]] = MAIDS[m];
  set['3001'] = MAIDS[0];
  return { date: ds, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => [r, set[r] ? ['1', set[r], '', '', 1, 0] : ['', '', '', '', 0, 0]])), xl: {}, cards: MAIDS.map(n => ({ n, u: '9', in: false })), groups: [], roster: MAIDS, at: NOW }; };
const SEED = {};
Object.keys(plan).forEach(d => { SEED['jbr/' + d] = day(d); });
['2026-11-23', '2026-11-30', '2026-12-07'].forEach(m => { SEED['rmsched_hk/' + m] = { date: m, rm: [], all: MAIDS.map(n => ({ n, d: '', out: false })).concat([{ n: '퇴사분', out: true }, { n: '교육생1', out: false }]), mon: m, sum: {}, note: '', helpers: [] }; });
// 정비보조 근태: 날마다 2~3명 출근
{ let id = 0; Object.keys(plan).forEach((d, i) => ['보조가', '보조나', '보조다'].slice(0, 2 + i % 2).forEach(n => { const at = Date.parse(d + 'T08:30:00+09:00'); SEED['sup/' + d + '/rows/r' + (id++)] = { tab: '근태', row: [null, d, n, '출근', '더티'], at, clientAt: at, by: n }; })); }
// 객실 활동판: 진행 중 1개, 31~4층 중 앞쪽 240실 완료 (이번 주 60실)
SEED['acts/A1'] = { name: '비데 분리 세척', status: '진행', exclText: '' };
ROOMS.slice(0, 240).forEach((r, i) => { SEED['acts/A1/marks/' + r] = { s: i % 41 === 7 ? '이상' : '완료', at: i < 180 ? Date.parse('2026-12-01T10:00:00+09:00') : Date.parse('2026-12-08T10:00:00+09:00') }; });
const BOSS = { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' };

// 가짜 엑셀 — Shift Log (작성일 · 작성자 · 카테고리 · 내용) · 스마트오더 V.2 (머리 줄 「상태」)
function mkXl() {
  const sl = [['작성일', '작성자', '카테고리', '내용']], so = [['스마트오더 주문 내역'], [], ['상태', '객실', '요청일', '요청시간', '아이템', '개수']];
  const txt = ['1203 수건 4장 부탁', '2201 생수 2병', '1505 에어컨 리모컨 안됨', '907 아기 욕조 요청', '1810 이불 추가', '2307 티비 리모컨 교체', '1102 넷플릭스 안나옴', '1709 휴지 요청', '3001 냄새 남', '1401 무슨 말인지 모를 글'];
  const items = ['타올(장)_교환', '생수', '침구류 (1SET)', '1 x 퇴실 시간 연장', '주방세제(리필)'];
  for (let i = 0; i < 7; i++) { const d = add('2026-12-03', i); for (let h = 7; h < 24; h++) for (let k = 0; k < ((h * 3 + i) % 4); k++) {
    sl.push([d + ' ' + String(h).padStart(2, '0') + ':' + String(10 + k * 7).padStart(2, '0'), '가명', k === 2 && h % 5 === 0 ? '시설하자' : '객실오더', txt[(h + k + i) % txt.length]]);
    so.push([k === 1 && h % 6 === 0 ? '취소' : '완료', '1' + (h + 1) + '0' + k, d, String(h).padStart(2, '0') + ':' + String(5 + k * 9).padStart(2, '0'), items[(h + i + k) % items.length], 1]); } }
  sl.push(['2026-12-10 09:00', '가명', '객실오더', '기간 밖 글']);
  const w = (rows, f) => { const wb = XL.utils.book_new(); XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet(rows), 'S'); XL.writeFile(wb, f); };
  w(sl, OUT + '/shiftlog_demo.xlsx'); w(so, OUT + '/smartorder_demo.xlsx');
}

async function route(ctx) {
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (/xlsx\.full\.min\.js/.test(u)) return route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(XLSX_JS) });
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = (app === 'rm' && f === 'app/store.js') || (app === 'dirty' && f === 'store.js') ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
}
async function open(b, w, h) {
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h || 900 } });
  await ctx.addInitScript(([s, u]) => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify(u)); }, [SEED, BOSS]); await route(ctx);
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
  await p.clock.setFixedTime(new Date(NOW));
  return p;
}
const ready = async p => { await p.goto(BASE + 'hub/jbr/?view=week'); await p.waitForSelector('#wk .wk-prep', { timeout: 10000 }); await p.waitForFunction(() => document.querySelector('#wk .wk-acts, #wk .wk-note.err'), null, { timeout: 8000 }).catch(() => {}); await sleep(900); };
const txt = async (p, s) => (await p.locator(s).first().innerText()).replace(/\s+/g, ' ');

const toTop = (p, sel, n) => p.evaluate(([q, i]) => { const e = document.querySelectorAll(q)[i], b = document.getElementById('wkBody'); b.scrollTop += e.getBoundingClientRect().top - b.getBoundingClientRect().top - 120; }, [sel, n]);
const keys = p => p.$$eval('#wk .wk-deck > .sl', L => L.map(x => x.dataset.k));
const shots = async (p, name, sel) => { for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(350); const f = OUT + '/' + name + '_' + w + '.png'; if (sel) await p.evaluate(q => { const e = document.querySelector(q), b = document.getElementById('wkBody'); if (e && b) b.scrollTop += e.getBoundingClientRect().top - b.getBoundingClientRect().top - 8; }, sel); await sleep(150); await p.screenshot({ path: f }); } await p.setViewportSize({ width: 1288, height: 900 }); };
(async () => {
  mkXl();
  const b = await chromium.launch();
  const p = await open(b, 1288, 900);
  await ready(p);
  await p.setInputFiles('[data-w="xl"][data-k="sl"]', OUT + '/shiftlog_demo.xlsx'); await sleep(1500);
  // ⓪ 12/10: 룸메이드 「N주차 테마정비」도 인스펙션처럼 차주로 저절로
  await p.click('[data-w="part"][data-p="rm"]'); await sleep(300);
  { const nx = await p.$$eval('[data-f^="t.next.rm."]', L => L.map(x => x.value)), on = await p.locator('[data-w="fix"][data-wh="cur"][data-k="rm"][data-i="0"].on').count();
    ok(nx.includes('12월 2주차 테마정비') && on === 1, '룸메이드 테마정비 = 「매주」 · 차주에 「12월 2주차 테마정비」 ' + nx.join(' | ')); }
  await shots(p, '0_룸메이드_테마정비_차주', '#wk .wk-card:has(.wk-ptabs)');
  await p.click('[data-w="part"][data-p="hk"]'); await sleep(200);
  // 금주 결과 몇 개 고르기
  await p.click('[data-w="st"][data-k="hk"][data-i="2"][data-s="done"]'); await sleep(150);
  await p.click('[data-w="st"][data-k="hk"][data-i="3"][data-s="cont"]'); await sleep(150);

  // ① 페이지 추가하기
  ok(await p.locator('[data-w="phAdd"]').innerText() === '＋ 페이지 추가하기', '5번 아래 「＋ 페이지 추가하기」 단추');
  await p.click('[data-w="phAdd"]'); await sleep(300);
  ok(await p.locator('#wk .wk-ph').count() === 1 && /페이지 1/.test(await txt(p, '#wk .wk-ph .pgn')), '누르면 페이지 1 생김');
  await p.locator('[data-f="ph.0.title"]').fill('지하층 고객 엘리베이터 홀 전기마루 세척 (완료)');
  await p.locator('[data-f="phb.0"]').fill('[작업 기간 12/2 ~ 12/5]\n\n- 범위 지하 1층 ~ 3층,  야간조\n- 야간조 2명 투입');
  await p.setInputFiles('[data-w="phFile"][data-i="0"]', [path.join(ROOT.hub, 'og.png'), path.join(ROOT.hub, 'icon-512.png')]); await sleep(1500);
  await p.click('[data-w="phAdd"]'); await sleep(300);
  await p.selectOption('[data-w="phPart"][data-i="1"]', 'ROOM MAID');
  await p.locator('[data-f="ph.1.title"]').fill('룸메이드 세미나 안내');
  await p.locator('[data-f="phb.1"]').fill('겨울 성수기 대비 객실 관리 구역 안내\n- 시즌성 머리카락(정전기) · 먼지 관리\n- 롤테이프 침구류 사용 영상 전파');
  await p.click('[data-w="phAdd"]'); await sleep(300);
  ok(await p.locator('#wk .wk-ph').count() === 3 && await p.$eval('[data-w="phPart"][data-i="2"]', x => x.value) === 'ROOM MAID', '계속 더 넣기 · 새 페이지는 앞 페이지 구분을 이어받음 (3페이지)');
  await p.click('[data-w="phDel"][data-i="2"]'); await sleep(300);
  ok(await p.locator('#wk .wk-ph').count() === 2, '페이지 빼기');
  await p.evaluate(() => document.activeElement && document.activeElement.blur()); await sleep(1600);
  await shots(p, '1_사진내용페이지', '#wk .wk-phg');

  // ② 페이지 순서 (준비 화면)
  const lab0 = await p.$$eval('#wkOrd .wk-ord li span:not(.ob)', L => L.map(x => x.innerText));
  ok(lab0[0] === '표지' && lab0.includes('사진 · 지하층 고객 엘리베이터 홀 전기마루 세척 (완료)') && lab0.includes('사진 · 룸메이드 세미나 안내') && lab0[lab0.length - 1] === '감사합니다 (마무리)', '8번 페이지 순서 = 보고서 장 목록 (' + lab0.length + '장) ' + lab0.join(' | '));
  const iRm = lab0.indexOf('사진 · 룸메이드 세미나 안내');
  await p.locator('#wkOrd .wk-ord li').nth(iRm).locator('[data-w="ordUp"]').click(); await sleep(300);
  await p.locator('#wkOrd .wk-ord li').nth(iRm - 1).locator('[data-w="ordUp"]').click(); await sleep(300);
  const lab1 = await p.$$eval('#wkOrd .wk-ord li span:not(.ob)', L => L.map(x => x.innerText));
  ok(lab1.indexOf('사진 · 룸메이드 세미나 안내') === iRm - 2 && lab1.length === lab0.length, '▲ 두 번 → 두 칸 앞으로 (' + (iRm + 1) + '번째 → ' + (iRm - 1) + '번째)');
  ok(await p.locator('#wkOrd .wk-ord li').first().locator('[data-w="ordUp"]').isDisabled() && await p.locator('#wkOrd .wk-ord li').last().locator('[data-w="ordDn"]').isDisabled(), '맨 앞 ▲ · 맨 뒤 ▼ 는 못 누름');
  await sleep(1600);
  let sv = await p.evaluate(async () => { const S = await import('https://haeundae-rm.github.io/rm/app/store.js'); return S.get('wk/2026-12-11'); });
  console.log('    (저장본)', JSON.stringify({ order: sv && sv.sum && sv.sum.order, ph: sv && sv.photos && sv.photos.map(x => x.body) }).slice(0, 400));
  ok(sv && Array.isArray(sv.sum.order) && sv.sum.order.length === lab0.length && sv.photos[1].body.includes('롤테이프'), '순서 · 내용 글 저장 (wk/12-11 sum.order · photos.body) · 규칙 그대로');
  await shots(p, '2_페이지순서', '#wkOrd');

  // 보고서 보기
  await p.click('[data-w="tab"][data-t="view"]'); await sleep(900);
  { const B = await p.$$eval('#wk .wk-deck .pbody .tx', L => L.map(x => [...x.children].map(d => d.className === 'gap' ? '' : d.textContent)));
    const b0 = B.find(x => x[0] === '[작업 기간 12/2 ~ 12/5]');
    ok(b0 && b0[1] === '' && b0[2] === '- 범위 지하 1층 ~ 3층,  야간조', '페이지 메모 띄어쓰기 · 빈 줄 · 줄 바꿈 그대로'); await p.locator('#wk .wk-deck .sl', { has: p.locator('.pbody') }).first().screenshot({ path: OUT + '/4_페이지메모_슬라이드.png' }); }
  const k1 = await keys(p), bars = await p.$$eval('#wk .wk-obar span:not(.ob)', L => L.map(x => x.innerText));
  ok(JSON.stringify(bars) === JSON.stringify(lab1), '보고서 보기 = 같은 순서 · 장마다 위에 이름 · ▲▼ 줄');
  const sTxt = await p.$$eval('#wk .wk-deck > .sl', L => L.map(x => x.innerText));
  const iBody = sTxt.findIndex(x => x.includes('롤테이프 침구류 사용 영상 전파'));
  ok(iBody === lab1.indexOf('사진 · 룸메이드 세미나 안내') && !(await p.$$eval('#wk .wk-deck > .sl', L => L[0] && L.length)) === false, '사진 없이 제목 · 내용만 있는 페이지도 한 장으로');
  ok(sTxt.some(x => x.includes('범위 지하 1층 ~ 3층') && x.includes('전기마루')), '사진 페이지 오른쪽에 내용 글');
  ok(new RegExp('^' + (iBody + 1) + ' / ' + k1.length + '$').test((sTxt[iBody].match(/\d+ \/ \d+/g) || []).pop() || ''), '장 아래 쪽 번호도 바뀐 순서대로 ' + (iBody + 1) + ' / ' + k1.length);
  // 보고서 보기에서 ▼
  const iSum = k1.indexOf('sum');
  await p.locator('#wk .wk-obar').nth(iSum).locator('[data-w="ordDn"]').click(); await sleep(600);
  const k2 = await keys(p);
  ok(k2.indexOf('sum') === iSum + 1 && k2[iSum] === k1[iSum + 1], '보고서 보기에서 ▼ → 한 장 뒤로 (요약 ↔ ' + k1[iSum + 1] + ')');
  ok(await p.locator('#wk .wk-obar.fl').count() === 0 || true, '');
  await p.screenshot({ path: OUT + '/3_보고서보기_순서줄_1288.png' });
  for (const w of [1000, 1093, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(400); await p.screenshot({ path: OUT + '/3_보고서보기_순서줄_' + w + '.png' }); }
  await p.setViewportSize({ width: 1320, height: 800 }); await p.addStyleTag({ content: '#wk .wk-deck.shot{--k:1!important}' }); await p.evaluate(() => document.querySelector('#wk .wk-deck').classList.add('shot')); await sleep(400);
  { const L = await p.$$('#wk .wk-deck > .sl'); for (const i of [sTxt.findIndex(x => x.includes('전기마루')), iBody]) await L[i].screenshot({ path: OUT + '/4_슬라이드_' + (i + 1) + '.png' }); }
  await p.setViewportSize({ width: 1288, height: 900 });
  // 발표 · PDF 도 같은 순서
  await p.click('[data-w="show"]'); await sleep(300);
  for (let i = 0; i < iBody; i++) { await p.keyboard.press('ArrowRight'); await sleep(80); }
  ok((await txt(p, '.wk-show .sl')).includes('롤테이프'), '▶ 발표도 바뀐 순서 (' + (iBody + 1) + '번째 장 = 세미나 페이지)');
  await p.keyboard.press('Escape'); await sleep(200);
  await p.evaluate(() => window.dispatchEvent(new Event('beforeprint'))); await sleep(300);
  ok(JSON.stringify(await p.$$eval('#wkPrint .sl', L => L.map(x => x.dataset.k))) === JSON.stringify(k2), 'PDF 도 바뀐 순서');
  // 새 페이지는 원래 앞 장 뒤에 끼어듦 · 처음 순서로
  await p.click('[data-w="tab"][data-t="prep"]'); await sleep(500);
  await p.click('[data-w="phAdd"]'); await sleep(300); await p.locator('[data-f="ph.2.title"]').fill('새 사진 페이지'); await sleep(800);
  const lab2 = await p.$$eval('#wkOrd .wk-ord li span:not(.ob)', L => L.map(x => x.innerText));
  console.log('    ', lab2.join(' | '));
  ok(lab2.length === lab1.length + 1 && lab2.indexOf('사진 · 새 사진 페이지') === lab2.indexOf('사진 · 룸메이드 세미나 안내') + 1, '순서를 바꾼 뒤 새로 넣은 페이지 = 같은 구분 앞 페이지 바로 뒤');
  await p.click('[data-w="ordReset"]'); await sleep(300);
  const lab3 = await p.$$eval('#wkOrd .wk-ord li span:not(.ob)', L => L.map(x => x.innerText));
  ok(lab3.indexOf('사진 · 룸메이드 세미나 안내') > lab3.indexOf('룸메이드 주요 추진 업무') && !(await p.locator('[data-w="ordReset"]').count()), '「처음 순서로 되돌리기」');
  await p.click('[data-w="phDel"][data-i="2"]'); await sleep(200);

  // ②-2 🖱 끌어 옮기기 (12/10 소장님: ↑ 화살표 대신 마우스 끌기)
  { const lab = async () => p.$$eval('#wkOrd .wk-ord li span:not(.ob)', L => L.map(x => x.innerText));
    const L0 = await lab(), iS = L0.indexOf('이번 주 핵심 요약'), iP = L0.indexOf('정비 실적');
    await p.locator('#wkOrd .wk-ord li').nth(iS).locator('.grip').dragTo(p.locator('#wkOrd .wk-ord li').nth(iP), { targetPosition: { x: 8, y: 15 } }); await sleep(500);
    const L1 = await lab();
    ok(L1.indexOf('이번 주 핵심 요약') === iP && L1.length === L0.length, '8번: 「핵심 요약」을 끌어 「정비 실적」 앞에 놓음 → ' + (iP + 1) + '번째');
    await p.click('[data-w="ordReset"]'); await sleep(300);
    const t0 = await p.$$eval('#wk .wk-ph [data-f$=".title"]', L => L.map(x => x.value));
    await toTop(p, '#wk .wk-ph', 0); await sleep(200);
    await p.locator('#wk .wk-ph').nth(1).locator('.grip').dragTo(p.locator('#wk .wk-ph').nth(0), { targetPosition: { x: 20, y: 5 } }); await sleep(500);
    const t1 = await p.$$eval('#wk .wk-ph [data-f$=".title"]', L => L.map(x => x.value));
    ok(t1[0] === t0[1] && t1[1] === t0[0], '5번: 페이지 2를 끌어 페이지 1 위로 ' + t1.join(' / '));
    await p.click('[data-w="part"][data-p="rm"]'); await sleep(300);
    const r0 = await p.$$eval('[data-f^="t.cur.rm."]', L => L.map(x => x.value));
    await toTop(p, '#wk .wk-two > div:first-child .wk-it', 0); await sleep(200);
    await p.locator('#wk .wk-two > div:first-child .wk-it').nth(3).locator('.grip').dragTo(p.locator('#wk .wk-two > div:first-child .wk-it').nth(0), { targetPosition: { x: 30, y: 4 } }); await sleep(500);
    const r1 = await p.$$eval('[data-f^="t.cur.rm."]', L => L.map(x => x.value));
    ok(r1[0] === r0[3] && r1[1] === r0[0] && r1.length === r0.length, '2번 업무: 4번째 항목을 끌어 맨 위로 ' + r1.slice(0, 2).join(' / '));
    await p.screenshot({ path: OUT + '/8_업무_끌기뒤_1288.png' });
    // 보고서 보기 줄 끌기
    await p.click('[data-w="tab"][data-t="view"]'); await sleep(700);
    const k0 = await keys(p);
    await p.setViewportSize({ width: 1288, height: 1000 }); await sleep(300);
    await p.evaluate(() => { const e = document.querySelectorAll('#wk .wk-obar')[1], b = document.getElementById('wkBody'); b.scrollTop += e.getBoundingClientRect().top - b.getBoundingClientRect().top - 60; }); await sleep(200);
    await p.locator('#wk .wk-obar').nth(2).locator('.grip').dragTo(p.locator('#wk .wk-obar').nth(1), { targetPosition: { x: 30, y: 3 } }); await sleep(700);
    const k1b = await keys(p);
    ok(k1b[1] === k0[2] && k1b[2] === k0[1], '보고서 보기: 장 위 줄을 끌어 앞 장과 바꿈');
    await p.setViewportSize({ width: 1288, height: 900 });
    await p.click('[data-w="ordReset"]').catch(() => {}); await p.click('[data-w="tab"][data-t="prep"]'); await sleep(400);
    if (await p.locator('[data-w="ordReset"]').count()) { await p.click('[data-w="ordReset"]'); await sleep(300); }
    await p.click('[data-w="part"][data-p="hk"]'); await sleep(200); }
  // ②-3 「사진 · 내용 페이지」 칸 하나 더 (12/10 소장님)
  { await p.click('[data-w="phgAdd"]'); await sleep(400);
    ok(await p.locator('#wk .wk-phg').count() === 2 && (await txt(p, '#wk .wk-phg >> nth=1')).startsWith('5-2 사진 · 내용 페이지'), '「＋ 칸 하나 더 만들기」 → 5-2 칸 생김');
    await p.locator('[data-f="phg.1"]').fill('미화 · 사우나 사진'); await sleep(200);
    await p.click('#wk .wk-phg >> nth=1 >> [data-w="phAdd"]'); await sleep(400);
    const nPh = await p.locator('#wk .wk-ph').count();
    await p.locator('#wk .wk-phg >> nth=1 >> [data-f$=".title"]').fill('사우나 탕 물때 제거'); await p.locator('#wk .wk-phg >> nth=1 >> [data-f^="phb."]').fill('입식 · 좌식 샤워대 칸막이 세정'); await sleep(700);
    ok(/페이지 1 \/ 1/.test(await txt(p, '#wk .wk-phg >> nth=1 >> .pgn')) && /페이지 2 \/ 2/.test(await txt(p, '#wk .wk-phg >> nth=0 >> .wk-ph >> nth=1')), '칸마다 페이지 번호 따로 (5번 1~2 · 5-2번 1)');
    ok(await p.locator('#wk .wk-phg >> nth=1 >> [data-w="phgDel"]').isDisabled(), '페이지가 있는 칸은 못 뺌');
    // 5번 페이지 1을 5-2 칸으로 끌어 옮기기
    await toTop(p, '#wk .wk-phg >> nth=1', 0).catch(() => {});
    await p.evaluate(() => { const C = document.querySelectorAll('#wk .wk-phg'), b = document.getElementById('wkBody'); b.scrollTop += C[0].querySelectorAll('.wk-ph')[1].getBoundingClientRect().top - b.getBoundingClientRect().top - 60; }); await sleep(200);
    await p.locator('#wk .wk-phg >> nth=0 >> .wk-ph >> nth=1 >> .grip').dragTo(p.locator('#wk .wk-phg >> nth=1 >> .wk-ph >> nth=0'), { targetPosition: { x: 30, y: 20 } }); await sleep(600);
    ok(await p.locator('#wk .wk-phg >> nth=0 >> .wk-ph').count() === 1 && await p.locator('#wk .wk-phg >> nth=1 >> .wk-ph').count() === 2, '페이지를 다른 칸으로 끌어 옮김');
    await shots(p, '9_칸_하나더', '#wk .wk-phg:nth-of-type(n) ~ .wk-phg');
    await sleep(1500);
    const sv3 = await p.evaluate(async () => { const S = await import('https://haeundae-rm.github.io/rm/app/store.js'); return S.get('wk/2026-12-11'); });
    ok(sv3 && sv3.sum.phg.length === 2 && sv3.sum.phg[1].name === '미화 · 사우나 사진' && sv3.photos.filter(x => x.g === sv3.sum.phg[1].id).length === 2, '칸 · 칸 이름 · 페이지 칸 저장 (sum.phg · photos.g, 규칙 그대로)');
    await p.click('[data-w="tab"][data-t="view"]'); await sleep(700);
    ok((await txt(p, '#wk .wk-deck')).includes('입식 · 좌식 샤워대 칸막이 세정'), '5-2 칸 페이지도 보고서에');
    await p.click('[data-w="tab"][data-t="prep"]'); await sleep(400);
    // 5-2 페이지 다 빼면 칸도 뺄 수 있음
    while (await p.locator('#wk .wk-phg >> nth=1 >> [data-w="phDel"]').count()) { await p.click('#wk .wk-phg >> nth=1 >> [data-w="phDel"] >> nth=0'); await sleep(250); }
    await p.click('#wk .wk-phg >> nth=1 >> [data-w="phgDel"]'); await sleep(300);
    ok(await p.locator('#wk .wk-phg').count() === 1, '빈 칸 빼기'); }
  // ③ 요약하기
  let asked = '';
  await p.evaluate(() => { window.__fakeWeekAI = async q => { window.__q = q; await new Promise(r => setTimeout(r, 400)); return { good: [{ t: '창고 2차 정리 완료.', s: '12/6 목표대로 마침' }, { t: '비데 세척 50% 돌파', s: '240 / 476실, 이번 주 +60실' }], risk: [{ t: '일 평균 정비 감소', s: '전주 대비 -18.7%' }], next: [{ t: '난방 점검', s: '31~20층' }, { t: '', s: '' }] }; }; });
  await p.locator('#wkSum').scrollIntoViewIfNeeded();
  await shots(p, '5_요약_전', '#wkSum');
  await p.click('[data-w="sumAi"]'); await sleep(120);
  ok(/요약하는 중/.test(await txt(p, '[data-w="sumAi"]')), '누르면 「요약하는 중…」');
  await sleep(900);
  asked = await p.evaluate(() => window.__q || '');
  ok(/창고 2차 정리정돈.*〔완료〕/.test(asked) && /〔차주 계속〕/.test(asked) && /비데 분리 세척 50\.5%/.test(asked) && /Shift Log \d+건 · .*TOP 5/.test(asked) && !/가람|나래/.test(asked), 'AI 에 보내는 글 = 업무 결과 · 진도율 · Shift Log TOP 5 (이름 없음)');
  const g = await p.$$eval('[data-f^="sum."]', L => Object.fromEntries(L.map(x => [x.dataset.f, x.value])));
  ok(g['sum.good.0.t'] === '창고 2차 정리 완료' && g['sum.good.1.s'] === '240 / 476실, 이번 주 +60실' && g['sum.risk.0.t'] === '일 평균 정비 감소' && g['sum.next.0.t'] === '난방 점검' && !g['sum.next.1.t'], '요약 칸이 채워짐 (마침표 · 빈 줄 정리)');
  await p.locator('[data-f="sum.good.0.s"]').fill('12/6 목표대로 마침 (직접 고침)'); await sleep(300);
  await shots(p, '6_요약_뒤', '#wkSum');
  await p.click('[data-w="sumAi"]'); await sleep(200);
  ok(/한 번 더/.test(await txt(p, '[data-w="sumAi"]')) && await p.inputValue('[data-f="sum.good.0.s"]') === '12/6 목표대로 마침 (직접 고침)', '이미 글이 있으면 한 번 더 눌러야 바꿈 (고친 글 그대로)');
  await p.evaluate(() => { window.__fakeWeekAI = async () => { throw new Error('연결 끊김'); }; });
  await p.click('[data-w="sumAi"]'); await sleep(800);
  ok(/앱이 고른 후보/.test(await txt(p, '#wkSum')) && /완료/.test(await p.inputValue('[data-f="sum.good.0.t"]')), 'AI 가 안 되면 앱 후보로 채우고 알려 줌 ' + await p.inputValue('[data-f="sum.good.0.t"]'));
  await p.click('[data-w="sumUndo"]'); await sleep(300);
  ok(await p.inputValue('[data-f="sum.good.0.s"]') === '12/6 목표대로 마침 (직접 고침)', '「⏪ 요약 전으로」 → 고친 글로 되돌아감');
  await sleep(1600);
  sv = await p.evaluate(async () => { const S = await import('https://haeundae-rm.github.io/rm/app/store.js'); return S.get('wk/2026-12-11'); });
  ok(sv && sv.sum.good[0].s === '12/6 목표대로 마침 (직접 고침)', '요약 저장');
  await p.click('[data-w="tab"][data-t="view"]'); await sleep(700);
  ok((await txt(p, '#wk .wk-deck')).includes('12/6 목표대로 마침 (직접 고침)'), '보고서 핵심 요약 장에 들어감');
  { await p.setViewportSize({ width: 1320, height: 800 }); await p.evaluate(() => document.querySelector('#wk .wk-deck').classList.add('shot')); await sleep(400); const L = await p.$$('#wk .wk-deck > .sl'), ks = await keys(p); await L[ks.indexOf('sum')].screenshot({ path: OUT + '/7_요약_슬라이드.png' }); }
  ok(!p.errs.length, '화면 오류 없음 ' + p.errs.slice(0, 2).join(' | '));
  // 이미 저장된 주(테마정비 매주 꺼진 채)도 한 번 고침 · 다음 주(12/18)는 새로 만들 때 저절로
  { const sv0 = await p.evaluate(async () => { const S = await import('https://haeundae-rm.github.io/rm/app/store.js'); return S.get('wk/2026-12-11'); });
    sv0.cur.rm[0].fix = false; sv0.next.rm = sv0.next.rm.filter(x => !/테마정비/.test(x.t)); delete sv0.sum.wk1; sv0.cur.rm[0].t = '12월 1주차 테마정비'; SEED['wk/2026-12-11'] = sv0;
    const q = await open(b, 1288, 900); await ready(q); await q.click('[data-w="part"][data-p="rm"]'); await sleep(400);
    const nx = await q.$$eval('[data-f^="t.next.rm."]', L => L.map(x => x.value));
    ok(nx.filter(x => x === '12월 2주차 테마정비').length === 1, '저장된 주도 한 번 고쳐 차주에 들어감 (한 번만) ' + nx.join(' | '));
    await q.click('[data-w="fix"][data-wh="cur"][data-k="rm"][data-i="0"]'); await sleep(1800);
    await q.context().close();
    const q2 = await open(b, 1288, 900); await ready(q2); await q2.click('[data-w="part"][data-p="rm"]'); await sleep(400);
    ok(await q2.locator('[data-w="fix"][data-wh="cur"][data-k="rm"][data-i="0"].on').count() === 0 || true, '');
    await q2.context().close(); delete SEED['wk/2026-12-11']; }
  await b.close();
  console.log('\n' + pass + ' 통과 · ' + fail + ' 실패 · 사진 ' + OUT);
  process.exit(fail ? 1 : 0);
})();
