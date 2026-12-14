// hub/cs/cs.js — 👥 미화 · 사우나 근무자 앱 첫 화면 (12/5 소장님: 별도 앱 · 공통 4자리)
import * as LI from '../misched/icons.js?v=2026.12.06-15';
import * as DB from '../../rm/app/store.js';
import * as CR from '../misched/crew.js?v=2026.12.05-26';

const $ = id => document.getElementById(id);
document.getElementById('crewCss').textContent = CR.CREW_CSS;
const st = { err: '', busy: false };
const MENU = [
  ['clean', '미화 스케줄', '이번 달 근무표 보기', '../misched/?p=mihwa&from=cs'],
  ['drop', '사우나 스케줄', '내 칸에 근무 적기 · 보기', '../misched/?p=sauna&from=cs'],
  ['card', '사우나 캐셔 휴무', '월간 휴무 신청 · 확정 보기', '../misched/cashier.html?from=cs'],
  // 12/14 부소장: 재고조사 앱에서 옮김 — 사우나 근무자가 적어서 부소장에게 전달 (inventory/?go=, 자료는 재고조사 inv_rounds · inv_buy 그대로)
  ['sum', '사우나 결산', '재고 입력 · 출고 자동 계산', '../../inventory/?go=settle&from=cs'],
  ['list', '사우나 구매신청서', '구매수량 · 긴급 · 입고 완료', '../../inventory/?go=buy&from=cs']
];
function drawIn() {
  $('main').innerHTML = `<div class="card"><h2>🔒 공통 비밀번호</h2>${CR.codeBoxHtml(st.err, st.busy)}</div>`;
  const i = $('crewCode'); if (i) setTimeout(() => i.focus(), 50);
}
// 홈 화면 설치: 안드로이드 크롬은 버튼 한 번 (beforeinstallprompt) · 아이폰은 사파리 공유 → 홈 화면에 추가 안내 · 이미 앱으로 열었으면 숨김
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
function installHtml() {
  if (standalone()) return '';
  if (window.__bip) return '<button class="inst" id="inst">📲 홈 화면에 앱 설치</button>';
  if (isIOS()) return '<div class="ios">📲 <b>홈 화면에 올리기</b> · 사파리 아래 <b>공유 버튼(□↑)</b> → <b>「홈 화면에 추가」</b> → 오른쪽 위 「추가」</div>';
  return '<p class="tip">📲 홈 화면에 올리기 · 크롬 오른쪽 위 <b>⋮</b> → <b>「홈 화면에 추가」</b> 또는 <b>「앱 설치」</b> (삼성 인터넷은 아래 ≡ → 「현재 페이지 추가」 → 「홈 화면」)</p>';
}
document.addEventListener('cs-install', () => { if (document.querySelector('.go')) drawMenu(); });
function drawMenu() {
  $('main').innerHTML = MENU.map(m => `<a class="go" href="${m[3]}"><span class="ic">${LI.svg(m[0], 30)}</span><span><b>${m[1]}</b><small>${m[2]}</small></span></a>`).join('')
    + installHtml() + '<p class="ver">2026.12.14</p>';
}
async function go() {
  const v = ($('crewCode') || {}).value || '';
  st.busy = true; st.err = ''; drawIn();
  const r = await CR.join(v);
  st.busy = false;
  if (r === true) { drawMenu(); return; }
  st.err = r === '관리자' ? '이 기기는 관리자 계정으로 들어와 있어요. 새로 고침하면 그대로 열려요.' : r === '인터넷' ? '인터넷 연결을 확인해 주세요.' : '숫자 4자리가 맞지 않아요. 관리자에게 문의해 주세요.'; drawIn();
}
// 12/5: 앱 범위가 cs/ 뿐이라 ../misched/ 로 옮겨 가면 휴대폰이 주소창을 띄움 → 같은 화면 안에 겹쳐 띄우고, 뒤로가기 · ‹ 로 닫음
function openFr(href) {
  const f = $('fr'); f.innerHTML = `<iframe src="${href}${href.includes('?') ? '&' : '?'}embed=1" title="근무표"></iframe>`; f.hidden = false;
  document.body.style.overflow = 'hidden'; history.pushState({ fr: 1 }, '');
}
function closeFr() { const f = $('fr'); if (f.hidden) return; f.hidden = true; f.innerHTML = ''; document.body.style.overflow = ''; }
addEventListener('popstate', closeFr);
addEventListener('message', e => { if (e.origin === location.origin && e.data === 'cs-close') { if (history.state && history.state.fr) history.back(); else closeFr(); } });
$('main').addEventListener('click', async e => {
  const a = e.target.closest('a.go'); if (a) { e.preventDefault(); openFr(a.getAttribute('href')); return; }
  if (e.target.id === 'crewGo') go();
  if (e.target.id === 'inst' && window.__bip) { window.__bip.prompt(); try { await window.__bip.userChoice; } catch (er) {} window.__bip = null; drawMenu(); }
});
$('main').addEventListener('input', e => { if (e.target.id === 'crewCode' && e.target.value.replace(/\D/g, '').length === 4) go(); });
DB.onUser(async u => {
  if (u && !u.anon) { drawMenu(); return; }          // 허브 계정(소장 · 하우스키퍼 등)으로 열면 바로
  if (await CR.isCrew(u)) drawMenu(); else drawIn();
});
LI.watch();   // 12/6 이모지 → 선 아이콘 (허브와 같은 한 벌)
