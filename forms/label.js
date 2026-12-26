// 🏷 앵글 라벨 (2026-12-26 소장님) — 창고 라벨(A4 세로 한 장에 8개, 93×62mm, 잘라서 코팅) · 품명 라벨(A4 한 장에 꽉 차게)
//   form_set/label_store = { rows: [{ h 창고명, n 자재명, u 사용처, s 규격, c 창고분류 }], at, by } · form_set/label_big = { rows: [{ n 품명, s 작은 글 }], at, by }
//   매수 q 는 그때그때 고르는 것이라 저장하지 않음. 적고 인쇄는 누구나, 저장은 소장 · 부소장
import * as DB from '../../rm/app/store.js';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MAXR = 200, MAXQ = 20;
const st = (h, c, L) => L.map(([n, u]) => ({ h, n, u: u === undefined ? '객실' : u, s: '', c }));
let per = 1;   // 품명 라벨 한 장에 1개 | 2개
export const LABEL = {
  label_store: { F: [['h', '창고명'], ['n', '자재명'], ['u', '사용처'], ['s', '규격'], ['c', '창고분류']], land: () => false, q0: () => 1,
    def: () => [...st('지하 4층 창고', '소모품', [['비누'], ['커피'], ['유니폼', '룸메이드']]), ...st('전자제품 창고', '저장품', [['TV 브라켓'], ['TV 리모컨'], ['43인치 TV'], ['32인치 TV'], ['커튼'], ['선풍기'], ['제습기'], ['발판']])] },
  label_big: { F: [['n', '품명'], ['s', '작은 글 (없으면 비움)']], land: () => per === 1, q0: i => i ? 0 : 1,
    def: () => [['샴푸', '(그로운 알케미스트)'], ['바디', '(그로운 알케미스트)'], ['컨디셔너', '(그로운 알케미스트)'], ['바디로션', '(그로운 알케미스트)'], ['TV'], ['TV 브라켓'], ['유니폼'], ['식기류'], ['생수카트'], ['폐기카트'], ['사용가능 냉장고'], ['AS대기']].map(([n, s]) => ({ n, s: s || '' })) }
};
const data = {}, dirty = {};
export async function labelRows(k) {   // 고치던 것이 있으면 그대로 둠
  if (data[k]) return; let d = null;
  try { d = await DB.get('form_set/' + k); } finally { if (!data[k]) { const L = d && d.rows ? d.rows : LABEL[k].def(); data[k] = L.map((r, i) => Object.assign({}, r, { q: LABEL[k].q0(i) })); } }
}
const list = k => data[k].flatMap(r => Array(r.q).fill(r));
export const labelCount = k => list(k).length;

// ---------- 그리기
const EM = '<svg class="em" viewBox="0 0 270 110" aria-hidden="true"><path d="M0 110A135 92 0 0 1 270 110Z" fill="#fff"/><g transform="translate(135 52) scale(.1)" fill="#B3C8D7"><path d="M-157-259A303 303 0 0 0-157 259ZM157-259A303 303 0 0 1 157 259ZM-145-276-125-280V280L-145 276ZM145-276 125-280V280L145 276ZM-63-298Q0-306 63-298V98L0 45-63 98ZM-63 150 0 95 63 150V298Q0 306-63 298Z"/></g></svg>';
const box = b => `<div class="lbl">${EM}<div class="in">${b}</div></div>`, RS = '<div class="rs">HANWHA RESORTS</div>';
const small = r => box(RS + `<table><colgroup><col style="width:21mm"><col></colgroup><tr class="h"><th colspan="2"><span>${esc(r.h)}</span></th></tr>${[['n', '자재명'], ['u', '사용처'], ['s', '규격'], ['c', '창고분류']].map(([f, t]) => `<tr${f === 'n' ? ' class="m"' : ''}><th>${t}</th><td><span>${esc(r[f])}</span></td></tr>`).join('')}</table>`);
const big = r => box(RS + `<div class="bg"><span>${esc(r.n)}</span>${r.s ? `<small>${esc(r.s)}</small>` : ''}</div>`);
export function labelHtml(k) {
  const L = list(k), n = k === 'label_store' ? 8 : per, cls = k === 'label_store' ? 'v lb8' : per === 1 ? 'h lb1' : 'v lb1 two'; let h = '';
  for (let i = 0; i < L.length; i += n) { const x = L.slice(i, i + n); h += `<div class="pg ${cls}">${x.map(k === 'label_store' ? small : big).join('')}${n === 2 && x.length === 1 ? '<div style="flex:1"></div>' : ''}</div>`; }
  return h || '<div class="file">인쇄할 라벨이 없어요. 위에서 매수를 골라 주세요.</div>';
}
// 글자 크기 자동: 창고 라벨은 칸보다 긴 글만 줄이고, 품명 라벨은 칸에 꽉 차게 키움. 두 낱말이 넘는 긴 품명은 두 줄이 더 크면 두 줄로
export function labelFit(root) {
  root.querySelectorAll('.lb8 span').forEach(s => { const c = s.parentNode, w = c.clientWidth * .94; s.style.fontSize = ''; const x = s.offsetWidth; if (x > w) s.style.fontSize = parseFloat(getComputedStyle(s).fontSize) * w / x + 'px'; });
  root.querySelectorAll('.lb1 .bg').forEach(b => {
    const s = b.querySelector('span'), t = b.querySelector('small'), W = b.clientWidth * .9, H = b.clientHeight * (t ? .74 : .84), raw = s.textContent.replace(/\s*\n\s*/g, ' ');
    if (!raw.trim()) return;
    const size = x => { s.textContent = x; s.style.fontSize = '100px'; return Math.min(100 * W / s.offsetWidth, 100 * H / s.offsetHeight, b.clientHeight * .62); };
    const sp = [...raw.matchAll(/ /g)].map(m => m.index), mid = sp.sort((a, c) => Math.abs(a - raw.length / 2) - Math.abs(c - raw.length / 2))[0], two = mid === undefined ? raw : raw.slice(0, mid) + '\n' + raw.slice(mid + 1);
    const a = size(raw), c = two === raw ? 0 : size(two), best = c > a * 1.15 ? [two, c] : [raw, a]; s.textContent = best[0]; s.style.fontSize = best[1] + 'px';
    if (t) { t.style.fontSize = '100px'; t.style.fontSize = Math.min(100 * W / t.offsetWidth, b.clientHeight * .13) + 'px'; }
  });
}

// ---------- 고치기
export function labelEdit(k, el, role, paint) {
  if (!el) return;
  const { F } = LABEL[k], R = data[k], c = 'c' + F.length;
  const sum = () => { const n = labelCount(k), m = k === 'label_store' ? 8 : per; el.querySelector('p').textContent = n ? `인쇄할 라벨 ${n}개 · A4 ${Math.ceil(n / m)}장` : '인쇄할 라벨이 없어요'; const s = el.querySelector('[data-l=save]'); if (s) s.disabled = !dirty[k]; };
  const draw = () => {
    const y = el.querySelector('.rows') ? el.querySelector('.rows').scrollTop : 0;
    el.innerHTML = `<div class="rows"><div class="lr t ${c}">${F.map(x => `<span>${x[1]}</span>`).join('')}<span>매수</span><span></span></div>` +
      R.map((r, i) => `<div class="lr ${c}" data-i="${i}">${F.map(([f, t]) => `<input type="text" data-f="${f}" list="dl_${f}" maxlength="30" value="${esc(r[f])}" placeholder="${t}" aria-label="${i + 1}번 ${t}" autocomplete="off">`).join('')}<select data-f="q" aria-label="${i + 1}번 매수">${Array.from({ length: MAXQ + 1 }, (_, q) => `<option value="${q}"${q === r.q ? ' selected' : ''}>${q}장</option>`).join('')}</select><button type="button" data-l="cut" aria-label="${i + 1}번 빼기">×</button></div>`).join('') + '</div>' +
      F.filter(x => k === 'label_store').map(([f]) => `<datalist id="dl_${f}">${[...new Set(R.map(r => r[f]).filter(Boolean))].map(v => `<option value="${esc(v)}">`).join('')}</datalist>`).join('') +
      `<div class="hd2"><p></p>${k === 'label_big' ? `<label>한 장에 <select data-per><option value="1"${per === 1 ? ' selected' : ''}>1개</option><option value="2"${per === 2 ? ' selected' : ''}>2개</option></select></label>` : ''}<button type="button" class="sub" data-l="none">모두 0장</button><button type="button" class="sub" data-l="one">모두 1장</button><button type="button" class="sub" data-l="add">＋ 라벨 넣기</button>${role.boss ? '<button type="button" class="sub" data-l="save">목록 저장</button>' : ''}</div>`;
    el.querySelector('.rows').scrollTop = y; sum();
  };
  let tm = 0; const later = () => { sum(); clearTimeout(tm); tm = setTimeout(() => { if (el.isConnected) paint(); }, 200); }, now = () => { sum(); if (el.isConnected) paint(); };
  el.oninput = e => {
    if (e.target.dataset.per !== undefined) { per = +e.target.value; return now(); }
    const f = e.target.dataset.f, i = e.target.closest('[data-i]'); if (!f || !i) return; const r = R[+i.dataset.i];
    if (f === 'q') r.q = +e.target.value; else { r[f] = e.target.value; dirty[k] = true; }
    later();
  };
  el.onclick = async e => {
    const b = e.target.closest('[data-l]'); if (!b) return; const a = b.dataset.l;
    if (a === 'none' || a === 'one') { R.forEach(r => { r.q = a === 'one' ? 1 : 0; }); draw(); return now(); }
    if (a === 'cut') { R.splice(+b.closest('[data-i]').dataset.i, 1); dirty[k] = true; draw(); return now(); }
    if (a === 'add') {
      if (R.length >= MAXR) return UI.toast('라벨은 ' + MAXR + '개까지 넣을 수 있어요.', { bad: true });
      const last = R[R.length - 1] || {}; R.push(Object.fromEntries(F.map(([f]) => [f, k === 'label_store' && 'huc'.includes(f) ? last[f] || '' : '']).concat([['q', 1]])));   // 창고명 · 사용처 · 분류는 윗줄 이어받기
      dirty[k] = true; draw(); const x = el.querySelector('.rows'); x.scrollTop = x.scrollHeight; x.lastElementChild.querySelector('[data-f=n]').focus(); return now();
    }
    b.disabled = true; dirty[k] = false;
    try { await DB.set('form_set/' + k, { rows: R.map(r => Object.fromEntries(F.map(([f]) => [f, String(r[f] || '').trim()]))), at: DB.SERVER_TIME, by: role.label }); UI.toast('저장했어요'); }
    catch (x) { dirty[k] = true; UI.toast(/permission/.test(String(x && (x.code || x.message))) ? '아직 저장이 막혀 있어요. 저장 규칙을 게시한 뒤 다시 해 주세요.' : '저장하지 못했어요. 인터넷 연결을 확인해 주세요.', { bad: true }); }
    if (el.isConnected) sum();
  };
  draw();
}
