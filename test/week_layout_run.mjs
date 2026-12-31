// 🧩 주간회의 사진 자동 배치 시험 (12/31) — node test/week_layout_run.mjs  (화면 사진: OUT 폴더)
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = process.env.OUT || '/tmp/week_layout'; fs.mkdirSync(OUT, { recursive: true });
const src = fs.readFileSync(new URL('../jbr/weekslides.js', import.meta.url), 'utf8'), M = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; if (!c || !l.startsWith('~')) console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const T1 = '정비보고서 상단 : 타입별 정비 % (도착 / 정비 완료 대비) 실시간 네비게이션', T5 = '[작업 기간 12/2 ~ 12/5]\n\n- 범위 지하 1층 ~ 3층, 야간조\n- 야간조 2명 투입\n- 전기마루 세척 뒤 건조 확인';
const TL = Array.from({ length: 14 }, (_, i) => '- ' + (i + 1) + '번째 점검 항목은 객실 청결 상태와 비품 수량을 함께 확인하는 내용임').join('\n');
const L = [1600, 900], P = [900, 1600], Q = [1200, 1200], S = [1000, 128], S2 = [1600, 236];
const CASES = { '띠2장_글': [[S, S2], T1], '띠2장': [[S, S2], ''], '가로1_글': [[L], T5], '세로1_글': [[P], T5], '세로2_글': [[P, P], T5], '세로3_글': [[P, P, P], T1], '가로2_글': [[L, L], T5], '가로2': [[L, L], ''], '세로1가로2': [[P, L, L], ''], '세로1가로2_글': [[P, L, L], T5],
  '가로4_글': [[L, L, L, L], T1], '섞음4': [[L, P, Q, L], ''], '띠1가로2_글': [[S2, L, L], T1], '긴글_가로1': [[L], TL], '긴글_세로2': [[P, P], TL], '작은그림': [[[200, 150]], T1] };
const area = q => (q.w - .16) * (q.h - .16);
const check = (nm, items, body, W, H) => { const o = M.photoLayout(items, body, W, H), e = .01; let bad = '';
  if (o.ph.length !== items.length) bad = '장 수';
  const B = o.ph.map(q => ({ x: q.x, y: q.y, w: q.w, h: q.h + (items[q.i].cap ? .36 : 0) })); if (o.tx) B.push(o.tx);
  B.forEach((a, i) => { if (a.x < -e || a.y < -e || a.x + a.w > W + e || a.y + a.h > H + e) bad = '밖으로 나감'; B.slice(i + 1).forEach(b => { if (a.x < b.x + b.w - e && b.x < a.x + a.w - e && a.y < b.y + b.h - e && b.y < a.y + a.h - e) bad = '겹침'; }); });
  o.ph.forEach(q => { const p = items[q.i]; if (Math.abs((q.w - .16) / (q.h - .16) / (p.w / p.h) - 1) > .01) bad = '비율'; });
  ok(!bad, '~' + nm + ' ' + bad + (bad ? JSON.stringify(o) : '')); return o; };
// ① 아무 모양이나 300가지: 겹침 · 삐져나감 · 비율 틀어짐 · 빠진 사진 없음
let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
for (let k = 0; k < 300; k++) { const n = 1 + Math.floor(rnd() * (k % 10 ? 4 : 10)), it = Array.from({ length: n }, () => { const r = Math.exp((rnd() - .5) * 4.4), w = 200 + rnd() * 1400; return { w: Math.round(w), h: Math.max(20, Math.round(w / r)), cap: rnd() < .3 ? '글' : '' }; }); check('무작위' + k, it, [T1, T5, TL, ''][k % 4], 12.33, k % 3 ? 5.67 : 6.75); }
ok(!fail, '무작위 300가지: 겹침 · 삐져나감 · 비율 틀어짐 없음');
// ② 소장님이 보내신 페이지: 옛 배치(옆으로 · 글 오른쪽)보다 크게
{ const it = [S, S2].map(([w, h]) => ({ w, h })), o = check('소장님', it, T1, 12.33, 5.67), old = (() => { const sr = S[0] / S[1] + S2[0] / S2[1], h = (7.93 - .4 - .32) / sr; return it.map(p => h * h * p.w / p.h); })();
  const k = o.ph.map((q, i) => area(q) / old[i]); ok(o.tx.at === 'bottom' && k.every(x => x > 2) && o.ph[1].y > o.ph[0].y, '띠 사진 2장 = 위아래로 · 글은 아래 · 넓이 ' + k.map(x => x.toFixed(1)).join('배 / ') + '배'); }
ok(check('세로1', [{ w: 900, h: 1600 }], T5, 12.33, 5.67).tx.at === 'right', '세로 사진 1장 = 글은 오른쪽');
// ③ 실제 슬라이드로 그려 글이 상자 밖으로 안 나오는지
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const svg = (w, h, i) => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '"><rect width="100%" height="100%" fill="' + ['#8FB3C9', '#D9B98A', '#9CC2A5', '#C9A0A0'][i % 4] + '"/><text x="50%" y="50%" font-size="' + Math.min(w, h) / 4 + '" text-anchor="middle" dominant-baseline="middle" fill="#fff">' + (i + 1) + '</text></svg>');
const F = '2027-01-01', md = d => +d.slice(5, 7) + '/' + +d.slice(8), addD = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), IM = {};
const photos = Object.entries(CASES).map(([k, [it, body]], a) => ({ id: 'p' + a, kick: 'HOUSEKEEPING', title: k, body, items: it.map(([w, h], i) => { IM[a + '_' + i] = svg(w, h, i); return { img: a + '_' + i, w, h, tag: k === '가로2_글' ? ['전', '후'][i] : '', cap: k === '가로2' ? '아래 글 예시' : '' }; }) }));
const html = M.deck({ F, doc: { photos, sum: { off: 1 } }, W: { R: [] }, pv: null, esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), md, addD, WD: '일월화수목금토', dow: d => new Date(d).getUTCDay(), f1: x => (+x || 0).toFixed(1), f2: x => (+x || 0).toFixed(2), n0: String, wkLabel: () => '', img: i => IM[i], shift: () => '', rooms: [], acts: [] });
await p.setContent('<style>body{margin:0}' + M.CSS + '</style>' + html);
for (const [i, s] of photos.entries()) { const e = p.locator('section[data-k="ph.' + s.id + '"]'); const over = await e.evaluate(x => { const t = x.querySelector('.pbody'); return t ? t.scrollHeight - t.clientHeight : 0; });
  ok(over <= 1, '~' + s.title + ' 글 넘침 ' + over + 'px'); await e.screenshot({ path: OUT + '/' + String(i + 1).padStart(2, '0') + '_' + s.title + '.png' }); }
ok(!fail, '모양 ' + photos.length + '가지를 실제 장으로 그림 · 글 넘침 없음');
await b.close(); console.log('\n' + pass + ' 통과 · ' + fail + ' 실패 · 사진 ' + OUT); process.exit(fail ? 1 : 0);
