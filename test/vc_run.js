// 🏨 지금 VC(전체 공실) 실시간 (2026-12-20 소장님) — node test/vc_run.js (가명)
//   판독 PC 가 exitw/hb.vc = 인디게이터 흰색 칸 수 → 정비보고서 머리줄 「VC n」, 80 이하 보통 · 59 이하 부족, 3분 넘게 소식 없으면 숨김
//   판독 PC 가 exitw/{날}.jh = { at, s, ok } 를 쓰면 사람이 안 넣어도 그 숫자로 부족 계산 · 사람이 더 나중에 넣으면 사람 것 · 15분 넘으면 (오래됨)
//   ① 빈 띠 → 「도착 예정 넣기」 → 한 줄 붙여 넣기 → 저장 → 타입별 부족 수 (큰 순) ② 방 완료하면 바로 줄어듦 ③ 치는 중 다시 그려져도 안 지워짐 ④ 4가지 폭 + 휴대폰 사진
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const SHIFT = h => Date.parse(TODAY + 'T' + h + ':00+09:00') - Date.now(), PM = SHIFT('14:30');   // 시계를 오늘 14:30 으로 (VC 진단은 12시부터)
const CLK = off => { const D = Date, m = off; window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + m); } static now() { return D.now() + m; } }; };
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
const SEED = { ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r, xl: {}, cards: NM.map(n => ({ n, u: '9' })), groups: [], roster: NM },
  'exitw/hb': { at: Date.now() + PM, n: 417, ok: true, msg: '', ver: '0.6.2', vc: 95 } };
const OUTD = process.env.OUT || '/tmp/vc'; fs.mkdirSync(OUTD, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const open = async (W, off = PM) => {
    const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: W, height: 1000 } });
    await ctx.addInitScript(CLK, off);
    await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, SEED);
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
  const setVc = (p, o) => p.evaluate(o => { window.__seed['exitw/hb'] = Object.assign({}, window.__seed['exitw/hb'], o); window.__fsFire && window.__fsFire(); }, o);
  for (const W of [1000, 1093, 1288, 1440]) { const { ctx, p } = await open(W);
    const h0 = (await p.locator('.hrow').boundingBox()).height;
    let top = await p.locator('#arrTop').innerText();
    ok(await p.locator('#arrTop').isVisible() && /VC\s*95/.test(top) && /여유/.test(top), W + 'px 도착 예정 안 넣어도 머리줄에 「VC 95」 (81 넘으면 초록 「여유」): ' + top.replace(/\s+/g, ' '));
    await setVc(p, { at: Date.now() + PM, vc: 80 }); await sleep(500);
    top = await p.locator('#arrTop').innerText(); ok(/VC\s*80\s*보통/.test(top) && await p.locator('#arrTop .vc.l1').count() === 1, '80 → 「VC 80 보통」 (노랑)');
    await p.screenshot({ path: OUTD + '/보통_' + W + 'px.png', clip: { x: 0, y: 0, width: W, height: 120 } });
    await setVc(p, { at: Date.now() + PM, vc: 59 }); await sleep(500);
    top = await p.locator('#arrTop').innerText(); ok(/VC\s*59\s*부족/.test(top) && await p.locator('#arrTop .vc.l2').count() === 1, '59 → 「VC 59 부족」 (빨강)');
    const hb = await p.locator('.hrow').boundingBox(), tb = await p.locator('#arrTop').boundingBox();
    ok(tb.x + tb.width <= W + 1 && Math.abs(hb.height - h0) < 4, W + 'px 머리줄 안 넘침 · 줄 수 그대로');
    await p.screenshot({ path: OUTD + '/부족_' + W + 'px.png', clip: { x: 0, y: 0, width: W, height: 120 } });
    await setVc(p, { at: Date.now() + PM, vc: 60 }); await sleep(500); ok(/VC\s*60\s*보통/.test(await p.locator('#arrTop').innerText()), '60 → 아직 「보통」');
    await setVc(p, { at: Date.now() + PM - 4 * 60e3, vc: 60 }); await sleep(500); ok(await p.locator('#arrTop').isHidden(), '4분 전 숫자(판독 PC 멈춤) → VC 안 보임 (옛 숫자로 판단 막기)');
    await setVc(p, { at: Date.now() + PM, vc: 70, ok: false }); await sleep(500); ok(await p.locator('#arrTop').isHidden(), '판독 PC 가 못 읽음(ok:false) → 안 보임');
    await setVc(p, { at: Date.now() + PM, vc: 72, ok: true }); await sleep(500);
    if (W === 1440) { await p.click('.cards .arb'); await sleep(200); await p.click('.arrb [data-arr]'); await sleep(200); await p.fill('#arrpaste', 'HTL 60 20 5 / FOR 30 10 3 / FAQ 10 8 1'); await sleep(100); await p.click('[data-arrsave]'); await sleep(500);
      const bar = await p.locator('.arrb').innerText(); top = await p.locator('#arrTop').innerText();
      ok(/VC\s*72\s*보통/.test(bar) && /🧭 먼저 정비/.test(bar) && /VC\s*72/.test(top) && /먼저/.test(top), '도착 예정 넣으면 띠 맨 앞 · 머리줄에 VC + 「먼저 정비」 내비: ' + bar.replace(/\s+/g, ' ').slice(0, 160));
      await p.screenshot({ path: OUTD + '/내비_VC_1440.png', clip: { x: 0, y: 0, width: 1440, height: 340 } }); }
    ok(!p.errs.length, W + 'px 오류 없음 ' + (p.errs[0] || '')); await ctx.close(); }
  { const am = SHIFT('11:59') + 35e3, { ctx, p } = await open(1288, am); await setVc(p, { at: Date.now() + am, vc: 9 }); await sleep(400); let t = await p.locator('#arrTop').innerText();   // 11:59:35 → 잠시 뒤 12시
    ok(/VC\s*9/.test(t) && !/여유|보통|부족/.test(t) && await p.locator('#arrTop .vc.ln').count() === 1, '12시 전 → 숫자만, 색 없음: ' + t.replace(/\s+/g, ' '));
    await p.screenshot({ path: OUTD + '/오전_1288px.png', clip: { x: 0, y: 0, width: 1288, height: 120 } });
    await p.waitForSelector('#arrTop .vc.l2', { timeout: 65e3 }); ok(/VC\s*9\s*부족/.test(await p.locator('#arrTop').innerText()), '12시가 지나면 켜 둔 화면도 저절로 「부족」'); await ctx.close(); }
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
