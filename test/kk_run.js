// 💬 카톡 신고 정리창 시험 (2026-12-30) — node test/kk_run.js [사진 폴더]   (화면 없는 PC 는 xvfb-run -a 로. 예시 글만)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: process.env.HUB || path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/', OUT = process.argv[2] || '';
let pass = 0, fail = 0; const ok = (c, l, x) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l + (c || x === undefined ? '' : ' → ' + JSON.stringify(x))); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fmt = k => new Date(Date.now() + 9 * 3600e3 + k * 864e5).toISOString().slice(0, 10), DAY = fmt(0);
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const SEED = { ['jbr/' + DAY]: { date: DAY, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map((r, i) => [r, ['4', '가람', i < 3 ? '*예시 중요 메모' : '', '', 1, 0]])), xl: {}, cards: [], groups: [], roster: ['가람'], at: Date.now() } };
(async () => {
  const b = await chromium.launch({ headless: !process.env.DISPLAY });
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1440, height: 850 } });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE.slice(0, -1) });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; sessionStorage.setItem('fu', JSON.stringify({ uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', anon: false, email: 'unieshaeundae+hk@gmail.com' })); }, SEED);
  await ctx.route('**/*', route => {
    const u = route.request().url(); if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split(/[?#]/)[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    return route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) });
  });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { window.__fakeKkAI = async t => { await new Promise(r => setTimeout(r, 120)); return { s: /406/.test(t) ? '406호 이불피 3장 요청 - 룸메이드' : /2510/.test(t) ? '2510호 창문 방풍지 떨어짐, 확인 부탁드립니다' : '1204호 배수구 뚜껑 없음, 확인 부탁드립니다' }; }; });
  await p.goto(BASE + 'hub/jbr/'); await p.waitForSelector('.c[data-i]', { timeout: 8000 });
  console.log('① 머리줄');
  for (const w of [1000, 1093, 1288, 1440]) {
    await p.setViewportSize({ width: w, height: 850 }); await sleep(250);
    const r = await p.evaluate(() => { const k = document.getElementById('kkBtn'), t = document.getElementById('tabs'); return { over: document.documentElement.scrollWidth - innerWidth, tabs: t.getBoundingClientRect().right <= innerWidth, h: document.querySelector('.hrow').offsetHeight, head: document.querySelector('header').offsetHeight, k: k ? k.offsetWidth : 0 }; });
    ok(r.over <= 0 && r.tabs, w + 'px 넘침 없음 · 머리줄 ' + r.h + 'px · 머리 전체 ' + r.head + 'px', r); if (OUT) await p.screenshot({ path: path.join(OUT, 'head_' + w + '.png'), clip: { x: 0, y: 0, width: w, height: 220 } });
  }
  if (process.env.HEAD_ONLY) { await b.close(); return; }
  console.log('· 문장 정돈');
  const T = { '1312호. 티포크한개. 부탁합니다. 그리고 폐타올이. 부탁드립니다': '1312호 티포크 한개, 폐타올 적정수량 (20장) 요청 - 룸메이드', '1312호. 티포크한개. 부탁합니다\n그리고 폐타올이. 부탁드립니다': '1312호 티포크 한개, 폐타올 적정수량 (20장) 요청 - 룸메이드',
    '406 스프레드 1단': '406호 스프레드 1단 요청 - 룸메이드', '1515 이불피1단 요피 2장 부탁드려요~': '1515호 이불피 1단, 요피 2장 요청 - 룸메이드', '1108호 수건 5장하고 생수 2병 부탁드립니다': '1108호 수건 5장, 생수 2병 요청 - 룸메이드', '2208호 폐타올 10장 주세요': '2208호 폐타올 10장 요청 - 룸메이드', '905 옷걸이 좀 갖다주세요': '905호 옷걸이 요청 - 룸메이드', '1101호 수건이 필요합니다': '1101호 수건 요청 - 룸메이드',
    '1204 배수구뚜껑 없음': '1204호 배수구뚜껑 없음 확인 부탁드립니다', '1204 수건걸이 떨어짐': '1204호 수건걸이 떨어짐 확인 부탁드립니다', '2612호 드라이기 측면 철조망 파손': '2612호 드라이기 측면 철조망 파손 확인 부탁드립니다', '1515호 담배냄새 심해요 블럭 부탁드려요': '1515호 담배냄새 심함 블럭 부탁드립니다', '1807 전등 2개 고장입니다': '1807호 전등 2개 고장 확인 부탁드립니다', '905호 비데가 안돼요': '905호 비데가 안 됨 확인 부탁드립니다', '2510': '2510호 확인 부탁드립니다' };
  const G = await p.evaluate(async L => { const m = await import('../kk/kk.js?t=1'); return L.map(x => m.tidy(x)); }, Object.keys(T));
  Object.keys(T).forEach((k, i) => ok(G[i].length === 1 && G[i][0] === T[k], k.replace('\n', ' / ') + ' → ' + T[k], G[i]));
  console.log('② 띄우기 · 담기');
  const K = (fn, a) => p.evaluate(([f, a]) => { const w = documentPictureInPicture.window; return w ? (new Function('w', 'D', 'a', 'return (' + f + ')(w,D,a)'))(w, w.document, a) : null; }, [fn.toString(), a]);
  const txt = t => p.evaluate(t => documentPictureInPicture.window.navigator.clipboard.writeText(t).catch(() => navigator.clipboard.writeText(t)), t);
  const paste = (t, col) => p.evaluate(async ([t, col]) => { const w = documentPictureInPicture.window, d = new DataTransfer(); if (t) d.setData('text/plain', t);
    if (col) { const c = document.createElement('canvas'); c.width = 900; c.height = 1200; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 900, 1200); d.items.add(new File([await new Promise(r => c.toBlob(r))], 'a.tmp', { type: '' })); }
    w.document.body.dispatchEvent(new w.ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }, [t, col]).then(() => sleep(500));
  const st = () => K((w, D) => [...D.querySelectorAll('.card')].map(c => [c.querySelector('.hd b').textContent, c.querySelectorAll('.pic').length, c.querySelector('textarea').value]));
  await p.click('#kkBtn'); await sleep(700);
  ok(await K((w, D) => !!D.querySelector('.empty')) && await p.getAttribute('#kkBtn', 'aria-pressed') === 'true', '단추 → 작은 창');
  await paste('[홍길순] [오전 10:20] 2510 창문 방풍지 떨어짐'); await paste('', '#765'); await paste('', '#457'); await paste('1204 배수구뚜껑 없음'); let s = await st();
  ok(s.length === 2 && s[1].join() === '2510호,1,2510호 창문 방풍지 떨어짐, 확인 부탁드립니다' && s[0].join() === '1204호,1,1204호 배수구 뚜껑 없음, 확인 부탁드립니다', '사진 · 글이 AI 문장으로 ·  글이 방끼리 짝지어 담김 (이름은 빠짐)', s);
  ok(/2$/.test(await p.innerText('#kkBtn')), '단추에 남은 수 2');
  if (OUT) { const P = ctx.pages().find(x => x !== p); if (P) await P.screenshot({ path: path.join(OUT, 'win.png') }).catch(() => {}); else fs.writeFileSync(path.join(OUT, 'win.html'), await K((w, D) => '<!doctype html><meta charset=utf-8>' + D.documentElement.innerHTML)); await p.screenshot({ path: path.join(OUT, 'on.png'), clip: { x: 0, y: 0, width: 1440, height: 400 } }); }
  await txt('406 이불피 2장'); await K(w => w.dispatchEvent(new w.Event('focus'))); await sleep(700); s = await st();
  console.log('     복사한 뒤 창 누르기(저절로 읽기): ' + (s.length === 3 ? s[0][2] : '이 시험 환경에선 못 읽음 → Ctrl+V 안내 ' + await K((w, D) => D.querySelector('.msg') && D.querySelector('.msg').textContent)));
  ok(s.length < 3 || s[0][2] === '406호 이불피 2장 요청 - 룸메이드', 'AI가 수량을 바꾸면 버리고 규칙 문장', s[0]);
  const Q = await p.evaluate(async () => { const { same } = await import('../kk/kkai.js?t=1'); return [same('406 스프래드 한단만', '406호 스프레드 1단 요청 - 룸메이드', '406'), same('1312호 티포크한개 폐타올', '1312호 티포크 한개, 폐타올 적정수량 (20장) 요청 - 룸메이드', '1312'), same('406 수건 2장', '407호 수건 2장', '406'), same('406 수건', '406호 수건 5장', '406'), same('406 수건 2장 생수 3병', '406호 수건 2장', '406')]; });
  ok(Q.join() === 'true,true,false,false,false', '호실 · 수량 대조', Q);
  console.log('③ 지우기 · 다시 띄우기 · 새로고침');
  const n = s.length; await p.click('#kkBtn'); await sleep(400);
  ok(await p.evaluate(() => !documentPictureInPicture.window) && new RegExp(n + '$').test(await p.innerText('#kkBtn')), '다시 누르면 창이 지워지고 남은 수는 그대로');
  await p.click('#kkBtn'); await sleep(600); ok((await st()).length === n, '다시 띄우면 그대로');
  await K((w, D) => { const t = D.querySelector('textarea'); t.value = '고친 문장'; t.dispatchEvent(new w.Event('input', { bubbles: true })); D.querySelector('.card:last-child [data-a=done]').click(); }); await sleep(500);
  ok((await st()).length === n - 1 && (await st())[0][2] === '고친 문장', '「올렸음, 지우기」 → 그 칸만 빠지고 고친 문장은 유지', await st());
  await p.reload(); await p.waitForSelector('.c[data-i]'); await sleep(500);
  ok(await p.$eval('#kkBtn', x => x.classList.contains('ask')) && new RegExp((n - 1) + '$').test(await p.innerText('#kkBtn')), '새로고침 뒤 금색 단추 + 남은 수');
  await p.click('#kkBtn'); await sleep(600); s = await st(); ok(s.length === n - 1 && s[0][2] === '고친 문장' && s[0][1] === (n === 3 ? 0 : 1), '새로고침 뒤에도 사진 · 글이 남음', s);
  for (let i = n - 1; i; i--) { await K((w, D) => D.querySelector('[data-a=done]').click()); await sleep(200); }
  ok(await K((w, D) => !!D.querySelector('.empty') && !D.querySelector('.msg') && !D.querySelector('.card')), '다 올리고 지우면 처음 화면'); if (OUT) { const P = ctx.pages().find(x => x !== p); if (P) await P.screenshot({ path: path.join(OUT, 'empty.png') }).catch(() => {}); }
  await K((w, D) => D.querySelector('.ft [data-a=undo]').click()); await sleep(200); ok((await st()).length === 1, '맨 아래 되돌리기');
  await K((w, D) => D.querySelector('[data-a=close]').click()); await sleep(400);
  ok(await p.evaluate(() => !documentPictureInPicture.window) && await p.$eval('#kkBtn', x => !x.classList.contains('ask') && !x.classList.contains('on')), '작은 창의 「창 지우기」');
  ok(!errs.length, '오류 없음', errs);
  await b.close(); console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
