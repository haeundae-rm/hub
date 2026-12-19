// 📴 정비보고서 오프라인 실제 시험 (2026-12-19) — 진짜 Firebase 프로그램(rm/app/store.js) + 에뮬레이터
//   준비: npm pack firebase@12.19.0 → 풀어 FB_PKG=…/package/ · firebase emulators:start --only firestore,auth (firestore 8085 · auth 9099)
//         python3 -m http.server 5000 --bind 127.0.0.1 (WWW 폴더에서) — 시험이 WWW 안에 hub/ · hub/jbr/ · rm/app/store.js 를 만듦
//   STORE=old 로 12/19 전 store.js 를 주면 「허브 먼저 연 PC 의 정비보고서 창 = 임시 보관 → 창 닫으면 대기분 사라짐」이 그대로 보임 (2개 ❌)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const STORE = process.env.STORE_FILE || path.resolve(__dirname, '../../rm/app/store.js');
const PKG = process.env.FB_PKG || '/tmp/fsx/package/';
const WWW = process.env.WWW || '/tmp/offt/www';
const BASE = 'http://127.0.0.1:5000/';
const PAGE = '<!doctype html><meta charset=utf-8><body>t<script type=module>import * as S from "/rm/app/store.js"; window.S=S; S.onUser(u=>{window.U=u;});</script>';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const EMU = 'http://127.0.0.1:8085/v1/projects/haeundae-rm/databases/(default)/documents/';
const srv = async p => (await fetch(EMU + p)).status === 200;
(async () => {
  fs.mkdirSync(WWW + '/hub/jbr', { recursive: true }); fs.mkdirSync(WWW + '/rm/app', { recursive: true });
  fs.writeFileSync(WWW + '/hub/index.html', PAGE); fs.writeFileSync(WWW + '/hub/jbr/index.html', PAGE); fs.copyFileSync(STORE, WWW + '/rm/app/store.js');
  await fetch('http://127.0.0.1:8085/emulator/v1/projects/haeundae-rm/databases/(default)/documents', { method: 'DELETE' });
  await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'a@t.kr', password: 'pw1234', returnSecureToken: true }) });
  const br = await chromium.launch({ args: ['--no-proxy-server'] });
  const ctx = await br.newContext();
  await ctx.addInitScript(() => { window.__FS_EMU = { fs: 8085, auth: 9099 }; });
  let down = false;
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (/127\.0\.0\.1:8085/.test(u)) return down ? route.abort('connectionrefused') : route.continue();
    if (/127\.0\.0\.1:9099/.test(u)) return down ? route.abort('connectionrefused') : route.continue();
    if (u.startsWith('https://www.gstatic.com/')) return route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(PKG + path.basename(u.split('?')[0])) });
    if (u.startsWith(BASE)) return route.continue();
    return route.abort();
  });
  const open = async url => { const p = await ctx.newPage(); p.on('pageerror', e => console.log('   pageerror', String(e).slice(0, 200))); await p.goto(BASE + url); await p.waitForFunction(() => window.S, null, { timeout: 20000 }); await sleep(1500); return p; };
  console.log('STORE =', process.env.STORE || 'new');
  const hub = await open('hub/');
  await hub.evaluate(() => S.signInEmail('a@t.kr', 'pw1234')); await sleep(800);
  await hub.evaluate(() => S.set('t/hub', { v: 0 })); await sleep(500);   // 허브가 먼저 저장소를 씀 (실제 PC 와 같게)
  let jbr = await open('hub/jbr/');
  await jbr.waitForFunction(() => window.U, null, { timeout: 8000 }).catch(() => {});
  ok(await jbr.evaluate(() => !!window.U), '정비보고서 창이 허브 로그인을 그대로 받음');
  ok(await hub.evaluate(() => S.keep ? S.keep.on : 'n/a') !== false, '허브 창 = PC 보관 (' + await hub.evaluate(() => S.keep ? S.keep.on : 'n/a') + ')');
  const jk = await jbr.evaluate(() => S.keep ? S.keep.on : 'n/a'); console.log('   정비보고서 창 keep.on =', jk);
  await jbr.evaluate(() => S.set('t/a', { v: 1 }));
  ok(await srv('t/a'), '연결됨: 저장 → 서버에 바로');
  // ① 서버 멈춤 → 입력 → 창 닫기 → 다시 열기 → 복구
  down = true; await sleep(300);
  await jbr.evaluate(() => { window.P1 = S.set('t/b', { v: 2 }); window.P2 = S.batch([{ op: 'merge', path: 't/c', data: { r: { '1201': ['1', '가람'] } } }, { op: 'add', path: 't/c/log', data: { k: 1 } }]); });
  await sleep(3000);
  ok(!(await srv('t/b')), '서버 멈춤: 서버엔 아직 없음 (대기)');
  ok(await jbr.evaluate(() => S.get('t/b').then(x => !!x)), '서버 멈춤: 이 창 화면엔 바로 보임');
  await jbr.close(); await sleep(500);
  jbr = await open('hub/jbr/');
  const seen = await jbr.evaluate(() => S.get('t/b').then(x => !!x, () => false));
  ok(seen, '창 닫고 다시 열어도 (서버 멈춘 채) 입력이 남아 있음');
  await jbr.waitForFunction(() => window.U, null, { timeout: 8000 }).catch(() => {});
  ok(await jbr.evaluate(() => !!window.U), '서버 멈춘 채 다시 연 창도 로그인 그대로');
  await jbr.evaluate(() => { window.P3 = S.set('t/e', { v: 5 }); }); await sleep(500);
  await jbr.evaluate(() => { window.W = 0; S.waitPending && S.waitPending().then(() => { window.W = 1; }); });
  down = false;
  let t0 = Date.now(); while (Date.now() - t0 < 40000 && !(await srv('t/b') && await srv('t/c') && await srv('t/e'))) await sleep(1000);
  ok(await srv('t/b') && await srv('t/c') && await srv('t/e'), '닫기 전 입력 + 다시 연 뒤 입력 모두, 서버 복구 뒤 저절로 올라감 (' + Math.round((Date.now() - t0) / 1000) + '초)');
  await sleep(1500); if (process.env.STORE !== 'old') ok(await jbr.evaluate(() => window.W === 1), '「모두 올라감」 알림(waitPending) 끝남');
  // ② 인터넷 끊김(PC 오프라인) → 입력 → 새로고침 대신 창 닫고 열기는 페이지가 안 열리므로 → 같은 창에서 연결 복구
  await ctx.setOffline(true); await sleep(500);
  await jbr.evaluate(() => { S.set('t/d', { v: 4 }); });
  await sleep(2000); ok(!(await srv('t/d')), '인터넷 끊김: 대기');
  await ctx.setOffline(false);
  t0 = Date.now(); while (Date.now() - t0 < 40000 && !(await srv('t/d'))) await sleep(1000);
  ok(await srv('t/d'), '인터넷 복구 뒤 저절로 올라감 (' + Math.round((Date.now() - t0) / 1000) + '초)');
  // 로그인 따라가기: 허브 로그아웃 → 정비보고서 창 새로 열면 로그아웃 · 정비보고서 창에서 로그인 → 허브도
  await hub.evaluate(() => S.signOut()); await sleep(500);
  const j2 = await open('hub/jbr/'); await sleep(1500);
  ok(await j2.evaluate(() => !window.U), '허브 로그아웃 → 정비보고서 창도 로그아웃');
  await j2.evaluate(() => S.signInEmail('a@t.kr', 'pw1234')); await sleep(800);
  const h2 = await open('hub/'); await h2.waitForFunction(() => window.U, null, { timeout: 5000 }).catch(() => {});
  ok(await h2.evaluate(() => !!window.U), '정비보고서 창에서 로그인 → 허브도 로그인');
  console.log(`\n${pass} 통과 · ${fail} 실패`); await br.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
