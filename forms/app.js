// 🗂 문서 양식 (2026-12-26 소장님) — 자주 출력하는 서류 모음. 하우스키퍼 공용 계정도 보고 출력, 파일 넣기 · 지우기는 소장 · 부소장
//   form_docs/{id} = { t 이름, cat 묶음, rep 대신하는 기본 양식, fn 파일 이름, mt 종류, sz 크기, n 조각 수, at, by } · form_docs/{id}/p/{0~} = { d: base64 조각 }
//   form_set/{출근부} = { names: [이름], at, by } 출근부에 미리 찍을 명단 (실명은 여기에만 — 코드에 쓰지 말 것) · form_set/{label_…} = { rows, at, by } 앵글 라벨 내용 (label.js)
//   기본 양식은 소장님 원본(경위서 양식.docx · 2026년 수기 출근부 양식.xlsx · 외주 룸메이드 수기 출근부.xlsx)을 그대로 옮김
//   양식 칸에 화면에서 적은 글자는 저장하지 않음 (개인 정보 — 그 자리에서 인쇄만)
import * as DB from '../../rm/app/store.js';
import { LABEL, labelHtml, labelRows, labelEdit, labelCount, labelFit } from './label.js?v=1';
import { nDays, wdOf } from '../handatt.js?v=2026.12.26-1';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ROLES = [   // misched/app.js 와 같은 계정
  { label: '하우스키퍼', email: 'unieshaeundae+hk@gmail.com', uid: 'nBL2QYezEmRNRmBRMXN6LNPJO2s2' },
  { label: '소장', email: 'unieshaeundae+admin@gmail.com', uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', boss: true },
  { label: '부소장', email: 'unieshaeundae+sub@gmail.com', uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2', boss: true }
];
const roleOf = u => (!u || u.anon) ? null : ROLES.find(r => r.uid === u.uid || r.email === u.email) || null;
const CATS = ['사유서 · 보고', '출근부', '점검표', '그 밖의 서류', '앵글 라벨'], ORDER = [0, 1, 2, 4, 3];   // 번호는 저장된 cat 이라 뒤에만 더하고, 보이는 차례는 ORDER
const BASE = [
  { k: 'gyeongwi', cat: 0, t: '경위서', s: 'A4 세로 1장' },
  { k: 'simal', cat: 0, t: '시말서', s: 'A4 세로 1장' },
  { k: 'att_sauna', cat: 1, t: '사우나 출근부', s: '년도 · 월 고르기', part: 'sauna', h: '사우나 파트', n: 8 },
  { k: 'att_mihwa_m', cat: 1, t: '미화 출근부 (남)', s: '년도 · 월 고르기', part: 'mihwa', h: '미화 · 남', n: 7 },
  { k: 'att_mihwa_f', cat: 1, t: '미화 출근부 (여)', s: '년도 · 월 고르기', part: 'mihwa', h: '미화 · 여', n: 6 },
  { k: 'att_day', cat: 1, t: '외주 일용직 출근부', s: '년도 · 월 · 업체 고르기', part: '', n: 10 },
  { k: 'att_sup', cat: 1, t: '정비보조 일용직 출근부', s: '초록색 · 년도 · 월 · 업체 고르기', part: '', n: 10, h: '정비보조 ', th: 'sup' },   // 2027-01-01 소장님: 룸메이드(남색)와 색으로 구별
  { k: 'chk_p1', cat: 2, t: '여 사우나 일일 체크리스트', s: '온도 · 업무 · 시설 하자', chk: 'p1' },
  { k: 'chk_p3', cat: 2, t: '남 사우나 일일 체크리스트', s: '온도 · 업무 · 시설 하자', chk: 'p3' },
  { k: 'chk_p2', cat: 2, t: '사우나(남,여) 점검 체크리스트', s: '점검 문항 1차 · 2차', chk: 'p2' },
  { k: 'linen', cat: 2, t: '룸메이드 린넨 재고조사표', s: 'A4 한 장에 4개 · 4등분으로 잘라서', blank: 1 },
  { k: 'label_store', cat: 4, t: '창고 라벨', s: 'A4 한 장에 8개 · 잘라서 코팅', label: 1 },
  { k: 'label_big', cat: 4, t: '품명 라벨', s: 'A4 한 장에 꽉 차게', label: 1 }
];
const MAX = 8 * 1024 * 1024, CHUNK = 900000;   // Firestore 문서 하나 1MB 한도 → 글자 90만 자씩
let role = null, files = [], filesErr = false, cur = null, ready = Promise.resolve(), seq = 0;
const kst = () => new Date(Date.now() + 9 * 3600e3).toISOString();
const nextYm = () => { const t = kst(), d = new Date(Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1 + (+t.slice(8, 10) >= 20 ? 1 : 0), 1)); return d.toISOString().slice(0, 7); };   // 20일부터는 다음 달 것을 먼저
const att = { ym: nextYm(), pages: 1, names: true, co: { att_day: '그루 인사이트', att_sup: '유아이티' } };
const phone = matchMedia('(pointer:coarse)').matches;

// ---------- 종이 그리기
const ED = ' contenteditable="plaintext-only" spellcheck="false"', TD = `<td${ED}></td>`;
const h4 = (n, t) => `<h4><i>${n}</i>${t}</h4>`, bx = n => `<div class="bx">${'<i></i>'.repeat(n)}<div${ED}></div></div>`;   // n = 쓰는 줄 수 (줄은 진짜 선 — 바탕 그림으로 그리면 인쇄에서 빠짐)
const COL = '<colgroup><col style="width:20mm"><col><col style="width:26mm"><col></colgroup>';
const statement = (t, w) => `<div class="pg v gw"><div class="hd"><div><div class="eb">Statement of Circumstances</div><h3>${t}</h3></div><div class="no">문서번호 <span${ED}>______________</span></div></div>` +
  h4(1, '작성자 정보') + `<table class="t">${COL}<tr><th>소속</th>${TD}<th class="r">직위</th>${TD}</tr><tr><th>성명</th>${TD}<th class="r">연락처</th>${TD}</tr><tr><th>작성일자</th><td colspan="3"${ED}></td></tr></table>` +
  h4(2, '사건 개요') + `<table class="t">${COL}<tr><th>발생일시</th>${TD}<th class="r">발생장소</th>${TD}</tr><tr><th>관련자</th><td colspan="3"${ED}></td></tr><tr><th>사건유형</th><td colspan="3">${['안전사고', '규정위반', '시설/장비', '대인관계'].map(x => `<span class="ck" data-ck><i>☐</i> ${x}</span>`).join('')}<span class="ck" data-ck style="margin-right:1mm"><i>☐</i> 기타</span>(<span${ED}>&emsp;&emsp;&emsp;&emsp;&emsp;</span>)</td></tr></table>` +
  h4(3, '경위 내용<small>육하원칙에 따라 상세히 기술</small>') + bx(6) + h4(4, '원인 분석') + bx(2) + h4(5, '조치 사항 및 처리 결과') + bx(2) + h4(6, '재발 방지 대책') + bx(2) + h4(7, '첨부 자료') + bx(1) +
  `<div class="p1">위 내용은 사실과 다름이 없음을 확인하며, 이에 ${w}를 제출합니다.<span${ED}>20        년        월        일</span></div>` +
  `<div class="sg">${['작성자', '확인자'].map(x => `<div>${x}<p><span${ED}>성명</span><span>(인)</span></p></div>`).join('')}</div>` +
  '<div class="ps">※ 본 문서는 사실에 근거하여 작성되어야 하며, 허위 작성 시 별도의 책임이 따를 수 있습니다.</div></div>';
// 룸메이드 린넨 재고조사표 (12/26 소장님): A4 를 4등분해 잘라 쓰는 쪽지. 룸메이드가 자기 카트의 린넨을 세어 적고 카트 위에 올려 둠 → 이름 칸을 크게
const LINEN = ['시트', '스프레드', '이불피', '요피', '베개피', '수건', '발매트'];
const linen = () => '<div class="pg v ln">' + `<section><div class="eb">Linen Inventory</div><h3>룸메이드 린넨 재고조사표</h3><div class="who"><div class="f"><p>층</p></div><div class="w"><span>작성자</span></div><div><span>날짜</span><p>월</p><p>일</p></div></div><table><colgroup><col style="width:28mm"><col><col style="width:21mm"></colgroup><thead><tr><th>품목</th><th>수량</th><th>비고</th></tr></thead><tbody>${LINEN.map(x => `<tr><th>${x}</th><td></td><td></td></tr>`).join('')}</tbody></table></section>`.repeat(4) + '</div>';
const PAPER = { gyeongwi: () => statement('경위서', '경위서'), simal: () => statement('시말서', '시말서'), linen };   // 12/26 소장님: 시말서는 제목만 바꿈 (제출 문구의 서류 이름도 같이)
const WD = '일월화수목금토', D31 = Array.from({ length: 31 }, (_, i) => i + 1);
function attPaper(f, names) {
  const nd = nDays(att.ym), Y = +att.ym.slice(0, 4), M = +att.ym.slice(5), day = !f.part, PER = day ? 10 : Math.min(10, Math.max(f.n, names.length)), pages = Math.max(day ? att.pages : 1, Math.ceil(names.length / PER));
  const wd = d => wdOf(att.ym, d), cls = d => d > nd ? 'x' : wd(d) === 0 ? 'su' : wd(d) === 6 ? 'sa' : '';
  const cell = D31.map(d => `<td class="${cls(d)}"></td>`).join(''), h1 = D31.map(d => `<th class="${cls(d)}">${d > nd ? '' : d}</th>`).join(''), h2 = D31.map(d => `<th class="${cls(d)}">${d > nd ? '' : WD[wd(d)]}</th>`).join('');
  const H = day ? 14 : Math.min(7.6, 172 / (2 + 3 * PER)), cols = day ? '<col style="width:13mm"><col style="width:22mm">' : '<col style="width:8mm"><col style="width:17mm"><col style="width:10mm">';
  const title = `${Y}년 ${M}월 ` + (day ? (f.h || '') + '일용직 출근부' : '출근부') + (day ? (att.co[f.k] ? ' (' + esc(att.co[f.k]) + ')' : '') : ' (' + f.h + ')');
  let h = '';
  for (let p = 0; p < pages; p++) {
    let rows = '';
    for (let i = 0; i < PER; i++) {
      const n = p * PER + i;
      rows += day ? `<tr><td class="f no">${n + 1}</td><td class="n"${ED}>${esc(names[n])}</td>${cell}</tr>`
        : `<tr class="a"><td rowspan="3" class="f no">${n + 1}</td><td rowspan="3" class="n"${ED}>${esc(names[n])}</td><td class="k">출근</td>${cell}</tr><tr><td class="k">퇴근</td>${cell}</tr><tr><td class="k">서명</td>${cell}</tr>`;
    }
    h += `<div class="pg h at${day ? ' day' : ''}${f.th ? ' ' + f.th : ''}" style="--h:${H.toFixed(2)}mm"><div class="hd"><h3>${title}</h3><img src="../night/unies.png" alt="unies"></div><table><colgroup>${cols}${'<col>'.repeat(31)}</colgroup><thead><tr><th rowspan="2" class="f">${day ? '순번' : 'NO'}</th><th rowspan="2">성명</th>${day ? '' : '<th rowspan="2">구분</th>'}${h1}</tr><tr>${h2}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  return h;
}
// 이름: 저장해 둔 명단 → 없으면 사우나는 그 달 근무 편성 명단 (미화는 남 · 여가 나뉘어 있지 않아 빈칸) → 못 읽으면 빈칸
async function schedNames(f) { const d = await DB.get('misched/' + f.part + '_' + att.ym) || await DB.get('misched/' + f.part + '_' + kst().slice(0, 7)); return ((d && d.rows) || []).map(r => r.name).filter(Boolean); }
async function attNames(f) {
  if (!att.names) return [];
  try { const s = await DB.get('form_set/' + f.k); if (s) return s.names || []; } catch (e) { /* 저장 규칙 게시 전 */ }
  try { return f.part === 'sauna' ? await schedNames(f) : []; } catch (e) { return []; }
}
async function nameDlg(f) {
  const d = $('dlg'), L = await attNames(Object.assign({}, f));
  d.innerHTML = `<form method="dialog"><h2>${esc(f.t)} 명단</h2><label>한 줄에 한 분씩<textarea id="nT">${esc(L.join('\n'))}</textarea></label>${f.part ? '<button class="sm" type="button" id="nS">근무 편성에서 불러오기</button>' : ''}
    <p class="err" id="nErr" hidden></p><div class="bt"><button class="no" value="x">취소</button><button class="pri" type="button" id="nOk">저장</button></div></form>`;
  const err = m => { $('nErr').textContent = m; $('nErr').hidden = false; };
  if (f.part) $('nS').onclick = async () => { try { const x = await schedNames(f); if (x.length) $('nT').value = x.join('\n'); else err('이 달 근무 편성에 명단이 없어요.'); } catch (e) { err('명단을 불러오지 못했어요.'); } };
  $('nOk').onclick = async () => {
    const names = $('nT').value.split(/[\n,]/).map(x => x.trim().slice(0, 20)).filter(Boolean).slice(0, 60); $('nOk').disabled = true;
    try { await DB.set('form_set/' + f.k, { names, at: DB.SERVER_TIME, by: role.label }); att.names = true; d.close(); show(f.k); UI.toast('저장했어요'); }
    catch (e) { $('nOk').disabled = false; err(noRule(e) || '저장하지 못했어요. 인터넷 연결을 확인해 주세요.'); }
  };
  d.showModal();
}
const noRule = e => /permission/.test(String(e && (e.code || e.message))) ? '아직 저장이 막혀 있어요. 저장 규칙을 게시한 뒤 다시 해 주세요.' : '';

// ---------- 넣어 둔 파일
const cache = {};
async function blobOf(f) {
  if (cache[f.k]) return cache[f.k];
  const L = await Promise.all(Array.from({ length: f.n }, (_, i) => DB.get('form_docs/' + f.k + '/p/' + i)));
  if (L.some(x => !x)) throw new Error('조각 없음');
  const s = atob(L.map(x => x.d).join('')), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  const b = new Blob([u], { type: f.mt }); return (cache[f.k] = { url: URL.createObjectURL(b) });
}
const kindOf = f => f.mt === 'application/pdf' ? 'pdf' : /^image\/(jpeg|png|webp)$/.test(f.mt) ? 'img' : 'etc';
const save = (f, url) => { const a = document.createElement('a'); a.href = url; a.download = f.fn; document.body.appendChild(a); a.click(); a.remove(); };
const all = () => { const rep = files.map(f => f.rep).filter(Boolean); return BASE.filter(b => !rep.includes(b.k)).concat(files); };
async function loadFiles() {
  try {
    const L = await DB.getQuery('form_docs', []); filesErr = false;
    files = L.map(x => Object.assign({ k: x.id, up: true }, x.data)).sort((a, b) => a.t.localeCompare(b.t, 'ko'));
    files.forEach(f => { f.s = ({ pdf: 'PDF', img: '사진' }[kindOf(f)] || (f.fn.split('.').pop() || '').toUpperCase() + ' 파일') + ' · ' + f.by + ' 등록'; });
  } catch (e) { files = []; filesErr = true; }
}

// ---------- 화면
const goWord = f => f.up && kindOf(f) === 'etc' ? '내려받기' : '인쇄';
function drawList() {
  const L = all();
  $('list').innerHTML = ORDER.map(i => { const c = CATS[i], x = L.filter(f => f.cat === i); return x.length ? `<h2>${c}</h2>` + x.map(f => `<div class="it${cur && cur.k === f.k ? ' on' : ''}"><button class="nm" data-k="${f.k}"${cur && cur.k === f.k ? ' aria-current="true"' : ''}><b>${esc(f.t)}</b><small>${esc(f.s)}</small></button><button class="go" data-p="${f.k}" aria-label="${esc(f.t)} ${goWord(f)}">${goWord(f)}</button></div>`).join('') : ''; }).join('') +
    (filesErr ? '<p class="note">등록한 파일을 불러오지 못했어요. 기본 양식은 그대로 쓸 수 있어요.</p>' : '') +
    (role.boss ? '<button class="add" id="add">＋ 쓰던 양식 파일 넣기</button>' : '');
}
function drawBar() {
  const f = cur;
  $('bar').innerHTML = `<h2>${esc(f.t)}</h2>` + (f.up && role.boss ? '<button class="sub del" data-b="del">지우기</button>' : '') +
    `<button class="pri" data-b="go">${goWord(f)}</button>` +
    ('part' in f ? `<div class="opt"><label>년도 <select id="yy">${Array.from({ length: 10 }, (_, i) => +kst().slice(0, 4) - 1 + i).map(y => `<option value="${y}"${y === +att.ym.slice(0, 4) ? ' selected' : ''}>${y}년</option>`).join('')}</select></label><label>월 <select id="mm">${D31.slice(0, 12).map(m => `<option value="${m}"${m === +att.ym.slice(5) ? ' selected' : ''}>${m}월</option>`).join('')}</select></label>` +
      (f.part ? '' : `<label>업체 <input type="text" id="co" maxlength="20" value="${esc(att.co[f.k])}" style="width:150px"></label><label>장수 <select id="pn">${[1, 2, 3, 4, 5].map(n => `<option${n === att.pages ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`) +
      `<label><input type="checkbox" id="nm"${att.names ? ' checked' : ''}>이름 넣기</label>` + (role.boss ? '<button class="sub" data-b="names" style="min-height:42px">명단 고치기</button>' : '') + '</div>' : '') +
    (f.label ? '<div class="opt lb" id="lb"></div>' : '') +
    (PAPER[f.k] && !f.blank ? '<div class="opt note" style="margin:0">빈 채로 인쇄해도 되고, 칸을 눌러 적은 뒤 인쇄해도 돼요. 적은 글은 저장되지 않아요.</div>' : '');
}
function fit() { const w = $('paper').clientWidth; document.querySelectorAll('.pg').forEach(p => { p.style.zoom = Math.min(1, w / ((p.classList.contains('h') ? 297 : 210) * 96 / 25.4)); }); }
const pageSize = o => { $('pgsize').textContent = `@page{size:A4 ${o};margin:0}`; };
function show(k) {
  const f = all().find(x => x.k === k) || all()[0], my = ++seq; cur = f;
  drawList(); drawBar(); return (ready = render(f, my));
}
const frame = src => new Promise(res => { const i = document.createElement('iframe'); i.title = cur.t; i.onload = () => res(i); i.src = src; $('paper').replaceChildren(i); });
async function paint(f) { pageSize(LABEL[f.k].land() ? 'landscape' : 'portrait'); $('paper').innerHTML = labelHtml(f.k); try { await document.fonts.ready; } catch (e) { /* 글꼴 없이 */ } fit(); labelFit($('paper')); return true; }
async function render(f, my) {   // 다 그려지면 true (그 사이 다른 양식을 누르면 false)
  const P = $('paper');
  if (f.chk) { await frame('../misched/checklist.html?only=' + f.chk); return my === seq; }
  if (PAPER[f.k]) { pageSize('portrait'); P.innerHTML = PAPER[f.k](); fit(); return true; }
  if (f.label) { try { await labelRows(f.k); } catch (e) { /* 못 읽으면 처음 목록 */ } if (my !== seq) return false; labelEdit(f.k, $('lb'), role, () => paint(f)); return paint(f); }
  if ('part' in f) { const n = await attNames(f); if (my !== seq) return false; pageSize('landscape'); P.innerHTML = attPaper(f, n); fit(); return true; }
  P.innerHTML = '<div class="file">불러오는 중…</div>';
  try {
    const b = await blobOf(f), kd = kindOf(f); if (my !== seq) return false;
    if (kd === 'pdf' && !phone) { await frame(b.url); return my === seq; }
    if (kd === 'img') {
      const im = new Image(); im.src = b.url; im.alt = f.t; await im.decode(); if (my !== seq) return false;
      const h = im.width > im.height; pageSize(h ? 'landscape' : 'portrait');
      const d = document.createElement('div'); d.className = 'pg im ' + (h ? 'h' : 'v'); d.appendChild(im); P.replaceChildren(d); fit(); return true;
    }
    P.innerHTML = `<div class="file"><b>${esc(f.fn)}</b><p class="note">${kd === 'pdf' ? '「인쇄」를 누르면 PDF가 열려요. 열린 화면에서 인쇄하세요.' : '「내려받기」를 누른 뒤 한글 · 엑셀 같은 프로그램에서 열어 인쇄하세요.'}</p></div>`; return true;
  } catch (e) { if (my === seq) P.innerHTML = '<div class="file">파일을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.</div>'; return false; }
}
async function go() {
  const f = cur, t0 = document.title; if (!(await ready) || cur !== f) return;
  if (f.label && !labelCount(f.k)) return UI.toast('인쇄할 라벨의 매수를 골라 주세요.', { bad: true });
  if (f.up && kindOf(f) === 'etc') return save(f, cache[f.k].url);
  if (f.up && kindOf(f) === 'pdf' && phone) { if (!window.open(cache[f.k].url, '_blank')) save(f, cache[f.k].url); return; }
  const i = $('paper').querySelector('iframe');
  if (f.chk) return i.contentDocument.querySelector('.bar button[data-p="' + f.chk + '"]').click();   // 파일 이름 · 한 장만 고르기는 체크리스트 화면이 함
  if (i) { try { i.contentWindow.focus(); i.contentWindow.print(); } catch (e) { window.open(i.src, '_blank'); } return; }
  try { await document.fonts.ready; } catch (e) { /* 글꼴 없이 */ }
  document.title = ('part' in f ? att.ym.replace('-', '년 ') + '월 ' : '') + f.t;   // PDF로 저장할 때 파일 이름
  addEventListener('afterprint', () => { document.title = t0; }, { once: true });
  window.print();
}

// ---------- 파일 넣기 (소장 · 부소장)
const readB64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(b); });
async function shrink(file) {   // 사진은 A4 300dpi 크기까지만
  const im = await createImageBitmap(file), k = Math.min(1, 3508 / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
}
function addDlg() {
  const d = $('dlg');
  d.innerHTML = `<form method="dialog"><h2>쓰던 양식 파일 넣기</h2><label>파일<input type="file" id="fFile" accept=".pdf,.hwp,.hwpx,.xls,.xlsx,.doc,.docx,image/jpeg,image/png,image/webp"></label>
    <p class="note" style="margin:-4px 0 12px">PDF와 사진은 앱에서 바로 인쇄돼요. 한글 · 엑셀 · 워드는 내려받아 인쇄해요. 8MB까지.</p>
    <label>이름<input id="fName" maxlength="40" autocomplete="off"></label>
    <label>어디에 넣을까요<select id="fTo"><optgroup label="새 양식으로">${ORDER.map(i => `<option value="c${i}"${i === 3 ? ' selected' : ''}>${CATS[i]}</option>`).join('')}</optgroup><optgroup label="기본 양식 대신">${BASE.filter(b => !b.label).map(b => `<option value="${b.k}">${b.t}</option>`).join('')}</optgroup></select></label>
    <p class="err" id="fErr" hidden></p><div class="bt"><button class="no" value="x">취소</button><button class="pri" type="button" id="fOk">넣기</button></div></form>`;
  $('fFile').onchange = e => { const f = e.target.files[0]; if (f && !$('fName').value) $('fName').value = f.name.replace(/\.[^.]+$/, '').slice(0, 40); };
  $('fOk').onclick = addSave; d.showModal();
}
async function addSave() {
  const err = m => { $('fErr').textContent = m; $('fErr').hidden = false; }, file = $('fFile').files[0], t = $('fName').value.trim(), to = $('fTo').value;
  if (!file) return err('파일을 골라 주세요.'); if (!t) return err('이름을 적어 주세요.');
  const b = $('fOk'); b.disabled = true; b.textContent = '넣는 중…'; $('fErr').hidden = true;
  const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), done = [];
  try {
    let bl = file, mt = file.type || 'application/octet-stream', fn = file.name.slice(-100);
    if (/^image\//.test(mt)) { bl = await shrink(file); mt = 'image/jpeg'; fn = fn.replace(/\.[^.]+$/, '') + '.jpg'; }
    if (/\.pdf$/i.test(fn)) mt = 'application/pdf';
    if (bl.size > MAX) { b.disabled = false; b.textContent = '넣기'; return err('파일이 8MB보다 커요. 더 작은 파일로 넣어 주세요.'); }
    const s = await readB64(bl), n = Math.ceil(s.length / CHUNK), base = BASE.find(x => x.k === to);
    if (!n) { b.disabled = false; b.textContent = '넣기'; return err('빈 파일이에요. 다른 파일을 골라 주세요.'); }
    for (let i = 0; i < n; i++) { await DB.set('form_docs/' + id + '/p/' + i, { d: s.slice(i * CHUNK, (i + 1) * CHUNK) }); done.push(i); }
    await DB.set('form_docs/' + id, { t, cat: base ? base.cat : +to.slice(1), rep: base ? base.k : '', fn, mt, sz: bl.size, n, at: DB.SERVER_TIME, by: role.label });
    $('dlg').close(); await loadFiles(); show(id); UI.toast('넣었어요');
  } catch (e) {
    done.forEach(i => DB.del('form_docs/' + id + '/p/' + i).catch(() => {}));
    b.disabled = false; b.textContent = '넣기'; err(noRule(e) || '넣지 못했어요. 파일과 인터넷 연결을 확인해 주세요.');
  }
}
async function delFile(f) {
  if (!(await UI.ask('「' + f.t + '」 파일을 지울까요?\n지우면 되돌릴 수 없어요.' + (f.rep ? ' 앱의 기본 양식이 다시 보여요.' : '')))) return;
  try { await DB.del('form_docs/' + f.k); for (let i = 0; i < f.n; i++) await DB.del('form_docs/' + f.k + '/p/' + i); } catch (e) { UI.toast('지우지 못했어요. 다시 해 주세요.', { bad: true }); }
  await loadFiles(); show(f.rep || 'gyeongwi');
}

// ---------- 누르기
$('list').addEventListener('click', async e => {
  if (e.target.closest('#add')) return addDlg();
  const n = e.target.closest('[data-k]'), p = e.target.closest('[data-p]');
  if (n) { show(n.dataset.k); if (innerWidth < 900) $('view').scrollIntoView({ behavior: 'smooth' }); }
  if (p) { if (!cur || cur.k !== p.dataset.p) show(p.dataset.p); go(); }
});
$('bar').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) ({ go, del: () => delFile(cur), names: () => nameDlg(cur) })[b.dataset.b](); });
$('bar').addEventListener('change', e => {
  if (cur.label) return;   // 라벨 칸은 label.js 가 받음
  if (e.target.id === 'yy' || e.target.id === 'mm') att.ym = $('yy').value + '-' + $('mm').value.padStart(2, '0');
  if (e.target.id === 'co') att.co[cur.k] = e.target.value.trim();
  if (e.target.id === 'pn') att.pages = +e.target.value; if (e.target.id === 'nm') att.names = e.target.checked;
  ready = render(cur, ++seq);
});
$('paper').addEventListener('click', e => { const c = e.target.closest('[data-ck] i, [data-ck]'); if (!c) return; const i = c.matches('i') ? c : c.querySelector('i'); i.textContent = i.textContent === '☐' ? '☑' : '☐'; });
addEventListener('resize', fit);

// ---------- 로그인
const lg = { who: 0, err: '', busy: false };
function drawLogin() {
  $('app').hidden = true; $('out').hidden = true; $('login').hidden = false;
  $('login').innerHTML = `<form class="login"><h2>로그인</h2><div class="seg">${ROLES.map((r, i) => `<button type="button" data-w="${i}" class="${i === lg.who ? 'on' : ''}">${r.label}</button>`).join('')}</div><input type="password" id="pw" autocomplete="current-password" placeholder="비밀번호" aria-label="비밀번호">${lg.err ? `<p class="err">${lg.err}</p>` : ''}<button class="pri" style="width:100%"${lg.busy ? ' disabled' : ''}>${lg.busy ? '확인 중…' : '들어가기'}</button></form>`;
}
$('login').addEventListener('click', e => { const w = e.target.closest('[data-w]'); if (w) { lg.who = +w.dataset.w; drawLogin(); } });
$('login').addEventListener('submit', async e => {
  e.preventDefault(); const pw = $('pw').value; if (!pw) { lg.err = '비밀번호를 적어 주세요.'; return drawLogin(); }
  lg.busy = true; lg.err = ''; drawLogin();
  try { await DB.signInEmail(ROLES[lg.who].email, pw); lg.busy = false; } catch (x) { lg.busy = false; lg.err = /network|offline/i.test(String(x && (x.code || x.message))) ? '인터넷 연결을 확인해 주세요.' : '비밀번호가 맞지 않아요.'; drawLogin(); }
});
$('out').onclick = async () => { await DB.signOut(); location.reload(); };
DB.onUser(async u => {
  role = roleOf(u); if (!role) return drawLogin();
  $('login').hidden = true; $('app').hidden = false; $('out').hidden = false;
  show(cur ? cur.k : 'gyeongwi'); await loadFiles(); const k = cur.k; if (all().some(f => f.k === k)) drawList(); else show((files.find(f => f.rep === k) || {}).k);
});
