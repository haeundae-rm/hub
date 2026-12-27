// hub/rmsched/app.js — 🗓️ 룸메이드 주간 스케줄 (2026-11-25, claude.ai 시제품에서 옮김)
// 엑셀 '룸메이드 스케줄표'(주간 스케줄 · 일일 스케줄 · HK 전파 · 공지용)를 그대로 옮긴 편성판. 계산은 core.js(RMCore — 화면·저장소 모름)
// 저장: rmsched/cfg = 기본값(월 만근 · 총 객실 · 기본유닛 · 기본휴무 · 정비보조 명단) · rmsched/{월요일 YYYY-MM-DD} = 그 주 (규칙 v28: 소장 · 부소장만)
// 로그인: 소장 · 부소장 (허브 · 재고조사와 같은 계정 — 이 기기에서 한 번 들어가면 계속 열림)
// 하우스키퍼 공용 계정 (11/25): HK 전파 (전체)만 봄. 원본(rmsched/…)은 못 읽고, 소장 · 부소장이 저장할 때 같이 쓰는 rmsched_hk/{날짜}(그날 HK 전파 내용만)를 읽음
import * as DB from '../../rm/app/store.js';
import { setupPub } from './pub.js?v=2026.12.27-1';   // 📢 휴무 게시 · 미확인자 (12/25, 메이드 앱 「내 휴무」)
import { setupReport } from './report.js?v=2026.12.27-3';   // 📤 원청 보고 이미지 (12/27)
import { openBlockPick } from './blockpick.js?v=2026.12.13-1';   // 🗺 작업객실 도면 (11/25)
import { prune as bkPrune, newId as bkNewId, FLOORS as BK_FLOORS, ROOMS as BK_ROOMS, parseMsg as bkParse, sameWork as bkSame, addBlock as bkAdd, dedupe as bkDedupe, aliasOf as bkAlias } from '../blocks.js?v=2026.12.13-1';
{
const C = window.RMCore, $ = id => document.getElementById(id);
const { DAYS, STATUSES, OFF, isNum, num, addDays, md } = C;
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const f1 = v => v == null ? '' : (Math.round(v * 10) / 10).toFixed(1);
const nv = v => isNum(v) ? v : '';
const tv = v => v == null ? '' : String(v);   // 숫자 · 글자 모두 (미정비 이월)
const today = () => { const t = new Date(Date.now() + 9 * 3600e3); return t.toISOString().slice(0, 10); };
const toast = m => { const t = $('toast'), bad = !!(window.UI && UI.isBad(m)); t.textContent = m; t.classList.add('on'); t.classList.toggle('bad', bad); clearTimeout(toast.h); if (bad) t.onclick = () => t.classList.remove('on', 'bad'); else toast.h = setTimeout(() => t.classList.remove('on'), 2600); };   // 12/6 실패 알림은 빨강 · 눌러야 닫힘
const clone = o => o == null ? null : JSON.parse(JSON.stringify(o));

// ---------- 저장소: 아티팩트 db (없으면 이 브라우저에만)
const Store = {
  local: false,
  async init() {},
  async getCfg() { return clone(await DB.get('rmsched/cfg')); },
  async setCfg(c) { await DB.set('rmsched/cfg', c); },
  async listWeeks() { const ids = (await DB.getQuery('rmsched', [])).map(d => d.id); Store.bakIds = ids.filter(id => /^bak-\d{4}-\d\d-\d\d$/.test(id)); return ids.filter(id => /^\d{4}-\d\d-\d\d$/.test(id)).sort(); },
  bakIds: [],
  // 12/18 자동 저장본: rmsched/bak-{월요일} = 그 주차의 지난 저장본 (압축) 최근 BAK_MAX 개 — 규칙 v29 rmsched/{d} 안이라 규칙 추가 없음
  async getBak(mon) { return clone(await DB.get('rmsched/bak-' + mon)); },
  async setBak(mon, b) { await DB.set('rmsched/bak-' + mon, b); },
  async delBak(id) { await DB.del('rmsched/' + id); },
  async getWeek(mon) { return clone(await DB.get('rmsched/' + mon)); },
  async setWeek(w) { await DB.set('rmsched/' + w.mon, w); },
  async getHol(y) { return clone(await DB.get('rmsched/hol-' + y)); },
  async setHol(h) { await DB.set('rmsched/hol-' + h.year, h); },
  async delWeek(mon) { await DB.del('rmsched/' + mon); }
};

// ---------- 상태
// 12/6 소장님: 휴대폰에선 근무표를 한 화면에 (이름 + 7일) — 화면 폭 760px 이하일 때만. PC 는 예전 그대로
//   휴대폰에서도 [🖥 전체 보기] 누르면 PC 와 같은 표 (이 기기에 기억)
const PHQ = window.matchMedia('(max-width:760px)');
const phPref = () => { try { return localStorage.getItem('rmsched_phview') || ''; } catch (e) { return ''; } };
const isPh = () => PHQ.matches && phPref() !== 'full';
const S = { cfg: null, weeks: [], w: null, holX: {}, tab: 'week', di: 0, brush: 'edit', ordMode: false, undo: [], showChk: false, blocks: null, by: '', snaps: [], si: 0 };

// ---------- 🗺 작업객실 ↔ 자동 배정 🚧 장기 미정비 블럭 (11/25 소장님: 두 곳에 같이 쓰이게)
//   작업객실 줄에서 도면으로 고르면 meta/blocks 에 블럭으로 저장 → 그 기간 자동 배정에서 빠짐 · 이 표의 날짜별 객실 수는 블럭에서 자동 계산
//   자동 배정 화면에서 넣은 블럭도 이 주에 걸리면 줄로 나타남. 줄 x.bid = 블럭 id (없으면 예전처럼 손으로 적는 줄)
async function loadBlocks() { try { S.blocks = ((await DB.get('meta/blocks')) || {}).list || []; } catch (e) { S.blocks = S.blocks || []; } }
const wkDays = () => Array.from({ length: 7 }, (_, i) => addDays(S.w.mon, i));
function blockRow(b, x) { const ds = wkDays(); x.name = b.name; x.bid = b.id; x.n = b.rooms.length; x.d = ds.map(d => (b.from <= d && d <= b.to ? b.rooms.length : null)); x.resume = md(addDays(b.to, 1)); return x; }
function syncWork() {
  if (!S.w || !S.blocks) return false;
  const before = JSON.stringify(S.w.work), ds = wkDays(), lo = ds[0], hi = ds[6], by = {};
  S.blocks.forEach(b => { by[b.id] = b; });
  const on = b => b && b.from <= hi && b.to >= lo;
  // 12/11: 겹쳐서 합쳐진(지워진) 블럭 줄 → 남은 블럭 줄로 (남은 블럭 줄이 이미 있으면 뺌)
  S.w.work = S.w.work.filter(x => {
    if (!x.bid || by[x.bid]) return true;
    const k = bkAlias(S.blocks, x.bid); if (!k) return true;
    if (S.w.work.some(y => y !== x && y.bid === k.id)) return false;
    x.bid = k.id; return true;
  });
  S.w.work = S.w.work.filter(x => !x.bid || on(by[x.bid]) || !by[x.bid]);   // 다른 주로 옮겨진 블럭 줄은 이 주에서 뺌
  S.w.work.forEach(x => { if (x.bid) { if (by[x.bid]) blockRow(by[x.bid], x); else { delete x.bid; delete x.n; } } });   // 블럭이 지워졌으면 손으로 적는 줄로
  S.blocks.filter(b => on(b) && !S.w.work.some(x => x.bid === b.id)).forEach(b => S.w.work.push(blockRow(b, { name: '', d: Array(7).fill(null), resume: '' })));
  const ch = JSON.stringify(S.w.work) !== before; if (ch) saveW(); return ch;
}
// merge: 새로 넣는 블럭이 이미 있는 같은 작업이면 새로 만들지 않고 그 블럭 기간만 넓힘 (12/11) → 합쳐진 블럭을 돌려줌 (없으면 null)
async function putBlock(blk, del, merge) {
  const cur = ((await DB.get('meta/blocks')) || {}).list || [];
  let list = cur.filter(y => y.id !== del), hit = null;
  if (blk && merge) { const r = bkAdd(list, blk); list = r.list; hit = r.hit; }
  else list = list.filter(y => y.id !== (blk && blk.id)).concat(blk ? [blk] : []);
  list = bkPrune(list, today());
  await DB.set('meta/blocks', { list, at: DB.SERVER_TIME, by: S.by || '' });
  S.blocks = list;
  return hit;
}
// 12/11: 이미 겹쳐 들어간 블럭 정리 — 같은 작업(기간 겹침 + 객실 80% 이상 같음)은 먼저 넣은 것 하나로 합침
async function dedupeWork() {
  await loadBlocks();
  const d = bkDedupe(S.blocks); if (!d.n) { toast('겹친 작업이 없어요'); syncWork(); draw(); return; }
  if (!(await ask(`같은 작업이 겹쳐 있어요: ${d.names.join(' · ')}. 하나로 합칠까요? 먼저 넣은 작업을 남기고 기간만 합쳐요 (자동 배정 🚧 장기 미정비 · 다른 주차도 같이).`, '합치기'))) return;
  setSave('저장 중…');
  try { const cur = ((await DB.get('meta/blocks')) || {}).list || [], r = bkDedupe(cur); await DB.set('meta/blocks', { list: bkPrune(r.list, today()), at: DB.SERVER_TIME, by: S.by || '' }); S.blocks = bkPrune(r.list, today()); }
  catch (e) { setSave('저장 실패'); toast('정리하지 못했어요: ' + (e && (e.code || e.message) || e)); return; }
  S.undo.push(JSON.stringify(S.w)); syncWork(); saveW(); draw();
  toast(`겹친 작업 ${d.n}건을 합쳤어요`);
}
async function editWorkMap(i) {
  await loadBlocks();
  const x = i >= 0 ? S.w.work[i] : null, b = x && x.bid ? S.blocks.find(y => y.id === x.bid) : null, ds = wkDays();
  const other = {}; S.blocks.filter(y => !b || y.id !== b.id).forEach(y => y.rooms.forEach(r => { other[r] = y.name + ' ' + md(y.from) + '~' + md(y.to); }));
  let from = ds[0], to = ds[6];
  if (x && !b) { const on = x.d.map((v, d) => (isNum(v) && v > 0 ? d : -1)).filter(d => d >= 0); if (on.length) { from = ds[on[0]]; to = ds[on[on.length - 1]]; } }
  const res = await openBlockPick({ name: (b && b.name) || (x && x.name) || '', rooms: b ? b.rooms : [], from: b ? b.from : from, to: b ? b.to : to, prio: b ? b.prio : false, base: S.w.mon, other });
  if (!res) return;
  const blk = Object.assign({}, b || {}, res, { id: b ? b.id : bkNewId(), memo: (b && b.memo) || '룸메이드 스케줄에서', by: S.by || '', at: Date.now() });
  setSave('저장 중…');
  let hit = null;
  try { hit = await putBlock(blk, null, !b); } catch (e) { setSave('저장 실패'); toast('블럭을 저장하지 못했어요: ' + (e && (e.code || e.message) || e)); return; }
  if (hit) {   // 12/11: 이미 있는 같은 작업 → 새 줄을 만들지 않고 그 작업 기간만 넓힘
    change(w => { if (i >= 0 && w.work[i] && !w.work.some((y, j) => j !== i && y.bid === hit.id)) w.work[i].bid = hit.id; else if (i >= 0) w.work.splice(i, 1); });
    syncWork(); draw(); toast(`이미 있는 '${hit.name}' 작업과 같아서 새로 만들지 않고 기간만 합쳤어요 (${md(hit.from)}~${md(hit.to)})`); return;
  }
  change(w => { let row = i >= 0 ? w.work[i] : null; if (!row) { row = { name: '', d: Array(7).fill(null), resume: '' }; w.work.push(row); } row.bid = blk.id; });
  syncWork(); draw();
  toast('🗺 ' + blk.name + ' ' + blk.rooms.length + '실 · ' + md(blk.from) + '~' + md(blk.to) + ' — 자동 배정에서도 빠져요');
}
const defCfg = () => ({ fullDays: 21, rooms: 417, roster: [], helpers: [] });

// 저장: 고친 뒤 0.8초 모아 한 번 · 문서마다 한 번에 하나씩
const q = { w: { t: 0, busy: false, again: false }, c: { t: 0, busy: false, again: false } };
function setSave(t) { $('saveSt').textContent = (Store.local ? '이 브라우저에만 · ' : '') + t; }
function saveW() { P.paint(); clearTimeout(q.w.t); setSave('저장 대기…'); q.w.t = setTimeout(() => flush('w'), 800); }
function saveC() { clearTimeout(q.c.t); q.c.t = setTimeout(() => flush('c'), 800); }
async function flush(k) {
  const Q = q[k]; Q.t = 0;   // 12/21: 기다리던 타이머는 끝났음 — 안 비우면 계속 '저장 대기'로 보여 실시간 반영이 미뤄짐
  if (Q.busy) { Q.again = true; return; }
  Q.busy = true; setSave('저장 중…');
  try {
    // 12/18: 오래 열어 둔 화면이 옛 내용으로 덮어쓰지 않게 — 저장 직전 서버 것이 내가 연 뒤에 바뀌었으면 덮어쓰지 않고 새로 불러옴
    //   (3주차 휴무 · 신청순이 다른 화면에 열려 있던 빈 주차로 통째로 덮인 일). 새 주차 · 엑셀 가져오기 · 빈 주차는 'force' 로 한 번 덮어씀
    let stale = null, cur = null;
    if (k === 'w' && S.w) { try { cur = await Store.getWeek(S.w.mon); } catch (e) { cur = null; } }
    if (k === 'w' && S.w && S.wBase !== 'force' && cur && isNum(cur.at) && cur.at > (S.wBase || 0)) stale = cur;
    if (k === 'w' && S.w && cur && !stale) await bakMaybe(cur, S.w);   // 12/18: 덮어쓰기 전 서버 것을 자동 저장본으로
    // 12/21 부소장님 실시간 반영: 다른 화면이 먼저 저장했으면 버리지 않고 합침 — 내가 고친 칸만 내 것으로, 나머지는 다른 화면 것 (같은 칸을 둘 다 고쳤으면 내 것)
    if (stale && S.wBaseDoc && stale.mon === S.w.mon) {
      const mg = merge3(S.wBaseDoc, S.w, stale); if (!Array.isArray(mg.v.work)) mg.v.work = [];
      await bakMaybe(stale, mg.v);
      S.w = mg.v; S.undo = []; stale = null;
      liveMark(); draw(); drawBar();
      toast(mg.n ? `다른 화면에서도 같은 칸을 고쳐서 내 것(${mg.n}칸)으로 맞췄어요 — 다른 화면 변경은 합쳐졌어요` : '다른 화면에서 고친 내용과 합쳐서 저장했어요');
    }
    if (stale) { S.w = stale; S.wBase = stale.at; S.wBaseDoc = clone(stale); S.undo = []; if (!Array.isArray(S.w.work)) S.w.work = []; setSave('새로 불러옴'); draw(); toast('다른 화면에서 이 주차가 바뀌어 있어 최신 내용을 다시 불러왔어요 (방금 고친 것은 저장되지 않았어요 — 다시 해 주세요)'); }
    else if (k === 'w' && S.w) { const at = Date.now(); S.w.at = at; mySaves.add(at); const snap = clone(S.w); S.wBase = at; S.wBaseDoc = snap; await Store.setWeek(clone(snap)); pushHk(clone(S.w)); P.auto(clone(snap)); if (liveMon !== S.w.mon) watchWeek(); if (!S.weeks.includes(S.w.mon)) { S.weeks.push(S.w.mon); S.weeks.sort(); drawBar(); } }
    if (k === 'c') { const c = clone(S.cfg); cfgMine = JSON.stringify(c); await Store.setCfg(c); }
    if (!stale) { const t = new Date(Date.now() + 9 * 3600e3); setSave('저장됨 ' + t.toISOString().slice(11, 16)); }
  } catch (e) { setSave('저장 실패'); toast('저장하지 못했어요: ' + (e && (e.code || e.message) || e)); }
  Q.busy = false; if (Q.again) { Q.again = false; flush(k); }
}
// ---------- 🕘 자동 저장본 (12/18 부소장님: 3주차 휴무가 통째로 지워진 뒤 — 되살릴 수 있게)
//   저장할 때마다 덮어쓰기 직전 서버 내용을 rmsched/bak-{월요일} 에 남김: 마지막 저장본 뒤 BAK_GAP 이 지났거나,
//   휴무 칸 · 신청순이 한꺼번에 BAK_DROP 개 이상 줄어드는 저장이면 바로. 최근 BAK_MAX 개만 · BAK_KEEP 일 지난 주차 저장본은 지움
const BAK_MAX = 30, BAK_GAP = 15 * 60e3, BAK_DROP = 3, BAK_KEEP = 35;
const bakCache = {};
function wStat(w) { let off = 0, ord = 0; (w && w.rows || []).forEach(r => { if (!r.name) return; (r.st || []).forEach(x => { if (x && x !== '독립') off++; }); if (isNum(r.ord)) ord++; }); return { off, ord }; }
async function zip(str) {
  try { if (!window.CompressionStream) throw 0; const cs = new Blob([str]).stream().pipeThrough(new CompressionStream('gzip')); const buf = new Uint8Array(await new Response(cs).arrayBuffer()); let b = ''; for (let i = 0; i < buf.length; i += 8192) b += String.fromCharCode.apply(null, buf.subarray(i, i + 8192)); return 'gz:' + btoa(b); } catch (e) { return str; }
}
async function unzip(v) {
  if (!/^gz:/.test(v)) return v; const bin = atob(v.slice(3)), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}
async function bakLoad(mon) { if (!bakCache[mon]) { let b = null; try { b = await Store.getBak(mon); } catch (e) {} bakCache[mon] = b && Array.isArray(b.v) ? b : { mon, v: [] }; } return bakCache[mon]; }
async function bakPush(w, why) {
  if (!w || Store.local) return false;
  const B = await bakLoad(w.mon), at = isNum(w.at) ? w.at : Date.now();
  if (B.v.length && B.v[B.v.length - 1].at === at) return false;   // 같은 판은 한 번만
  B.v.push({ at, saved: Date.now(), by: S.by || '', why: why || '', n: wStat(w), z: await zip(JSON.stringify(w)) });
  while (B.v.length > BAK_MAX) B.v.shift();
  try { await Store.setBak(w.mon, B); return true; } catch (e) { B.v.pop(); return false; }
}
async function bakMaybe(cur, next) {
  try {
    const B = await bakLoad(cur.mon), last = B.v[B.v.length - 1], a = wStat(cur), b = wStat(next);
    const drop = (a.off - b.off >= BAK_DROP) || (a.ord - b.ord >= BAK_DROP) || (next.rows || []).length < (cur.rows || []).length;
    if (!last || drop || Date.now() - (last.saved || 0) >= BAK_GAP) await bakPush(cur, drop ? '크게 바뀌기 전' : '');
  } catch (e) {}
}
async function bakPrune() {
  const cut = addDays(today(), -BAK_KEEP);
  for (const id of Store.bakIds || []) if (id.slice(4) < cut) { try { await Store.delBak(id); } catch (e) {} }
}
async function bakDlg() {
  if (!S.w) return;
  await flushNow();
  delete bakCache[S.w.mon]; const B = await bakLoad(S.w.mon), now = wStat(S.w);
  const tm = t => { const d = new Date(t + 9 * 3600e3).toISOString(); return md(d.slice(0, 10)) + ' ' + d.slice(11, 16); };
  const list = B.v.slice().reverse();
  const m = dlg(`<h3>🕘 자동 저장본 · ${esc(C.weekTitle(S.w))}</h3>
    <p class="lbl" style="margin:0 0 8px">지금: 휴무 칸 ${now.off} · 신청순 ${now.ord}명. 고칠 때마다 이전 내용이 자동으로 남아요 (최근 ${BAK_MAX}개). 되살려도 ↶ 되돌리기로 다시 돌아갈 수 있어요.</p>
    ${list.length ? `<div style="max-height:52vh;overflow:auto">${list.map((x, i) => `<div class="tools" style="justify-content:space-between;border-bottom:1px solid #E5E9F0;padding:6px 0"><span><b>${tm(x.at)}</b> ${x.by ? '· ' + esc(x.by) : ''} <span class="lbl">휴무 칸 ${x.n ? x.n.off : '-'} · 신청순 ${x.n ? x.n.ord : '-'}명${x.why ? ' · ' + esc(x.why) : ''}</span></span><span><button data-bk="${B.v.length - 1 - i}" data-mode="off">휴무·신청순만</button> <button data-bk="${B.v.length - 1 - i}" data-mode="all">전체</button></span></div>`).join('')}</div>`
      : '<p>아직 남은 저장본이 없어요. 이 주차를 고치면 그때부터 자동으로 남아요.</p>'}
    <div class="acts"><button data-a="x">닫기</button></div>`);
  m.querySelector('.dlg').onclick = async e => {
    const t = e.target; if (t.dataset && t.dataset.a === 'x') return closeDlg();
    if (!t.dataset || t.dataset.bk == null) return;
    const x = B.v[+t.dataset.bk]; let snap = null; try { snap = JSON.parse(await unzip(x.z)); } catch (err) { return toast('저장본을 읽지 못했어요'); }
    const only = t.dataset.mode === 'off';
    if (!await ask(`${tm(x.at)} 저장본으로 ${only ? '휴무(신청 · 사유 · 휴 · 캔슬 · 교육) · 신청순만 되살릴까요? 유닛 · 메모 · 명단은 지금 그대로예요.' : '이 주차 전체를 되살릴까요? (유닛 · 메모 · 명단 · 일일 스케줄 모두)'}`, '되살리기')) return;
    closeDlg();
    await bakPush(S.w, '되살리기 전');
    if (only) {
      let n = 0;
      change(w => { w.rows.forEach(r => { const o = r.name && snap.rows.find(y => y.name === r.name); if (!o) return; r.st = r.st.map((s0, d) => { const v = o.st[d] || ''; const keep = s0 === '독립' && !v; return keep ? s0 : v; }); r.ord = isNum(o.ord) ? o.ord : null; r.early = !!o.early; n++; }); });
      toast(n + '명의 휴무 · 신청순을 되살렸어요');
    } else { const mon = S.w.mon; change(w => { Object.keys(w).forEach(k => delete w[k]); Object.assign(w, snap, { mon }); }); toast('되살렸어요'); }
  };
}
// 💾 저장 (12/18 부소장님: 실시간 저장은 그대로 + 혹시 몰라 직접 누르는 저장) — 기다리던 저장을 바로 하고, 지금 내용을 저장본 목록에도 하나 남김
async function saveNow() {
  if (!S.w) return; const bt = $('saveNowBtn'); if (bt) bt.disabled = true;
  try {
    await flushNow();
    if (Store.local) { toast('저장했어요'); return; }
    delete bakCache[S.w.mon];
    const added = await bakPush(clone(S.w), '💾 직접 저장');
    const t = new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16);
    toast(added ? `저장했어요 (${t}) · 🕘 저장본 목록에도 남겼어요` : `저장했어요 (${t}) · 바뀐 내용이 없어 저장본은 그대로예요`);
  } catch (e) { toast('저장하지 못했어요: ' + (e && (e.code || e.message) || e)); }
  finally { const b2 = $('saveNowBtn'); if (b2) b2.disabled = false; }
}
// ---------- HK 전파용 사본: rmsched_hk/{YYYY-MM-DD} — 하우스키퍼(야간 · 오더테이커)가 읽는 그날 HK 전파 (전체) 내용만
//   주차를 저장할 때 · 주차를 열 때 그 주 7일을 다시 씀 (바뀐 날만). 규칙에 rmsched_hk 가 아직 없으면 조용히 건너뜀
const hkSent = {};
// 날짜 칸 (11/25): 인계 대상 = 내일 → 주황 강조 · 고른 칸은 남색 · 나머지는 회색
function chipCls(on, ds, tm) { return [on ? 'on' : '', ds === tm ? 'tmr' : '', !on && ds !== tm ? 'dim' : ''].join(' ').trim(); }
function hkSnap(w, di) {
  const V = C.dailyView(w, di), s = V.sum, r1 = v => v == null ? null : Math.round(v * 10) / 10;
  return { date: V.date, rm: V.rm.map(x => ({ n: x.r.name, u: isNum(x.u) ? x.u : null, up: !!x.up })),
    sum: { res: nv(s.res) === '' ? null : s.res, co: nv(s.co) === '' ? null : s.co, jb: s.jb, ppl: s.ppl, coRe: nv(s.coRe) === '' ? null : s.coRe, per: r1(s.per), reent: r1(s.reent) },
    note: V.D.note || '', helpers: V.helpers.map(x => x.name),
    // 👥 명단 (11/27 소장님): 그 주 주간 스케줄 전체 명단 — 순번 = 줄 순서 · d = 그날 상태 · out = 메모에 '퇴사' (휴무 사유 메모 자체는 안 보냄)
    //   하우스키퍼 '👥 명단' 탭 · 정비보고서 명단(카드 순서 · 명단 밖 이름 · 결산)이 이걸 씀
    mon: w.mon, all: w.rows.filter(r => r.name).map(r => ({ n: r.name, d: r.st[di] || '', out: /퇴사/.test(r.memo || '') })) };
}
async function pushHk(w) {
  if (!w || Store.local) return;
  for (let di = 0; di < 7; di++) {
    let o; try { o = hkSnap(w, di); } catch (e) { continue; }
    const key = JSON.stringify(o); if (hkSent[o.date] === key) continue;
    try { await DB.set('rmsched_hk/' + o.date, Object.assign(o, { at: DB.SERVER_TIME, by: S.by || '' })); hkSent[o.date] = key; }
    catch (e) { if (/permission/i.test(String(e && (e.code || e.message)))) return; }   // 규칙 v29 에 rmsched_hk 가 붙기 전
  }
}
// 고치기: 되돌리기용으로 앞 상태를 남김
function change(fn, opt = {}) {
  if (!S.w) return;
  S.undo.push(JSON.stringify(S.w)); if (S.undo.length > 40) S.undo.shift();
  fn(S.w); saveW(); if (!opt.quiet) draw(); else drawUndo();
}
function undo() { if (!S.undo.length) return; S.w = JSON.parse(S.undo.pop()); saveW(); drawBar(); draw(); toast('되돌렸어요'); }
function drawUndo() { const b = $('undoBtn'); if (b) b.disabled = !S.undo.length; }

// ---------- 시작
async function start() {
  if (S.started) return; S.started = true;
  await Store.init();
  try {
    S.cfg = (await Store.getCfg()) || defCfg(); cfgMine = JSON.stringify(S.cfg);
    S.weeks = await Store.listWeeks();
    watchCfg();
    setTimeout(bakPrune, 5000);
    const t = today(), mon = C.mondayOf(t);
    const pick = S.weeks.includes(mon) ? mon : S.weeks[S.weeks.length - 1];
    if (location.hash === '#hk') S.tab = 'hk';   // 허브 하우스키퍼 칸 → 'HK 전파' 탭으로 바로 (11/25)
    if (pick) await openWeek(pick); else { await loadHol(Number(t.slice(0, 4))); drawBar(); draw(); }
    setSave(Store.local ? '저장 준비됨' : '불러옴');
  } catch (e) { S.started = false; setSave('불러오기 실패'); $('view').innerHTML = '<div class="empty"><b>불러오지 못했어요</b>' + esc(/permission/i.test(String(e && (e.code || e.message))) ? '권한이 없어요 — Firestore 규칙 v28(rmsched)이 게시됐는지 확인해 주세요' : (e && (e.code || e.message) || e)) + '</div>'; }
}
// 하우스키퍼: 어제부터 올라온 HK 전파 사본만 읽음 (주차 · 탭 · 위 띠 숨김)
async function startHk() {
  if (S.started) return; S.started = true; S.hkOnly = true; S.tab = 'hk';
  try { const h = document.querySelector('.top h1'); if (h && h.firstChild) h.firstChild.textContent = '📣 HK 배정 · 인계사항'; document.body.classList.add('hkonly'); } catch (e) {}   // 11/26: 하우스키퍼 화면 제목 (휴대폰에서 '룸메이…'로 잘리던 것)
  $('weekBar').hidden = true;
  document.querySelectorAll('#tabs button').forEach(b => { b.hidden = !['hk', 'ros'].includes(b.dataset.tab); });   // 11/27: 하우스키퍼는 HK 전파 · 👥 명단 두 탭만
  try {
    const from = addDays(today(), -1);
    // 11/25 소장님: 소장 · 부소장이 고치면 하우스키퍼 화면에 바로 (실시간 구독) — 보고 있던 날짜는 그대로
    await new Promise((res, rej) => {
      let first = true;
      DB.listenQuery('rmsched_hk', [['date', '>=', from]], docs => {
        const cur = S.snaps && S.snaps[S.si] ? S.snaps[S.si].date : addDays(today(), 1);   // 처음엔 내일(인계 대상)
        S.snaps = docs.map(d => d.data).filter(x => x && x.date).sort((a, b) => a.date < b.date ? -1 : 1).slice(0, 8);
        const i = S.snaps.findIndex(x => x.date === cur), j = S.snaps.findIndex(x => x.date === addDays(today(), 1)) >= 0 ? S.snaps.findIndex(x => x.date === addDays(today(), 1)) : S.snaps.findIndex(x => x.date === today()); S.si = i >= 0 ? i : j >= 0 ? j : 0;
        setSave('보기 전용 · ' + new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16) + ' 반영'); draw();
        if (first) { first = false; res(); }
      }, e => { if (first) { first = false; rej(e); } });
    });
  } catch (e) { S.started = false; setSave('불러오기 실패'); $('view').innerHTML = '<div class="empty"><b>불러오지 못했어요</b>' + esc(/permission/i.test(String(e && (e.code || e.message))) ? '아직 HK 전파 보기 권한이 없어요 — Firestore 규칙에 rmsched_hk(하우스키퍼 읽기)를 붙여야 해요' : (e && (e.code || e.message) || e)) + '</div>'; }
}
async function openWeek(mon) {
  if (S.w) await flushNow();
  const w = await Store.getWeek(mon); if (!w) return toast('그 주차를 찾지 못했어요');
  S.w = w; S.wBase = isNum(w.at) ? w.at : 0; S.wBaseDoc = clone(w); S.undo = [];
  if (!Array.isArray(S.w.work)) S.w.work = [];
  watchWeek(); P.watch();
  await syncPrevWeek();
  await loadBlocks(); syncWork();
  await loadHol(Number(mon.slice(0, 4))); await loadHolNext(mon);
  pushHk(clone(S.w));
  watchAct();
  const t = today(), tm = addDays(t, 1); S.di = (tm >= mon && tm <= addDays(mon, 6)) ? C.dowIdx(tm) : (t >= mon && t <= addDays(mon, 6)) ? C.dowIdx(t) : 0;   // 11/25: 처음엔 내일(인계 대상) 칸
  drawBar(); draw();
}
// ---------- 12/21 부소장님: 실시간 반영 — 컴퓨터 두 대에서 같이 열어도 한쪽에서 고치면 다른 쪽에 1~2초 안에 보이게
//   주차(rmsched/{월요일})와 명단 · 기본값(rmsched/cfg)을 지켜봄. 내가 저장한 것(mySaves)은 무시
//   내가 고치는 중(저장 대기 · 칸 편집 창 · 입력칸 · 대화창)이면 미뤘다가 끝나면 반영. 저장이 겹치면 flush 에서 merge3 로 합침
//   반영하면 되돌리기 목록은 비움 (다른 사람 변경까지 되돌아가지 않게)
const mySaves = new Set(), liveLog = [];
let liveUnsub = null, liveMon = null, liveWait = null, cfgUnsub = null, cfgWait = null, cfgMine = '';
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const idArr = a => Array.isArray(a) && a.length > 0 && a.every(x => isObj(x) && x.id != null);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// 3방향 합치기: base(내가 열었던 것) · mine(지금 내 화면) · theirs(서버 최신). 둘 다 바꾼 곳은 mine — n = 그런 칸 수
function merge3(base, mine, theirs) {
  let n = 0;
  const go = (b, m, t) => {
    if (same(m, b)) return clone(t);
    if (same(t, b) || same(m, t)) return clone(m);
    if (isObj(b) && isObj(m) && isObj(t)) {
      const o = {}; new Set([...Object.keys(m), ...Object.keys(t)]).forEach(k => {
        if (!(k in m) && k in b) { if (!same(t[k], b[k])) o[k] = clone(t[k]); return; }   // 내가 지움 (다른 화면이 안 고쳤으면)
        if (!(k in t) && k in b) { if (!same(m[k], b[k])) o[k] = clone(m[k]); return; }   // 다른 화면이 지움
        const v = go(b[k], m[k], t[k]); if (v !== undefined) o[k] = v;
      }); return o;
    }
    if ((idArr(m) || idArr(t)) && Array.isArray(b) && Array.isArray(m) && Array.isArray(t) && [b, m, t].every(a => !a.length || idArr(a))) {   // 줄(rows): id 로 맞춤
      const bi = new Map(b.map(x => [x.id, x])), mi = new Map(m.map(x => [x.id, x])), out = [];
      t.forEach(x => { if (!bi.has(x.id)) return out.push(clone(x)); if (!mi.has(x.id)) { if (!same(x, bi.get(x.id))) out.push(clone(x)); return; } out.push(go(bi.get(x.id), mi.get(x.id), x)); });
      m.forEach((x, i) => { if (bi.has(x.id) || out.some(y => y.id === x.id)) return; const prev = m[i - 1], at = prev ? out.findIndex(y => y.id === prev.id) : -1; out.splice(at + 1, 0, clone(x)); });   // 내가 넣은 줄은 내 자리 뒤에
      return out;
    }
    if (Array.isArray(b) && Array.isArray(m) && Array.isArray(t) && b.length === m.length && m.length === t.length) return m.map((x, i) => go(b[i], x, t[i]));
    n++; return clone(m);
  };
  return { v: go(base, mine, theirs), n };
}
const busyNow = () => {
  if (q.w.t || q.w.busy || q.c.t || q.c.busy) return true;
  if (!$('pop').hidden || !$('dlg').hidden) return true;
  const a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox' && a.type !== 'file');
};
function liveMark() { setSave('실시간 반영 ' + new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)); }
function keepView(fn) { const sx = window.scrollX, sy = window.scrollY, tl = [...document.querySelectorAll('#view .scroll')].map(e => e.scrollLeft); fn(); window.scrollTo(sx, sy); document.querySelectorAll('#view .scroll').forEach((e, i) => { if (tl[i]) e.scrollLeft = tl[i]; }); }
function applyRemoteWeek(d) {
  if (!S.w || d.mon !== S.w.mon) return;
  const act = S.w.act; S.w = clone(d); if (!Array.isArray(S.w.work)) S.w.work = []; if (act && !S.w.act) S.w.act = act;
  S.wBase = d.at; S.wBaseDoc = clone(d); S.undo = [];
  syncWork(); keepView(() => { drawBar(); draw(); }); liveMark();
  toast('다른 화면에서 고친 내용이 반영됐어요');
}
function watchWeek() {
  if (liveUnsub) { try { liveUnsub(); } catch (e) {} liveUnsub = null; }
  liveMon = S.w ? S.w.mon : null; liveWait = null;
  if (!S.w || Store.local || !DB.listenDoc) return;
  const mon = S.w.mon;
  try {
    liveUnsub = DB.listenDoc('rmsched/' + mon, (d, meta) => {
      liveLog.push([d && d.at, meta && meta.pending, Date.now()]); if (liveLog.length > 20) liveLog.shift();
      if (!d || (meta && meta.pending) || !S.w || S.w.mon !== mon || d.mon !== mon || !isNum(d.at)) return;
      if (mySaves.has(d.at) || d.at === S.wBase) return;   // 내가 저장한 것 · 이미 반영한 것
      if (S.wBase === 'force') return;   // 새 주차 · 엑셀 가져오기 직후 첫 저장 전
      if (busyNow()) { liveWait = d; return; }
      applyRemoteWeek(d);
    }, () => {});
  } catch (e) { liveUnsub = null; }
}
function watchCfg() {
  if (cfgUnsub || Store.local || !DB.listenDoc) return;
  try {
    cfgUnsub = DB.listenDoc('rmsched/cfg', (c, meta) => {
      if (!c || (meta && meta.pending)) return;
      const j = JSON.stringify(c); if (j === cfgMine || j === JSON.stringify(S.cfg)) return;
      if (busyNow()) { cfgWait = c; return; }
      S.cfg = clone(c); cfgMine = j; if (S.tab !== 'week') keepView(draw); liveMark();
    }, () => {});
  } catch (e) { cfgUnsub = null; }
}
window.__rmLive = () => ({ wBase: S.wBase, mon: S.w && S.w.mon, liveMon, hasUnsub: !!liveUnsub, wait: liveWait && liveWait.at, busy: busyNow(), qw: Object.assign({}, q.w), qc: Object.assign({}, q.c), my: [...mySaves], log: liveLog.slice(-8) });   // 점검용 (콘솔)
// 미뤄 둔 반영: 손을 뗀 뒤 (저장 끝 · 창 닫힘 · 입력칸에서 나감) 넣음 — 그사이 내가 저장했으면 flush 에서 이미 합쳐짐
setInterval(() => {
  if (busyNow()) return;
  if (liveWait) { const d = liveWait; liveWait = null; if (S.w && d.mon === S.w.mon && d.at !== S.wBase && !mySaves.has(d.at) && S.wBase !== 'force') { Store.getWeek(d.mon).then(cur => { if (cur && !busyNow() && S.w && cur.mon === S.w.mon && isNum(cur.at) && cur.at !== S.wBase && !mySaves.has(cur.at)) applyRemoteWeek(cur); else if (cur && busyNow()) liveWait = cur; }).catch(() => {}); } }
  if (cfgWait) { const c = cfgWait; cfgWait = null; const j = JSON.stringify(c); if (j !== JSON.stringify(S.cfg)) { S.cfg = clone(c); cfgMine = j; if (S.tab !== 'week') keepView(draw); liveMark(); } }
}, 1200);
// 12/5 소장님: 정비보고서(jbr/{날})의 실제 출근을 읽어 와 이 주 w.act 에 담음 — 정비보고서는 읽기만 (안 건드림)
//   지난 날 · 오늘만 · 정비보고서가 고쳐지면 바로 따라옴. 다르면 근무표 칸에 '추가 출근' / '추가 휴무' 표시 + 출근일수는 실제대로
let actUnsub = null;
function watchAct() {
  if (actUnsub) { try { actUnsub(); } catch (e) {} actUnsub = null; }
  if (!S.w || Store.local || !DB.listenQuery) return;
  const mon = S.w.mon, last = addDays(mon, 6) < today() ? addDays(mon, 6) : today();
  if (mon > last) return;   // 아직 안 온 주
  try {
    actUnsub = DB.listenQuery('jbr', [['date', '>=', mon]], docs => {
      if (!S.w || S.w.mon !== mon) return;
      const names = S.w.rows.filter(r => r.name).map(r => r.name), act = {};
      docs.map(d => d.data).filter(x => x && x.date >= mon && x.date <= last).forEach(x => { const o = C.actFromReport(x, names); if (o) act[x.date] = o; });
      if (JSON.stringify(act) === JSON.stringify(S.w.act || {})) return;
      S.w.act = act; saveW(); if (S.tab === 'week') draw();
    }, () => {});
  } catch (e) { actUnsub = null; }
}
// 12/5: 지난 주차를 나중에 고쳐도 이번 주 '지난주 누적'이 따라오게 — 주차를 열 때 지난 주차(7일 전) 합계로 다시 맞춤 (매월 1일부터 새로 · ↶ 되돌리기 가능)
async function syncPrevWeek() {
  const pm = addDays(S.w.mon, -7); if (!S.weeks.includes(pm)) return;
  let P = null; try { P = await Store.getWeek(pm); } catch (e) { return; }
  const before = JSON.stringify(S.w), n = C.syncPrev(S.w, P);
  if (!n) return;
  S.undo.push(before); saveW();
  setTimeout(() => toast(`지난주 누적 ${n}명을 ${C.weekTitle(P)} 합계에 맞췄어요`), 300);
}
async function flushNow() { if (q.w.t) { clearTimeout(q.w.t); q.w.t = 0; await flush('w'); } }

// 12/19 부소장님: 주차 초안 / 확정 — 초안이면 체크아웃 '원래 + 미정비 추가' 두 칸, 확정하면 한 숫자로 합침
const draftOf = w => C.isDraft(w, C.mondayOf(today()));
function confHtml(w) {
  if (draftOf(w)) return `<span class="wst dr" title="체크아웃 미정비 추가가 따로 보이는 초안이에요">초안</span><button id="confW" class="pri" title="체크아웃 미정비 추가를 합쳐서 확정해요">✅ 확정하기</button>`;
  const c = w.conf, t = c && c.at ? new Date(c.at + 9 * 3600e3).toISOString() : '';
  return `<span class="wst ok" title="${c && c.by ? esc(c.by) + ' 확정' : '확정된 주차'}">확정${t ? ' ' + md(t.slice(0, 10)) + ' ' + t.slice(11, 16) : ''}</span><button id="unconfW" class="sm" title="다시 초안으로 — 확정할 때 합친 미정비 추가를 다시 나눠 보여 줘요">확정 풀기</button>`;
}
async function confirmW() {
  const w = S.w, a = (w.sum.coAdd || []).map((v, d) => isNum(v) ? (d < 7 ? DAYS[d] : '다음 월') + ' ' + (isNum(w.sum.co[d]) ? w.sum.co[d] : 0) + '+' + v + '=' + C.coEff(w, d) : '').filter(Boolean);
  if (!await ask(`${C.weekTitle(w)}를 확정할까요? ${a.length ? '체크아웃에 미정비 추가를 합쳐요 — ' + a.join(' · ') : '체크아웃 미정비 추가는 없어요.'} ('확정 풀기'로 다시 나눌 수 있어요)`, '확정')) return;
  change(x => C.confirmWeek(x, S.by)); drawBar(); toast('확정했어요');
}
async function unconfirmW() {
  if (!await ask(`${C.weekTitle(S.w)} 확정을 풀고 초안으로 돌릴까요? 확정할 때 합친 미정비 추가는 다시 따로 보여요.`, '확정 풀기')) return;
  change(x => C.unconfirmWeek(x)); drawBar(); toast('초안으로 돌렸어요');
}
const P = setupPub({ DB, C, S, esc, toast, ask, today, copy, isPh, draftOf });
// ---------- 위 띠: 주차 고르기 · 새 주차 · 엑셀
function drawBar() {
  const w = S.w, i = w ? S.weeks.indexOf(w.mon) : -1;
  $('weekBar').innerHTML = (w ? `<div class="wk"><button class="ds-nav" id="prevW" ${i <= 0 ? 'disabled' : ''} aria-label="지난 주차">‹</button>
      <select id="weekSel" aria-label="주차">${S.weeks.slice().reverse().map(m => `<option value="${m}" ${m === w.mon ? 'selected' : ''}>${md(m)} ~ ${md(addDays(m, 6))}</option>`).join('')}</select>
      <button class="ds-nav" id="nextW" ${i >= S.weeks.length - 1 ? 'disabled' : ''} aria-label="다음 주차">›</button>
      <h2>${esc(C.weekTitle(w))}<span class="rng">${md(w.mon)} ~ ${md(addDays(w.mon, 6))}</span></h2>${confHtml(w)}<span id="pubBar"></span></div>` : '<div class="wk"><h2>주차 없음</h2></div>') +
    `<span class="sp"></span>
    <button id="undoBtn" ${S.undo.length ? '' : 'disabled'}>↶ 되돌리기</button>${w ? '<button id="saveNowBtn" title="지금 내용을 바로 저장하고 저장본 목록에도 남겨요 (평소에도 자동 저장돼요)">💾 저장</button>' : ''}${isPh() ? '' : '<button id="newW" class="pri">＋ 새 주차 만들기</button>'}
    <details class="wkmore" id="wkMore"><summary title="저장본 · 엑셀 · 주차 삭제">⋯ 더보기 ▾</summary><div>${isPh() ? '<button id="newW" class="pri">＋ 새 주차 만들기</button>' : ''}${w ? '<button id="bakBtn" title="자동으로 남은 이전 저장본에서 되살려요">🕘 저장본 되살리기</button>' : ''}<button id="impX">엑셀 가져오기</button>${w ? '<button id="expX">엑셀로 내려받기</button><button id="delWTop" class="dan" title="지금 보고 있는 주차를 지워요">🗑 주차 삭제</button>' : ''}</div></details>`;
  P.paint();   // 12/21 부소장님: 자주 안 쓰는 건 ⋯ 더보기로
}
$('weekBar').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const i = S.weeks.indexOf(S.w && S.w.mon), dm = b.closest('details'); if (dm) dm.open = false;
  if (b.id === 'prevW') openWeek(S.weeks[i - 1]);
  else if (b.id === 'nextW') openWeek(S.weeks[i + 1]);
  else if (b.id === 'undoBtn') undo();
  else if (b.id === 'confW') confirmW();
  else if (b.id === 'unconfW') unconfirmW();
  else if (b.id === 'bakBtn') bakDlg();
  else if (b.id === 'saveNowBtn') saveNow();
  else if (b.id === 'newW') newWeekDlg();
  else if (b.id === 'impX') $('fileIn').click();
  else if (b.id === 'expX') exportX();
  else if (b.id === 'delWTop') delWeekDlg();
});
// 12/5: 주차 삭제 (위 띠 버튼 · 명단 · 기본값 > 백업 버튼 같이 씀) — 지운 주차의 HK 전파 날짜도 함께 정리, 지운 뒤엔 바로 앞 주차를 엶
function delWeekDlg() {
  if (!S.w) return;
  const w = S.w, m = w.mon;
  ask(`${C.weekTitle(w)} (${md(m)} ~ ${md(addDays(m, 6))}) 주차를 지울까요? 근무표 · 일일 스케줄 · 정비보조 출근이 모두 지워져요. 지우기 전에 이 주차만 담은 백업 파일(.json)을 자동으로 내려받아 둬요 (백업 불러오기로 되살릴 수 있어요).`, '지우기').then(async ok => {
    if (!ok) return;
    try { await download(`룸메이드_스케줄_${m}_삭제전.json`, new Blob([JSON.stringify({ app: 'rmsched', v: 1, at: today() + ' 삭제 전', cfg: S.cfg, weeks: { [m]: clone(w) }, hol: null }, null, 1)], { type: 'application/json' })); } catch (e) {}
    clearTimeout(q.w.t); q.w.t = 0;
    try { await Store.delWeek(m); } catch (e) { toast('지우지 못했어요: ' + (e && (e.code || e.message) || e)); return; }
    await P.drop(m);
    if (!Store.local) for (let d = 0; d < 7; d++) { const ds = addDays(m, d); try { const o = await DB.get('rmsched_hk/' + ds); if (o && o.mon === m) await DB.del('rmsched_hk/' + ds); delete hkSent[ds]; } catch (e) {} }
    const i = S.weeks.indexOf(m); S.weeks = S.weeks.filter(x => x !== m); S.w = null; S.undo = []; watchWeek();
    if (S.weeks.length) await openWeek(S.weeks[Math.max(0, Math.min(i - 1, S.weeks.length - 1))]); else { drawBar(); draw(); }
    toast(C.weekTitle(w) + ' 주차를 지웠어요');
  });
}
$('weekBar').addEventListener('change', e => { if (e.target.id === 'weekSel') openWeek(e.target.value); });
$('chkSlot').addEventListener('click', e => { if (e.target.closest('#chkBtn')) { S.showChk = !S.showChk; draw(); } });   // 12/14 점검 띠 (탭 줄 오른쪽)
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.tab = b.dataset.tab; closePop(); if (S.tab === 'hol') { S.holMsg = ''; holSyncRoster(); } draw(); });

{ const f = () => { if (!S.started || S.hkOnly || isPh() === !!S.ph) return; closePop(); drawBar(); draw(); }; PHQ.addEventListener ? PHQ.addEventListener('change', f) : PHQ.addListener(f); }
function draw() {
  if ($('chkSlot')) $('chkSlot').innerHTML = '';
  S.ph = isPh(); document.body.classList.toggle('ph', S.ph);
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === S.tab));
  drawUndo();
  const v = $('view');
  if (S.hkOnly) { v.innerHTML = S.tab === 'ros' ? rosHtml() : hkHtml(); return; }
  if (S.tab === 'ros') { S.tab = 'set'; S.setSub = 'ros'; document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === 'set')); }   // 12/21 👥 명단은 명단 · 기본값 안으로
  if (S.tab === 'set') { v.innerHTML = setHtml(); return; }
  if (S.tab === 'hol') { v.innerHTML = holHtml(); return; }
  if (!S.w) { v.innerHTML = '<div class="empty"><b>아직 주차가 없어요</b>지금 쓰는 엑셀 스케줄표를 가져오거나 빈 주차를 만들어 시작하세요.<br><br><button class="pri" id="impX2">엑셀 가져오기</button> <button id="blankW">이번 주 빈 주차 만들기</button></div>'; return; }
  S.chkHtml = '';
  v.innerHTML = S.tab === 'week' ? weekView() : S.tab === 'day' ? dayHtml() : S.tab === 'hk' ? hkHtml() : S.tab === 'ros' ? rosHtml() : noticeHtml();
  $('chkSlot').innerHTML = S.chkHtml || '';   // 12/14 점검 띠: 탭 줄 오른쪽 (주간 · 근무표일 때만)
  P.paint(); syncScroll(); pinHead();
}

// 12/10 위쪽 고정: 제목 띠 · 주차 띠+탭 · 주간 고정 묶음 높이를 재서 고정 위치와 근무표 상자 높이를 맞춤
// (12/10-2: 머리줄을 스크롤 따라 내리던 방식은 빠르게 내리면 늦게 따라와서 없앰 — 근무표 상자 안 스크롤 + CSS sticky 로)
function stickVars() {
  const r = document.documentElement.style, hd = document.querySelector('header.top'), sk = $('stk'), wh = document.querySelector('.wkhead');
  const h1 = hd ? hd.offsetHeight : 0, h2 = sk ? sk.offsetHeight : 0, h3 = wh ? wh.offsetHeight : 0;
  r.setProperty('--hdH', h1 + 'px'); r.setProperty('--stkH', h2 + 'px'); r.setProperty('--gridTop', (h1 + h2 + h3) + 'px');
}
let stickRO = null;
function pinHead() {
  stickVars();
  if (!window.ResizeObserver) return;
  if (!stickRO) stickRO = new ResizeObserver(stickVars);
  stickRO.disconnect();
  [document.querySelector('header.top'), $('stk'), document.querySelector('.wkhead')].forEach(x => x && stickRO.observe(x));
}
window.addEventListener('resize', stickVars);
stickVars();

// =============== 주간 스케줄 ===============
const ordCls = o => !isNum(o) ? '' : o <= 9 ? 'o1' : o <= 19 ? 'o2' : o <= 29 ? 'o3' : 'o4';
// 근무표와 일별 요약의 요일 칸을 같은 자리 · 같은 폭으로 (왼쪽 4칸 합 = 일별 요약 첫 칸)
const CW = { no: 44, gp: 44, ord: 66, nm: 116, day: 124, prev: 72, cnt: 64, tot: 64, memo: 280 };
const CL = CW.no + CW.gp + CW.ord + CW.nm;
// 12/26 부소장님: 화면 가운데 — 위쪽 띠와 표를 같은 너비(1618)로. 넓은 PC 에서 창이 그보다 좁으면 메모 → 요일 칸 순으로 줄어듦 (--dayW · --memoW 는 index.html)
const vw = (k, n) => `var(${k},${n}px)`, DAYW = vw('--dayW', CW.day), MEMOW = vw('--memoW', CW.memo);
const pxw = x => (typeof x === 'number' ? x + 'px' : x);
const COLW = { grid: `calc(${CL + CW.prev + CW.cnt + CW.tot}px + 7*${DAYW} + ${MEMOW})`, sum: `calc(${CL}px + 8*${DAYW})` };
const COLG = {
  grid: '<colgroup>' + [CW.no, CW.gp, CW.ord, CW.nm, ...Array(7).fill(DAYW), CW.prev, CW.cnt, CW.tot, MEMOW].map(x => `<col style="width:${pxw(x)}">`).join('') + '</colgroup>',
  sum: '<colgroup>' + [CL, ...Array(8).fill(DAYW)].map(x => `<col style="width:${pxw(x)}">`).join('') + '</colgroup>'
};
// 휴대폰: 순번 · 그룹 · 메모 칸 없이 (메모는 이름 누르면) — 신청순 + 이름 + 7일이 390px 화면에 들어감
const CWP = { ord: 26, nm: 54, day: 41, prev: 36, cnt: 32, tot: 34 };
const COLP = {
  grid: CWP.ord + CWP.nm + CWP.day * 7 + CWP.prev + CWP.cnt + CWP.tot, sum: CWP.ord + CWP.nm + CWP.day * 8,
  gridG: '<colgroup>' + [CWP.ord, CWP.nm, ...Array(7).fill(CWP.day), CWP.prev, CWP.cnt, CWP.tot].map(x => `<col style="width:${x}px">`).join('') + '</colgroup>',
  sumG: '<colgroup>' + [CWP.ord + CWP.nm, ...Array(8).fill(CWP.day)].map(x => `<col style="width:${x}px">`).join('') + '</colgroup>'
};
const phBtn = () => PHQ.matches ? `<button id="phView" class="phv">${S.ph ? '🖥 전체 보기' : '📱 휴대폰 보기'}</button>` : '';
function weekHtml() {
  const w = S.w, P = S.ph, iss = C.issues(w), t = today();
  const dupO = new Set(iss.ord.map(x => x.id)), dupN = new Set(iss.name.map(x => x.id));
  let h = `<button class="chk ${iss.total ? 'bad' : ''}" id="chkBtn">${iss.total ? '확인 필요 ' + iss.total + '건' : '점검 이상 없음'}<span>${iss.total ? '· 누르면 내용을 봐요' : '· 입력 규칙에 맞게 입력되었어요'}</span></button>`;
  S.chkHtml = h; h = weekTop() + '<div class="wkhead">';   // 12/10 위쪽 고정 묶음 시작 (공휴일 안내는 고정 안 함) · 12/14 점검 띠는 탭 줄 오른쪽(#chkSlot)으로
  if (S.showChk && iss.total) h += `<div class="chklist">
    ${iss.unit.length ? `<div><b>유닛 미입력 ${iss.unit.length}</b> ${iss.unit.map(x => esc(x.name) + '(' + DAYS[x.d] + ')').join(', ')}</div>` : ''}
    ${iss.ord.length ? `<div><b>신청순 중복 ${iss.ord.length}</b> ${iss.ord.map(x => esc(x.name) + ' ' + x.ord).join(', ')}</div>` : ''}
    ${iss.name.length ? `<div><b>이름 중복 ${iss.name.length}</b> ${iss.name.map(x => esc(x.name)).join(', ')}</div>` : ''}
    ${iss.noOrd.length ? `<div><b>신청순 없음 ${iss.noOrd.length}</b> ${iss.noOrd.map(x => esc(x.name)).join(', ')} <span class="lbl">(신청 휴무가 있는데 신청순이 없어요 · 고정 근무 제외)</span></div>` : ''}
    ${iss.gap.length ? `<div><b>신청순 빈 번호</b> ${iss.gap.join(', ')}번 <button id="ordCompactBtn" style="min-height:30px;padding:2px 10px;margin-left:6px">번호 당기기</button></div>` : ''}
    ${iss.over.length ? `<div><b>만근 초과 ${iss.over.length}</b> ${iss.over.map(x => esc(x.name)).join(', ')} <span class="lbl">(합계 &gt; 월 만근 ${w.fullDays}일)</span></div>` : ''}</div>`;
  const B = [['edit', '칸 편집'], ['신청', '신청'], ['사유', '사유'], ['휴', '휴'], ['독립', '독립'], ['교육', '교육'], ['캔슬', '캔슬'], ['clear', '비우기']];
  const nextOrd = C.nextOrd(w);
  h += `<div class="tools wtools">${weekSubHtml()}<span class="vsep"></span><span class="lbl">칸을 누르면</span><div class="seg" id="brush">${B.map(([k, l]) => `<button data-b="${k}" class="${S.brush === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <button id="ordBtn" class="${S.ordMode ? 'pri' : ''}">${S.ordMode ? '신청순 매기는 중 · 다음 ' + nextOrd + '번 (끝내기)' : '신청순 매기기'}</button>
    <button id="offImg">📷 카톡 사진으로 휴무 넣기</button>
    <button id="addRow">＋ 직원 추가</button><button id="repImg">📤 원청 보고</button>${phBtn()}</div>`;   // 12/21: 월 만근 · 총 객실은 '명단 · 기본값' 탭으로
  if (S.ordMode) h += `<div class="ban w">카톡에 올라온 순서대로 이름을 누르세요 (9시 이전 신청은 이름 정보에서 '9시 이전 신청'을 체크하면 늘 맨 뒤 번호로). 번호가 있는 이름을 다시 누르면 번호가 빠져요. <button id="ordClear" style="margin-left:8px;min-height:30px;padding:2px 10px">신청순 모두 지우기</button></div>`;
  h += '</div>';   // 12/10 위쪽 고정 묶음 끝
  h += `<div class="scroll noin wide ${S.ordMode ? 'ordmode' : ''}" id="gridScroll"><table class="g wkt" style="width:${pxw(P ? COLP.grid : COLW.grid)}">${P ? COLP.gridG + '<thead><tr><th>신청</th><th class="nm">성명</th>' : COLG.grid + '<thead><tr><th>순번</th><th>그룹</th><th>신청순</th><th class="nm">직원성명</th>'}`;
  const hols = weekHols(w);
  DAYS.forEach((d, i) => { const ds = addDays(w.mon, i), hd = hols.find(x => x.date === ds), g = C.dayGap(w, i); h += `<th class="${i === 5 ? 'sat' : i === 6 || hd ? 'sun' : ''} ${ds === t ? 'today' : ''} ${g.k === 'bad' ? 'short' : ''}" title="${[hd ? hd.name : '', g.k === 'bad' ? g.need + '명 필요 · ' + g.t + ' (' + g.n + '실을 더 정비해야 함, 1명 9실 기준)' : ''].filter(Boolean).map(esc).join(' · ')}">${d}<br>${md(ds)}${hd ? '<br><small>' + esc(hd.name) + '</small>' : ''}${g.k === 'bad' ? `<small class="gapd">● ${esc(g.t)}</small>` : ''}</th>`; });   // 12/21 부족한 요일 표시
  const cut = C.monthCut(w.mon), nm = Number(addDays(w.mon, 6).slice(5, 7));   // 12/5: 달이 바뀌는 주 — 이번주 · 합계 모두 1일부터 새로
  h += P ? `<th>지난<br>누적</th>${cut > 0 ? `<th class="mcut">이번<br><small>${md(addDays(w.mon, cut))}~</small></th><th class="mcut">합계<br><small>${nm}월</small></th>` : '<th>이번<br>주</th><th>합계</th>'}</tr></thead><tbody>`
    : `<th>지난주<br>누적</th>${cut > 0 ? `<th class="mcut">이번주<br><small>${md(addDays(w.mon, cut))}부터</small></th><th class="mcut">합계<br><small>${nm}월분</small></th>` : '<th>이번주</th><th>합계</th>'}<th>특이사항 메모</th></tr></thead><tbody>`;
  let no = 0, fxShown = false;
  w.rows.forEach(r => {
    // 12/5 소장님: 그룹 구분 줄은 '고정 근무'만 남김 (A · B · C 그룹 / 그룹 없음 줄은 없앰)
    if (r.group === '고정' && !fxShown) { h += `<tr class="gs"><td colspan="${P ? 12 : 15}">고정 근무 (기본휴무 유지)</td></tr>`; fxShown = true; }
    const k = C.rowCalc(w, r); no++;
    const mm = C.memoDates(r.memo, w.mon);   // 12/19 부소장님: 메모 속 날짜 → 칸에 '메모 확인' 표시만 (휴무는 직접)
    h += `<tr class="${r.group === '고정' ? 'fx' : ''}" data-r="${r.id}">${P ? '' : `<td class="no">${no}</td><td class="gp">${esc(r.group)}</td>`}<td class="ord ${ordCls(r.ord) || 'nord'} ${dupO.has(r.id) ? 'dup' : ''}">${isNum(r.ord) ? r.ord : P ? '-' : '미신청'}</td>
      <td class="nm ${dupN.has(r.id) ? 'dup' : ''} ${P && r.memo ? 'hasmemo' : ''}" data-nm="1"${P && r.memo ? ` title="${esc(r.memo)}"` : ''}>${esc(r.name)}${!P && isNum(r.upDay) ? `<span class="uptag" title="매주 ${DAYS[r.upDay]}요일부터 1유닛 증량 (8유닛까지 · 새 주차 만들 때 자동)">${DAYS[r.upDay]} +1</span>` : ''}</td>`;
    for (let d = 0; d < 7; d++) {
      const st = r.st[d] || '', u = r.u[d], miss = C.WORK.includes(st) && !isNum(u), dsd = addDays(w.mon, d), cano = r.can && OFF.includes(st) && r.can.from <= dsd && dsd <= r.can.to;   // 12/21 근무 가능 기간
      const ax = C.actDiff(w, r, d);   // 12/5 정비보고서 실제와 다름
      // 추가 출근 칸은 출근 칸처럼 보이게 (휴무 색 · 글자 없앰, 유닛은 그대로) — 스케줄 원래 값은 저장된 그대로, 칸에 마우스를 올리면 보임
      const sh = ax === 'plus' ? '' : st, mt = mm[d] ? '📝 메모: ' + mm[d].join(' / ') : '';
      const tt = [cano ? `근무 가능 기간 ${md(r.can.from)}~${md(r.can.to)}` : '', ax ? `정비보고서: ${ax === 'plus' ? `실제로 출근함 (스케줄은 ${st || '유닛 없음'})` : '실제로 안 나옴 (스케줄은 출근)'} · 출근일수는 실제대로 셈` : '', mt].filter(Boolean).join('\n'), tip = tt ? ` title="${esc(tt)}"` : '';
      h += `<td class="c ${sh ? 'st-' + sh : ''} ${OFF.includes(sh) ? 'off' : ''} ${miss ? 'miss' : ''} ${ax ? 'ax-' + ax : ''} ${mt ? 'mm' : ''} ${cano ? 'cano' : ''}" data-d="${d}"${tip}>${cano ? '<i class="cant">가능</i>' : ''}<span class="s">${esc(sh)}</span><span class="u">${nv(u)}</span>${ax ? `<i class="axt">${ax === 'plus' ? (P ? '+출근' : '추가 출근') : (P ? '+휴무' : '추가 휴무')}</i>` : ''}</td>`;
    }
    const shown = isNum(r.prev) || k.all;
    h += k.cut
      ? `<td class="n pv ${r.prevHand ? 'hand' : ''}" data-pv="1" title="${r.prevHand ? '수기 입력 (자동 맞춤 안 함) · ' : ''}${k.pm}월 최종 = 지난주 누적 ${nv(r.prev) || 0} + ${k.pm}월 ${k.before}일 · 누르면 고쳐요">${nv(r.prev)}${shown ? `<small class="pmEnd">${k.pm}월 최종 ${k.prevEnd}</small>` : ''}</td><td class="n ${k.all > 5 ? 'hot' : ''}" title="${k.pm % 12 + 1}월 1일부터 ${k.cnt}일 · 이번 주 7일 전체 ${k.all}일">${k.cnt}</td><td class="n ${k.over ? 'over' : ''}" title="${k.pm % 12 + 1}월 1일부터 ${k.total}일">${shown ? k.total : ''}</td>`
      : `<td class="n pv ${r.prevHand ? 'hand' : ''}" data-pv="1" title="${r.prevHand ? '수기 입력 (자동 맞춤 안 함) · ' : ''}누르면 고쳐요">${nv(r.prev)}</td><td class="n ${k.all > 5 ? 'hot' : ''}">${k.cnt}</td><td class="n ${k.over ? 'over' : ''}">${shown ? k.total : ''}</td>`;
    h += P ? '</tr>' : `<td class="memo" data-memo="1" title="${esc(r.memo)}">${C.memoParts(r.memo, w.mon).map((x, i) => (i ? (x.inl ? ' ' : ' / ') : '') + (x.past ? `<s class="mpast">${esc(x.t)}</s>` : esc(x.t))).join('')}</td></tr>`;   // 12/21 지난 날짜 메모 조각은 회색 줄
  });
  const Cd = DAYS.map((_, d) => C.dayCalc(w, d));
  h += `</tbody><tfoot><tr>${P ? `<td colspan="2" class="nm">출근<br>정비수</td>${Cd.map(x => `<td class="ft">${x.ppl}명<br>${x.jb}</td>`).join('')}<td colspan="3"></td>` : `<td colspan="4" class="nm">출근인원 · 정비수</td>${Cd.map(x => `<td class="ft">${x.ppl}명 · ${x.jb}</td>`).join('')}<td colspan="4"></td>`}</tr></tfoot></table></div>
  <div class="legend"><span><i class="st-신청">신청</i>근무자 신청 휴무</span><span><i class="st-사유">사유</i>사유 있는 휴무</span><span><i class="st-휴">휴</i>관리자 지정 휴무</span><span><i class="st-독립">독립</i>독립 근무 (출근 인정)</span><span><i class="st-교육">교육</i>교육 (정비수·출근인원 제외)</span><span><i class="st-캔슬">캔슬</i>휴무 취소 (출근)</span><span><i style="background:#FFE066;color:#222">노란 칸</i>출근인데 유닛 없음</span><span><i class="cnl">가능</i>근무 가능 기간 (휴무 칸)</span><span><i class="upl">토 +1</i>유닛 증량 요일</span><span><s class="mpast">회색 줄</s> 날짜가 지난 메모</span><span><i class="mml"></i>메모에 이 날짜 있음 (마우스를 올리면 메모 · 휴무는 직접 넣기)</span>${P ? '<span>이름 밑줄 = 특이사항 메모 있음 (이름 누르면 보기)</span>' : ''}<span><i class="axl p">추가 출근</i><i class="axl m">추가 휴무</i>정비보고서 실제와 다름 (출근일수는 실제대로)</span><span>신청순 <i class="o1">1~9</i><i class="o2">10~19</i><i class="o3">20~29</i><i class="o4">30~</i></span></div>`;
  return h;
}
// 주간 스케줄 아래쪽 (일별 요약 · 정비보조 출근 · 작업객실): 한 번에 하나씩 — 스크롤 줄이기
function weekSubHtml() {
  const n = S.w.helpers.reduce((a, x) => a + x.d.filter(Boolean).length, 0), wk = S.w.work.length;
  // 12/16 파트장: 🔧 작업객실 탭 숨김 — 정비보고서 🚧 기간 작업 메모와 겹쳐 보이고, 여기서 지우면 그 메모(meta/blocks)까지 지워져서. 자료 · 자동 계산은 그대로 (다시 보이려면 아래 줄 주석 풀기)
  const T = [['grid', '📋 근무표 · 일별 요약'], ['hp', '🧹 정비보조 출근' + (n ? ' ' + n : '')]];   // , ['work', '🔧 작업객실' + (wk ? ' ' + wk : '')]
  return `<div class="seg wsub" id="wsub">${T.map(([k, l]) => `<button data-ws="${k}" class="${(S.wsub === k || (k === 'grid' && S.wsub === 'sum')) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
}
function weekView() {
  S.wsub = S.wsub || 'grid'; if (S.wsub === 'work') S.wsub = 'grid';   // 12/16 작업객실 탭 숨김
  if (S.wsub === 'grid' || S.wsub === 'sum') return weekHtml() + sumHtml() + '<div id="unsBox"></div>';   // 12/25 일별 요약 아래 = 휴무 미확인자 · 근무표와 일별 요약은 늘 같이
  return weekHead() + (S.wsub === 'sum' ? sumHtml() : S.wsub === 'hp' ? helperHtml() : workHtml());
}
function weekHead() {
  return weekTop() + '<div class="wkhead">' + weekSubHtml() + '</div>';
}
// 12/19 초안: 체크아웃 칸을 '원래 | +미정비 추가(주황)' 두 칸으로 · 계산은 합계
function coDraftRow() {
  const w = S.w, A = w.sum.coAdd || [];
  return `<tr class="codr"><td class="rh">체크아웃<br><small>원래 <b class="add">+미정비</b></small></td>${Array.from({ length: 8 }, (_, d) => { const nm = d < 7 ? DAYS[d] : '다음 월', t = C.coEff(w, d);
    return `<td><div class="co2"><input type="number" inputmode="numeric" data-sum="co" data-d="${d}" value="${nv(w.sum.co[d])}" aria-label="체크아웃 ${nm}"><input type="number" inputmode="numeric" class="add" data-sum="coAdd" data-d="${d}" value="${nv(A[d])}" placeholder="+" aria-label="미정비 추가 ${nm}" title="미정비 추가 (직접 입력) · 확정하면 체크아웃에 합쳐져요"></div>${isNum(A[d]) ? `<small class="cot">합 ${t}</small>` : ''}</td>`; }).join('')}</tr>`;
}
function sumHtml() {
  const w = S.w, Cd = DAYS.map((_, d) => C.dayCalc(w, d)), nx = w.sum;
  const head = `<tr><th class="rh">일별 요약</th>${DAYS.map((d, i) => `<th class="${i === 5 ? 'sat' : i === 6 ? 'sun' : ''}">${d}<br>${md(addDays(w.mon, i))}</th>`).join('')}<th>다음<br>월</th></tr>`;
  // 미정비 이월(carry)은 글자도 (11/26) — 숫자면 숫자로, 아니면 글자 그대로 저장
  const inRow = (k, l, n8) => `<tr${k === 'carry' ? ' class="carry"' : ''}><td class="rh">${l}</td>${Array.from({ length: n8 ? 8 : 7 }, (_, d) => k === 'carry'
    ? carryCell(w, d)
    : `<td><input type="number" inputmode="numeric" data-sum="${k}" data-d="${d}" value="${nv(nx[k][d])}" aria-label="${l} ${d < 7 ? DAYS[d] : '다음 월'}"></td>`).join('')}${n8 ? '' : '<td></td>'}</tr>`;
  const calRow = (l, f, n8) => `<tr><td class="rh">${l}</td>${Cd.map((x, d) => f(x, d)).join('')}<td class="calc">${n8 ? n8() : ''}</td></tr>`;
  const avail = v => v == null ? '' : v < 0 ? '-' : v;
  const nAvail = () => isNum(nx.res[7]) ? avail(w.rooms - nx.res[7] - (isNum(nx.spare[7]) ? nx.spare[7] : 0)) : '';
  return `<h3 class="sumh">📊 일별 요약 <small>노란 칸에 입력 · 엑셀에서 여러 칸 복사해 첫 칸에 붙여넣으면 한 번에 들어가요 · 나머지는 자동 계산</small></h3><div class="scroll" id="sumScroll"><table class="sum wkt" style="width:${pxw(S.ph ? COLP.sum : COLW.sum)}">${S.ph ? COLP.sumG : COLG.sum}${head}
    ${inRow('res', '예약', 1)}${draftOf(w) ? coDraftRow() : inRow('co', '체크아웃', 1)}${inRow('inroom', '재실정비')}${inRow('stay', '유숙')}${inRow('carry', '미정비 이월')}${inRow('spare', '여유공실', 1)}
    ${calRow('미정비 가능수', x => `<td class="calc">${avail(x.avail)}</td>`, nAvail)}
    ${calRow('정비수', x => `<td class="calc">${x.jb}</td>`)}${calRow('출근인원', x => `<td class="calc">${x.ppl}</td>`)}
    ${calRow('C/O - 필요재입', x => `<td class="calc ${x.coRe < 0 ? 'neg' : ''}">${x.coRe == null ? '' : x.coRe < 0 ? '(' + -x.coRe + ')' : x.coRe}</td>`)}
    ${calRow('인당정비수', x => `<td class="calc">${f1(x.per)}</td>`)}
    ${calRow('정비보조 출근', x => `<td class="calc">${x.helpers}</td>`)}
    <tr><td class="rh">오버부킹 정비수<br><small class="lbl">전일 예약 − 당일 유숙</small></td>${Cd.map(x => `<td class="calc">${nv(x.ob)}</td>`).join('')}<td></td></tr>
    </table></div><p class="lbl" style="margin:8px 2px 0">미정비 가능수 = 총 객실수(${w.rooms}) − 예약 − 여유공실 · 마이너스면 "-" · 오버부킹 월요일 계산용 지난주 일요일 예약
    <input type="number" data-sum="prevSunRes" value="${nv(nx.prevSunRes)}" style="width:80px;min-height:32px;padding:2px 6px" aria-label="지난주 일요일 예약"></p>`;
}
// 12/21 미정비 이월: 숫자 + 'C/O 적용' 체크 (예전 글자 '59(c/o적용)'도 읽음 · 읽을 수 없는 글자는 글자 칸 그대로)
function carryOf(w, d) {
  const v = w.sum.carry[d], co = !!(w.sum.carryCo && w.sum.carryCo[d]);
  if (v == null || v === '') return { n: null, co, tx: null };
  if (isNum(v)) return { n: v, co, tx: null };
  const m = /^\s*(\d+)\s*(?:\(([^)]*)\))?\s*$/.exec(String(v));
  return m ? { n: Number(m[1]), co: co || /c\s*\/?\s*o/i.test(m[2] || ''), tx: null } : { n: null, co, tx: String(v) };
}
const carryTxt = (w, d) => { const c = carryOf(w, d); return c.tx != null ? c.tx : c.n == null ? '' : c.n + (c.co ? ' (C/O 적용)' : ''); };
function carryCell(w, d) {
  const c = carryOf(w, d);
  if (c.tx != null) return `<td><input type="text" class="tx" data-sum="carry" data-d="${d}" value="${esc(c.tx)}" title="${esc(c.tx)}" aria-label="미정비 이월 ${DAYS[d]}"></td>`;
  return `<td><div class="cy"><input type="number" inputmode="numeric" data-sum="carry" data-d="${d}" value="${nv(c.n)}" aria-label="미정비 이월 ${DAYS[d]}"><label title="체크하면 이 이월을 체크아웃에 더해요 (풀면 빼요)"><input type="checkbox" data-carryco="${d}" ${c.co ? 'checked' : ''}>C/O</label></div></td>`;
}
function workHtml() {
  const w = S.w;
  const row = (x, i) => x.bid
    ? `<tr class="wkb"><td class="rh"><input type="text" data-wk="${i}" data-f="name" value="${esc(x.name)}" style="min-width:150px;text-align:left" aria-label="작업 내용"><button data-wkmap="${i}" class="wkmap on" title="도면에서 객실 고치기">🗺 ${x.n || 0}실</button></td>${x.d.map(v => `<td class="calc">${nv(v)}</td>`).join('')}
      <td class="calc">${x.d.reduce((a, v) => a + (isNum(v) ? v : 0), 0)}</td><td class="calc" title="블럭 끝 다음 날">${esc(x.resume)}</td><td><button data-wkdel="${i}" class="dan" aria-label="지우기" style="min-height:32px;padding:2px 8px">✕</button></td></tr>`
    : `<tr><td class="rh"><input type="text" data-wk="${i}" data-f="name" value="${esc(x.name)}" style="min-width:150px;text-align:left" aria-label="작업 내용"><button data-wkmap="${i}" class="wkmap" title="도면에서 객실 고르기 → 자동 배정에도">🗺 도면</button></td>${x.d.map((v, d) => `<td><input type="number" data-wk="${i}" data-d="${d}" value="${nv(v)}"></td>`).join('')}
      <td class="calc">${x.d.reduce((a, v) => a + (isNum(v) ? v : 0), 0)}</td><td><input type="text" data-wk="${i}" data-f="resume" value="${esc(x.resume)}" style="min-width:90px"></td><td><button data-wkdel="${i}" class="dan" aria-label="지우기" style="min-height:32px;padding:2px 8px">✕</button></td></tr>`;
  const dupN = S.blocks ? bkDedupe(S.blocks.filter(b => w.work.some(x => x.bid === b.id))).n : 0;   // 12/11: 이 주 줄 가운데 같은 작업이 겹친 수
  return `<div class="card"><h3>작업객실 미판매 현황 ${dupN ? `<span class="neg" style="font-size:14px">⚠ 같은 작업이 ${dupN}건 겹쳐 있어요</span> ` : ''}<small>시설작업 · 미정비 객실 수 · 🗺 도면으로 고른 줄은 자동 배정 🚧 장기 미정비와 같이 쓰여요 (날짜별 수 자동)</small></h3><div class="scroll"><table class="sum wktab"><tr><th class="rh">작업 내용</th>${DAYS.map((d, k) => `<th>${d}<br>${md(addDays(w.mon, k))}</th>`).join('')}<th>계</th><th>판매 재개</th><th></th></tr>
    ${w.work.map(row).join('')}
    </table></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button id="workImg" class="pri">📷 사진으로 작업 넣기</button><button id="addWorkMap">🗺 도면으로 작업 추가</button><button id="addWork">＋ 숫자만 적기</button>${dupN ? `<button id="wkDedupe" class="dan">⚠ 겹친 작업 ${dupN}건 정리</button>` : ''}</div>
    <style>.wkmap{margin-left:6px;min-height:32px;padding:2px 10px;border-radius:8px;border:1.5px solid #F2B48A;background:#FFF4EC;color:#9A3412;font-weight:800;cursor:pointer;white-space:nowrap}.wkmap.on{background:#F97316;border-color:#C2410C;color:#fff}.wkb td.calc{font-weight:800}.wktab td.rh{white-space:nowrap;min-width:250px}.wktab td.rh input{min-width:140px!important;width:150px}</style></div>`;
}
function helperHtml() {
  const w = S.w;
  return `<div class="card"><h3>정비보조 출근 <small>날짜 칸을 누르면 출근 ↔ 빈칸 · 이름 · 가능요일은 바로 고쳐요</small></h3><div class="scroll"><table class="sum hp"><tr><th class="rh">성명</th><th>가능요일</th>${DAYS.map((d, i) => `<th class="${i === 5 ? 'sat' : i === 6 ? 'sun' : ''}">${d}<br>${md(addDays(w.mon, i))}</th>`).join('')}<th>계</th><th></th></tr>
    ${w.helpers.map((x, i) => `<tr><td class="rh"><span class="hpno">${i + 1}</span><input type="text" data-hpn="${i}" data-f="name" value="${esc(x.name)}" placeholder="이름" style="min-width:96px;text-align:left" aria-label="정비보조 이름"></td>
      <td><input type="text" data-hpn="${i}" data-f="can" value="${esc(x.can)}" placeholder="예: 월화수" style="min-width:110px" aria-label="${esc(x.name)} 가능요일"></td>
      ${x.d.map((v, d) => `<td data-hp="${i}" data-d="${d}" style="cursor:pointer;min-width:58px;white-space:nowrap;${v ? 'background:#C6E7B4;color:#2E6B1E;font-weight:700' : x.can && x.can.includes(DAYS[d]) ? 'background:#FCE4E4' : ''}">${v ? '출근' : ''}</td>`).join('')}
      <td class="calc">${x.d.filter(Boolean).length}</td><td><button class="dan" data-hpdel="${i}" style="min-height:32px;padding:2px 8px" aria-label="${esc(x.name)} 빼기">✕</button></td></tr>`).join('')}
    <tr><td class="rh">출근 인원수</td><td></td>${DAYS.map((_, d) => `<td class="calc">${w.helpers.filter(x => x.d[d]).length}</td>`).join('')}<td class="calc">${w.helpers.reduce((a, x) => a + x.d.filter(Boolean).length, 0)}</td><td></td></tr>
    </table></div><div class="tools" style="margin:8px 0 0"><button id="hpAdd">＋ 정비보조 추가</button><button id="hpAll">가능요일 모두 출근</button><button id="hpClr" class="dan">출근 모두 지우기</button><span class="lbl">분홍 칸 = 가능요일 (엑셀과 같음) · 이름 · 가능요일은 다음 주차에도 이어져요</span></div></div>`;
}

// =============== 일일 스케줄 ===============
function dayChips() {
  const t = today();
  const tm = addDays(t, 1);
  return `<div class="daychips" id="dayChips">${DAYS.map((d, i) => { const ds = addDays(S.w.mon, i); return `<button data-di="${i}" class="${chipCls(S.di === i, ds, tm)}">${d}${ds === t ? ' · 오늘' : ds === tm ? ' · 내일' : ''}<small>${md(ds)}</small>${!(S.di === i) && ds > tm ? '<em class="uc">미확정</em>' : ''}</button>`; }).join('')}</div>`;
}
function dayHtml() {
  const V = C.dailyView(S.w, S.di), s = V.sum;
  let h = dayChips();
  h += `<div class="ban ${V.edits ? 'w' : ''}">${V.edits ? '유닛 수정 ' + V.edits + '건 적용 중 · 이 날짜에만 적용돼요' : '주간 스케줄에서 자동으로 불러와요 · 유닛은 \'유닛 수정\' 칸에 입력하면 바뀌어요 (날짜마다 따로 저장)'}</div>`;
  h += `<div class="dl"><div class="scroll noin vis"><table class="d g"><thead><tr><th>순번</th><th class="nm">직원성명</th><th>상태</th><th>유닛</th><th>유닛 수정</th><th>더티수량</th></tr></thead><tbody>`;
  V.rows.forEach(x => {
    const st = x.st, off = OFF.includes(st);
    h += `<tr class="${x.r.group === '고정' ? 'fx' : ''}"><td class="no">${x.no}</td><td class="nm" style="cursor:default">${esc(x.r.name)}</td>
      <td class="${st ? 'st-' + st : ''}" style="font-weight:700">${esc(st)}</td>
      <td style="font-weight:700;${off ? 'color:#A9B0BB;font-weight:500' : ''}${C.WORK.includes(st) && !isNum(x.u) ? ';background:#FFE066' : ''}">${nv(x.u)}</td>
      <td class="${x.edit != null ? 'edit' : ''}"><input type="number" inputmode="numeric" data-edit="${x.r.id}" value="${nv(x.edit)}" aria-label="${esc(x.r.name)} 유닛 수정"></td>
      <td class="${x.dirty != null ? 'edit' : ''}"><input type="number" inputmode="numeric" data-dirty="${x.r.id}" value="${nv(x.dirty)}" aria-label="${esc(x.r.name)} 더티수량"></td></tr>`;
  });
  h += `<tr><td colspan="5" style="text-align:right;font-weight:700">더티수량 합계</td><td style="font-weight:800">${V.dirtyTot}</td></tr></tbody></table></div><div>`;
  h += `<div class="card"><h3>정비 예상 요약</h3><div class="kv">
    <b>예약</b><span>${nv(s.res)}</span><b>체크아웃</b><span>${nv(s.co)}</span><b>정비수</b><span>${s.jb}</span><b>출근인원</b><span>${s.ppl}</span>
    <b>C/O - 필요재입</b><span class="${s.coRe < 0 ? 'neg' : ''}">${nv(s.coRe)}</span><b>인당정비수</b><span>${f1(s.per)}</span>
    <b>미정비 이월</b><span>${esc(carryTxt(S.w, S.di))}</span><b>유숙</b><span>${nv(s.stay)}</span><b>미정비 가능수</b><span>${s.avail == null ? '' : s.avail < 0 ? '-' : s.avail}</span></div>
    <p class="lbl" style="margin:8px 0 0">예약 · 체크아웃 · 이월 · 유숙은 주간 스케줄 '일별 요약'에서 입력해요</p></div>`;
  const D = V.D;
  h += `<div class="card"><h3>재입실 현황</h3><div class="scroll"><table class="sum re"><tr><th>투숙합계</th><th>판매예상</th><th>재입실조회</th><th>재입 예상</th></tr>
    <tr><td><input type="number" data-dd="stayTot" value="${nv(D.stayTot)}"></td><td><input type="number" data-dd="sale" value="${nv(D.sale)}"></td><td><input type="number" data-dd="look" value="${nv(D.look)}"></td><td class="calc" style="font-size:17px">${f1(s.reent)}</td></tr></table></div>
    <p class="lbl" style="margin:8px 0 0">재입 예상 = 판매예상 × 재입실조회 ÷ 투숙합계</p></div>`;
  h += `<div class="card"><h3>야간조 인계사항</h3><textarea data-dd="note" placeholder="1. 미정비없이 전체 배정바랍니다.">${esc(D.note)}</textarea></div>`;
  h += `<div class="card"><h3>정비보조 출근자 명단 <small>주간 스케줄에서 '출근' 표시한 분</small></h3>${V.helpers.length ? `<div class="kv" style="grid-template-columns:48px 1fr 90px">${V.helpers.map((x, i) => `<b>${i + 1}</b><span style="font-size:15px">${esc(x.name)}</span><span style="font-size:13px;color:var(--mut)">HK지원</span>`).join('')}</div>` : '<p class="lbl" style="margin:0">이 날 출근 표시가 없어요</p>'}</div>`;
  return h + '</div></div>';
}
function setDaily(fn) {
  change(w => { const date = addDays(w.mon, S.di); w.daily = w.daily || {}; const D = w.daily[date] || (w.daily[date] = { edit: {}, dirty: {}, stayTot: null, sale: null, look: null, note: '' }); fn(D); });
}

// =============== HK 전파 ===============
function hkV() {
  if (!S.hkOnly) return C.dailyView(S.w, S.di);
  const x = S.snaps[S.si];
  return { date: x.date, rm: (x.rm || []).map(r => ({ r: { name: r.n }, u: r.u == null ? '' : r.u, up: r.up })), sum: x.sum || {}, D: { note: x.note || '' }, helpers: (x.helpers || []).map(n => ({ name: n })) };
}
function snapChips() {
  const t = today();
  const tm = addDays(t, 1);
  return `<div class="daychips" id="dayChips">${S.snaps.map((x, i) => `<button data-si="${i}" class="${chipCls(S.si === i, x.date, tm)}">${DAYS[C.dowIdx(x.date)]}${x.date === t ? ' · 오늘' : x.date === tm ? ' · 내일' : ''}<small>${md(x.date)}</small>${!(S.si === i) && x.date > tm ? '<em class="uc">미확정</em>' : ''}</button>`).join('')}</div>`;
}
function hkHtml() {
  if (S.hkOnly && !S.snaps.length) return '<div class="empty"><b>아직 올라온 HK 전파가 없어요</b>소장 · 부소장님이 스케줄을 저장하면 여기에 보여요.</div>';
  const V = hkV(), s = V.sum, t = md(V.date) + ' (' + DAYS[C.dowIdx(V.date)] + ')';
  const n = Math.max(V.rm.length, 1);   // 12/1 소장님: 이미지 공유 때 빈 칸 없이 인원까지만 (예전 최소 14줄 · 정비보조 8줄)
  // 보낼 것 고르기 (11/25): 전체 = HK 전파 · 룸메이드 명단(12/1 이름 바꿈, 옛 방배정표만) = 룸메이드 출근자 공지 · 정비보조 명단만 = 정비보조 공지 — 화면에 보이는 그대로 이미지가 됨
  //   하우스키퍼 계정은 HK 전파 (전체)만
  const P = S.hkOnly ? 'all' : (S.hkPart || 'all'), PL = { all: ['HK 전파 (전체)', 'HK전파'], rm: ['룸메이드 명단', '룸메이드명단'], sup: ['정비보조 명단', '정비보조명단'] };
  let h = (S.hkOnly ? snapChips() : dayChips() + `<div class="tools"><span class="lbl">보낼 것</span><div class="seg">${Object.keys(PL).map(k => `<button data-hkp="${k}" class="${P === k ? 'on' : ''}">${PL[k][0]}</button>`).join('')}</div></div>`) + `
    <div class="tools"><button class="pri" data-copyimg="hkPaper">이미지 복사</button><button id="copyHk">카톡용 글 복사</button><span class="lbl">${S.hkOnly ? '보기 전용 · 소장 · 부소장님이 저장한 내용이에요' : P === 'sup' ? '정비보조 출근은 주간 스케줄 → 정비보조 출근에서 표시해요' : P === 'rm' ? '룸메이드 공지용 — 정비유닛 없이 순번 · 성함만 나가요' : '빨간 숫자 = 일일 스케줄 \'유닛 수정\'으로 기본보다 늘어난 유닛'}</span></div>`;
  h += `<div class="scroll" style="border:0;background:none"><div class="paper hk ${P !== 'all' ? 'one' : ''}" id="hkPaper">
    ${P === 'sup' ? '' : `<div><div class="ttl">${t} ${P === 'rm' ? '룸메이드 명단' : 'RM 방배정표'}</div><table><tr><th>순번</th><th>성함</th>${P === 'rm' ? '' : '<th>정비유닛</th>'}</tr>
      ${Array.from({ length: n }, (_, i) => { const x = V.rm[i]; return `<tr><td>${x ? i + 1 : ''}</td><td class="nmc">${x ? esc(x.r.name) : ''}</td>${P === 'rm' ? '' : `<td class="uc ${x && x.up ? 'up' : ''}">${x ? x.u : ''}</td>`}</tr>`; }).join('')}
      </table></div>`}
    ${P !== 'all' ? '' : `<div><div class="ttl">정비 예상 요약</div><table style="width:100%">
      ${[['예약', nv(s.res)], ['체크아웃', nv(s.co)], ['정비수', s.jb], ['출근인원', s.ppl], ['C/O - 필요재입', nv(s.coRe)], ['인당정비수', f1(s.per)], ['재입 예상', f1(s.reent)]].map(([a, b]) => `<tr><td style="text-align:left;font-weight:700;background:#F2F5FA;min-width:120px">${a}</td><td style="font-weight:800;font-size:16px;min-width:80px">${b}</td></tr>`).join('')}</table>
      <div class="ttl" style="margin-top:16px;text-align:left;border-radius:4px">■ 야간조 인계사항</div><div class="note">${esc(V.D.note) || (S.hkOnly ? '' : '<span style="color:#9aa6b8;font-weight:500">일일 스케줄에서 적어요</span>')}</div></div>`}
    ${P === 'rm' ? '' : `<div><div class="ttl">${t} 정비보조 출근자 명단</div><table><tr><th>순번</th><th>성함</th><th>비고</th></tr>
      ${V.helpers.length ? V.helpers.map((x, i) => `<tr><td>${i + 1}</td><td class="nmc">${esc(x.name)}</td><td>HK지원</td></tr>`).join('') : '<tr><td colspan="3" style="color:#9aa6b8">없음</td></tr>'}</table></div>`}
  </div></div>`;
  return h;
}
// =============== 👥 명단 (11/27) ===============
// 근래 주간 스케줄 명단 그대로 (순번 = 줄 순서). 하우스키퍼는 HK 전파 사본(all)으로, 소장 · 부소장은 지금 연 주차로
function rosList() {
  if (S.hkOnly) { const x = S.snaps[S.si]; return x && Array.isArray(x.all) ? { date: x.date, mon: x.mon, L: x.all } : null; }
  const di = S.di || 0;
  return { date: addDays(S.w.mon, di), mon: S.w.mon, L: S.w.rows.filter(r => r.name).map(r => ({ n: r.name, d: r.st[di] || '', out: /퇴사/.test(r.memo || '') })) };
}
function rosHtml() {
  if (S.hkOnly && !S.snaps.length) return '<div class="empty"><b>아직 올라온 명단이 없어요</b>소장 · 부소장님이 스케줄을 저장하면 여기에 보여요.</div>';
  const R = rosList(), chips = S.hkOnly ? snapChips() : dayChips();
  if (!R) return chips + '<div class="empty"><b>이 날 사본엔 아직 명단이 없어요</b>소장 · 부소장님이 룸메이드 스케줄을 한 번 열거나 저장하면 들어와요.</div>';
  const t = md(R.date) + ' (' + DAYS[C.dowIdx(R.date)] + ')', act = R.L.filter(x => !x.out), out = R.L.filter(x => x.out);
  const stOf = x => x.out ? '퇴사' : ['휴', '신청', '사유'].includes(x.d) ? '휴무' : x.d === '교육' ? '교육' : '출근';
  let h = chips + `<div class="tools"><span class="lbl">${md(R.mon)}~${md(addDays(R.mon, 6))} 주간 스케줄 명단 · 순번 = 주간 스케줄 줄 순서 · 정비보고서도 이 명단을 써요 · 메모에 '퇴사'가 있으면 빨간 줄</span></div>`;
  h += `<div class="scroll" style="border:0;background:none"><div class="paper hk one" id="rosPaper"><div><div class="ttl">${t} 룸메이드 명단 · ${act.length}명${out.length ? ' (+ 퇴사 ' + out.length + ')' : ''}</div>
    <table><tr><th>순번</th><th>성함</th><th>그날</th></tr>
    ${R.L.map((x, i) => { const o = x.out ? ' style="color:#B23A48;text-decoration:line-through"' : ''; return `<tr><td${o}>${i + 1}</td><td class="nmc"${o}>${esc(x.n)}</td><td${o}>${stOf(x)}</td></tr>`; }).join('')}
    </table></div></div></div>`;
  return h;
}
function hkText() {
  const V = hkV(), s = V.sum, P = S.hkOnly ? 'all' : (S.hkPart || 'all'), t = `${md(V.date)} (${DAYS[C.dowIdx(V.date)]})`;
  if (P === 'rm') return [`■ ${t} 룸메이드 명단`, ...V.rm.map((x, i) => `${i + 1}. ${x.r.name}`)].join('\n');   // 룸메이드 공지: 정비유닛 안 보임 (11/25)
  if (P === 'sup') return [`■ ${t} 정비보조 출근자 명단`, ...(V.helpers.length ? V.helpers.map((x, i) => `${i + 1}. ${x.name} (HK지원)`) : ['없음'])].join('\n');
  return [`■ ${t} RM 방배정표`, ...V.rm.map((x, i) => `${i + 1}. ${x.r.name} ${x.u}${x.up ? ' (+)' : ''}`), `출근 ${V.rm.length}명 · 정비 ${s.jb}`, '',
    '■ 정비 예상 요약', `예약 ${nv(s.res)} / 체크아웃 ${nv(s.co)} / 정비수 ${s.jb} / 출근인원 ${s.ppl}`, `C/O-필요재입 ${nv(s.coRe)} / 인당정비수 ${f1(s.per)} / 재입 예상 ${f1(s.reent)}`, '',
    '■ 정비보조 출근자', V.helpers.length ? V.helpers.map(x => x.name).join(', ') : '없음', '', '■ 야간조 인계사항', V.D.note || ''].join('\n');
}

// =============== 공지용 ===============
const ntMsgAuto = () => C.noticeMsg(S.w, weekHols(S.w));
function noticeHtml() {
  const w = S.w;
  let h = `<div class="tools"><button class="pri" data-copyimg="ntPaper">이미지 복사</button><button id="copyNt">카톡용 글 복사</button><span class="lbl">메이드님들 카톡방에 올리는 주간 휴무 공지</span></div>`;
  h += `<div class="ntw"><div class="scroll" style="border:0;background:none"><div class="paper ntc" id="ntPaper"><h2>${esc(C.weekTitle(w))} 룸메이드 휴무 공지</h2><div class="sub">${md(w.mon)} ~ ${md(addDays(w.mon, 6))} · 신청 = 신청 휴무 · 사유 = 사유 있는 휴무 · 휴 = 지정 휴무 · 빈칸 = 출근</div>
    <table class="g"><tr><th>신청순</th><th>직원성명</th>${DAYS.map((d, i) => `<th class="${i === 5 ? 'sat' : i === 6 ? 'sun' : ''}">${d}<br>${md(addDays(w.mon, i))}</th>`).join('')}</tr>
    ${w.rows.filter(r => r.name).map(r => `<tr class="${r.group === '고정' ? 'fx' : ''}"><td class="${ordCls(r.ord) || 'nord'}" style="font-weight:700">${isNum(r.ord) ? r.ord : '미신청'}</td><td class="nm">${esc(r.name)}</td>
      ${r.st.map(st0 => { const st = st0 === '독립' || st0 === '캔슬' ? '' : st0;   // 12/5 소장님: 공지에선 독립 = 그냥 출근 · 12/19 부소장님: 캔슬(휴무 취소)도 빈칸 = 출근 (주간 스케줄엔 그대로)
        return `<td class="${st ? 'st-' + st : ''}" style="font-weight:700;min-width:52px">${esc(st)}</td>`; }).join('')}</tr>`).join('')}
    </table><div style="margin-top:10px;font-size:12.5px;color:#5d6b80">문의 · 객실팀 사무실 051-749-5210 · 051-749-5211 · 카카오톡 '룸메이드 오더방'</div></div></div>`;
  h += `<div class="ntg"><div class="card" style="margin:0"><h3>요일별 휴무 <small>요일을 누르면 명단이 보여요 · 고정 근무자 제외 · '카톡용 글 복사'는 아래 내용 그대로</small></h3><div class="nd">
    ${C.noticeDays(w).map(x => `<details><summary><b>${x.d} ${md(x.date)}</b><span>휴무 <em>${x.off.length}</em>명</span>${x.back.length ? `<span class="bk">취소 ${x.back.length}명</span>` : ''}</summary>
      <p>${x.off.length ? x.off.map(esc).join(' · ') : '없음'}</p>${x.back.length ? `<p class="bk">↩ 취소(출근): ${x.back.map(esc).join(' · ')}</p>` : ''}</details>`).join('')}</div></div>`;
  // 12/19 부소장님: 메이드님 공지글 — 자동으로 써 두고 고쳐 쓸 수 있음 (고친 글은 주차에 저장)
  const own = typeof w.ntMsg === 'string';
  h += `<div class="card" style="margin:0"><h3>📣 메이드님 공지글 <small>${own ? '직접 고친 글이에요 · 스케줄을 바꿨다면 \'자동으로 다시 쓰기\'' : '스케줄에서 자동으로 썼어요 · 바로 고쳐 쓸 수 있어요'}</small></h3>
    <textarea id="ntMsg" data-ntmsg="1" aria-label="메이드님 공지글">${esc(own ? w.ntMsg : ntMsgAuto())}</textarea>
    <div class="tools" style="margin-top:8px"><button class="pri" id="copyMsg">공지글 복사</button>${own ? '<button id="resetMsg">자동으로 다시 쓰기</button>' : ''}<span class="lbl">출근일수 평균 = 고정 근무자 제외 · 이 주 일요일까지 그달 누적 · 요일별 휴무 명단은 '카톡용 글 복사'로</span></div></div></div></div>`;
  return h;
}

// =============== 명단 · 기본값 ===============
function setHtml() {
  const c = S.cfg, sub = S.w && S.setSub === 'ros' ? 'ros' : 'set';
  const seg = `<div class="seg wsub" id="setSub" style="margin-bottom:10px"><button data-ss="set" class="${sub === 'set' ? 'on' : ''}">기본값 · 기본 명단</button>${S.w ? `<button data-ss="ros" class="${sub === 'ros' ? 'on' : ''}">👥 이번 주 명단</button>` : ''}</div>`;   // 12/21: '👥 명단' 탭을 여기로 합침
  if (sub === 'ros') return seg + rosHtml();
  let h = seg + (S.w ? `<div class="card"><h3>이번 주차 값 <small>${esc(C.weekTitle(S.w))}에만 적용 · 출근일수 · 미정비 가능수 셈에 써요</small></h3><div class="tools" style="margin:0">
    <label class="lbl">월 만근 <input type="number" id="fullDays" value="${S.w.fullDays}" style="width:70px"></label>
    <label class="lbl">총 객실 <input type="number" id="rooms" value="${S.w.rooms}" style="width:80px"></label></div></div>` : '') + `<div class="card"><h3>기본값 <small>새 주차를 만들 때 이 값으로 시작해요</small></h3><div class="tools">
    <label class="lbl">월 만근일수 <input type="number" data-cfg="fullDays" value="${nv(c.fullDays)}" style="width:70px"></label>
    <label class="lbl">총 객실수 <input type="number" data-cfg="rooms" value="${nv(c.rooms)}" style="width:80px"></label>
    <span class="sp"></span>${S.w ? '<button id="syncRos">이번 주 명단으로 맞추기</button>' : ''}</div>
    <p class="lbl" style="margin:0">새 주차: 기준일 +7일 · 신청순 · 캔슬 · 신청휴무 지움 · <b>명단 · 유닛은 지난 주차 그대로</b>(8유닛 미만인 날은 +1 · 최대 8, 6유닛 이하 = 독립, 빈 칸만 기본유닛) · 휴무는 <b>아래 기본휴무</b>로 다시 채움 · 지난주 누적 = 지난 합계 (매월 1일부터 새로) · 메모에 '퇴사'가 있고 7일 모두 휴무면 명단에서 뺌 · 메모 중 날짜가 모두 지난 부분은 지움 ('~부터' · 날짜 없는 부분은 그대로)</p></div>`;
  h += `<div class="card"><h3>룸메이드 기본유닛 · 기본휴무 <small>${c.roster.length}명 · 위 칸은 유닛, 아래 칸은 그 요일 기본 상태</small></h3><div class="scroll noin vis"><table class="ros g"><thead><tr><th class="nm">직원성명</th><th>그룹</th>${DAYS.map(d => `<th>${d}</th>`).join('')}<th></th></tr></thead><tbody>
    ${c.roster.map((b, i) => `<tr class="${b.group === '고정' ? 'fx' : ''}"><td class="nm" style="cursor:default"><input type="text" data-ros="${i}" data-f="name" value="${esc(b.name)}"></td>
      <td><select data-ros="${i}" data-f="group">${C.GROUPS.map(g => `<option ${b.group === g ? 'selected' : ''} value="${g}">${g || '-'}</option>`).join('')}</select></td>
      ${DAYS.map((_, d) => `<td style="padding:2px"><input type="number" data-ros="${i}" data-ub="${d}" value="${nv(b.base && b.base[d])}" aria-label="${esc(b.name)} ${DAYS[d]} 유닛"><br><select data-ros="${i}" data-ob="${d}" class="${b.off && b.off[d] ? 'st-' + b.off[d] : ''}" aria-label="${esc(b.name)} ${DAYS[d]} 기본 상태"><option value="">출근</option>${STATUSES.filter(x => x !== '캔슬').map(x => `<option ${b.off && b.off[d] === x ? 'selected' : ''}>${x}</option>`).join('')}</select></td>`).join('')}
      <td style="white-space:nowrap"><button data-rosins="${i}" style="min-height:32px;padding:2px 8px" title="이 아래에 한 줄 넣기" aria-label="이 아래에 추가">＋</button> <button class="dan" data-rosdel="${i}" style="min-height:32px;padding:2px 8px" aria-label="명단에서 빼기">✕</button></td></tr>`).join('')}
    </tbody></table></div><button id="rosAdd" style="margin-top:8px">＋ 직원 추가</button></div>`;
  h += `<div class="card"><h3>정비보조 명단</h3><div class="scroll"><table class="sum"><tr><th class="rh">성명</th><th>가능요일 (예: 월화수)</th><th></th></tr>
    ${c.helpers.map((x, i) => `<tr><td class="rh"><span class="hpno">${i + 1}</span><input type="text" data-hl="${i}" data-f="name" value="${esc(x.name)}"></td><td><input type="text" data-hl="${i}" data-f="can" value="${esc(x.can)}"></td><td><button class="dan" data-hldel="${i}" style="min-height:32px;padding:2px 8px" aria-label="빼기">✕</button></td></tr>`).join('')}
    </table></div><button id="hlAdd" style="margin-top:8px">＋ 정비보조 추가</button><p class="lbl" style="margin:8px 0 0">정비보조 명단은 새 주차부터 반영돼요${S.w ? ' · <button id="hlToWeek" style="min-height:30px;padding:2px 10px">이번 주에도 반영</button>' : ''}</p></div>`;
  h += `<div class="card"><h3>백업</h3><div class="tools"><button id="bkOut">전체 백업 내려받기 (.json)</button><button id="bkIn">백업 불러오기</button>${S.w ? '<button id="bkAuto">🕘 이 주차 자동 저장본</button>' : ''}${S.w ? '<button id="delW" class="dan">이 주차 지우기</button>' : ''}</div>
    <p class="lbl" style="margin:0">${'저장은 객실 통합 관리(Firebase)에 돼요. 소장 · 부소장 계정이면 어느 기기에서 열어도 같은 내용이 보여요.'}</p></div>`;
  return h;
}

// ---------- 화면 누르기
$('view').addEventListener('click', e => {
  const t = e.target, b = t.closest('button');
  if (S.tab === 'hol' && holClick(t, b)) return;
  if (b) {
    if (b.id === 'chkBtn') { S.showChk = !S.showChk; draw(); return; }
    if (b.dataset.ss) { S.setSub = b.dataset.ss; draw(); return; }
    if (b.id === 'holChip') { S.holOpen = !S.holOpen; draw(); return; }
    if (b.id === 'ordCompactBtn') { let n = 0; change(w => { n = C.ordCompact(w); }); toast(n ? `신청순 ${n}명을 당겨 1~${S.w.rows.filter(r => r.name && isNum(r.ord)).length}번으로 맞췄어요` : '빈 번호가 없어요'); return; }
    if (b.dataset.ws) { S.wsub = b.dataset.ws; draw(); return; }
    if (b.id === 'phView') { try { localStorage.setItem('rmsched_phview', S.ph ? 'full' : ''); } catch (e) {} closePop(); drawBar(); draw(); return; }
    if (b.dataset.b) { S.brush = b.dataset.b; S.ordMode = false; draw(); return; }
    if (b.id === 'ordBtn') { S.ordMode = !S.ordMode; draw(); return; }
    if (b.id === 'ordClear') { ask('신청순 번호를 모두 지울까요?', '모두 지우기').then(ok => ok && change(w => w.rows.forEach(r => { r.ord = null; r.early = false; }))); return; }
    if (b.id === 'addRow') { rowDlg(null); return; }
    if (b.id === 'offImg') { offImgDlg(); return; }
    if (b.id === 'repImg') { REP.open(); return; }
    if (b.id === 'workImg') { workImgDlg(); return; }
    if (b.id === 'addWork') { change(w => w.work.push({ name: '', d: Array(7).fill(null), resume: '' })); return; }
    if (b.id === 'addWorkMap') { editWorkMap(-1); return; }
    if (b.id === 'wkDedupe') { dedupeWork(); return; }
    if (b.dataset.wkmap != null) { editWorkMap(+b.dataset.wkmap); return; }
    if (b.dataset.wkdel != null) {
      const k = +b.dataset.wkdel, x = S.w.work[k];
      if (!x || !x.bid) { change(w => w.work.splice(k, 1)); return; }
      ask(`'${x.name}' 작업을 지울까요? 자동 배정의 🚧 장기 미정비 블럭에서도 같이 지워져요 (다른 주에도).`, '지우기').then(async ok => {
        if (!ok) return;
        try { await putBlock(null, x.bid); } catch (e) { toast('블럭을 지우지 못했어요: ' + (e && (e.code || e.message) || e)); return; }
        change(w => { const at = w.work.findIndex(y => y.bid === x.bid); if (at >= 0) w.work.splice(at, 1); }); toast('지웠어요');
      });
      return;
    }
    if (b.id === 'hpAdd') { change(w => w.helpers.push({ name: '', can: '', d: Array(7).fill(false) })); syncHelpers(); return; }
    if (b.dataset.hpdel != null) { const x = S.w.helpers[+b.dataset.hpdel]; ask(`${x.name || '이 줄'}을(를) 정비보조 명단에서 뺄까요?`, '빼기').then(ok => { if (ok) { change(w => w.helpers.splice(+b.dataset.hpdel, 1)); syncHelpers(); } }); return; }
    if (b.id === 'hpAll') { change(w => w.helpers.forEach(x => { if (x.can) x.d = DAYS.map(d => x.can.includes(d)); })); return; }
    if (b.id === 'hpClr') { ask('이번 주 정비보조 출근 표시를 모두 지울까요?', '모두 지우기').then(ok => ok && change(w => w.helpers.forEach(x => { x.d = Array(7).fill(false); }))); return; }
    if (b.dataset.di != null) { S.di = +b.dataset.di; draw(); return; }
    if (b.dataset.si != null) { S.si = +b.dataset.si; draw(); return; }
    if (b.dataset.hkp) { S.hkPart = b.dataset.hkp; draw(); return; }
    if (b.id === 'saveImg') { saveImg(b.dataset.el, b.dataset.fn); return; }
    if (b.dataset.copyimg) { copyImg(b.dataset.copyimg); return; }
    if (b.dataset.share) { shareImg(b.dataset.share, b.dataset.fn, b.dataset.ttl); return; }
    if (b.id === 'copyHk') { copy(hkText()); return; }
    if (b.id === 'copyNt') { copy(C.noticeText(S.w)); return; }
    if (b.id === 'copyMsg') { copy($('ntMsg').value); return; }
    if (b.id === 'resetMsg') { change(w => { delete w.ntMsg; }); toast('스케줄에서 다시 썼어요'); return; }
    if (b.id === 'impX2') { $('fileIn').click(); return; }
    if (b.id === 'blankW') { const w = C.emptyWeek(C.mondayOf(today()), S.cfg); fillFromRoster(w); S.w = w; S.wBase = 'force'; S.wBaseDoc = null; S.weeks.push(w.mon); S.weeks.sort(); S.undo = []; saveW(); drawBar(); draw(); return; }
    // 명단 · 기본값
    if (b.id === 'rosAdd') { const f = S.cfg.roster.findIndex(x => x.group === '고정'); S.cfg.roster.splice(f < 0 ? S.cfg.roster.length : f, 0, { name: '', group: '', base: Array(7).fill(8), off: Array(7).fill('') }); saveC(); draw(); return; }
    if (b.dataset.rosins != null) { const i = +b.dataset.rosins, g = S.cfg.roster[i].group; S.cfg.roster.splice(i + 1, 0, { name: '', group: g, base: Array(7).fill(8), off: Array(7).fill('') }); saveC(); draw(); setTimeout(() => { const el = document.querySelector(`input[data-ros="${i + 1}"][data-f="name"]`); if (el) el.focus(); }); return; }
    if (b.dataset.rosdel != null) { const i = +b.dataset.rosdel; ask(`${S.cfg.roster[i].name || '이 줄'}을(를) 기본 명단에서 뺄까요? (이번 주 표는 그대로예요)`, '빼기').then(ok => { if (ok) { S.cfg.roster.splice(i, 1); saveC(); draw(); } }); return; }
    if (b.id === 'hlAdd') { S.cfg.helpers.push({ name: '', can: '' }); saveC(); draw(); return; }
    if (b.dataset.hldel != null) { S.cfg.helpers.splice(+b.dataset.hldel, 1); saveC(); draw(); return; }
    if (b.id === 'hlToWeek') { change(w => { const old = {}; w.helpers.forEach(h => { old[h.name] = h.d; }); w.helpers = S.cfg.helpers.filter(h => h.name).map(h => ({ name: h.name, can: h.can, d: old[h.name] || Array(7).fill(false) })); }); toast('이번 주 정비보조 명단을 바꿨어요'); return; }
    if (b.id === 'syncRos') { syncRoster(); return; }
    if (b.id === 'bkOut') { backupOut(); return; }
    if (b.id === 'bkAuto') { bakDlg(); return; }
    if (b.id === 'bkIn') { $('jsonIn').click(); return; }
    if (b.id === 'delW') { delWeekDlg(); return; }
    return;
  }
  const hp = t.closest('td[data-hp]');
  if (hp) { change(w => { const x = w.helpers[+hp.dataset.hp]; x.d[+hp.dataset.d] = !x.d[+hp.dataset.d]; }); return; }
  const td = t.closest('table.g:not(.d):not(.ros) td'); if (!td || S.tab !== 'week') return;
  const tr = td.closest('tr[data-r]'); if (!tr) return;
  const r = S.w.rows.find(x => x.id === tr.dataset.r); if (!r) return;
  if (td.dataset.nm || td.classList.contains('ord')) {
    if (S.ordMode) { change(w => { const x = w.rows.find(y => y.id === r.id); if (isNum(x.ord)) { x.ord = null; x.early = false; C.ordAdd(w, []); C.ordCompact(w); } else C.ordAdd(w, [{ r: x, early: false }]); }); return; }
    rowDlg(r); return;
  }
  if (td.dataset.memo) { rowDlg(r, 'memo'); return; }
  if (td.dataset.pv) { prevDlg(r); return; }
  if (td.dataset.d != null) {
    const d = +td.dataset.d;
    gSel = { id: r.id, d }; gMark();
    if (S.brush === 'edit') { openPop(td, r, d); if (!S.ph) gFocusPop(); return; }
    const v = S.brush === 'clear' ? '' : S.brush;
    change(w => { const x = w.rows.find(y => y.id === r.id); x.st[d] = x.st[d] === v ? '' : v; });
  }
});
// 입력 칸 (바뀐 뒤 한 번에)
$('view').addEventListener('change', e => {
  const t = e.target, ds = t.dataset, v = num(t.value);
  if (ds.ntmsg) { const tx = t.value; change(w => { if (tx.trim() === ntMsgAuto().trim()) delete w.ntMsg; else w.ntMsg = tx; }); return; }   // 12/19 공지글 고친 것 저장
  // 12/21 부소장님: C/O 체크 = 미정비 이월을 체크아웃에 더함 (풀면 뺌) · 체크된 채 이월 숫자를 고치면 체크아웃도 그만큼 따라감
  if (ds.sum === 'carry') { const tx = t.value.trim(), d = +ds.d, c0 = carryOf(S.w, d), cv = tx === '' ? null : isNum(num(tx)) ? num(tx) : tx;
    const dl = c0.co ? (isNum(cv) ? cv : 0) - (c0.n != null ? c0.n : 0) : 0, co0 = S.w.sum.co[d];
    change(w => { w.sum.carry[d] = cv; if (c0.co && isNum(cv)) { w.sum.carryCo = w.sum.carryCo || Array(8).fill(false); w.sum.carryCo[d] = true; } else if (c0.co && w.sum.carryCo) w.sum.carryCo[d] = false;
      if (dl) w.sum.co[d] = (isNum(w.sum.co[d]) ? w.sum.co[d] : 0) + dl; });
    if (dl) toast(`${DAYS[d]} 체크아웃 ${nv(co0) || 0} → ${S.w.sum.co[d]} (미정비 이월 C/O 적용)`); return; }
  if (ds.carryco != null) { const d = +ds.carryco, c0 = carryOf(S.w, d), on = t.checked, co0 = S.w.sum.co[d];
    if (on && c0.n == null) { t.checked = false; toast('미정비 이월 숫자를 먼저 넣어 주세요'); return; }
    const dl = on && !c0.co ? c0.n : !on && c0.co ? -c0.n : 0;
    change(w => { w.sum.carryCo = w.sum.carryCo || Array(8).fill(false); w.sum.carryCo[d] = on; w.sum.carry[d] = c0.n; if (dl) w.sum.co[d] = (isNum(w.sum.co[d]) ? w.sum.co[d] : 0) + dl; });
    if (dl) toast(`${DAYS[d]} 체크아웃 ${nv(co0) || 0} → ${S.w.sum.co[d]} (미정비 이월 ${on ? '더함' : '뺌'})`); return; }
  if (ds.sum) { change(w => { if (ds.sum === 'coAdd' && !w.sum.coAdd) w.sum.coAdd = Array(8).fill(null); if (ds.sum === 'prevSunRes') w.sum.prevSunRes = v; else w.sum[ds.sum][+ds.d] = v; }); return; }
  if (t.id === 'fullDays') { change(w => { w.fullDays = v || 21; }); return; }
  if (t.id === 'rooms') { change(w => { w.rooms = v || 417; }); return; }
  if (ds.hpn != null) { change(w => { w.helpers[+ds.hpn][ds.f] = t.value.trim(); }); syncHelpers(); return; }
  if (ds.wk != null) {
    const x0 = S.w.work[+ds.wk];
    if (x0 && x0.bid && ds.f === 'name') {   // 도면 줄 이름 = 블럭 이름 (자동 배정 화면에도)
      const nm = t.value.trim().slice(0, 20), b = (S.blocks || []).find(y => y.id === x0.bid);
      if (b && nm && nm !== b.name) putBlock(Object.assign({}, b, { name: nm, at: Date.now() })).then(() => { syncWork(); draw(); }).catch(e => toast('블럭 이름을 못 바꿨어요: ' + (e && (e.code || e.message) || e)));
      return;
    }
    change(w => { const x = w.work[+ds.wk]; if (ds.f) x[ds.f] = t.value.trim(); else x.d[+ds.d] = v; }); return;
  }
  if (ds.edit) { setDaily(D => { if (v == null) delete D.edit[ds.edit]; else D.edit[ds.edit] = v; }); return; }
  if (ds.dirty) { setDaily(D => { if (v == null) delete D.dirty[ds.dirty]; else D.dirty[ds.dirty] = v; }); return; }
  if (ds.dd) { setDaily(D => { D[ds.dd] = ds.dd === 'note' ? t.value : v; }); return; }
  if (ds.cfg) { S.cfg[ds.cfg] = v; saveC(); return; }
  if (ds.ros != null) {
    const b = S.cfg.roster[+ds.ros];
    if (ds.f) b[ds.f] = t.value.trim(); else if (ds.ub != null) { b.base = b.base || Array(7).fill(null); b.base[+ds.ub] = v; } else if (ds.ob != null) { b.off = b.off || Array(7).fill(''); b.off[+ds.ob] = t.value; }
    saveC(); if (ds.ob != null || ds.f === 'group') draw(); return;
  }
  if (ds.hl != null) { S.cfg.helpers[+ds.hl][ds.f] = t.value.trim(); saveC(); return; }
});

// 12/21 부소장님: 일별 요약에 엑셀에서 복사한 여러 칸(탭 · 줄바꿈)을 붙여넣으면 그 칸부터 오른쪽 · 아래로 한 번에
$('view').addEventListener('paste', e => {
  const t = e.target; if (!t.dataset || !t.dataset.sum || t.dataset.d == null || !S.w) return;
  const txt = (e.clipboardData || window.clipboardData).getData('text'); if (!/[\t\n]/.test(txt.trim())) return;
  e.preventDefault();
  const lines = txt.replace(/\r/g, '').replace(/\n+$/, '').split('\n').map(l => l.split('\t'));
  const td = t.closest('td'), tb = t.closest('table'), rows = [...tb.rows], r0 = rows.indexOf(td.parentElement), c0 = td.cellIndex;
  const sets = [];
  lines.forEach((cells, i) => { const tr = rows[r0 + i]; if (!tr) return; cells.forEach((v, j) => { const c = tr.cells[c0 + j]; const inp = c && [...c.querySelectorAll('input[data-sum]')].find(x => x.dataset.d != null && !x.classList.contains('add')); if (inp) sets.push([inp.dataset.sum, +inp.dataset.d, v.trim().replace(/,/g, '')]); }); });
  if (!sets.length) return;
  change(w => sets.forEach(([k, d, v]) => { if (!w.sum[k]) return; w.sum[k][d] = v === '' ? null : isNum(num(v)) ? num(v) : (k === 'carry' ? v : null); }));
  toast(sets.length + '칸을 한 번에 넣었어요 (↶ 되돌리기 가능)');
});
// ---------- 칸 편집 창
let popAt = null;
function openPop(td, r, d) {
  popAt = { id: r.id, d };
  const p = $('pop'), st = r.st[d] || '';
  p.innerHTML = `<h4>${esc(r.name)} · ${DAYS[d]} ${md(addDays(S.w.mon, d))}</h4>
    <div class="sts">${['', ...STATUSES].map(x => `<button data-ps="${x}" class="${x ? 'st-' + x : ''} ${st === x ? 'on' : ''}">${x || '출근'}</button>`).join('')}<button data-ps="close">닫기</button></div>
    <div class="un"><span class="lbl">유닛</span><button data-pu="-1" aria-label="1 줄이기">−</button><input type="number" id="popU" value="${nv(r.u[d])}" inputmode="numeric"><button data-pu="1" aria-label="1 늘리기">＋</button>
    <button data-pu="all" title="이 직원 7일 모두 같은 유닛">7일 모두</button></div>`;
  p.hidden = false;
  const R = td.getBoundingClientRect(), W = 300;
  p.style.left = Math.max(8, Math.min(innerWidth - W - 8, R.left + R.width / 2 - W / 2)) + 'px';
  const top = R.bottom + 6; p.style.top = (top + 180 > innerHeight ? Math.max(8, R.top - 186) : top) + 'px';
}
function closePop() { $('pop').hidden = true; popAt = null; }
$('pop').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !popAt) return;
  const { id, d } = popAt;
  if (b.dataset.ps === 'close') return closePop();
  if (b.dataset.ps != null) { change(w => { w.rows.find(x => x.id === id).st[d] = b.dataset.ps; }); closePop(); return; }
  const inp = $('popU');
  if (b.dataset.pu === 'all') { const v = num(inp.value); change(w => { w.rows.find(x => x.id === id).u = Array(7).fill(v); }); closePop(); return; }
  const v = Math.max(0, (num(inp.value) || 0) + Number(b.dataset.pu)); inp.value = v;
  change(w => { w.rows.find(x => x.id === id).u[d] = v; }, { quiet: true }); draw();
});
$('pop').addEventListener('change', e => { if (e.target.id === 'popU' && popAt) { const { id, d } = popAt, v = num(e.target.value); change(w => { w.rows.find(x => x.id === id).u[d] = v; }); } });
// ---------- 근무표 칸 이동 (12/18) — 엑셀처럼 Tab · Shift+Tab · 방향키 · Enter
// 고른 칸(파란 테두리)을 기억 → 화살표로 옮기고, 편집 창이 열려 있으면 유닛을 저장하며 옆 칸 편집 창으로 넘어감
let gSel = null;
const gRows = () => [...document.querySelectorAll('#view table.g:not(.d):not(.ros) tr[data-r]')];
const gCell = (id, d) => { const tr = gRows().find(x => x.dataset.r === id); return tr && tr.querySelector(`td.c[data-d="${d}"]`); };
function gMark() {
  document.querySelectorAll('#view td.c.ksel').forEach(x => x.classList.remove('ksel'));
  const c = gSel && S.tab === 'week' && gCell(gSel.id, gSel.d); if (c) c.classList.add('ksel');
  return c;
}
new MutationObserver(() => { if (gSel) gMark(); }).observe($('view'), { childList: true });   // 다시 그려도 표시 유지
function gFocusPop(ch) { const i = $('popU'); if (!i) return; i.focus(); if (ch != null) { i.value = ch; } else i.select(); }
function gCommitPop() {   // 편집 창 유닛 칸에 친 값을 저장 (다른 칸으로 옮기기 전)
  const i = $('popU'); if (!i || !popAt) return;
  const { id, d } = popAt, r = S.w.rows.find(x => x.id === id); if (!r) return;
  const v = num(i.value); if ((v == null ? null : v) !== (isNum(r.u[d]) ? r.u[d] : null)) change(w => { w.rows.find(x => x.id === id).u[d] = v; }, { quiet: true });
  i.defaultValue = i.value;   // 같은 값으로 change 가 또 나지 않게
}
function gMove(dr, dd, wrap) {
  const rows = gRows().map(x => x.dataset.r); if (!gSel || !rows.length) return;
  let ri = rows.indexOf(gSel.id), d = gSel.d + dd; if (ri < 0) ri = 0;
  if (wrap && d > 6) { if (ri >= rows.length - 1) return; ri++; d = 0; }
  if (wrap && d < 0) { if (ri <= 0) return; ri--; d = 6; }
  d = Math.max(0, Math.min(6, d)); ri = Math.max(0, Math.min(rows.length - 1, ri + dr));
  const wasOpen = !!popAt;
  if (wasOpen) { gCommitPop(); draw(); }
  gSel = { id: rows[ri], d };
  const c = gMark(); if (!c) return;
  c.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (wasOpen) { const r = S.w.rows.find(x => x.id === gSel.id); if (r) { openPop(c, r, d); gFocusPop(); } }
}
document.addEventListener('keydown', e => {
  if (!S.w || S.tab !== 'week' || S.hkOnly || !$('dlg').hidden || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  const t = e.target, inPop = t.id === 'popU';
  if (!inPop && (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(t.tagName) || t.isContentEditable)) return;
  if (!inPop && $('pop').contains(t)) return;
  if (!gSel || !gCell(gSel.id, gSel.d)) return;
  const K = e.key;
  const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[K];
  if (mv) { e.preventDefault(); gMove(mv[0], mv[1], false); return; }
  if (K === 'Tab') { e.preventDefault(); gMove(0, e.shiftKey ? -1 : 1, true); return; }
  if (K === 'Enter') {
    e.preventDefault();
    if (inPop) { gMove(e.shiftKey ? -1 : 1, 0, false); return; }
    gCell(gSel.id, gSel.d).click(); if (popAt) gFocusPop(); return;   // 칸 누른 것과 같음 (편집 창 열기 · 붓 칠하기)
  }
  if (!inPop && (K === 'F2' || /^[0-9]$/.test(K)) && S.brush === 'edit') {   // 숫자를 치면 바로 유닛 입력
    e.preventDefault(); const c = gCell(gSel.id, gSel.d), r = S.w.rows.find(x => x.id === gSel.id);
    openPop(c, r, gSel.d); gFocusPop(K === 'F2' ? null : K);
  }
});
// ---------- 표 칸 이동 (Tab · Shift+Tab · 방향키 · Enter) — 엑셀처럼
// 값이 바뀌면 화면을 다시 그리므로(draw) 옮겨 갈 칸을 data-* 로 기억했다가 다시 그린 뒤 찾아 포커스
function navKey(el) {
  const a = [...el.attributes].filter(x => x.name.startsWith('data-')).map(x => `[${x.name}="${CSS.escape(x.value)}"]`).join('');
  return a ? el.tagName.toLowerCase() + a : el.id ? '#' + CSS.escape(el.id) : null;
}
const navOk = el => el && !el.disabled && !el.readOnly && el.type !== 'checkbox' && el.type !== 'file' && el.offsetParent !== null;
const navIn = td => td && [...td.querySelectorAll('input,select')].find(navOk);
function navGo(cur, to) {
  if (!to) return;
  const key = navKey(to);
  to.focus(); if (to.select && to.tagName === 'INPUT') to.select();
  setTimeout(() => {   // 바뀐 값 저장으로 표가 다시 그려졌으면 같은 칸을 다시 찾기
    if (document.activeElement === to && to.isConnected) return;
    const n = key && $('view').querySelector(key); if (!n) return;
    n.focus(); if (n.select && n.tagName === 'INPUT') n.select();
  }, 0);
}
function navTarget(el, dir) {
  const td = el.closest('td,th'), tr = td && td.parentElement, tb = el.closest('table');
  if (!td || !tb) return null;
  if (dir === 'next' || dir === 'prev') {
    const all = [...tb.querySelectorAll('input,select')].filter(navOk), i = all.indexOf(el);
    return all[i + (dir === 'next' ? 1 : -1)] || null;
  }
  if (dir === 'left' || dir === 'right') {
    const cells = [...tr.cells], step = dir === 'right' ? 1 : -1;
    for (let i = td.cellIndex + step; i >= 0 && i < cells.length; i += step) { const n = navIn(cells[i]); if (n) return n; }
    return null;
  }
  const rows = [...tb.rows], step = dir === 'down' ? 1 : -1;
  for (let r = rows.indexOf(tr) + step; r >= 0 && r < rows.length; r += step) { const n = navIn(rows[r].cells[td.cellIndex]); if (n) return n; }
  return null;
}
$('view').addEventListener('keydown', e => {
  const t = e.target;
  if (!/^(INPUT|SELECT)$/.test(t.tagName) || !t.closest('table') || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  const txt = t.tagName === 'INPUT' && t.type === 'text';
  let dir = null;
  if (e.key === 'Tab') dir = e.shiftKey ? 'prev' : 'next';
  else if (e.key === 'Enter' && t.tagName === 'INPUT') dir = e.shiftKey ? 'up' : 'down';
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { if (t.tagName === 'SELECT') return; dir = e.key === 'ArrowUp' ? 'up' : 'down'; }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    if (t.tagName === 'SELECT') return;
    if (txt) {   // 글자 칸은 커서가 맨 앞/맨 끝일 때만 옆 칸으로 (전체 선택 상태면 바로 이동)
      const a = t.selectionStart, b = t.selectionEnd, L = t.value.length, all = a === 0 && b === L;
      if (!all && (e.key === 'ArrowLeft' ? !(a === 0 && b === 0) : !(a === L && b === L))) return;
    }
    dir = e.key === 'ArrowLeft' ? 'left' : 'right';
  }
  if (!dir) return;
  const to = navTarget(t, dir);
  if (!to) { if (dir === 'next' || dir === 'prev') return; e.preventDefault(); return; }   // 표 끝에서 Tab 은 원래대로 다음 버튼 등으로
  e.preventDefault(); navGo(t, to);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closePop(); closeDlg(); } if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); undo(); } });
document.addEventListener('pointerdown', e => { const wm = $('wkMore'); if (wm && wm.open && !e.target.closest('#wkMore')) wm.open = false; });
document.addEventListener('pointerdown', e => { if (!$('pop').hidden && !e.target.closest('#pop') && !e.target.closest('td.c')) closePop(); });

// ---------- 대화창
function dlg(html) { const m = $('dlg'); m.innerHTML = `<div class="dlg" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; const f = m.querySelector('input,select,textarea,button'); if (f) f.focus(); return m; }
function closeDlg() { $('dlg').hidden = true; $('dlg').innerHTML = ''; }
$('dlg').addEventListener('click', e => { if (e.target.id === 'dlg') closeDlg(); });
function ask(msg, ok = '확인') {
  return new Promise(res => {
    const m = dlg(`<p>${esc(msg)}</p><div class="acts"><button data-a="0">취소</button><button class="pri" data-a="1">${esc(ok)}</button></div>`);
    m.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { closeDlg(); res(b.dataset.a === '1'); });
  });
}
// 12/5: 지난주 누적 수기 입력 — 고친 칸은 ✎ 표시, 주차를 열 때 자동 맞춤에서 빠짐 ('자동으로' 누르면 다시 지난 주차 합계를 따름)
async function prevDlg(r) {
  const P = S.weeks.includes(addDays(S.w.mon, -7)) ? await Store.getWeek(addDays(S.w.mon, -7)).catch(() => null) : null;
  const pr = P && P.rows.find(x => x.name === r.name), auto = S.w.mon.slice(8) === '01' ? 0 : pr ? C.rowCalc(P, pr).total : null;
  const m = dlg(`<h3>${esc(r.name)} · 지난주 누적</h3>
    <div class="f" style="grid-template-columns:110px minmax(0,1fr)"><label for="pvIn">지난주 누적</label><input type="number" id="pvIn" inputmode="numeric" value="${nv(r.prev)}"></div>
    <p class="lbl" style="margin:8px 0">${auto != null ? `자동 값(지난 주차 합계): <b>${auto}</b>` : '지난 주차가 없어 자동 값이 없어요'}${r.prevHand ? ' · 지금은 <b>수기 입력</b>이라 자동으로 바뀌지 않아요' : ''}</p>
    <div class="acts">${auto != null ? '<button data-a="auto">자동으로</button>' : ''}<span style="flex:1"></span><button data-a="x">취소</button><button class="pri" data-a="ok">저장</button></div>`);
  const inp = m.querySelector('#pvIn'); inp.focus(); inp.select();
  const save = a => {
    closeDlg(); if (a === 'x') return;
    change(w => { const x = w.rows.find(y => y.id === r.id); if (!x) return;
      if (a === 'auto') { x.prev = auto; delete x.prevHand; } else { x.prev = num(inp.value); x.prevHand = true; } });
    toast(a === 'auto' ? '자동 값으로 되돌렸어요' : '수기로 고쳤어요 (✎ 표시)');
  };
  m.querySelector('.acts').onclick = e => { const a = e.target.dataset && e.target.dataset.a; if (a) save(a); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') save('ok'); });
}
// 12/11 사용자 요청: 특이사항 메모 실시간 동기화 — 메모를 고치면 이번 주(오늘 기준) 이후로 이미 만들어 둔 다른 주차의 같은 사람 메모도 같이 바꿈
//   (지난 주차 기록은 그대로 · 새 주차를 만들 때는 원래대로 지난 주차 메모를 이어받음)
//   그 주차 메모가 고치기 전 메모와 같으면 새 메모로 · 고치기 전 메모를 포함하면 그 부분만 바꿈 · 비어 있었으면 덧붙임 · 따로 다르게 적힌 건 건드리지 않음
function memoMerge(t, old, nw) {
  t = t || '';
  if (t === old || t === nw) return nw;
  if (old && t.includes(old)) return t.replace(old, nw).replace(/^\s*\/\s*|\s*\/\s*$/g, '').replace(/\s*\/\s*\/\s*/g, ' / ').trim();
  if (!old) return t ? (t.includes(nw) ? t : t + ' / ' + nw) : nw;
  if (!t) return nw;
  return null;   // 따로 다르게 적힌 메모 — 그대로 둠
}
async function syncMemo(name, old, nw) {
  if (!name || !S.w) return;
  const cur = S.w.mon, from = C.mondayOf(today());
  const mons = S.weeks.filter(m => m !== cur && m >= from);
  if (!mons.length) return;
  let done = [], skip = [];
  for (const m of mons) {
    let w = null; try { w = await Store.getWeek(m); } catch (e) { continue; }
    const r = w && w.rows.find(x => x.name === name); if (!r) continue;
    const v = memoMerge(r.memo, old, nw);
    if (v == null) { skip.push(md(m)); continue; }
    if (v === (r.memo || '')) continue;
    r.memo = v; w.at = Date.now();
    try { await Store.setWeek(w); done.push(md(m)); pushHk(clone(w)); } catch (e) { toast('다른 주차 메모를 맞추지 못했어요: ' + (e && (e.code || e.message) || e)); return; }
  }
  if (done.length || skip.length) toast([done.length ? `${name} 메모를 ${done.join(' · ')} 주차에도 맞췄어요` : '', skip.length ? `${skip.join(' · ')} 주차는 메모가 따로 달라서 그대로 뒀어요` : ''].filter(Boolean).join(' / '));
}
function rowDlg(r, focus, afterId) {
  const isNew = !r, after = afterId ? S.w.rows.find(x => x.id === afterId) : null;
  r = r || C.newRow({ u: Array(7).fill(8), group: after ? after.group : '' });
  const m = dlg(`<h3>${isNew ? '직원 추가' : esc(r.name) + ' 정보'}</h3><div class="f">
    <label for="rN">직원성명</label><input type="text" id="rN" value="${esc(r.name)}">
    <label for="rG">그룹</label><select id="rG">${C.GROUPS.map(g => `<option value="${g}" ${r.group === g ? 'selected' : ''}>${g || '없음'}</option>`).join('')}</select>
    <label for="rJ">입사일</label><input type="date" id="rJ" value="${esc(r.joined)}">
    <label for="rO">신청순</label><div><input type="number" id="rO" value="${nv(r.ord)}"><label class="lbl" style="display:flex;align-items:center;gap:6px;margin-top:6px"><input type="checkbox" id="rE" ${r.early ? 'checked' : ''}> 9시 이전 신청 (늘 맨 뒤 번호)</label></div>
    <label for="rP">지난주 누적</label><input type="number" id="rP" value="${nv(r.prev)}">
    <label for="rU">유닛 (7일 모두)</label><input type="number" id="rU" placeholder="바꿀 때만 입력" value="${isNew ? 8 : ''}">
    <label for="rUp">유닛 증량 요일</label><div><select id="rUp"><option value="">없음 (새 주차에 8유닛 미만이면 모든 날 +1)</option>${DAYS.map((d, i) => `<option value="${i}" ${r.upDay === i ? 'selected' : ''}>매주 ${d}요일부터 +1</option>`).join('')}</select><div class="lbl" style="margin-top:4px">8유닛이 되면 저절로 끝나요 · 고르면 이번 주에도 그 요일부터 바로 +1</div></div>
    <label for="rCf">근무 가능 기간</label><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><input type="date" id="rCf" value="${esc(r.can ? r.can.from : '')}" style="flex:1 1 130px"><span>~</span><input type="date" id="rCt" value="${esc(r.can ? r.can.to : '')}" style="flex:1 1 130px"><div class="lbl" style="flex-basis:100%">방학 등 — 이 기간의 휴무 칸에 초록 '가능' 표시 (휴무는 그대로)</div></div>
    <label for="rM">특이사항 메모</label><textarea id="rM" style="min-height:80px">${esc(r.memo)}</textarea>
    ${isNew ? `<label for="rPos">넣을 위치</label><select id="rPos"><option value="auto">명단 맨 끝 · 고정 근무 앞 (자동)</option><option value="top">맨 위</option>${S.w.rows.filter(x => x.name).map(x => `<option value="${x.id}" ${afterId === x.id ? 'selected' : ''}>${esc(x.name)} 다음</option>`).join('')}<option value="end">맨 아래</option></select>` : ''}</div>
    ${isNew ? '<label class="lbl"><input type="checkbox" id="rRos" checked> 기본 명단에도 추가 (다음 주차부터 계속)</label>' : ''}
    <div class="acts">${isNew ? '' : '<button data-a="up">▲ 위로</button><button data-a="down">▼ 아래로</button><button data-a="ins">＋ 이 아래에 추가</button><button data-a="del" class="dan">이 주차에서 빼기</button>'}<span style="flex:1"></span><button data-a="x">취소</button><button class="pri" data-a="ok">저장</button></div>`);
  if (focus === 'memo') m.querySelector('#rM').focus();
  m.querySelector('.acts').onclick = async e => {
    const a = e.target.dataset && e.target.dataset.a; if (!a) return;
    if (a === 'x') return closeDlg();
    if (a === 'up' || a === 'down') { change(w => { const i = w.rows.findIndex(x => x.id === r.id), j = a === 'up' ? i - 1 : i + 1; if (j < 0 || j >= w.rows.length) return; [w.rows[i], w.rows[j]] = [w.rows[j], w.rows[i]]; }); return; }
    if (a === 'ins') { closeDlg(); rowDlg(null, null, r.id); return; }
    if (a === 'del') {
      closeDlg(); if (!await ask(`${r.name}을(를) 이 주차 표에서 뺄까요? (되돌리기로 다시 살릴 수 있어요)`, '빼기')) return;
      const o = r.ord; let n = 0; change(w => { w.rows = w.rows.filter(x => x.id !== r.id); n = C.ordCompact(w); });   // 12/21 부소장님: 빠진 번호 자리 자동으로 당김
      toast(`${r.name} 님을 명단에서 뺐어요${n && isNum(o) ? ` · 신청순 ${o + 1}번부터 한 칸씩 당겼어요` : ''} (↶ 되돌리기 가능)`); return;
    }
    const name = m.querySelector('#rN').value.trim(); if (!name) { toast('이름을 적어 주세요'); return; }
    const vals = { name, group: m.querySelector('#rG').value, joined: m.querySelector('#rJ').value, ord: num(m.querySelector('#rO').value), early: m.querySelector('#rE').checked, prev: num(m.querySelector('#rP').value), memo: m.querySelector('#rM').value.trim() };
    const upV = m.querySelector('#rUp').value, cf = m.querySelector('#rCf').value, ct = m.querySelector('#rCt').value;
    vals.upDay = upV === '' ? null : Number(upV);
    vals.can = cf && ct ? (cf <= ct ? { from: cf, to: ct } : { from: ct, to: cf }) : null;
    const upNew = isNum(vals.upDay) && vals.upDay !== r.upDay;
    const u = num(m.querySelector('#rU').value);
    const memo0 = r.memo || '', name0 = r.name;   // 12/11: 메모 실시간 동기화용 (고치기 전 값)
    const addRos = isNew && m.querySelector('#rRos').checked, pos = isNew ? m.querySelector('#rPos').value : '';
    closeDlg();
    change(w => {
      if (isNew) {
        const row = C.newRow(Object.assign(vals, { u: Array(7).fill(u) }));
        let at;   // 넣을 위치: 자동(같은 그룹 끝) · 맨 위 · 맨 아래 · ○○ 다음
        if (pos === 'top') at = 0; else if (pos === 'end') at = w.rows.length;
        else if (pos && pos !== 'auto') { const i = w.rows.findIndex(x => x.id === pos); at = i < 0 ? w.rows.length : i + 1; }
        else { const f = row.group === '고정' ? -1 : w.rows.findIndex(x => x.group === '고정'); at = f < 0 ? w.rows.length : f; }   // 12/7: 새 인원은 늘 명단 맨 끝 (고정 근무자 앞)
        w.rows.splice(at, 0, row);
      } else { const x = w.rows.find(y => y.id === r.id), e0 = !!x.early; if (vals.prev !== x.prev) x.prevHand = true; Object.assign(x, vals); if (u != null) x.u = Array(7).fill(u);
        if (upNew) { const base = [...x.u.slice(0, vals.upDay)].reverse().find(v => isNum(v) && v > 0) ?? x.u.find(v => isNum(v) && v > 0); if (isNum(base)) for (let d = vals.upDay; d < 7; d++) if (isNum(x.u[d]) && x.u[d] > 0) { x.u[d] = Math.min(8, base + 1); if (x.st[d] === '독립' && x.u[d] > 6) x.st[d] = ''; } }   // 12/21 증량 요일: 이번 주에도 그 요일부터 +1
        if (vals.early && !e0) x.ord = null; if (vals.early && !isNum(x.ord)) C.ordAdd(w, [{ r: x, early: true }]); else if (vals.early !== e0) C.ordAdd(w, []); }
    });
    if (!isNew && vals.memo !== memo0) syncMemo(name0 || name, memo0, vals.memo);
    if (addRos && !S.cfg.roster.some(b => b.name === name)) {   // 기본 명단도 이번 주 표와 같은 자리에 (바로 앞 사람 다음)
      const k = S.w.rows.findIndex(x => x.name === name), prevName = k > 0 ? S.w.rows[k - 1].name : null, j = prevName ? S.cfg.roster.findIndex(b => b.name === prevName) : -1;
      const nb = { name, group: vals.group, base: Array(7).fill(u), off: Array(7).fill('') };
      if (k === 0) S.cfg.roster.unshift(nb); else if (j >= 0) S.cfg.roster.splice(j + 1, 0, nb); else S.cfg.roster.push(nb);
      saveC();
    }
  };
}

// AI: 허브의 주간 식단 · 인스펙션과 같은 Firebase AI Logic (Gemini) — 설정은 meta/insp_ai (없으면 기본값)
const FB = 'https://www.gstatic.com/firebasejs/12.19.0/', AI_MODELS = ['gemini-3.5-flash', 'gemini-2.5-flash'], AI_KEY = '6LfI2yAuAAAAAEj0vYWJZS1XP7bhatqp7XudI08E';
let aiM = null;
async function aiModel(cfg, name) {
  const [A, G, AC] = await Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-ai.js'), import(FB + 'firebase-app-check.js')]);
  const app = A.getApp(), key = cfg.siteKey || AI_KEY;
  if (key && !window.__inspAppCheck) { const P = cfg.acType === 'v3' ? AC.ReCaptchaV3Provider : AC.ReCaptchaEnterpriseProvider; try { AC.initializeAppCheck(app, { provider: new P(key), isTokenAutoRefreshEnabled: true }); } catch (e) { console.warn('App Check', e); } window.__inspAppCheck = 1; }
  const ai = G.getAI(app, { backend: cfg.backend === 'dev' ? new G.GoogleAIBackend() : new G.VertexAIBackend(cfg.location || 'global') });
  return G.getGenerativeModel(ai, { model: name, generationConfig: { responseMimeType: 'application/json', temperature: 0.1 } });
}
async function toJpegB64(file, edge = 2048) {
  let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { throw new Error('사진을 못 읽었어요 (' + file.name + ')'); }
  const s = Math.min(1, edge / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s); cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  const u = cv.toDataURL('image/jpeg', 0.85); return u.slice(u.indexOf(',') + 1);
}
const AI = {
  async read(files, text) {
    let cfg = {}; try { cfg = (await DB.get('meta/insp_ai')) || {}; } catch (e) {}
    const parts = [text]; for (const f of files) parts.push({ inlineData: { data: await toJpegB64(f), mimeType: 'image/jpeg' } });
    let err = null;
    for (const n of cfg.model ? [cfg.model] : AI_MODELS) {
      try {
        if (!aiM || aiM.name !== n) aiM = { name: n, m: aiModel(cfg, n) };
        const r = await (await aiM.m).generateContent(parts);
        return JSON.parse(String(r.response.text()).replace(/^```(json)?|```$/g, '').trim());
      } catch (e) { err = e; aiM = null; if (!/not found|404|unsupported|is not supported|requires the Firebase AI API/i.test(String(e && e.message))) break; }
    }
    throw err;
  }
};

// ---------- 📷 카톡 사진으로 휴무 넣기: 캡처 → AI 가 읽음 → 바로 적용 (되돌리기 가능) → 결과 보여 줌
function offImgDlg() {
  const m = dlg(`<h3>📷 카톡 사진으로 휴무 넣기</h3>
    <p>휴무 신청이 올라온 카톡방 화면을 캡처해서 올려 주세요. 여러 장이면 한꺼번에 골라도 돼요 (파일 이름 순서 = 대화 순서, 최대 10장).</p>
    <label style="display:flex;align-items:center;gap:10px;margin-bottom:10px"><span class="pri" style="background:var(--navy);color:#fff;border-radius:8px;padding:9px 16px;font-weight:700;cursor:pointer">사진 고르기</span><span id="offN" class="lbl">아직 고른 사진이 없어요</span><input type="file" id="offF" accept="image/*" multiple hidden></label>
    <ul class="lbl" style="margin:0 0 6px;padding-left:18px;line-height:1.7">
      <li>${esc(C.weekTitle(S.w))} (${md(S.w.mon)} ~ ${md(addDays(S.w.mon, 6))}) 표에 넣어요 — 다른 주면 먼저 그 주차를 여세요</li>
      <li>올라온 순서대로 신청순을 매기고, <b>9시 이전</b>에 올린 분은 맨 마지막 번호로 보내요 (나중에 사진을 더 넣어도 늘 맨 뒤)</li>
      <li>빈 칸만 '신청'으로 칠해요 — <b>사유가 적힌 신청은 '사유'</b>로 칠하고 메모에도 적어요 (이미 휴 · 독립 · 교육인 칸은 그대로)</li>
      <li><b>'○○과 같이'</b>처럼 다른 분 이름도 있으면 두 분 다 넣고, 신청순도 바로 이어서 매겨요</li></ul>
    <p id="offSt" class="lbl" style="margin:8px 0 0"></p>
    <div class="acts"><button data-a="x">닫기</button><button class="pri" data-a="go">읽고 적용</button></div>`);
  m.querySelector('#offF').onchange = ev => { const n = ev.target.files.length; m.querySelector('#offN').textContent = n ? '사진 ' + n + '장 골랐어요' + (n > 10 ? ' (앞 10장만 읽어요)' : '') : '아직 고른 사진이 없어요'; };
  m.querySelector('.acts').onclick = async e => {
    const a = e.target.dataset && e.target.dataset.a; if (!a) return;
    if (a === 'x') return closeDlg();
    const files = Array.from(m.querySelector('#offF').files || []).sort((x, y) => x.name.localeCompare(y.name, 'ko', { numeric: true })).slice(0, 10);
    if (!files.length) { toast('캡처 사진을 골라 주세요'); return; }
    e.target.disabled = true; m.querySelector('#offSt').textContent = `사진 ${files.length}장을 읽는 중이에요… (보통 30초 ~ 1분)`;
    let items;
    try { const j = await AI.read(files, C.offPrompt(S.w)); items = Array.isArray(j) ? j : (j && j.items) || []; }
    catch (err) { e.target.disabled = false; m.querySelector('#offSt').textContent = '읽지 못했어요: ' + (err && (err.message || err.code) || err); return; }
    if (!items.length) { e.target.disabled = false; m.querySelector('#offSt').textContent = '휴무 신청 메시지를 찾지 못했어요. 이름과 메시지가 보이게 다시 캡처해 주세요.'; return; }
    let res; change(w => { res = C.applyOff(w, items); });
    offResult(res);
  };
}
function offResult(res) {
  const dd = a => a.map(d => DAYS[d]).join('·');
  const m = dlg(`<h3>휴무 신청 ${res.done.length}건 적용했어요</h3>
    ${res.done.length ? `<div class="scroll" style="max-height:46vh"><table class="sum"><tr><th>신청순</th><th class="rh">이름</th><th>시각</th><th>요일</th><th>비고</th></tr>
    ${res.done.map(x => `<tr><td class="calc">${x.ord == null ? '' : x.ord}</td><td class="rh">${esc(x.who)}</td><td style="${x.early ? 'color:#B45309;font-weight:700' : ''}">${esc(x.time || '-')}${x.early ? ' · 9시 전' : ''}</td>
      <td style="font-weight:700">${x.cancel ? '취소 ' : x.tag === '사유' ? '사유 ' : ''}${dd(x.days)}</td><td style="text-align:left;font-size:13px">${[x.by ? esc(x.by) + ' 님 메시지에서 같이 신청' : '', x.kept.length ? dd(x.kept) + ' 이미 다른 표시라 그대로' : '', x.reason ? '사유: ' + esc(x.reason) + ' (사유로 칠하고 메모에 적음)' : ''].filter(Boolean).join(' · ')}</td></tr>`).join('')}</table></div>` : ''}
    ${res.skip.length ? `<p style="margin:12px 0 4px;color:var(--red);font-weight:700">못 넣은 것 ${res.skip.length}건 — 직접 확인해 주세요</p><ul style="margin:0;padding-left:18px;line-height:1.7">${res.skip.map(x => `<li><b>${esc(x.who)}</b> · ${esc(x.why)}${x.text ? ' — "' + esc(x.text) + '"' : ''}</li>`).join('')}</ul>` : ''}
    <p class="lbl" style="margin:10px 0 0">AI 가 읽은 결과라 틀릴 수 있어요. 표에서 한 번 확인해 주세요.</p>
    <div class="acts"><button data-a="undo">되돌리기</button><button class="pri" data-a="ok">확인</button></div>`);
  m.querySelector('.acts').onclick = e => { const a = e.target.dataset && e.target.dataset.a; if (!a) return; closeDlg(); if (a === 'undo') undo(); };
}

// ---------- 📷 사진으로 시설작업 넣기 (12/5 소장님): 시설팀 공지 캡처 → AI 가 작업 · 기간 · 객실을 읽음 → 확인 후 🚧 장기 미정비 블럭(meta/blocks)으로 저장
//   블럭이라 이 주 '작업객실 미판매 현황'에 날짜별 수가 자동으로 들어가고, 자동 배정에서도 그 기간 빠짐. 다음 주에 걸친 작업은 그 주차를 열면 나타남
function workPrompt(w) {
  return `이 사진은 호텔 시설팀이 보낸 '시설작업 객실' 공지야. 작업마다 아래 JSON 으로 뽑아 줘. 설명 없이 JSON 만.
{"items":[{"name":"작업 이름(짧게, 예: PLT 벽지보수)","from":"YYYY-MM-DD","to":"YYYY-MM-DD","rooms":["2901"],"line":null,"exceptFloors":[],"onlyFloors":[],"text":"그 작업의 원문 일자 · 호실 줄"}]}
규칙:
- 기준 날짜는 ${w.mon} (월요일). 연도가 없으면 이 날짜와 가장 가까운 연도로 (12월에 받은 1월 날짜는 다음 해).
- from ~ to 는 객실을 못 파는 날(작업 · 미판매 · 미정비)만. '○일부터 판매가능' · '○일 정비 및 판매가능' 처럼 판매가 되는 날은 넣지 마. 예) "12/14,15(월,화)_16(수) 정비 및 판매가능" → from 12-14, to 12-15. "12/13(일)~12/17(목) 작업 및 미판매 / 12/18(금)부터 판매가능" → from 12-13, to 12-17.
- 객실 번호가 적혀 있으면 rooms 에 4자리(또는 3자리) 그대로. 범위(1305~1311)는 하나씩 풀어서.
- '17호 라인 전체' 처럼 라인이면 line 에 호수(17), '23,24층 제외'면 exceptFloors [23,24], '5~10층'처럼 층을 좁히면 onlyFloors 에 층 숫자.
- 전화기 고장 같은 객실 판매와 상관없는 내용은 빼.`;
}
function workRooms(it) {
  const set = new Set(BK_ROOMS), out = [], bad = [];
  (it.rooms || []).forEach(r => { const x = String(r).replace(/\D/g, ''); if (set.has(x)) { if (!out.includes(x)) out.push(x); } else if (x) bad.push(x); });
  const slot = num(it.line);
  if (slot) {
    const ex = new Set((it.exceptFloors || []).map(Number)), only = new Set((it.onlyFloors || []).map(Number));
    Object.keys(BK_FLOORS).map(Number).sort((a, b) => a - b).filter(f => BK_FLOORS[f].includes(slot) && !ex.has(f) && (!only.size || only.has(f))).forEach(f => { const x = String(f * 100 + slot); if (!out.includes(x)) out.push(x); });
  }
  return { rooms: out, bad };
}
function workImgDlg() {
  const m = dlg(`<h3>📷 사진으로 시설작업 넣기</h3>
    <p>시설팀 '시설작업객실' 공지를 캡처해서 올려 주세요. 작업 이름 · 기간 · 객실을 읽어서 <b>장기 미정비(시설작업)</b>로 넣어요.</p>
    <label style="display:flex;align-items:center;gap:10px;margin-bottom:10px"><span class="pri" style="background:var(--navy);color:#fff;border-radius:8px;padding:9px 16px;font-weight:700;cursor:pointer">사진 고르기</span><span id="wkN" class="lbl">아직 고른 사진이 없어요</span><input type="file" id="wkF" accept="image/*" multiple hidden></label>
    <details style="margin:0 0 8px"><summary class="lbl" style="cursor:pointer">사진 대신 글로 붙여넣기</summary><textarea id="wkT" style="min-height:110px;margin-top:6px" placeholder="-17호라인 침대증설작업&#10;-일자: 12/13~12/17 작업 및 미판매&#10;-호실: 17호 라인 전체(23,24층 제외)"></textarea></details>
    <ul class="lbl" style="margin:0 0 6px;padding-left:18px;line-height:1.7"><li>판매가능한 날은 빼고, 못 파는 날만 미정비로 잡아요</li><li>저장 전에 읽은 내용을 한 번 보여 드려요</li><li>다음 주에 걸친 작업도 같이 저장돼서, 그 주차를 열면 자동으로 나와요</li></ul>
    <p id="wkSt" class="lbl" style="margin:8px 0 0"></p>
    <div class="acts"><button data-a="x">닫기</button><button class="pri" data-a="go">읽기</button></div>`);
  m.querySelector('#wkF').onchange = ev => { const n = ev.target.files.length; m.querySelector('#wkN').textContent = n ? '사진 ' + n + '장 골랐어요' : '아직 고른 사진이 없어요'; };
  m.querySelector('.acts').onclick = async e => {
    const a = e.target.dataset && e.target.dataset.a; if (!a) return;
    if (a === 'x') return closeDlg();
    const files = Array.from(m.querySelector('#wkF').files || []).slice(0, 6), txt = m.querySelector('#wkT').value.trim();
    if (!files.length && !txt) { toast('사진을 고르거나 글을 붙여 넣어 주세요'); return; }
    let items = [];
    if (files.length) {
      e.target.disabled = true; m.querySelector('#wkSt').textContent = `사진 ${files.length}장을 읽는 중이에요… (보통 20 ~ 40초)`;
      try { const j = await AI.read(files, workPrompt(S.w)); items = (Array.isArray(j) ? j : (j && j.items) || []).map(it => Object.assign({ name: String(it.name || '시설작업').slice(0, 20), from: it.from, to: it.to || it.from, text: it.text || '' }, workRooms(it))); }
      catch (err) { e.target.disabled = false; m.querySelector('#wkSt').textContent = '읽지 못했어요: ' + (err && (err.message || err.code) || err); return; }
    } else items = bkParse(txt, S.w.mon).map(g => ({ name: g.name, from: g.from, to: g.to, rooms: g.rooms, bad: g.bad, text: '' }));
    items = items.filter(it => it.rooms.length && /^\d{4}-\d\d-\d\d$/.test(it.from || '') && /^\d{4}-\d\d-\d\d$/.test(it.to || '')).map(it => (it.to < it.from ? Object.assign(it, { to: it.from }) : it));
    if (!items.length) { e.target.disabled = false; m.querySelector('#wkSt').textContent = '작업 객실 · 날짜를 찾지 못했어요. 일자 · 호실 줄이 보이게 다시 캡처해 주세요.'; return; }
    workPreview(items);
  };
}
async function workPreview(items) {
  await loadBlocks();
  const lo = S.w.mon, hi = addDays(S.w.mon, 6);
  const rows = items.map((it, i) => {
    const dupB = S.blocks.find(b => bkSame(b, it)) || items.slice(0, i).find(o => bkSame(o, it)), dup = !!dupB, inWk = it.from <= hi && it.to >= lo;
    return `<tr><td><input type="checkbox" data-wi="${i}" ${dup ? '' : 'checked'} style="width:20px;height:20px"></td>
      <td class="rh"><input type="text" data-wn="${i}" value="${esc(it.name)}" style="min-width:190px;text-align:left"></td>
      <td style="white-space:nowrap"><input type="date" data-wf="${i}" value="${it.from}" style="width:140px"> ~<br><input type="date" data-wt="${i}" value="${it.to}" style="width:140px"><br><small class="lbl">${inWk ? '이번 주에 걸려요' : '다른 주 (그 주차에서 나와요)'}</small></td>
      <td style="text-align:left;font-size:13px;max-width:320px"><b>${it.rooms.length}실</b> · ${esc(it.rooms.slice(0, 12).join(', '))}${it.rooms.length > 12 ? ' …' : ''}${it.bad && it.bad.length ? `<br><span class="neg">없는 객실 번호는 뺐어요: ${esc(it.bad.join(', '))}</span>` : ''}${dup ? `<br><span class="neg">이미 같은 작업이 있어요${dupB.name ? ` ('${esc(dupB.name)}' ${md(dupB.from)}~${md(dupB.to)})` : ''} — 체크해도 새로 만들지 않고 기간만 합쳐요</span>` : ''}${it.text ? `<br><small class="lbl">${esc(it.text)}</small>` : ''}</td></tr>`;
  }).join('');
  const m = dlg(`<h3>읽은 시설작업 ${items.length}건</h3>
    <div class="scroll" style="max-height:52vh"><table class="sum"><tr><th></th><th class="rh">작업 이름</th><th>미정비 기간 (고칠 수 있어요)</th><th>객실</th></tr>${rows}</table></div>
    <p class="lbl" style="margin:10px 0 0">AI 가 읽은 결과라 틀릴 수 있어요. 저장한 뒤에도 작업 줄의 🗺 버튼으로 객실 · 날짜를 고칠 수 있어요.</p>
    <div class="acts"><button data-a="x">취소</button><button class="pri" data-a="ok">고른 작업 저장</button></div>`);
  m.querySelector('.acts').onclick = async e => {
    const a = e.target.dataset && e.target.dataset.a; if (!a) return;
    if (a === 'x') return closeDlg();
    const pick = items.map((it, i) => Object.assign({}, it, { name: (m.querySelector(`[data-wn="${i}"]`).value.trim() || it.name), from: m.querySelector(`[data-wf="${i}"]`).value || it.from, to: m.querySelector(`[data-wt="${i}"]`).value || it.to })).filter((_, i) => m.querySelector(`[data-wi="${i}"]`).checked);
    if (!pick.length) { toast('저장할 작업을 골라 주세요'); return; }
    if (pick.some(it => it.to < it.from)) { toast('끝 날짜가 시작 날짜보다 빨라요'); return; }
    e.target.disabled = true; setSave('저장 중…');
    let n = 0, mg = 0;
    for (const it of pick) {
      const blk = { id: bkNewId(), name: it.name, rooms: it.rooms, from: it.from, to: it.to, prio: false, memo: '룸메이드 스케줄 · 사진으로', by: S.by || '', at: Date.now() };
      try { if (await putBlock(blk, null, true)) mg++; else n++; } catch (err) { setSave('저장 실패'); toast('저장하지 못했어요: ' + (err && (err.code || err.message) || err)); break; }
    }
    closeDlg(); syncWork(); saveW(); draw();
    const wk = pick.filter(it => it.from <= hi && it.to >= lo).length;
    toast(`시설작업 ${n}건 저장${mg ? ` · ${mg}건은 이미 있는 작업이라 기간만 합침` : ''} · 이번 주 ${wk}건 · 자동 배정에서도 빠져요`);
  };
}

// 주간 스케줄에서 고친 정비보조 이름 · 가능요일은 기본 명단(cfg.helpers)에도 → 다음 주차부터 이어짐
function syncHelpers() { S.cfg.helpers = S.w.helpers.filter(h => h.name).map(h => ({ name: h.name, can: h.can || '' })); saveC(); }

// =============== 국공휴 출근 현황 ===============
// 엑셀 '26년 국공휴데이터'를 옮김. 칸 값 = 직접 고친 값, 없으면 그 주 주간 스케줄에서 자동 (점선 밑줄)
async function loadHol(y) {
  if (S.hol && S.hol.year === y) { holSyncRoster(); return; }
  try { S.hol = (await Store.getHol(y)) || null; } catch (e) { S.hol = null; return; }
  // 새해: 그 해 표가 없으면 기본 공휴일(core.js HOL_BASE)로 자동으로 만듦 — 명단은 지난해 표 + 기본 명단 (고정 근무자 제외)
  if (!S.hol && C.HOL_BASE[y]) {
    let prev = null; try { prev = await Store.getHol(y - 1); } catch (e) {}
    S.hol = C.holNewYear(y, prev, S.cfg.roster); S.holMsg = `'${String(y).slice(2)}년 국공휴 표를 새로 만들었어요 (기본 공휴일 ${S.hol.days.length}일). 대체공휴일 · 임시공휴일은 '＋ 공휴일 추가'로 넣어 주세요.`;
    try { await Store.setHol(clone(S.hol)); } catch (e) {}
  }
  if (S.hol) { holSyncRoster(); await holWeeks(); }
}
// 기본 명단에 새로 들어온 룸메이드(고정 근무자 · 교육생 제외)를 국공휴 표에 자동 추가 — 입사일 전 · 오늘 전 공휴일은 '미입사'
function holSyncRoster() {
  if (!S.hol) return;
  const have = new Set(S.hol.rows.map(r => r.name).concat(S.hol.skip || [])), add = [], t = today();
  S.cfg.roster.filter(r => r.name && r.group !== '고정' && !/교육생/.test(r.name) && !have.has(r.name)).forEach(r => {
    const wr = S.w && S.w.rows.find(x => x.name === r.name), joined = (wr && wr.joined) || r.joined || '';
    const v = {}; S.hol.days.forEach(d => { if (joined ? d.date < joined : d.date < t) v[d.date] = '미입사'; });
    S.hol.rows.push({ name: r.name, v }); add.push(r.name);
  });
  if (add.length) { S.holMsg = (S.holMsg ? S.holMsg + ' ' : '') + '새 룸메이드 ' + add.join(', ') + ' 님을 국공휴 표에 추가했어요 (지난 공휴일은 미입사로 — 다르면 칸을 눌러 고쳐 주세요).'; saveH(); }
}
// 12/27: 해를 넘기는 주(12/28~1/3)는 월요일 해의 표에 1/1 이 없어 신정이 안 보였음 → 다음 해 표도 읽어 날짜마다 그 해 표로 찾음
//   다음 해 표가 아직 없으면 기본 공휴일로 보여 주기만 하고 만들지는 않음 (표는 새해 주차를 열 때 loadHol 이 만듦)
async function loadHolNext(mon) {
  const y = Number(addDays(mon, 6).slice(0, 4)); if (y === Number(mon.slice(0, 4)) || S.holX[y]) return;
  try { const H = await Store.getHol(y); if (H && Array.isArray(H.days)) S.holX[y] = H; } catch (e) {}
}
function weekHols(w) {   // 그 주 공휴일 [{ date, name }]
  const out = [];
  DAYS.forEach((_, i) => {
    const ds = addDays(w.mon, i), y = Number(ds.slice(0, 4)), H = S.hol && S.hol.year === y ? S.hol : S.holX[y];
    const d = H ? H.days.find(x => x.date === ds) : (C.HOL_BASE[y] || {})[ds.slice(5)] && { date: ds, name: C.HOL_BASE[y][ds.slice(5)] };
    if (d) out.push(d);
  });
  return out;
}
async function holWeeks() {   // 공휴일이 든 주의 주간 스케줄만 읽어 둠
  if (S.hol) S.holX[S.hol.year] = S.hol;
  S.hwk = S.hwk || {};
  const mons = [...new Set((S.hol ? S.hol.days : []).map(d => C.mondayOf(d.date)))].filter(m => S.weeks.includes(m));
  for (const m of mons) { if (S.w && S.w.mon === m) continue; if (!S.hwk[m]) { try { S.hwk[m] = await Store.getWeek(m); } catch (e) {} } }
}
const holWeekMap = () => { const o = Object.assign({}, S.hwk || {}); if (S.w) o[S.w.mon] = S.w; return o; };
function saveH() { clearTimeout(saveH.t); setSave('저장 대기…'); saveH.t = setTimeout(async () => { try { await Store.setHol(clone(S.hol)); setSave('저장됨 ' + new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)); } catch (e) { setSave('저장 실패'); toast('저장하지 못했어요: ' + (e && (e.code || e.message) || e)); } }, 600); }
const HCLS = { 출근: 'h-ok', 휴무: 'h-off', 미입사: 'h-new', 개인사유: 'h-own', 수습: 'h-tr', 퇴사: 'h-out' };
const rankCls = k => k == null ? '' : k <= 10 ? 'r1' : k <= 20 ? 'r2' : 'r3';
function holHtml() {
  const H = S.hol;
  if (!H) return `<div class="tools"><button data-hy="-1">◀ 지난해</button><button data-hy="1">다음 해 ▶</button></div><div class="empty"><b>국공휴 출근 현황이 아직 없어요</b>지금까지 쓰던 '국공휴데이터' 엑셀을 가져오면 그대로 이어서 써요.<br><br><button class="pri" id="holImp">국공휴 엑셀 가져오기</button> <button id="holNew">빈 표로 시작</button></div>`;
  const R = C.holCalc(H, C.holAuto(H, holWeekMap())), t = today();
  const rows = S.holSort ? R.slice().sort((a, b) => (a.rank == null) - (b.rank == null) || (a.rank || 0) - (b.rank || 0)) : R;
  const months = []; H.days.forEach(d => { const m = Number(d.date.slice(5, 7)); const L = months[months.length - 1]; if (L && L.m === m) L.n++; else months.push({ m, n: 1 }); });
  let h = (S.holMsg ? `<div class="ban">${esc(S.holMsg)}</div>` : '') + `<div class="tools"><button data-hy="-1" aria-label="지난해">◀</button><h3 style="margin:0;font-size:19px">'${String(H.year).slice(2)}년 R/M 국공휴 출근 현황</h3><button data-hy="1" aria-label="다음 해">▶</button><span class="sp"></span>
    <div class="seg"><button data-hs="0" class="${S.holSort ? '' : 'on'}">명단 순서</button><button data-hs="1" class="${S.holSort ? 'on' : ''}">출근율 높은 순</button></div>
    <button id="holDay">＋ 공휴일 추가</button><button id="holAdd">＋ 직원 추가</button><button id="holImp">엑셀 가져오기</button><button id="holExp">엑셀로 내려받기</button></div>
    <p class="lbl" style="margin:0 0 8px">칸을 누르면 출근 → 휴무 → 개인사유 → 미입사 → 수습 → 퇴사 → 빈칸 · <u style="text-decoration-style:dotted">점선 밑줄</u> = 주간 스케줄에서 자동으로 채운 값 (누르면 직접 값으로 바뀜)</p>
    <div class="scroll noin"><table class="g hol"><thead><tr><th rowspan="3">번호</th><th rowspan="3" class="nm">R/M</th>${months.map(x => `<th colspan="${x.n}">${x.m}월</th>`).join('')}
    <th rowspan="3">국공휴<br>개수</th><th rowspan="3">미입사</th><th rowspan="3">휴무</th><th rowspan="3">개인<br>사유</th><th rowspan="3">출근<br>일수</th><th rowspan="3">대상일수<br><small>(출근+휴무)</small></th><th rowspan="3">수습</th><th rowspan="3">퇴사</th><th rowspan="3">출근율</th><th rowspan="3">순위</th></tr>
    <tr>${H.days.map((d, i) => `<th class="hd" data-hd="${i}" title="${esc(d.name)} · 누르면 지우기">${Number(d.date.slice(8))}일</th>`).join('')}</tr>
    <tr>${H.days.map(d => `<th class="hd2 ${d.date > t ? 'fut' : ''}">${['일', '월', '화', '수', '목', '금', '토'][new Date(d.date + 'T12:00:00Z').getUTCDay()]}</th>`).join('')}</tr></thead><tbody>`;
  rows.forEach(x => {
    const i = H.rows.indexOf(x.r);
    h += `<tr><td class="no">${i + 1}</td><td class="nm" data-hn="${i}">${esc(x.r.name)}</td>` +
      H.days.map(d => { const c = x.cell[d.date]; return `<td class="hc ${HCLS[c.v] || ''} ${c.auto ? 'auto' : ''}" data-hr="${i}" data-hdate="${d.date}">${esc(c.v)}</td>`; }).join('') +
      `<td class="n">${H.days.length}</td><td class="n">${x.c['미입사']}</td><td class="n">${x.c['휴무']}</td><td class="n">${x.c['개인사유']}</td><td class="n" style="font-weight:800">${x.c['출근']}</td><td class="n">${x.base}</td><td class="n">${x.c['수습']}</td><td class="n">${x.c['퇴사']}</td>
      <td class="n" style="color:#c0392b;font-weight:700">${x.rate == null ? '' : x.rate.toFixed(1)}</td><td class="n ${rankCls(x.rank)}" style="font-weight:800">${x.rank == null ? '' : x.rank}</td></tr>`;
  });
  h += `</tbody></table></div>
    <div class="legend"><span>표기 <i class="h-ok" style="border:1px solid #ccd">출근</i><i class="h-off">휴무</i><i class="h-new">미입사</i><i class="h-own">개인사유</i><i class="h-tr">수습</i><i class="h-out">퇴사</i></span><span>순위 <i class="r1">1~10위</i><i class="r2">11~20위</i><i class="r3">21위~</i></span>
    <span>출근율 = 출근 ÷ (출근 + 휴무) × 100 · 미입사 · 수습 · 퇴사 · 개인사유는 빼고 셈 · 빈칸(지나지 않은 공휴일)은 반영 안 됨</span></div>`;
  return h;
}
function holCycle(i, date) {
  const r = S.hol.rows[i], auto = (C.holAuto(S.hol, holWeekMap())[r.name] || {})[date] || '';
  const cur = (r.v && r.v[date]) || auto, L = ['', ...C.HOL_ST], nx = L[(L.indexOf(cur) + 1) % L.length];
  r.v = r.v || {}; if (nx) r.v[date] = nx; else delete r.v[date];
  saveH(); draw();
}
// 이번 주에 국공휴가 있으면: 주간 스케줄 위에 알림 + 출근율 높은 분부터 (휴무 배정 참고)
// 12/21 부소장님: 허브 메인처럼 '이번 주 한눈에' 남색 카드 — 정비 합 · 출근 인원 · 인당 · 신청순 · 요일별 여유/부족
function weekTop() {
  const w = S.w, Cd = DAYS.map((_, d) => C.dayCalc(w, d)), G = DAYS.map((_, d) => C.dayGap(w, d));
  const jb = Cd.reduce((a, x) => a + x.jb, 0), pp = Cd.map(x => x.ppl), per = Cd.map(x => x.per).filter(v => v != null);
  const rg = (a, f) => !a.length ? '-' : Math.min(...a) === Math.max(...a) ? f(Math.min(...a)) : f(Math.min(...a)) + '~' + f(Math.max(...a));
  const ordN = w.rows.filter(r => r.name && isNum(r.ord)).length, bad = G.map((g, d) => g.k === 'bad' ? DAYS[d] + ' ' + g.ppl + '명' : '').filter(Boolean);
  const hol = weekHols(w);
  let h = `<section class="wcard" aria-label="이번 주 한눈에"><div class="wc-l"><div class="wc-k">THIS WEEK · 이번 주 한눈에</div><div class="wc-top"><div class="wc-big">${jb.toLocaleString()}<small> 실 정비</small></div>
    <div class="wc-m"><div><b>${rg(pp, v => v)}</b><span>명 출근</span></div><div><b>${rg(per, f1)}</b><span>인당</span></div><div><b>${ordN}명</b><span>신청순</span></div></div></div>
    ${bad.length ? `<div class="wc-bad">⚠ 인원 부족: ${bad.map(esc).join(' · ')}</div>` : ''}</div>
    <div class="wc-d">${DAYS.map((d, i) => { const ds = addDays(w.mon, i), hd = hol.find(x => x.date === ds); return `<div class="${G[i].k === 'bad' ? 'bad' : ''}" title="${G[i].k === 'bad' ? G[i].need + '명 필요 — 미정비로 남길 수 있는 것보다 ' + G[i].n + '실이 더 많아요 (1명 9실 기준, 올림)' : ''}"><span>${d} ${md(ds)}${hd ? ' · ' + esc(hd.name) : ''}</span><b>${Cd[i].ppl}<small>명</small></b><em>${G[i].t || (isPh() ? '입력 전' : '예약 입력 전')}</em>${G[i].k === 'bad' ? `<i>${G[i].need}명 필요 (${G[i].n}실)</i>` : ''}</div>`; }).join('')}</div></section>`;
  if (hol.length && S.hol) {
    const R = C.holCalc(S.hol, C.holAuto(S.hol, holWeekMap())).filter(x => x.rate != null && w.rows.some(r => r.name === x.r.name)).sort((a, b) => b.rate - a.rate).slice(0, 8);
    h += `<div class="holrow"><button class="holchip" id="holChip" aria-expanded="${S.holOpen ? 'true' : 'false'}">🇰🇷 ${hol.map(d => md(d.date) + '(' + DAYS[C.dowIdx(d.date)] + ') ' + esc(d.name)).join(', ')} · 국공휴 출근율 높은 분 ${R.length}명 ${S.holOpen ? '▴' : '▾'}</button>${S.holOpen ? `<span class="holnm">${R.map(x => esc(x.r.name) + ' ' + x.rate.toFixed(0) + '%').join(', ')}</span>` : ''}</div>`;
  }
  return h;
}
function weekHolNote() {
  if (!S.hol || !S.w) return '';
  const ds = weekHols(S.w);
  if (!ds.length) return '';
  const R = C.holCalc(S.hol, C.holAuto(S.hol, holWeekMap())).filter(x => x.rate != null && S.w.rows.some(r => r.name === x.r.name)).sort((a, b) => b.rate - a.rate).slice(0, 8);
  return `<div class="ban w" style="background:#9B2C2C">🇰🇷 이번 주 국공휴: ${ds.map(d => md(d.date) + '(' + DAYS[C.dowIdx(d.date)] + ') ' + esc(d.name)).join(', ')}
    <span style="font-weight:500;opacity:.92"> · 국공휴 출근율 높은 분: ${R.map(x => esc(x.r.name) + ' ' + x.rate.toFixed(0) + '%').join(', ')}</span></div>`;
}
$('holFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const X = await XL(), H = C.importHolXlsx(X, new Uint8Array(await f.arrayBuffer()));
    if (!await ask(`'${String(H.year).slice(2)}년 국공휴 ${H.days.length}일 · 직원 ${H.rows.length}명을 가져올까요?${S.hol && S.hol.year === H.year ? ' 지금 표를 덮어써요.' : ''}`, '가져오기')) return;
    S.hol = H; await Store.setHol(clone(H)); await holWeeks(); S.tab = 'hol'; draw(); toast('가져왔어요');
  } catch (err) { toast('가져오지 못했어요: ' + (err.message || err)); }
});
function holClick(t, b) {
  if (b) {
    if (b.id === 'holImp') { $('holFile').click(); return true; }
    if (b.id === 'holNew') { const y = Number((S.w ? S.w.mon : today()).slice(0, 4)); S.hol = { year: y, days: [], rows: S.cfg.roster.filter(r => r.name && r.group !== '고정').map(r => ({ name: r.name, v: {} })) }; saveH(); draw(); return true; }
    if (b.dataset.hs != null) { S.holSort = b.dataset.hs === '1'; draw(); return true; }
    if (b.dataset.hy) { const y = ((S.hol && S.hol.year) || S.holYear || Number(today().slice(0, 4))) + Number(b.dataset.hy); S.holYear = y; S.hol = null; S.holMsg = ''; loadHol(y).then(draw); return true; }
    if (b.id === 'holExp') { holExport(); return true; }
    if (b.id === 'holAdd') {
      const have = new Set(S.hol.rows.map(r => r.name)), cand = S.cfg.roster.filter(r => r.name && r.group !== '고정' && !have.has(r.name));
      const m = dlg(`<h3>국공휴 표에 직원 추가</h3><div class="f"><label for="hN">이름</label><input type="text" id="hN" list="hNL" placeholder="이름"><datalist id="hNL">${cand.map(r => `<option value="${esc(r.name)}">`).join('')}</datalist></div>
        ${cand.length ? `<p class="lbl">기본 명단에 있고 이 표에 없는 분: ${cand.map(r => esc(r.name)).join(', ')}</p>` : ''}<p class="lbl">고정 근무자는 이 표에 넣지 않아요. 입사 전 공휴일은 '미입사'로 채워요.</p>
        <div class="acts"><button data-a="x">취소</button><button class="pri" data-a="ok">추가</button></div>`);
      m.querySelector('.acts').onclick = e => { const a = e.target.dataset && e.target.dataset.a; if (!a) return; const n = m.querySelector('#hN').value.trim(); closeDlg(); if (a !== 'ok' || !n) return;
        const v = {}; S.hol.days.forEach(d => { if (d.date < today()) v[d.date] = '미입사'; }); S.hol.rows.push({ name: n, v }); S.hol.skip = (S.hol.skip || []).filter(x => x !== n); saveH(); draw(); };
      return true;
    }
    if (b.id === 'holDay') {
      const m = dlg(`<h3>공휴일 추가</h3><div class="f"><label for="hD">날짜</label><input type="date" id="hD"><label for="hDN">이름</label><input type="text" id="hDN" placeholder="예: 대체공휴일"></div>
        <div class="acts"><button data-a="x">취소</button><button class="pri" data-a="ok">추가</button></div>`);
      m.querySelector('#hD').onchange = e => { m.querySelector('#hDN').value = C.holName(e.target.value); };
      m.querySelector('.acts').onclick = async e => { const a = e.target.dataset && e.target.dataset.a; if (!a) return; const d = m.querySelector('#hD').value, n = m.querySelector('#hDN').value.trim(); closeDlg();
        if (a !== 'ok' || !/^\d{4}-\d\d-\d\d$/.test(d)) return; if (S.hol.days.some(x => x.date === d)) { toast('이미 있는 날이에요'); return; }
        S.hol.days.push({ date: d, name: n || C.holName(d) }); S.hol.days.sort((x, y) => x.date.localeCompare(y.date)); saveH(); await holWeeks(); draw(); };
      return true;
    }
    return false;
  }
  const hd = t.closest('th[data-hd]');
  if (hd) { const d = S.hol.days[+hd.dataset.hd]; ask(`${md(d.date)} ${d.name}을(를) 표에서 지울까요? 그 날 표기도 같이 지워져요.`, '지우기').then(ok => { if (!ok) return; S.hol.days.splice(+hd.dataset.hd, 1); S.hol.rows.forEach(r => { if (r.v) delete r.v[d.date]; }); saveH(); draw(); }); return true; }
  const hn = t.closest('td[data-hn]');
  if (hn) {
    const i = +hn.dataset.hn, r = S.hol.rows[i];
    const m = dlg(`<h3>${esc(r.name)}</h3><div class="f"><label for="hR">이름</label><input type="text" id="hR" value="${esc(r.name)}"></div>
      <div class="acts"><button data-a="up">▲ 위로</button><button data-a="down">▼ 아래로</button><button data-a="del" class="dan">표에서 빼기</button><span style="flex:1"></span><button data-a="x">취소</button><button class="pri" data-a="ok">저장</button></div>`);
    m.querySelector('.acts').onclick = async e => {
      const a = e.target.dataset && e.target.dataset.a; if (!a) return; const L = S.hol.rows;
      if (a === 'up' || a === 'down') { const j = a === 'up' ? i - 1 : i + 1; if (j >= 0 && j < L.length) { [L[i], L[j]] = [L[j], L[i]]; saveH(); } closeDlg(); draw(); return; }
      closeDlg();
      if (a === 'del') { if (await ask(`${r.name}을(를) 국공휴 표에서 뺄까요? 지금까지 기록도 같이 지워지고, 다시 자동으로 넣지 않아요.`, '빼기')) { L.splice(i, 1); S.hol.skip = [...new Set([...(S.hol.skip || []), r.name])]; saveH(); draw(); } return; }
      if (a === 'ok') { const n = m.querySelector('#hR').value.trim(); if (n) { r.name = n; saveH(); draw(); } }
    };
    return true;
  }
  const hc = t.closest('td[data-hr]');
  if (hc) { holCycle(+hc.dataset.hr, hc.dataset.hdate); return true; }
  return false;
}
async function holExport() {
  try {
    const X = await XL(), H = S.hol, R = C.holCalc(H, C.holAuto(H, holWeekMap()));
    const A = [[`R/M 국공휴 출근 현황 ('${String(H.year).slice(2)}년)`], [], ['번호', 'R/M', ...H.days.map(d => md(d.date) + ' ' + d.name), '국공휴 개수', '미입사', '휴무', '개인사유', '출근일수', '대상일수', '수습', '퇴사', '출근율', '순위']];
    R.forEach((x, i) => A.push([i + 1, x.r.name, ...H.days.map(d => x.cell[d.date].v), H.days.length, x.c['미입사'], x.c['휴무'], x.c['개인사유'], x.c['출근'], x.base, x.c['수습'], x.c['퇴사'], x.rate == null ? '' : Math.round(x.rate * 10) / 10, x.rank == null ? '' : x.rank]));
    const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(A), String(H.year).slice(2) + '년');
    download(`국공휴_출근현황_${H.year}.xlsx`, new Blob([X.write(wb, { bookType: 'xlsx', type: 'array' })]));
  } catch (e) { toast('엑셀을 만들지 못했어요: ' + (e.message || e)); }
}

// 근무표 · 일별 요약 가로 스크롤 같이 움직이기 (휴대폰 · 좁은 화면)
function syncScroll() {
  const a = $('gridScroll'), b = $('sumScroll'); if (!a || !b) return;
  let lock = false; const tie = (x, y) => x.addEventListener('scroll', () => { if (lock) return; lock = true; y.scrollLeft = x.scrollLeft; requestAnimationFrame(() => { lock = false; }); });
  tie(a, b); tie(b, a);
}

// ---------- 새 주차
function fillFromRoster(w) { S.cfg.roster.filter(b => b.name).forEach(b => w.rows.push(C.newRow({ name: b.name, group: b.group, st: (b.off || Array(7).fill('')).slice(), u: (b.base || Array(7).fill(null)).map(num), prev: 0 }))); }
function newWeekDlg() {
  if (!S.w) { toast('먼저 엑셀을 가져오거나 빈 주차를 만들어 주세요'); return; }
  const go = async () => {
    // 12/18: 오래 열어 둔 화면은 주차 목록이 옛것이라 이미 있는 주차를 경고 없이 덮어쓸 수 있음 → 만들기 전에 서버 목록을 다시 읽음
    try { const L = await Store.listWeeks(); if (L.length) { S.weeks = L; drawBar(); } } catch (e) {}
    const last = S.weeks[S.weeks.length - 1];
    const base = last === S.w.mon ? S.w : await Store.getWeek(last);
    const pre = C.newWeekFrom(base, S.cfg), nw = pre.week;
    const pat = a => { const out = []; let i = 0; while (i < 7) { let j = i; while (j + 1 < 7 && a[j + 1] === a[i]) j++; out.push((i === j ? DAYS[i] : DAYS[i] + '~' + DAYS[j]) + ' ' + (isNum(a[i]) ? a[i] : '-')); i = j + 1; } return out.join(', '); };
    const upHtml = p => p.ups.length ? `<b>8유닛 미만 → 1유닛 올림 (${p.ups.length}명):</b><br>` + p.ups.map(x => `${esc(x.name)} <span class="lbl">${esc(pat(x.was))}</span> → <b>${esc(pat(x.now))}</b>${x.done ? ' <b style="color:#1F5FD0">8유닛 도달</b>' : ''}`).join('<br>') : '8유닛 미만인 분이 없어요';
    const m = dlg(`<h3>새 주차 만들기</h3><p><b>${esc(C.weekTitle(nw))}</b> · ${md(nw.mon)} ~ ${md(addDays(nw.mon, 6))} (${esc(C.weekTitle(base))} 다음 주)</p>
      <ul style="margin:0 0 10px;padding-left:20px;line-height:1.8"><li>명단 · 유닛은 지난 주차 그대로 가져와요 (6유닛 이하인 날만 <b>독립</b> · 7유닛 이상은 독립 해제)</li><li>기본휴무(고정 그룹 등)는 다시 채워요</li><li>신청순 · 신청휴무 · 사유 · 휴 · 캔슬을 지워요</li><li>${nw.mon.slice(8) === '01' ? '월요일이 1일이라 누적을 0부터 새로 세요' : `지난주 누적 = ${esc(C.weekTitle(base))} 합계`}</li>
      <li>예약 · 체크아웃 · 유숙 · 이월 · 정비보조 출근 · 작업객실을 비워요 (다음 월 예약 · 체크아웃은 월요일로)</li>
      <li><div style="font-size:13px;line-height:1.7">${upHtml(pre)}</div></li>
      ${pre.removed.length ? `<li><b>퇴사 처리로 빠지는 분:</b> ${pre.removed.map(esc).join(', ')}</li>` : ''}
      <li><div style="font-size:13px;line-height:1.7">${pre.memoCut.length ? `<b>날짜가 지나 지우는 메모 (${pre.memoCut.length}명):</b> <span class="lbl">지난 주차 메모는 그대로 남아요</span><br>` + pre.memoCut.map(x => `${esc(x.name)} <s class="lbl">${esc(x.cut.join(' / '))}</s>${x.left ? ' → 남는 메모: ' + esc(x.left) : ' → 메모 비움'}`).join('<br>') : '날짜가 지난 메모가 없어요'}</div></li></ul>
      <div class="f" style="grid-template-columns:110px minmax(0,1fr)"><label for="nwNo">주차 번호</label><input type="number" id="nwNo" value="${nw.no}"></div>
      ${pre.monthChange && nw.mon.slice(8) !== '01' ? '<p class="lbl" style="margin:0 0 8px">📅 달이 바뀌는 주예요 — 1일부터 이번주 · 합계 출근일수를 새로 세요 (지난주 누적 칸 아래 작은 글씨 = 지난달 최종)</p>' : ''}
      ${S.weeks.includes(nw.mon) ? '<p class="neg"><b>이 주차가 이미 있어요. 만들면 덮어써요.</b></p>' : ''}
      <div class="acts"><button data-a="x">취소</button><button class="pri" data-a="ok">만들기</button></div>`);
    m.querySelector('.acts').onclick = async e => {
      const a = e.target.dataset && e.target.dataset.a; if (!a) return;
      if (a === 'x') return closeDlg();
      const w = nw;
      w.no = num(m.querySelector('#nwNo').value) || w.no;
      closeDlg(); await flushNow();
      S.w = w; S.wBase = 'force'; S.wBaseDoc = null; S.undo = []; S.di = 0; if (!S.weeks.includes(w.mon)) { S.weeks.push(w.mon); S.weeks.sort(); }
      S.tab = 'week'; saveW(); drawBar(); draw(); toast(C.weekTitle(w) + '를 만들었어요');
    };
  };
  go();
}
function syncRoster() {
  const have = new Set(S.cfg.roster.map(b => b.name)), byName = {};
  S.cfg.roster.forEach(b => { byName[b.name] = b; });
  const add = S.w.rows.filter(r => r.name && !have.has(r.name));
  // 이번 주 순서대로 다시 늘어놓고, 없던 분은 이번 주 유닛으로 추가
  S.cfg.roster = S.w.rows.filter(r => r.name).map(r => byName[r.name] || { name: r.name, group: r.group, base: r.u.slice(), off: r.group === '고정' ? r.st.map(s => s === '신청' ? '신청' : '') : Array(7).fill('') })
    .concat(S.cfg.roster.filter(b => !S.w.rows.some(r => r.name === b.name)));
  saveC(); draw(); toast(add.length ? add.length + '명 추가 · 순서를 이번 주에 맞췄어요' : '순서를 이번 주에 맞췄어요');
}

// ---------- 엑셀 · 이미지 · 복사 · 백업
const libs = {};
function lib(name, src) { return libs[name] || (libs[name] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(window[name]); s.onerror = () => { libs[name] = null; no(new Error('파일을 불러오지 못했어요')); }; document.head.appendChild(s); })); }
const XL = () => lib('XLSX', 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
$('fileIn').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const X = await XL(), { week: w, info } = C.importXlsx(X, new Uint8Array(await f.arrayBuffer()));
    const exists = S.weeks.includes(w.mon);
    const m = dlg(`<h3>엑셀 가져오기</h3><p><b>${esc(C.weekTitle(w))}</b> · ${md(w.mon)} ~ ${md(addDays(w.mon, 6))}</p>
      <ul style="margin:0 0 10px;padding-left:20px;line-height:1.8"><li>직원 ${info.rows}명 · 정비보조 ${info.helpers}명 · 작업객실 ${info.work}건</li><li>일일 스케줄: ${info.day ? md(info.day) + ' 유닛 수정 · 더티 · 인계사항' : '이번 주 날짜가 아니라 건너뜀'}</li></ul>
      ${exists ? '<p class="neg"><b>이 주차가 이미 있어요. 가져오면 덮어써요.</b></p>' : ''}
      ${S.cfg.roster.length ? '' : '<p class="lbl">기본 명단이 비어 있어서, 이 주차 명단과 유닛으로 기본 명단도 만들어요.</p>'}
      <div class="acts"><button data-a="x">취소</button><button class="pri" data-a="ok">가져오기</button></div>`);
    m.querySelector('.acts').onclick = async ev => {
      const a = ev.target.dataset && ev.target.dataset.a; if (!a) return; closeDlg(); if (a === 'x') return;
      await flushNow();
      if (!S.cfg.roster.length) { S.cfg.fullDays = w.fullDays; S.cfg.rooms = w.rooms; S.cfg.helpers = w.helpers.map(h => ({ name: h.name, can: h.can })); S.w = w; syncRoster(); }
      S.w = w; S.wBase = 'force'; S.wBaseDoc = null; S.undo = []; if (!S.weeks.includes(w.mon)) { S.weeks.push(w.mon); S.weeks.sort(); }
      S.di = info.day ? C.dowIdx(info.day) : 0; S.tab = 'week'; saveW(); drawBar(); draw(); toast('가져왔어요');
    };
  } catch (err) { toast('가져오지 못했어요: ' + (err.message || err)); }
});
async function download(filename, data) {
  let dl = null; try { dl = window.claude && await window.claude.use('downloads'); } catch (e) {}
  if (dl) { try { await dl.save({ filename, data }); toast('내려받았어요'); return true; } catch (e) { if (e && e.code !== 'declined') toast('내려받지 못했어요 (' + (e.code || e.message) + ')'); return false; } }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; a.click(); return true; } catch (e) { toast('이 화면에서는 내려받을 수 없어요'); return false; }
}
// 엑셀로 내려받기: 지금 쓰는 '룸메이드 스케줄표' 양식(template.xlsx)에 값만 채움 — 서식 · 수식 · 색 · 시트 그대로 (일일 스케줄 시트는 고른 날짜)
async function exportX() {
  const fn = `룸메이드_스케줄표_${Number(S.w.mon.slice(5, 7))}월${S.w.no}주차.xlsx`;
  try {
    toast('엑셀 만드는 중…');
    const [F, r] = await Promise.all([import('./xlsfill.js?v=2026.12.21-1'), fetch('./template.xlsx')]);
    if (!r.ok) throw new Error('양식 파일을 못 읽었어요');
    const out = await F.fillSchedule(new Uint8Array(await r.arrayBuffer()), S.w, S.di);
    download(fn, new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  } catch (e) {
    console.warn('양식 엑셀 실패', e);
    try { const X = await XL(); download(fn, new Blob([C.exportXlsx(X, S.w, S.di)])); toast('양식을 못 읽어 간단한 표로 내려받았어요: ' + (e.message || e)); }
    catch (e2) { toast('엑셀을 만들지 못했어요: ' + (e2.message || e2)); }
  }
}
async function makePng(id) {
  const h2c = await lib('html2canvas', 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
  const el = $(id), cv = await h2c(el, { scale: 2, backgroundColor: '#ffffff', width: el.scrollWidth, windowWidth: el.scrollWidth + 40 });
  return new Promise(r => cv.toBlob(r, 'image/png'));
}
async function saveImg(id, fn) {
  try { download(fn + '.png', await makePng(id)); } catch (e) { toast('이미지를 만들지 못했어요: ' + (e.message || e)); }
}
// 카톡으로 공유: 휴대폰 공유 창(카카오톡 고르기)으로 이미지 파일을 보냄. 공유 창이 없는 곳(PC 등)은 이미지로 저장 → 카톡에 사진으로 보내기
async function shareImg(id, fn, title) {
  toast('이미지 만드는 중…');
  let blob; try { blob = await makePng(id); } catch (e) { toast('이미지를 만들지 못했어요: ' + (e.message || e)); return; }
  const file = new File([blob], fn + '.png', { type: 'image/png' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  if (await download(fn + '.png', blob)) toast('이미지를 저장했어요 · 카톡 채팅방에서 사진으로 보내 주세요');
}
const REP = setupReport({ C, S, Store, dlg, closeDlg, toast, copy, download, weekHols, today });   // 📤 원청 보고 이미지 (12/27) — 스케줄은 읽기만
// 이미지 복사 (11/27): 팝업에 이미지를 띄우고 '복사' — PC는 클립보드로 바로(카톡 PC · 채팅창에 Ctrl+V), 휴대폰은 이미지를 길게 눌러 복사
async function copyImg(id) {
  toast('이미지 만드는 중…');
  let blob; try { blob = await makePng(id); } catch (e) { toast('이미지를 만들지 못했어요: ' + (e.message || e)); return; }
  const url = URL.createObjectURL(blob), canClip = !!(navigator.clipboard && window.ClipboardItem);
  const m = dlg(`<h3>이미지 복사</h3>
    <div style="max-height:62vh;overflow:auto;border:1px solid #e3e7ee;border-radius:10px;background:#f6f8fb;padding:6px;text-align:center"><img src="${url}" alt="복사할 이미지" style="max-width:100%;height:auto;display:inline-block"></div>
    <p class="lbl" style="margin:8px 0 0">${canClip ? '‘복사하기’를 누른 뒤 카톡 채팅창에 붙여 넣으세요 (PC: Ctrl+V). ' : ''}휴대폰은 이미지를 <b>길게 눌러</b> 복사할 수도 있어요.</p>
    <div class="acts"><button data-a="x">닫기</button>${canClip ? '<button class="pri" data-a="c">복사하기</button>' : ''}</div>`);
  m.querySelector('.dlg').style.width = 'min(920px,100%)';
  const done = () => { closeDlg(); URL.revokeObjectURL(url); };
  m.querySelector('[data-a="x"]').onclick = done;
  const cb = m.querySelector('[data-a="c"]');
  if (cb) cb.onclick = async () => {
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); done(); toast('이미지를 복사했어요 · 카톡에 붙여 넣으세요'); }
    catch (e) { toast('이 기기에서는 바로 복사가 안 돼요 · 이미지를 길게 눌러 복사해 주세요'); }
  };
}
async function copy(txt) { try { await navigator.clipboard.writeText(txt); toast('복사했어요 · 카톡에 붙여 넣으세요'); } catch (e) { dlg(`<h3>아래 글을 길게 눌러 복사하세요</h3><textarea style="min-height:300px">${esc(txt)}</textarea><div class="acts"><button onclick="document.getElementById('dlg').hidden=true">닫기</button></div>`); } }
async function backupOut() {
  await flushNow(); const weeks = {};
  for (const m of S.weeks) weeks[m] = await Store.getWeek(m);
  download(`룸메이드_스케줄_백업_${today()}.json`, JSON.stringify({ app: 'rmsched', v: 1, at: today(), cfg: S.cfg, weeks, hol: S.hol || null }, null, 1));
}
$('jsonIn').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const B = JSON.parse(await f.text()); if (B.app !== 'rmsched') throw new Error('이 앱의 백업 파일이 아니에요');
    if (!await ask(`백업(${B.at})의 기본값과 주차 ${Object.keys(B.weeks).length}개${B.hol ? ', 국공휴 출근 현황' : ''}를 불러올까요? 같은 주차는 덮어써요.`, '불러오기')) return;
    S.cfg = B.cfg; await Store.setCfg(S.cfg);
    for (const m of Object.keys(B.weeks)) { await Store.setWeek(B.weeks[m]); if (!S.weeks.includes(m)) S.weeks.push(m); }
    if (B.hol && B.hol.year) { await Store.setHol(B.hol); S.hol = null; S.holX = {}; }
    S.weeks.sort(); await openWeek(S.weeks[S.weeks.length - 1]); toast('불러왔어요');
  } catch (err) { toast('불러오지 못했어요: ' + (err.message || err)); }
});

// ---------- 로그인 (소장 · 부소장 — 허브와 같은 계정)
const ROLES = [
  { label: '소장', email: 'unieshaeundae+admin@gmail.com', uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2' },
  { label: '부소장', email: 'unieshaeundae+sub@gmail.com', uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2' },
  { label: '하우스키퍼', email: 'unieshaeundae+hk@gmail.com', uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2', hk: true }   // 공용 계정 (야간 · 오더테이커) — HK 전파 (전체) 보기만
];
const login = { who: 0, err: '', busy: false };
const roleOf = u => (!u || u.anon) ? null : ROLES.filter(r => r.uid === u.uid || r.email === u.email)[0] || null;
function drawLogin() {
  $('appBox').hidden = true; $('loginBox').hidden = false; $('logout').hidden = true; setSave('');
  $('loginBox').innerHTML = '<h3>로그인</h3><div class="seg" role="group">' + ROLES.map((r, i) => `<button data-who="${i}" class="${login.who === i ? 'on' : ''}">${r.label}</button>`).join('') + '</div>' +
    '<input type="password" id="pw" autocomplete="current-password" placeholder="비밀번호">' + (login.err ? `<p class="err">${esc(login.err)}</p>` : '') +
    `<button class="pri" id="doLogin" style="width:100%" ${login.busy ? 'disabled' : ''}>${login.busy ? '확인 중…' : '들어가기'}</button>` +
    '<p class="lbl" style="margin:10px 0 0">허브(객실 통합 관리)와 같은 비밀번호예요. 하우스키퍼 계정은 HK 전파만 볼 수 있어요. 이 기기에서 한 번 들어가면 다음부터는 바로 열려요.</p>';
}
$('loginBox').addEventListener('click', e => { const w = e.target.closest('[data-who]'); if (w) { login.who = +w.dataset.who; drawLogin(); } if (e.target.id === 'doLogin') doLogin(); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'pw') doLogin(); });
async function doLogin() {
  const pw = ($('pw') || {}).value || ''; if (!pw) { login.err = '비밀번호를 적어 주세요.'; drawLogin(); return; }
  login.busy = true; login.err = ''; drawLogin();
  try { await DB.signInEmail(ROLES[login.who].email, pw); } catch (e) { login.err = /network|offline/i.test(String(e && (e.code || e.message))) ? '인터넷 연결을 확인해 주세요.' : '비밀번호가 맞지 않아요.'; login.busy = false; drawLogin(); return; }
  login.busy = false;
}
// ---------- 🔄 새 버전 자동 적용 (12/26 부소장님: 안내 말고 자동으로) — 예전 창이 옛 방식으로 덮어쓰는 일 방지
//   rmsched/version.json 이 바뀌면 허브와 같은 autoreload.js 로 조용히 새로고침: 화면을 안 보거나 30초 넘게 안 만졌을 때만,
//   저장 대기 · 창 열림 · 글자 쓰는 중 · 신청순 매기는 중 · 휴무 반영 대기 중이면 기다림. 보던 주차 · 탭 · 위치는 그대로
//   ★ rmsched 를 고칠 때마다 VER · version.json · index.html 의 app.js?v= 를 같은 값으로 올릴 것
const VER = '2026.12.27-3', KEEP = 'rmsched_keep';
function keepSave() { try { if (S.w) sessionStorage.setItem(KEEP, JSON.stringify({ t: Date.now(), mon: S.w.mon, tab: S.tab, di: S.di, y: window.scrollY })); } catch (e) {} }
async function keepBack() {
  let k = null; try { k = JSON.parse(sessionStorage.getItem(KEEP) || 'null'); sessionStorage.removeItem(KEEP); } catch (e) {}
  if (!k || Date.now() - k.t > 60e3 || !S.w || S.hkOnly) return;
  if (k.mon !== S.w.mon && S.weeks.includes(k.mon)) await openWeek(k.mon);
  if (k.tab && k.tab !== S.tab) { const b = document.querySelector('#tabs button[data-tab="' + k.tab + '"]'); if (b) b.click(); }
  if (isNum(k.di) && k.di !== S.di) { S.di = k.di; draw(); }
  setTimeout(() => window.scrollTo(0, k.y || 0), 300);
  toast('새 버전으로 자동으로 바뀌었어요');
}
if (window.AutoReload) window.AutoReload.start({ key: 'rmsched', cur: VER, url: 'version.json', idleMin: 0.5, everyMin: 2, tickSec: 10,
  safe: () => !busyNow() && !P.busy() && !S.ordMode && !/대기|저장 중|실패/.test($('saveSt').textContent),
  go: u => { keepSave(); location.replace(u); } });
$('logout').onclick = async () => { await flushNow(); await DB.signOut(); location.reload(); };
window.addEventListener('beforeunload', e => { if (q.w.t || q.c.t) { e.preventDefault(); e.returnValue = ''; } });
DB.onUser(u => {
  const role = roleOf(u);
  if (u && !u.anon && !role) login.err = '지금 로그인된 계정은 이 화면을 쓸 수 없어요 (소장 · 부소장 · 하우스키퍼만).';
  if (!role) { drawLogin(); return; }
  $('loginBox').hidden = true; $('appBox').hidden = false; $('logout').hidden = false;
  S.by = role.label;
  if (role.hk) startHk(); else Promise.resolve(start()).then(keepBack);
});
}
