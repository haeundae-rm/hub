// 🧰 메모 → 정비보조 작업 (2026-12-15 소장님 「비품교체 객실을 정비보조 앱 작업으로」) — node test/actmk_run.js (가명 · hub · dirty 저장소가 나란히)
//   ① 카드 줄 끝 「🧰 정비보조 작업」 → 비품교체가 먼저 골라짐 · 층별 방 ② 만들기 → acts/A{오늘}-n 생기고 정비 지원 act.js 로 읽으면 바로 그 방들
//   ③ 같은 이름 진행 중이면 막음 ④ 다른 메모 고르기 · 이름 바꾸기 ⑤ 휴대폰 폭
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), dirty: process.env.DIRTY || path.resolve(__dirname, '../../dirty') };
const BASE = 'https://haeundae-rm.github.io/';
const OUT = process.env.OUT || '/tmp';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), ID0 = 'A' + TODAY.slice(2).replace(/-/g, '');
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const NM = ['가람', '나래', '다솜', '라온'];
const r = {}; ROOMS.forEach(x => { r[x] = ['4', NM[+x % 4], '', '', 0, 0]; });
const BP = ['1207', '1208', '1209', '1307', '1308', '2312', '3107'];   // 비품교체
BP.forEach(x => { r[x] = ['', '', '비품교체', '', 0, 1]; });
r['905'] = ['1', '가람', '', '침대 이동', 0, 0]; r['906'] = ['1', '나래', '', '침대 이동', 0, 0];
const SEED = { ['jbr/' + TODAY]: { date: TODAY, src: 'app', rooms: ROOMS, r, xl: {}, cards: NM.map(n => ({ n, u: '9' })), groups: [], roster: NM },
  [`acts/${ID0}-1`]: { name: '다른 작업', status: '진행', exclText: '', color: '민트' } };
(async () => {
  const b = await chromium.launch();
  const open = async (W, mobile) => {
    const ctx = await b.newContext(Object.assign({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: W, height: 1000 } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
    await ctx.addInitScript(s => { window.__seed = s; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, SEED);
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
    const p = await ctx.newPage(); p.errs = []; p.on('dialog', x => { p.asked = x.message(); x.accept(); }); p.on('pageerror', e => p.errs.push(String(e)));
    await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 }); await sleep(600);
    return { ctx, p };
  };
  const yes = async p => { await sleep(800); };   // 확인 창 = 브라우저 기본 창 → 아래 dialog 에서 「확인」
  { const { ctx, p } = await open(1440);
    ok(await p.locator('.cards .amb').count() === 1, '카드 줄 끝에 「🧰 정비보조 작업」 단추');
    await p.click('.cards .amb'); await sleep(300);
    const on = await p.locator('.amp .amw button.on').innerText().catch(() => '');
    ok(/비품교체\s*7/.test(on), '열면 비품교체(7실)가 먼저 골라짐: ' + on);
    ok(/12F 07·08·09/.test(await p.locator('.amp .aml').innerText()), '층별 방: ' + (await p.locator('.amp .aml').innerText()).replace(/\s+/g, ' '));
    ok(await p.inputValue('#amname') === (+TODAY.slice(5, 7)) + '월' + (+TODAY.slice(8)) + '일 비품교체', '작업 이름 기본값 「M월D일 비품교체」');
    await p.screenshot({ path: OUT + '/am_1.png', clip: { x: 0, y: 0, width: 1440, height: 520 } });
    await p.click('[data-amgo]'); await yes(p);
    const A = await p.evaluate(async id => { const S = await import('/rm/app/store.js'); return S.get('acts/' + id); }, ID0 + '-2');
    ok(A && A.status === '진행' && A.start === TODAY && A.due === TODAY && A.name.endsWith('비품교체'), '저장: acts/' + ID0 + '-2 (진행 · 오늘) — 있던 -1 은 건너뜀');
    const got = await p.evaluate(t => (window.actExcl.roomsX || window.actExcl.rooms).filter(x => !window.actExcl.parse(t).includes(x)), A ? A.exclText : '');
    ok(got.slice().sort().join() === BP.slice().sort().join(), '정비 지원 act.js 로 읽으면 대상 = 비품교체 7실: ' + got.join(' ') + ' · 제외 글 ' + (A ? A.exclText.length : 0) + '자');
    ok(A && !/\+410/.test(A.exclText), '4층 엘베홀(덤 칸 410)은 대상에 안 들어감 (12/22 30실 → 31실 사례)');
    ok(/만들었어요 \(A\d{6}-2\)/.test(await p.locator('.amp .amok').innerText().catch(() => '')), '완료 안내 줄');
    await sleep(300);
    ok(/이미 진행 중/.test(await p.locator('.amp').innerText()), '만든 뒤엔 「이미 진행 중」 안내');
    await p.click('[data-amgo]'); await yes(p);
    ok(/이미 진행 중이에요 \(A\d{6}-2\)/.test(await p.locator('.amp .amerr').last().innerText()), '같은 이름 한 번 더 → 막음');
    ok(await p.evaluate(async id => { const S = await import('/rm/app/store.js'); return !(await S.get('acts/' + id)); }, ID0 + '-3'), '두 번째 작업은 안 생김');
    await p.click('.amp [data-amw="침대 이동"]'); await sleep(200);
    ok(/9F 05·06/.test(await p.locator('.amp .aml').innerText()), '다른 메모(침대 이동) 고르면 그 방');
    await p.fill('#amname', '침대 원위치 확인'); await p.evaluate(() => window.JBR.redraw()); await sleep(150);
    ok(await p.inputValue('#amname') === '침대 원위치 확인', '이름 고치는 중 다시 그려져도 그대로');
    await p.click('[data-amgo]'); await yes(p);
    const B = await p.evaluate(async id => { const S = await import('/rm/app/store.js'); return S.get('acts/' + id); }, ID0 + '-3');
    ok(B && B.name === '침대 원위치 확인', '고친 이름으로 저장 (-3)');
    ok(p.errs.length === 0, '화면 오류 없음 ' + p.errs.join(' / '));
    await p.screenshot({ path: OUT + '/am_2.png', clip: { x: 0, y: 0, width: 1440, height: 520 } });
    await ctx.close(); }
  { const { ctx, p } = await open(390, true); await p.click('[data-mv="m"]'); await sleep(200);
    await p.click('.cards .amb'); await sleep(300);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '휴대폰 폭: 가로 넘침 없음');
    await p.locator('.amp').screenshot({ path: OUT + '/am_m.png' }); await ctx.close(); }
  await b.close(); console.log('\n' + pass + ' 통과 · ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
