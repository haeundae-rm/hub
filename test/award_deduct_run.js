// ➖ 캐치업 VOC 차감 시험 (2026-11-29) — node test/award_deduct_run.js  (가명)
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
  'jbr/cfg-2026-11': { awards: [{ id: 'a1', k: '우수사원 시상', n: '가람', why: '칭찬 VOC', c: 1, u: 7, x: 0, st: '당월 지급 대상' }, { id: 'a2', k: '우수사원 시상', n: '라온', why: '코칭점검 우수', c: 2, u: 14, x: 0, st: '당월 지급 대상' }, { id: 'a3', k: '우수사원 시상', n: '다솜', why: '칭찬 VOC', c: 1, u: 7, x: 0, st: '이월' }] } };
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
  const SH = process.env.SHOTS || '/tmp/awd_shots'; fs.mkdirSync(SH, { recursive: true });
  await p.goto(BASE + 'hub/jbr/'); await p.click('[data-jwho="0"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
  await p.waitForSelector('.c[data-i]'); await p.click('#days [data-d="2026-11-26"]'); await p.click('[data-t="close"]'); await sleep(300);
  const row = n => p.$$eval('.box table tr', (trs, n) => { const r = trs.find(tr => tr.cells[0] && tr.cells[0].innerText.trim().startsWith(n)); return r ? [...r.cells].map(c => c.innerText.trim()) : null; }, n);
  const tab = async k => { await p.click('[data-ctab="' + k + '"]'); await sleep(200); };
  const payT = async () => { await tab('ot'); const r = await row('합계'); return r[r.length - 1]; };
  console.log('① 차감 전');
  const pay0 = await payT(); await tab('award');
  let t = await p.innerText('#main');
  ok(/모자람\s*1유닛/.test(t), '시상 21 > 교육생 20 → 모자람 1');
  console.log('② 차감 추가 → 무작위 날짜');
  await p.click('[data-dedadd]'); await sleep(200);
  await p.fill('[data-ded="0:n"]', '나래'); await p.dispatchEvent('[data-ded="0:n"]', 'change'); await sleep(300);
  let c = await p.evaluate(() => window.__seed['jbr/cfg-2026-11'].deduct);
  ok(c && c[0].n === '나래' && /^2026-11-2[56]$/.test(c[0].d) && /^\d{3,4}$/.test(c[0].room) && c[0].u === 1, '나래 · 1유닛 · 날짜 ' + (c && c[0].d) + ' · 호실 ' + (c && c[0].room) + ' 저장');
  const d1 = c[0].d, k = d1 === '2026-11-25' ? 1 : 2;
  t = await p.innerText('#main');
  ok(/시상 예산 \(총알\)\s*21유닛\s*교육생 20 \/ 캐치업 VOC 차감 1 = 총 21/.test(t), '위 패널: 교육생 20 / 캐치업 VOC 차감 1 = 총 21');
  ok(!/모자람\s*1유닛/.test(t) && /재원 \(교육생 \+ VOC 차감\)\s*21유닛/.test(t), '차감 1유닛으로 모자람 없어짐');
  const det = await p.$$eval('.aws details tbody tr', trs => trs.map(tr => [...tr.cells].map(c => c.innerText.trim())));
  ok(det.some(x => /VOC 차감 · 나래/.test(x[1])), '나눔표에 「VOC 차감 · 나래」 줄');
  await p.screenshot({ path: SH + '/5_VOC차감_시상탭.png', clip: { x: 0, y: 330, width: 1600, height: 620 } });
  console.log('③ 객실정비현황');
  await tab('room');
  const n = await row('나래'), tr = await row('교육생'), tot = await row('정비수');
  ok(n && +n[k] === 6 && /➖1/.test(n[0]), '나래 그날 7 → 6 (➖1)');
  ok(tot && tot[1] === '40' && tot[2] === '40', '청구 정비수 그대로 40 · 40');
  const red = await p.$$eval('.box table tr', trs => { const r = trs.find(tr => tr.cells[0] && tr.cells[0].innerText.trim().startsWith('나래')); return [...r.cells].map(c => c.classList.contains('awd') ? getComputedStyle(c).backgroundColor : ''); });
  ok(red[k] === 'rgb(251, 213, 213)' && red.filter(Boolean).length === 1, '차감한 날 칸만 붉은 색 (' + red[k] + ')');
  await p.screenshot({ path: SH + '/6_차감한날_붉은칸.png', clip: { x: 0, y: 330, width: 900, height: 260 } });
  ok(tr && /➕차감 1/.test(tr[0]), '교육생 줄에 차감 1 더해짐');
  console.log('④ 지급 총액');
  const pay1 = await payT();
  ok(pay1 === pay0, '지급 총액 그대로 ' + pay0 + ' → ' + pay1 + ' (나래는 9유닛 미만이라 연장 변화 없음 · 모자람 1을 차감 유닛이 채움)');
  console.log('⑤ 🎲 다른 날');
  await tab('award'); await p.click('[data-dedroll="0"]'); await sleep(300);
  c = await p.evaluate(() => window.__seed['jbr/cfg-2026-11'].deduct);
  ok(c[0].d !== d1, '🎲 → ' + d1 + ' 에서 ' + c[0].d + ' 로');
  console.log('⑥ 엑셀');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-exp]').then(() => p.click('[data-xlm]'))]); await dl.saveAs('/tmp/awd_month.xlsx');
  const o = JSON.parse(execFileSync('python3', ['-c', "import openpyxl,json,sys\nwb=openpyxl.load_workbook(sys.argv[1])\nprint(json.dumps([[c.value for c in r][:8] for r in wb['시상 명단'].iter_rows()],default=str))", '/tmp/awd_month.xlsx'], { stdio: ['pipe', 'pipe', 'ignore'] }).toString());
  const f = JSON.stringify(o);
  ok(/캐치업 VOC 차감 — 그 유닛은 시상 재원/.test(f) && /-1,"나래","위생 · 청결 VOC"/.test(f) && /교육생 20 \/ 캐치업 VOC 차감 1/.test(f), '「시상 명단」 시트에 차감 줄 · 예산 나눔');
  ok(!errs.length, '오류 없음 ' + errs.join(' | '));
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
