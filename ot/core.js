// 🕗 관리자 OT, 대휴 (2027-01-01 소장님) — 계산과 적는 창. 허브 결산(mgrot.js)과 휴대폰 화면(ot/ot.js)이 같이 씀
//   소장님 엑셀 「현장 관리자 대휴 관리」와 같은 셈:
//     휴무 차이 = 그 달 토일수 − 실제 쉰 날 · OT 는 지난달 남은 시간과 더해 8시간마다 대휴 1일, 나머지 시간은 다음 달로
//     다음 달로 넘기는 대휴 = 지난달까지 + 휴무 차이 + OT 대휴 − 쓴 대휴 (엑셀에서 손으로 옮겨 적던 이월을 저절로)
//   국공휴일 출근은 1.5배 수당으로 따로 정산 → 여기서 안 셈
// 저장 (규칙 v66)
//   mgrot/base = { ppl: { id: { nm, job, from 시작 달, d0 시작 대휴(일), h0 시작 시간, end 마지막 달 } }, r: { 'YYYY-MM': { id: 쉰 날 } } } — 소장 · 부소장만
//   mgrot/names = { ppl: { id: { nm, job, from, end } } } — 파트장 계정도 읽음 (이름만, 남은 대휴는 없음)
//   mgrot_e/{id} = { p, k: 'ot'|'use', d, v 시간|일, memo, role 직급, by, uid, at, ok 소장님 확인, okBy, ed, x 지움 } — 확인된 것만 셈
export const JOBS = ['소장', '부소장', '파트장'];
export const ROLES = [
  { label: '소장', email: 'unieshaeundae+admin@gmail.com', uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', boss: true },
  { label: '부소장', email: 'unieshaeundae+sub@gmail.com', uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2', boss: true },
  { label: '파트장', email: 'unieshaeundae+insp@gmail.com', uid: '4sVIUKcXtYg28Lm7Qw41UqI6hRX2' }
];
export const H8 = 8;
const c100 = v => Math.round((Number(v) || 0) * 100);
export const shiftYm = (ym, n) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
export const nDays = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();
export const wdOf = d => new Date(d + 'T00:00:00Z').getUTCDay();
export const weekends = ym => { let n = 0; for (let i = 1; i <= nDays(ym); i++) { const w = wdOf(ym + '-' + String(i).padStart(2, '0')); if (w === 0 || w === 6) n++; } return n; };
export const num = v => String(Math.round((Number(v) || 0) * 100) / 100).replace('-', '−');
export const sgn = v => (v > 0 ? '+' : '') + num(v);
export const ymTxt = ym => +ym.slice(0, 4) + '년 ' + +ym.slice(5, 7) + '월';
export const dTxt = d => +d.slice(5, 7) + '/' + +d.slice(8, 10) + '(' + '일월화수목금토'[wdOf(d)] + ')';
export const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const active = (p, ym) => !!p && p.from <= ym && !(p.end && p.end < ym);
// 사람 한 분의 달별 흐름: 시작 달 ~ to. E = 그분 기록(지운 것 포함해도 됨), r = { ym: { id: 쉰 날 } }
export function flow(id, p, r, E, to) {
  const out = {}; if (!p || !/^\d{4}-\d{2}$/.test(p.from || '')) return out;
  let day = c100(p.d0), h = c100(p.h0);
  const mine = E.filter(e => e.p === id && !e.x);
  for (let ym = p.from; ym <= to; ym = shiftYm(ym, 1)) {
    const L = mine.filter(e => e.d.slice(0, 7) === ym).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
    const sum = (k, ok) => L.filter(e => e.k === k && !!e.ok === ok).reduce((s, e) => s + c100(e.v), 0);
    const rv = r && r[ym] ? r[ym][id] : null, we = weekends(ym), has = rv != null && isFinite(rv);
    const ot = sum('ot', true), use = sum('use', true), all = h + ot, k = Math.floor(all / (H8 * 100)), hOut = all - k * H8 * 100, diff = has ? we * 100 - c100(rv) : 0;
    const end = day + diff + k * 100 - use;
    out[ym] = { ym, carry: day / 100, we, rest: has ? Number(rv) : null, diff: diff / 100, hIn: h / 100, ot: ot / 100, sum: all / 100, k, hOut: hOut / 100, gen: diff / 100 + k, use: use / 100, out: end / 100, wOt: sum('ot', false) / 100, wUse: sum('use', false) / 100, list: L };
    day = end; h = hOut;
  }
  return out;
}
// 저장: 인터넷이 끊겨 있으면 6초 뒤 넘어감 (기기에 두었다가 연결되면 올라감)
export const settled = pr => Promise.race([Promise.resolve(pr).then(() => 'ok'), new Promise(r => setTimeout(() => r('wait'), 6000))]);
export const errTxt = e => (e && e.code === 'permission-denied' ? '저장 권한이 없어요. 소장님 확인이 끝난 기록은 소장님만 고칠 수 있어요.' : '저장 못 했어요: ' + (e && (e.code || e.message) || e));

export const CSS =
  '.mo-seg8{display:grid;grid-template-columns:repeat(8,1fr);gap:4px;margin:6px 0}.mo-seg8 i{height:14px;border-radius:4px;background:#E6EBF3;overflow:hidden;position:relative}.mo-seg8 i u{position:absolute;left:0;top:0;bottom:0;background:#C79A3B}' +
  '.mo-pbg{position:fixed;inset:0;z-index:90;background:rgba(14,30,54,.45);display:flex;align-items:center;justify-content:center;padding:16px;font-family:"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#111827}' +
  '.mo-pop{width:100%;max-width:400px;max-height:92vh;overflow:auto;background:#fff;border-radius:20px;padding:20px 18px 18px;box-shadow:0 12px 40px rgba(0,0,0,.25);box-sizing:border-box}.mo-pop *{box-sizing:border-box}' +
  '.mo-pop h3{margin:0 0 4px;font-size:20px}.mo-pop .sub{margin:0 0 12px;font-size:14px;color:#4B5563;line-height:1.5}.mo-pop label.f{display:block;font-size:13.5px;font-weight:700;color:#4B5563;margin:12px 0 0}' +
  '.mo-pop input,.mo-pop select{display:block;width:100%;min-width:0;min-height:48px;border:1.5px solid #D5DBE5;border-radius:12px;background:#fff;padding:6px 12px;font:700 17px "Noto Sans KR","Malgun Gothic",sans-serif;color:#111827;margin-top:5px}.mo-pop input:focus{outline:2px solid #1D3A6E;outline-offset:0}' +
  '.mo-chips{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:6px}.mo-chips.p{grid-template-columns:repeat(auto-fit,minmax(96px,1fr))}.mo-chips button{min-height:46px;border:1.5px solid #D5DBE5;background:#fff;border-radius:12px;font:700 15px "Noto Sans KR","Malgun Gothic",sans-serif;color:#111827;cursor:pointer;padding:0 2px}.mo-chips button[aria-pressed="true"]{background:#10233F;border-color:#10233F;color:#fff}' +
  '.mo-un{position:relative}.mo-un span{position:absolute;right:14px;top:50%;transform:translateY(-50%);font-weight:700;color:#4B5563}.mo-un input{padding-right:56px}' +
  '.mo-pv{min-height:44px;margin:14px 0 0;border-radius:12px;background:#F2F5FA;padding:11px 13px;font-size:14.5px;line-height:1.5}.mo-pv.hit{background:#E8F5EC;color:#14532D;font-weight:700}.mo-er{color:#B23A48;font-weight:700;font-size:14px;margin:10px 0 0;min-height:20px}' +
  '.mo-row{display:flex;gap:8px;margin-top:10px}.mo-row button{flex:1;min-height:52px;border:0;border-radius:14px;font:800 16px "Noto Sans KR","Malgun Gothic",sans-serif;cursor:pointer;background:#F2F5FA;color:#111827}.mo-row button.mo-go{flex:1.6;background:#1D3A6E;color:#fff}.mo-row button:disabled{opacity:.5}' +
  '.mo-del{display:block;width:100%;min-height:44px;margin-top:10px;border:1.5px solid #E9B8BD;border-radius:12px;background:#fff;color:#B23A48;font:700 14.5px "Noto Sans KR","Malgun Gothic",sans-serif;cursor:pointer}' +
  '.mo-step{display:grid;grid-template-columns:60px 1fr 60px;gap:8px;margin-top:8px}.mo-step button{border:1.5px solid #D5DBE5;border-radius:14px;background:#fff;font-size:26px;font-weight:700;cursor:pointer;color:#10233F}.mo-step input{margin:0;text-align:center;font-size:26px;min-height:60px}' +
  '.mo-toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:99;background:#10233F;color:#fff;border-radius:12px;padding:12px 18px;font:700 15px "Noto Sans KR","Malgun Gothic",sans-serif;width:max-content;max-width:90vw}' +
  '@media (max-width:560px){.mo-pbg{align-items:flex-end;padding:0}.mo-pop{max-width:none;border-radius:20px 20px 0 0;padding-bottom:calc(18px + env(safe-area-inset-bottom))}}';
export function css() { if (document.getElementById('mo-css')) return; const s = document.createElement('style'); s.id = 'mo-css'; s.textContent = CSS; document.head.appendChild(s); }
export const seg8 = h => '<div class="mo-seg8" role="img" aria-label="8시간 중 ' + num(h) + '시간">' + Array.from({ length: H8 }, (_, i) => '<i>' + (h > i ? '<u style="width:' + Math.round(Math.min(1, h - i) * 100) + '%"></u>' : '') + '</i>').join('') + '</div>';
export function toast(m) { css(); let t = document.querySelector('.mo-toast'); if (!t) { t = document.createElement('div'); t.className = 'mo-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = m; clearTimeout(toast.h); toast.h = setTimeout(() => t.remove(), 3500); }
// 작은 창: 화면을 다시 그려도(자료 실시간) 적던 글자가 안 날아가게 body 에 따로 둠
export function popup(inner, label) {
  css(); closePop(); const bg = document.createElement('div'); bg.className = 'mo-pbg'; bg.innerHTML = '<div class="mo-pop" role="dialog" aria-modal="true" aria-label="' + esc(label) + '">' + inner + '</div>';
  const box = bg.firstChild, was = document.activeElement; bg._back = was;
  let down = null; bg.addEventListener('pointerdown', e => { down = e.target; });
  bg.addEventListener('click', e => { if ((e.target === bg && down === bg && !bg._typed) || (e.target.closest && e.target.closest('[data-x]'))) { if (!bg._busy) closePop(); } });
  bg.addEventListener('input', () => { bg._typed = true; });   // 적는 중엔 바깥을 잘못 눌러도 안 닫힘
  document.body.appendChild(bg); const f = box.querySelector('button,input,select'); if (f && matchMedia('(hover:hover)').matches) f.focus(); return { bg, box, $: q => box.querySelector(q) };
}
export function closePop() { const b = document.querySelector('.mo-pbg'); if (!b) return; b.remove(); if (b._back && b._back.isConnected) b._back.focus(); }
document.addEventListener('keydown', e => { const b = e.key === 'Escape' && document.querySelector('.mo-pbg'); if (b && !b._busy) closePop(); });
window.addEventListener('hashchange', closePop);
// OT · 대휴 적는 창
//   o = { S, me: { label, uid }, k, p 사람 id, ppl: { id: 사람 }, cur: 고칠 기록, today, entries(), rest(), calc: 남은 시간까지 아는 계정인지, done() }
export function openEntry(o) {
  const k = o.cur ? o.cur.k : o.k, isOt = k === 'ot', boss = o.me.label === '소장', ids = Object.keys(o.ppl), cur = o.cur;
  let pid = cur ? cur.p : o.p || (ids.length === 1 ? ids[0] : '');
  const chips = isOt ? [1, 1.5, 2, 2.5, 3, 4, 6, 8] : [0.5, 1, 2, 3], un = isOt ? '시간' : '일';
  const P = popup('<h3>' + (isOt ? 'OT' : '대휴 쓴 날') + (cur ? ' 고치기' : ' 적기') + '</h3><p class="sub">' + (pid ? esc(o.ppl[pid].nm) + ' ' + esc(o.ppl[pid].job) : '누구 것인지 먼저 골라 주세요') + '</p>' +
    (pid ? '' : '<div class="mo-chips p">' + ids.map(i => '<button type="button" data-pid="' + esc(i) + '" aria-pressed="false">' + esc(o.ppl[i].nm) + '</button>').join('') + '</div>') +
    '<label class="f">날짜<input type="date" id="mo-d" max="' + (isOt ? o.today : '') + '" value="' + esc(cur ? cur.d : o.d || o.today) + '"></label>' +
    '<label class="f" for="mo-v">' + (isOt ? '몇 시간 했나요?' : '며칠 썼나요?') + '</label><div class="mo-chips">' + chips.map(v => '<button type="button" data-v="' + v + '">' + v + un + '</button>').join('') + '</div>' +
    '<div class="mo-un"><input id="mo-v" inputmode="decimal" autocomplete="off" placeholder="직접 적기" value="' + (cur ? cur.v : '') + '"><span>' + un + '</span></div>' +
    '<label class="f">' + (isOt ? '무슨 일로 했나요?' : '메모 (안 적어도 돼요)') + '<input id="mo-m" maxlength="60" autocomplete="off" placeholder="' + (isOt ? '예: 단체 퇴실 정비 지원' : '') + '" value="' + esc(cur ? cur.memo : '') + '"></label>' +
    '<div class="mo-pv" aria-live="polite"></div><p class="mo-er" role="alert"></p><div class="mo-row"><button type="button" data-x="1">닫기</button><button type="button" class="mo-go">' + (cur && boss && !cur.ok ? '저장하고 확인' : '저장') + '</button></div>' +
    (cur ? '<button type="button" class="mo-del">이 기록 지우기</button>' : ''), isOt ? 'OT 적기' : '대휴 적기');
  const read = () => ({ d: P.$('#mo-d').value, v: Math.round(Number(String(P.$('#mo-v').value).replace(/[\s시간일h]/g, '').replace(',', '.')) * 100) / 100, memo: P.$('#mo-m').value.trim().slice(0, 60) });
  const pv = () => {
    const f = read(), el = P.$('.mo-pv'), p = o.ppl[pid]; let t = isOt ? '국공휴일 출근은 수당으로 정산되니 여기 적지 않아요.' : '종일 쉬었으면 1일, 반나절이면 0.5일이에요.', hit = false;
    P.box.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.v) === f.v)));
    if (p && f.v > 0 && f.d) {
      const same = o.entries().filter(e => e.p === pid && e.k === k && e.d === f.d && !e.x && !(cur && e.id === cur.id));
      if (same.length) t = '⚠ ' + dTxt(f.d) + '에 이미 ' + same.map(e => num(e.v) + un).join(', ') + ' 기록이 있어요. 또 적으면 더해져요.';
      else if (o.calc && f.d.slice(0, 7) >= p.from) {
        const ym = f.d.slice(0, 7), E0 = o.entries().filter(e => !(cur && e.id === cur.id)), E1 = E0.concat([{ id: '_', p: pid, k, d: f.d, v: f.v, ok: true }]);
        const a = flow(pid, p, o.rest(), E0, ym)[ym], b = flow(pid, p, o.rest(), E1, ym)[ym], w = boss ? '' : ' (소장님 확인 뒤)';
        if (isOt) { hit = b.k > a.k; t = hit ? '8시간이 모여 대휴 ' + (b.k - a.k) + '일이 생겨요' + w + '. 남는 시간은 ' + num(b.hOut) + '시간이에요.' : '모인 시간이 ' + num(a.hOut) + '시간에서 ' + num(b.hOut) + '시간이 돼요' + w + '. ' + num(H8 - b.hOut) + '시간 더 모이면 대휴 1일이에요.'; }
        else t = '남은 대휴가 ' + num(a.out) + '일에서 ' + num(b.out) + '일이 돼요' + w + '.' + (b.out < 0 ? ' 미리 당겨 쓰는 대휴예요.' : '');
      } else t = '저장하면 소장님이 확인한 뒤 반영돼요.';
    }
    el.textContent = t; el.classList.toggle('hit', hit);
  };
  const err = m => { P.$('.mo-er').textContent = m; };
  const busy = on => { P.bg._busy = on; P.box.querySelectorAll('button').forEach(b => { b.disabled = on; }); };
  const write = async (x, msg) => {
    busy(true); err('');
    try { const r = await settled(o.S.set('mgrot_e/' + x.id, x.data)); closePop(); toast(r === 'wait' ? '인터넷이 느려요. 연결되면 저절로 올라가요.' : msg); if (o.done) o.done(x); }
    catch (e) { busy(false); err(errTxt(e)); }
  };
  P.box.addEventListener('input', () => { err(''); pv(); });
  P.box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pid) { pid = b.dataset.pid; P.bg._typed = true; P.box.querySelectorAll('[data-pid]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); pv(); }
    else if (b.dataset.v) { P.$('#mo-v').value = b.dataset.v; P.bg._typed = true; pv(); }
    else if (b.classList.contains('mo-del')) {
      if (!b._sure) { b._sure = true; b.textContent = '한 번 더 누르면 지워져요'; return; }
      const { id, pending, ...c } = cur; void pending; write({ id, data: Object.assign(c, { x: true, ed: o.me.label, uid: o.me.uid, at: o.S.SERVER_TIME }) }, '지웠어요');
    } else if (b.classList.contains('mo-go')) {
      const f = read(), p = o.ppl[pid];
      if (!p) return err('누구 것인지 골라 주세요.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(f.d)) return err('날짜를 골라 주세요.');
      if (isOt && f.d > o.today) return err('아직 안 온 날은 적을 수 없어요.');
      if (f.d.slice(0, 7) < p.from) return err(ymTxt(p.from) + '부터 적을 수 있어요. 그 전 것은 시작 숫자에 들어 있어요.');
      if (p.end && f.d.slice(0, 7) > p.end) return err(ymTxt(p.end) + '까지만 적을 수 있어요.');
      if (!(f.v > 0)) return err(isOt ? '몇 시간 했는지 적어 주세요. (예: 1.5)' : '며칠 썼는지 적어 주세요. (예: 1)');
      if (f.v > (isOt ? 24 : 31)) return err('숫자가 너무 커요. 다시 봐 주세요.');
      if (isOt && !f.memo) return err('무슨 일로 했는지 짧게 적어 주세요.');
      const ok = boss || false, id = cur ? cur.id : f.d + '_' + Math.random().toString(36).slice(2, 10);
      const data = { p: pid, k, d: f.d, v: f.v, memo: f.memo, role: p.job, by: cur ? cur.by : o.me.label, uid: o.me.uid, at: o.S.SERVER_TIME, ok, okBy: ok ? o.me.label : '', ed: cur ? o.me.label : '', x: false };
      write({ id, data }, p.nm + ' ' + dTxt(f.d) + (isOt ? ' OT ' : ' 대휴 ') + num(f.v) + un + (ok ? ' 저장했어요' : ' 저장했어요. 소장님 확인을 기다려요'));
    }
  });
  pv(); return P;
}
