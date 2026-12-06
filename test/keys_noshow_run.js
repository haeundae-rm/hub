// 🔑 키 서명 누락: 노쇼 · 배정 0개 빼기 시험 (12/6)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.argv[2] || path.join(__dirname, 'shots_noshow');
fs.mkdirSync(OUT, { recursive: true });
const fmt = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
const DAY = fmt(Date.now()), TMR = fmt(Date.now() + 864e5), now = Date.now();
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const room = (r, x) => Object.assign({ room: String(r), tags: [], note: '', due: '', after: '', memo: '' }, x || {});
function seed(o = {}) {
  const s = {};
  s['days/' + DAY] = { maids: ['김하나', '이두리', '박세나', '최넷'] };
  s['days/' + DAY + '/plans/김하나'] = { rooms: [room(1201), room(1202), room(1301)] };
  s['days/' + DAY + '/plans/이두리'] = { rooms: [room(1203), room(1204)] };
  s['days/' + DAY + '/plans/박세나'] = { rooms: [room(1401), room(1402)] };
  s['days/' + DAY + '/plans/최넷'] = { rooms: [room(2501)] };
  s['devices/dvA'] = { name: '김하나', date: DAY };
  s['devices/dvB'] = { name: '이두리', date: DAY };
  if (o.cfg !== null) s['meta/keys'] = o.cfg || { from: DAY, on: true };
  if (o.keys) Object.assign(s, o.keys);
  return s;
}
async function ctxOf(browser, s, vp, anon) {
  const ctx = await browser.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }, vp || {}));
  await ctx.addInitScript(([s, a]) => { window.__seed = s; window.__live = 1; window.__hubFast = 1; if (a) window.__anonUid = a; }, [s, anon || '']);
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    if (!ROOT[app]) return route.fulfill({ status: 404, body: 'nf' });
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app], f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.json$/.test(file) ? 'application/json' : /\.css$/.test(file) ? 'text/css' : 'application/octet-stream';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  return p;
}

// 🔑 키 서명 누락에서 노쇼 · 배정 0개 빼기 (12/6) — 실행: node test/keys_noshow_run.js [사진 폴더]
// 상황: 야간 배정으로 최넷 님이 2501 을 받음(plans 남음) → 아침 노쇼 처리로 2501 이 김하나 님께 감(jbr) → 김하나 님이 2501 시작
// 예전: 옛 plans 때문에 「최넷 25층 (객실 시작함)」 누락으로 뜸 → 고친 뒤: 안 뜸. 이름은 모두 예시
(async () => {
  // ---------- 1. 셈만 (브라우저 없이)
  const KS = await import(path.join(ROOT.hub, 'keys/skip.js'));
  const sum = { unanswered: [{ name: '최넷', floors: [25] }, { name: '박세나', floors: [14] }], waiting: [{ name: '최넷', floors: [26] }] };
  const jbr = (o) => Object.assign({ src: 'app', r: { 1401: ['', '박세나'], 2501: ['', '김하나'], 1201: ['', '김하나, 이두리'] } }, o || {});
  let s = KS.dropSkipped(sum, KS.skipNames(jbr({ asg: { noshow: ['최넷'] } })), []);
  ok(s.unanswered.length === 1 && s.unanswered[0].name === '박세나' && !s.waiting.length, '노쇼 명단에 있으면 누락 · 대기 둘 다 빠짐');
  s = KS.dropSkipped(sum, KS.skipNames(jbr()), []);
  ok(s.unanswered.length === 1 && s.unanswered[0].name === '박세나', '노쇼 표시가 없어도 지금 정비보고서에 방이 0개면 빠짐');
  s = KS.dropSkipped(sum, KS.skipNames(jbr({ r: { 2501: ['', '최넷'], 1401: ['', '박세나'] } })), []);
  ok(s.unanswered.length === 2, '방이 있는 분은 그대로 누락으로 남음');
  s = KS.dropSkipped(sum, KS.skipNames(jbr({ asg: { noshow: ['최넷'] } })), [{ data: { maid: '최넷', room: '2601', status: '완료' } }]);
  ok(s.unanswered.length === 2, '노쇼로 눌렀어도 본인 정비 기록이 있으면(늦게 출근 등) 빼지 않음');
  s = KS.dropSkipped(sum, KS.skipNames(null), []);
  ok(s.unanswered.length === 2, '정비보고서 앱 문서가 없는 날(엑셀)은 예전 그대로');
  s = KS.dropSkipped(sum, KS.skipNames({ src: 'xlsx', r: { 1401: ['', '박세나'] } }), []);
  ok(s.unanswered.length === 2, '앱 정비보고서가 아니면 「배정 0개」 판단 안 함');

  // ---------- 2. 화면 (가짜 store)
  const browser = await chromium.launch();
  const S0 = {};
  S0['days/' + DAY + '/keys/a1'] = { floor: 12, maid: '김하나', key: 'A', reason: '', by: '본인', who: '', at: now - 3e6, clientAt: now - 3e6, uid: 'u' };
  S0['days/' + DAY + '/keys/a2'] = { floor: 13, maid: '김하나', key: '없음', reason: '', by: '본인', who: '', at: now - 3e6, clientAt: now - 3e6, uid: 'u' };
  S0['days/' + DAY + '/keys/a3'] = { floor: 25, maid: '김하나', key: 'A', reason: '', by: '본인', who: '', at: now - 2e6, clientAt: now - 2e6, uid: 'u' };
  S0['days/' + DAY + '/recs/2501_김하나'] = { maid: '김하나', room: '2501', status: '완료', at: now - 20 * 60000 };   // 노쇼 분 옛 방을 김하나 님이 시작
  const J = { date: DAY, src: 'app', r: { 1201: ['', '김하나'], 1202: ['', '김하나'], 1301: ['', '김하나'], 2501: ['', '김하나'], 1203: ['', '이두리'], 1204: ['', '이두리'], 1401: ['', '박세나'], 1402: ['', '박세나'] },
    cards: [{ n: '김하나', u: 4 }, { n: '이두리', u: 2 }, { n: '박세나', u: 2 }], asg: { noshow: ['최넷'] } };
  for (const [lbl, withJ] of [['예전(정비보고서 앱 문서 없음)', false], ['고친 뒤', true]]) {
    const seedS = Object.assign(seed({ keys: S0 }), withJ ? { ['jbr/' + DAY]: J } : {});
    let p = await ctxOf(browser, seedS, { viewport: { width: 1288, height: 900 }, deviceScaleFactor: 1 });
    await p.goto(BASE + 'hub/keys/'); await p.waitForSelector('#pw'); await p.click('[data-who="0"]'); await p.fill('#pw', 'pw'); await p.click('[data-login]');
    await p.waitForSelector('.led');
    const t = await p.textContent('.sum4'), body = await p.textContent('body');
    if (!withJ) ok(/1\s*키 서명 누락/.test(t) && /최넷/.test(body), lbl + ': 키 대장에 최넷 누락 1 (재현) ' + t);
    else { ok(/0\s*키 서명 누락/.test(t) && !/최넷 \(25층/.test(body), lbl + ': 키 대장 누락 0 ' + t); await p.screenshot({ path: path.join(OUT, '키대장_노쇼빠짐_1288.png') }); }
    ok(!p.errs.length, '오류 없음 ' + p.errs.join(' | '));
    await p.evaluate(() => sessionStorage.clear()); await p.context().close();
    for (const w of withJ ? [1000, 1093, 1288, 1440, 390] : [1288]) {
      p = await ctxOf(browser, seedS, { viewport: { width: w, height: w === 390 ? 844 : 900 }, deviceScaleFactor: 1 });
      await p.goto(BASE + 'hub/'); await p.waitForSelector('#pw'); await p.click('[data-who="0"]'); await p.fill('#pw', 'pw'); await p.click('[data-login]');
      await p.waitForSelector('.hb-row'); await sleep(1500);
      const home = await p.textContent('main');
      if (!withJ) ok(/키 서명 누락 1명/.test(home) && /최넷 25층/.test(home), lbl + ': 첫 화면에 「키 서명 누락 1명 · 최넷 25층」 (재현)');
      else { ok(!/키 서명 누락/.test(home), lbl + ' ' + w + 'px: 첫 화면에 키 서명 누락 없음'); await p.screenshot({ path: path.join(OUT, '첫화면_고친뒤_' + w + '.png') }); }
      if (!withJ) await p.screenshot({ path: path.join(OUT, '첫화면_예전_' + w + '.png') });
      ok(!p.errs.length, '오류 없음 ' + p.errs.join(' | '));
      await p.evaluate(() => sessionStorage.clear()); await p.context().close();
    }
  }
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패');
  await browser.close();
  process.exit(fail ? 1 : 0);
})();
