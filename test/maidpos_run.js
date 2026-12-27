// 🧹 「청소중」 빗자루 → 정비보고서 작은 표시 (2026-12-27 소장님) — node test/maidpos_run.js (가명)
//   판독 PC 가 maidpos/now = { day, at, rooms: { 호실: { at, hm, on, pre, off } } } → 정비가 안 끝난 방 칸 오른쪽 아래 「🧹 13:03」
//   ① 켜진 방만 · 완료한 방과 꺼진 방은 없음 · 메모 있는 칸은 그림만 ② 소식 8분 끊김 · 어제 것 → 안 보임 ③ 규칙 v62 전(읽기 거절) → 나머지 그대로 ④ 네 폭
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

  const marks = p => p.evaluate(() => { const o = {}; document.querySelectorAll('#gridbox .c[data-i]').forEach(c => { const m = c.querySelector('.mkc'); if (m) o[c.querySelector('.no').childNodes[0].textContent.trim()] = m.textContent + '|' + m.title; }); return o; });
  const seedWith = pos => { const s = Object.assign({}, SEED); if (pos) s['maidpos/now'] = pos; else delete s['maidpos/now']; return s; };
  await Promise.all([1000, 1093, 1288, 1440].map(async W => {
    const { p } = await open(W); const m = await marks(p);
    ok(Object.keys(m).sort().join() === '1212,1213,1214,1312,1313,1707,1807', W + 'px 켜진 방만 (완료 1216 · 꺼진 1317 없음) ' + Object.keys(m));
    ok(m['1312'].startsWith('13:03|') && m['1313'].startsWith('|') && /13:10 시작/.test(m['1313']) && /12:58 이전부터/.test(m['1214']), W + 'px 시각 · 메모 칸은 그림만 · 「이전부터」');
    const bad = await p.evaluate(() => [...document.querySelectorAll('#gridbox .mkc')].filter(e => { const a = e.getBoundingClientRect(), c = e.closest('.c'), q = c.getBoundingClientRect(); if (a.left < q.left || a.right > q.right + .5 || a.bottom > q.bottom + .5) return true;
      return [...c.querySelectorAll('.nm,.no,.mm span')].some(x => { const g = document.createRange(); g.selectNodeContents(x); const z = g.getBoundingClientRect(); return z.right > a.left + 1 && z.bottom > a.top + 2 && z.top < a.bottom; }); }).map(e => e.closest('.c').textContent));
    ok(!bad.length, W + 'px 이름 · 호수 · 메모와 안 겹치고 칸 밖으로 안 나감 ' + bad.join(' / '));
    ok(!p.errs.length, W + 'px 오류 없음 ' + p.errs.join('/').slice(0, 200));
    const y = await p.evaluate(() => { const c = [...document.querySelectorAll('#gridbox .c[data-i]')].find(x => x.querySelector('.no').textContent.startsWith('1513')); c.scrollIntoView({ block: 'center' }); return 1; }); await sleep(150);
    await p.screenshot({ path: path.join(OUT, 'maidpos_jbr_' + W + '.png') });
  }));
  const [a, c, d] = await Promise.all([open(1288, seedWith({ day: TODAY, at: now - 9 * 60e3, rooms: RM })), open(1288, seedWith({ day: '2020-01-01', at: now, rooms: RM })), open(1288, seedWith(null))]);
  ok(!Object.keys(await marks(a.p)).length, '판독 PC 소식 9분 끊김 → 안 보임'); ok(!Object.keys(await marks(c.p)).length, '지난 날 것 → 안 보임'); ok(!Object.keys(await marks(d.p)).length && !d.p.errs.length, '자료가 없을 때 → 나머지 그대로');
  await b.close(); console.log('결과: ' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
