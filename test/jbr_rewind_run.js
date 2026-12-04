// ⏪ 정비보고서 「이 시각 전으로 되돌리기」 시험 (2026-12-04) — node test/jbr_rewind_run.js
//   가명 · 만든 자료. 소장님: 실수로 많은 방을 지웠을 때 1시간 전으로
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp/jbr_rewind_shots'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다'];
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
function dayDoc(ds) {
  const r = {}; ROOMS.forEach((rm, i) => { r[rm] = [String((i % 4) + 1), i % 3 ? NAMES[i % 6] : '', '', '', 0, 0]; }); ['1201', '1202', '1203', '1204', '1205', '1206', '901', '902'].forEach((k, j) => { r[k] = ['3', NAMES[j % 6], '', '', k === '1203' ? 1 : 0, 0]; });
  return { date: ds, src: 'app', file: '', rooms: ROOMS, r, xl: {}, cards: NAMES.map(n => ({ n, u: '9', in: false })),
    groups: [{ name: '시험 은행', time: '', rooms: '1201,1202,1203,1204,1205,1206' }, { name: '다른단체', time: '16시', rooms: '901,902' }], roster: NAMES, at: Date.now() - 3600e3, by: '시험' };
}
const D0 = dayDoc(TODAY), now = Date.now(), T1 = now - 2 * 3600e3, T2 = now - 3600e3, T3 = now - 1800e3;
const GONE = ROOMS.filter((k, i) => i % 3 && i < 60).slice(0, 30);   // 실수로 지운 30실
const ch2 = {}; GONE.forEach(k => { const b = D0.r[k].slice(); const a = b.slice(); a[1] = ''; a[4] = 0; ch2[k] = { b, a }; D0.r[k] = a; });
const m501 = D0.r['501'].slice(); const ch3 = { '501': { b: m501.slice(), a: Object.assign(m501.slice(), { 2: '늦은 체크아웃' }) } }; D0.r['501'] = ch3['501'].a;
const SEED = { 'meta/rsync': { on: true, at: now - 60000 } }; SEED['jbr/' + TODAY] = D0;
SEED['jbr/' + TODAY + '/log/l1'] = { at: T1, by: '소장', uid: 'x', k: 'groups', g: D0.groups };
SEED['jbr/' + TODAY + '/log/l2'] = { at: T2, by: '하우스키퍼', uid: 'x', k: 'room', n: 30, ch: ch2 };
SEED['jbr/' + TODAY + '/log/l3'] = { at: T3, by: '하우스키퍼', uid: 'x', k: 'room', n: 1, ch: ch3 };
(async () => {
  const b = await chromium.launch();
  for (const W of process.env.W ? [+process.env.W] : [1000, 1093, 1288, 1440]) {
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: W, height: 900 } });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; }, JSON.parse(JSON.stringify(SEED)));
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); const errs = [], dlg = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('dialog', x => { dlg.push(x.message()); x.accept(); });
  await p.goto(BASE + 'hub/jbr/');
  await p.waitForSelector('[data-jlogin]'); await p.click('[data-jwho="0"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
  await p.waitForSelector('.c[data-i]', { timeout: 8000 });
  const doc = () => p.evaluate(d => JSON.parse(JSON.stringify(window.__seed['jbr/' + d])), TODAY);
  const logs = () => p.evaluate(d => Object.keys(window.__seed).filter(k => k.startsWith('jbr/' + d + '/log/')).map(k => window.__seed[k]), TODAY);
  console.log('[' + W + 'px] ① 📜 변경 기록에 「⏪ 이 전으로」');
  await p.evaluate(d => window.JBR.sv.showLog(d), TODAY); await p.waitForSelector('[data-jrw]', { timeout: 5000 });
  ok(await p.$$eval('[data-jrw]', x => x.length) === 2, '방 고친 기록 2줄에만 단추 (단체 기록엔 없음)');
  await p.screenshot({ path: OUT + '/1_변경기록_' + W + '.png' });
  console.log('② 30실 지운 기록 「이 전으로」 → 그 뒤 모든 방 고침이 돌아감');
  await p.click('[data-jrw="' + T2 + '"]'); await sleep(800);
  let d = await doc();
  ok(GONE.every(k => d.r[k][1] === dayDoc(TODAY).r[k][1]), '지워진 30실 이름 되살아남');
  ok(d.r['501'][2] === m501[2], '그 뒤 고친 501 메모도 그때로 (1시간 전 상태)');
  ok(dlg.some(m => /30\+?.*|정비자 \+30실/.test(m) && /방 31칸/.test(m)), '확인 창: 방 31칸 · 정비자 +30실');
  let L = await logs(), rw = L.find(x => x.rw);
  ok(rw && rw.rw === T2 && rw.n === 31 && rw.k === 'room', '되돌림도 기록 (k room · rw)');
  await sleep(300); await p.screenshot({ path: OUT + '/2_되돌린뒤_기록_' + W + '.png' });
  ok(/⏪ .* 전으로 되돌림/.test(await p.innerText('#jlogm')), '기록 창에 「⏪ … 전으로 되돌림」');
  console.log('③ 되돌린 것도 다시 되돌리기');
  await p.click('[data-jrw="' + rw.at + '"]'); await sleep(800); d = await doc();
  ok(GONE.every(k => d.r[k][1] === '') && d.r['501'][2] === '늦은 체크아웃', '되돌리기 취소 → 지운 상태로 돌아감');
  console.log('④ 저장 중에 ‹ 허브 → 구체적인 문구');
  await p.evaluate(() => { document.getElementById('jlogm') && document.getElementById('jlogm').remove(); window.__jbr.sv.pend = 2; });
  const n0 = dlg.length; await p.click('#hubBtn').catch(() => {}); await sleep(500);
  ok(dlg.length > n0 && /지금 저장 중이에요 \(2건 남음\)/.test(dlg[n0]) && /메이드 휴대폰에도/.test(dlg[n0]) && /모두 저장됨/.test(dlg[n0]), '문구: ' + String(dlg[n0] || '').split('\n')[0]);
  ok(!errs.length, '오류 없음 ' + errs.join(' | '));
  await ctx.close();
  }
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
