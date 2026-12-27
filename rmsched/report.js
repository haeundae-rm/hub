// hub/rmsched/report.js — 📤 원청 보고 이미지 (2026-12-27 소장님: 내일 · 며칠 · 일주일 객실 상황과 출근 인원을 깔끔한 이미지로 복사)
// 숫자는 모두 주간 스케줄에서 가져옴: 체크아웃 · 재입(C/O − 필요재입 줄) · 정비수 · 출근인원 · 정비보조 출근
//   체크아웃만 못 고침. 나머지는 고칠 수 있고, 고친 값은 이 보고에만 쓰임 (스케줄은 읽기만 — 이 파일에는 저장이 없음)
//   재입과 정비수는 한 짝: 하나를 고치면 다른 하나 = 체크아웃 − 고친 값. 인당 정비수 = 정비수 ÷ 룸메이드 인원
//   이미지에는 인원수만 (이름 없음)
// setupReport({ C, S, Store, dlg, closeDlg, toast, copy, download, weekHols, today }) → { open }
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isN = v => typeof v === 'number' && isFinite(v);
const DW = ['월', '화', '수', '목', '금', '토', '일'];
const NOTE = '* 재입 현황 지속 모니터링 예정', MAX = 14;
const SHOW = [['num', '숫자'], ['both', '숫자 (추정치)'], ['tbd', '미확정']];

/** 하루 값: b = 스케줄 값 { co, jb, ppl, help } · o = 고친 값 { reent | jobs, ppl, help } */
export function calcDay(b, o = {}) {
  const co = b.co, has = isN(co);
  let reent, jobs;
  if (isN(o.jobs)) { jobs = o.jobs; reent = has ? Math.max(0, co - jobs) : null; }
  else if (isN(o.reent)) { reent = o.reent; jobs = has ? Math.max(0, co - reent) : b.jb; }
  else { reent = has ? Math.max(0, co - b.jb) : null; jobs = has ? co - reent : b.jb; }   // 배정 유닛이 체크아웃보다 많으면 재입 0 · 정비수 = 체크아웃
  const ppl = isN(o.ppl) ? o.ppl : b.ppl, help = isN(o.help) ? o.help : b.help;
  return { co: has ? co : null, reent, jobs, ppl, help, per: ppl > 0 ? jobs / ppl : null };
}
const f1 = v => v == null ? '-' : (Math.round(v * 10) / 10).toFixed(1);
const cnt = (v, u) => v == null ? '-' : v.toLocaleString() + u;
const mdK = d => Number(d.slice(5, 7)) + '월 ' + Number(d.slice(8)) + '일';

// ---------- 이미지 그리기 (캔버스에 바로 — 화면 크기 · 기기와 상관없이 늘 같은 모양)
const FF = 'Inter,"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const K = { navy: '#14295A', ink: '#152033', mut: '#5D6B80', line: '#DCE2EC', soft: '#F4F7FB', blue: '#1F5FD0', bg: '#E9F1FF', or: '#B45309', orB: '#FFF1DC', sat: '#1F5FD0', sun: '#C0392B', red: '#D92020' };
function pen(cv, W, H) {
  const k = 2; cv.width = W * k; cv.height = H * k;
  const g = cv.getContext('2d'); g.scale(k, k); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle';
  const font = (sz, w) => { g.font = `${w} ${sz}px ${FF}`; };
  return {
    g,
    w(t, sz, w) { font(sz, w); return g.measureText(t).width; },
    t(t, x, y, sz, w, c, al = 'left') { font(sz, w); g.fillStyle = c; g.textAlign = al; g.fillText(t, x, y); },
    box(x, y, bw, bh, r, fill, stroke) { g.beginPath(); g.roundRect(x, y, bw, bh, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); } }
  };
}
// 숫자는 크게 · 단위는 작게, 가운데 맞춤
function big(p, v, u, x, y, sz, c) {
  if (v == null) { p.t('-', x, y, sz, 700, K.mut, 'center'); return; }
  const n = typeof v === 'number' ? v.toLocaleString() : v, us = Math.round(sz * .5), a = p.w(n, sz, 800), b = p.w(u, us, 700), x0 = x - (a + b + 3) / 2;
  p.t(n, x0, y, sz, 800, c); p.t(u, x0 + a + 3, y + sz * .15, us, 700, c);
}
const est = (p, x, y, sz) => p.t('(추정치)', x, y, sz, 700, K.red, 'center');   // 12/27 소장님: 재입 숫자 밑에 빨간 (추정치)
function wrap(p, note, w, sz) {
  const out = [];
  String(note || '').split('\n').forEach(l => { let s = ''; for (const ch of l) { if (s && p.w(s + ch, sz, 500) > w) { out.push(s); s = ch.trimStart(); } else s += ch; } out.push(s); });
  while (out.length && !out[out.length - 1].trim()) out.pop();
  return out;
}
const dayC = r => r.hol || r.dow === 6 ? K.sun : r.dow === 5 ? K.sat : K.ink;
/** rows: [{ date, dow, hol, show, v: calcDay() }] · o: { note, asOf } */
export function drawReport(rows, o) {
  const cv = document.createElement('canvas'), one = rows.length === 1, PAD = 32, W = one ? 720 : 904, IN = W - PAD * 2;
  let p = pen(cv, W, 10); const L = wrap(p, o.note, IN - 130, 16);
  const HD = 104, body = one ? 118 + 12 + 118 + 12 + 78 : 54 + rows.length * 60, foot = Math.max(1, L.length) * 25, H = HD + 24 + body + 20 + foot + 20;
  p = pen(cv, W, H); const { g } = p, a = rows[0], z = rows[rows.length - 1];
  g.fillStyle = K.navy; g.fillRect(0, 0, W, HD);
  p.t('한화리조트 해운대 · 객실 정비', PAD, 34, 15, 500, '#B9C6E4'); p.t('출근 인원 보고', PAD, 68, 30, 800, '#fff');
  const dt = one ? `${mdK(a.date)} (${DW[a.dow]})` : `${mdK(a.date)} (${DW[a.dow]}) ~ ${mdK(z.date)} (${DW[z.dow]})`;
  p.t(dt, W - PAD, 68, one ? 26 : 23, 800, '#fff', 'right'); if (one && a.hol) p.t(a.hol, W - PAD, 34, 15, 700, '#FFC9C2', 'right');
  let y = HD + 24;
  if (one) {
    const v = a.v, tile = (x, w, l, fn, fill) => { p.box(x + .5, y + .5, w - 1, 117, 14, fill || K.soft, K.line); p.t(l, x + w / 2, y + 32, 16, 700, K.mut, 'center'); fn(x + w / 2, y + 76); };
    const w2 = (IN - 12) / 2, w3 = (IN - 24) / 3;
    tile(PAD, w2, '룸메이드 인원', (x, m) => big(p, v.ppl, '명', x, m, 42, K.ink)); tile(PAD + w2 + 12, w2, '정비보조 인원', (x, m) => big(p, v.help, '명', x, m, 42, K.ink));
    y += 130;
    tile(PAD, w3, '체크아웃', (x, m) => big(p, v.co, '실', x, m, 38, K.ink), '#fff');
    tile(PAD + w3 + 12, w3, '재입실 예상', (x, m) => {
      if (a.show === 'tbd') p.t('미확정', x, m, 28, 800, K.or, 'center');
      else if (a.show === 'both' && v.reent != null) { big(p, v.reent, '실', x, m - 8, 36, K.ink); est(p, x, m + 24, 15); }
      else big(p, v.reent, '실', x, m, 38, K.ink);
    }, '#fff');
    tile(PAD + (w3 + 12) * 2, w3, '정비수 예상', (x, m) => big(p, v.jobs, '실', x, m, 38, K.ink), '#fff');
    y += 130;
    p.box(PAD, y, IN, 78, 14, K.bg); p.t('예상 인당 정비수', PAD + 24, y + 39, 19, 700, K.navy);
    const s = v.per == null ? '-' : f1(v.per), uw = p.w('실', 19, 700); p.t('실', W - PAD - 24, y + 45, 19, 700, K.blue, 'right'); p.t(s, W - PAD - 24 - uw - 4, y + 39, 38, 800, K.blue, 'right');
    y += 78;
  } else {
    const C = [['날짜', 150], ['룸메이드', 110], ['정비보조', 110], ['체크아웃', 110], ['재입실 예상', 126], ['정비수 예상', 110], ['인당 정비수', 124]], hx = []; let x = PAD;
    C.forEach(([, w]) => { hx.push(x + w / 2); x += w; });
    const TH = 54 + rows.length * 60, px = PAD + IN - 124;
    g.save(); g.beginPath(); g.roundRect(PAD, y, IN, TH, 14); g.clip();
    g.fillStyle = K.soft; g.fillRect(PAD, y, IN, 54); g.fillStyle = K.bg; g.fillRect(px, y, 124, TH);
    C.forEach(([l], i) => p.t(l, hx[i], y + 27, 16, 700, i === 6 ? K.navy : K.mut, 'center'));
    rows.forEach((r, i) => {
      const t = y + 54 + i * 60, m = t + 30, v = r.v;
      g.fillStyle = K.line; g.fillRect(PAD, t, IN, 1);
      if (r.hol) { p.t(`${Number(r.date.slice(5, 7))}/${Number(r.date.slice(8))} (${DW[r.dow]})`, hx[0], m - 9, 19, 800, dayC(r), 'center'); p.t(r.hol, hx[0], m + 14, 13, 700, K.sun, 'center'); }
      else p.t(`${Number(r.date.slice(5, 7))}/${Number(r.date.slice(8))} (${DW[r.dow]})`, hx[0], m, 19, 800, dayC(r), 'center');
      big(p, v.ppl, '명', hx[1], m, 23, K.ink); big(p, v.help, '명', hx[2], m, 23, K.ink); big(p, v.co, '실', hx[3], m, 23, K.ink);
      if (r.show === 'tbd') p.t('미확정', hx[4], m, 18, 700, K.or, 'center');
      else if (r.show === 'both' && v.reent != null) { big(p, v.reent, '실', hx[4], m - 9, 23, K.ink); est(p, hx[4], m + 16, 13); }
      else big(p, v.reent, '실', hx[4], m, 23, K.ink);
      big(p, v.jobs, '실', hx[5], m, 23, K.ink); big(p, v.per == null ? null : f1(v.per), '실', hx[6], m, 24, K.blue);
    });
    g.restore(); p.box(PAD + .5, y + .5, IN - 1, TH - 1, 14, null, K.line);
    y += TH;
  }
  y += 20; L.forEach((l, i) => p.t(l, PAD, y + 12 + i * 25, 16, 500, K.mut));
  p.t(`${Number(o.asOf.slice(5, 7))}/${Number(o.asOf.slice(8))} 작성`, W - PAD, y + 12, 14, 500, '#8A96A8', 'right');
  return cv;
}
export function reportText(rows, o) {
  const re = r => r.show === 'tbd' ? '미확정' : cnt(r.v.reent, '실') + (r.show === 'both' && r.v.reent != null ? ' (추정치)' : '');
  const h = rows.length === 1 ? (rows[0].tmr ? '내일 (' + DW[rows[0].dow] + ') ' : '') + '출근 인원 보고' : '출근 인원 보고';
  return [h, ''].concat(...rows.map(r => [`✅ ${mdK(r.date)} (${DW[r.dow]})${r.hol ? ' ' + r.hol : ''}`, `• 룸메이드 인원 : ${cnt(r.v.ppl, '명')}`, `• 정비보조 인원 : ${cnt(r.v.help, '명')}`, `• 체크아웃 : ${cnt(r.v.co, '실')}`, `• 재입실 예상 : ${re(r)}`, `• 정비수 예상 : ${cnt(r.v.jobs, '실')}`, `• 예상 인당 정비수 : ${r.v.per == null ? '-' : f1(r.v.per) + '실'}`, '']), o.note || []).join('\n').trim();
}
let fontP = null;
const fonts = () => fontP || (fontP = Promise.race([Promise.all([500, 700, 800].flatMap(w => [document.fonts.load(`${w} 20px "Noto Sans KR"`, '한화리조트 해운대 객실 정비 출근 인원 보고 룸메이드 보조 체크아웃 재입실 예상 정비수 인당 미확정 추정치 현황 지속 모니터링 예정 작성 날짜 월화수목금토일 명실'), document.fonts.load(`${w} 20px Inter`, '0123456789.')])), new Promise(r => setTimeout(r, 2500))]).catch(() => {}));

const CSS = `
.rp h3{display:flex;align-items:center;gap:10px}.rp h3 small{font-size:13px;font-weight:500;color:var(--mut)}
.rp .rp-top{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;margin-bottom:10px}.rp .rp-top input{min-height:38px;padding:4px 8px;font-size:15px;width:auto}
.rp .rp-g{display:grid;grid-template-columns:minmax(0,1.32fr) minmax(0,1fr);gap:16px;align-items:start}.rp .rp-g.many{grid-template-columns:minmax(0,1.12fr) minmax(0,1fr)}
.rp table{border:1px solid var(--line);border-radius:10px;overflow:hidden}.rp th{background:var(--soft);color:var(--ink);font-size:13px;font-weight:700;padding:6px 3px;white-space:nowrap}
.rp td{padding:4px;font-size:15px;font-weight:700;white-space:nowrap}.rp td.d.sat{color:#1F5FD0}.rp td.d.sun{color:#C0392B}.rp td.d small{display:block;font-size:11px;line-height:1.2}
.rp td input{appearance:textfield;-moz-appearance:textfield;width:100%;max-width:74px;min-height:36px;padding:2px 4px;text-align:center;font-size:16px;font-weight:700;background:#FFFBE6}.rp td input.ed{background:#FFD59A;color:#7C2D12}
.rp td input::-webkit-inner-spin-button,.rp td input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.rp td.sh{min-width:104px}.rp td.d{padding:4px 7px}.rp td select{min-height:36px;padding:2px 4px;font-size:13px;font-weight:700;width:100%}.rp td.lk{background:#F2F5FA}.rp td.per{color:#1F5FD0;font-size:17px}
.rp th.hand{color:#D92020}.rp td input[data-k=reent]{border-color:#E58A8A}
.rp th select{min-height:28px;padding:0 2px;font-size:12px;width:100%}
.rp .rp-warn{background:#FFF1DC;color:#92400E;border-radius:9px;padding:8px 12px;font-size:13.5px;font-weight:700;margin:0 0 10px}
.rp .rp-note{min-height:62px;margin-top:4px;font-size:14.5px;padding:8px 10px}.rp .rp-pv{border:1px solid var(--line);border-radius:12px;background:#E9EDF3;padding:10px;text-align:center}.rp .rp-pv img{width:100%;height:auto;display:block;border-radius:6px;box-shadow:0 2px 10px rgba(16,35,63,.16)}
.rp .rp-pv.one img{max-width:460px;margin:0 auto}
@media(max-width:1180px){.rp .rp-g.many{grid-template-columns:minmax(0,1.42fr) minmax(0,1fr);gap:12px}}
@media(max-width:940px){.rp .rp-g,.rp .rp-g.many{grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){.rp thead{display:none}.rp table,.rp tbody{display:block}.rp tr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-bottom:6px solid #E9EDF3}.rp tr:last-child{border-bottom:0}.rp td{border:0;padding:4px 5px}.rp td::before{content:attr(data-l);display:block;font-size:11.5px;font-weight:700;color:var(--mut)}.rp td input{max-width:none}.rp td.sh{grid-column:span 2;order:6}.rp td.d{order:0;font-size:16px;padding:4px 5px}.rp td.lk{order:1}.rp td.per{order:2}.rp td[data-l=룸메이드]{order:3}.rp td[data-l=정비보조]{order:3}.rp td[data-l=정비수]{order:4}.rp td[data-l=재입]{order:5}.rp h3{flex-wrap:wrap;gap:0 10px}.rp .rp-top input{flex:1 1 38%;min-width:0}.rp .rp-top .seg{width:100%}.rp .rp-top .seg button{flex:1;padding:6px 4px}.rp td.lk{background:none}.rp .acts button{flex:1 1 40%}}
`;

export function setupReport(X) {
  const { C, S } = X, st = { from: '', to: '', ov: {}, show: {}, note: NOTE };
  let rows = [], blob = null, seq = 0;
  const add = C.addDays, wkC = {};
  const range = () => { const a = []; for (let d = st.from; d <= st.to && a.length < MAX; d = add(d, 1)) a.push(d); return a; };
  const weekOf = async mon => S.w && S.w.mon === mon ? S.w : S.weeks.includes(mon) ? (wkC[mon] || (wkC[mon] = await X.Store.getWeek(mon))) : null;
  const vals = r => { r.v = calcDay(r.b, st.ov[r.date]); r.show = st.show[r.date] || (r.date > add(X.today(), 1) ? 'both' : 'num'); };   // 내일까지는 숫자 · 그 뒤나 직접 넣은 날은 숫자 (추정치)
  async function load() {
    const me = ++seq, out = [], none = [];
    for (const date of range()) {
      const mon = C.mondayOf(date), w = await weekOf(mon), d = C.dowIdx(date);
      if (!w) { none.push(date); continue; }
      const x = C.dayCalc(w, d), h = X.weekHols(w).find(k => k.date === date);
      const r = { date, dow: d, hol: h ? h.name : '', tmr: date === add(X.today(), 1), b: { co: C.coEff(w, d), jb: x.jb, ppl: x.ppl, help: x.helpers } };
      vals(r); out.push(r);
    }
    if (me !== seq) return false;
    rows = out; rows.none = none; return true;
  }
  const $q = s => document.querySelector('#dlg .rp ' + s);
  const cell = (r, i, k, l) => `<td data-l="${l}"><input type="number" inputmode="numeric" min="0" data-k="${k}" data-i="${i}" value="${r.v[k] == null ? '' : r.v[k]}" aria-label="${mdK(r.date)} ${l}"></td>`;
  function body() {
    const t = X.today(), tm = add(t, 1), q = [['내일 하루', tm, tm], ['3일', tm, add(tm, 2)], ['일주일', tm, add(tm, 6)]]; if (S.w) q.push(['보는 주차', S.w.mon, add(S.w.mon, 6)]);
    const hit = q.findIndex(x => x[1] === st.from && x[2] === st.to), W = [];
    if (rows.none.length) W.push(`${rows.none.map(C.md).join(', ')}은 아직 주차를 만들지 않아 뺐어요`);
    const nc = rows.filter(r => r.v.co == null), np = rows.filter(r => !r.b.ppl);
    if (nc.length) W.push(`${nc.map(r => C.md(r.date)).join(', ')} 체크아웃이 아직 비어 있어요`);
    if (np.length) W.push(`${np.map(r => C.md(r.date)).join(', ')} 출근 인원이 아직 없어요`);
    return `<h3>원청 보고 이미지 <small>고친 숫자는 이 보고에만 쓰이고 스케줄은 바뀌지 않아요</small></h3>
    <div class="rp-top"><div class="seg">${q.map((x, i) => `<button data-q="${x[1]}|${x[2]}" class="${i === hit ? 'on' : ''}">${x[0]}</button>`).join('')}</div>
      <input type="date" data-dt="from" value="${st.from}" aria-label="첫날"> ~ <input type="date" data-dt="to" value="${st.to}" aria-label="끝날"></div>
    ${W.length ? `<p class="rp-warn">${W.map(esc).join('<br>')}</p>` : ''}
    ${!rows.length ? '<p class="empty">보여 줄 날이 없어요. 새 주차를 먼저 만들어 주세요.</p>' : `<div class="rp-g ${rows.length > 1 ? 'many' : ''}"><div>
      <table><thead><tr><th>날짜</th><th>룸메이드</th><th>정비보조</th><th>체크아웃</th><th class="hand">재입 ✎</th><th>${rows.length > 1 ? `<select data-all="1" aria-label="재입 표시 한꺼번에"><option value="">재입 표시</option>${SHOW.map(([k, l]) => `<option value="${k}">모두 ${l}</option>`).join('')}</select>` : '재입 표시'}</th><th>정비수</th><th>인당</th></tr></thead><tbody>
      ${rows.map((r, i) => `<tr data-r="${i}"><td class="d ${r.hol || r.dow === 6 ? 'sun' : r.dow === 5 ? 'sat' : ''}" data-l="날짜">${C.md(r.date)} (${DW[r.dow]})${r.hol ? `<small>${esc(r.hol)}</small>` : ''}</td>${cell(r, i, 'ppl', '룸메이드')}${cell(r, i, 'help', '정비보조')}<td class="lk" data-l="체크아웃" title="스케줄에서 그대로 가져와요">${r.v.co == null ? '-' : r.v.co}</td>${cell(r, i, 'reent', '재입')}<td class="sh" data-l="재입 표시"><select data-show="${i}" aria-label="${mdK(r.date)} 재입 표시">${SHOW.map(([k, l]) => `<option value="${k}" ${r.show === k ? 'selected' : ''}>${l}</option>`).join('')}</select></td>${cell(r, i, 'jobs', '정비수')}<td class="per" data-l="인당">${f1(r.v.per)}</td></tr>`).join('')}</tbody></table>
      <p class="lbl" style="margin:8px 0 0">재입 추정치를 직접 넣으면 정비수 · 인당 정비수가 바로 다시 계산돼요. 정비수를 고치면 재입이 맞춰져요. 칸을 비우면 스케줄 값으로 돌아가요. <button data-rst="1" style="min-height:30px;padding:2px 10px" hidden>스케줄 값으로 모두 되돌리기</button></p>
      <label class="lbl" style="display:block;margin-top:10px">아래 한마디<textarea class="rp-note" data-note="1">${esc(st.note)}</textarea></label></div>
      <div class="rp-pv ${rows.length === 1 ? 'one' : ''}"><img alt="보고 이미지 미리보기"></div></div>`}
    <div class="acts"><button data-a="x">닫기</button>${rows.length ? '<button data-a="t">글로 복사</button><button data-a="s">이미지 저장</button><button class="pri" data-a="c">이미지 복사</button>' : ''}</div>`;
  }
  // 숫자만 다시 넣기 (쓰는 칸은 건드리지 않음)
  function refresh(skip) {
    rows.forEach((r, i) => {
      vals(r); const tr = $q(`tr[data-r="${i}"]`), o = st.ov[r.date] || {}; if (!tr) return;
      ['ppl', 'help', 'reent', 'jobs'].forEach(k => { const e = tr.querySelector(`[data-k="${k}"]`); if (e !== skip) e.value = r.v[k] == null ? '' : r.v[k]; e.classList.toggle('ed', isN(o[k])); });
      tr.querySelector('.per').textContent = f1(r.v.per); tr.querySelector('[data-show]').value = r.show;
    });
    const b = $q('[data-rst]'); if (b) b.hidden = !rows.some(r => st.ov[r.date]);
    paint();
  }
  function paint() {
    const im = $q('.rp-pv img'); if (!im) return;
    const cv = drawReport(rows, { note: st.note, asOf: X.today() }); im.src = cv.toDataURL('image/png');
    blob = new Promise(r => cv.toBlob(r, 'image/png'));
  }
  async function render() { if (!await load()) return; const el = document.querySelector('#dlg .rp'); if (!el) return; el.innerHTML = body(); refresh(); }
  function setOv(date, k, v) {
    const o = Object.assign({}, st.ov[date]);
    if (v == null) delete o[k]; else { o[k] = v; if (k === 'reent') delete o.jobs; if (k === 'jobs') delete o.reent; }
    if (Object.keys(o).length) st.ov[date] = o; else delete st.ov[date];
  }
  async function open() {
    const tm = add(X.today(), 1); st.from = st.to = tm; Object.keys(wkC).forEach(k => delete wkC[k]);
    if (!document.getElementById('rpCss')) { const s = document.createElement('style'); s.id = 'rpCss'; s.textContent = CSS; document.head.appendChild(s); }
    const el = X.dlg('<p class="lbl">불러오는 중…</p>').querySelector('.dlg'); el.classList.add('rp'); el.style.width = 'min(1240px,100%)';
    el.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
      if (D.q) { [st.from, st.to] = D.q.split('|'); render(); return; }
      if (D.rst) { rows.forEach(r => { delete st.ov[r.date]; delete st.show[r.date]; }); refresh(); return; }
      if (D.a === 'x') { X.closeDlg(); return; }
      if (D.a === 't') { X.copy(reportText(rows, st)); return; }
      const fn = `출근인원보고_${rows[0].date}${rows.length > 1 ? '_' + rows[rows.length - 1].date : ''}.png`;
      if (D.a === 's') { if (await X.download(fn, await blob)) X.toast('이미지를 저장했어요'); return; }
      if (D.a === 'c') {
        try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': await blob })]); X.toast('이미지를 복사했어요 · 채팅창에 붙여 넣으세요 (Ctrl+V)'); }
        catch (err) { X.toast('이 기기에서는 바로 복사가 안 돼요 · 미리보기를 길게 눌러 복사하거나 [이미지 저장]을 써 주세요'); }
      }
    });
    el.addEventListener('input', e => {
      const t = e.target, D = t.dataset;
      if (D.note) { st.note = t.value; paint(); return; }
      if (!D.k) return;
      const r = rows[+D.i], v = t.value.trim() === '' ? null : Math.max(0, Math.round(Number(t.value)));
      setOv(r.date, D.k, v != null && isN(v) ? v : null);
      if (D.k === 'reent' && v != null && st.show[r.date] !== 'num') st.show[r.date] = 'both';   // 재입을 직접 넣으면 (추정치)로 — [숫자]를 일부러 골랐으면 그대로
      refresh(t);
    });
    el.addEventListener('change', e => {
      const t = e.target, D = t.dataset;
      if (D.k) { refresh(); return; }
      if (D.show) { st.show[rows[+D.show].date] = t.value; refresh(); return; }
      if (D.all) { if (t.value) rows.forEach(r => { st.show[r.date] = t.value; }); t.value = ''; refresh(); return; }
      if (D.dt && t.value) {
        st[D.dt] = t.value; if (st.to < st.from) st[D.dt === 'from' ? 'to' : 'from'] = t.value;
        if (st.to > add(st.from, MAX - 1)) { st.to = add(st.from, MAX - 1); X.toast(`한 번에 ${MAX}일까지 만들 수 있어요`); }
        render();
      }
    });
    await fonts(); render().catch(err => X.toast('불러오지 못했어요: ' + (err.message || err)));
  }
  return { open };
}
