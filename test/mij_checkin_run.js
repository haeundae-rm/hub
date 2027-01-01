// 🟠 미정비 입실 (2027-01-01 소장님) — node test/mij_checkin_run.js (가명)
//   정비중인 방에 전산이 들어가면 「4」로 안 바꾸고 「1」 + 「입실」. 빗자루 기록이 없던 방(608호 잠깐 녹색)은 예전처럼 4
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const NM = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라'];
// 4~13층: FAQ(1~4호) 30 공실 + 10 완료 = 40 · FOR(12~17호) 44 완료 + 16 남음 · HTL(5~11호) 공실 70 / 나머지 층 = 4(퇴실 예정)
const r = {}; let fq = 0, fo = 0;
ROOMS.forEach(x => { const f = +x.slice(0, -2), s = +x.slice(-2), nm = NM[(f + s) % 8];
  if (f > 13) { r[x] = ['4', nm, '', '', 0, 0]; return; }
  if (s <= 4) r[x] = fq++ < 30 ? ['', '', '', '', 0, 0] : ['1', nm, '', '', 1, 0];
  else if (s >= 12) r[x] = fo++ < 44 ? ['1', nm, '', '', 1, 0] : ['4', nm, '', '', 0, 0];
  else r[x] = ['', '', '', '', 0, 0]; });
r['1501'] = ['2', '가람', '', '', 0, 1]; r['1502'] = ['', '', '', '', 0, 1];   // 재실 · 연박 = 손님 있음
ROOMS.forEach(x => { if (+x.slice(0, -2) > 13) r[x] = ['4', '', '', '', 0, 0]; });   // 12/20: 위층은 배정 없음 → 오늘 배정 = 아래층 FOR 16실만

['1312','1214','1116','1317','1313','1215','1217'].forEach(k => { r[k] = ['1', r[k][1] || '가람', '', '', 0, 0]; });
r['1313'] = ['1', '나래', '린넨 회수', '비품교체', 0, 0]; // 긴 메모 · 메모 셋 · 타입 약자(1807 FAK · 1707 FAW) 칸에서도 메모 · 이름을 안 가리는지 (12/27 소장님 「메모가 길어지면 가릴라나」)
const LONG = { 1212: ['시설(욕실 배수구 냄새 점검)', '엑스트라베드 추가 요청'], 1213: ['시설', '린넨 회수, 비품교체, 우선'], 1807: ['시설(에어컨 필터 교체 작업중)', '비품교체'], 1707: ['유아침대 설치 부탁드립니다', '린넨 회수'] };
Object.keys(LONG).forEach(k => { r[k] = ['1', '가나다', LONG[k][0], LONG[k][1], 0, 0]; });
r['1216'] = ['1', '다솜', '', '', 1, 0];
const now = Date.now(), RM = { 1312: { at: now, hm: '13:03', on: true }, 1214: { at: now, hm: '12:58', on: true, pre: true }, 1313: { at: now, hm: '13:10', on: true }, 1216: { at: now, hm: '12:10', on: true }, 1317: { at: now, hm: '12:47', on: false, off: now } };
Object.keys(LONG).forEach(k => { RM[k] = { at: now, hm: '13:20', on: true }; });
const SEED = { ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r, xl: {}, cards: NM.concat('가나다').map(n => ({ n, u: '9' })), groups: [], roster: NM.concat('가나다') },
  ['exitw/' + TODAY]: { date: TODAY, rooms: { 1312: { hm: '11:00', at: now, from: '재실' }, 1313: { hm: '11:00', at: now, from: '재실' } } },
  'exitw/hb': { at: now, n: 417, ok: true, msg: '', ver: '0.7.0', vc: 95 }, 'maidpos/now': { day: TODAY, at: now, ver: '0.7.0', rooms: RM } };
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const open = async (W, seed) => {
    const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: W, height: 1100 }, deviceScaleFactor: 2 });
    await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, seed || SEED);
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
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
    await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(800);
    return { ctx, p };
  };


  const t = Date.now(), M = 6e4, sd = JSON.parse(JSON.stringify(SEED)), put = (k, a) => { sd['jbr/' + TODAY].r[k] = a; };
  put('1312', ['4', '가람', '', '', 0, 0]); put('1214', ['4', '나래', '', '', 0, 0]); put('1313', ['4', '다솜', '린넨 회수', '비품교체', 0, 0]); put('1215', ['2', '라온', '', '', 0, 0]); put('1807', ['4', '마루', '', '', 0, 0]); put('1217', ['1', '바다', '', '', 0, 0]); put('1317', ['1', '사랑', '우선', '', 0, 0]); put('1315', ['1', '마루', '우선', '', 0, 0]);
  const ex = a => ({ hm: '13:00', at: t - a * M, from: '재실' });
  sd['exitw/' + TODAY].rooms = { 1312: ex(40), 1214: ex(5), 1313: ex(40), 1215: ex(40), 1807: ex(40), 1217: ex(40), 1317: ex(40) };
  sd['maidpos/now'].rooms = { 1312: { at: t - 20 * M, hm: '13:20', on: true }, 1313: { at: t - 20 * M, hm: '13:20', on: false, off: t - 2 * M }, 1215: { at: t - 20 * M, hm: '13:20', on: true }, 1807: { at: t - 20 * M, hm: '13:20', on: true } };
  const { p } = await open(1288, sd), J = k => p.evaluate(o => window.__seed['jbr/' + o.d].r[o.k], { d: TODAY, k }), XR = k => p.evaluate(o => window.__seed['exitw/' + o.d].rooms[o.k], { d: TODAY, k });
  await sleep(4000); for (const k of ['1312', '1214', '1313', '1215', '1807']) ok((await J(k))[0] === '1', k + ' 퇴실 감지 → 1');
  await p.evaluate(o => { const R = window.__seed['exitw/' + o.d].rooms; Object.keys(R).forEach(k => { R[k] = Object.assign({}, R[k], { rv: { hm: '13:40', at: Date.now(), to: '재실' } }); }); window.__fsFire(); }, { d: TODAY }); await sleep(4500);
  const look = () => p.evaluate(() => { const o = {}; document.querySelectorAll('#gridbox .c[data-i]').forEach(c => { const m = c.querySelector('.mkc.gin'), g = c.querySelector('.xwc.gin'); if (m || g) { const a = c.getBoundingClientRect(), hit = m && [...c.querySelectorAll('.no,.nm')].some(n => { const r = document.createRange(); r.selectNodeContents(n); const x = r.getBoundingClientRect(), y = m.getBoundingClientRect(); return x.right > y.left + 1 && x.bottom > y.top + 1 && x.left < y.right - 1 && x.top < y.bottom - 1; }); o[c.querySelector('.no').childNodes[0].textContent.trim()] = { t: m ? m.textContent : '', hit: !!hit, out: !!m && m.getBoundingClientRect().left < a.left }; } }); return o; });
  let L = await look();
  ok((await J('1312'))[0] === '1' && (await XR('1312')).rap === 'mi' && L['1312'] && L['1312'].t === '입실 13:40', '1312 청소중이던 방 → 「1」 그대로 + 「입실 13:40」', L);
  ok((await J('1313'))[0] === '1' && L['1313'] && !L['1313'].t, '1313 메모 있는 방 → 「1」 그대로 + 주황 테두리만');
  ok((await J('1214'))[0] === '4' && (await XR('1214')).rap === '1' && !L['1214'], '1214 빗자루 없던 방 → 예전처럼 「4」');
  ok((await J('1215'))[0] === '2' && !L['1215'], '1215 재실이던 방 → 「2」로');
  ok((await J('1217'))[0] === '1' && L['1217'], '1217 사람이 1로 둔 방도 「입실」 표시');
  const ani = k => p.evaluate(k => { const c = [...document.querySelectorAll('.c[data-i]')].find(c => c.querySelector('.no').textContent.startsWith(k)); const s = getComputedStyle(c); return s.animationName + '|' + s.boxShadow; }, k);
  ok(/^none\|.*inset/.test(await ani('1317')) && /^glow\|/.test(await ani('1315')), '우선정비 방도 손님이 들면 안 깜빡임, 그냥 우선정비 방은 그대로 ' + (await ani('1317')));
  for (const W of [1000, 1093, 1288, 1440]) { await p.setViewportSize({ width: W, height: 1100 }); await sleep(500); L = await look(); ok(Object.values(L).length === 5 && Object.values(L).every(x => !x.hit && !x.out), W + 'px: 표시가 번호 · 이름을 안 가림 ' + JSON.stringify(L));
    await p.evaluate(() => { const c = [...document.querySelectorAll('.c[data-i]')].find(c => c.querySelector('.no').textContent.startsWith('1312')); c.scrollIntoView({ block: 'center' }); }); await sleep(300); await p.screenshot({ path: path.join(OUT, '미정비입실_' + W + 'px.png') }); }
  // 1/1 2502호: 옛 버전 창이 같은 순간 4로 되돌림
  await p.evaluate(o => { window.__seed['jbr/' + o.d].r['1312'][0] = '4'; window.__seed['jbr/' + o.d].r['1807'][0] = '4'; const R = window.__seed['exitw/' + o.d].rooms; R['1312'].rap = '1'; ['1312', '1807'].forEach(k => { R[k].rv.at = Date.now(); }); window.__fsFire(); }, { d: TODAY });
  await sleep(4000); ok((await J('1312'))[0] === '4', '옛 창이 되돌림 → 잠깐 4'); await sleep(8500); ok((await J('1312'))[0] === '1' && (await J('1807'))[0] === '1' && (await look())['1312'], '몇 초 뒤 「1」과 「입실」로 바로잡음');
  await p.evaluate(o => { const d = window.__seed['jbr/' + o.d]; d.r['1312'] = ['1', '가람', '', '', 1, 0]; window.__fsFire(); }, { d: TODAY }); await sleep(800); ok(!(await look())['1312'], '정비완료하면 표시 사라짐');
  await p.evaluate(o => { const R = window.__seed['exitw/' + o.d].rooms; R['1807'] = { hm: '14:30', at: Date.now(), from: '재실' }; window.__fsFire(); }, { d: TODAY }); await sleep(800); ok(!(await look())['1807'], '그 손님이 다시 퇴실하면 표시 사라짐');
  ok(!p.errs.length, '화면 오류 없음 ' + p.errs.join()); await b.close();
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
