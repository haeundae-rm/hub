// 허브 첫 화면: 오래 띄워 둬도 헛경고 없음 · 확인할 것이 많아도 아래 칸 글자가 안 겹침 (2026-12-27) — node test/home_fit_run.js  (가명 · 만든 자료, 시계 흉내)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = '/tmp/home_fit'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const D = '2026-12-27', at = h => Date.parse(D + 'T' + h + ':00+09:00');
const rooms = Array.from({ length: 367 }, (_, i) => ({ room: String((4 + i % 28) * 100 + 5 + Math.floor(i / 28)), name: '메이드' + i % 40 }));
function seed(many) {
  const s = { 'meta/relay': { ok: true, at: at('10:22') }, 'sup_meta/relay': { ok: true, at: at('10:20') }, 'meta/rsync_srv': { mode: 'live', runMode: 'live', state: 'ok', at: at('10:23') },
    'uploads/latest': { date: D, state: 'done', doneAt: at('08:20'), who: '소장', rooms: 367, maids: 40 }, ['days/' + D]: { maids: Array.from({ length: 40 }, (_, i) => '메이드' + i) },
    ['uploads/rep_' + D]: { rooms }, ['sup/' + D]: { plan: [{ d: D, w: '정비보조A', m: '메이드1', n: 10, r: '405' }] }, ['errors/e1']: { day: D, name: '메이드1' } };
  [1, 2, 3].forEach(i => { s['lost/x' + i] = { date: D, room: '50' + i, item: '우산', chk: false, at: at('09:4' + i) }; });
  rooms.slice(0, 27).forEach((x, i) => { s['days/' + D + '/recs/r' + i] = { room: x.room, maid: x.name, status: many && i < 4 ? '이상' : '완료', issues: many && i < 4 ? ['욕실'] : [], memo: '', at: at('09:10') + i * 15e4 }; });
  if (many) { s['meta/relay'].at = s['sup_meta/relay'].at = s['meta/rsync_srv'].at = at('09:50'); s['leave_apps/a'] = { status: '대기', deleted: false }; }
  return s;
}
(async () => {
  const b = await chromium.launch();
  const open = async (w, h, many, tweak, hm = '10:23') => {
    const c = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: w, height: h } });
    await c.addInitScript(s => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' })); }, tweak ? tweak(seed(many)) : seed(many));
    await c.route('**/*', route => {
      const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      const [app, ...x] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = x.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : /\.css$/.test(file) ? 'text/css' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
    });
    await c.clock.install({ time: at(hm) });
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); await p.goto(BASE + 'hub/'); await p.clock.runFor(4000); await p.waitForSelector('.hb7-hero .dn', { timeout: 15000 }); await p.clock.runFor(2000); return p;
  };
  const todo = p => p.evaluate(() => Array.from(document.querySelectorAll('.hm-todo li b'), x => x.textContent));
  const redraw = async p => { await p.evaluate(() => { location.hash = '#apps'; }); await p.clock.runFor(300); await p.evaluate(() => { location.hash = ''; }); await p.clock.runFor(1000); };
  console.log('① 한참 띄워 두기: 서버가 멀쩡하면 헛경고 없음, 진짜 멈추면 뜸');
  let p = await open(1440, 900);
  ok(!(await todo(p)).some(x => /멈/.test(x)), '처음: 멈춤 경고 없음');
  let seen = [];
  for (let m = 1; m <= 25; m++) {
    await p.evaluate(() => { const n = Date.now(); window.__seed['meta/rsync_srv'].at = window.__seed['meta/relay'].at = window.__seed['sup_meta/relay'].at = n; });
    await p.clock.runFor(60e3); await redraw(p);
    seen.push(...(await todo(p)).filter(x => /멈/.test(x)));
  }
  ok(!seen.length, '25분 동안 1분마다 다시 그려도 멈춤 경고 없음 ' + seen.slice(0, 2).join(' / '));
  for (let m = 0; m < 12; m++) await p.clock.runFor(60e3);
  await redraw(p);
  ok((await todo(p)).some(x => /서버 연동이 \d+분째 멈췄어요/.test(x)), '진짜로 멈추면 12분 안에 경고: ' + (await todo(p))[0]);
  ok(!p.errs.length, '오류 없음 ' + p.errs.join()); await p.context().close();
  console.log('② 확인할 것이 많아도 글자가 안 겹침');
  for (const [w, h] of [[1000, 800], [1093, 800], [1120, 900], [1288, 860], [1288, 800], [1440, 900], [1920, 1032]]) {
    p = await open(w, h, true);
    const r = await p.evaluate(() => {
      const R = e => e.getBoundingClientRect(); let ov = 0;
      document.querySelectorAll('.hb-list').forEach(l => { const L = Array.from(l.querySelectorAll('.hb-tx')); L.forEach((x, i) => { if (R(x).bottom > (L[i + 1] ? R(L[i + 1]).top : R(l).bottom) + 1) ov++; }); });
      document.querySelectorAll('.hb-pf *, .hb7-k *').forEach(e => { if (!e.closest('svg') && e.clientWidth && getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 1) ov++; });
      const c = document.querySelector('.hm-todo'), u = c.querySelector('ul'), q = x => R(document.querySelector(x)), hero = q('.hb7-hero'), r = q('.hb7-r'), m = q('.hb-m'), l = q('.hb-l'), f = q('.foot'), t = q('.top');
      return { ov, n: c.querySelectorAll('li').length, hit: r.top < hero.bottom - 1 || m.top < r.bottom - 1 || l.top < r.bottom - 1 || R(c).bottom > l.bottom + 1 || m.bottom > f.top + 1, wide: Math.round(hero.width) === innerWidth && hero.top <= t.top + 1, sc: u.scrollHeight - u.clientHeight, can: getComputedStyle(u).overflowY, page: document.documentElement.scrollHeight - innerHeight };
    });
    ok(!r.ov && !r.hit && r.wide && r.page <= 0 && (r.sc < 2 || r.can === 'auto'), w + '×' + h + ' ' + JSON.stringify(r));
    await p.screenshot({ path: OUT + '/' + w + 'x' + h + '.png' }); await p.context().close();
  }
  console.log('③ 최근 소식: 남는 자리에 온전히 들어가는 줄만, 없으면 숨김');
  // 확인할 것을 0 ~ 8줄로 바꿔 가며 (진짜 줄을 복사) 다시 맞춤
  const look = p => p.evaluate(() => {
    const R = e => e.getBoundingClientRect(), l = document.querySelector('.hb7 .hb-l'), nw = l.querySelector('.hb-n'), vis = nw.offsetHeight > 0, all = Array.from(nw.querySelectorAll('li')), L = all.filter(x => x.offsetHeight), u = l.querySelector('.hm-todo ul');
    const prev = Array.from(l.children).filter(x => x !== nw && x.offsetHeight).pop(), end = L.length ? L[L.length - 1] : nw;
    return { vis, all: all.length, n: L.length, first: !L.length || L[0] === all[0], cut: vis && R(end).bottom > R(nw).bottom + 1, out: vis && innerWidth >= 1000 && R(nw).bottom > R(l).bottom + 1, left: Math.round(R(l).bottom - R(prev).bottom), scroll: !!u && u.scrollHeight > u.clientHeight + 1 };
  });
  for (const [w, h] of [[900, 800], [1000, 800], [1093, 800], [1288, 800], [1440, 900], [1920, 1032]]) {
    p = await open(w, h, false); const seq = [];
    for (let k = 1; k <= 9; k++) {
      await p.evaluate(k => { const u = document.querySelector('.hm-todo ul'); while (u.children.length > k) u.lastChild.remove(); while (u.children.length < k) u.appendChild(u.children[0].cloneNode(true)); window.dispatchEvent(new Event('resize')); }, k);
      await p.clock.runFor(200); const r = await look(p); seq.push(r);
      if ((w === 1440 || w === 1288) && r.vis && r.n < r.all && !seq.shot) { seq.shot = 1; await p.screenshot({ path: OUT + '/news_part_' + w + '.png' }); }
      if (w === 1440 && !r.vis && !seq.hid) { seq.hid = 1; await p.screenshot({ path: OUT + '/news_hide_' + w + '.png' }); }
    }
    const nn = seq.map(r => r.vis ? r.n : 0), wide = w >= 1000;
    ok(seq.every(r => !r.cut && !r.out && r.first), w + ' 잘린 줄 없음 · 새 소식부터 · 줄 수 ' + nn.join(','));
    if (wide) { ok(nn.every((n, i) => !i || n <= nn[i - 1]) && nn[8] === 0 && nn.some(n => n > 0 && n < seq[0].all), w + ' 자리가 줄면 줄 수도 줄고 끝에는 숨음');
      ok(seq.every(r => r.vis || r.left < 100), w + ' 숨었을 때 남는 자리는 한 줄도 못 넣을 만큼 ' + seq.filter(r => !r.vis).map(r => r.left)); ok(seq.every(r => !(r.vis && r.scroll)), w + ' 소식 때문에 확인할 것이 눌리지 않음'); }
    else ok(nn.every(n => n === seq[0].all), w + ' 한 줄 배치에서는 소식 전부');
    ok(!p.errs.length, '오류 없음 ' + p.errs.join()); await p.context().close();
  }
  console.log('④ VC 단어 (2027-01-02 소장님): 81 이상 여유 · 60~80 보통 · 59 이하 부족, 12시 전에는 숫자만');
  for (const [w, vc, word, hm = '14:30'] of [[1000, 9, '부족'], [1093, 59, '부족'], [1288, 60, '보통'], [1288, 80, '보통'], [1440, 81, '여유'], [1440, 9, '부족'], [390, 134, '여유'], [1288, 9, '', '11:58']]) {
    p = await open(w, w === 390 ? 844 : 900, false, s => Object.assign(s, { 'exitw/hb': { at: at(hm), n: 417, ok: true, vc }, ['meta/vcmax_' + D]: { date: D, vc: 134, at: at('10:20'), from: at('06:10') } }), hm);
    const r = await p.evaluate(() => { const e = document.querySelector('.hb7-k .fl-vc'), R = e.getBoundingClientRect(); return { t: e.innerText.replace(/\s+/g, ' '), fit: [...e.querySelectorAll('b,i,small')].every(x => { const r = x.getBoundingClientRect(); return r.right <= R.right + 1 && r.bottom <= R.bottom + 1; }) }; });
    ok(new RegExp('^전체 공실 VC ' + vc + (word ? ' ?' + word : '') + ' 체크인 전 최대 134$').test(r.t.trim()) && r.fit, w + ' ' + r.t); await p.locator('.hb7-k').screenshot({ path: OUT + '/vc_' + w + '_' + vc + (word ? '' : '_오전') + '.png' }); await p.context().close();
  }
  console.log('⑤ 진행 그래프 아래 우선정비 · 늦은퇴실 숫자가 몰려도 서로 안 가림 · 칸 밖으로 안 나감 (2027-01-02)');
  const many = s => { const P = (t, n) => ({ name: '단체', rooms: Array.from({ length: n }, (_, i) => '' + i), until: t, at: at('09:30') }), L = {}; ['12:00', '12:10', '13:00', '13:30', '14:00', '14:00', '19:50'].forEach((t, i) => { L['60' + i] = { at: t, set: at('09:10') }; });
    return Object.assign(s, { ['meta/prio_' + D]: { list: [P('08:10', 4), P('12:00', 3), P('12:05', 12), P('12:10', 2), P('13:30', 2), P('14:00', 18), P('19:50', 11), P('20:00', 10)] }, ['meta/late_' + D]: { rooms: L } }); };
  for (const w of [390, 700, 1000, 1093, 1288, 1440, 1847]) {
    p = await open(w, w === 390 ? 844 : 900, false, many, '13:04');
    const r = await p.evaluate(() => { const c = document.querySelector('.fl-c').getBoundingClientRect(), E = [...document.querySelectorAll('.fl-ev')]; let hit = 0, out = 0;
      E.forEach(ev => { const L = [...ev.children].map(x => x.getBoundingClientRect()); L.forEach((a, i) => { if (a.right > c.right + 1 || a.left < c.left - 1) out++; L.slice(i + 1).forEach(q => { if (a.left < q.right - .5 && q.left < a.right - .5) hit++; }); }); });
      return { lanes: E.length, n: E.map(x => x.children.length - 1).join(), hit, out }; });
    ok(r.lanes === 2 && r.n === '8,4' && !r.hit && !r.out, w + ' ' + JSON.stringify(r)); await p.locator('.hb-pf').screenshot({ path: OUT + '/tags_' + w + '.png' }); await p.context().close();
  }
  console.log('⑥ 마지막 방 시각 · 층별 남은 방 수가 늘 보임, 한 글자만 떨어지는 줄 없음 (2027-01-02)');
  for (const w of [390, 1000, 1093, 1288, 1440]) {
    p = await open(w, w === 390 ? 844 : 900, true, null, '13:04');
    const r = await p.evaluate(() => { const A = [...document.querySelectorAll('.hb7-tw a')], wide = innerWidth >= 1000, n = x => { const m = /(\d+)\/(\d+)/.exec(x.querySelector('em').textContent); return m ? m[2] - m[1] : null; };
      return { ls: (document.querySelector('.fl-s .ls') || {}).innerText, bad: A.filter(x => { const s = x.querySelector(wide ? 's' : 'em'), b = s.getBoundingClientRect(), v = n(x); return !b.width || s.scrollWidth > x.clientWidth + 1 || (wide && v !== null && s.textContent !== (v ? '' + v : '✓')); }).length, all: A.length,
        tail: [...document.querySelectorAll('.hm-todo small')].filter(e => { const t = e.firstChild, g = document.createRange(); g.setStart(t, t.length - 2); g.setEnd(t, t.length); return g.getClientRects().length > 1; }).length }; });
    ok(/마지막 방은 \d+:\d\d쯤/.test(r.ls) && r.all === 28 && !r.bad && !r.tail, w + ' ' + JSON.stringify(r)); await p.context().close();
  }
  await b.close(); console.log('\n통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
