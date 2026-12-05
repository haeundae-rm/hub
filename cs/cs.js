// hub/cs/cs.js — 👥 미화 · 사우나 근무자 앱 첫 화면 (12/5 소장님: 별도 앱 · 공통 4자리)
import * as DB from '../../rm/app/store.js';
import * as CR from '../misched/crew.js?v=2026.12.05-16';

const $ = id => document.getElementById(id);
document.getElementById('crewCss').textContent = CR.CREW_CSS;
const st = { err: '', busy: false };
const MENU = [
  ['🧹', '미화 스케줄', '이번 달 근무표 보기', '../misched/?p=mihwa&from=cs'],
  ['🧖', '사우나 스케줄', '내 칸에 근무 적기 · 보기', '../misched/?p=sauna&from=cs'],
  ['💳', '사우나 캐셔 휴무', '월간 휴무 신청 · 확정 보기', '../misched/cashier.html?from=cs']
];
function drawIn() {
  $('main').innerHTML = `<div class="card"><h2>🔒 공통 비밀번호</h2>${CR.codeBoxHtml(st.err, st.busy)}</div>`;
  const i = $('crewCode'); if (i) setTimeout(() => i.focus(), 50);
}
function drawMenu() {
  $('main').innerHTML = MENU.map(m => `<a class="go" href="${m[3]}"><span class="ic">${m[0]}</span><span><b>${m[1]}</b><small>${m[2]}</small></span></a>`).join('')
    + '<p class="tip">📲 휴대폰 홈 화면에 올려 두면 앱처럼 바로 열려요. (삼성: 오른쪽 위 ⋮ → 「홈 화면에 추가」 · 아이폰: 아래 공유 → 「홈 화면에 추가」)</p><p class="ver">2026.12.05</p>';
}
async function go() {
  const v = ($('crewCode') || {}).value || '';
  st.busy = true; st.err = ''; drawIn();
  const r = await CR.join(v);
  st.busy = false;
  if (r === true) { drawMenu(); return; }
  st.err = r === '인터넷' ? '인터넷 연결을 확인해 주세요.' : '숫자 4자리가 맞지 않아요. 반장님께 다시 확인해 주세요.'; drawIn();
}
$('main').addEventListener('click', e => { if (e.target.id === 'crewGo') go(); });
$('main').addEventListener('input', e => { if (e.target.id === 'crewCode' && e.target.value.replace(/\D/g, '').length === 4) go(); });
DB.onUser(async u => {
  if (u && !u.anon) { drawMenu(); return; }          // 허브 계정(소장 · 하우스키퍼 등)으로 열면 바로
  if (await CR.isCrew(u)) drawMenu(); else drawIn();
});
