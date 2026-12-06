// 📝 유니에스 일일업무보고 시험 (2026-12-04 소장님) — node test/unies_run.js (가명)
//   ① 정비 실수 · 출근 · 평균 = 정비보고서 calc (정비보조 이름은 안 셈) ② H/K 출근 = 하우스맨 스케줄 ③ ✏ 수정 → 저장 → 자동이 안 덮어씀 · 상시 인원 다음 날로 이어짐
//   ④ 허브 현장관리 카드 ⑤ 4가지 폭 + 휴대폰 사진
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
const H2C = process.env.H2C || '/tmp/claude-0/nm/node_modules/html2canvas/dist/html2canvas.min.js';
const OUT = process.env.OUT || '/tmp/unies'; fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const add = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const dw = d => new Date(d + 'T00:00:00Z').getUTCDay(), MON = add(TODAY, -((dw(TODAY) + 6) % 7));
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const MAIDS = ['가람', '나래', '다솜', '라온', '마루', '바다', '사랑', '아라', '자람', '차미', '카라', '타래', '파랑', '하늘', '한결', '보라', '새봄', '이슬', '여름', '가을'];
// 날마다 출근 k명, 1인 9실 (일반 방만) · 정비보조 「도움」이 2실 → 안 셈
const plan = {}; [...Array(7)].forEach((_, i) => { const d = add(MON, i); if (d > TODAY) return; plan[d] = 12 + i * 2; });
const day = ds => { const k = plan[ds], set = {}; const gen = ROOMS.filter(r => !/^(3001|3002|3101|3102|2901)$/.test(r));
  for (let m = 0; m < k; m++) for (let j = 0; j < 9; j++) set[gen[m * 9 + j]] = MAIDS[m];
  set['3001'] = MAIDS[0]; set[gen[k * 9]] = '도움'; set[gen[k * 9 + 1]] = '도움';
  return { date: ds, src: 'app', rooms: ROOMS, r: Object.fromEntries(ROOMS.map(r => [r, set[r] ? ['1', set[r], '', '', 1, 0] : ['', '', '', '', 0, 0]])), xl: {}, cards: MAIDS.map(n => ({ n, u: '9', in: false })), groups: [], roster: MAIDS, at: Date.now() }; };
const SEED = {};
Object.keys(plan).forEach(d => { SEED['jbr/' + d] = day(d); });
// 룸메이드 HK 전파 사본: 21명(1명 퇴사 표시 · 교육생 자리 1) → 현원 20
SEED['rmsched_hk/' + MON] = { date: MON, rm: [], all: MAIDS.map(n => ({ n, d: '', out: false })).concat([{ n: '퇴사분', out: true }, { n: '교육생1', out: false }]), mon: MON, sum: {}, note: '', helpers: [] };
// 하우스맨 스케줄: 8명 + 관리자 3 → 오늘 하우스맨 6 근무 (O 2) · 관리자 1명 휴무 → 출근 8
const hkDoc = m => { const nd = 31, staff = ['갑', '을', '병', '정', '무', '기', '경', '신'].map(n => ({ name: n })), grid = {};
  staff.forEach((s, i) => { grid[s.name] = Array.from({ length: nd }, (_, d) => ((d + i) % 4 === 0 ? 'O' : ['A', 'E', 'C'][i % 3])); });
  const t = +TODAY.slice(8); const mg = {}; if (TODAY.slice(0, 7) === m) mg['임'] = { [t]: 'O' };
  return { state: '확정', staff, managers: ['임', '계', '병관'], mgr: mg, grid, forced: {}, locks: {} }; };
[TODAY.slice(0, 7), MON.slice(0, 7)].forEach(m => { SEED['hksched/' + m] = hkDoc(m); });
const expHkIn = (() => { const d = +TODAY.slice(8), names = ['갑', '을', '병', '정', '무', '기', '경', '신']; return names.filter((n, i) => (d - 1 + i) % 4 !== 0).length + 2; })();
const BOSS = { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', anon: false, email: 'unieshaeundae+admin@gmail.com' };
async function route(ctx) {
  await ctx.route('**/*', async route => {
    const u = route.request().url();
    if (/html2canvas/.test(u)) return route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(H2C) }).catch(() => route.fulfill({ status: 404, body: '' }));
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const rel = u.slice(BASE.length).split('?')[0].split('#')[0]; const [app, ...rest] = rel.split('/'); let f = rest.join('/') || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    const ct = /\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json';
    return route.fulfill({ status: 200, contentType: ct + '; charset=utf-8', body: fs.readFileSync(file) });
  });
}
const hubIn = async p => { await p.waitForSelector('#pw, .hm-tile, .hm-sec', { timeout: 8000 }); if (await p.locator('#pw').count()) { await p.fill('#pw', 'pw'); await p.click('[data-login]'); await p.waitForSelector('.hb-row, .hm-tile, .hm-sec'); } await sleep(500); };
const full = p => p.addStyleTag({ content: '#un{position:static!important;overflow:visible!important}body.unies-on{overflow:visible!important}#main{display:none}' });   // 사진용: 보고서 창 전체가 찍히게
const txt = async (p, s) => (await p.locator(s).innerText()).replace(/\s+/g, ' ');
(async () => {
  const b = await chromium.launch();
  // ① ~ ③ (1288px)
  { const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1288, height: 1100 } });
    await ctx.addInitScript(([s, u]) => { window.__seed = s; window.__live = 1; window.__hubFast = 1; sessionStorage.setItem('fu', JSON.stringify(u)); }, [SEED, BOSS]); await route(ctx);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + 'hub/#field'); await hubIn(p); await p.waitForSelector('text=유니에스 일일업무보고', { timeout: 8000 });
    ok(await p.locator('a[href="./jbr/?view=unies"]').count() === 1, '허브 현장관리 안에 「유니에스 일일업무보고 · 보고서 열기」');
    await p.screenshot({ path: OUT + '/0_현장관리_카드.png', clip: { x: 0, y: 0, width: 1288, height: 520 } });
    await p.click('a[href="./jbr/?view=unies"]'); await p.waitForSelector('#unPaper', { timeout: 8000 }); await sleep(600);
    ok(await p.locator('.c[data-i]').count() === 0, '보고서 화면에선 정비보고서 격자를 안 그림 (단축키 섞임 방지)');
    const k = plan[TODAY], n = k * 9 + 2;   // 로얄 1실 = 2 유닛
    const wk = await txt(p, '.un-t.wk');
    const col = (await p.locator('.un-t.wk tbody tr').nth(1).locator('td.on').innerText()).trim(), ppl = (await p.locator('.un-t.wk tbody tr').nth(3).locator('td.on').innerText()).trim();
    ok(+col === n, '오늘 정비 실수 = ' + n + ' (정비보고서 정비수 + 로얄 × 2, 정비보조 2실 안 셈) → ' + col);
    ok(+ppl === k, '오늘 출근 인원 = ' + k + '명 (정비보조 「도움」 안 셈) → ' + ppl);
    const av = (await p.locator('.un-t.wk tbody tr').nth(4).locator('td.on').innerText()).trim();
    ok(av === String(Math.round(n / k * 10) / 10), '평균 정비 = ' + av);
    const hkRow = await txt(p, '.un-t:not(.wk) tbody tr:first-child >> nth=0');
    ok(new RegExp('H/K 11 11 ' + expHkIn + ' ' + (11 - expHkIn)).test(hkRow), 'H/K 현원 11 (하우스맨 8 + 관리자 3) · 출근 ' + expHkIn + ' = 스케줄 → ' + hkRow);
    ok(/R\/M 20 20 0 0/.test(await txt(p, '.un-t:nth-of-type(2)').catch(() => '') || '') || /R\/M 20/.test(await txt(p, '#unPaper')), 'R/M 현원 20 (퇴사 표시 · 교육생 자리 뺌)');
    const kpi = await txt(p, '.un-kpi');
    const hy = 11 + 13 + 8 + 20, inn = expHkIn + 10 + 6 + k;
    ok(kpi.includes('현원 ' + hy) && kpi.includes('출근 ' + inn), '01 현원 ' + hy + ' · 출근 ' + inn + ' → ' + kpi);
    ok(/특이사항 없음/.test(await txt(p, '#unPaper')) && await p.locator('#unPaper input,#unPaper textarea').count() === 0, '평소 화면엔 입력 칸 · 편집 흔적 없음');
    await p.screenshot({ path: OUT + '/1_보고서_1288.png', fullPage: false });
    // ③ 수정
    await p.click('[data-un="edit"]'); await sleep(200);
    ok(await p.locator('#unPaper input').count() > 10, '✏ 수정 → 칸이 입력으로');
    { const tu = add(MON, 1), sel = '[data-ds="' + tu + '"][data-k="ppl"]', h0 = await p.locator(sel).evaluate(e => { e.__keep = 1; return 1; });
      await p.click(sel); await p.keyboard.type('10', { delay: 80 }); await sleep(150);
      const same = await p.locator(sel).evaluate(e => e.__keep === 1 && document.activeElement === e);
      const av = (await p.locator('.un-t.wk tbody tr').nth(4).locator('td').nth(1).innerText()).trim(), nn = +(await p.locator('.un-t.wk tbody tr').nth(1).locator('td').nth(1).innerText());
      ok(same && await p.inputValue(sel) === '10' && av === String(Math.round(nn / 10 * 10) / 10), '화요일 출근 「10」 한 글자씩 → 칸은 그대로(커서 유지) · 인당 ' + av + ' (= ' + nn + ' ÷ 10)');
      await p.fill(sel, ''); await sleep(100); }
    ok(await p.locator('[data-k$="To"],[data-k="to"]').count() === 0 && /TO 77/.test(await txt(p, '.un-kpi')) && /인도급 32명 · 유닛 45명/.test(await txt(p, '.un-sub')), 'TO 고정 77 (사우나 8 · 미화 13 · 룸메이드 45 · 하우스맨 11) — 수정 칸 없음');
    await p.fill('[data-ds="' + TODAY + '"][data-k="ppl"]', String(k - 2));
    { const av0 = (await p.locator('.un-t.wk tbody tr').nth(4).locator('td.on').innerText()).trim();
      ok(av0 === String(Math.round(n / (k - 2) * 10) / 10) && new RegExp('출근 ' + (expHkIn + 10 + 6 + k - 2)).test(await txt(p, '.un-kpi')), '저장 전에도 치는 순간 평균 정비(' + av0 + ') · 01 출근이 다시 계산'); }
    await p.fill('[data-ds="' + TODAY + '"][data-k="occ"]', '96%');
    ok(await p.locator('.upw:has([data-k="occ"][data-ds="' + TODAY + '"]) i').innerText() === '%', '점유율 칸 옆에 % 표시');
    await p.fill('[data-ds="' + TODAY + '"][data-k="paIn"]', '11');
    await p.fill('[data-ds="' + TODAY + '"][data-k="tIn"]', '12층 카펫 교체 진행');
    await p.screenshot({ path: OUT + '/2_수정중_1288.png', fullPage: false });
    await p.click('[data-un="save"]'); await sleep(500);
    const ppl2 = (await p.locator('.un-t.wk tbody tr').nth(3).locator('td.on').innerText()).trim(), av2 = (await p.locator('.un-t.wk tbody tr').nth(4).locator('td.on').innerText()).trim();
    ok(+ppl2 === k - 2 && av2 === String(Math.round(n / (k - 2) * 10) / 10), '출근 인원 고치면 평균 정비도 다시 계산 (' + ppl2 + '명 · ' + av2 + ')');
    const saved = await p.evaluate(m => window.__seed['jbr/cfg-' + m], TODAY.slice(0, 7));
    ok(saved && saved.unies && saved.unies[TODAY] && saved.unies[TODAY].ppl === k - 2 && saved.unies[TODAY].occ === 96, '「96%」로 쳐도 96 으로 저장 · 저장 = jbr/cfg-' + TODAY.slice(0, 7) + '.unies.' + TODAY);
    // 정비보고서가 바뀌어도(한 명 더 정비) 손으로 고친 출근 인원은 그대로
    await p.evaluate(([d, m]) => { const x = window.__seed['jbr/' + d]; const free = Object.keys(x.r).find(r => !x.r[r][1] && !/^(3|29)/.test(r)); x.r[free] = ['1', m, '', '', 1, 0]; }, [TODAY, MAIDS[0]]);
    await p.evaluate(() => { const s = window.__seed; s.__poke = 1; });
    await p.evaluate(m => import('../../rm/app/store.js').then(S => S.merge('jbr/' + m, { at: Date.now() })), TODAY); await sleep(700);
    const col3 = (await p.locator('.un-t.wk tbody tr').nth(1).locator('td.on').innerText()).trim(), ppl3 = (await p.locator('.un-t.wk tbody tr').nth(3).locator('td.on').innerText()).trim();
    ok(+col3 === n + 1 && +ppl3 === k - 2, '정비보고서가 바뀌면 정비 실수는 따라가고(' + col3 + '), 고친 출근 인원(' + ppl3 + ')은 안 덮어씀');
    ok(/12층 카펫 교체 진행/.test(await txt(p, '.un-six')), '06 특이사항 보임');
    // 상시 인원(P/A 출근 11)은 다음 날로 이어짐 — 어제 화면은 기본값 10, 오늘 11
    await p.click('[data-un="prev"]'); await sleep(300);
    ok(/P\/A 13 13 10/.test(await txt(p, '#unPaper')), '어제는 그대로 10 (고친 날부터 적용)');
    ok(!/12층 카펫/.test(await txt(p, '#unPaper')), '특이사항은 그날만');
    await p.click('[data-un="today"]'); await sleep(300);
    ok(/P\/A 13 13 11/.test(await txt(p, '#unPaper')), '오늘 P/A 출근 11');
    await p.screenshot({ path: OUT + '/3_저장뒤_1288.png', fullPage: false });
    // 비우고 저장 → 자동
    await p.click('[data-un="edit"]'); await sleep(200);
    ok(await p.locator('[data-k="ppl"][data-ds="' + TODAY + '"].ov').count() === 1, '수정 화면에서 손으로 고친 자동 칸은 주황 테두리');
    await p.fill('[data-ds="' + TODAY + '"][data-k="ppl"]', ''); await p.click('[data-un="save"]'); await sleep(500);
    ok(+(await p.locator('.un-t.wk tbody tr').nth(3).locator('td.on').innerText()).trim() === k, '칸을 비우고 저장하면 다시 자동 (' + k + '명)');
    ok(!errs.length, '오류 없음' + (errs.length ? ' ' + errs[0] : ''));
    await ctx.close(); }
  // ⑤ 폭 4가지 + 휴대폰
  for (const W of [1440, 1288, 1093, 1000, 'phone']) {
    const ctx = W === 'phone' ? await b.newContext(Object.assign({}, devices['iPhone 13'], { locale: 'ko-KR', timezoneId: 'Asia/Seoul' })) : await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: W, height: 1250 } });
    const S2 = Object.assign({}, SEED, { ['jbr/cfg-' + TODAY.slice(0, 7)]: { unies: { [TODAY]: { occ: 98, r15: 78 }, [add(TODAY, -1)]: { occ: 100, r15: 81 }, [add(TODAY, -2)]: { occ: 92, r15: 74 } } } });
    await ctx.addInitScript(([s, u]) => { window.__seed = s; sessionStorage.setItem('fu', JSON.stringify(u)); }, [S2, BOSS]); await route(ctx);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + 'hub/jbr/?view=unies'); await p.waitForSelector('#unPaper', { timeout: 8000 }); await sleep(700);
    const bx = await p.locator('#unPaper').boundingBox(), vw = W === 'phone' ? 390 : W;
    const sw = await p.evaluate(() => { const t = document.querySelector('.un-wkw'); return t.scrollWidth - t.clientWidth; });
    ok(bx.x >= 0 && bx.x + bx.width <= vw + 1 && sw <= 1, W + ' 보고서가 화면 안 · 주간 표 가로 넘침 없음 (' + Math.round(bx.width) + 'px, 넘침 ' + sw + ')');
    const tag = W === 'phone' ? '휴대폰' : W + 'px';
    await full(p); await sleep(100); await p.screenshot({ path: OUT + '/4_' + tag + '.png', fullPage: true });
    if (W === 'phone') { await p.click('[data-un="edit"]'); await sleep(200); await p.screenshot({ path: OUT + '/5_휴대폰_수정.png', fullPage: true }); }
    if (W === 1440) {   // 🖼 이미지 저장 (PNG 내려받기)
      const dl = p.waitForEvent('download', { timeout: 15000 }).catch(() => null); await p.click('[data-un="img"]'); const d = await dl;
      if (d) { await d.saveAs(OUT + '/6_이미지저장.png'); ok(fs.statSync(OUT + '/6_이미지저장.png').size > 20000, '🖼 이미지로 저장 → PNG'); } else ok(false, '🖼 이미지로 저장 → PNG (내려받기 없음)');
    }
    ok(!errs.length, tag + ' 오류 없음' + (errs.length ? ' ' + errs[0] : ''));
    await ctx.close();
  }
  { // 허브 첫 화면 현장관리 칸 글자 (1000px)
    const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1000, height: 900 } });
    await ctx.addInitScript(([s, u]) => { window.__seed = s; sessionStorage.setItem('fu', JSON.stringify(u)); }, [SEED, BOSS]); await route(ctx);
    const p = await ctx.newPage(); await p.goto(BASE + 'hub/'); await hubIn(p); await p.waitForSelector('.hm-tile[data-go="field"]', { timeout: 8000 }); await sleep(300);
    const fb = await p.locator('.hm-tile[data-go="field"]').boundingBox();
    await p.screenshot({ path: OUT + '/7_첫화면_1000.png', clip: { x: 0, y: Math.max(0, fb.y - 200), width: 1000, height: 360 } });
    await ctx.close(); }
  await b.close(); console.log('통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
