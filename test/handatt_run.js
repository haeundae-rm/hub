// 🧖 사우나 · 🧹 미화 근태현황 시험 (2026-11-30) — node test/handatt_run.js   (SHOT=폴더 → 화면 사진)
//   ① 셈 · 다듬기 (가짜 AI 답 → 표 · 확대 판독 합치기 · 줄 어긋난 반쪽 버림 · 종이 합계 비교 · 다시 검수 → 빨간 칸)
//   ② 허브 📊 결산 → 카드 → 미화 창 → 사진 올리기(그림으로 만든 가명 출근부) → 판독 3번(전체 + 반쪽 확대 2) → 노란 칸
//   ③ 칸 누르기 → 사진 그 부분 + 글자 고르기 → 노란 칸 풀림 · 고친 칸 파란 점 / 종이 합계 다르면 빨강
//   ④ 다시 검수 → 빨간 칸 → 고치기 → 확정 → 엑셀(시트 2장 · 노란 칸 · 합계) · 닫았다 열어도 남음(이 컴퓨터)
//   ⑤ 사우나: 출근 · 퇴근 줄 · 근무 · 휴무 셈
//   ⑥ 1000 · 1093 · 1288 · 1440px + 휴대폰에서 넘치지 않음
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
async function open(browser, vp) {
  const ctx = await browser.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', deviceScaleFactor: SHOT ? 2 : 1, acceptDownloads: true }, vp));
  await ctx.addInitScript(s => { window.__seed = s; window.__hubFast = 1; }, seed());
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
  await p.waitForFunction(() => document.querySelector('.hm-tile, .hm-sec')); await sleep(400);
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
      const s = M.sheets('mihwa', ym, D); o.sheets = s.map(x => x.name); o.head = s[0].rows[0][0].v;
      // 사우나: 퇴근 줄은 적힌 게 있을 때만
      const sa = M.fromAI('sauna', ym, { people: [{ no: '1', name: '가가가', in: ['A', 'B', '/', 'C'], out: [] }, { no: '2', name: '나나나', in: ['', 'C'], out: ['', 'C'] }] });
      o.sa = sa.rows.map(r => r.name + r.sub); o.sac = M.counts('sauna', sa.rows[0]);
      // 확대 자리: 똑바른 표 · 옆으로 누운 표
      const bx = M.zoomBox('mihwa', [{ pts: { a: [100, 200], b: [900, 200] } }, { pts: { a: [100, 600], b: [900, 600] } }], 31, 1000, 1000, 1, 16);
      const by = M.zoomBox('mihwa', [{ pts: { a: [800, 100], b: [800, 900] } }, { pts: { a: [400, 100], b: [400, 900] } }], 31, 1000, 1000, 16, 31);
      o.bx = bx && [Math.round(bx.ang * 100) / 100, Math.round(bx.w), Math.round(bx.cx)]; o.by = by && [Math.round(by.ang * 100) / 100, Math.round(by.cy)];
      return o;
    }, [PREV, truth()]);
    ok(U.norm.join(',') === 'A,A2,/,/,주,연,E1,,', '글자 다듬기: ' + U.norm.join(','));
    ok(U.rows === 3 && U.flag === 1 && U.xname === '대휴' && U.paper['주'] >= 4, 'AI 답 → 3줄 · 애매한 칸 1 (틀린 번호 · 날짜는 버림) · 대휴 이름 · 종이 합계');
    ok(U.z1 && U.fixed && U.zf === 'zoom' && U.uf, '확대 판독: 다른 칸 = 확대 값 + 노란 칸 · 확대에서 애매한 칸도 노란 칸');
    ok(U.z2 === false && U.same, '확대 반쪽이 거의 다 다르면 (줄 어긋남) 버리고 표 그대로');
    ok(U.diff0.length === 0 && U.diff1.includes('주'), '종이 합계 비교: 같으면 없음 · 주휴 다르면 「주」 (' + U.diff1.join(',') + ')');
    ok(U.rv === 1 && U.st.red === 1, '다시 검수: 사진과 다른 칸만 빨강 (같은 값은 무시)');
    ok(U.sheets.join() === '미화 근태현황,확인 기록' && /미화 근태현황/.test(U.head), '엑셀 시트: 미화 근태현황 · 확인 기록');
    ok(U.sa.join() === '가가가출근,나나나출근,나나나퇴근' && U.sac.work === 3 && U.sac.off === 1, '사우나: 퇴근은 적힌 사람만 · 근무 3 · 휴무 1');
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
wb=openpyxl.load_workbook(sys.argv[1]); a=wb.worksheets[0]; b=wb.worksheets[1]
hdr=[c.value for c in a[7]]; rows=[[c.value for c in r] for r in a.iter_rows(min_row=8,max_row=20)]
print(json.dumps({'sheets':wb.sheetnames,'title':a['A1'].value,'hdr':hdr[:4]+hdr[-7:],'r0':rows[0][:5],'tail':rows[0][-7:],'n':len([r for r in rows if r[1]]),'fill':a.cell(8,3).fill.fgColor.rgb,'b':[[c.value for c in r] for r in b.iter_rows(min_row=5,max_row=8)]},ensure_ascii=False,default=str))`, fx]).toString());
    ok(X.sheets.join() === '미화 근태현황,확인 기록' && /미화 근태현황/.test(X.title), '엑셀: ' + X.sheets.join(' · ') + ' · ' + X.title);
    ok(X.hdr[0] === '조' && X.hdr[1] === '성  명' && /^1\n/.test(X.hdr[2]) && X.hdr[X.hdr.length - 1] === '종이 합계', '엑셀 머리줄: 조 · 성명 · 1(요일) … 종이 합계');
    ok(X.n === 13 && X.r0[1] === T[0].name && X.tail[X.tail.length - 1] === '일치', '엑셀 13줄 · 첫 줄 ' + X.r0[1] + ' · 합계 ' + X.tail[X.tail.length - 1]);
    ok(X.b.some(r => r && r[0] === T[4].name && r[3] === 'C1' && r[4] === T[4].codes[19] && r[5] === '소장 고침'), '확인 기록: AI 값(C1)과 다른 최종 값 = 「소장 고침」');
    // 닫았다 다시 열기 → 이 컴퓨터에 남음
    await p.click('[data-ha="x"]'); await sleep(300);
    ok(!(await p.$('#hap')) && /확정/.test(await p.innerText('.ha-card')), '닫으면 카드에 「✅ 확정」');
    await p.click('[data-ha="open"][data-k="mihwa"]'); await p.waitForSelector('table.ha-t');
    ok(await p.evaluate(() => document.querySelectorAll('#hap tbody tr').length) === 13, '다시 열면 표 그대로 (이 컴퓨터)');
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
    ok(SA.rows[0] === '가사우출근:' + work0 + '/' + (ND - work0) && /나사우출근/.test(SA.rows[1]) && /퇴근/.test(SA.rows[2]) && SA.y === 1, '사우나 표: ' + SA.rows.join(' · ') + ' · 노란 칸 ' + SA.y);
    ok(!SA.wide, '휴대폰: 상자가 화면 밖으로 안 넘침');
    await shot(p, '6_사우나_휴대폰.png');
    ok(!p.errs.length, '오류 없음 ' + p.errs.join(' | ').slice(0, 200));
    await p.close();
  } catch (e) { fail++; console.log('  ❌ 멈춤:', e && e.stack || e); }
  await b.close();
  console.log('\n' + pass + '개 통과 · ' + fail + '개 실패');
  process.exit(fail ? 1 : 0);
})();
