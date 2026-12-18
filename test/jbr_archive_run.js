// 🗄 정비보고서 매달 바깥 보관 시험 (2026-12-18) — NODE_PATH=/opt/node22/lib/node_modules RM=../rm node test/jbr_archive_run.js  (가명 · 만든 자료)
//   ① 소장 로그인 → 지난달 결산 엑셀 + 원본 자료(gzip JSON) 를 Apps Script 로 보냄 → meta/archive 기록  ② 바뀐 것 없으면 다시 안 보냄
//   ③ 하우스키퍼 계정은 안 보냄  ④ 드라이브 실패면 기록 안 남고 알림  ⑤ 「⬇ 월 엑셀」은 그대로
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { execFileSync } = require('child_process');
const ROOT = { hub: path.resolve(__dirname, '..'), rm: process.env.RM || path.resolve(__dirname, '../../rm') };
const BASE = 'https://haeundae-rm.github.io/';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['가람', '나래', '다솜', '라온', '마루', '바다'];
const ROOMS = []; for (let f = 31; f >= 4; f--) for (let s = 1; s <= 17; s++) ROOMS.push(String(f * 100 + s));
const seoul = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const T = seoul(), PM = (() => { const y = +T.slice(0, 4), m = +T.slice(5, 7); return m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0'); })();
function dayDoc(ds, k) { const r = {};
  ROOMS.forEach((rm, i) => { const v = (i + k) % 7; r[rm] = v === 0 ? ['', '', '', '', 0, 1] : v === 1 ? ['', '', '', '', 0, 0] : [String((v % 4) + 1), NAMES[(i + k) % 6], v === 5 ? 'VIP' : '', '', v === 6 ? 1 : 0, 0]; });
  return { date: ds, src: 'app', rooms: ROOMS, r, xl: {}, cards: NAMES.map(n => ({ n, u: '9', in: false })), groups: [], at: Date.now() - 864e5 * 3 + k }; }
function seed() { const S = { 'meta/rsync': { on: true, at: Date.now() } };
  ['03', '04', '05'].forEach((d, k) => { S['jbr/' + PM + '-' + d] = dayDoc(PM + '-' + d, k); S['jbr/' + PM + '-' + d + '/log/a' + k] = { k: 'room', at: Date.now() - 864e5 * 3, by: '소장', ch: { '3101': { b: ['4', '', '', '', 0, 0], a: ['1', '가람', '', '', 0, 0] } } }; });
  S['jbr/' + T] = dayDoc(T, 1); return S; }
async function open(b, who, gas) {
  const ctx = await b.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  await ctx.addInitScript(s => { window.__seed = s; window.__live = 1; window.__archMs = 1500; }, seed());
  const got = [];
  await ctx.route('**/*', async route => { const u = route.request().url();
    if (u.startsWith('https://script.google.com/')) { got.push(route.request().postData()); const r = gas(got.length);
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(r) }); }
    if (!u.startsWith(BASE)) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    const [app, ...rest] = u.slice(BASE.length).split('?')[0].split('#')[0].split('/'); let f = rest.join('/') || 'index.html'; if (f.endsWith('/')) f += 'index.html';
    const file = app === 'rm' && f === 'app/store.js' ? path.join(__dirname, 'fake_store.js') : path.join(ROOT[app] || '/nope', f);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    route.fulfill({ status: 200, contentType: (/\.js$/.test(file) ? 'application/javascript' : /\.html$/.test(file) ? 'text/html' : 'application/json') + '; charset=utf-8', body: fs.readFileSync(file) }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); if (process.env.DBG) p.on('console', m => console.log('   [c]', m.text().slice(0, 300)));
  const toasts = []; await p.exposeFunction('__t', m => toasts.push(m));
  await p.goto(BASE + 'hub/jbr/'); await p.click('[data-jwho="' + who + '"]'); await p.fill('#jpw', 'pw'); await p.click('[data-jlogin]');
  await p.waitForSelector('.c[data-i]');
  await p.evaluate(() => { const t = window.JBR.toast; window.JBR.toast = m => { window.__t(m); t(m); }; });
  return { ctx, p, got, errs, toasts };
}
const okRes = () => ({ ok: true, folder: 'https://drive.google.com/drive/folders/X', files: [{ name: 'a.xlsx', url: 'https://drive.google.com/file/d/1', size: 1000 }, { name: 'b.json.gz', url: 'https://drive.google.com/file/d/2', size: 200 }] });
(async () => {
  const b = await chromium.launch();
  console.log('① 소장 로그인 → 지난달(' + PM + ') 보관');
  let A = await open(b, 1, okRes);
  for (let i = 0; i < 40 && !A.got.length; i++) await sleep(500);
  await sleep(800);
  ok(A.got.length === 1, 'Apps Script 로 한 번 보냄 (' + A.got.length + ')');
  const q = JSON.parse(A.got[0] || '{}');
  ok(q.m === PM && q.t === 't' && q.why === 'first' && q.n === 3, '달 ' + q.m + ' · 로그인 표 · 이유 ' + q.why + ' · 날짜 ' + q.n);
  ok((q.files || []).length === 2 && q.files[0].n === '정비결산_' + PM + '.xlsx' && q.files[1].n === '원본자료_' + PM + '.json.gz', '파일: ' + (q.files || []).map(f => f.n).join(', '));
  fs.writeFileSync('/tmp/arch.xlsx', Buffer.from(q.files[0].b64, 'base64'));
  const sh = JSON.parse(execFileSync('python3', ['-c', 'import openpyxl,json,sys\nwb=openpyxl.load_workbook(sys.argv[1])\nprint(json.dumps(wb.sheetnames))', '/tmp/arch.xlsx']).toString());
  ok(sh.slice(0, 5).join(',') === '요약,객실정비현황,청구금액,연장근로,유닛누계' && sh.includes('근태현황') && sh.filter(x => /일$/.test(x)).length === 3, '엑셀 시트 = 월 엑셀과 같음: ' + sh.join(', '));
  const raw = JSON.parse(zlib.gunzipSync(Buffer.from(q.files[1].b64, 'base64')).toString());
  ok(raw.kind === 'jbr-archive' && raw.days.length === 3 && raw.days.every(d => d.date.startsWith(PM)) && Object.keys(raw.days[0].r).length === ROOMS.length, '원본: 날짜 3개 · 방 ' + Object.keys(raw.days[0].r).length + '실 (이번 달 자료는 안 섞임)');
  ok(Object.values(raw.logs).every(L => Array.isArray(L) && L.length === 1 && L[0].ch), '원본: 변경 기록까지');
  const rec = await A.p.evaluate(m => window.__seed['meta/archive'] && window.__seed['meta/archive'].months[m], PM);
  ok(rec && rec.files.length === 2 && rec.by === '소장' && rec.sig, 'meta/archive 기록 (' + (rec && rec.files.map(f => f.name).join(', ')) + ')');
  ok(A.toasts.some(t => /월 정비보고서를 구글 드라이브에 보관했어요/.test(t)), '알림: ' + A.toasts.filter(t => /보관/.test(t)).join(' / '));
  console.log('② 바뀐 것 없으면 다시 안 보냄');
  await A.ctx.close();
  const C = await open(b, 1, okRes);
  for (let i = 0; i < 40 && !C.got.length; i++) await sleep(500);
  const n1 = C.got.length;
  // 저장소에 보관 기록이 생긴 뒤 같은 달을 다시 돌려 봄
  const again = await C.p.evaluate(async (m) => { const A = await import('/hub/jbr/archive.js'); const S = await import('/rm/app/store.js'); const docs = Object.keys(window.__seed).filter(k => /^jbr\/\d{4}-\d{2}-\d{2}$/.test(k)).map(k => window.__seed[k]);
    return A.run({ S, m, docs, cfg: null, by: '소장', ver: 't', book: () => window.JBR.monthBook(m), url: 'https://script.google.com/x', post: async () => ({ ok: true, files: [] }) }); }, PM);
  ok(n1 === 1 && again.skip === true, '바뀐 것 없음 → 건너뜀 (' + JSON.stringify(again) + ')');
  const ch = await C.p.evaluate(async (m) => { const A = await import('/hub/jbr/archive.js'); const S = await import('/rm/app/store.js'); window.__seed['jbr/' + m + '-04'].at = Date.now();
    const docs = Object.keys(window.__seed).filter(k => /^jbr\/\d{4}-\d{2}-\d{2}$/.test(k)).map(k => window.__seed[k]);
    return A.run({ S, m, docs, cfg: null, by: '소장', ver: 't', book: () => window.JBR.monthBook(m), url: 'https://script.google.com/x', post: async () => ({ ok: true, files: [] }) }); }, PM);
  ok(ch.skip === true, '바뀌었어도 20시간 안이면 건너뜀');
  const ch2 = await C.p.evaluate(async (m) => { const A = await import('/hub/jbr/archive.js'); const S = await import('/rm/app/store.js'); window.__seed['meta/archive'].months[m].at = Date.now() - 21 * 3600e3;
    const docs = Object.keys(window.__seed).filter(k => /^jbr\/\d{4}-\d{2}-\d{2}$/.test(k)).map(k => window.__seed[k]);
    return A.run({ S, m, docs, cfg: null, by: '소장', ver: 't', book: () => window.JBR.monthBook(m), url: 'https://script.google.com/x', post: async () => ({ ok: true, files: [] }) }); }, PM);
  ok(ch2.ok && ch2.why === 'changed', '바뀌고 20시간 지남 → 새 판 보냄 (' + ch2.why + ')');
  await C.ctx.close();
  console.log('③ 하우스키퍼 계정은 안 보냄');
  const H = await open(b, 0, okRes); await sleep(5000);
  ok(H.got.length === 0, '하우스키퍼: 보낸 것 ' + H.got.length);
  await H.ctx.close();
  console.log('④ 드라이브 실패');
  const F = await open(b, 2, () => ({ ok: false, err: '권한 없음' }));
  for (let i = 0; i < 40 && !F.got.length; i++) await sleep(500); await sleep(800);
  const frec = await F.p.evaluate(() => window.__seed['meta/archive'] || null);
  ok(F.got.length === 1 && !frec, '부소장: 보냈지만 실패 → 기록 안 남음 (다음에 다시)');
  ok(F.toasts.some(t => /자동 보관 실패.*권한 없음/.test(t)), '실패 알림: ' + F.toasts.filter(t => /실패/.test(t)).join(' / '));
  console.log('⑤ 「⬇ 월 엑셀」 단추 그대로');
  await F.p.click('[data-t="close"]'); await sleep(300);
  const [dl] = await Promise.all([F.p.waitForEvent('download'), F.p.click('[data-exp]').then(() => F.p.click('[data-xlm]'))]);
  await dl.saveAs('/tmp/arch_m.xlsx');
  const sh2 = JSON.parse(execFileSync('python3', ['-c', 'import openpyxl,json,sys\nwb=openpyxl.load_workbook(sys.argv[1])\nprint(json.dumps(wb.sheetnames))', '/tmp/arch_m.xlsx']).toString());
  ok(sh2.slice(0, 8).join(',') === sh.slice(0, 8).join(','), '월 엑셀(이번 달) 시트 구성 = 자동 보관 엑셀: ' + sh2.slice(0, 8).join(', '));
  const allErr = [].concat(A.errs, C.errs, H.errs, F.errs);
  ok(!allErr.length, '페이지 오류 없음 ' + allErr.join(' | '));
  await b.close();
  console.log('\n' + pass + ' 통과 · ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
