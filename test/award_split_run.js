// 🔀 교육생 유닛 → 시상 대상자 나눔 시험 (2026-11-29) — node test/award_split_run.js  (가명)
//   객실정비현황 보라 칸 · 교육생 줄 줄어듦 · 그날 출근한 분 먼저 · 연장근로 날짜 칸에 정확히 더함 · 시상 칸은 나머지만 · 지급 총액 같음 · 모자람 · 엑셀
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['가람', '나래', '다솜', '라온'];
const ROOMS = []; for (let f = 10; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
function day(ds, off) { const r = {}; ROOMS.forEach((rm, i) => { const n = NAMES[i % 4]; r[rm] = i < 40 ? ['1', i < 10 ? '교육생' : n === off ? '가람' : n, '', '', 1, 0] : ['', '', '', '', 0, 1]; });   // 교육생 10실/일
  return { date: ds, src: 'excel', rooms: ROOMS, r, xl: {}, cards: NAMES.map(n => ({ n, u: '9', in: false })), groups: [], roster: NAMES, at: Date.now() }; }
const SEED = { 'meta/rsync': { on: true, at: Date.now() }, 'jbr/2026-11-25': day('2026-11-25'), 'jbr/2026-11-26': day('2026-11-26', '라온'),
  'jbr/cfg-2026-11': { awards: [{ id: 'a1', k: '우수사원 시상', n: '가람', why: '칭찬 VOC', c: 1, u: 7, x: 0, st: '당월 지급 대상' }, { id: 'a2', k: '우수사원 시상', n: '라온', why: '코칭점검 우수', c: 1, u: 7, x: 0, st: '당월 지급 대상' }, { id: 'a3', k: '우수사원 시상', n: '다솜', why: '칭찬 VOC', c: 1, u: 7, x: 0, st: '이월' }] } };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 950 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; }, SEED);
  await ctx.route('**/*', r => { const u = r.request().url(); if (!u.startsWith(BASE)) return r.fulfill({ status: 200, body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: 'nf' });
    r.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept());
  const SH = process.env.SHOTS || '/tmp/aws_shots'; fs.mkdirSync(SH, { recursive: true });
  await p.goto(BASE + 'hub/jbr/'); await p.click('[data-jwho="0"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
  await p.waitForSelector('.c[data-i]'); await p.click('#days [data-d="2026-11-26"]'); await p.click('[data-t="close"]'); await sleep(300);
  const row = n => p.$$eval('.box table tr', (trs, n) => { const r = trs.find(tr => tr.cells[0] && tr.cells[0].innerText.trim().startsWith(n)); return r ? [...r.cells].map(c => c.innerText.trim()) : null; }, n);
  // 실제 유닛 (나누기 전): 30실 / 4명 · 26일은 라온 몫이 가람에게
  console.log('① 객실정비현황 (보라 칸)'); 
  let g = await row('가람'), r = await row('라온'), t0 = await row('교육생'), tot = await row('정비수');
  ok(g && g[1] === '8' && g[2] === '21' && g[3] === '29', '가람 25일 7+1=8 · 26일 15+6=21 (' + (g || []).slice(1, 4) + ')');
  ok(r && r[1] === '15' && r[2] === '' && r[4] === '1', '라온 25일 8+7=15 · 26일(쉬는 날)엔 안 넣음 · 정비일수 1 그대로');
  ok(t0 && t0[1] === '2' && t0[2] === '4' && t0[3] === '6', '교육생 줄 25일 2 · 26일 4 · 합 6 (남음)');
  ok(tot && tot[1] === '40' && tot[2] === '40', '정비수(청구) 합계 그대로 40 · 40');
  ok(await p.$$eval('td.awm', x => x.length) >= 6, '옮긴 칸 보라색 표시');
  await p.screenshot({ path: SH + '/1_객실정비현황_보라칸.png', clip: { x: 0, y: 0, width: 1600, height: 950 } });
  console.log('② 🏆 시상 탭 나눔표');
  await p.click('[data-ctab="award"]'); await sleep(200);
  let t = await p.innerText('#main');
  ok(/재원 \(교육생\)\s*20유닛/.test(t) && /시상 대상자에게 나눔\s*14유닛/.test(t) && /남음 → 교육생 줄 그대로 \(도급 수익\)\s*6유닛/.test(t), '교육생 20 · 나눔 14 · 남음 6');
  ok(/날짜 · 호실 · 유닛 → 받은 분\s*\(14줄\)/.test(t), '날짜·호실·유닛 → 받은 분 14줄');
  const det = await p.$$eval('.aws details tbody tr', trs => trs.map(tr => [...tr.cells].map(c => c.innerText.trim())));
  ok(det.filter(x => x[3].startsWith('라온')).every(x => x[0] === '11/25'), '라온은 출근한 25일 방만');
  ok(det.filter(x => x[3].startsWith('가람')).length === 7 && det.filter(x => x[3].startsWith('라온')).length === 7, '가람 7 · 라온 7');
  ok(!det.some(x => x[3].startsWith('다솜')), '이월(다솜)은 받지 않음');
  ok(/초과정비 미반영 \(그날 9유닛까지\)\s*2유닛/.test(t) && /14,800원/.test(t), '시상 탭에 미반영 2유닛 (14,800원) 따로 안내');
  const pr = await p.$$eval('.aws > table tbody tr', trs => trs.map(tr => [...tr.cells].map(c => c.innerText.trim())));
  ok(pr[0][0] === '가람' && pr[0][3] === '6' && pr[0][4] === '1' && pr[0][5] === '1' && /11\/25.*미반영 1/.test(pr[0][6]), '가람 줄: 반영 6 · 미반영 1 · 시상 칸 1 · 25일에 미반영 1');
  ok(pr[1][0] === '라온' && pr[1][3] === '6' && pr[1][4] === '1', '라온 줄: 반영 6 · 미반영 1');
  await (await p.$('.aws')).screenshot({ path: SH + '/2_시상탭_나눔표.png' });
  console.log('③ 연장근로 (초과정비 칸에 정확히 더함 · 시상 칸은 나머지만)');
  await p.click('[data-ctab="ot"]'); await sleep(200);
  g = await row('가람'); r = await row('라온');
  // 가람: 25일 7+1=8 → 연장 0 (미반영 1) · 26일 15+6=21 → 12 (원래 6 + 반영 6) · 시상 칸 = 미반영 1 → 지급 13×7,400
  ok(g && g[1] === '' && g[2] === '12' && g[3] === '12' && g[5] === '1' && g[6] === (13 * 7400).toLocaleString(), '가람 25일 0 (8유닛 → 미반영 1) · 26일 12 · 시상 칸 1 · 지급 ' + (g || [])[6]);
  // 라온: 25일 8+7=15 → 연장 6 (미반영 1 — 9까지) · 시상 칸 1 → 지급 7×7,400
  ok(r && r[1] === '6' && r[3] === '6' && r[5] === '1' && r[6] === (7 * 7400).toLocaleString(), '라온 25일 15 → 연장 6 · 미반영 1은 시상 칸 · 지급 ' + (r || [])[6]);
  const tt = await row('합계');
  ok(tt && tt[tt.length - 1] === ((6 + 7 + 7) * 7400).toLocaleString(), '지급 총액 = 원래(가람 연장 6 · 시상 7+7) 와 같음 ' + (tt || []).slice(-1));
  await p.screenshot({ path: SH + '/3_연장근로_더한칸.png', clip: { x: 0, y: 0, width: 1600, height: 950 } });
  console.log('④ 모자랄 때');
  await p.click('[data-ctab="award"]'); await sleep(200);
  await p.fill('[data-aw="1:c"]', '2'); await p.dispatchEvent('[data-aw="1:c"]', 'change'); await sleep(250);
  t = await p.innerText('#main');
  ok(/시상 대상자에게 나눔\s*20유닛/.test(t) && /모자람\s*1유닛/.test(t), '라온 2건(14) → 나눔 20 · 모자람 1');
  await p.click('[data-ctab="ot"]'); await sleep(200); r = await row('라온');
  ok(r && +r[3] + +r[5] === 14 && r[6] === (14 * 7400).toLocaleString(), '라온 연장 ' + (r || [])[3] + ' + 시상 칸 ' + (r || [])[5] + ' (모자람 1 + 미반영) = 14 · 지급 ' + (r || [])[6]);
  await p.click('[data-ctab="award"]'); await sleep(200);
  await (await p.$('.aws')).screenshot({ path: SH + '/4_모자람.png' });
  await p.fill('[data-aw="1:c"]', '1'); await p.dispatchEvent('[data-aw="1:c"]', 'change'); await sleep(250);
  console.log('⑤ 정비보고서 방 기록 그대로');
  ok(await p.evaluate(() => Object.values(window.__seed['jbr/2026-11-26'].r).filter(x => x[1] === '교육생').length === 10), '교육생 방 10실 그대로');
  console.log('⑥ 월 전체 엑셀');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-exp]').then(() => p.click('[data-xlm]'))]); await dl.saveAs('/tmp/aws_month.xlsx');
  const o = JSON.parse(execFileSync('python3', ['-c', "import openpyxl,json,sys\nwb=openpyxl.load_workbook(sys.argv[1])\nprint(json.dumps({k:[[c.value for c in r][:8] for r in wb[k].iter_rows()] for k in ['객실정비현황','연장근로','시상 명단']},default=str))", '/tmp/aws_month.xlsx'], { stdio: ['pipe', 'pipe', 'ignore'] }).toString());
  const rr = (sh, n) => o[sh].find(x => x[0] === n) || [];
  ok(rr('객실정비현황', '가람')[1] === 8 && rr('객실정비현황', '가람')[2] === 21 && rr('객실정비현황', '라온')[1] === 15 && rr('객실정비현황', '교육생')[3] === 6, '객실정비현황 시트 = 화면과 같음');
  ok(rr('연장근로', '가람')[2] === 12 && rr('연장근로', '라온')[1] === 6, '연장근로 시트 = 화면과 같음');
  const f = JSON.stringify(o['시상 명단']);
  ok(/교육생 유닛 나눔/.test(f) && (f.match(/"11\/2[56]","\d{4}",1,"(가람|라온)"/g) || []).length === 14, '시상 명단 시트에 나눔 14줄');
  ok(!errs.length, '오류 없음 ' + errs.join(' | '));
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
