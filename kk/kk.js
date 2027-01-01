// hub/kk/kk.js — 💬 카톡 신고 정리창 (2026-12-30, 소장님 「메이드는 카톡 그대로, 오더테이커만 편하게」)
// 정비보고서 「카톡 신고」 단추 → 늘 맨 위에 뜨는 작은 창. 카톡에서 사진 · 글을 복사하고 창을 누르면 담김 → 사진은 쉬프트로그에 끌어다 놓고 문장은 복사
// · 쉬프트로그는 사진 붙여넣기를 안 받고 파일만 받음. 크롬 화면의 사진(<img>)을 엣지로 끌면 파일로 들어감 (12/30 소장님 PC 확인)
// · 사진 · 글은 이 PC(indexedDB kakao_tidy)에만 보관. 문장을 다듬을 때만 글 한 건을 AI 로 보냄(kkai.js, 사진 X). 규칙 변경 없음. 클립보드는 이 창을 누를 때만 봄
import { polish } from './kkai.js?v=2026.12.30-5';
const CSS_TXT = `:root{--navy:#10233F;--brand:#1D3A6E;--ink:#111827;--mut:#4B5563;--line:#DCE2EA;--bg:#F4F6F9;--ok:#1E8E3E;--red:#B23A48;color-scheme:only light}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--bg);color:var(--ink);font:15px/1.45 "Malgun Gothic","Noto Sans KR","Apple SD Gothic Neo",sans-serif}
button,textarea{font:inherit;color:inherit}
button{cursor:pointer}
button:focus-visible,textarea:focus-visible{outline:3px solid #7FA3E0;outline-offset:1px}
#app{display:flex;flex-direction:column;height:100vh;max-width:520px;margin:0 auto}
.top{background:var(--navy);color:#fff;padding:9px 12px;display:flex;align-items:center;gap:8px}
.top b{flex:1;font-size:16px}
.top button{border:1px solid rgba(255,255,255,.5);background:transparent;color:#fff;border-radius:8px;padding:6px 10px;font-size:13px;font-weight:700;white-space:nowrap}
.msg{padding:8px 12px;font-size:13.5px;font-weight:700;background:#E8EEF8;color:var(--brand);display:flex;align-items:center;gap:8px}
.msg span{flex:1}
.msg.ok{background:#E8F5EC;color:#17692E}.msg.warn{background:#FDEDEF;color:var(--red)}
.msg button{border:0;border-radius:8px;background:var(--brand);color:#fff;font-weight:700;padding:6px 10px;white-space:nowrap}
.list{flex:1;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:10px}
.card{background:#fff;border:1.5px solid var(--line);border-radius:14px;padding:11px;display:flex;flex-direction:column;gap:9px;flex-shrink:0}
.card.on{border-color:var(--brand);box-shadow:0 0 0 2px rgba(29,58,110,.18)}
.hd{display:flex;align-items:center;gap:8px}
.hd b{font-size:21px}.hd b.no{font-size:16px;color:var(--red)}
.hd i{font-style:normal;font-size:12px;font-weight:700;border-radius:99px;padding:2px 9px;background:#EEF1F5;color:var(--mut)}
.hd em{margin-left:auto;font-style:normal;font-size:12px;font-weight:700;color:var(--brand)}
.hd s{margin-left:auto;text-decoration:none;font-size:12px;color:var(--mut)}
.hd button{border:0;background:none;color:var(--mut);font-size:13px;text-decoration:underline;padding:4px;margin-left:auto}
.hd em+button,.hd s+button{margin-left:0}
.pics{display:flex;gap:8px;flex-wrap:wrap}
.pic{position:relative}
.pic img{display:block;height:150px;max-width:230px;object-fit:cover;border-radius:10px;border:2px solid var(--line);cursor:grab}
.pic.d img{border-color:var(--ok)}
.pic u{position:absolute;left:6px;bottom:6px;text-decoration:none;font-size:12px;font-weight:700;border-radius:6px;padding:2px 7px;background:rgba(16,35,63,.85);color:#fff;pointer-events:none}
.pic.d u{background:var(--ok)}
.pic button{position:absolute;right:5px;top:5px;width:26px;height:26px;border:0;border-radius:50%;background:rgba(0,0,0,.65);color:#fff;font-weight:700;line-height:1}
.nop{border:1.5px dashed #C3CCD8;border-radius:10px;padding:10px;font-size:13px;color:var(--mut)}
textarea{width:100%;min-height:56px;border:1.5px solid var(--line);border-radius:10px;padding:8px 10px;background:#FFF9DB;font-weight:700;resize:vertical}
.bt{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.bt button{min-height:44px;border-radius:10px;border:0;font-weight:700;background:var(--brand);color:#fff}
.bt .cp.d{background:#fff;color:var(--ok);border:1.5px solid var(--ok)}
.bt .dn{background:var(--ok)}
.more{align-self:flex-start;border:1.5px solid var(--line);background:#fff;border-radius:8px;padding:5px 10px;font-size:13px;font-weight:700}
.empty{padding:18px 14px;background:#fff;border:1.5px dashed #C3CCD8;border-radius:14px}
.empty h2{margin:0 0 8px;font-size:17px}.empty ol{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px}
.big{width:100%;min-height:50px;margin-top:14px;border:0;border-radius:12px;background:var(--brand);color:#fff;font-weight:700;font-size:16px}
.src{font-size:12.5px;color:var(--mut)}.src em{font-style:normal;font-weight:700;color:var(--brand);margin-left:6px;white-space:nowrap}
.ft span{flex:1}.ft button{border:0;background:none;color:var(--brand);font-size:12px;font-weight:700;text-decoration:underline;padding:2px}
.ft{display:flex;gap:8px;padding:7px 12px;font-size:12px;color:var(--mut);border-top:1px solid var(--line);background:#fff}
`;
let W = null, cards = [], cur = null, seq = 0, msg = null, last = '', ready = false, held = '', undo = null, reading = false, down = false, later = false;
const app = document.createElement('div'); app.id = 'app';
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hm = t => new Date(t || Date.now()).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Seoul' });
const find = id => cards.find(c => c.id === Number(id));

// ---------- 글 다듬기
const isRoom = n => { const f = Math.floor(n / 100), u = n % 100; return f >= 4 && f <= 31 && u >= 1 && u <= 17; };
function roomOf(t) { const re = /(^|[^\d:.,/-])(\d{3,4})(?![\d:.,/-]*\d)/g; let m; while ((m = re.exec(t))) if (isRoom(+m[2])) return m[2]; return ''; }
function linesOf(t) {   // 카톡에서 여러 줄을 복사하면 앞에 붙는 [이름] [오전 10:20] 과 「사진」 줄을 뺌
  return String(t).replace(/\r/g, '').split('\n').map(s => s.replace(/^\[[^\]]{1,30}\]\s*\[(오전|오후)\s*\d{1,2}:\d{2}\]\s*/, '').trim())
    .filter(s => s && !/^(사진|동영상|이모티콘)(\s*\d+장)?$/.test(s) && !/^-{3,}/.test(s));
}
function split(t) { const out = []; linesOf(t).forEach(s => { const r = roomOf(s), l = out[out.length - 1]; if (!l || (r && l.room && r !== l.room)) out.push({ room: r, text: s }); else { l.text += '\n' + s; if (!l.room) l.room = r; } }); return out; }
const SUP = /(스프레드|이불피|요피|베[개게]피|배[개게]피|수건|타[월올]|생수|휴지|시트|가운|린넨|슬리퍼|칫솔|포크|스푼|숟가락|젓가락|나이프|가위|컵|잔|접시|그릇|옷걸이|비누|샴푸|린스|쓰레기봉투|이불|요|베개|담요)/, SMELL = /(냄새|악취|담배|쉰내)/, BROKEN = /(파손|고장|떨어|깨|막힘|막혔|누수|안\s?[돼되나]|벌어|탈락|찢|교체|수리|걸이\s*(없|빠))/;
const QTY = '(?:\\d+|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\\s*(?:개|장|단|병|매|롤|세트|묶음|벌|켤레|통)', ASK = /(부탁|주세요|주십|바랍니다|요청|필요|보내|갖다|가져다|해\s?주)/;
// 비품: 아는 품목이거나 「몇 개 부탁」 꼴이고, 고장 · 냄새 얘기가 아닐 때
const kindOf = t => (SMELL.test(t) ? '악취' : !BROKEN.test(t) && ((SUP.test(t) && (ASK.test(t) || new RegExp(QTY).test(t) || !/(없|있)/.test(t))) || (ASK.test(t) && new RegExp(QTY).test(t))) ? '비품' : t ? '시설' : '');
// 수량을 안 적은 품목의 기본 수량 (12/30 소장님: 폐타올 = 적정수량 20장)
const BASE_QTY = [[/^폐\s?(타[월올]|수건)$/, '적정수량 (20장)']];
/** 「티포크한개. 부탁합니다. 그리고 폐타올이. 부탁드립니다」 → 「티포크 한개, 폐타올 적정수량 (20장)」 */
function items(b) {
  return b.replace(/(좀|더|꼭|빨리)?\s*(부탁\s?(드려요|드립니다|드릴게요|드리겠습니다|합니다|해요|드려|요)?|(갖다|가져다|보내)?\s?(주세요|주십시오|주시면\s?(감사하겠습니다|감사합니다|됩니다))|바랍니다|요청\s?(드립니다|드려요|합니다|해요)?|필요\s?(합니다|해요|해용)?|감사합니다|안녕하세요)/g, '\n')
    .replace(/그리고|또한|\s및\s/g, '\n').replace(new RegExp('(' + QTY + ')(?:\\s*(?:하고|이랑|랑|과|와))?\\s+(?!만|씩|정도)(?=[가-힣])', 'g'), '$1\n').split(/[\n,.\/;!~]+/).map(x => {
      x = x.replace(new RegExp('([^\\s\\d])(' + QTY + ')(만|씩|정도|요)?$'), '$1 $2').replace(/\s+/g, ' ').trim();
      const m = /^(.+)[이가은는도]$/.exec(x); if (m && new RegExp(SUP.source + '$').test(m[1])) x = m[1]; else x = x.replace(/[을를]$/, '');   // 「폐타올이」 → 「폐타올」 (「옷걸이」는 그대로)
      const q = BASE_QTY.find(k => k[0].test(x)); return q ? x + ' ' + q[1] : x;
    }).filter(x => x && !/^(좀|더|네|넵|요)$/.test(x));
}
function sentence(room, t) {
  let b = t; if (room) b = b.replace(new RegExp('(^|\\D)' + room + '\\s*호?(실)?(?!\\d)'), '$1 ');
  if (kindOf(b) === '비품') { const L = items(b); if (L.length) return (room ? room + '호 ' : '') + L.join(', ') + ' 요청 - 룸메이드'; }
  b = b.replace(/없(어요|네요|습니다|어용|다고\s?합니다)/g, '없음').replace(/있(어요|네요|습니다)/g, '있음').replace(/떨어[져졌]\s?(있음|어요|습니다|네요|요)/g, '떨어짐').replace(/깨[져졌]\s?(있음|어요|습니다|네요|요)/g, '깨짐')
    .replace(/고장\s?(났어요|났습니다|입니다|이에요|났네요|나있음)/g, '고장').replace(/막[혔혀]\s?(있음|어요|습니다|네요|요)/g, '막힘').replace(/안\s?(돼요|됩니다|되네요|되요)/g, '안 됨').replace(/심(해요|합니다|하네요)/g, '심함').replace(/부탁\s?(드려요|합니다|해요|드려용)/g, '부탁드립니다');
  b = b.replace(/\s+/g, ' ').replace(/^[\s,./:-]+|[\s,.~!ㅠㅜ]+$/g, '').trim();
  if (!b) return room ? room + '호 확인 부탁드립니다' : '확인 부탁드립니다';
  return (room ? room + '호 ' : '') + b + (/(부탁|주세요|바랍니다|해\s?주|드립니다|요청)/.test(b) ? '' : ' 확인 부탁드립니다');
}
export const tidy = t => split(t).map(x => sentence(x.room, x.text));   // 시험용

// ---------- 담기: 사진과 글이 다 찬 칸에는 저절로 더 안 담음 (다른 방 사진이 섞이지 않게)
function make(o) { const c = Object.assign({ id: ++seq, room: '', text: '', out: '', pics: [], copied: false, more: false, at: Date.now() }, o); cards.unshift(c); return c; }
// 규칙 문장을 먼저 보여 주고, AI 문장이 오면 바꿈 (그새 손으로 고쳤거나 복사했으면 그대로 둠)
let ST = null;
function fill(c, room, text) {
  c.room = room; c.text = text; const base = c.out = sentence(room, text); c.copied = false;
  if (!room) return; c.ai = 'busy';
  polish(ST, room, text).catch(e => { console.warn('카톡 신고 AI', e); return ''; }).then(s => { const t = app.querySelector('[data-out="' + c.id + '"]'); if (s && c.out === base && !c.copied && (!t || t.value === base)) { c.out = s; if (t) t.value = s; c.ai = 'ok'; } else c.ai = ''; draw(); });
}
function addText(t, force) {
  const L = split(t); if (!L.length) return;
  const o = find(cur), open = o && !o.text ? o : null;
  if (!force && !L.some(x => x.room) && !(open && t.length <= 200)) { held = t; say('호실이 없는 글이라 담지 않았어요.', 'warn', 'hold', '그래도 담기'); return; }
  held = '';
  if (L.length === 1) { const c = open || make({}); fill(c, L[0].room, L[0].text); cur = c.id; say((c.room ? c.room + '호 ' : '') + '글을 담았어요.' + (c.pics.length ? '' : ' 사진도 복사하고 이 창을 눌러 주세요.'), 'ok'); }
  else { L.slice().reverse().forEach(x => fill(make({}), x.room, x.text)); cur = null; say(L.length + '건으로 나눠 담았어요. 사진을 넣을 칸의 「사진 담기」를 눌러 주세요.', 'ok'); }
}
function addPic(url) {
  let c = find(cur); if (!c || (c.text && c.pics.length && !c.more)) c = make({});
  c.pics.push({ url, d: false }); c.more = false; cur = c.id;
  say((c.room ? c.room + '호에 ' : '') + '사진을 담았어요.' + (c.text ? '' : ' 글도 복사하고 이 창을 눌러 주세요.'), 'ok');
}
async function toJpg(blob) {
  const b = await createImageBitmap(blob), s = Math.min(1, 1600 / Math.max(b.width, b.height)), cv = document.createElement('canvas');
  cv.width = Math.round(b.width * s); cv.height = Math.round(b.height * s); const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(b, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', .86);
}
async function sigOf(blob) { const h = new Uint8Array(await crypto.subtle.digest('SHA-1', await blob.arrayBuffer())); return 'p' + [...h].join('.'); }

// ---------- 클립보드 (이 창을 누를 때만 봄)
async function take(blob, text, byHand) {
  if (blob) { const u = await toJpg(blob), k = 'p' + (await sigOf(await (await fetch(u)).blob())); if (k === last && !byHand) return; last = k; addPic(u); }
  else if (text && text.trim()) { const k = 't' + text.trim(); if (k === last && !byHand) return; last = k; addText(text); }
}
async function look(byHand) {
  if (reading || !W) return; reading = true; const was = seq + '|' + (msg && msg.t) + '|' + ready + '|' + cards.map(c => c.pics.length + c.out);
  try {
    const items = await W.navigator.clipboard.read(); ready = true; let img = null, txt = '';
    for (const it of items) { const t = it.types.find(x => /^image\//.test(x)); if (t && !img) img = await it.getType(t); if (it.types.includes('text/plain') && !txt) txt = await (await it.getType('text/plain')).text(); }
    if (img || txt.trim()) await take(img, txt);
    else { ready = true; say('저절로는 사진을 못 찾았어요. 이 창에서 Ctrl + V 를 눌러 봐 주세요. (받은 것: ' + (items.flatMap(x => x.types).join(', ') || '비어 있음') + ')', 'warn'); }
    if (byHand && !msg) say('준비됐어요. 카톡에서 복사한 뒤 이 창을 한 번 눌러 주세요.', 'ok');
  } catch (e) {
    if (e && e.name === 'NotAllowedError' && W.document.hasFocus()) { ready = false; say('복사한 것을 저절로 못 읽었어요. 이 창에서 Ctrl + V 를 눌러도 똑같이 담겨요.', 'warn'); }
    else say('복사한 것을 읽지 못했어요. 이 창에서 Ctrl + V 를 눌러 봐 주세요. (' + (e && e.name) + ')', 'warn');
  }
  reading = false; if (byHand || was !== seq + '|' + (msg && msg.t) + '|' + ready + '|' + cards.map(c => c.pics.length + c.out)) draw();   // 새로 담긴 것이 없으면 다시 그리지 않음
}
async function openable(b) { try { (await createImageBitmap(b)).close(); return true; } catch (e) { return false; } }
async function onPaste(e) {
  const D = e.clipboardData, files = [...(D.files || [])], t = D.getData('text/plain'), html = D.getData('text/html');
  if (e.target && e.target.tagName === 'TEXTAREA' && !files.length) return;
  e.preventDefault();
  const got = [...D.types].join(', ') + files.map(f => ' / ' + (f.type || '종류 없음') + ' ' + Math.round(f.size / 1024) + 'KB').join('');
  try {
    let img = null; for (const f of files) if (await openable(f)) { img = f; break; }   // 종류 표시가 없는 파일도 열어 봄
    if (!img) { const m = /<img[^>]+src=["'](data:image[^"']+)/i.exec(html); if (m) img = await (await fetch(m[1])).blob(); }
    if (img || t.trim()) await take(img, t, true);
    else say('사진이나 글을 찾지 못했어요. (받은 것: ' + (got || '비어 있음') + ')', 'warn');
  } catch (x) { say('담지 못했어요. (' + (x && x.name) + ' / 받은 것: ' + got + ')', 'warn'); }
  draw();
}

// ---------- 그리기
function say(t, k, act, label) { msg = { t, k: k || '', act, label }; }
function draw() {
  save(); count(); if (!W) return;
  const a = W.document.activeElement; if (a && a.tagName === 'TEXTAREA') { const c = find(a.dataset.out); if (c) c.out = a.value; }
  const top = (app.querySelector('.list') || {}).scrollTop || 0, edge = /Edg\//.test(navigator.userAgent);
  let h = '<div class="top"><b>카톡 신고 정리창' + (cards.length ? ' ' + cards.length + '건' : '') + '</b>' + '<button data-a="close">창 지우기</button>' + '</div>';
  if (edge) h += '<div class="msg warn"><span>엣지로 열렸어요. 정비보고서를 크롬으로 열어야 쉬프트로그에 사진이 끌려요.</span></div>';
  if (msg) h += '<div class="msg ' + msg.k + '" role="status"><span>' + esc(msg.t) + '</span>' + (msg.act ? '<button data-a="' + msg.act + '">' + msg.label + '</button>' : '') + '</div>';
  h += '<div class="list">';
  if (!cards.length) h += '<div class="empty"><h2>이렇게 써요</h2><ol><li>카톡에서 사진이나 글을 <b>복사</b>해요.</li><li>이 창을 <b>한 번 눌러요</b>. 저절로 담겨요.</li><li>사진은 쉬프트로그 첨부 칸에 <b>끌어다 놓고</b>, 문장은 <b>복사해서 붙여요</b>.</li><li>쉬프트로그에 등록했으면 <b>「올렸음, 지우기」</b>를 눌러요.</li></ol>' + (ready ? '' : '<button class="big" data-a="start">시작하기</button><p style="margin:8px 0 0;font-size:13px;color:#4B5563">「클립보드 보기」를 물으면 <b>허용</b>을 눌러 주세요.</p>') + '</div>';
  cards.forEach(c => {
    const k = kindOf(c.text), on = c.id === cur && (!c.text || !c.pics.length || c.more);
    h += '<div class="card' + (on ? ' on' : '') + '" data-card="' + c.id + '"><div class="hd">' + (c.room ? '<b>' + c.room + '호</b>' : '<b class="no">호실 확인</b>') + (k ? '<i>' + k + '</i>' : '') + (on ? '<em>여기에 담는 중</em>' : '<s>' + hm(c.at) + '</s>') + '<button data-a="del" data-id="' + c.id + '">빼기</button></div>' +
      (c.pics.length ? '<div class="pics">' + c.pics.map((p, i) => '<div class="pic' + (p.d ? ' d' : '') + '"><img src="' + p.url + '" alt="신고 사진" draggable="true" data-id="' + c.id + '" data-i="' + i + '"><u>' + (p.d ? '끌었어요' : '잡고 끌기') + '</u><button data-a="rmp" data-id="' + c.id + '" data-i="' + i + '" aria-label="사진 빼기">✕</button></div>').join('') + '</div>' : '') +
      (on ? '' : '<button class="more" data-a="more" data-id="' + c.id + '">' + (c.pics.length ? '사진 한 장 더 담기' : '사진 담기') + '</button>') +
      (c.text ? '<div class="src">카톡 글: ' + esc(c.text.replace(/\s+/g, ' ')) + (c.ai === 'busy' ? '<em>AI가 다듬는 중…</em>' : '') + '</div>' : '') +
      '<textarea data-out="' + c.id + '" aria-label="쉬프트로그에 넣을 문장" placeholder="글을 복사해 오거나 여기에 직접 적어 주세요">' + esc(c.out) + '</textarea>' +
      '<div class="bt"><button class="cp' + (c.copied ? ' d' : '') + '" data-a="copy" data-id="' + c.id + '">' + (c.copied ? '복사됨' : '문장 복사') + '</button><button class="dn" data-a="done" data-id="' + c.id + '">올렸음, 지우기</button></div></div>';
  });
  h += '</div><div class="ft"><span>창을 지워도 안 올린 신고는 이 PC에 남아요.</span>' + (undo ? '<button data-a="undo">방금 지운 것 되돌리기</button>' : '') + '</div>';
  app.innerHTML = h; app.querySelector('.list').scrollTop = top;
}
async function copyOut(c) {
  if (ready) await look();   // 방금 카톡에서 복사해 온 것이 있으면 먼저 담고 (덮어써서 잃지 않게)
  const t = c.out.trim(); if (!t) { say('문장이 비어 있어요.', 'warn'); return; }
  try { await W.navigator.clipboard.writeText(t); } catch (e) { const x = app.querySelector('[data-out="' + c.id + '"]'); x.focus(); x.select(); if (!W.document.execCommand('copy')) { say('복사하지 못했어요. 문장을 끌어 고른 뒤 Ctrl + C 를 눌러 주세요.', 'warn'); return; } }
  last = 't' + t; c.copied = true; say('문장을 복사했어요. 쉬프트로그 내용 칸에 Ctrl + V 하세요.', 'ok');   // 내가 복사한 문장을 다시 담지 않게
}
async function act(a, id, i) {
  const c = find(id);
  if (a === 'start') { msg = null; await look(true); return; }
  if (a === 'hold') { const t = held; msg = null; addText(t, true); }
  if (a === 'copy') await copyOut(c);
  if (a === 'rmp') c.pics.splice(i, 1);
  if (a === 'more') { cur = c.id; c.more = true; say((c.room ? c.room + '호' : '이 칸') + '에 넣을 사진을 카톡에서 복사하고 이 창을 눌러 주세요.'); }
  if (a === 'done' || a === 'del') { undo = { c, at: cards.indexOf(c) }; cards = cards.filter(x => x !== c); if (cur === c.id) cur = null; msg = null; held = ''; }   // 처음 화면으로 (되돌리기는 맨 아래 작은 글씨)
  if (a === 'undo' && undo) { cards.splice(undo.at, 0, undo.c); undo = null; msg = null; }
  else if (a !== 'done' && a !== 'del') undo = null;
  if (a === 'close') { W.close(); return; }
  draw();
}

// ---------- 이 PC 에 보관 (새로고침하거나 창을 지워도 안 올린 신고가 남게). 서버로는 안 보냄
const dbP = new Promise((ok, no) => { const q = indexedDB.open('kakao_tidy', 1); q.onupgradeneeded = () => q.result.createObjectStore('k'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
dbP.catch(() => {});
let loaded = false, saveT = 0;
function save() { if (!loaded) return; clearTimeout(saveT); saveT = setTimeout(() => dbP.then(d => { d.transaction('k', 'readwrite').objectStore('k').put({ cards, seq }, 'all'); }).catch(e => console.warn('카톡 신고 보관', e)), 150); }
async function load() { try { const d = await dbP, v = await new Promise((ok, no) => { const q = d.transaction('k').objectStore('k').get('all'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); if (v && Array.isArray(v.cards)) { v.cards.forEach(c => { if (c.ai === 'busy') c.ai = ''; }); cards = v.cards.concat(cards); seq = Math.max(seq, v.seq || 0); } } catch (e) {} loaded = true; draw(); }

// ---------- 정비보고서 단추: 누르면 띄우고, 다시 누르면 지움
let btn = null, again = false; const WAS = 'kk_open';
const flag = v => { try { v ? sessionStorage.setItem(WAS, '1') : sessionStorage.removeItem(WAS); } catch (e) {} };
const was = () => { try { return !!sessionStorage.getItem(WAS); } catch (e) { return false; } };
function count() {
  if (!btn) return; const n = cards.length;
  btn.innerHTML = again ? '한 번 더 누르기' : '카톡 신고' + (n ? '<b class="kkn">' + n + '</b>' : '');
  btn.classList.toggle('on', !!W); btn.classList.toggle('ask', !W && (again || was())); btn.setAttribute('aria-pressed', String(!!W));
  btn.title = W ? '누르면 작은 창을 지워요' : was() ? '새로고침으로 창이 닫혔어요. 누르면 다시 떠요' : '누르면 쉬프트로그 위에 늘 떠 있는 작은 창이 떠요';
}
async function open() {
  try { const st = await navigator.permissions.query({ name: 'clipboard-read' }); if (st.state === 'prompt') { await navigator.clipboard.read().catch(() => {}); } ready = st.state === 'granted'; } catch (e) {}
  let w = null;
  try { w = 'documentPictureInPicture' in window ? await documentPictureInPicture.requestWindow({ width: 400, height: 640 }) : window.open('', 'kk_window', 'popup,width=400,height=640'); }
  catch (e) { console.warn('카톡 신고 창', e); }
  if (!w) { again = true; count(); return; }   // 허용을 누르느라 시간이 지나면 크롬이 창을 안 띄워 줌
  again = false; W = w; const D = w.document; D.documentElement.lang = 'ko'; D.title = '카톡 신고';
  D.head.innerHTML = '<style>' + CSS_TXT + '</style>'; D.body.replaceChildren(app); wire(w); flag(true);
  if (ready && !msg) say('카톡에서 사진이나 글을 복사하고 이 창을 눌러 주세요.');
  w.addEventListener('pagehide', () => { if (W !== w) return; document.adoptNode(app); W = null;   // 닫힌 창에 두면 단추 연결이 끊어져서 본 창으로 옮겨 둠
    down = later = false; if (!leaving) flag(false); count(); }); draw();
}
let leaving = false; window.addEventListener('pagehide', () => { leaving = true; if (W) W.close(); });
function wire(w) { // 사진을 잡거나 단추를 누르는 중에는 기다렸다가 봄 (다시 그려져 끌기나 누르기가 풀리지 않게)
  w.addEventListener('focus', () => { if (ready) setTimeout(() => { if (down) later = true; else look(); }, 200); });
  w.document.addEventListener('pointerdown', () => { down = true; }, true);
  const up = () => { down = false; if (later) { later = false; setTimeout(() => look(), 80); } };
  w.document.addEventListener('pointerup', up, true); w.document.addEventListener('dragend', up, true);
  w.document.addEventListener('paste', onPaste); w.document.addEventListener('dragover', e => e.preventDefault()); w.document.addEventListener('drop', e => e.preventDefault()); }
app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b.dataset.id, Number(b.dataset.i)); });
app.addEventListener('input', e => { const c = find(e.target.dataset.out); if (!c) return; c.out = e.target.value; save(); const r = roomOf(c.out); if (c.copied || r !== c.room) { c.copied = false; if (r) c.room = r; const h = app.querySelector('[data-card="' + c.id + '"]'); const b = h.querySelector('.hd b'); if (c.room) { b.textContent = c.room + '호'; b.className = ''; } const k = h.querySelector('.cp'); k.textContent = '문장 복사'; k.classList.remove('d'); } if (!c.text) c.text = c.out; });
app.addEventListener('dragend', e => { const im = e.target; if (im.tagName !== 'IMG') return; const c = find(im.dataset.id); if (c && e.dataTransfer.dropEffect !== 'none') { c.pics[+im.dataset.i].d = true; draw(); } });
/** 정비보고서 머리줄 단추에 붙이기 */
export function setupKK(b, store) {
  btn = b; ST = store; count(); load();
  b.addEventListener('click', () => { if (W) W.close(); else open(); });
  return { busy: () => cards.length > 0 && !!W };   // 담긴 신고가 있는 창이 떠 있으면 저절로 새로고침하지 않음
}
