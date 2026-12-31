// 🔁 시상 유닛을 쉬는 날에 안 넣기 (2026-12-31 소장님) — node test/award_swap_run.js  (가명 · 12월 결산 사진과 같은 숫자 모양)
//   시상 대상자가 모두 쉰 날 → 그날 출근한 메이드가 임시로 맡고, 같이 출근한 날에 맞바꿈. 날짜별 합계 · 맡은 분 월 합계 · 연장근로 · 대상자 정비일수 그대로
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = { hub: process.env.HUB || path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T = {   // 나누기 전 실제 유닛 (1일~31일)
  '이가명': '9 . 9 10 . . 9 9 9 . 12 . 9 11 10 11 . 12 . 11 11 10 9 11 9 9 . 9 12 10 13',
  '김나래': '. 10 9 10 . 9 9 9 . . 10 9 . . 10 10 10 11 . . 10 10 9 10 9 9 11 9 11 10 12',
  '박다솜': '. 10 10 10 . 9 9 . . 11 11 . 9 11 9 . 10 12 . 11 10 10 9 . 10 9 12 9 12 11 13',
  '강라온': '. 10 10 10 . 9 9 . 9 . 11 10 . 12 9 . 9 13 12 . 10 9 . 10 9 9 12 9 12 10 13',
  '최마루': '. . 9 . 10 9 . . 9 11 11 12 9 . . 10 9 11 12 11 11 10 9 . 9 9 12 8 14 10 13',
  '양바다': '. 9 9 . 9 9 9 . 9 9 . 8 . 9 . 10 9 . . 10 9 . 9 9 8 9 10 9 . 9 11',
  '오사랑': '. 9 . 9 11 9 . . 9 . 11 10 9 11 . . . 12 11 11 11 . . 10 8 10 12 9 12 12 13',
  '곽아름': '9 . . 10 . 9 9 . 9 . 9 9 . 9 . 9 . 11 9 9 10 9 9 . 9 8 10 9 10 9 9',
  '박자연': '. . 9 9 9 . 9 9 9 . . . 9 9 9 . 9 10 . 9 9 9 9 . 8 9 9 8 10 9 10',
  '노차분': '. . 10 10 11 . . 9 9 12 . 10 . . 9 10 10 13 . . 12 9 9 . 9 10 13 9 15 10 12',
  '김파랑': '. 9 . . 9 9 9 . 9 . 9 . 9 9 9 . . 9 9 10 9 9 . . 8 9 10 9 9 . 10',
  '김하늘': '. 9 9 9 9 . 9 9 9 . 9 9 9 9 . . 9 9 9 9 . 9 9 . 9 9 9 9 9 9 11' };
const NAMES = Object.keys(T), G = Object.fromEntries(NAMES.map(n => [n, T[n].split(' ').map(v => v === '.' ? 0 : +v)]));
const TR = { 5: [1612, 1615, 1616], 6: [1010, 1016, 1906, 1915], 9: [1105], 16: [713, 714, 715], 17: [402, 407, 1507, 2208, 2212], 18: [809, 811], 19: [2810], 30: [1802] };
const ALL = []; for (let f = 4; f <= 28; f++) for (let s = 1; s <= 17; s++) ALL.push(String(f * 100 + s));
const DED = [{ id: 'd1', n: '박자연', why: '위생 · 청결 VOC', u: 1, d: '2026-12-05', room: '2210' }, { id: 'd2', n: '이가명', why: '위생 · 청결 VOC', u: 1, d: '2026-12-13', room: '403' }, { id: 'd3', n: '김하늘', why: '캐치업 VOC', u: 2, d: '2026-12-31', room: '1411' }];
const seedOf = G => { const S = { 'meta/rsync': { on: true, at: Date.now() }, 'jbr/cfg-2026-12': { deduct: DED, awards: [{ id: 'a1', k: '우수사원 시상', n: '곽아름', why: '칭찬 VOC', c: 1, u: 7, x: 0, st: '당월 지급 대상' }, { id: 'a2', k: '우수사원 시상', n: '강라온', why: '코칭점검 우수', c: 1, u: 17, x: 0, st: '당월 지급 대상' }] } };
  for (let d = 1; d <= 31; d++) { const ds = '2026-12-' + String(d).padStart(2, '0'), r = {}, tr = (TR[d] || []).map(String), Q = []; ALL.forEach(x => { r[x] = ['', '', '', '', 0, 1]; }); tr.forEach(x => { r[x] = ['1', '교육생', '', '', 1, 0]; });
    NAMES.forEach(n => { for (let i = 0; i < G[n][d - 1]; i++) Q.push(n); }); ALL.filter(x => !tr.includes(x) && +x.slice(-2) >= 3 && +x.slice(-2) <= 11).forEach(x => { if (Q.length) r[x] = ['1', Q.shift(), '', '', 1, 0]; }); if (Q.length) throw Error('방 모자람 ' + d);
    S['jbr/' + ds] = { date: ds, src: 'excel', rooms: ALL, r, xl: {}, cards: NAMES.map(n => ({ n, u: '9', in: false })), groups: [], roster: NAMES, at: Date.now() }; } return S; };
(async () => {
  const b = await chromium.launch(), SH = process.env.SHOTS || '/tmp/awsw_shots'; fs.mkdirSync(SH, { recursive: true }); const errs = [];
  const open = async (G, w = 1600) => {
    const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: w, height: 950 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
    await ctx.clock.install({ time: new Date('2026-12-31T14:00:00+09:00') });
    await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; }, seedOf(G));
    await ctx.route('**/*', r => { const u = r.request().url(); if (!u.startsWith(BASE)) return r.fulfill({ status: 200, body: '' });
      const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: 'nf' });
      r.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: app === 'hub' && f === 'jbr/index.html' ? fs.readFileSync(file, 'utf8').replace('function awSplitHtml(', 'window.__ev = s => eval(s);\nfunction awSplitHtml(') : fs.readFileSync(file) }); });   // ⑤ 용: 화면 안 계산 함수 꺼내기
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept());
    await p.goto(BASE + 'hub/jbr/'); await p.click('[data-jwho="0"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
    await p.waitForSelector('.c[data-i]'); await p.click('[data-t="close"]'); await sleep(400); return p; };
  const tableOf = p => p.$$eval('.box table tr', trs => trs.map(tr => [...tr.cells].map(c => c.innerText.trim())));
  const row = async (p, n) => { const r = (await tableOf(p)).find(r => r[0] && r[0].startsWith(n)); return r ? r.map((v, i) => i ? v.replace(/,/g, '') : v) : null; };
  const tab = async (p, k) => { await p.click('[data-ctab="' + k + '"]'); await sleep(200); };
  const ot = a => a.reduce((s, v) => s + (v >= 9.5 ? v - 9 : 0), 0), sum = a => a.reduce((x, y) => x + y, 0);
  const DD = (n, d) => { const z = DED.find(x => x.n === n && +x.d.slice(8) === d); return z ? z.u : 0; };

  console.log('① 객실정비현황 (12월 사진과 같은 숫자)');
  let p = await open(G); await tab(p, 'room'); const cell = {}; for (const n of NAMES) cell[n] = (await row(p, n)).slice(1, 32).map(v => +v || 0);
  const chk = async (p, G, aw) => { const bad = []; for (const n of NAMES) { const r = await row(p, n), u = r.slice(1, 32).map(v => +v || 0), base = G[n].map((v, i) => v - DD(n, i + 1));
      u.forEach((v, i) => { if (!base[i] && v) bad.push(n + ' ' + (i + 1) + '일 쉬는 날에 ' + v); if (base[i] && !v) bad.push(n + ' ' + (i + 1) + '일 사라짐'); }); if (+r[33] !== base.filter(v => v > 0).length) bad.push(n + ' 정비일수');
      if (!aw.includes(n)) { if (sum(u) !== sum(base)) bad.push(n + ' 월 합계'); if (ot(u) !== ot(base)) bad.push(n + ' 연장'); if (DED.some(z => z.n === n) && u.join() !== base.join()) bad.push(n + ' 차감된 분인데 바뀜'); } } return bad; };
  const AW = ['강라온', '곽아름'];
  let bad = await chk(p, G, AW); ok(!bad.length, '쉬는 날 칸 비어 있음 · 정비일수 · 다른 분 월 합계 · 연장 그대로 · VOC 차감된 분 그대로 ' + bad.join(' / '));
  ok(!cell['강라온'][4] && !cell['강라온'][12] && !cell['곽아름'][4], '사진 속 12/5 · 12/13 1~3유닛 칸 없어짐');
  ok(sum(cell['강라온']) === sum(G['강라온']) + 17 && sum(cell['곽아름']) === sum(G['곽아름']) + 7, '시상 17 · 7유닛 모두 들어감');
  ok(cell['박다솜'][12] === 10 && cell['박다솜'][13] === 10 && cell['강라온'][13] === 13, '예로 드린 12/13 403호: 13일 9→10 · 14일 11→10 · 12→13');
  const day = i => sum(NAMES.map(n => cell[n][i])), want = i => sum(NAMES.map(n => G[n][i])) + (TR[i + 1] || []).length;
  ok([...Array(31).keys()].every(i => day(i) === want(i)), '날짜별 객실 수 그대로 (교육생 줄 0)');
  await p.screenshot({ path: SH + '/1_객실정비현황.png' });
  await tab(p, 'ot'); const o = await row(p, '강라온'), tt = await row(p, '합계');
  const base = n => G[n].map((v, i) => v - DD(n, i + 1));
  ok(+o[32] + (+o[34] || 0) === ot(base('강라온')) + 17, '강라온 연장 ' + o[32] + ' + 시상 칸 ' + (o[34] || 0) + ' = 원래 + 17');
  ok(+tt[tt.length - 1] === (sum(NAMES.map(n => ot(base(n)))) + 24) * 7400, '지급 총액 = 원래 연장 + 시상 24유닛 (' + tt[tt.length - 1] + '원)');
  for (const n of NAMES.filter(n => !AW.includes(n))) { const r = await row(p, n); if ((+(r || [])[32] || 0) !== ot(base(n))) ok(false, n + ' 연장 합계'); }
  await p.screenshot({ path: SH + '/2_연장근로.png' });
  await tab(p, 'award'); const t = await p.innerText('.aws'); ok(!/쉬는 날 —|미반영 \d/.test(t) && /맞바꾼 내역/.test(t), '시상 탭: 맞바꾼 내역 표 · 쉬는 날 줄 없음');
  ok((await p.$$('.swp tbody tr')).length === 5, '맞바꾼 줄 5개 (12/5 네 방 · 12/13 한 방)');
  await (await p.$('.aws')).screenshot({ path: SH + '/3_시상탭.png' }); await (await p.$('.swp')).screenshot({ path: SH + '/4_맞바꾼내역.png' });
  console.log('② 엑셀');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-exp]').then(() => p.click('[data-xlm]'))]); await dl.saveAs('/tmp/awsw.xlsx');
  const x = JSON.parse(execFileSync('python3', ['-c', "import openpyxl,json,sys\nwb=openpyxl.load_workbook(sys.argv[1])\nprint(json.dumps({k:[[c.value for c in r] for r in wb[k].iter_rows()] for k in ['객실정비현황','시상 명단','연장근로']},default=str))", '/tmp/awsw.xlsx'], { stdio: ['pipe', 'pipe', 'ignore'] }).toString());
  ok(NAMES.every(n => (x['객실정비현황'].find(r => r[0] === n) || []).slice(1, 32).map(v => +v || 0).join() === cell[n].join()), '객실정비현황 시트 = 화면과 같음');
  ok(+x['연장근로'].find(r => r[0] === '강라온')[32] === +o[32], '연장근로 시트 = 화면과 같음');
  ok(/12\/14에 넣음, 12\/13은 박다솜 임시/.test(JSON.stringify(x['시상 명단'])), '시상 명단 시트에 맞바꾼 날');
  await p.context().close();
  console.log('③ 폭 1000 · 1093 · 1288 · 1440 — 가로 넘침 없음');
  p = await open(G); await tab(p, 'award'); for (const w of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await sleep(150);
    ok(await p.$eval('.swp', e => e.scrollWidth <= e.clientWidth + 1), w + 'px'); await (await p.$('.swp')).screenshot({ path: SH + '/5_' + w + 'px.png' }); } await p.context().close();
  console.log('④ 맞바꿀 날이 없을 때 = 쉬는 날에 안 넣고 시상 칸으로');
  { const H = Object.assign({}, G); AW.forEach(n => { H[n] = G[n].map(() => 0); }); H['강라온'] = G['강라온'].map((v, i) => i === 16 ? 9 : 0);   // 17일 하루만 출근
    NAMES.filter(n => !AW.includes(n)).forEach(n => { H[n] = G[n].map((v, i) => i === 16 ? 0 : v); });
    p = await open(H); await tab(p, 'room'); const r = await row(p, '강라온'); ok(+r[17] === 14 && +r[32] === 14 && +r[33] === 1, '강라온 17일만 9+5=14 · 정비일수 1');
    ok(!(await row(p, '곽아름')), '한 번도 출근 안 한 분은 현황에 안 나옴');
    await tab(p, 'award'); const t = await p.innerText('.aws'); ok(/모자람\s*19유닛\s*맞바꿀 수 있는 날이 없어서/.test(t), '이유 안내');
    await tab(p, 'ot'); const a = await row(p, '강라온'), c = await row(p, '곽아름'); ok(+a[32] === 5 && +a[34] === 12 && +c[34] === 7, '연장 5 + 시상 칸 12 = 17 · 곽아름 시상 칸 7'); await p.context().close(); }
  console.log('⑤ 무작위 200달 (화면 계산 함수 그대로)');
  p = await open(G); const res = await p.evaluate(src => window.__ev(src), '(' + (() => { let bad = [], sw = 0, lack = 0; const m = '2026-12', ds = Object.keys(P.days).filter(x => monOf(x) === m && !P.days[x].virtual), names = P.months[m].roster, C0 = ds.map(x => calc(x)), keep = AWC[m];
    let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, otv = u => u >= 9.5 ? u - 9 : 0;
    for (let q = 0; q < 200; q++) { const C1 = C0.map(c => { const per = Object.assign({}, c.per); names.forEach(n => { per[n] = R() < .35 ? 0 : 7 + Math.floor(R() * 7) + (R() < .1 ? .5 : 0); }); return Object.assign({}, c, { per }); });
      const pk = () => names[Math.floor(R() * names.length)]; AWC[m] = { awards: [1, 2, 3].map(i => ({ id: i, n: pk(), u: 7, c: 1, st: '당월 지급 대상' })), deduct: [1, 2].map(i => { const n = pk(), k = ds.findIndex((x, j) => C1[j].per[n] > 2 && R() < .3); return { id: i, n, u: 1, d: ds[Math.max(0, k)], room: '9' }; }).filter(a => C1[ds.indexOf(a.d)].per[a.n] > 2) };
      const C = dedApply(m, ds, C1), A = awSplit(m, ds, C); lack += A.lack; sw += A.rows.filter(r => r.sw).length;
      ds.forEach((x, k) => { const s = Object.keys(A.mv).reduce((a, n) => a + A.mv[n][k], 0); if (Math.abs(s - A.mvT[k]) > 1e-9) bad.push('날 합계'); if (A.mvT[k] > (C1[k].per['교육생'] || 0) + C.dedT[k] + 1e-9) bad.push('교육생 줄 음수'); });
      Object.keys(A.mv).forEach(n => A.mv[n].forEach((v, k) => { if (v && !C[k].per[n]) bad.push('쉬는 날'); if (C[k].per[n] > 0 && C[k].per[n] + v <= 0) bad.push('출근일 사라짐'); }));
      A.temps.forEach(t => { const s = A.mv[t].reduce((a, b) => a + b, 0), o = A.mv[t].reduce((a, v, k) => a + otv(C[k].per[t] + v) - otv(C[k].per[t]), 0); if (Math.abs(s) > 1e-9 || Math.abs(o) > 1e-9) bad.push('임시 합계'); if (C.ded[t] || A.order.includes(t)) bad.push('임시 자격'); });
      A.order.forEach(n => { const s = A.mv[n].reduce((a, b) => a + b, 0), r = A.rows.filter(x => x.to === n).reduce((a, x) => a + x.u, 0); if (Math.abs(s - A.got[n]) > 1e-9 || Math.abs(r - s) > 1e-9 || s > A.want[n] + 1e-9) bad.push('받은 수'); }); }
    AWC[m] = keep; return { bad: [...new Set(bad)], n: bad.length, sw, lack }; }).toString() + ')()');
  ok(!res.n && res.sw > 0, '어긋남 0 · 맞바꿈 ' + res.sw + '번 ' + JSON.stringify(res));
  console.log('⑥ 11월까지 = 이미 낸 결산 그대로 (옛 규칙)');
  { const t = await p.evaluate(src => window.__ev(src), '(' + (() => { const ds = ['2026-11-05', '2026-11-06'], C = [{ per: { 가: 0 } }, { per: { 가: 9 } }]; const k0 = AWC['2026-11']; AWC['2026-11'] = { awards: [{ n: '가', u: 3, st: '당월 지급 대상' }] }; C.dedL = [{ k: 0, room: '9', u: 3, n: '나' }]; ds.forEach((x, i) => { P.days[x] = P.days['2026-12-0' + (i + 1)]; });
    const A = awSplit('2026-11', ds, C); ds.forEach(x => delete P.days[x]); AWC['2026-11'] = k0; return A.mv['가'].join() + ' ' + A.rows.every(r => r.off); }).toString() + ')()'); ok(t === '3,0 true', '11월은 바뀌지 않음 (' + t + ')'); }
  ok(!errs.length, '오류 없음 ' + errs.join(' | '));
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
