// 📊 주간회의 보고 시험 (2026-12-06 소장님) — node test/week_run.js (가명)
//   시계 = 2026-12-10(목) 15시 (작성일) → 보고일 12/11(금), 금주 12/4~12/10, Shift Log 집계 12/3~12/9
//   ① 정비 실적 = 정비보고서 calc(금일 정비수 + 로얄 × 2) · 근무 = 정비 인원 · 총원 = HK 사본 (퇴사 · 교육생 뺌) · 정비보조 = 근태 출근
//   ② 숫자 칸 직접 고치기 → 노란 칸 · 평균 바뀜 · 저장 · 비우면 자동
//   ③ 첫 주 금주 = 12/4 보고의 차주 · 완료 / 차주 계속 → 차주 칸 ④ 진도율(활동판) ⑤ Shift Log · 스마트오더 엑셀(가짜) 집계
//   ⑥ 보고서 슬라이드 · 발표 · PDF(인쇄 미리) ⑦ 허브 현장관리 카드 ⑧ 1000 · 1093 · 1288 · 1440 사진 + 슬라이드 사진
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm'), dirty: process.env.DIRTY || path.resolve(__dirname, '../../dirty') };   // dirty 없으면 /tmp/dirty 에 clone
const BASE = 'https://haeundae-rm.github.io/';
const XLSX_JS = process.env.XLSX_JS || '/tmp/xl/node_modules/xlsx/dist/xlsx.full.min.js';   // npm i xlsx@0.18.5 (cdnjs 와 같은 판)
const XL = require(path.dirname(XLSX_JS) + '/../');
const OUT = process.env.OUT || '/tmp/week'; fs.mkdirSync(OUT, { recursive: true });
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
  const txt = ['1203 추이회 2 메', '1505 의슬 부착 메', '1203 수건 4장 부탁', '2201 생수 2병', '1505 에어컨 리모컨 안됨', '907 아기 욕조 요청', '1810 이불 추가', '2307 티비 리모컨 교체', '1102 넷플릭스 안나옴', '1709 휴지 요청', '3001 냄새 남', '1401 무슨 말인지 모를 글', '1503 드라이기 요청', '2102 다리미 대여', '1207 와인잔 2개 · 와인오프너', '808 온매 요청', '1106 드라이기 고장 교체'];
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
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (/Error/.test(m.text()) && /warn|error/.test(m.type())) p.errs.push(m.text().slice(0, 160)); });   // 12/10: fit() 안 오류는 console.warn 으로만 나와서 여기서 잡음
  await p.clock.setFixedTime(new Date(NOW));
  return p;
}
const ready = async p => { await p.goto(BASE + 'hub/jbr/?view=week'); await p.waitForSelector('#wk .wk-prep', { timeout: 10000 }); await p.waitForFunction(() => document.querySelector('#wk .wk-acts, #wk .wk-note.err'), null, { timeout: 8000 }).catch(() => {}); await sleep(900); };
const txt = async (p, s) => (await p.locator(s).first().innerText()).replace(/\s+/g, ' ');

(async () => {
  mkXl();
  const b = await chromium.launch();
  const p = await open(b, 1288, 1000);
  await ready(p);
  // ① 자동 숫자
  const exp = await p.evaluate(() => { const L = []; for (let i = 0; i < 7; i++) { const t = new Date('2026-12-04T00:00:00Z'); t.setUTCDate(t.getUTCDate() + i); const d = t.toISOString().slice(0, 10), c = window.JBR.calc(d); L.push({ d, n: c.fam + c.roy * 2, w: c.ppl }); } return L; });
  const cells = await p.$$eval('#wk .wk-t tbody tr:first-child td.ed input', L => L.map(x => +x.placeholder));
  ok(JSON.stringify(cells) === JSON.stringify(exp.map(x => x.n)), '정비 실적 7일 = 정비보고서 calc (금일 정비수 + 로얄 × 2) ' + cells.join(','));
  ok(exp.every(x => x.n === plan[x.d] * 9 + 2), '가명 자료 기대값과 같음 (메이드 × 9 + 로얄 1실 × 2)');
  const work = await p.$$eval('#wk .wk-t tbody tr:nth-child(3) td.ed input', L => L.map(x => +x.placeholder));
  ok(JSON.stringify(work) === JSON.stringify(exp.map(x => x.w)), '근무 = 정비 인원 ' + work.join(','));
  const tot = await p.$$eval('#wk .wk-t tbody tr:nth-child(5) td.ed input', L => L.map(x => +x.placeholder));
  ok(tot.every(v => v === MAIDS.length), '총원 = HK 사본 명단 (퇴사 · 교육생 뺌) ' + tot[0]);
  const sup = await p.$$eval('#wk .wk-t tbody tr:nth-child(6) td.ed input', L => L.map(x => x.placeholder));
  ok(sup.join(',') === Object.keys(plan).filter(d => d >= '2026-12-04').map(d => 2 + Object.keys(plan).indexOf(d) % 2).join(','), '정비보조 = 정비 지원 근태 출근 ' + sup.join(','));
  const sumN = exp.reduce((a, x) => a + x.n, 0), sumW = exp.reduce((a, x) => a + x.w, 0);
  const kpi = await txt(p, '#wk .wk-kpi');
  ok(kpi.includes((Math.round(sumN / 7 * 10) / 10).toFixed(1)) && kpi.includes((Math.round(sumN / sumW * 100) / 100).toFixed(2)), '일 평균 · 인당 평균 (주간 합 ÷ 근무 합) ' + kpi.slice(0, 60));
  const ch = ((sumN - 1656) / 1656 * 100); ok(kpi.includes((ch >= 0 ? '+' : '') + ch.toFixed(1) + '%'), '전주 대비 = 12/4 보고 7일 합 1,656 기준 ' + ch.toFixed(1) + '%');
  await p.screenshot({ path: OUT + '/0_숫자_자동.png', clip: { x: 0, y: 0, width: 1288, height: 640 } });

  // ② 직접 고치기
  const inp = p.locator('#wk [data-f="ov.2026-12-05.n"]');
  await inp.click(); await inp.fill('300'); await sleep(300);
  ok(await p.locator('#wk td.ed.ov [data-f="ov.2026-12-05.n"]').count() === 1, '고친 칸 = 노란색');
  const kpi2 = await txt(p, '#wk .wk-kpi'); const sumN2 = sumN - exp[1].n + 300;
  ok(kpi2.includes((Math.round(sumN2 / 7 * 10) / 10).toFixed(1)), '고친 숫자로 평균 다시 셈 ' + (sumN2 / 7).toFixed(1));
  await sleep(1600);
  const saved = await p.evaluate(() => window.__store && window.__store['wk/2026-12-11']);
  const sv = await p.evaluate(async () => { const S = await import('https://haeundae-rm.github.io/rm/app/store.js'); return S.get('wk/2026-12-11'); });
  ok(sv && sv.ov && sv.ov['2026-12-05'] && sv.ov['2026-12-05'].n === 300, '고친 숫자 저장 (wk/12-11 ov) · 규칙 v38 통과');
  ok(sv && sv.fin && sv.fin.n === sumN2, '다음 주 「전주 대비」 분모(fin)도 고친 숫자로 ' + (sv && sv.fin && sv.fin.n));
  await p.screenshot({ path: OUT + '/1_숫자_고침.png', clip: { x: 0, y: 0, width: 1288, height: 640 } });
  await inp.fill(''); await sleep(300);
  ok(await p.locator('#wk td.ed.ov').count() === 0 && (await txt(p, '#wk .wk-kpi')).includes((Math.round(sumN / 7 * 10) / 10).toFixed(1)), '비우면 다시 자동');

  // ③ 업무 이월
  const curT = await p.$$eval('#wk .wk-two > div:first-child [data-f^="t.cur.hk."]', L => L.map(x => x.value));
  ok(curT.length === 8 && curT[0] === '' && (await p.inputValue('[data-f="tp.cur.hk.0"]')) === '공통 업무' && curT.includes('뮤직룸 갈색 소파 클리닝·코팅 (월 1회 정기 관리)'), '첫 주 금주 = 12/4 보고의 차주 전부 (HK ' + curT.length + '개)');
  const nxt0 = await p.$$eval('[data-f^="t.next.hk."]', L => L.map(x => x.value));
  ok(nxt0.length === 2 && nxt0[1].includes('12월 2주차'), '매주 항목은 차주에 저절로 · 「12월 1주차」 → 「12월 2주차」 ' + nxt0[1]);
  await p.click('[data-w="st"][data-k="hk"][data-i="2"][data-s="cont"]'); await sleep(200);
  ok((await p.$$eval('[data-f^="t.next.hk."]', L => L.map(x => x.value))).length === 3, '「차주 계속」 → 차주 칸에 들어감');
  await p.click('[data-w="st"][data-k="hk"][data-i="0"][data-s="done"]'); await sleep(200);
  await p.click('[data-w="st"][data-k="hk"][data-i="2"][data-s="cont"]'); await sleep(200);
  ok((await p.$$eval('[data-f^="t.next.hk."]', L => L.length)) === 2, '「차주 계속」 다시 누르면 빠짐');
  await p.click('[data-w="st"][data-k="hk"][data-i="2"][data-s="cont"]'); await sleep(200);
  await p.click('[data-w="add"][data-wh="next"][data-k="hk"]'); await p.keyboard.type('객실 동절기 난방 점검'); await sleep(200);
  await p.locator('[data-f="sub.next.hk.3"]').fill('31~20층 라디에이터 확인\n필터 청소'); await sleep(200);

  // ④ 진도율
  const act = await txt(p, '#wk .wk-acts');
  ok(/비데 분리 세척/.test(act) && /240 \/ 475실/.test(act) && /이번 주 \+60/.test(act), '진도율 = 활동판 (240 / 475실 · 410 엘베홀은 객실이 아니라 대상에서 빠짐 · 이번 주 +60) ' + act.slice(0, 80));

  // ⑤ 엑셀
  await p.evaluate(() => document.activeElement && document.activeElement.blur()); await sleep(1500);
  await p.setInputFiles('[data-w="xl"][data-k="sl"]', OUT + '/shiftlog_demo.xlsx'); await p.waitForFunction(() => /건/.test((document.querySelector('.wk-up') || {}).innerText || '') && /✓/.test(document.querySelector('.wk-up').innerText), null, { timeout: 8000 }).catch(() => {});
  await p.setInputFiles('[data-w="xl"][data-k="so"]', OUT + '/smartorder_demo.xlsx'); await sleep(1200);
  const up = await p.$$eval('.wk-up', L => L.map(x => x.innerText.replace(/\s+/g, ' ')));
  const t = await p.evaluate(async () => { const m = await import('https://haeundae-rm.github.io/hub/jbr/week.js'); await m.__t.slReady(); const c = await import('https://haeundae-rm.github.io/hub/jbr/shiftlog.js'); const R = await (await fetch('https://haeundae-rm.github.io/hub/jbr/shiftlog_rules.json')).json(); return c.classifyEntry(R, { text: '2307 티비 리모컨 교체', category: '객실오더' }).labels; });
  ok(/✓ \d+건/.test(up[0]) && /시설하자 \d+건 뺌/.test(up[0]), 'Shift Log 집계 ' + up[0].slice(0, 70));
  ok(/고객 \d+ · 룸메이드 \d+ · 사우나 \d+건 뺌/.test(up[0]) && /고객 요청 TOP 5/.test(up[0]) && /룸메이드 요청 TOP 5/.test(up[0]), 'Shift Log 고객 · 룸메이드 나눠 셈 (12/18 새 규칙) ' + up[0].slice(0, 120));
  ok(/✓ \d+건/.test(up[1]) && /취소 \d+건 뺌 · V\.2/.test(up[1]), '스마트오더 집계 (취소 뺌 · V.2) ' + up[1].slice(0, 70));
  ok(JSON.stringify(t) === '["TV·태블릿·전자기기"]', '「티비 리모컨」 = TV (에어컨 리모컨 아님) — report.py 와 같은 예외');
  const sv2 = await p.evaluate(async () => { await new Promise(r => setTimeout(r, 1500)); const S = await import('https://haeundae-rm.github.io/rm/app/store.js'); return S.get('wk/2026-12-11'); });
  const slS = sv2 && typeof sv2.sl === 'string' ? JSON.parse(sv2.sl) : null;
  ok(!(await p.locator('.wk-msg').count()), '저장 실패 알림 없음 ' + (await p.locator('.wk-msg').allInnerTexts()).join(' '));
  ok(slS && slS.from === '2026-12-03' && slS.to === '2026-12-09' && !sv2.sl.includes('넷플릭스'), 'Shift Log 기간 목~수 (12/3~12/9) · 원문 저장 안 함');

  // ⑥ 보고서
  await p.locator('[data-f="sum.good.0.t"]').fill('비데 세척 50% 돌파'); await p.locator('[data-f="sum.good.0.s"]').fill('240 / 476실, 이번 주 +60실'); await sleep(200);
  await p.locator('[data-f="note"]').fill('12월 1주차 룸메이드 인원은 26명입니다. 차주 입사 대기자는 2명입니다.'); await sleep(1500);
  for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(300); await p.screenshot({ path: OUT + '/준비화면_' + w + '.png', fullPage: false }); }
  // 🧺 비품 대여 → 구체 비품명 · 비품별 순위 (12/10)
  { const t = await p.locator('.wk-up').first().innerText(); ok(/룸메이드 요청 TOP 5 · 1 대여물품 회수 \d+ · 2 부착 작업/.test(t) && /고객 요청 TOP 5 · 1 비품 대여/.test(t), '고객 · 룸메이드 TOP 5 (추이회 → 대여물품 회수, 의슬 → 부착 작업) ' + t.split('\n').filter(x => /TOP 5/.test(x)).join(' / '));
    for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(200); const c = p.locator('.wk-card').filter({ hasText: 'Shift Log' }).first(); await c.scrollIntoViewIfNeeded(); await c.screenshot({ path: OUT + '/비품_준비_' + w + '.png' }); } }
  await p.setViewportSize({ width: 1288, height: 900 });
  await p.click('[data-w="tab"][data-t="view"]'); await sleep(800);
  const n = await p.locator('#wk .wk-deck .sl').count();
  ok(n >= 9, '보고서 슬라이드 ' + n + '장');
  ok(await p.locator('#wk .wk-deck .card.bd').count() === 0, '보고서 보기에 간소화 도면이 먼저 뜨지 않음 (받는 중 액자 또는 정비 지원 앱 그림) — 12/24');
  await p.waitForSelector('#wk .wk-deck .bdimg img', { timeout: 30000 }).catch(() => {});
  { const src = await p.$$eval('#wk .wk-deck .bdimg img, #wk .wk-deck .pc2 img', L => L.map(x => x.getAttribute('src').slice(0, 5))), kb = await p.evaluate(() => document.getElementById('wk').innerHTML.length / 1000 | 0);
    ok(src.length && src.every(x => x === 'blob:') && kb < 400, '그림은 짧은 주소(blob:) · 화면 글 ' + kb + 'KB (스크롤 버벅임 고침 12/24)'); }
  { const before = await p.evaluate(() => { let n = 0; const el = document.getElementById('wk'), o = new MutationObserver(() => n++); o.observe(el, { childList: true }); window.__mo = () => (o.disconnect(), n); for (let i = 0; i < 20; i++) window.WEEK.redraw(); return 1; });
    await sleep(500); const n2 = await p.evaluate(() => window.__mo());
    ok(n2 === 0, '정비보고서가 다시 그려져도 숫자가 같으면 주간회의 화면은 그대로 (20번 → ' + n2 + '번)'); }
  const bimg = await p.$$eval('#wk .wk-deck .bdimg img', L => L.map(x => [x.naturalWidth, x.naturalHeight]));
  ok(bimg.length === 1 && bimg[0][0] === 2400 && Math.abs(bimg[0][0] / bimg[0][1] - 16 / 9) < 0.02, '도면 장 = 정비 지원 앱 출력 16:9 그림 그대로 ' + JSON.stringify(bimg));
  { const z = await p.$$eval('#wk .wk-deck .zf .zin', L => L.map(x => x.style.zoom)), fm = await p.$$eval('#wk .wk-deck table.cmp', L => L.map(x => x.style.getPropertyValue('--fm')));
    ok(z.length && z.every(v => +v > 0) && fm.length && fm.every(Boolean), '보고서 맞추기(fit) 돌아감 — Shift Log 확대 ' + z.join(',') + ' · 업무 표 글자 ' + fm.join(',')); }
  { // 12/10 업무가 많아 한 장에 안 들어가면 → 아래 줄이 잘리지 않고 「(계속)」 장으로 넘어감
    const r = await p.evaluate(async () => { const SL = await import(new URL('weekslides.js', ([...document.scripts].find(x => /jbr\/[^/]*\.js/.test(x.src)) || {}).src || location.href).href).catch(e => null);
      const src = document.querySelector('#wk .wk-deck .cmpw').closest('.sl'), d = document.createElement('div'); d.className = 'wk-off'; document.getElementById('wk').appendChild(d);
      const sl = src.cloneNode(true); d.appendChild(sl); const tb = sl.querySelector('table.cmp tbody') || sl.querySelector('table.cmp'), R = [...tb.querySelectorAll('tr:not(.hd)')];
      for (let k = 0; k < 6; k++) R.forEach(x => tb.appendChild(x.cloneNode(true))); const L = tb.querySelectorAll('tr:not(.hd)'); L[L.length - 1].querySelector('td:last-child').insertAdjacentHTML('beforeend', '<div class="m">끝줄표시</div>');
      return { n0: 1, fitOk: !!(SL && SL.fit) && (SL.fit(d), true), n: d.querySelectorAll('.sl').length, cont: d.querySelectorAll('.sl.cont').length,
        allFit: [...d.querySelectorAll('.cmpw')].every(w => w.querySelector('table').offsetHeight <= w.clientHeight), last: d.textContent.includes('끝줄표시'), d: d.remove() }; });
    ok(r.fitOk && r.cont >= 1 && r.allFit && r.last, '업무 많으면 「계속」 장으로 넘김 — ' + r.n + '장, 잘린 줄 없음 '); }
  { // 12/10 화면을 연 뒤 활동판에 들어온 체크도 보고서 보기로 가면 반영 (1분 지난 뒤)
    await p.evaluate(() => { window.__actsT = Date.now; Date.now = () => window.__actsT() + 120000;
      const D = window.__seed, R = (window.JBR.data() || {}).rooms || []; R.slice(240, 270).forEach(r => { D['acts/A1/marks/' + r] = { s: '완료', at: Date.parse('2026-12-09T10:00:00+09:00') }; }); });
    await p.click('[data-w="tab"][data-t="prep"]'); await sleep(200); await p.click('[data-w="tab"][data-t="view"]'); await sleep(800);
    await p.evaluate(() => { Date.now = window.__actsT; }); await p.click('[data-w="tab"][data-t="prep"]'); await sleep(300); const t = await txt(p, '#wk .wk-acts');
    ok(/270 \/ 475/.test(t), '보고서 보기로 다시 오면 활동판 새 체크 반영 (270 / 475실)'); await p.click('[data-w="tab"][data-t="view"]'); await sleep(800);
    // 12/11 도면 그림(정비 지원 앱 출력)이 옛 기록(240실)으로 그려지면 → 그림 대신 작성 창 숫자(270실) 도면
    await p.waitForFunction(() => { const d = document.querySelector('#wk .wk-deck'); return d && [...d.querySelectorAll('.sl')].some(x => /비데 분리 세척/.test(x.innerText) && x.querySelector('.card.bd')); }, null, { timeout: 20000 }).catch(() => {});
    const bd = await p.evaluate(() => { const L = [...document.querySelectorAll('#wk .wk-deck .sl')].filter(x => x.querySelector('.bd')); return L.map(x => ({ img: !!x.querySelector('.bdimg img'), t: x.innerText })); });
    ok(bd.length === 1 && !bd[0].img && /270/.test(bd[0].t) && !/(^|\D)240(\D|$)/.test(bd[0].t.split('대상')[1] || ''), '도면 장: 옛 숫자 그림 대신 작성 창과 같은 270실 — ' + JSON.stringify(bd.map(x => x.img)));
    for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(300);
      await p.evaluate(() => { const x = [...document.querySelectorAll('#wk .wk-deck .sl')].find(x => x.querySelector('.card.bd')); x && x.scrollIntoView({ block: 'center' }); }); await sleep(200);
      await p.screenshot({ path: OUT + '/도면_보고서보기_' + w + '.png' }); }
    await p.setViewportSize({ width: 1440, height: 900 }); }
  const titles = await p.$$eval('#wk .wk-deck .sl', L => L.map(x => x.innerText));
  const iSum = titles.findIndex(x => x.includes('이번 주 핵심 요약')), iSl = titles.findIndex(x => /Shift Log/.test(x));
  ok(iSum > 0 && iSum > iSl, '핵심 요약은 뒤쪽 (소장님 12/6) ' + iSum + ' > ' + iSl);
  ok(titles.some(x => /Shift Log 고객 요청 시간대별 분석/.test(x)) && titles.some(x => /Shift Log 룸메이드 요청 시간대별 분석/.test(x)) && !titles.some(x => /Shift Log 시간대별 접수 현황/.test(x)), 'Shift Log 두 장(고객 · 룸메이드), 통합 장 없음');
  ok((await txt(p, '#wk .wk-deck')).includes('객실 동절기 난방 점검'), '새 차주 항목이 보고서 표에');
  // 슬라이드 사진 (1280×720 원래 크기)
  await p.setViewportSize({ width: 1320, height: 800 }); await p.addStyleTag({ content: '#wk .wk-deck.shot{--k:1!important}' }); await p.evaluate(() => document.querySelector('#wk .wk-deck').classList.add('shot')); await sleep(400);
  { const L = await p.$$('#wk .wk-deck .sl'); for (let i = 0; i < L.length; i++) await L[i].screenshot({ path: OUT + '/보고서_' + String(i + 1).padStart(2, '0') + '.png' }); }
  await p.setViewportSize({ width: 1288, height: 900 });
  // 발표
  await p.click('[data-w="show"]'); await sleep(400);
  ok(await p.locator('.wk-show .sl').count() === 1, '▶ 발표 = 한 장씩 꽉 차게');
  await p.keyboard.press('ArrowRight'); await sleep(200);
  ok(/2 \//.test(await txt(p, '.wk-show .hint')), '→ 다음 장');
  await p.keyboard.press('Escape'); await sleep(200);
  ok(await p.locator('.wk-show').count() === 0, 'Esc 닫기');
  // PDF (인쇄 미리)
  await p.emulateMedia({ media: 'print' }); await p.evaluate(() => window.dispatchEvent(new Event('beforeprint'))); await sleep(400);
  ok(await p.locator('#wkPrint .sl').count() === n, 'PDF 인쇄 영역 = 슬라이드 ' + n + '장');
  const pdf = await p.pdf({ path: OUT + '/주간회의_가명.pdf', preferCSSPageSize: true, printBackground: true });
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  ok(pdf.length > 20000 && pages === n, 'PDF 만들어짐 ' + Math.round(pdf.length / 1024) + 'KB · ' + pages + '쪽 = 슬라이드 수 (빈 쪽 없음)');
  await p.emulateMedia({ media: 'screen' });
  ok(!p.errs.length, '화면 오류 없음 ' + p.errs.slice(0, 2).join(' | '));

  // ⑥-2 12/6 지적: 이미 저장된 12/11 문서(빠진 줄 있는 옛 첫 주)에 빠진 항목 · 줄만 채움, 지운 건 다시 안 넣음
  SEED['wk/2026-12-11'] = { F: '2026-12-11', cur: { hk: [], rm: [], pa: [{ id: 'x1', t: '업무사항', sub: ['배수로 정비', '비상계단 및 상부 창틀 방충망 정비'], fix: false, st: 'done', memo: '' }], sn: [] }, next: { hk: [], rm: [], pa: [], sn: [] }, note: '메모', sum: { good: [{ t: '가', s: '' }], risk: [], next: [] }, sl: null, so: null, photos: [], actOff: [], boardOff: [] };
  { const q = await open(b, 1288, 900); await ready(q); await q.click('[data-w="part"][data-p="pa"]'); await sleep(1200);
    const sub = await q.locator('[data-f="sub.cur.pa.0"]').inputValue();
    ok(sub.split('\n').length === 6 && /3층 채광창 유리 세정/.test(sub) && (await q.locator('[data-w="st"][data-k="pa"][data-i="0"].on').count()) === 1, '저장된 첫 주에 빠진 미화 줄 채움 (완료 표시 · 메모는 그대로) ' + sub.split('\n').length + '줄');
    ok((await q.$$eval('[data-f^="t.cur.pa."]', L => L.map(x => x.value))).includes('복도 정비') && (await q.click('[data-w="part"][data-p="hk"]'), await sleep(200), await q.$$eval('[data-f^="t.cur.hk."]', L => L.length)) === 8, '빠진 항목(복도 정비 · HK 활동 등)도 채움');
    const s2 = await q.evaluate(async () => { const S = await import('https://haeundae-rm.github.io/rm/app/store.js'); await new Promise(r => setTimeout(r, 1500)); return S.get('wk/2026-12-11'); });
    ok(s2 && s2.sum.seed === 3 && s2.note === '메모' && s2.sum.good[0].t === '가', '한 번 채운 뒤 표시(seed 3) 저장 · 적어 둔 내용 그대로');
    // ⑥-3 글 점검 · Claude 검수 (12/6 소장님 선택)
    await q.locator('[data-f="t.cur.hk.1"]').fill('12월 1주차 객실 인스팩션 활동'); await q.locator('[data-f="sub.cur.hk.1"]').fill('신규 룸메이드  정비 객실 전수 인스펙션.\n몇일 안에 피드백'); await sleep(200);
    await q.click('[data-w="chk"]'); await sleep(300);
    const ck = await q.$$eval('#wkChk .wk-chk li', L => L.map(x => x.innerText.replace(/\s+/g, ' ')));
    ok(ck.some(x => /인스팩션/.test(x) && /인스펙션/.test(x)) && ck.some(x => /몇일/.test(x) && /며칠/.test(x)) && ck.some(x => /결과\(완료/.test(x)) && ck.some(x => /핵심 성과/.test(x)), '글 점검: 맞춤법 · 빈칸 · 마침표 · 결과 안 고름 · 요약 빈칸 찾음 (' + ck.length + '곳)');
    await q.screenshot({ path: OUT + '/글점검_결과.png', clip: await q.locator('#wkChk').boundingBox() });
    await q.click('[data-w="chkAll"]'); await sleep(300);
    ok(await q.locator('[data-f="t.cur.hk.1"]').inputValue() === '12월 1주차 객실 인스펙션 활동' && await q.locator('[data-f="sub.cur.hk.1"]').inputValue() === '신규 룸메이드 정비 객실 전수 인스펙션\n며칠 안에 피드백', '「모두 고치기」 → 칸 글이 고쳐짐');
    await q.click('[data-w="clCopy"]'); await sleep(400);
    const cl = await q.evaluate(async () => { try { return await navigator.clipboard.readText(); } catch (e) { return document.getElementById('wkClBack').value; } });
    ok(/#c\.hk\.1\.t 12월 1주차 객실 인스펙션 활동/.test(cl) && /숫자 · 날짜/.test(cl), '검수용 글 = #표시 줄 + 안내 (' + cl.split('\n').length + '줄)');
    await q.locator('#wkClBack').fill('여기 고친 줄이에요\n#c.hk.1.s1 며칠 안에 피드백 진행\n#c.pa.0.t 미화 업무사항\n#없는.자리 무시\n고친 이유: 표현 통일'); await q.click('[data-w="clParse"]'); await sleep(300);
    ok(await q.locator('#wkChk .wk-cl .wk-chk li').count() === 2, 'Claude 답에서 바뀔 곳 2곳만 (#표시 없는 줄 · 없는 자리는 무시)');
    await q.click('[data-w="clApply"]'); await sleep(300);
    ok(await q.locator('[data-f="sub.cur.hk.1"]').inputValue() === '신규 룸메이드 정비 객실 전수 인스펙션\n며칠 안에 피드백 진행', '「반영」 → 그 줄만 바뀜');
    await q.screenshot({ path: OUT + '/글점검.png', fullPage: false, clip: await q.locator('#wkChk').boundingBox() });
    // ⑥-4 ✨ 문장 다듬기 (12/10): AI 답 중 숫자 바뀐 줄 · 없는 자리는 버림 → 체크한 것만 반영 → 다듬기 전으로
    await q.evaluate(() => { window.__fakeWeekPolish = async p => { window.__polP = p; return { fix: [
      { k: 'c.hk.1.s0', t: '신규 룸메이드 정비 객실 전수 인스펙션 실시', why: '개조식' },
      { k: 'c.hk.1.s1', t: '며칠 내 피드백 진행', why: '어색한 말' },
      { k: 'c.hk.1.t', t: '12월 2주차 객실 인스펙션 활동', why: '숫자 바뀜(버려야 함)' },
      { k: 'x.y', t: '없는 자리', why: '' }] }; }; });
    await q.click('[data-w="polGo"]'); await sleep(600);
    const pl = await q.$$eval('#wkChk .wk-pol .wk-chk li', L => L.map(x => x.innerText.replace(/\s+/g, ' ')));
    const pp = await q.evaluate(() => window.__polP || '');
    ok(pl.length === 2 && /#c\.hk\.1\.t /.test(pp) && /「,」/.test(pp) && /숫자, 날짜/.test(pp), '✨ 문장 다듬기: 바뀔 줄 2곳 (숫자 바뀐 줄 · 없는 자리 버림), 보고서체 · 「,」 규칙 보냄');
    await q.locator('#wkChk .wk-pol [data-w="polOn"]').nth(1).uncheck(); await sleep(200);
    for (const W of [1000, 1093, 1288, 1440]) { await q.setViewportSize({ width: W, height: 900 }); await sleep(300); await q.locator('#wkChk').scrollIntoViewIfNeeded(); await q.screenshot({ path: OUT + '/문장다듬기_' + W + '.png', clip: await q.locator('#wkChk').boundingBox() }); }
    await q.click('[data-w="polApply"]'); await sleep(300);
    ok(await q.locator('[data-f="sub.cur.hk.1"]').inputValue() === '신규 룸메이드 정비 객실 전수 인스펙션 실시\n며칠 안에 피드백 진행', '체크한 줄만 반영 (뺀 줄은 그대로)');
    await q.click('[data-w="polUndo"]'); await sleep(300);
    ok(await q.locator('[data-f="sub.cur.hk.1"]').inputValue() === '신규 룸메이드 정비 객실 전수 인스펙션\n며칠 안에 피드백 진행', '⏪ 다듬기 전으로');
    // ⑥-5 핵심 요약 장 넣기 · 빼기 (12/10)
    const sumN = async () => { await q.click('[data-w="tab"][data-t="view"]'); await sleep(700); const n = await q.$$eval('#wk .wk-deck .sl', L => L.filter(x => /이번 주 핵심 요약/.test(x.innerText)).length); await q.click('[data-w="tab"][data-t="prep"]'); await sleep(400); return n; };
    const n1 = await sumN(); await q.locator('[data-w="sumInc"]').uncheck(); await sleep(300); const n2 = await sumN();
    await q.screenshot({ path: OUT + '/핵심요약_빼기.png', clip: await q.locator('#wkSum').boundingBox() });
    await q.locator('[data-w="sumInc"]').check(); await sleep(300); const n3 = await sumN();
    ok(n1 === 1 && n2 === 0 && n3 === 1, '핵심 요약 장 「보고서에 넣기」 끄면 빠지고 켜면 다시 들어감');
    await q.context().close(); delete SEED['wk/2026-12-11']; }
  // ⑦ 허브 카드
  const h = await open(b, 1288, 900);
  await h.goto(BASE + 'hub/#field'); await h.waitForSelector('#pw, .hm-tile, .hm-sec, .card', { timeout: 8000 });
  if (await h.locator('#pw').count()) { await h.fill('#pw', 'pw'); await h.click('[data-login]'); }
  await h.waitForSelector('a[href="./jbr/?view=week"]', { timeout: 8000 }).catch(() => {});
  ok(await h.locator('a[href="./jbr/?view=week"]').count() === 1, '허브 현장 관리 안에 「주간회의 보고 · 주간회의 준비 열기」');
  await h.screenshot({ path: OUT + '/허브_현장관리_카드.png', clip: { x: 0, y: 0, width: 1288, height: 760 } });
  await b.close();
  console.log('\n' + pass + ' 통과 · ' + fail + ' 실패 · 사진 ' + OUT);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });