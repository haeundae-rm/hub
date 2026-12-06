// 🧖 사우나 · 🧹 미화 근태현황 시험 (2026-11-30) — node test/handatt_run.js   (SHOT=폴더 → 화면 사진)
//   ① 셈 · 다듬기 (가짜 AI 답 → 표 · 확대 판독 합치기 · 줄 어긋난 반쪽 버림 · 종이 합계 비교 · 다시 검수 → 빨간 칸)
//   ② 허브 📊 결산 → 카드 → 미화 창 → 사진 올리기(그림으로 만든 가명 출근부) → 판독 3번(전체 + 반쪽 확대 2) → 노란 칸
//   ③ 칸 누르기 → 사진 그 부분 + 글자 고르기 → 노란 칸 풀림 · 고친 칸 파란 점 / 종이 합계 다르면 빨강
//   ④ 다시 검수 → 빨간 칸 → 고치기 → 확정 → 엑셀(시트 2장 · 노란 칸 · 합계) · 닫았다 열어도 남음(이 컴퓨터)
//   ⑤ 사우나: 출근 · 퇴근 줄 · 근무 · 휴무 셈
//   ⑥ 1000 · 1093 · 1288 · 1440px + 휴대폰에서 넘치지 않음
//   ④-2 미화 엑셀 첫 시트 = 소장님 10월 P/A 스케줄 구조 (위 · 아래 표 · 수식 · 시간표 · A4 한 장)
//   ⑦ 미화 종이 2장 (사진마다 그 줄만 확대) · 사진 빼면 위치 정리 · 사진 8장까지
// 준비: hub · rm 저장소 나란히. 이름은 모두 가명
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const SHOT = process.env.SHOT || '';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), YM = DAY.slice(0, 7);
const PREV = new Date(Date.UTC(+YM.slice(0, 4), +YM.slice(5, 7) - 2, 1)).toISOString().slice(0, 7);
const ND = new Date(Date.UTC(+PREV.slice(0, 4), +PREV.slice(5, 7), 0)).getUTCDate();

// 가명 미화 표 (13명 · 쉬는 날 규칙적으로)
const GRP = ['외부조', '외부조', '외부조', '내부조', '내부조', '내부조', '객실', '지원', '로비조', '로비조', '로비조', '로비조', '공조'];
const NAMES = ['가나다', '나다라', '다라마', '라마바', '마바사', '바사아', '사아자', '아자차', '자차카', '차카타', '카타파', '타파하', '파하가'];
const WORK = ['A', 'A', 'E', 'C', 'C', 'C', 'B1', 'A', 'A2', 'A1', 'A1', 'E', 'E1'];
function truth() {
  return NAMES.map((n, i) => {
    const v = Array.from({ length: ND }, (_, d) => ((d + i) % 7 === 0 ? '주' : (d === 2 || d === 8) ? '공' : (d === 20 + (i % 5)) ? '연' : WORK[i]));
    const c = k => v.filter(x => x === k).length;
    return { grp: GRP[i], name: n, codes: v, sums: { x: 0, 주: c('주'), 연: c('연'), 공: c('공'), 계: c('주') + c('연') + c('공') } };
  });
}
function seed() {
  return { 'meta/relay': { ok: true, at: Date.now() }, 'sup_meta/relay': { ok: true, at: Date.now() }, 'uploads/hubpin_close': { csv: '', kind: 'hubpin', salt: 'tst0', h: 'a79afebc0f318cc6bcd1bd6d3ab1acc57eefefd9cb8cda02e8f9030f757d2c92' } };
}
async function open(browser, vp, more) {
  const ctx = await browser.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', deviceScaleFactor: SHOT ? 2 : 1, acceptDownloads: true }, vp));
  await ctx.addInitScript(s => { window.__seed = s; window.__hubFast = 1; }, Object.assign(seed(), more || {}));
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.json$/.test(file) ? 'application/json' : 'application/octet-stream';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = []; p.dlg = []; p.prompts = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', d => { p.dlg.push(d.message()); if (d.type() === 'prompt') { const a = p.prompts.shift(); return a == null ? d.dismiss() : d.accept(a); } p.dlgAns === false ? d.dismiss() : d.accept(); });
  await p.goto(BASE + 'hub/');
  await p.waitForSelector('#pw'); await p.fill('#pw', 'pw'); await p.click('[data-login]');
  await p.waitForFunction(() => document.querySelector('.hb-row, .hm-tile, .hm-sec')); await sleep(400);
  await p.click('[data-go="close"]'); await sleep(300);
  for (const v of ['1234']) { await p.waitForSelector('.pn-in', { timeout: 4000 }); await p.fill('.pn-in', ''); await p.type('.pn-in', v); await sleep(300); }
  await p.waitForSelector('[data-cmenu="hand"]', { timeout: 6000 }); await p.click('[data-cmenu="hand"]');   // 12/1 결산 = 항목 목록
  await p.waitForSelector('.ha-card', { timeout: 6000 }); await sleep(200);
  return p;
}
// 가명 출근부 그림 (위쪽 가운데에 표, 칸 40px) → 파일
async function makePhoto(p, rows, file) {
  const geo = { x0: 220, y0: 140, cw: 40, rh: 46 };
  const b64 = await p.evaluate(({ rows, nd, geo }) => {
    const W = geo.x0 + nd * geo.cw + 260, H = geo.y0 + rows.length * geo.rh + 120, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.fillStyle = '#fbfbf7'; g.fillRect(0, 0, W, H); g.strokeStyle = '#333'; g.lineWidth = 1.5; g.fillStyle = '#111';
    g.font = 'bold 30px sans-serif'; g.fillText('P/A 스케줄 (가명 시험)', geo.x0, 60);
    g.font = '16px sans-serif'; for (let d = 0; d < nd; d++) g.fillText(String(d + 1), geo.x0 + d * geo.cw + 10, geo.y0 - 14);
    rows.forEach((r, i) => { const y = geo.y0 + i * geo.rh; g.font = '18px sans-serif'; g.fillText(r.grp + ' ' + r.name, 20, y + 30);
      r.codes.forEach((v, d) => { const x = geo.x0 + d * geo.cw; g.strokeRect(x, y, geo.cw, geo.rh); g.font = 'italic 22px serif'; g.fillText(v, x + 6, y + 31); });
      g.font = '18px sans-serif'; g.fillText([r.sums.x, r.sums['주'], r.sums['연'], r.sums['공'], r.sums['계']].join('  '), geo.x0 + nd * geo.cw + 20, y + 30); });
    return cv.toDataURL('image/jpeg', 0.9).split(',')[1];
  }, { rows, nd: ND, geo });
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  const W = geo.x0 + ND * geo.cw + 260, H = geo.y0 + rows.length * geo.rh + 120;
  return rows.map((r, i) => ({ a: [(geo.x0 + geo.cw / 2) / W * 1000, (geo.y0 + i * geo.rh + geo.rh / 2) / H * 1000], b: [(geo.x0 + (ND - 0.5) * geo.cw) / W * 1000, (geo.y0 + i * geo.rh + geo.rh / 2) / H * 1000] }));
}
const shot = (p, n) => SHOT ? p.screenshot({ path: path.join(SHOT, n), fullPage: false }) : null;

(async () => {
  if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ha-'));
  try {
    console.log('① 셈 · 다듬기');
    let p = await open(b, { viewport: { width: 1288, height: 900 } });
    const U = await p.evaluate(async ([ym, T]) => {
      const M = await import('/hub/handatt.js'), o = {};
      o.norm = ['a', ' A 2', '／', '/', '주휴', '연차', 'e₁', '-', ''].map(x => M.norm('mihwa', x));
      const j = { xname: '대휴', people: T.slice(0, 3).map((r, i) => Object.assign({}, r, { codes: r.codes.slice(), pts: { a: [100, 100 + i * 50], b: [900, 100 + i * 50] } })), unsure: [{ p: 1, d: 4, alt: 'A1', why: '흐림' }, { p: 9, d: 4 }, { p: 0, d: 99 }], notes: ['메모'] };
      j.people[0].codes[5] = 'A1';
      const R = M.fromAI('mihwa', ym, j);
      o.rows = R.rows.length; o.flag = Object.keys(R.flag).length; o.xname = R.xname; o.paper = R.rows[0].paper;
      const D = { rows: R.rows, flag: R.flag };
      const map = R.rows.map((r, i) => ({ pi: i, any: 1, id: r.id }));
      o.z1 = M.mergeZoom('mihwa', D, map, { rows: [{ p: 0, v: { 6: T[0].codes[5], 7: T[0].codes[6] } }], unsure: [{ p: 2, d: 3, why: '애매' }] }, [1, 16]);
      o.fixed = D.rows[0].v[5] === T[0].codes[5]; o.zf = D.flag[D.rows[0].id + '|5'] && D.flag[D.rows[0].id + '|5'].t; o.uf = !!D.flag[D.rows[2].id + '|2'];
      // 줄이 어긋난 반쪽 (다 다름) → 버림 · 표 그대로
      const bad = {}; for (let d = 17; d <= 31; d++) bad[d] = 'Z';
      const before = JSON.stringify(D.rows[1].v);
      o.z2 = M.mergeZoom('mihwa', D, map, { rows: [{ p: 1, v: bad }] }, [17, 31]); o.same = JSON.stringify(D.rows[1].v) === before;
      o.cnt = M.counts('mihwa', D.rows[0]); o.diff0 = M.sumDiff(D.rows[0]);
      D.rows[0].paper['주'] = 99; o.diff1 = M.sumDiff(D.rows[0]);
      o.rv = M.applyReview('mihwa', D, [{ p: 0, d: 1, photo: 'B', why: '사진은 B' }, { p: 0, d: 2, photo: D.rows[0].v[1] }]);
      o.st = M.stat('mihwa', D);
      const s = M.sheets('mihwa', ym, D); o.sheets = s.map(x => x.name); o.head = s[1].rows[0][0].v;
      // 사우나: 한 사람 한 줄 (퇴근 줄은 적혀 있어도 안 만듦 · 12/1)
      const sa = M.fromAI('sauna', ym, { people: [{ no: '1', name: '가가가', in: ['A', 'B', '/', 'C'], out: [] }, { no: '2', name: '나나나', in: ['', 'C'], out: ['', 'C'] }] });
      o.sa = sa.rows.map(r => r.name + r.sub); o.sac = M.counts('sauna', sa.rows[0]);
      // 확대 자리: 똑바른 표 · 옆으로 누운 표
      const bx = M.zoomBox('mihwa', [{ pts: { a: [100, 200], b: [900, 200] } }, { pts: { a: [100, 600], b: [900, 600] } }], 31, 1000, 1000, 1, 16);
      const by = M.zoomBox('mihwa', [{ pts: { a: [800, 100], b: [800, 900] } }, { pts: { a: [400, 100], b: [400, 900] } }], 31, 1000, 1000, 16, 31);
      o.bx = bx && [Math.round(bx.ang * 100) / 100, Math.round(bx.w), Math.round(bx.cx)]; o.by = by && [Math.round(by.ang * 100) / 100, Math.round(by.cy)];
      // 사진 여러 장: 줄마다 사진 번호(pic) · 이상한 번호는 0 · 사진별 묶음 (사우나 퇴근 줄은 출근 줄 따라감)
      const pj = { people: [0, 1, 2].map(i => ({ name: '가' + i, codes: ['A'], pic: [1, 0, 7][i], pts: { a: [100, 100], b: [900, 100] } })).concat([{ name: '라', codes: ['A'] }]) };
      const PR = M.fromAI('mihwa', ym, pj, 2); o.pics = PR.rows.map(r => r.pts ? r.pts.pic : '-').join('');
      o.pg = M.picGroups(PR.rows).map(g => g.pic + ':' + g.idx.join('.')).join(' ');
      const sg = M.fromAI('sauna', ym, { people: [{ name: '사', in: ['A'], out: ['A'], pic: 1, pts: { a: [1, 1], b: [900, 1] } }] }, 2);
      o.spg = M.picGroups(sg.rows).map(g => g.pic + ':' + g.idx.join('.')).join(' ');
      o.zsub = M.promptZoom('mihwa', ym, PR.rows, 1, 16, true, [1, 3]);
      return o;
    }, [PREV, truth()]);
    ok(U.norm.join(',') === 'A,A2,/,/,주,연,E1,,', '글자 다듬기: ' + U.norm.join(','));
    ok(U.rows === 3 && U.flag === 1 && U.xname === '대휴' && U.paper['주'] >= 4, 'AI 답 → 3줄 · 애매한 칸 1 (틀린 번호 · 날짜는 버림) · 대휴 이름 · 종이 합계');
    ok(U.z1 && U.fixed && U.zf === 'zoom' && U.uf, '확대 판독: 다른 칸 = 확대 값 + 노란 칸 · 확대에서 애매한 칸도 노란 칸');
    ok(U.z2 === false && U.same, '확대 반쪽이 거의 다 다르면 (줄 어긋남) 버리고 표 그대로');
    ok(U.diff0.length === 0 && U.diff1.includes('주'), '종이 합계 비교: 같으면 없음 · 주휴 다르면 「주」 (' + U.diff1.join(',') + ')');
    ok(U.rv === 1 && U.st.red === 1, '다시 검수: 사진과 다른 칸만 빨강 (같은 값은 무시)');
    ok(U.sheets.slice(1).join() === '미화 근태현황,확인 기록' && /스케줄/.test(U.sheets[0]) && /미화 근태현황/.test(U.head), '엑셀 시트: 미화 근태현황 · 확인 기록');
    ok(U.sa.join() === '가가가출근,나나나출근' && U.sac.work === 3 && U.sac.off === 1, '사우나: 한 사람 한 줄 (퇴근 줄 없음) · 근무 3 · 휴무 1');
    ok(U.pics === '100-' && U.pg === '-1:3 0:1.2 1:0' && U.spg === '1:0', '사진 여러 장: 줄마다 사진 번호 · 없는 번호는 1번 사진 · 사진별 묶음 (' + U.pics + ' / ' + U.pg + ' / 사우나 ' + U.spg + ')');
    ok(/\n1\. 가1\n3\. 라\n/.test(U.zsub) && !/0\. 가0/.test(U.zsub), '확대 판독 질문엔 그 사진의 줄만 (번호는 전체 표 그대로)');
    ok(U.bx && U.bx[0] === 0 && U.by && Math.abs(U.by[0] - 1.57) < 0.02 && U.by[1] > 500, '확대 자리: 똑바른 표 · 옆으로 누운 표 (각도 ' + (U.by && U.by[0]) + ')');

    console.log('② 미화: 사진 → 판독');
    const T = truth(), photo = path.join(TMP, 'mihwa.jpg'), pts = await makePhoto(p, T, photo);
    // 가짜 AI: 전체 판독은 일부러 2칸 틀림 + 1칸 애매 · 확대는 그중 1칸 바로잡음 · 검수는 남은 1칸 찾음
    await p.evaluate(([T, pts, ND]) => {
      window.__ai = [];
      window.__fakeAI = async (parts, pr) => {
        window.__ai.push({ n: parts.length, w: parts[0].w, h: parts[0].h, kind: /확대한 것/.test(pr) ? 'zoom' : /옮겨 적은 표/.test(pr) ? 'review' : 'full' });
        await new Promise(r => setTimeout(r, 150));
        if (/옮겨 적은 표/.test(pr)) { const m = pr.match(/(\d+)~(\d+)일 부분/), d0 = +m[1]; return { diffs: d0 <= 20 && 20 <= +m[2] ? [{ p: 4, d: 20, photo: T[4].codes[19], why: '사진은 ' + T[4].codes[19] }] : [] }; }
        if (/확대한 것/.test(pr)) { const m = pr.match(/(\d+)~(\d+)일 부분/), d0 = +m[1], d1 = +m[2];
          return { rows: T.map((r, i) => { const v = {}; for (let d = d0; d <= d1; d++) v[d] = i === 4 && d === 20 ? 'C1' : r.codes[d - 1]; return { p: i, row: 'in', v }; }), unsure: [] }; }
        const people = T.map((r, i) => ({ grp: r.grp, name: r.name, codes: r.codes.slice(), sums: r.sums, pts: pts[i] }));
        people[2].codes[3] = 'A';            // 확대에서 바로잡힐 칸 (다라마 4일)
        people[4].codes[19] = 'C1';          // 확대도 같게 틀림 → 검수에서 잡힘 (마바사 20일)
        people[11].sums['주'] = people[11].sums['주'] + 1;   // 종이 합계 다름 (타파하)
        return { xname: '', people, unsure: [{ p: 8, d: 10, alt: 'A1', why: 'A2 꼬리가 짧음' }], notes: ['대체근무 메모 (가명)'] };
      };
    }, [T, pts, ND]);
    ok(/아직 없음/.test(await p.innerText('.ha-card')), '카드: 지난달 · 아직 없음');
    await shot(p, '0_결산_카드.png');
    await p.click('[data-ha="open"][data-k="mihwa"]'); await p.waitForSelector('#hap');
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-ha="pick"]')]);
    await fc.setFiles(photo); await p.waitForSelector('.ha-pic img'); await sleep(200);
    await shot(p, '1_사진_올림.png');
    await p.click('[data-ha="read"]'); await p.waitForSelector('table.ha-t', { timeout: 20000 }); await sleep(200);
    const ai = await p.evaluate(() => window.__ai);
    ok(ai.map(x => x.kind).join() === 'full,zoom,zoom' && ai[1].w > 1000, 'AI 3번: 전체 1 + 반쪽 확대 2 (확대 폭 ' + ai[1].w + 'px)');
    let S1 = await p.evaluate(() => ({ y: document.querySelectorAll('#hap td.y').length, r: document.querySelectorAll('#hap td.r').length, rows: document.querySelectorAll('#hap tbody tr').length, bad: document.querySelectorAll('#hap td.pp.bad').length, sum: document.querySelector('.ha-sum').innerText, msg: document.querySelector('.ha-busy') && document.querySelector('.ha-busy').innerText }));
    ok(S1.rows === 13 && S1.y === 2 && S1.bad === 1, '표 13줄 · 노란 칸 2 (확대로 바로잡은 칸 + AI 애매 칸) · 종이 합계 다른 줄 1 (' + S1.sum.replace(/\n/g, ' ') + ')');
    ok(/확대 판독 2번 대조/.test(S1.msg || ''), '판독 끝 안내: ' + (S1.msg || '').slice(0, 60));
    const fixedCell = await p.evaluate(() => { const td = document.querySelector('#hap td.y'); return td && td.title; });
    ok(/확대하면/.test(fixedCell || ''), '노란 칸 설명: ' + fixedCell);
    await shot(p, '2_판독결과_노란칸.png');

    console.log('③ 칸 고치기');
    await p.click('#hap td.y'); await p.waitForSelector('#hapop canvas'); await sleep(300);
    const pop = await p.evaluate(() => { const c = document.querySelector('#hapop canvas'), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data; let ink = 0; for (let i = 0; i < d.length; i += 16) if (d[i] < 120) ink++; return { ink, txt: document.querySelector('#hapop').innerText }; });
    ok(pop.ink > 50 && /확대하면/.test(pop.txt), '작은 창: 사진 그 부분 (글자 있음) + 이유');
    await shot(p, '3_칸누르기_작은창.png');
    await p.click('#hapop [data-ha="okcell"]'); await sleep(200);
    ok(await p.evaluate(() => document.querySelectorAll('#hap td.y').length) === 1 && await p.$('#hapop'), '「맞아요」 → 노란 칸 1 남음 · 다음 확인 칸으로 바로 이동');
    await p.click('#hapop [data-ha="set"][data-v="A2"]'); await sleep(200);
    ok(await p.evaluate(() => document.querySelectorAll('#hap td.y').length) === 0, '글자 고르기 → 노란 칸 다 풀림');
    // 아무 칸이나 고치면 파란 점
    await p.click('#hap td[data-r="0"][data-i="1"]'); await p.waitForSelector('#hapop'); await p.keyboard.press('b'); await sleep(200);
    ok(await p.evaluate(() => { const td = document.querySelector('#hap td[data-r="0"][data-i="1"]'); return td.textContent === 'B' && td.classList.contains('ed'); }), '키보드 B → 그 칸 B + 고친 칸 파란 점');
    await p.keyboard.press('Escape'); await sleep(100);
    await p.click('#hap td[data-r="0"][data-i="1"]'); await p.waitForSelector('#hapop'); await p.click('#hapop [data-ha="set"][data-v="' + T[0].codes[1] + '"]'); await sleep(100); await p.keyboard.press('Escape');
    // 종이 합계 고치기 (사람이 사진 보고)
    const s11 = T[11].sums; p.prompts.push([s11.x, s11['주'], s11['연'], s11['공'], s11['계']].join(' '));
    await p.click('#hap td.pp.bad'); await sleep(200);
    ok(await p.evaluate(() => document.querySelectorAll('#hap td.pp.bad').length) === 0 && /종이 합계 모두 일치/.test(await p.innerText('.ha-sum')), '종이 합계 고치면 ✓ 모두 일치');

    console.log('④ 다시 검수 → 확정 → 엑셀');
    await p.click('[data-ha="review"]'); await p.waitForFunction(() => !document.querySelector('.ha-busy') || /검수 끝/.test(document.querySelector('.ha-busy').innerText), null, { timeout: 15000 }); await sleep(200);
    const R1 = await p.evaluate(() => ({ r: document.querySelectorAll('#hap td.r').length, t: (document.querySelector('#hap td.r') || {}).title, msg: (document.querySelector('.ha-busy') || {}).innerText }));
    ok(R1.r === 1 && /사진은/.test(R1.t || '') && /1개/.test(R1.msg || ''), '다시 검수: 빨간 칸 1 (' + (R1.msg || '') + ')');
    await shot(p, '4_다시검수_빨간칸.png');
    await p.click('#hap td.r'); await p.waitForSelector('#hapop'); await p.click('#hapop [data-ha="set"][data-v="' + T[4].codes[19] + '"]'); await sleep(200);
    ok(await p.evaluate(() => document.querySelectorAll('#hap td.r, #hap td.y').length) === 0 && /확인할 칸 없음/.test(await p.innerText('.ha-sum')), '빨간 칸 고치면 확인할 칸 없음');
    await p.click('[data-ha="done"]'); await sleep(200);
    ok(/확정/.test(await p.innerText('.ha-sum')), '확정 표시');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-ha="xlsx"]')]);
    const fx = path.join(TMP, 'm.xlsx'); await dl.saveAs(fx);
    const X = JSON.parse(cp.execFileSync('python3', ['-c', `
import openpyxl,json,sys
wb=openpyxl.load_workbook(sys.argv[1]); s=wb.worksheets[0]; a=wb.worksheets[1]; b=wb.worksheets[2]
hdr=[c.value for c in a[7]]; rows=[[c.value for c in r] for r in a.iter_rows(min_row=8,max_row=20)]
nd=int(sys.argv[2]); t0=3+nd+2
print(json.dumps({'sheets':wb.sheetnames,'title':a['A1'].value,'hdr':hdr[:4]+hdr[-7:],'r0':rows[0][:5],'tail':rows[0][-7:],'n':len([r for r in rows if r[1]]),'fill':a.cell(8,3).fill.fgColor.rgb,'b':[[c.value for c in r] for r in b.iter_rows(min_row=5,max_row=8)],
 'pa':{'t':s['B1'].value,'k':s['B5'].value,'n7':s['C7'].value,'g7':s['B7'].value,'c7':[s.cell(7,4+i).value for i in range(nd)],'f7':s.cell(7,t0+1).value,'x7':s.cell(5,t0).value,'x16':s.cell(16,t0).value,'n18':s['C18'].value,'g18':s['B18'].value,'sum':s.cell(7,t0+4).value,'fit':s.page_setup.fitToHeight,'ori':s.page_setup.orientation,'leg':[s.cell(r,2).value for r in range(24,35)]}},ensure_ascii=False,default=str))`, fx, String(ND)]).toString());
    ok(X.sheets.length === 3 && /P·A 스케줄/.test(X.sheets[0]) && X.sheets.slice(1).join() === '미화 근태현황,확인 기록' && /미화 근태현황/.test(X.title), '엑셀: ' + X.sheets.join(' · ') + ' · ' + X.title);
    const PA = X.pa, PFX = String(+PREV.slice(2, 4)) + '년 P/A 스케줄';
    ok(PA.t.startsWith(PFX) && PA.k.replace(/\s/g, '') === '성명' && PA.n7 === T[0].name && /^외/.test(PA.g7) && PA.c7.join() === T[0].codes.join(), 'P/A 스케줄 시트: 제목 · 성명 · 첫 줄 이름 · 1~' + ND + '일 글자 그대로');
    ok(PA.x7.replace(/\s/g, '') === '대휴' && PA.x16.replace(/\s/g, '') === '병가' && PA.n18 === T[8].name && /^로/.test(PA.g18), '위 표(외부조~지원, 대휴) · 아래 표(로비조 · 공조, 병가) 종이 그대로 나눔');
    ok(/^=COUNTIF\(D7:/.test(PA.f7) && /^=SUM\(/.test(PA.sum) && PA.fit === 1 && PA.ori === 'landscape', '합계 칸은 엑셀 수식 (고치면 다시 셈) · A4 가로 한 장 (' + PA.f7 + ')');
    ok(PA.leg[0] && PA.leg.includes('A') && PA.leg.includes('E1'), '밑에 근무조 시간표 (A ~ E1)');
    ok(X.hdr[0] === '조' && X.hdr[1] === '성  명' && /^1\n/.test(X.hdr[2]) && X.hdr[X.hdr.length - 1] === '종이 합계', '엑셀 머리줄: 조 · 성명 · 1(요일) … 종이 합계');
    ok(X.n === 13 && X.r0[1] === T[0].name && X.tail[X.tail.length - 1] === '일치', '엑셀 13줄 · 첫 줄 ' + X.r0[1] + ' · 합계 ' + X.tail[X.tail.length - 1]);
    ok(X.b.some(r => r && r[0] === T[4].name && r[3] === 'C1' && r[4] === T[4].codes[19] && r[5] === '소장 고침'), '확인 기록: AI 값(C1)과 다른 최종 값 = 「소장 고침」');
    // 닫았다 다시 열기 → 이 컴퓨터에 남음
    await p.click('[data-ha="x"]'); await sleep(300);
    ok(!(await p.$('#hap')) && /확정/.test(await p.innerText('.ha-card')), '닫으면 카드에 「✅ 확정」');
    await p.click('[data-ha="open"][data-k="mihwa"]'); await p.waitForSelector('table.ha-t');
    ok(await p.evaluate(() => document.querySelectorAll('#hap tbody tr').length) === 13, '다시 열면 표 그대로 (이 컴퓨터)');
    console.log('⑤-2 ☁ 앱 기록 (12/1 소장님: 확정한 내용은 앱에 남게)');
    const RK = 'close_rec/hand_mihwa_' + PREV, REC1 = await p.evaluate(k => window.__seed[k], RK);
    ok(REC1 && REC1.D && REC1.D.rows.length === 13 && REC1.D.done && REC1.by === '소장' && REC1.hist.length === 1, '확정 → 서버 ' + RK + ' 에 13줄 · 확정 시각 · 누가(소장) · 기록 1번');
    ok(REC1 && !JSON.stringify(REC1).includes('data:image') && !REC1.D.photos && !REC1.D.ai && REC1.D.rows.every(r => !r.pts), '서버엔 사진 · AI 원문 · 칸 위치 안 올림 (표만)');
    ok(REC1 && REC1.D.rows[4].v[19] === T[4].codes[19] && REC1.D.rows[0].paper && REC1.D.rows[0].grp, '고친 값 · 종이 합계 · 조 그대로 저장');
    await p.click('[data-ha="x"]'); await sleep(400);
    ok(/☁ 앱 기록 · 확정/.test(await p.innerText('.ha-card')), '카드에 「☁ 앱 기록 · 확정 …」');
    // 다른 컴퓨터 (이 컴퓨터엔 아무것도 없음) → 서버 기록으로 보기 · 엑셀
    const q = await open(b, { viewport: { width: 1288, height: 900 } }, { [RK]: REC1 });
    await q.waitForFunction(() => /다른 컴퓨터/.test(document.querySelector('.ha-card').innerText), null, { timeout: 5000 }).catch(() => {});
    ok(/✅ 확정 · 13줄 \(다른 컴퓨터\)/.test(await q.innerText('.ha-card')), '다른 컴퓨터 카드: 「✅ 확정 · 13줄 (다른 컴퓨터)」');
    await q.click('[data-ha="open"][data-k="mihwa"]'); await q.waitForSelector('table.ha-t');
    ok(await q.evaluate(() => document.querySelectorAll('#hap tbody tr').length) === 13 && /☁ 앱 기록/.test(await q.innerText('#hap')) && !(await q.$('#hap [data-ha="done"], #hap [data-ha="wipe"], #hap [data-ha="pick"]')), '열면 표 13줄 · 보기 전용 (확정 · 초기화 · 사진 단추 없음)');
    await q.click('#hap td[data-r="3"][data-i="5"]'); await sleep(200);
    ok(!(await q.$('#hapop')) && /보기 · 엑셀 받기만/.test(await q.innerText('#hap')), '칸 눌러도 안 고쳐짐 → 안내');
    if (SHOT) await shot(q, '12_다른컴퓨터_앱기록.png');
    const [dl2] = await Promise.all([q.waitForEvent('download'), q.click('[data-ha="xlsx"]')]);
    const fx2 = path.join(TMP, 'm2.xlsx'); await dl2.saveAs(fx2);
    const X2 = JSON.parse(cp.execFileSync('python3', ['-c', "import openpyxl,json,sys\nwb=openpyxl.load_workbook(sys.argv[1]); a=wb.worksheets[1]\nprint(json.dumps({'s':wb.sheetnames,'n':len([1 for r in a.iter_rows(min_row=8,max_row=20) if r[1].value]),'r0':a.cell(8,2).value}))", fx2]).toString());
    ok(X2.s.length === 3 && X2.n === 13 && X2.r0 === T[0].name, '다른 컴퓨터에서도 엑셀 3장 · 13줄 받기');
    ok(!q.errs.length, '다른 컴퓨터 화면 오류 없음 ' + q.errs.join(' | ').slice(0, 200));
    await q.context().close();
    // 서버 규칙이 막으면 (규칙 게시 전) → 이 컴퓨터 확정은 되고 안내
    await p.click('[data-ha="open"][data-k="mihwa"]'); await p.waitForSelector('table.ha-t');
    await p.evaluate(() => { window.__deny = x => /^close_rec\//.test(x); }); p.dlgAns = true;
    await p.click('[data-ha="done"]'); await sleep(400);
    ok(/앱 기록은 못 했어요.*permission/.test(await p.innerText('#hap')), '서버가 막으면 「☁ 앱 기록은 못 했어요」 안내 (이 컴퓨터 확정은 됨)');
    await p.evaluate(() => { window.__deny = null; }); await p.click('[data-ha="done"]'); await sleep(400);
    const REC2 = await p.evaluate(k => window.__seed[k], RK);
    ok(/앱에도 기록했어요/.test(await p.innerText('#hap')) && REC2.hist.length === 2, '다시 확정 → 기록 덮어쓰기 · 기록 2번');
    // 🗓️ 확정 스케줄 화면(다른 기기)에서 고친 게 더 새것 → 이 컴퓨터 창을 열면 받아 옴 (사진은 그대로)
    const old0 = REC2.D.rows[0].v[0], nv = old0 === 'A' ? 'B' : 'A';
    await p.evaluate(([k, v]) => { const r = window.__seed[k]; r.D.rows[0].v[0] = v; r.upd = '2099-01-01T00:00:00.000Z'; r.updBy = '부소장'; }, [RK, nv]);
    await p.click('[data-ha="x"]'); await sleep(300); await p.evaluate(() => { location.hash = location.hash; }); 
    await p.click('[data-ha="open"][data-k="mihwa"]'); await p.waitForSelector('table.ha-t'); await sleep(200);
    ok(/받아왔어요/.test(await p.innerText('#hap')) && await p.$eval('#hap td[data-r="0"][data-i="0"]', t => t.innerText) === nv && await p.evaluate(() => document.querySelectorAll('.ha-pic').length) > 0, '다른 기기에서 고친 표 받아옴 (첫 칸 ' + old0 + '→' + nv + ') · 사진 그대로');
    ok(!p.errs.length, '오류 없음 ' + p.errs.join(' | ').slice(0, 200));
    // 크기별
    console.log('⑥ 크기별 (1000 · 1093 · 1288 · 1440 · 휴대폰)');
    for (const w of [1000, 1093, 1288, 1440]) {
      await p.setViewportSize({ width: w, height: 860 }); await sleep(200);
      const ov = await p.evaluate(() => { const W = document.documentElement.clientWidth, bad = []; document.querySelectorAll('#hap .ha-bar, #hap .ha-box, #hap .ha-acts > *, #hap .ha-sum').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) bad.push(el.className); }); const wr = document.querySelector('.ha-wrap').getBoundingClientRect(); return { bad, wrap: wr.right <= W + 1 }; });
      ok(!ov.bad.length && ov.wrap, w + 'px: 넘치는 칸 없음 (표는 안에서 가로 스크롤)');
      await p.click('#hap td[data-r="3"][data-i="27"]'); await p.waitForSelector('#hapop'); await sleep(150);
      const pr = await p.evaluate(() => { const r = document.querySelector('#hapop').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight + 1; });
      ok(pr, w + 'px: 작은 창이 화면 안');
      if (SHOT) await shot(p, '5_' + w + 'px.png');
      await p.keyboard.press('Escape');
    }
    await p.close();

    console.log('⑤ 사우나 · 휴대폰');
    p = await open(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await p.evaluate(ND => { window.__fakeAI = async (parts, pr) => /확대한 것|옮겨 적은 표/.test(pr) ? (/옮겨/.test(pr) ? { diffs: [] } : { rows: [] }) : { people: [
      { no: '1', name: '가사우', in: Array.from({ length: ND }, (_, d) => d % 7 === 6 ? '/' : 'AB'[d % 2]), out: [], pts: { a: [150, 200], b: [950, 200] } },
      { no: '2', name: '나사우', in: Array.from({ length: ND }, (_, d) => d % 7 === 5 ? 'C' : ''), out: Array.from({ length: ND }, (_, d) => d % 7 === 5 ? 'C' : ''), pts: { a: [150, 500], b: [950, 500] } }], unsure: [{ p: 0, row: 'in', d: 3, alt: 'A', why: 'B 를 흘려 씀' }], notes: [] }; }, ND);
    const sp = path.join(TMP, 's.jpg'); await makePhoto(p, [{ grp: '', name: '가사우', codes: Array(ND).fill('A'), sums: { x: '', 주: '', 연: '', 공: '', 계: '' } }], sp);
    await p.click('[data-ha="open"][data-k="sauna"]'); await p.waitForSelector('#hap');
    const [fc2] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-ha="pick"]')]); await fc2.setFiles(sp); await p.waitForSelector('.ha-pic img');
    await p.click('[data-ha="read"]'); await p.waitForSelector('table.ha-t', { timeout: 20000 }); await sleep(200);
    const SA = await p.evaluate(() => ({ rows: [...document.querySelectorAll('#hap tbody tr')].map(tr => tr.querySelector('.nm').innerText.replace(/\n/g, '') + ':' + [...tr.querySelectorAll('td.s')].map(t => t.innerText).join('/')), y: document.querySelectorAll('#hap td.y').length, W: document.documentElement.clientWidth, wide: [...document.querySelectorAll('#hap .ha-box')].some(el => el.getBoundingClientRect().right > document.documentElement.clientWidth + 1) }));
    const work0 = Array.from({ length: ND }, (_, d) => d % 7 === 6 ? 0 : 1).reduce((a, b) => a + b, 0);
    ok(SA.rows[0] === '가사우:' + work0 + '/' + (ND - work0) && /^나사우:/.test(SA.rows[1]) && SA.rows.length === 2 && SA.y === 1, '사우나 표: ' + SA.rows.join(' · ') + ' · 노란 칸 ' + SA.y);
    ok(!SA.wide, '휴대폰: 상자가 화면 밖으로 안 넘침');
    await shot(p, '6_사우나_휴대폰.png');
    ok(!p.errs.length, '오류 없음 ' + p.errs.join(' | ').slice(0, 200));
    await p.close();

    console.log('⑦ 미화 종이 2장 · 사진 8장까지');
    p = await open(b, { viewport: { width: 1288, height: 900 } });
    const T2 = truth(), A = T2.slice(0, 7), B2 = T2.slice(7), fa = path.join(TMP, 'pa.jpg'), fb = path.join(TMP, 'pb.jpg');
    const pa = await makePhoto(p, A, fa), pb = await makePhoto(p, B2, fb);
    await p.evaluate(([T, pa, pb]) => {
      window.__ai = [];
      window.__fakeAI = async (parts, pr) => {
        const kind = /확대한 것/.test(pr) ? 'zoom' : /옮겨 적은 표/.test(pr) ? 'review' : 'full', ps = [...pr.matchAll(/^(\d+)\. /gm)].map(m => +m[1]);
        window.__ai.push({ kind, n: parts.length, ps: ps.join('.') });
        if (kind === 'review') return { diffs: [] };
        if (kind === 'zoom') { const m = pr.match(/(\d+)~(\d+)일 부분/), d0 = +m[1], d1 = +m[2];
          return { rows: ps.map(i => { const v = {}; for (let d = d0; d <= d1; d++) v[d] = i === 9 && d === 5 ? T[9].codes[4] : T[i].codes[d - 1]; return { p: i, row: 'in', v }; }) }; }
        const people = T.map((r, i) => ({ grp: r.grp, name: r.name, codes: r.codes.slice(), sums: r.sums, pic: i < 7 ? 0 : 1, pts: i < 7 ? pa[i] : pb[i - 7] }));
        people[9].codes[4] = 'Z';   // 둘째 종이 줄 — 확대에서 바로잡힘
        return { people, unsure: [] };
      };
    }, [T2, pa, pb]);
    await p.click('[data-ha="open"][data-k="mihwa"]'); await p.waitForSelector('#hap');
    const [fc3] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-ha="pick"]')]); await fc3.setFiles([fa, fb]);
    await p.waitForFunction(() => document.querySelectorAll('.ha-pic img').length === 2); await sleep(200);
    ok(/2\/8장/.test(await p.innerText('.ha-add')) && (await p.$$eval('.ha-pic i', a => a.map(x => x.textContent).join())) === '1,2', '사진 번호 1 · 2 + 「사진 더 (2/8장)」');
    await shot(p, '7_종이2장_사진.png');
    await p.click('[data-ha="read"]'); await p.waitForSelector('table.ha-t', { timeout: 20000 }); await sleep(200);
    const ai2 = await p.evaluate(() => window.__ai);
    ok(ai2.map(x => x.kind).join() === 'full,zoom,zoom,zoom,zoom' && ai2[0].n === 2, 'AI 5번: 전체(사진 2장) 1 + 종이마다 반쪽 확대 2 (' + ai2.map(x => x.kind).join() + ')');
    ok(ai2[1].ps === '0.1.2.3.4.5.6' && ai2[3].ps === '7.8.9.10.11.12', '확대: 1번 사진엔 1~7번째 줄만 · 2번 사진엔 8~13번째 줄만 (' + ai2.slice(1).map(x => x.ps).join(' | ') + ')');
    const S7 = await p.evaluate(() => ({ rows: document.querySelectorAll('#hap tbody tr').length, y: document.querySelectorAll('#hap td.y').length, cell: document.querySelector('#hap td[data-r="9"][data-i="4"]').textContent }));
    ok(S7.rows === 13 && S7.y === 1 && S7.cell === T2[9].codes[4], '13줄 한 표 · 둘째 종이 틀린 칸이 확대로 바로잡힘 (노란 칸 ' + S7.y + ')');
    await p.click('#hap td[data-r="9"][data-i="4"]'); await p.waitForSelector('#hapop'); await sleep(400);
    const ink = await p.evaluate(() => { const c = document.querySelector('#hapop canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 90) n++; return n; });
    ok(ink > 50, '둘째 종이 칸 누르면 2번 사진 그 부분 (' + ink + ')');
    await shot(p, '8_종이2장_판독.png');
    await p.keyboard.press('Escape');
    p.dlgAns = true; await p.click('.ha-pic [data-ha="pdel"][data-i="0"]'); await sleep(400);
    const left = await p.evaluate(() => new Promise(res => { const q = indexedDB.open('hub_handatt', 1); q.onsuccess = () => { const g = q.result.transaction('t').objectStore('t').get(Object.keys({})[0] || ''); g.onsuccess = () => {}; const all = q.result.transaction('t').objectStore('t').getAll(); all.onsuccess = () => { const D = all.result.find(x => x.rows && x.rows.length === 13); res(D && D.rows.map(r => r.pts ? r.pts.pic : '-').join('')); }; }; }));
    ok(left === '-------000000', '1번 사진 빼면 그 줄들은 위치 지움 · 2번 사진 줄은 1번으로 당김 (' + left + ')');
    const many = Array.from({ length: 8 }, (_, i) => { const f = path.join(TMP, 'm' + i + '.jpg'); fs.copyFileSync(fb, f); return f; });
    const [fc4] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-ha="pick"]')]); await fc4.setFiles(many);
    await p.waitForFunction(() => document.querySelectorAll('.ha-pic img').length >= 8, null, { timeout: 15000 }); await sleep(500);
    ok(await p.$$eval('.ha-pic img', a => a.length) === 8 && !(await p.$('[data-ha="pick"]')), '사진 8장까지만 (9장째는 안 들어감) · 8장이면 「사진 더」 단추 숨김');
    for (const w of [1000, 1440]) { await p.setViewportSize({ width: w, height: 860 }); await sleep(200);
      const ovf = await p.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#hap .ha-box, .ha-pic')].some(el => el.getBoundingClientRect().right > W + 1); });
      ok(!ovf, w + 'px: 사진 8장 넘치지 않음'); if (SHOT) await shot(p, '9_사진8장_' + w + 'px.png'); }
    // 초기화 (12/1): 표만 지우기 → 사진 남음 · 다시 판독 / 모두 지우기
    await p.setViewportSize({ width: 1288, height: 900 });
    await p.click('.ha-bar [data-ha="wipe"]'); await p.waitForSelector('.ha-wipe'); await sleep(200);
    ok(/초기화/.test(await p.innerText('.ha-bar')) && await p.$('[data-ha="wipe1"]') && await p.$('[data-ha="wipe2"]'), '「🗑 초기화」 → 표만 지우기 · 모두 지우기 · 취소 고르기');
    await shot(p, '11_초기화_고르기.png');
    await p.click('[data-ha="wipe0"]'); await sleep(150);
    ok(!(await p.$('.ha-wipe')) && await p.$$eval('#hap tbody tr', a => a.length) === 13, '취소 → 표 그대로');
    await p.click('.ha-acts [data-ha="wipe"]'); await p.click('[data-ha="wipe1"]'); await sleep(300);
    ok(!(await p.$('table.ha-t')) && await p.$$eval('.ha-pic img', a => a.length) === 8 && /AI 판독 시작/.test(await p.innerText('[data-ha="read"]')), '표만 지우기 → 사진 8장 남고 「AI 판독 시작」');
    await p.click('[data-ha="pdel"][data-i="7"]'); await sleep(300);
    ok(await p.$('[data-ha="pick"]'), '사진 빼면 「사진 더」 다시 보임');
    await p.click('[data-ha="read"]'); await p.waitForSelector('table.ha-t', { timeout: 20000 });
    ok(await p.$$eval('#hap tbody tr', a => a.length) === 13, '다시 판독 → 13줄');
    await p.click('.ha-bar [data-ha="wipe"]'); await p.click('[data-ha="wipe2"]'); await sleep(300);
    ok(!(await p.$('.ha-pic img')) && !(await p.$('table.ha-t')), '모두 지우기 → 사진 · 표 없음');
    ok(!p.errs.length, '오류 없음 ' + p.errs.join(' | ').slice(0, 200));
    await p.close();
  } catch (e) { fail++; console.log('  ❌ 멈춤:', e && e.stack || e); }
  await b.close();
  console.log('\n' + pass + '개 통과 · ' + fail + '개 실패');
  process.exit(fail ? 1 : 0);
})();
