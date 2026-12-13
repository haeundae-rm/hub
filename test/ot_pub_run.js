// 📊 메이드 「내 근무」 OT = 결산 연장근로 (2026-12-11) — node test/ot_pub_run.js  (가명)
//   소장이 결산을 열면 leave_work/ot_{pid}_{달} 에 날짜별 { u, ot } 를 올림 · 간단 0.5 · VOC 차감 · 하우스키퍼는 안 올림 · rm workStat 이 결산 합계와 같은지
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') }, BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['가람', '나래', '다솜', '라온'];
const ROOMS = []; for (let f = 10; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
// 가람: 25일 11실 중 간단 1실 → 10.5유닛 → OT 1.5 (옛 내 근무: 11실 → 2) · 26일 11실 → 11 − VOC 1 = 10 → OT 1 · 27일 9실 + 간단 1 = 9.5 → 0.5 · 나래 매일 8실
function day(ds, plan) { const r = {}; let i = 0;
  ROOMS.forEach(rm => { r[rm] = ['', '', '', '', 0, 1]; });
  plan.forEach(([n, cnt, gan]) => { for (let k = 0; k < cnt; k++) { r[ROOMS[i++]] = [k < (gan || 0) ? '간단' : '1', n, '', '', 1, 0]; } });
  return { date: ds, src: 'app', rooms: ROOMS, r, xl: {}, cards: NAMES.map(n => ({ n, u: '9', in: false })), groups: [], roster: NAMES, at: Date.now() }; }
const SEED = { 'meta/rsync': { on: true, at: Date.now() },
  'jbr/2026-11-25': day('2026-11-25', [['가람', 11, 1], ['나래', 8]]), 'jbr/2026-11-26': day('2026-11-26', [['가람', 11], ['나래', 8]]), 'jbr/2026-11-27': day('2026-11-27', [['가람', 10, 1], ['나래', 8]]),
  'jbr/cfg-2026-11': { deduct: [{ id: 'd1', n: '가람', why: '위생 · 청결 VOC', u: 1, d: '2026-11-26', room: '1001' }] },
  'leave_people/p1': { name: '가람', alias: [], pre: false, target: true }, 'leave_people/p2': { name: '나래', alias: [], pre: false, target: true } };
(async () => {
  const b = await chromium.launch();
  const run = async who => {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
    await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; }, JSON.parse(JSON.stringify(SEED)));
    await ctx.route('**/*', r => { const u = r.request().url(); if (!u.startsWith(BASE)) return r.fulfill({ status: 200, body: '' });
      const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: 'nf' });
      r.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) }); });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('dialog', d => d.accept());
    await p.goto(BASE + 'hub/jbr/'); await p.click('[data-jwho="' + who + '"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
    await p.waitForSelector('.c[data-i]'); await p.click('#days [data-d="2026-11-27"]'); await p.click('[data-t="close"]'); await sleep(300);
    await p.click('[data-ctab="ot"]'); await sleep(4000);
    return { p, ctx, errs };
  };
  console.log('① 소장 결산 열기 → 올림');
  let { p, ctx, errs } = await run(1);
  const doc = await p.evaluate(() => window.__seed['leave_work/ot_p1_2026-11']), doc2 = await p.evaluate(() => window.__seed['leave_work/ot_p2_2026-11']);
  ok(doc && doc.pid === 'p1' && doc.ym === '2026-11' && doc.upto === '2026-11-27', '가람 문서 (pid · 달 · upto 27일)');
  ok(doc && doc.days['2026-11-25'].u === 10.5 && doc.days['2026-11-25'].ot === 1.5, '25일 간단 0.5 → 10.5유닛 · OT 1.5 (' + JSON.stringify(doc && doc.days['2026-11-25']) + ')');
  ok(doc && doc.days['2026-11-26'].u === 10 && doc.days['2026-11-26'].ot === 1, '26일 VOC 차감 → 10유닛 · OT 1');
  ok(doc && doc.days['2026-11-27'].ot === 0.5, '27일 9.5유닛 → OT 0.5');
  ok(doc && doc.tot === 3, '합계 3 (옛 내 근무 계산이면 2 + 2 + 1 = 5)');
  ok(doc2 && doc2.tot === 0 && doc2.days['2026-11-25'].ot === 0, '나래 8유닛 → OT 0 (빼지 않음)');
  const row = await p.$$eval('.box table tr', trs => { const r = trs.find(tr => tr.cells[0] && tr.cells[0].innerText.trim().startsWith('가람')); return r ? [...r.cells].map(c => c.innerText.trim()) : null; });
  ok(row && row.includes('3'), '결산 연장근로 표 가람 합계 3 과 같음 (' + (row && row.slice(-4).join(' / ')) + ')');
  const { workStat } = await import(path.join(ROOT.rm, 'app/workstat.js'));
  const days = { '2026-11-25': { a: 11, d: 11 }, '2026-11-26': { a: 11, d: 11 }, '2026-11-27': { a: 10, d: 10 } };
  const s = workStat(days, '2026-11', '2026-12-11', doc), s0 = workStat(days, '2026-11', '2026-12-11', null);
  ok(s.ot === 3 && s.otEst === 0, 'rm 내 근무 OT = 3 (결산과 같음)');
  ok(s0.ot === 5, '결산이 안 올라온 달은 예상 (9.5 이상 − 9, 휴대폰은 간단 · VOC 모름) = 5');
  console.log('② 한 번 더 그려도 안 바뀐 사람은 다시 안 씀');
  const at0 = doc.at; await p.click('[data-ctab="room"]'); await sleep(3500);
  ok((await p.evaluate(() => window.__seed['leave_work/ot_p1_2026-11'].at)) === at0, '같은 숫자면 다시 안 씀');
  ok(!errs.length, '오류 없음 ' + errs.join(' | ')); await ctx.close();
  console.log('③ 하우스키퍼는 안 올림');
  ({ p, ctx, errs } = await run(0));
  ok(!(await p.evaluate(() => window.__seed['leave_work/ot_p1_2026-11'])), '하우스키퍼 계정 = 안 씀');
  ok(!errs.length, '오류 없음 ' + errs.join(' | ')); await ctx.close();
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
