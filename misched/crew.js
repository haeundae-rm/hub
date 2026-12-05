// hub/misched/crew.js — 👥 미화 · 사우나 근무자 입장 (12/5 소장님: 계정 없이 「사업장 공통 4자리」 하나)
// 휴대폰은 이름 없는 손님 로그인(익명) → misched_crew/{uid} = { code, at } 를 만들며 4자리를 냄.
// Firestore 규칙(v35)이 misched_secret/code 와 같을 때만 만들게 해 줌 → 4자리를 바꾸면 모두 다시 넣어야 함.
// 근무자가 할 수 있는 것: 미화 · 사우나 스케줄 · 캐셔 휴무 읽기 · 쓰기 (다른 자료는 규칙으로 막힘)
import * as DB from '../../rm/app/store.js';

export const CREW = { label: '근무자', crew: true };
const uidNow = () => new Promise(res => { let done = false; DB.onUser(u => { if (!done && u) { done = true; res(u.uid); } }); });

// 이 휴대폰이 이미 들어온 근무자인지 (지금 4자리와 같은지까지)
export async function isCrew(u) {
  if (!u || !u.anon) return false;
  try { const c = await DB.get('misched_crew/' + u.uid); return !!(c && c.code); } catch (e) { return false; }   // 4자리가 바뀌면 규칙이 읽기를 막음 → false
}
// 4자리로 들어가기 → true / '틀림' / '인터넷' / '관리자'(이 기기는 관리자 계정으로 들어와 있음 — 익명으로 바꾸지 않음)
export async function join(code) {
  code = String(code || '').replace(/\D/g, '');
  if (!/^\d{4}$/.test(code)) return '틀림';
  // 12/5: 이미 관리자 계정(소장 · 부소장 · 하우스키퍼 등)으로 들어와 있는 기기면 익명으로 바꾸지 않음
  //   (같은 사이트라 로그인이 하나뿐 → 익명으로 들어가면 같은 기기의 허브 관리자 로그인이 풀리고 허브가 permission-denied)
  const cur = await new Promise(res => { let done = false; DB.onUser(u => { if (!done) { done = true; res(u); } }); });
  if (cur && !cur.anon) return '관리자';
  try {
    const c = cur && cur.anon ? { user: { uid: cur.uid } } : await DB.signInAnon();
    const uid = c && c.user ? c.user.uid : await uidNow();
    await DB.set('misched_crew/' + uid, { code, at: Date.now() });
    return true;
  } catch (e) { return /network|offline|unavailable/i.test(String(e && (e.code || e.message))) ? '인터넷' : '틀림'; }
}
// 소장 · 부소장: 공통 4자리 보기 · 정하기 (바꾸면 모든 근무자 휴대폰이 다시 물음)
export async function getCode() { try { const s = await DB.get('misched_secret/code'); return s && s.code || ''; } catch (e) { return ''; } }
export async function setCode(code) { await DB.set('misched_secret/code', { code, at: Date.now() }); }

// 4자리 입력 칸 (큰 글씨 · 숫자 키패드)
export const codeBoxHtml = (err, busy) => `<div class="crewin"><input id="crewCode" type="tel" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="● ● ● ●" aria-label="공통 비밀번호 4자리">
  ${err ? `<p class="err">${err}</p>` : ''}<button id="crewGo" ${busy ? 'disabled' : ''}>${busy ? '확인 중…' : '들어가기'}</button>
  <p class="hint">관리자에게 받은 <b>숫자 4자리</b>예요. 한 번 넣으면 이 휴대폰은 다시 묻지 않아요.</p></div>`;
export const CREW_CSS = `.crewin input{width:100%;font-size:34px;letter-spacing:14px;text-align:center;padding:14px;border:2px solid #DCE1E8;border-radius:16px;font-weight:900}
.crewin button{width:100%;min-height:58px;border:0;border-radius:16px;background:#10233F;color:#fff;font-size:20px;font-weight:900;margin-top:10px}
.crewin .err{color:#B23A48;font-weight:800;margin:8px 0 0}.crewin .hint{font-size:15px;color:#4B5563;margin:12px 0 0;line-height:1.5}`;
