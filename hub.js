// 객실 통합 관리 — 관리자 허브 (2026-11-12, 1단계 '대문')
// 각 앱(정비 레포트 · 정비 지원 · 입퇴사 서류 · 재고)은 그대로 두고, 관리자 입구 하나 + 오늘 한눈에 + 바로가기 + 전 파트 직원 명단
// 같은 주소(haeundae-rm.github.io) 아래라 여기서 로그인하면 정비 레포트·정비 지원도 관리자로 열림 (Firebase 로그인 공유)
// 읽기: 열 때 · '새로 고침' · 화면으로 돌아올 때(2분 지난 경우)만 한 번씩 (실시간 구독 안 함 — Firestore 읽기 아끼기)
// 2단계 (2026-11-13): 📥 정비보고서 올리기 — 정비 레포트 관리자와 같은 계산(engine.js)·같은 저장(uploads/latest + uploads/rep_{날짜})
//   → 중계가 시트 '배정' 탭·메이드 휴대폰으로, 정비 지원 '더티 배분 만들기'는 파일 없이 불러옴. 정비 레포트 쪽 버튼도 그대로 둠(1~2주 같이 씀)
// 2단계 ② (2026-11-13): 🛏 더티 배분 만들기 — 정비 지원의 화면 파일(dist.js · distcalc.js)을 그대로 불러와 허브에서 엶 (같은 계산·같은 저장 sup/{날짜})
//   정비 지원 앱 쪽 버튼도 그대로 둠
// 2단계 ④ (2026-11-13): 🗺 객실 활동판 — 정비 지원 화면을 허브 안 전체 창(iframe /dirty/?hub=act)으로 열어 활동판을 바로 띄움.
//   같은 주소라 로그인 공유, 활동판을 닫으면 정비 지원이 알려 와서(postMessage) 창을 닫고 오늘 한눈에 다시 읽음. 열려 있는 동안만 정비 지원 구독
// 배정 자동화 1단계 (2026-11-13): 🧩 자동 배정 (시험·대조) — assignui.js · assign.js(엔진) · assign_worker.js. 보기·대조만, 앱에 안 올림
// 인스펙션 (2026-11-15 ① 새 구조): 🔍 hub/insp/ 따로 쪽 — 사진·사진별 지적·카톡 이미지 (insp · Storage insp/). 처음 만든 체크 버튼 방식(inspui.js)은 사용자 요청으로 중단·삭제
// 입퇴사 부분 연결 (2026-11-18): 🧾 바로가기는 새 창 + '오늘 한눈에' 입퇴사 진행 카드 — staff 에서 '입사 진행'·퇴사일 있는 분만 골라 읽음 (서류·개인정보는 입퇴사 앱에 그대로)
// 룸메이드 연차 Firebase 전환 (2026-11-18): 📋 바로가기 → hub/leave/ 따로 쪽 (옛 Apps Script 연차 관리 페이지를 옮김, leave_* 컬렉션)
// 첫 화면 개편 (2026-11-18-4): 칸 11개를 위아래로 늘어놓던 것을 '지금 확인할 것' + 업무 버튼 7개로. 버튼을 누르면 안쪽 화면(#work · #quality · #people · #assign · #apps)
//   주소 끝 # 로 나눠서 휴대폰 '뒤로'로 첫 화면에 돌아옴. 더티·활동 자료는 그 탭을 열 때만 읽음 (읽기 아끼기). 안쪽 카드(자동 배정 · 인스펙션 · VOC …)는 그대로 옮기기만
// 정비 레포트 관리자 기능 허브로 (2026-11-18-5): 오늘 정비 → '메이드별 현황' · '배정 변경 · 대조', 📱 현장 관리(공지 확인 · 2인 1조 · 휴대폰 등록 · 휴대폰 오류)
//   = 정비 레포트 관리자 화면을 허브 안 전체 창(iframe ../rm/?hub=today|assign|set)으로 엶 (같은 화면 파일 · 같은 계산). 열려 있는 동안만 구독. 자동 배정은 오늘 정비 탭으로 옮김
// 🔒 화면 비밀번호 (2026-11-18-7): 인사 · 연차·근무 들어갈 때 4자리 (pin.js) — 하우스키퍼도 허브를 보므로. 진짜 잠금은 전용 계정 + 규칙(다음 단계)
// 📢 공지 올리기 (2026-11-18-6): 현장 관리 안 — notice.js. 옛 구글 앱 공지목록.csv 대신 허브에서 바로 notices 에 씀 (id 'hub-…')
// 2단계 ③ (2026-11-13): 📣 고객만족도 VOC — 정비 레포트 voc.js 를 그대로 불러와 허브 전체 화면에서 씀 (같은 voc/{id} 문서). 열려 있는 동안만 voc 구독
import * as S from '../rm/app/store.js';
import * as K from '../rm/app/keys.js?v=2027.01.02-2';   // 🔑 플로어키 셈 (정비 레포트와 같은 부품, 2026-11-19)
import * as KS from './keys/skip.js?v=2027.01.02-2';   // 🔑 키 서명 누락에서 노쇼 · 배정 0개 빼기 (12/6)
import { setupNotice } from './notice.js?v=2027.01.02-2';
import { keepVcMax } from './vcmax.js?v=2027.01.02-2';   // 🏨 체크인 전 최대 VC (12/20)
import { clAt, etaOf } from './flowcalc.js?v=2027.01.02-2';   // ⏱ 예상 정비 종료시각 (1/1)
import * as PIN from './pin.js?v=2027.01.02-2';
import { setupClose } from './close.js?v=2027.01.02-2';
import { setupSupAtt } from './supatt.js?v=2027.01.02-2';
import { setupMgrOt } from './mgrot.js?v=2027.01.02-2';
import { setupDaily } from './dailychk.js?v=2027.01.02-2';   // 📝 매일 기록 빠짐 · 🔴 생수 재고 부족 (1/1)   // 📅 정비보조 근태현황 (12/1)
import { setupClosing } from './closing.js?v=2027.01.02-2';
import { setupHand } from './handatt.js?v=2027.01.02-2';   // 🧖 사우나 · 🧹 미화 근태현황 (2026-11-30): 수기 출근부 사진 → AI 판독 → 확인 · 다시 검수 → 엑셀
import { supProgress } from './supcalc.js?v=2027.01.02-2';   // 더티 % = 정비 지원 앱과 같은 셈 (2026-11-21)
import * as XW from './xlsxw.js?v=2027.01.02-2';
import { setupMeal } from './meal.js?v=2027.01.02-2';
import { setupNav } from './mnav.js?v=2027.01.02-2';   // 📱 휴대폰 아래 메뉴 줄 (12/27)
import { setupFind, backLayer, pressAs } from './find.js?v=2027.01.02-2';   // 🔎 찾기 한 칸 (12/27)
import * as BD from './bday.js?v=2027.01.02-2';
import { noDirty } from './dirtynone.js?v=2027.01.02-2';   // 🧹 전원 기본 유닛 이하 → 더티 지원 없음 안내 (12/9)   // 🎂 이번 주 생일 (2026-11-22)
// 🧹 하우스키퍼 카드 (2026-11-21): 첫 화면 '야간 보고서' 칸 → '하우스키퍼' 카드 (야간 업무 보고서 + 📅 연차 현황 · 본인 4자리). hkleave.js 는 누를 때만 불러옴   // 🍚 주간 식단 (2026-11-21): 식단표 사진 → AI 표 → meta/meals · 첫 화면 오늘 식단 · 메이드 오늘 점심

const VER = '2027.01.02-2';
const HK_UID = 'nBL2QYezEmRNRmBRMXN6LNPJO2s2';
const isHk = () => !!(admin && admin.hk);
const ADMINS = [
  { uid: 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2', label: '소장', email: 'unieshaeundae+admin@gmail.com' },
  { uid: 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2', label: '부소장', email: 'unieshaeundae+sub@gmail.com' },
  // 하우스키퍼 공용 계정 (2026-11-18): 야간 방배정 · 오더테이커. 인사 · 연차는 안 보임 (규칙 v15 로도 막힘). uid = 11/18 만든 공용 계정
  { uid: HK_UID, label: '하우스키퍼', email: 'unieshaeundae+hk@gmail.com', hk: true }
];
const ROYAL = { '3001': 1, '3002': 1, '3101': 1, '3102': 1 };   // 로얄 = 2실 (레포트 앱과 같음)
const JOBS = ['관리', '룸메이드', '정비보조', '하우스키퍼', '하우스맨', '오더테이커', '미화', '사우나', '기타'];
// 🧹 이모지는 윈도우에서 솔 끝이 잘린 것처럼 보여서 직접 그린 빗자루 (11/19)
const BROOM = '<svg class="svgic" viewBox="0 0 60 60" width="1.1em" height="1.1em" aria-hidden="true" style="vertical-align:-.12em;overflow:visible"><g transform="translate(3 -3) rotate(40 32 34)"><rect x="29" y="0" width="6" height="32" rx="3" fill="#9a5b2e"/><path d="M22 36 L42 36 L54 61 Q32 67 10 61 Z" fill="#f4b93a"/><path d="M26.5 40 L18 60 M32 40 L32 63 M37.5 40 L46 60" stroke="#d8941c" stroke-width="2" stroke-linecap="round"/><path d="M17.6 46.5 Q32 50 46.4 46.5" stroke="#d9502f" stroke-width="3.4" fill="none"/><rect x="21" y="29.5" width="22" height="8" rx="3.5" fill="#d9502f"/></g></svg>';
const LINKS = [
  { ic: BROOM, t: '정비 레포트', s: '메이드별 현황 · 룸메이드 명단 · 메이드 화면', href: '../rm/' },
  { ic: '🛏', t: '정비 지원', s: '정비보조 · 하우스맨 명단 · 정비보조 화면', href: '../dirty/' },
  { ic: '🧾', t: '입퇴사 서류', s: '근로계약서 · 입사서류 · 사직서 (별도 비밀번호 · 새 창)', href: '../unies-contract/', tab: 1 },
  { ic: '📋', t: '연차 관리', s: '룸메이드 연차 · 휴가신청서 승인 · 내 근무 휴대폰 승인', href: './leave/' },
  { ic: '📦', t: '재고조사', s: '객실 · 사우나 재고 (부소장)', href: '../inventory/' },
  { ic: '🟢', t: '퇴실 감지', s: '하비스 인디게이터 판독 PC 연결 · 오늘 감지한 퇴실 · 연결 번호', href: './exitw/' }   // 12/17
];

const $ = s => document.querySelector(s);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const seoul = (t = Date.now()) => new Date(t + 9 * 3600e3);
const ymd = (t = Date.now()) => seoul(t).toISOString().slice(0, 10);
const hm = t => { if (!t) return ''; const d = seoul(Number(t)); return ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2); };
const md = d => (d ? Number(d.slice(5, 7)) + '/' + Number(d.slice(8)) : '');
const ago = t => { const m = Math.max(0, Math.round((Date.now() - Number(t)) / 60000)); return m < 1 ? '방금' : m < 60 ? m + '분 전' : Math.floor(m / 60) + '시간 ' + (m % 60) + '분 전'; };
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

let user = null, admin = null, view = { st: null, busy: false, err: '', at: 0 }, login = { who: 0, err: '', busy: false };
// 11/25 안정화: 화면 뒤에서 하는 저장이 실패하면 '휴대폰 오류 기록'(errors)에 한 줄 — 허브 첫 화면 오류 칸에 보임 (asg_days 6일 동안 모르고 실패한 일 재발 방지)
const errSent = {}; let errN = 0;
function logErr(where, e) {
  try {
    const msg = String((e && (e.code ? e.code + ' ' : '') + (e.message || '')) || e || '').slice(0, 500), k = where + '|' + msg;
    console.warn('[허브 저장 실패]', where, e);
    if (!user || errSent[k] || errN >= 5) return;
    errSent[k] = 1; errN++;
    S.add('errors', { at: S.SERVER_TIME, day: ymd(), uid: user.uid, name: String((admin && admin.label) || '허브').slice(0, 20), ver: VER, where: ('허브 ' + where).slice(0, 40), msg, ua: navigator.userAgent.slice(0, 200) }).done.catch(() => {});
  } catch (x) {}
}

function head() {
  const t = seoul(), d = ymd();
  $('#calm').textContent = Number(d.slice(5, 7)) + '월 · ' + DAYS[t.getUTCDay()];
  $('#cald').textContent = Number(d.slice(8));
  $('#today').textContent = '한화리조트 해운대' + (admin ? ' · ' + admin.label : '');
  const v = admin && view.st, ring = $('#ring'), line = $('#hline');
  const mb = admin ? finder().btnHtml() + meal().btnHtml() : '';   // 🍚 오늘 식단 버튼 (11/21: 첫 화면 카드 대신 띠에)
  if (!v) { ring.hidden = true; line.innerHTML = mb; return; }
  const p = progress(v), L = statusItems(v), nb = L.filter(x => x.lv === 'bad').length, nw = L.filter(x => x.lv === 'wait').length;
  ring.hidden = false;
  const C = 150.8, off = p.total ? C * (1 - p.pct / 100) : C;
  ring.innerHTML = '<svg width="56" height="56" viewBox="0 0 58 58"><circle cx="29" cy="29" r="24" stroke="rgba(255,255,255,.14)" stroke-width="6" fill="none"/>' +
    (p.total ? '<circle cx="29" cy="29" r="24" stroke="#E8C77A" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 29 29)"/>' : '') +
    '</svg><b>' + (p.total ? p.pct + '%' : '-') + '</b>';
  ring.title = '오늘 정비 진행';
  // 12/24 소장님: 아래 「모두 정상 · 새로 고침」 칸을 빼고 이 표시를 누르면 새로 고침
  line.innerHTML = '<span class="hl-st" data-ref="1" role="button" tabindex="0" title="눌러서 새로 고침 (' + hm(view.at) + ' 기준)"><i class="dot' + (nb ? ' bad' : nw ? ' wait' : '') + '"></i>' + (nb ? '확인 필요 ' + nb + '건' : nw ? '주의 ' + nw + '건' : '모두 정상') + '<i class="rf' + (view.busy ? ' on' : '') + '" aria-hidden="true">↻</i></span>' +
    // 12/20 소장님: 첫 화면은 아래 큰 칸에 같은 숫자가 있어 메이드 · 남은 실 뺌 (안쪽 화면은 그대로)
    (route.sec && p.maids ? '<span>메이드<b>' + p.maids + '</b></span>' : '') +
    (route.sec && p.total ? '<span>남은 실<b>' + Math.max(0, p.total - p.doneU) + '</b></span>' : '') +
    (p.issue ? '<span>이상<b style="color:#F3B1B9">' + p.issue + '</b></span>' : '') + mb;
}

// ---------- 로그인 (소장 · 부소장 — 레포트 앱과 같은 계정)
function loginHtml() {
  return '<div class="card login"><h2>관리자 로그인</h2>' +
    '<div class="seg">' + ADMINS.map((a, i) => '<button data-who="' + i + '" aria-pressed="' + (login.who === i) + '">' + a.label + '</button>').join('') + '</div>' +
    '<input id="pw" type="password" autocomplete="current-password" placeholder="비밀번호">' +
    (login.err ? '<p class="err">' + esc(login.err) + '</p>' : '') +
    '<button class="big-btn" data-login="1"' + (login.busy ? ' disabled' : '') + '>' + (login.busy ? '확인 중…' : '들어가기') + '</button>' +
    '<p class="note">' + (ADMINS[login.who].hk ? '하우스키퍼 공용 계정 비밀번호예요. 인사 · 연차 화면은 안 보여요.' : '정비 레포트 관리자와 같은 비밀번호예요. 한 번 들어가면 정비 레포트 · 정비 지원도 관리자로 열려요.') + '</p></div>';
}
async function doLogin() {
  const pw = ($('#pw') || {}).value || '';
  if (!pw) { login.err = '비밀번호를 적어 주세요.'; draw(); return; }
  login.busy = true; login.err = ''; draw();
  try { await S.signInEmail(ADMINS[login.who].email, pw); }
  catch (e) { login.err = /network|offline/i.test(String(e && (e.code || e.message))) ? '인터넷 연결을 확인해 주세요.' : '비밀번호가 맞지 않아요.'; }
  login.busy = false; draw();
}

// ---------- 오늘 한눈에 (한 번 읽기)
const safe = p => p.then(x => x, e => ({ __err: String(e && (e.code || e.message) || e) }));
async function load(force) {
  if (!admin || view.busy) return;
  if (!force && view.at && Date.now() - view.at < 120000) return;
  view.busy = true; if (force !== 'auto') draw();
  const d = ymd(), tm = ymd(Date.now() + 864e5);
  const hrP = isHk() ? Promise.resolve(null) : hrLoad(d);
  // 12/24 저절로 새로 읽을 때: 완료 기록(하루 200~300건)은 이미 실시간으로 듣고 있으니 다시 안 읽음 → 파이어베이스 읽기 아낌
  const auto1 = force === 'auto' && rcUnsub && rcDay === d && view.st && view.st.d === d && Array.isArray(view.st.recs);
  let [up, rl, srl, cmp, sup, day, recs, errs, auto, rs, srv, scmp] = await Promise.all([
    safe(S.get('uploads/latest')), safe(S.get('meta/relay')), safe(S.get('sup_meta/relay')), safe(S.get('meta/compare')),
    safe(S.get('sup/' + d)), safe(S.get('days/' + d)),
    auto1 ? null : safe(S.getQuery('days/' + d + '/recs', [])), safe(S.getQuery('errors', [['day', '==', d]])),
    safe(S.getQuery('sup/' + d + '/auto', [])),   // 2026-11-21: 레포트 방 변경 → 더티 자동 배정 알림 (정비 지원 휴대폰이 씀, 규칙 v22)
    safe(S.get('meta/rsync')),   // 2026-11-21: 📄 정비보고서 연결 상태 (오더테이커 PC 연결 창이 5분마다 남김)
    safe(S.get('meta/rsync_srv')), safe(S.get('meta/rsync_cmp'))   // 11/28: ☁ 서버 연동(jbrSync) 상태 · 그림자 비교
  ]);
  // 오늘 배정 실 수: 그날 정비보고서 저장본(rep_) → 없으면 올림 문서(오늘 것) → 없으면 메이드별 배정(plans)
  if (auto1) recs = view.st.recs;
  let base = await safe(S.get('uploads/rep_' + d));
  if (bad(base) || !Array.isArray(base.rooms)) {
    base = null;
    if (!(up && !up.__err && up.date === d && Number(up.units || up.rooms))) {
      const pl = await safe(S.getQuery('days/' + d + '/plans', []));
      if (Array.isArray(pl) && pl.length) base = { rooms: [].concat(...pl.map(x => (x.data && x.data.rooms) || []).map(rs => rs.map(r => ({ room: r.room, name: 'x' })))) };
    }
  }
  // 12/15 「배정표 반영 실패」가 시트 '배정 탭'만 늦은 것(드라이브 저장은 됨)일 때: 메이드 휴대폰 배정(plans)이 올린 배정표만큼 들어갔는지 확인 (오류인 날만 읽음)
  let upPl = null;
  if (up && !up.__err && up.date === d && up.state !== 'done' && up.state !== 'wait' && sheetOnly(up.msg)) {
    const pl = await safe(S.getQuery('days/' + d + '/plans', []));
    if (Array.isArray(pl)) upPl = { n: pl.filter(x => ((x.data && x.data.rooms) || []).length).length, rooms: pl.reduce((t, x) => t + ((x.data && x.data.rooms) || []).length, 0) };
  }
  // 연차 신청서 승인 대기 수 (count — 문서를 받지 않음, 1천 건까지 읽기 1건)
  const [hr, lvq, ng, hs] = await Promise.all([hrP, isHk() ? null : safe(S.count('leave_apps', [['status', '==', '대기'], ['deleted', '==', false]])),
    Promise.all([addDays(d, -1), d].map(x => safe(S.get('night/' + x)))), safe(S.get('hksched/cfg'))]);
  const [pm, dm, pr, la, xw, vm, hk1, xd] = await Promise.all([safe(S.getQuery('push_miss', [['miss', '>=', 2]])), safe(S.getQuery('dreq_miss', [['miss', '>=', 2]])), safe(S.get('meta/prio_' + d)), safe(S.get('meta/late_' + d)), safe(S.get('exitw/hb')), safe(S.get('meta/vcmax_' + d)), safe(S.get('rmsched_hk/' + tm)), safe(S.get('exitw/' + d))]);   // 12/24 + 내일 HK 전파(스케줄 인계) — 정비 끝나면 첫 화면 내일 미리보기   // 12/20 + 체크인 전 최대 VC (1건)   // 12/17 🟢 퇴실 감지 PC 살아있음 (규칙 v53, 1건)   // 12/6 첫 화면 「오늘 일정」: 우선정비 · 늦은퇴실 시각 (정비보고서가 쓰는 문서, 읽기 2건)   // hs: 근무 스케줄 새 확정 알림 (11/22)
  // 🔑 플로어키 (2026-11-19): 켜져 있을 때만 오늘 배정 · 변경 · 키 줄 · 대조를 읽음 (꺼져 있으면 meta/keys 1건)
  const kc = await safe(S.get('meta/keys'));
  let ks = null, jd = null; const jd1 = Date.now();   // jd1: 정비보고서를 읽기 시작한 시각 — 그 뒤 하비스 공실은 doneRooms 가 더함
  if (kc && !kc.__err && K.enabled(kc, d)) {
    const [pl, ch, kk, kx, tmz, kr, jd0] = await Promise.all([safe(S.getQuery('days/' + d + '/plans', [])), safe(S.getQuery('days/' + d + '/changes', [])),
      safe(S.getQuery('days/' + d + '/keys', [])), safe(S.getQuery('days/' + d + '/keychk', [])), safe(S.get('meta/teams')), safe(S.getQuery('days/' + d + '/keyret', [])), safe(S.get('jbr/' + d))]);
    jd = jd0;
    if (Array.isArray(kk)) {
      const P = {}; (Array.isArray(pl) ? pl : []).forEach(x => { P[x.id] = (x.data && x.data.rooms) || []; });
      const C = Array.isArray(ch) ? ch : [];
      ks = K.summary({ keys: kk, chk: Array.isArray(kx) ? kx : [], ret: Array.isArray(kr) ? kr : [], mf: K.maidFloors(P, C), mr: K.maidRooms ? K.maidRooms(P, C) : null, recs: Array.isArray(recs) ? recs : null, mate: (tmz && !tmz.__err && tmz.mate) || {} });
      ks = KS.dropSkipped(ks, KS.skipNames(jd), recs);   // 12/6: 노쇼 · 지금 배정 0개인 분은 키 서명 누락에서 뺌 (정비보고서 앱 jbr/{오늘} 1건 더 읽음)
    }
  }
  // 12/6 소장님 「21층 44%」: 메이드 휴대폰 완료(recs)만 셌음 → 정비보고서에서 완료(✓) 표시한 방도 완료로 (정비보고서 jbr/{오늘} 1건)
  let jdAt = Date.now(); if (!jd || jd.__err) jd = await safe(S.get('jbr/' + d)); else jdAt = jd1;
  const ls = null, [lt, fb, fl] = await Promise.all([safe(S.getQuery('lost', [['date', '==', d]])), safe(S.get('meta/bday_fn')), safe(S.get('meta/lost_fn'))]);   // + 11/25 서버 함수 실행 기록 (문제일 때만 표시)   // 🧳 습득물: 오늘 접수 (11/25: 서버 처리 대기 수는 허브에 안 띄움 — 대장 '처리 대기' 탭에서)
  // 12/6 첫 화면 「정비 보조」 칸: 아침 배분 뒤 일 바꾸기(더티 ↔ 기타 업무) — 더티 배분이 있는 날만 근태 줄을 읽음
  const satt = sup && !sup.__err && Array.isArray(sup.plan) && sup.plan.length ? await safe(S.getQuery('sup/' + d + '/rows', [['tab', '==', '근태']])) : null;
  // 12/9 더티 배분이 아직인 날: 정비보고서 카드가 전원 기준 유닛 이하인지 (정비 지원 기준표 1건 + 계산 파일)
  let nd = null;
  if (!(sup && !sup.__err && Array.isArray(sup.plan) && sup.plan.length) && base && Array.isArray(base.cards)) {
    const [cfg, calc] = await Promise.all([safe(S.get('sup_meta/distcfg')), distCalc()]);
    nd = noDirty(base, cfg && !cfg.__err ? cfg.rule : null, calc);
  }
  const bd = isHk() ? null : await BD.load(S, d);   // 🎂 하루 한 번만 연차 명단을 읽음 (소장 · 부소장)
  if (auto1) recs = view.st.recs;   // 읽는 사이 들어온 완료까지
  view.st = { d, tm, nd, up, upPl, rl, srl, cmp, sup, satt, day, recs, errs, base, jd, hr, lvq, ng, kc, ks, auto, rs, bd, ls, lt, hs, fb, fl, srv, scmp, pm, dm, pr, la, xw, vm, hk1, xd, jdAt };
  if (xw && !xw.__err) keepVcMax(S, xw, admin && admin.label).then(ch => { if (ch && view.st && view.st.d === d) view.st.vm = { vc: xw.vc, at: Number(xw.at), from: (view.st.vm && view.st.vm.from) || Number(xw.at) }; });
  recsListen(d); xdListen();
  view.busy = false; view.at = view.lvAt = Date.now(); draw();
}
// 더티·정비보조 / 진행 중 활동 — '오늘 정비 → 더티 · 활동' 탭을 열 때만 읽음 (첫 화면에선 안 읽음)
let ex = { rows: null, rm: null, sa: null, req: null, acts: null, at: 0, busy: false, d: '' };
async function loadEx(force) {
  if (!admin || ex.busy) return;
  const d = ymd();
  if (!force && ex.d === d && ex.at && Date.now() - ex.at < 120000) return;
  ex.busy = true; draw();
  // 더티·정비보조: 오늘 기록 줄(체크·근태) / 진행 중 활동: 개수만 세기(count — 체크 문서를 받지 않음)
  const [rows, acts, rm, sa, req] = await Promise.all([safe(S.getQuery('sup/' + d + '/rows', [])), safe(S.getQuery('acts', [['status', '==', '진행']])),
    safe(S.getQuery('sup/' + d + '/rm', [])), supAuto(), safe(S.getQuery('sup/' + d + '/req', []))]);   // 🔔 메이드 더티 요청 (2026-11-21, 규칙 v23)   // 레포트 앱 객실 변경 · 정비 지원 autosup.js (더티 % 를 정비 지원과 같게)
  let actList = acts;
  if (Array.isArray(acts) && acts.length) {
    const ex = await actExcl();
    const t0 = new Date(Date.parse(d + 'T00:00:00+09:00'));
    actList = await Promise.all(acts.filter(a => String(a.id).indexOf('CHECK-') !== 0).map(async a => {
      const x = a.data || {}, c = 'acts/' + a.id + '/marks';
      const [proc, td] = await Promise.all([safe(S.count(c, [['s', 'in', ['완료', '이상']]])), safe(S.count(c, [['s', 'in', ['완료', '이상']], ['at', '>=', t0]]))]);
      const kd = x.kind === '복도' ? '복도' : '객실';   // 12/17 복도 구역 활동 (층마다 3곳, dirty/act.js)
      const target = !ex ? 0 : ex.unitsOf ? ex.unitsOf(kd).length - ex.parse(x.exclText || '', kd).length : kd === '복도' ? 80 : ex.rooms.length - ex.parse(x.exclText || '').length;
      return { id: a.id, kind: kd, name: x.name || a.id, color: x.color || '', due: x.due || '', doneName: x.doneName || '', proc: typeof proc === 'number' ? proc : null, today: typeof td === 'number' ? td : null, target };
    }));
  }
  ex = { rows, rm, sa, req, acts: actList, at: Date.now(), busy: false, d }; draw();
}
function reload(force) { load(force); if (ML && !ML.busy()) ML.load(force); if (route.sec === 'work' && route.tab === 'dirty') loadEx(force); }
function bad(x) { return !x || x.__err; }
// 중계 오류 중 '드라이브엔 저장 · 시트 배정 탭만 다른 저장과 겹쳐 못 씀' (12/15) — 메이드 휴대폰과는 별개
function sheetOnly(m) { return /드라이브에는 저장/.test(String(m || '')) && /배정 탭/.test(String(m || '')); }
// 휴대폰 배정이 올린 배정표만큼 들어갔는지 (실 수 · 메이드 수)
function phonesOk(v) { const u = v.up, p = v.upPl; return !!(u && p && !u.__err && u.date === v.d && sheetOnly(u.msg) && Number(u.rooms) > 0 && p.rooms >= Number(u.rooms) && (!Number(u.maids) || p.n >= Number(u.maids))); }
// 12/27 소장님 「한참 띄워 두면 가끔 겹쳐 보임」: 서버 · 중계 소식은 읽은 순간의 사본인데 나이를 지금 시각으로 재서, 5~10분 지나면 멀쩡해도 「9분째 멈췄어요」 헛경고가 뜸
//   → 나이는 그 소식을 읽은 시각(asOf)으로 재고, 첫 화면이 켜져 있으면 소식 4건만 5분마다 다시 읽음(liveCheck) — 진짜 멈춤은 그때 뜸
const asOf = () => view.lvAt || view.at || Date.now();
let lvBusy = false;
async function liveCheck() {
  const v0 = view.st;
  if (!v0 || view.busy || lvBusy || route.sec || navigator.onLine === false || document.querySelector('.vp') || Date.now() - asOf() < 5 * 60000) return;
  lvBusy = true;
  try {
    const t = Date.now(), [rl, srl, rs, srv] = await Promise.all(['meta/relay', 'sup_meta/relay', 'meta/rsync', 'meta/rsync_srv'].map(k => safe(S.get(k))));
    if (view.st !== v0 || [rl, srl, rs, srv].some(x => x && x.__err)) return;   // 그사이 전체를 새로 읽었거나 못 읽었으면 그대로 둠
    Object.assign(v0, { rl, srl, rs, srv }); view.lvAt = t;
    if (!route.sec && !document.querySelector('.vp')) draw();
  } finally { lvBusy = false; }
}
function statusItems(v) {
  const L = [], now = asOf(), H = Number(seoul().toISOString().slice(11, 13));
  const add = (lv, title, sub) => L.push({ lv, title, sub });
  // 정비보고서 올림
  const u = v.up;
  if (u && u.__err) add('bad', '정비보고서 상태를 못 읽었어요', u.__err);
  else if (u && u.date === v.d) {
    if (u.state === 'done') add('ok', '오늘 배정표 반영 완료', hm(u.doneAt) + (u.who ? ' · ' + u.who : '') + (u.rooms ? ' · 객실 ' + u.rooms + '개' : ''));
    else if (u.state === 'wait') add(now - Number(u.at) > 4 * 60000 ? 'bad' : 'wait', now - Number(u.at) > 4 * 60000 ? '배정표 반영이 늦어요' : '배정표 시트에 넣는 중', hm(u.at) + ' 올림 · 중계 상태를 같이 보세요');
    else if (phonesOk(v)) add('info', '메이드 휴대폰 배정 정상 · 시트 배정 탭만 늦어요', '휴대폰 ' + v.upPl.n + '명 · ' + v.upPl.rooms + '실 들어감 — 구글 시트 배정 탭은 다른 저장과 겹쳐 다음 차례에 넣어요. 「다시 보내기」는 안 눌러도 돼요');
    else add('bad', '오늘 배정표 반영 실패', String(u.msg || '') + ' — 정비보고서에서 「📱 메이드 휴대폰 보내기」(보낸 뒤엔 「비상용 다시 보내기」)를 다시 눌러 주세요');
  } else if (u && u.date === v.tm) add('ok', '내일(' + md(v.tm) + ') 배정표까지 올림', hm(u.doneAt || u.at) + (u.who ? ' · ' + u.who : ''));
  else add(H >= 7 ? 'bad' : 'wait', '오늘 배정이 아직 메이드 휴대폰에 안 갔어요', '📑 정비보고서 → 🧩 자동 배정 → 「📱 메이드 휴대폰 보내기」');
  // 더티 배분
  const sp = v.sup;
  if (sp && sp.__err) add('wait', '더티 배분 상태를 못 읽었어요', sp.__err);
  else if (sp && Array.isArray(sp.plan) && sp.plan.length) {
    const ws = Array.from(new Set(sp.plan.map(x => x && x.w).filter(Boolean)));
    add('ok', '더티 배분 확정', '정비보조 ' + ws.length + '명' + (sp.src === 'app' ? ' · 앱에서 확정' : ''));
  } else if (v.nd) add('info', '전원 ' + v.nd.top + '유닛 이하 · 더티 지원 없음', '룸메이드 ' + v.nd.n + '명 · 가장 많은 분 ' + v.nd.max + '유닛');   // 12/9: 더티 기준표상 전원 0 → 안내만 (금색)
  else add(H >= 9 ? 'bad' : 'wait', '오늘 더티 배분이 아직이에요', '정비 지원 → 📋 더티 배분 만들기');
  // 레포트 방 변경 → 더티 자동 배정 (2026-11-21)
  if (Array.isArray(v.auto) && v.auto.length) {
    const A = v.auto.map(x => x.data || {}), by = k => A.filter(x => x.st === k);
    const line = L2 => L2.map(x => x.maid + ' ' + x.unit + '유닛·' + x.n + '실' + (x.w ? '(' + x.w + ')' : '')).join(', ').slice(0, 200);
    // 12/14: 알림은 정비 지원 휴대폰이 써 두고 지우지 않음 → ① 오늘 정비가 다 끝나면 빨간 줄 대신 안내(회색) ② 관리자는 「알림 지우기」로 직접 닫음
    const ids = k => v.auto.filter(x => (x.data || {}).st === k).map(x => x.id);
    const pg = progress(v), fin = pg.total > 0 && pg.doneU >= pg.total;
    if (by('need').length) {
      if (fin) L.push({ lv: 'info', title: '더티 지원 필요 알림 ' + by('need').length + '명 (오늘 정비 끝)', sub: line(by('need')) + ' — 정비가 모두 끝나 확인만 하면 돼요', clr: ids('need') });
      else L.push({ lv: 'bad', title: '더티 지원 필요 ' + by('need').length + '명', sub: line(by('need')) + ' — 근무 중인 정비보조 없음. 출근하면 자동 배정 (방이 다시 줄었으면 「알림 지우기」)', clr: ids('need') });
    }
    if (by('under').length) L.push({ lv: fin ? 'info' : 'wait', title: '방이 줄었는데 더티 지원 중 ' + by('under').length + '명', sub: line(by('under')) + ' — 정비 지원에서 확인', clr: ids('under') });
    if (by('auto').length) add('ok', '방 변경 자동 배정 ' + by('auto').length + '건', by('auto').map(x => x.maid + ' ' + x.msg).join(' / ').slice(0, 300));
  }
  rsItems(v, now, H).forEach(x => L.push(x));
  srvItems(v, now).forEach(x => L.push(x));
  // 중계 두 개
  [['정비 레포트 시트 중계', v.rl], ['정비 지원 시트 중계', v.srl]].forEach(([nm, r]) => {
    if (bad(r) || !r.at) { add('bad', nm + ' 기록 없음', r && r.__err ? r.__err : '중계가 한 번도 안 돌았어요'); return; }
    const old = now - Number(r.at) > 12 * 60000;
    if (!r.ok && nm === '정비 레포트 시트 중계' && sheetOnly(r.err) && phonesOk(v)) return;   // 12/15 위 「배정 탭만 늦어요」 안내와 같은 일 → 두 번 띄우지 않음
    if (!r.ok) add('bad', nm + ' 오류', String(r.err || '').slice(0, 120));
    else if (old) add('bad', nm + ' 멈춤', '마지막 ' + hm(r.at) + ' — 시트에 기록이 안 옮겨지고 있어요');
    else add('ok', nm + ' 정상', ago(r.at));
  });
  // 대조
  const c = v.cmp;
  if (c && !c.__err && c.day === v.d) {
    if (c.ok) add('ok', '오늘 대조 차이 0건', (c.slot === '수동' ? hm(c.at) + ' 수동' : c.slot + '시') + ' · 앱 ' + c.app + ' = 시트 ' + c.sheet);
    else add('bad', '오늘 대조 차이 ' + c.n + '건', '정비 레포트 → 배정 탭에서 보기');
  }
  // 휴대폰 오류
  const e = v.errs;
  if (Array.isArray(e) && e.length) {
    const who = Array.from(new Set(e.map(x => x.data && x.data.name).filter(Boolean)));
    add('wait', '휴대폰 오류 오늘 ' + e.length + '건', (who.length ? who.slice(0, 4).join(', ') + (who.length > 4 ? ' 외' : '') + ' · ' : '') + '정비 레포트 → 설정에서 보기');
  } else if (Array.isArray(e)) add('ok', '휴대폰 오류 없음', '');
  // 11/25 안정화: 매일 아침 서버 함수(생일 06:00 · 습득물 사진 정리 06:10)가 돌았는지 — 문제일 때만 한 줄 (정상이면 안 보임)
  if (!isHk() && H * 60 + Number(seoul().toISOString().slice(14, 16)) >= 6 * 60 + 40) {
    [['생일 알림', v.fb], ['습득물 사진 정리', v.fl]].forEach(([nm, f]) => {
      if (f && f.__err) return;
      if (!f) return;   // 11/25 소장님 화면: 기록이 아직 없는 건(새로 배포한 날 · 아직 한 번도 안 돈 날) 띄우지 않음 — 한 번이라도 돈 뒤에 멈추면 알림
      if (f.day !== v.d) add('bad', '서버 함수 ' + nm + '이 오늘 안 돌았어요', '마지막 ' + md(f.day) + ' · Firebase 콘솔 → Functions 에서 확인');
      else if (f.fail) add('wait', '서버 함수 ' + nm + ' 일부 실패 ' + f.fail + '건', 'Firebase 콘솔 → Functions → 로그');
    });
  }
  return L;
}
// 완료된 방 = 메이드 휴대폰 완료 · 이상 보고(recs) + 정비보고서에서 완료 ✓ 표시한 방(jbr/{오늘} r[호실][4]) — 위 숫자 · 층별 진행이 같이 씀
function doneRooms(v) {
  const done = {};
  (Array.isArray(v && v.recs) ? v.recs : []).forEach(x => { const d = x.data || {}; if (d.status === '완료' || d.status === '이상') done[String(d.room)] = 1; });
  const j = v && v.jd && !v.jd.__err && (!v.jd.date || v.jd.date === v.d) && v.jd.r && typeof v.jd.r === 'object' ? v.jd.r : null;
  if (j) Object.keys(j).forEach(k => { if (j[k] && j[k][4] && String(j[k][4]) !== '0') done[String(k)] = 1; });
  // 1/1: 정비보고서는 10분에 한 번 읽음 → 그 뒤 하비스 공실로 정비보고서가 스스로 완료한 방(cap 1)을 먼저 더함. 다음에 읽으면 정비보고서를 따름(사람이 푼 완료는 그대로)
  const X = xdRooms(v); if (v && v.jdAt) Object.keys(X).forEach(k => { if (X[k] && X[k].cap === '1' && clAt(X[k], Date.now()) > v.jdAt) done[String(k)] = 1; });
  return done;
}
// 오늘 하비스 퇴실 · 공실 감지 { 호실: { at, cl, uc, cap … } } (판독 PC, 없으면 빈 것)
const xdRooms = v => (v && v.xd && !v.xd.__err && v.xd.rooms && typeof v.xd.rooms === 'object' ? v.xd.rooms : {});
// 오늘 이상 보고 [{ room, maid, text, at }] 최근 것부터 (메이드 앱 완료 기록의 이상 항목 issues + 메모, 같은 방은 한 줄)
export function issueList(v) {
  const M = {};
  (Array.isArray(v && v.recs) ? v.recs : []).map(x => x.data || {}).filter(d => d.status === '이상' && d.room).sort((a, b) => tms(b.at) - tms(a.at)).forEach(d => {
    const t = [(Array.isArray(d.issues) ? d.issues : []).filter(Boolean).join(', '), String(d.memo || '').replace(/\s+/g, ' ').trim()].filter(Boolean).join(' · '), m = M[d.room];
    if (!m) M[d.room] = { room: String(d.room), maid: String(d.maid || ''), text: t, at: tms(d.at) }; else if (t && m.text.indexOf(t) < 0) m.text = [m.text, t].filter(Boolean).join(' / ');
  });
  return Object.values(M).map(x => Object.assign(x, { text: x.text || '내용 없음' })).sort((a, b) => b.at - a.at);
}
function issueHtml(v) {
  const L = issueList(v); if (!L.length) return '';
  return '<div class="card"><h2>이상 보고 ' + L.length + '실 <small>메이드가 적은 내용</small></h2><ul class="st">' + L.map(x => '<li class="wait"><span style="font-size:17px;color:inherit">⚠️</span><div><b>' + esc(x.room) + '호 · ' + esc(x.text) + '</b><span>' + [x.maid, x.at ? hm(x.at) : ''].filter(Boolean).map(esc).join(' · ') + '</span></div></li>').join('') + '</ul></div>';
}
function progress(v) {
  const r = Array.isArray(v.recs) ? v.recs : [], done = doneRooms(v), issue = {};
  let last = 0;
  r.forEach(x => { const d = x.data || {}; if (d.status === '완료' || d.status === '이상') { if (d.status === '이상') issue[d.room] = 1; if (Number(d.at) > last) last = Number(d.at); } });
  const u = v.up && !v.up.__err && v.up.date === v.d ? v.up : null;
  // 12/6 소장님: 위 「정비 완료 / 총 정비」와 아래 「층별 진행」 숫자가 달랐음 → 같은 셈(asgRooms)으로 통일
  //   ① 로얄 4실(3001·3002·3101·3102)은 2실로 셈 ② 완료는 오늘 배정된 방 안에서만 셈 (배정에서 빠진 방의 완료 기록은 안 셈)
  const A = asgRooms(v);
  let total = A.reduce((t, x) => t + x.w, 0), doneU;
  if (total) doneU = A.reduce((t, x) => t + (done[x.room] ? x.w : 0), 0);
  else { if (u) total = Number(u.units || u.rooms || 0); doneU = Object.keys(done).reduce((s, k) => s + (ROYAL[k] ? 2 : 1), 0); }
  const maids = v.day && !v.day.__err && Array.isArray(v.day.maids) ? v.day.maids.length : (u ? u.maids : 0);
  return { total, doneU, pct: total ? Math.min(100, Math.round(doneU * 100 / total)) : 0, issue: Object.keys(issue).length, last, maids, err: v.recs && v.recs.__err };
}
// 활동판 제외 객실 글 → 객실 (정비 지원 act.js 와 같은 규칙을 그대로 씀)
let exP = null;
function actExcl() {
  if (window.actExcl) return Promise.resolve(window.actExcl);
  if (!exP) exP = new Promise(res => { const sc = document.createElement('script'); sc.src = new URL('../dirty/act.js?v=' + VER, import.meta.url).href; sc.onload = () => res(window.actExcl || null); sc.onerror = () => { exP = null; res(null); }; document.head.appendChild(sc); });
  return exP;
}
let dcP = null;
function distCalc() {   // 정비 지원 앱 더티 배분 계산 (dirty/distcalc.js) — 12/9 「더티 지원 없음」 판단을 똑같이
  if (window.SupDistCalc) return Promise.resolve(window.SupDistCalc);
  if (!dcP) dcP = new Promise(res => { const sc = document.createElement('script'); sc.src = new URL('../dirty/distcalc.js?v=' + VER, import.meta.url).href; sc.onload = () => res(window.SupDistCalc || null); sc.onerror = () => { dcP = null; res(null); }; document.head.appendChild(sc); });
  return dcP;
}
let saP = null;
function supAuto() {
  if (window.SupAuto) return Promise.resolve(window.SupAuto);
  if (!saP) saP = new Promise(res => { const sc = document.createElement('script'); sc.src = new URL('../dirty/autosup.js?v=' + VER, import.meta.url).href; sc.onload = () => res(window.SupAuto || null); sc.onerror = () => { saP = null; res(null); }; document.head.appendChild(sc); });
  return saP;
}
const COLORS = { '하늘색': '#3BA7E0', '민트': '#1FB59A', '연두': '#7CB518', '주황': '#F08C00', '보라': '#8E5CD9', '분홍': '#E0559A' };
function dirtyHtml(v) {
  const sp = v.sup && !v.sup.__err ? v.sup : null, plan = sp && Array.isArray(sp.plan) ? sp.plan : [];
  let h = '<div class="card hero"><h2>더티 · 정비보조</h2>';
  if (v.rows && v.rows.__err) return h + '<p class="err">정비 지원 기록을 못 읽었어요: ' + esc(v.rows.__err) + '</p></div>';
  const rows = (Array.isArray(v.rows) ? v.rows : []).map(x => x.data || {}).sort((a, b) => Number(a.at || 0) - Number(b.at || 0));
  const att = {};
  rows.forEach(x => {
    const r = Array.isArray(x.row) ? x.row : [];
    if (x.tab === '근태' && r[2] && ['출근', '퇴근', '퇴근취소'].indexOf(r[3]) >= 0) att[r[2]] = r[3];
  });
  const inNow = Object.keys(att).filter(n => att[n] !== '퇴근'), outN = Object.keys(att).filter(n => att[n] === '퇴근');
  // 2026-11-21: 정비 지원 앱 상단 '전체'와 같은 셈 — 아침 배분 + 그날 수량 수정 · 가져옴 · 자동 배정 · 레포트 방 변경, 메이드마다 지원 수량까지만
  const pg = supProgress(sp, v.rows, Array.isArray(v.rm) ? v.rm : [], v.sa, v.d || ymd());
  const total = pg.target, done = pg.done;
  const ws = pg.workers.filter(w => w.target > 0 || w.done > 0).map(w => w.name);
  const pct = total ? Math.min(100, Math.round(done * 100 / total)) : 0;
  if (total) h += '<div class="prog"><div class="big">' + pct + '%<small>더티 ' + done + ' / ' + total + '실</small></div><div class="bar"><i style="width:' + pct + '%;background:linear-gradient(90deg,#9A4708,#D27A2C)"></i></div></div>';
  else h += '<p class="note" style="margin:0 0 10px">' + (plan.length ? '오늘은 더티 지원 객실이 없어요.' : '오늘 더티 배분이 아직이에요.') + (done ? ' 지금까지 더티 완료 ' + done + '실.' : '') + '</p>';
  h += '<div class="kv"><div><b>' + inNow.length + '</b><span>출근 중</span></div><div><b>' + ws.length + '</b><span>더티 담당</span></div><div><b>' + outN.length + '</b><span>퇴근</span></div></div>';
  if (pg.workers.length && total) h += '<p class="note">' + pg.workers.filter(w => w.target > 0).map(w => esc(w.name) + ' ' + w.done + '/' + w.target).join(' · ') + '</p>';
  if (inNow.length) h += '<p class="note">출근: ' + esc(inNow.join(', ')) + '</p>';
  return h + '<button class="big-btn" style="margin-top:12px" data-sup="1">🛏 정비보조별 진행 보기 · 수정 <small style="display:block;font-weight:600;font-size:12.5px;opacity:.8;margin-top:2px">남은 더티 · 대신 체크 · 수량 · 추가 · 근무 종료</small></button>' +
    '<button class="big-btn sec" style="margin-top:10px" data-hdist="1">📋 더티 배분 ' + (plan.length ? '다시 만들기' : '만들기') + '</button></div>';
}
// 🔔 메이드 더티 요청 (2026-11-21): 레포트 앱 sup/{날}/req/{메이드} (오늘 몇 번 · 지난 시각 hist) + 정비 지원 체크 줄로 '몇 분 만에 왔는지'
function dreqStats(req, rows) {
  const ck = (Array.isArray(rows) ? rows : []).map(x => x.data || {}).filter(x => x.tab === '체크' && Array.isArray(x.row) && x.row[5] === '완료')
    .map(x => ({ maid: String(x.row[3] || '').trim(), at: Number(x.at && x.at.toMillis ? x.at.toMillis() : x.at instanceof Date ? x.at.getTime() : x.at) || Date.parse(x.at) || 0 }));
  return (Array.isArray(req) ? req : []).map(d => {
    const x = d.data || {}, names = Array.isArray(x.names) && x.names.length ? x.names : [x.maid];
    const tsOf = v => Number(v && v.toMillis ? v.toMillis() : v instanceof Date ? v.getTime() : v) || 0;
    const ats = (Array.isArray(x.hist) ? x.hist : []).map(tsOf).concat([tsOf(x.at)]).filter(Boolean).sort((a, b) => a - b);
    const waits = ats.map(t => { const c = ck.filter(k => names.indexOf(k.maid) >= 0 && k.at > t).sort((a, b) => a.at - b.at)[0]; return c ? Math.round((c.at - t) / 60000) : null; });
    return { maid: x.maid || d.id, ws: x.ws || [], rooms: x.rooms || [], n: ats.length, last: ats[ats.length - 1] || 0, open: waits[waits.length - 1] === null, waits: waits.filter(w => w !== null) };
  }).filter(r => r.n).sort((a, b) => (b.open - a.open) || (b.last - a.last));
}
function dreqHtml(req, rows) {
  let h = '<div class="card"><h2>🔔 오늘 더티 요청 <small>메이드 → 정비보조</small></h2>';
  if (req && req.__err) return h + '<p class="note" style="margin:0">아직 읽을 수 없어요 (규칙 v23 게시 전).</p></div>';
  const L = dreqStats(req, rows);
  if (!L.length) return h + '<p class="note ds-empty" style="margin:0">오늘은 아직 요청이 없어요.</p></div>';
  const allW = [].concat(...L.map(r => r.waits)), avg = allW.length ? Math.round(allW.reduce((s, w) => s + w, 0) / allW.length) : null;
  const now = Date.now(), openN = L.filter(r => r.open).length;
  h += '<div class="kv"><div><b>' + L.reduce((s, r) => s + r.n, 0) + '</b><span>요청 수</span></div><div><b>' + L.length + '</b><span>요청한 메이드</span></div><div><b>' + (avg === null ? '-' : avg + '분') + '</b><span>평균 기다림</span></div></div>';
  h += '<div style="margin-top:8px">' + L.map(r => '<div style="display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-top:1px solid var(--line);font-size:14px">' +
    '<span><b>' + esc(r.maid) + '</b> → ' + esc(r.ws.join(', ') || '-') + (r.n > 1 ? ' · <b>' + r.n + '번</b>' : '') + (r.rooms.length ? ' <small class="note">먼저 ' + esc(r.rooms.join(', ')) + '</small>' : '') + '</span>' +
    '<span style="white-space:nowrap;font-weight:800;' + (r.open ? 'color:#C25A00' : 'color:var(--muted)') + '">' + (r.open ? '기다리는 중 ' + Math.max(0, Math.floor((now - r.last) / 60000)) + '분' : hm(r.last) + ' · ' + r.waits[r.waits.length - 1] + '분 만에 옴') + '</span></div>').join('') + '</div>';
  return h + (openN ? '<p class="note">' + openN + '명이 아직 기다리고 있어요. 정비보조가 그 메이드 방을 체크하면 저절로 꺼져요.</p>' : '') + '</div>';
}
function actsHtml(v) {
  let h = '<div class="card"><h2>진행 중 활동 <small>객실 활동판</small></h2>';
  if (v.acts && v.acts.__err) return h + '<p class="err">활동을 못 읽었어요: ' + esc(v.acts.__err) + '</p></div>';
  const L = Array.isArray(v.acts) ? v.acts : [];
  const btn = '<button class="big-btn sec" style="margin-top:12px" data-act="1">🗺 객실 활동판 열기 <small style="font-weight:600;color:var(--muted)">만들기 · 고치기 · 도면 · 출력</small></button>';
  if (!L.length) return h + '<p class="note ds-empty" style="margin:0">지금 진행 중인 활동이 없어요.</p>' + btn + '</div>';
  h += L.map(a => {
    const pct = a.target && a.proc !== null ? Math.min(100, Math.round(a.proc * 1000 / a.target) / 10) : 0, col = COLORS[a.color] || '#1FB59A';
    return '<div style="padding:8px 0;border-top:1px solid var(--line)"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="font-size:15px"><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:' + col + ';margin-right:6px"></span>' + esc(a.name) + '</b>' +
      '<span style="font-weight:900;font-variant-numeric:tabular-nums">' + (a.proc === null ? '-' : pct + '%') + '</span></div>' +
      '<div class="bar" style="height:10px;margin:6px 0"><i style="width:' + pct + '%;background:' + col + '"></i></div>' +
      '<span class="note" style="margin:0">' + (a.proc === null ? '개수를 못 셌어요' : a.proc + ' / ' + a.target + (a.kind === '복도' ? '곳' : '실') + (a.today ? ' · 오늘 +' + a.today : '')) + (a.due ? ' · 목표 ' + esc(md(a.due)) : '') + '</span></div>';
  }).join('');
  return h + btn + '</div>';
}
// ---------- 📥 정비보고서 올리기 (2단계, 2026-11-13)
let up = null, engine = null, upPoll = null;
const FAST = window.__hubFast ? 0.02 : 1;   // 시험에서만 기다림을 짧게
const addDays = (d, n) => ymd(Date.parse(d + 'T12:00:00+09:00') + n * 864e5);
const W = r => (ROYAL[r] ? 2 : 1);
const withTimeout = (p, ms, msg) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))]);
function upDefaultDate() { return seoul().toISOString().slice(11, 16) >= '15:00' ? addDays(ymd(), 1) : ymd(); }
function pickXlsx() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'; inp.style.display = 'none';
  inp.addEventListener('change', () => {
    const f = inp.files && inp.files[0]; inp.remove();
    if (!f) return;
    up = { file: f.name, date: upDefaultDate(), res: null, err: '', busy: true, buf: null };
    draw(); scrollUp();
    f.arrayBuffer().then(buf => { if (up && up.file === f.name) { up.buf = buf; return upBuild(); } })
      .catch(e => { if (up) { up.busy = false; up.err = '파일을 읽지 못했어요: ' + (e && e.message || e); draw(); } });
  });
  document.body.appendChild(inp); inp.click();
}
async function upBuild() {
  const u0 = up; u0.busy = true; u0.res = null; u0.err = ''; draw();
  try {
    if (typeof DecompressionStream === 'undefined') throw new Error('이 브라우저는 엑셀 읽기를 지원하지 않아요. PC 크롬이나 최신 휴대폰에서 해 주세요.');
    if (!engine) engine = await import(new URL('../rm/app/engine.js?v=' + VER, import.meta.url).href);
    const res = await engine.buildFromXlsx(u0.buf, u0.date);
    if (up === u0) u0.res = res;
  } catch (e) { if (up === u0) u0.err = String(e && e.message || e); }
  u0.busy = false; if (up === u0) draw();
}
function repDoc(u0, r) {
  const v = x => (x === null || x === undefined ? '' : x);
  return { date: u0.date, csv: '', kind: 'report', sheet: r.sheet, file: String(u0.file).slice(0, 80), at: S.SERVER_TIME, by: user.uid, who: admin.label,
    cards: (r.data.cards || []).map(c => ({ label: String(v(c.label)), name: String(v(c.name)), unit: v(c.unit), actual: v(c.actual) })),
    rooms: (r.data.rooms || []).map(x => { const o = { room: String(x.room), st: v(x.st) }; if (x.name) o.name = String(x.name); return o; }) };
}
async function upSend(skipAsk) {
  const u0 = up, r = u0 && u0.res, s = r && r.summary;
  if (!s || u0.sending) return;
  if (!s.ok && !skipAsk && !(await UI.ask('검증에서 다른 점이 있어요. 그래도 올릴까요?'))) return;
  if (u0.sending) return;
  u0.sending = true; u0.err = ''; draw();
  if (r.data) S.set('uploads/rep_' + u0.date, repDoc(u0, r)).catch(e => logErr('더티배분용 보고서', e));   // 정비 지원 더티 배분용 (실패해도 배정 올리기는 그대로)
  withTimeout(S.set('uploads/latest', { date: u0.date, csv: r.csv, state: 'wait', at: S.SERVER_TIME, by: user.uid, who: admin.label, file: String(u0.file).slice(0, 80),
    sheet: r.sheet, maids: s.maids, rooms: s.rooms, units: s.units, ok: s.ok }), 20000, '인터넷 연결을 확인하고 다시 눌러 주세요.')
    .then(() => { if (u0.after) { try { u0.after(); } catch (e) { logErr('보낸 뒤', e); } } up = { sent: { date: u0.date, at: Date.now() } }; draw(); watchUp(); },
      e => { if (up === u0) { u0.sending = false; u0.err = '올리지 못했어요: ' + (e && (e.code || e.message) || e); draw(); } });
}
// 올린 뒤: 중계가 끝날 때까지 uploads/latest 문서 하나만 20초마다 다시 읽음 (최대 5분)
function watchUp() {
  clearTimeout(upPoll);
  const t0 = Date.now();
  const tick = async () => {
    if (!up || !up.sent) return;
    const u = await safe(S.get('uploads/latest'));
    if (u && !u.__err && view.st) view.st.up = u;
    if (u && !u.__err && u.date === up.sent.date && u.state && u.state !== 'wait') { up.sent.done = u.state; up.sent.msg = u.msg || ''; draw(); load(true); return; }
    draw();
    if (Date.now() - t0 < 5 * 60000 * FAST) upPoll = setTimeout(tick, 20000 * FAST); else { up.sent.slow = true; draw(); }
  };
  upPoll = setTimeout(tick, 15000 * FAST);
}
function scrollUp() { setTimeout(() => { const el = document.getElementById('upcard'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50); }
function upPerMaid(rows) {
  const c = {}, o = []; rows.forEach(r => { if (!(r[1] in c)) { c[r[1]] = 0; o.push(r[1]); } c[r[1]] += W(r[2]); });
  return o.map(n => esc(n) + ' ' + c[n]).join(' · ');
}
function upHtml() {
  let h = '<div class="card" id="upcard"><h2>📥 정비보고서 올리기 <small>메이드 배정 · 더티 배분 자료 한 번에</small></h2>';
  if (!up) {
    return h + '<button class="big-btn" data-up="pick">정비보고서 파일 고르기</button>' +
      '<p class="note">엑셀(.xlsx)을 고르면 이 기기에서 배정표를 만들어 확인 화면을 보여 줘요. 올리면 1~2분 안에 메이드 휴대폰에 들어가고, 정비 지원 더티 배분은 파일 없이 불러와요.</p></div>';
  }
  if (up.sent) {
    const x = up.sent, d = md(x.date);
    if (x.done === 'done') h += '<p class="okbox">✅ ' + esc(d) + ' 배정표 반영 완료' + (x.msg ? ' · ' + esc(x.msg) : '') + '</p>' +
      '<button class="big-btn" data-hdist="1">🛏 다음: 더티 배분 만들기</button>';
    else if (x.done) h += '<p class="err">❌ ' + esc(d) + ' 배정표 반영 실패 · ' + esc(x.msg) + ' — 파일을 확인하고 다시 올려 주세요.</p>';
    else h += '<p class="waitbox">⏳ ' + esc(d) + ' 배정표를 올렸어요. 시트에 넣는 중 (1~2분)…' + (x.slow ? '<br><b>5분 넘게 걸려요 — 위 중계 상태를 확인해 주세요.</b>' : '') + '</p>';
    return h + '<button class="big-btn sec" style="margin-top:10px" data-up="reset">' + (x.done === 'done' ? '다른 파일 올리기' : '닫기') + '</button></div>';
  }
  const r = up.res, s = r && r.summary, t0 = ymd(), t1 = addDays(t0, 1), v = view.st || {};
  h += '<p class="note" style="margin:0 0 8px">📄 ' + esc(up.file) + '</p><div class="seg2">' +
    [[t0, '오늘'], [t1, '내일']].map(([d, l]) => '<button data-upd="' + d + '" aria-pressed="' + (up.date === d) + '">' + l + ' ' + md(d) + '</button>').join('') + '</div>';
  if (up.busy) h += '<p class="note">엑셀을 읽는 중…</p>';
  if (up.err) h += '<p class="err" style="margin-top:10px">' + esc(up.err) + '</p>';
  if (s) {
    h += '<div class="upsum"><p><b>' + esc(r.sheet) + '일 시트</b> · 메이드 <b>' + s.maids + '명</b> · 객실 <b>' + s.rooms + '개</b> = ' + s.units + '실 (로얄 2실)</p>' +
      '<ul class="upchk">' + s.checks.map(c => '<li class="' + (c.ok ? 'ok' : 'no') + '">' + (c.ok ? '✅ ' : '❌ ') + esc(c.msg) + '</li>').join('') + '</ul>' +
      '<p class="note">' + Object.keys(s.tags).sort((a, b) => s.tags[b] - s.tags[a]).map(k => esc(k) + ' ' + s.tags[k]).join(' · ') + '</p>' +
      (s.groups.length ? '<p class="note">단체: ' + s.groups.map(g => esc(g.name) + '(' + g.rooms + '실' + (g.time ? ', 입실 ' + esc(g.time) : '') + ')').join(' / ') + '</p>' : '') +
      (s.due.length ? '<p class="note">시간 지정: ' + s.due.map(x => esc(x.room) + '(' + esc(x.maid) + ') ' + esc(x.due)).join(', ') + '</p>' : '') +
      '<details><summary>메이드별 객실 수</summary><p class="note">' + upPerMaid(r.rows) + '</p></details></div>';
    if (!s.ok) h += '<div class="warnbox"><b>검증에서 다른 점이 있어요.</b> 정비보고서를 확인하고 고친 뒤 다시 올리는 게 좋아요.</div>';
    const nrec = Array.isArray(v.recs) ? v.recs.filter(x => x.data && (x.data.status === '완료' || x.data.status === '이상')).length : 0;
    if (up.date === t0 && nrec) h += '<div class="warnbox">오늘 이미 완료 기록이 ' + nrec + '건 있어요. 배정이 바뀌어도 <b>완료 기록은 그대로</b> 남아요.</div>';
    const u = v.up && !v.up.__err ? v.up : null;
    if (u && u.date === up.date && u.state === 'done') h += '<p class="note">' + esc(md(up.date)) + ' 배정표는 ' + esc(hm(u.doneAt)) + '에 이미 올렸어요' + (u.who ? ' (' + esc(u.who) + ')' : '') + '. 올리면 새 파일로 바뀌어요.</p>';
  }
  h += '<div class="btn2"><button class="big-btn sec" data-up="reset">취소</button><button class="big-btn' + (s && !s.ok ? ' danger' : '') + '" data-up="send"' + (!s || up.sending ? ' disabled' : '') + '>' +
    (up.sending ? '올리는 중…' : s && !s.ok ? '그래도 올리기' : '앱에 올리기') + '</button></div>';
  return h + '</div>';
}
// ---------- 🛏 더티 배분 만들기 (2단계 ②) — 정비 지원 dist.js 가 쓰는 SupShim.dist · window.plan 을 허브에서 채워 줌
const distOther = {};
let distP = null, distWatch = null;
function loadScript(src) { return new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = () => rej(new Error('화면 파일을 못 불러왔어요: ' + src.split('/').pop())); document.head.appendChild(sc); }); }
// 근태 줄 → { 이름: {in, out, task} } (정비 지원 server.js attReduce_ 와 같은 규칙: 아래 줄이 위 줄을 덮음)
function attOf(rows) {
  const out = {};
  rows.map(x => x.data || {}).filter(x => x.tab === '근태' && Array.isArray(x.row)).sort((a, b) => Number(a.at || 0) - Number(b.at || 0)).forEach(x => {
    const r = x.row, nm = String(r[2] || '').replace(/\s+/g, ' ').trim(), kind = String(r[3] || '').trim();
    if (!nm) return;
    const at = String(r[7] || '').replace(/^'/, '').trim() || hm(x.at);
    const a = out[nm] = out[nm] || { name: nm, in: '', out: '', task: '', memo: '' };
    if (kind === '출근') { a.in = at; if (r[4]) { a.task = String(r[4]); a.memo = String(r[5] || ''); } }
    else if (kind === '퇴근') a.out = at;
    else if (kind === '퇴근취소') a.out = '';
    else if (kind === '출근취소') { a.in = ''; a.out = ''; a.task = ''; a.memo = ''; }
    else if (kind === '업무' && r[4]) { a.task = String(r[4]); a.memo = String(r[5] || ''); }
  });
  return out;
}
async function openDist() {
  if (!admin) return;
  const btns = document.querySelectorAll('[data-hdist]'); btns.forEach(b => { b.disabled = true; b.textContent = '여는 중…'; });
  try {
    const d = ymd();
    const [names, roster, sup, rows] = await Promise.all([safe(S.get('sup_meta/names')), safe(S.get('sup_meta/roster')), safe(S.get('sup/' + d)),
      ex.d === d && Array.isArray(ex.rows) ? Promise.resolve(ex.rows) : safe(S.getQuery('sup/' + d + '/rows', []))]);
    if (sup && !sup.__err) distOther[d] = sup;
    const known = () => {
      const r = roster && !roster.__err ? roster : {}, hide = {}, out = {};
      (Array.isArray(r.hide) ? r.hide : []).forEach(n => { hide[n] = 1; });
      ((names && !names.__err && names.names) || []).concat(Array.isArray(r.add) ? r.add : []).forEach(n => { n = String(n || '').trim(); if (n && !hide[n] && n !== '관리자') out[n] = 1; });
      return Object.keys(out).sort();
    };
    const pd = x => (x && Array.isArray(x.plan) && x.plan.length ? x : null);
    window.plan = { att: attOf(Array.isArray(rows) ? rows : []), workers: [], known: known(), noPlan: !pd(distOther[d]) };
    window.SupShim = window.SupShim || {};
    window.SupShim.ver = VER;
    window.SupShim.dist = {
      isAdmin: () => !!admin,
      today: () => ymd(),
      shift: (x, n) => addDays(x, n),
      planDoc: x => pd(distOther[x]),
      fetchPlan: x => S.get('sup/' + x).then(v => { distOther[x] = v; return v; }),
      fetchReport: x => S.get('uploads/rep_' + x),
      knownNames: known,
      getCfg: () => S.get('sup_meta/distcfg'),
      setCfg: c => S.set('sup_meta/distcfg', { rule: c.rule, at: S.SERVER_TIME, uid: user.uid }),
      savePlan: (x, plan, meta) => {
        if (!admin) return Promise.reject(new Error('관리자 로그인이 필요해요'));
        const sig = 'app:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        distOther[x] = { date: x, plan, sig, src: 'app', meta };
        return S.set('sup/' + x, { date: x, plan, sig, src: 'app', meta, by: admin.label, uid: user.uid, issued: S.SERVER_TIME, at: S.SERVER_TIME });
      }
    };
    if (typeof window.render !== 'function') window.render = function () {};
    if (!distP) distP = loadScript(new URL('../dirty/distcalc.js?v=' + VER, import.meta.url).href).then(() => loadScript(new URL('../dirty/dist.js?v=' + VER, import.meta.url).href));
    await distP;
    window.SupDist.open();
    clearInterval(distWatch);
    distWatch = setInterval(() => { if (!document.getElementById('dz')) { clearInterval(distWatch); reload(true); } }, 700);   // 닫으면 오늘 한눈에 다시 읽기
  } catch (e) {
    distP = null;
    UI.say('더티 배분 화면을 못 열었어요: ' + (e && e.message || e) + '\n인터넷을 확인하고 다시 눌러 주세요.');
  }
  draw();
}
// ---------- 🗺 객실 활동판 (2단계 ④) · 🛏 정비보조별 진행 보기·수정 (2026-11-21: 같은 창에 정비 지원 관리자 탭 ?hub=sup)
const ACT_T = { act: '🗺 객실 활동판', sup: '🛏 정비보조별 진행' };
function openAct(kind) {
  kind = ACT_T[kind] ? kind : 'act';
  if (!admin || document.getElementById('actp')) return;
  const p = document.createElement('div'); p.className = 'vp'; p.id = 'actp'; p.style.overflow = 'hidden';
  p.innerHTML = '<div class="act-bar"><b>' + ACT_T[kind] + '</b><span id="actmsg">여는 중…</span><button class="vp-x" data-actclose="1" aria-label="닫기">✕</button></div>' +
    '<iframe id="actf" title="' + ACT_T[kind] + '" src="' + new URL('../dirty/?hub=' + kind, import.meta.url).href + '"></iframe>';
  document.body.appendChild(p); document.body.classList.add('sb-lock');
  const f = p.querySelector('iframe'); f.addEventListener('load', () => { const m = document.getElementById('actmsg'); if (m) m.textContent = ''; });
}
function actLogin() {
  const f = document.getElementById('actf'), w = f && f.contentWindow;
  try {
    if (!w || typeof w.openDlg !== 'function') throw new Error('no');
    w.openDlg('pin', { pin: '', who: admin && admin.hk ? '하우스키퍼' : admin && /부소장/.test(admin.label) ? '부소장' : '소장' });
    const m = document.getElementById('actmsg'); if (m) m.textContent = '아래 창에 비밀번호를 넣어 주세요';
    const t0 = Date.now(), iv = setInterval(() => {
      let ok = false; try { ok = !!(f.contentWindow && f.contentWindow.adminTok); } catch (e) {}
      if (ok) { clearInterval(iv); const mm = document.getElementById('actmsg'); if (mm) mm.textContent = '여는 중…'; f.src = f.src; }   // 로그인되면 다시 열어서 활동판으로
      else if (Date.now() - t0 > 180000 || !document.getElementById('actf')) clearInterval(iv);
    }, 500);
  } catch (e) { window.open(new URL('../dirty/', import.meta.url).href, '_blank'); const m = document.getElementById('actmsg'); if (m) m.textContent = '새 창의 정비 지원에서 「관리자로 보기」로 로그인한 뒤, 이 창을 닫고 다시 열어 주세요'; }
}
function closeAct() { const p = document.getElementById('actp'); if (!p) return; p.remove(); document.body.classList.remove('sb-lock'); reload(true); }
window.addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data || !e.data.hub) return;
  if (e.data.hub === 'close') closeAct();
  if (e.data.hub === 'supok') { const m = document.getElementById('actmsg'); if (m) m.textContent = '정비보조 이름 탭을 누르면 대신 체크해요'; }
  if (e.data.hub === 'slow') { const m = document.getElementById('actmsg'); if (m) m.textContent = '활동판을 여는 데 오래 걸려요 — 인터넷을 확인하고 ✕ 로 닫았다 다시 열어 주세요'; }
  if (e.data.hub === 'noadmin') {
    // 12/13: 정비 지원이 허브 안에서는 허브와 같은 로그인을 씀(dirty store.js hubMode) → 이 알림은 허브 로그인 자체가 풀렸을 때만. 이 창 안에서 바로 다시 로그인
    const m = document.getElementById('actmsg');
    if (m) m.innerHTML = '로그인 확인이 안 돼요 <button class="act-login" data-actlogin="1">관리자 로그인</button>';
    const r = document.getElementById('rmmsg'); if (r) r.textContent = '정비 레포트 관리자 확인이 안 돼요 — 닫고 다시 열어 주세요';
  }
});
// ---------- 정비 레포트 관리자 화면을 허브 안에서 (2026-11-18-5)
const RM_T = { today: '👩 메이드별 현황', assign: '🔁 배정 변경 · 대조', set: '📱 현장 관리' };
function rmCardHtml() {
  return '<div class="card"><h2>메이드별 · 배정 변경 <small>정비 레포트 관리자와 같은 화면</small></h2>' +
    '<p class="note" style="margin:0 0 12px">메이드별 진행 · 시간 정해진 객실 · 단체 · 객실 메모를 보고, 메이드 화면으로 들어가 대신 처리해요. 배정 변경에서는 추가 · 제외 · 교환 내역과 시트 대조를 봐요.</p>' +
    '<div class="btn2"><button class="big-btn" data-rm="today">👩 메이드별 현황</button><button class="big-btn sec" data-rm="assign">🔁 배정 변경 · 대조</button></div></div>';
}
let NT = null;
function fieldHtml() {
  if (!NT) NT = setupNotice({ S, esc, ymd, addDays, md, draw: () => draw(), who: () => (admin ? admin.label : '') });
  return formsCardHtml() + uniesCardHtml() + clockCardHtml() + (isHk() ? '' : weekCardHtml()) + (isHk() ? '' : otCardHtml()) + (isHk() ? '' : signCardHtml()) + NT.html() + fieldRmHtml();
}
// 🗂 문서 양식 (12/26 소장님): 자주 출력하는 서류 모음 — hub/forms/. 첫 화면은 한 묶음 5칸을 지키려고 여기에 둠. 하우스키퍼도 열람
function formsCardHtml() {
  return '<div class="card lk"><h2>🗂 문서 양식 <small>눌러서 바로 출력</small></h2>' +
    '<p class="note" style="margin:0 0 12px">경위서 · 시말서, 사우나 · 미화 · 외주 · 정비보조 일용직 출근부, 사우나 체크리스트, 앵글 라벨을 골라 바로 인쇄해요.</p>' +
    '<a class="big-btn" href="./forms/" style="display:flex;align-items:center;justify-content:center;text-decoration:none">문서 양식 열기</a></div>';
}
// 🕗 관리자 OT 적기 (1/1 소장님): 게시판 대신 관리자가 직접 — hub/ot/ (휴대폰). 확인 · 이월은 결산 「관리자 대휴, OT」
function otCardHtml() {
  return '<div class="card lk"><h2>🕗 관리자 OT 적기 <small>소장, 부소장, 파트장</small></h2>' +
    '<p class="note" style="margin:0 0 12px">OT 한 시간을 그날 바로 적어요. 소장님이 확인하면 8시간마다 대휴 1일이 생겨요.</p>' +
    '<a class="big-btn" href="./ot/" style="display:flex;align-items:center;justify-content:center;text-decoration:none">OT 적기 열기</a></div>';
}
// ✍️ 서명 받기 (12/13 소장님): 교육 참석 · 공지 확인 · 서약 동의 서명을 근로자 휴대폰으로 받아 보관 — hub/sign/ (sign_req · 규칙 v47, 소장 · 부소장만)
function signCardHtml() {
  return '<div class="card lk"><h2>✍️ 서명 받기 <small>교육 · 공지 · 서약</small></h2>' +
    '<p class="note" style="margin:0 0 12px">링크 · QR을 보내면 근로자가 휴대폰에서 이름을 고르고 손가락으로 서명해요. 룸메이드는 정비 레포트에 알림이 떠요. 누가 아직인지 보고, 서명부를 인쇄 · PDF로 보관해요.</p>' +
    '<a class="big-btn" href="./sign/" style="display:flex;align-items:center;justify-content:center;text-decoration:none">서명 받기 열기</a></div>';
}
// 📝 유니에스 일일업무보고 (12/4 소장님): 오후 4시 이후 보고 한 장 — 정비보고서 화면을 ?view=unies 로 (jbr/unies.js). 노트북도 이 창 그대로 (정비보고서 따로 창을 덮지 않게)
function uniesCardHtml() {
  return '<div class="card lk"><h2>📝 유니에스 일일업무보고 <small>오후 4시 이후</small></h2>' +
    '<p class="note" style="margin:0 0 12px">정비수 · 룸메이드 출근 · 인당은 정비보고서에서, 하우스키퍼 출근은 근무 스케줄에서 저절로 채워져요. ✏ 수정으로 고친 값은 그대로 남아요.</p>' +
    '<a class="big-btn" href="./jbr/?view=unies" style="display:flex;align-items:center;justify-content:center;text-decoration:none">보고서 열기</a></div>';
}
// 🕘 룸메이드 출퇴근 이력 (12/9 소장님): 정비 레포트 [출근하기] · [퇴근] 기록을 따로 확인 (근태현황 구조는 그대로) — hub/clock/
function clockCardHtml() {
  return '<div class="card lk"><h2>🕘 룸메이드 출퇴근 이력 <small>정비 레포트 출근 · 퇴근</small></h2>' +
    '<p class="note" style="margin:0 0 12px">날짜별 · 사람별 출근 · 퇴근 시각과 고친 기록을 보고, 엑셀 · PDF로 받아요. 켜기 · 시작 날짜도 여기서 정해요.</p>' +
    '<a class="big-btn" href="./clock/" style="display:flex;align-items:center;justify-content:center;text-decoration:none">출퇴근 이력 보기</a></div>';
}
// 📊 주간회의 보고 (12/6 소장님): 목요일 작성 · 금요일 TV 발표 — 정비보고서 화면을 ?view=week 로 (jbr/week.js). 숫자 자동 · 업무 이월 · PDF
function weekCardHtml() {
  return '<div class="card lk"><h2>📊 주간회의 보고 <small>목요일 작성 · 금요일 발표</small></h2>' +
    '<p class="note" style="margin:0 0 12px">정비 실적 · 인당 · 총원 · 정비보조 · 진도율은 저절로 채워지고(직접 고칠 수도 있어요), 업무는 지난주 「차주」가 금주로 넘어와요. 발표 화면과 PDF로 내보내요.</p>' +
    '<a class="big-btn" href="./jbr/?view=week" style="display:flex;align-items:center;justify-content:center;text-decoration:none">주간회의 준비 열기</a></div>';
}
function fieldRmHtml() {
  const e = view.st && Array.isArray(view.st.errs) ? view.st.errs.length : 0;
  return '<div class="card lk"><h2>📱 정비 레포트 관리 <small>정비 레포트 관리자와 같은 화면</small></h2>' +
    '<ul class="st" style="margin:0 0 12px">' + [['📢', '공지 확인', '공지별로 누가 아직 확인 안 했는지'], ['👫', '2인 1조', '부부 메이드 짝 정하기'], ['📲', '휴대폰 등록', '메이드 휴대폰 등록 보기 · 잘못 등록한 것 해제'],
      ['📵', '휴대폰 오류', e ? '오늘 ' + e + '건 있어요' : '오늘 없음']].map(x => '<li class="' + (x[1] === '휴대폰 오류' && e ? 'wait' : '') + '"><span style="font-size:17px">' + x[0] + '</span><div><b>' + x[1] + '</b><span>' + esc(x[2]) + '</span></div></li>').join('') + '</ul>' +
    '<button class="big-btn" data-rm="set">정비 레포트 관리 열기</button>' +
    '<p class="note">연차 · 휴대폰 승인은 📋 연차 관리에서 해요.</p></div>';
}
function openRm(tab) {
  if (!admin || document.getElementById('rmp') || !RM_T[tab]) return;
  const p = document.createElement('div'); p.className = 'vp'; p.id = 'rmp'; p.style.overflow = 'hidden';
  p.innerHTML = '<div class="act-bar"><b>' + RM_T[tab] + '</b><span id="rmmsg">여는 중…</span><button class="vp-x" data-rmclose="1" aria-label="닫기">✕</button></div>' +
    '<iframe id="rmf" title="' + RM_T[tab] + '" src="' + new URL('../rm/?hub=' + tab, import.meta.url).href + '"></iframe>';
  document.body.appendChild(p); document.body.classList.add('sb-lock');
  try { history.pushState({ rmp: 1 }, ''); } catch (e) {}   // 휴대폰 '뒤로' = 이 창 닫기
  p.querySelector('iframe').addEventListener('load', () => { const m = document.getElementById('rmmsg'); if (m) m.textContent = ''; });
}
function closeRm() { if (history.state && history.state.rmp) { history.back(); return; } closeRmNow(); }   // ✕ = 뒤로와 같게 (기록 한 칸 정리)
window.addEventListener('popstate', () => { if (document.getElementById('rmp') && !(history.state && history.state.rmp)) closeRmNow(); });
function closeRmNow() { const p = document.getElementById('rmp'); if (!p) return; p.remove(); document.body.classList.remove('sb-lock'); reload(true); }   // 닫으면 정비 레포트 구독도 같이 끊김
// ---------- 📣 고객만족도 VOC (2단계 ③)
let VOC = null, vocOpen = false, vocToast = null;
function vocSay(msg) {
  let t = document.getElementById('vptoast');
  if (!t) { t = document.createElement('div'); t.id = 'vptoast'; t.className = 'vp-toast'; document.body.appendChild(t); }
  t.textContent = msg; t.hidden = false; clearTimeout(vocToast); vocToast = setTimeout(() => { t.hidden = true; }, 3500);
}
function vocDraw() {
  const box = document.getElementById('vocin'); if (!box || !vocOpen || !VOC) return;
  const sc = document.getElementById('vp'), y = sc ? sc.scrollTop : 0;
  const ae = document.activeElement, keep = ae && ae.id === 'voctxt' ? { a: ae.selectionStart, b: ae.selectionEnd, st: ae.scrollTop } : null;   // 글 붙여넣는 중에 다시 그려져도 커서 유지
  box.innerHTML = VOC.html();
  if (sc) sc.scrollTop = y;
  if (keep) { const el = document.getElementById('voctxt'); if (el) { el.focus(); try { el.setSelectionRange(keep.a, keep.b); } catch (e) {} el.scrollTop = keep.st; } }
}
async function openVoc() {
  if (!admin) return;
  try {
    if (!VOC) {
      const m = await import(new URL('../rm/app/voc.js?v=' + VER, import.meta.url).href);
      VOC = m.setupVoc({ S, esc, say: vocSay, today: () => ymd(), update: vocDraw, render: vocDraw, isAdm: () => !!admin && vocOpen, who: () => (admin ? admin.label : '') });
    }
  } catch (e) { UI.say('VOC 화면을 못 불러왔어요: ' + (e && e.message || e)); return; }
  vocOpen = true;
  const p = document.createElement('div'); p.className = 'vp'; p.id = 'vp';
  p.innerHTML = '<div class="vp-in"><div class="vp-head"><h2>📣 고객만족도 VOC</h2><button class="vp-x" data-vclose="1" aria-label="닫기">✕</button></div><div id="vocin"></div></div>';
  document.body.appendChild(p); document.body.classList.add('sb-lock');
  vocDraw();
}
function closeVoc() {
  vocOpen = false;
  try { VOC && VOC.stop(); } catch (e) {}   // 닫으면 voc 구독도 끊음 (읽기 아끼기)
  const p = document.getElementById('vp'); if (p) p.remove(); document.body.classList.remove('sb-lock');
}
async function openAssignUI(view) {
  try { const m = await import(new URL('./assignui.js?v=' + VER, import.meta.url).href); m.openAssign({ S, esc, ymd, addDays, md, logErr, admin: () => admin, user: () => user, upload: (o, after) => { up = { file: o.file, date: o.date, res: o.res, buf: null, after }; goSec('work', 'up'); draw(); upSend(true); scrollUp(); } }, { view }); }
  catch (e) { UI.say('자동 배정 화면을 못 불러왔어요: ' + (e && e.message || e)); }
}
// 📱 메이드 휴대폰 보내기 (11/28 A안): 정비보고서 창 「📱 보내기」 → ?embed=send&d=날짜 → 지금 정비보고서 그대로 올리기 (보고서 올리기 화면에서 진행 · 완료 표시)
async function sendFromJbr(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { UI.say('날짜를 모르겠어요'); return; }
  try { const m = await import(new URL('./assignui.js?v=' + VER, import.meta.url).href);
    await m.sendJbr({ S, esc, ymd, addDays, md, logErr, admin: () => admin, user: () => user, upload: (o, after) => { up = { file: o.file, date: o.date, res: o.res, buf: null, after }; goSec('work', 'up'); draw(); upSend(true); scrollUp(); } }, date); }
  catch (e) { UI.say('보내지 못했어요: ' + (e && e.message || e)); }
}
// 📝 배정 의견 (2026-11-19): 하우스맨 의견 → 매일 오전 10시 점검이 답 (asgnote.js · asg_notes)
async function openAsgNotes() {
  try { const m = await import(new URL('./asgnote.js?v=' + VER, import.meta.url).href); m.openNotes({ S, esc, ymd, addDays, md, admin: () => admin, user: () => user }); }
  catch (e) { UI.say('배정 의견 화면을 못 불러왔어요: ' + (e && e.message || e)); }
}
function assignCardHtml() {
  return '<div class="card"><h2>🧩 자동 배정 <small>시험 · 하우스키퍼와 대조</small></h2><p class="note" style="margin:0 0 12px">정비보고서 초안(또는 하우스키퍼 완성본)을 넣고 출근자·인계 유닛을 맞추면 엔진이 배정안을 만들어요. 완성본을 넣으면 하우스키퍼 배정과 바로 비교해요. 아직 메이드 휴대폰에는 안 올라가요.</p>' +
    '<div class="btn2"><button class="big-btn" data-asg="1">자동 배정 열기</button><button class="big-btn sec" data-asg="blocks">🚧 장기 미정비</button></div>' +
    '<button class="big-btn sec" style="margin-top:8px" data-asg="notes">📝 배정 의견 · 답 보기</button></div>';
}
// 🔍 객실 인스펙션 (2026-11-15 ① 새 구조) — 따로 쪽(insp/): 찍고 → 사진마다 지적 → 카톡 한 장 이미지. 점검자 공용 계정도 들어옴
function inspCardHtml() {
  return '<div class="card lk"><h2>🔍 객실 인스펙션</h2><p class="note" style="margin:0 0 12px">사진을 찍고 사진마다 지적 한 줄 → 수정완료/재정비 → 카톡에 사진+글 한 장 이미지로 공유. 메이드별 지적이 쌓여요. 파트장·하우스맨은 점검자 공용 비밀번호로 같은 주소에 들어와요.</p>' +
    '<a class="big-btn linkbtn" href="./insp/">인스펙션 열기</a>' + (admin && !admin.hk ? '<button class="big-btn sec" style="margin-top:8px" data-pinchg="insp">🔒 인스펙션 비밀번호 바꾸기</button>' : '') + '</div>';
}
function vocCardHtml() {
  return '<div class="card lk"><h2>📣 고객만족도 VOC</h2><p class="note" style="margin:0 0 12px">카톡으로 받은 고객만족도 공유 글을 붙여넣으면 건별로 나누고 마지막 정비자를 찾아요. 「룸메이드별 약점」에서 사람마다 되풀이되는 정비 문제를 봐요. 정비 레포트 VOC 메뉴와 같은 자료예요.</p>' +
    '<button class="big-btn" data-voc="1">VOC 열기</button></div>';
}
function statusHtml() {
  const v = view.st;
  let h = '<div class="card"><h2>오늘 한눈에 <button class="ref" data-ref="1">' + (view.busy ? '읽는 중…' : '↻ 새로 고침') + '</button></h2>';
  if (!v) return h + '<p class="note" style="margin:0">읽는 중…</p></div>';
  const L = statusItems(v), nb = L.filter(x => x.lv === 'bad').length, nw = L.filter(x => x.lv === 'wait').length;
  h += '<div class="sum">' + (nb ? '<span class="pill bad">확인 필요 ' + nb + '</span>' : '') + (nw ? '<span class="pill wait">주의 ' + nw + '</span>' : '') +
    (!nb && !nw ? '<span class="pill ok">모두 정상</span>' : '') + '<span class="pill" style="background:var(--tile);color:var(--muted)">' + hm(view.at) + ' 기준</span></div>';
  h += '<ul class="st">' + L.sort((a, b) => ({ bad: 0, wait: 1, info: 2, ok: 3 }[a.lv] - { bad: 0, wait: 1, info: 2, ok: 3 }[b.lv])).map(x =>
    '<li class="' + x.lv + '"><span style="font-size:17px;color:inherit">' + (x.lv === 'bad' ? '❗' : x.lv === 'wait' ? '⏳' : x.lv === 'info' ? 'ℹ️' : '✅') + '</span><div><b>' + esc(x.title) + '</b>' + (x.sub ? '<span>' + esc(x.sub) + '</span>' : '') + (x.clr && x.clr.length && admin ? '<button class="ref" style="margin-top:6px" data-autoclr="' + esc(x.clr.join(',')) + '">알림 지우기</button>' : '') + '</div></li>').join('') + '</ul></div>';
  return h;
}
function progHtml() {
  const v = view.st;
  if (!v) return '';
  const p = progress(v);
  let h = '<div class="card hero"><h2>오늘 정비 진행 <small>' + (p.last ? '마지막 완료 ' + hm(p.last) : '') + '</small></h2>';
  if (p.err) h += '<p class="err">완료 기록을 못 읽었어요: ' + esc(p.err) + '</p>';
  if (!p.total) return h + '<p class="note" style="margin:0">오늘 정비보고서가 올라오면 진행률이 나와요. 지금까지 완료 ' + p.doneU + '실.</p></div>';
  return h + '<div class="prog"><div class="big">' + p.pct + '%<small>' + p.doneU + ' / ' + p.total + '실</small></div><div class="bar"><i style="width:' + p.pct + '%"></i></div></div>' +
    '<div class="kv"><div><b>' + (p.total - p.doneU > 0 ? p.total - p.doneU : 0) + '</b><span>남은 실</span></div><div><b>' + (p.maids || '-') + '</b><span>근무 메이드</span></div><div><b>' + p.issue + '</b><span>이상 보고</span></div></div>' +
    '<p class="note">정비보고서 올린 배정 기준이에요 (근무 중 추가·제외는 빠짐). 메이드별로는 정비 레포트 → 오늘 현황에서 봐요.</p></div>';
}
function exHtml() {
  const v = view.st;
  if (!ex.at || ex.d !== ymd()) return '<div class="card"><h2>더티 · 정비보조</h2><p class="note" style="margin:0">읽는 중…</p></div>';
  return '<div>' + dirtyHtml(Object.assign({}, v || {}, { rows: ex.rows, rm: ex.rm, sa: ex.sa })) + '</div><div>' + dreqHtml(ex.req, ex.rows) + actsHtml({ acts: ex.acts }) + '</div>';
}
// ---------- 🧾 입퇴사 진행 (2026-11-18, 입퇴사 서류 부분 연결)
// 입퇴사 앱(HrStaff.gs)이 1시간마다 staff/{id} 로 보내는 기본 정보만 씀. 서류·주민번호·사진은 입퇴사 앱에만 있음
// 읽기 아끼기: 명단 전체를 받지 않고 '입사 진행'인 분 + 퇴사일이 최근 30일 이후인 분만 골라 읽음
const HR_URL = '../unies-contract/';
// 🙈 입퇴사 서류 버튼 잠시 숨김 (11/27 소장님: 모두 비노출, 소장님도) — 다시 보이게 할 땐 false 로
const HR_HIDE = true;
function hrLoad(d) {
  return Promise.all([
    safe(S.getQuery('staff', [['status', '==', '입사 진행']])),
    safe(S.getQuery('staff', [['left', '>=', addDays(d, -30)]]))
  ]).then(([a, b]) => {
    if (a && a.__err) return a;
    if (b && b.__err) return b;
    const one = x => Object.assign({ id: x.id }, x.data || {});
    const join = a.map(one).sort((x, y) => String(x.hired || '9').localeCompare(String(y.hired || '9')));
    const lv = b.map(one).filter(p => p.status !== '퇴사' && p.left);   // past = 사직서 퇴사일 지남 → 퇴사로 봄 (12/21)
    return {
      join,
      soon: lv.filter(p => p.left >= d).sort((x, y) => x.left.localeCompare(y.left)),
      past: lv.filter(p => p.left < d).sort((x, y) => x.left.localeCompare(y.left))
    };
  });
}
function hrHtml(v) {
  const open = HR_HIDE ? '' : '<a class="big-btn sec linkbtn" style="margin-top:12px" href="' + HR_URL + '" target="_blank" rel="noopener">🧾 입퇴사 서류 열기 <small style="font-weight:600;color:var(--muted);margin-left:6px">새 창</small></a>' +
    '<p class="note">안 열리고 「현재 파일을 열 수 없습니다」가 나오면, 크롬 <b>시크릿 창</b>이나 <b>「해운대객실」 프로필</b>에서 열어 주세요. (크롬에 구글 계정이 여러 개 로그인돼 있으면 생기는 문제예요)</p>';
  let h = '<div class="card hr-now"><h2>🧾 입퇴사 진행 <small>1시간마다 갱신</small></h2>';
  const r = v.hr;
  if (!r) return h + '<p class="note" style="margin:0">읽는 중…</p>' + open + '</div>';
  if (r.__err) return h + '<p class="err">직원 명단을 못 읽었어요: ' + esc(r.__err) + '</p>' + open + '</div>';
  const d = v.d, dd = x => { const n = Math.round((Date.parse(x + 'T00:00:00Z') - Date.parse(d + 'T00:00:00Z')) / 864e5); return n === 0 ? '오늘' : n > 0 ? n + '일 남음' : -n + '일 지남'; };
  const row = (p, sub) => '<li><b>' + esc(p.name || '(이름 없음)') + '</b><span>' + esc([p.job, sub].filter(Boolean).join(' · ')) + '</span></li>';
  h += '<div class="kv"><div><b>' + r.join.length + '</b><span>입사 진행</span></div><div><b>' + r.soon.length + '</b><span>퇴사 예정</span></div>' +
    '<div><b>' + r.past.length + '</b><span>최근 퇴사</span></div></div>';
  if (!r.join.length && !r.soon.length && !r.past.length) h += '<p class="note ds-empty">입사 진행 중이거나 퇴사 예정인 분이 없어요. 입퇴사 서류 앱의 바뀐 내용은 1시간 안에 여기 나와요.</p>';
  if (r.join.length) h += '<h3 class="hrh">입사 진행 <small>서류 링크를 보냈고 아직 제출 전</small></h3><ul class="hrl">' + r.join.map(p => row(p, p.hired ? '입사 ' + md(p.hired) : '')).join('') + '</ul>';
  if (r.soon.length) h += '<h3 class="hrh">퇴사 예정</h3><ul class="hrl">' + r.soon.map(p => row(p, '퇴사 ' + md(p.left) + ' (' + dd(p.left) + ')')).join('') + '</ul>';
  if (r.past.length) h += '<h3 class="hrh">최근 퇴사 <small>사직서 퇴사일이 지나 자동으로 퇴사로 봐요 (30일까지 보임)</small></h3><ul class="hrl">' + r.past.map(p => row(p, '퇴사 ' + md(p.left) + ' (' + dd(p.left) + ')')).join('') + '</ul>';
  return h + open + '</div>';
}
// 🛎️ 하우스키퍼 (11/21): 첫 화면 칸 → 안쪽에서 야간 업무 보고서 · 근무 스케줄 보기(11/22, sched/view.html) · 근무 스케줄 편성(sched/, 소장·부소장에게만 보임) · 연차 현황 고르기 (다른 칸과 같은 방식)
// 🗓️ 근무 스케줄이 새로 확정됐는데 이 휴대폰에서 아직 안 열어 봤으면 NEW (보기 화면 sched/view.html 이 열 때 hksv_seen 을 적음)
function schedNew(v) {
  const lc = v && v.hs && !v.hs.__err && v.hs.lastConf;
  let seen = 0; try { seen = Number(localStorage.getItem('hksv_seen') || 0); } catch (e) {}
  return lc && Number(lc.at) > seen ? lc : null;
}
function hkSecHtml() {
  const n = view.st ? nightWait(view.st).length : 0, sn = schedNew(view.st);
  return '<div class="card"><h2>무엇을 열까요?</h2><div class="go-grid">' +
    // 📣 HK 배정 · 인계사항 (11/25): 첫 화면 칸 대신 하우스키퍼 칸 안에만 (하우스키퍼 계정은 보기 전용 · rmsched_hk 규칙 v30)
    '<a class="go" href="./rmsched/#hk"><span class="ic">📣</span><b>HK 배정 · 인계사항</b><span>방배정 · 정비 예상 · 정비보조 명단 · 야간조 인계 (실시간' + (isHk() ? ', 보기 전용)' : ')') + '</span></a>' +
    '<a class="go" href="./hkho/"><span class="ic">📝</span><b>하우스키핑 인수인계</b><span>주간 · 야간 인계 · 이어받은 일 · 난방 · 지시등 · 기간 공지</span></a>' +   // 11/26 엑셀 인수인계서 → 앱
    '<a class="go" href="./jbr/" data-jbrwin="1"><span class="ic">📋</span><b>정비보고서</b><span>객실 현황 · 입력 · 결산 4종 — 노트북은 따로 새 창</span></a>' +   // 11/26 정비보고서 앱 1단계 · 11/27 노트북은 새 창(오더테이커가 다른 메뉴 안 건드리게)
    '<a class="go" href="./night/"><span class="ic">🌙</span><b>야간 업무 보고서' + (n ? ' <i class="hm-bd wait" style="position:static;margin-left:4px">승인 ' + n + '</i>' : '') + '</b><span>야간 근무 보고 · 확인 · 인쇄</span></a>' +
    (admin && !isHk() ? '<a class="go" href="./sched/"><span class="ic">✏️</span><b>근무 스케줄 편성</b><span>편성 · 수정 · 확정 · 엑셀 · 인쇄</span></a>' : '') +
    '<a class="go" href="./sched/view.html' + (sn ? '#' + sn.ym : '') + '" style="position:relative"><span class="ic">🗓️</span><b>근무 스케줄</b><span>스케줄 확인 · 휴무신청 · 누적 현황</span>' +
      (sn ? '<i class="hm-bd new" title="' + esc(Number(sn.ym.slice(5)) + '월 스케줄이 새로 확정됐어요') + '">NEW</i>' : '') + '</a>' +
    '<button class="go" data-hkleave="1"><span class="ic">📅</span><b>연차 현황</b><span>이름 고르고 본인 비밀번호 4자리 → 내 연차</span></button></div></div>' +
    // 📝 매일 기록 (12/14): 수불서 첨부 서류 중 생수 · 폐기 체크리스트(수불서 이름 '폐기 린넨', 12/14 오염린넨→폐기 체크리스트) · 냉장고TV — 하우스키퍼가 여기서 적으면 수불서에 그대로 (subul/?doc=…, 규칙 v49)
    '<div class="card"><h2>📝 매일 기록 <small>여기서 적으면 수불서에 바로 들어가요</small></h2><div class="go-grid">' +
    '<a class="go" href="./subul/?doc=water" style="position:relative"><span class="ic">💧</span><b>생수 입출고</b><span>날마다 입고 · 출고 · 재고 · 투입처</span>' + (DC || (DC = setupDaily({ S, draw: () => draw(), ver: VER }))).badge() + '</a>' +
    '<a class="go" href="./subul/?doc=linen"><span class="ic">🧺</span><b>폐기 체크리스트</b><span>날짜별 품목 훼손 · 오염 수량</span></a>' +
    '<a class="go" href="./subul/?doc=tvfr"><span class="ic">📺</span><b>냉장고 · TV 현황</b><span>객실별 기종 · 교체했을 때</span></a>' +
    // 12/16: 고객 대여물품 (수불서 att_rent, 규칙 v50) — 전수조사에서 보관 장소 · A/S · 대여처를 고르면 종합 수량이 저절로
    '<a class="go" href="./subul/?doc=rent"><span class="ic">🧳</span><b>고객 대여물품</b><span>보관 장소 · 대여 · A/S 바뀔 때</span></a></div></div>';
}
function linksHtml() {
  return '<div class="card"><h2>현장 앱 <small>같은 로그인으로 열려요</small></h2><div class="go-grid">' +
    LINKS.filter(l => FIELD.indexOf(l.href) >= 0 && !((isHk() || HR_HIDE) && l.href === '../unies-contract/')).map(l => '<a class="go" href="' + l.href + '"' + (l.tab ? ' target="_blank" rel="noopener"' : '') + '><span class="ic">' + l.ic + '</span><b>' + esc(l.t) + '</b><span>' + esc(l.s) + '</span></a>').join('') + '</div></div>';
}
// 면담 기록 (12/26 소장님: 2027년부터 근로자 면담을 기록으로) — hub/talk/ (talks · 규칙 v60, 소장 · 부소장만). 인사 화면 4자리 뒤에 둠
function talkCardHtml() {
  if (isHk()) return '';
  return '<div class="card lk"><h2>📝 면담 기록 <small>소장 · 부소장만</small></h2>' +
    '<p class="note" style="margin:0 0 12px">면담 내용을 쓰고 그 자리에서 손가락 서명을 받아 보관해요. 서명 뒤에는 내용이 잠기고, A4로 뽑거나 사람별 이력을 한 장으로 볼 수 있어요.</p>' +
    '<a class="big-btn" href="./talk/" style="display:flex;align-items:center;justify-content:center;text-decoration:none">면담 기록 열기</a></div>';
}
function staffHtml() {
  return '<div class="card lk"><h2>👥 전 파트 직원 명단</h2><p class="note" style="margin:0 0 12px">룸메이드 · 정비보조 · 미화 · 사우나 · 하우스맨 · 오더테이커를 한곳에서 봐요. 입사일 · 근속 · 재직/퇴사.<br>파트별 관리는 각 앱에서 해도 되고, 여기서 고쳐도 같은 명단이에요.</p>' +
    '<button class="big-btn" data-staff="1">명단 열기</button></div>' +
    (isHk() ? '' : '<div class="card lk"><h2>📄 종이 사직서 반영</h2><p class="note" style="margin:0 0 12px">사직서를 종이로 받은 분이에요. 이름과 퇴사일만 붙여 넣으면 연차 대장, 직원 명단, 근태현황, 결산 입퇴사 현황에 한 번에 들어가요.</p>' +
    '<button class="big-btn" data-paperq="1">이름 · 퇴사일 넣기</button></div>');
}
// ---------- 📊 결산 (2026-11-19): close.js — 연차 대장 길 · supatt.js — 📅 정비보조 근태현황(12/1, 예전 월 출역표) · handatt.js — 사우나 · 미화 근태. 하우스키퍼에겐 안 보임 (출퇴근 기록)
let CL = null, CLG = null, CSA = null, MGO = null, HA = null, DC = null;   // CLG = 결산마감 특이사항 (closing.js · 2026-11-19)
// ---------- 첫 화면 · 안쪽 화면 (2026-11-18-4)
// 주소 끝 # 로 어느 화면인지 나눔: '' 첫 화면 · #work(/now|up|dirty) · #quality · #people · #assign · #apps
const SECS = {
  work: { ic: BROOM, t: '오늘 정비', tabs: [['now', '상황'], ['up', '보고서 올리기'], ['dirty', '더티 · 활동']] },   // 11/27 소장님: 자동 배정 탭 뺌 → 📑 정비보고서 창의 「🧩 자동 배정」에서 (같은 화면을 ?embed=asg 로 엶)
  quality: { ic: '🔍', t: '품질 관리' },
  people: { ic: '👥', t: '인사' },
  field: { ic: '📱', t: '현장 관리' },
  close: { ic: '📊', t: '결산' },
  meal: { ic: '🍚', t: '주간 식단' },
  hk: { ic: '🛎️', t: '하우스키퍼' },
  cs: { ic: '🧽', t: '미화 / 사우나' },   // 12/5 소장님: 미화 · 사우나 근무 편성 (misched/) — 안에 미화 스케줄 · 사우나 스케줄
  apps: { ic: '🔗', t: '현장 앱 열기' },
  stock: { ic: '📦', t: '재고 · 수불' }   // 12/20 재고조사 + 수불서 한 칸
};
// 📊 결산 안 항목 (12/1 소장님: 결산을 누르면 항목이 나열되고, 결산별로 골라 들어가게) — #close = 목록 · #close/<k> = 그 항목만
const CLOSE_ITEMS = [
  { k: 'notes', ic: '📋', t: '결산마감 특이사항', s: '특이사항 · 입퇴사 현황 · 근속 도래 · 마감' },
  { k: 'sup', ic: '📅', t: '정비보조 근태현황', s: '정비 지원 앱 출퇴근 → 근태표 · 검수 · 엑셀' },
  { k: 'hand', ic: '🧖', t: '사우나 · 미화 근태현황', s: '수기 출근부 사진 → 판독 · 확인 · 엑셀' },
  { k: 'mgr', ic: '🕗', t: '관리자 대휴, OT', s: 'OT 8시간 = 대휴 1일, 확인하면 다음 달까지 자동 이월' },   // 1/1 소장님 대휴 현황표 (mgrot.js)
  { href: './jbr/', win: 1, ic: '📑', t: '룸메이드 결산', s: '정비보고서 결산 탭 · 객실정비현황 · 근태현황 · 시상' },
  { href: './jbr/?close=out', win: 1, ic: '👥', t: '외주 룸메이드 근태현황', s: '그루 인사이트 · 날짜별 정비수, 근무일수 · 엑셀' },   // 1/1 소장님 (정비보고서 결산 「외주 근태현황」 탭으로 바로)
  { href: './jbr/?close=exc', win: 1, ic: '📈', t: '초과정비수', s: '정비수 · 룸메이드 · 정비보조 인원 → 일일 적정 · 초과 정비수 · 엑셀' },   // 12/1 소장님 10월 양식 (정비보고서 결산 「📈 초과정비수」 탭으로 바로)
  { href: './leave/', ic: '🗂️', t: '연차 대장', s: '룸메이드 연차 대장 (A4 가로) · 월별 잔여 안내' }
];
let closeFromMenu = false;
const TILES = [
  { g:0,o:0,k:'clean', go: 'work', ic: BROOM, t: '오늘 정비', s: '메이드 현황 · 더티 배분' },
  { g:0,o:1,k:'doc', href: './jbr/', win: 1, ic: '📑', t: '정비보고서', s: '객실 현황 · 결산 · 엑셀' },   // 11/27 소장님: 하우스키퍼 안 → 메인 큰 버튼 (중요 · 자주 들어감)
  { g:2,o:0,k:'check', go: 'quality', ic: '🔍', t: '품질 관리', s: '인스펙션 · VOC' },
  { g:1,o:1,k:'leave', href: './leave/', ic: '📋', t: '룸메이드 연차 · 근무', s: '연차 · 신청서 승인' },
  { g:1,o:0,k:'cal', href: './rmsched/', ic: '🗓️', t: '룸메이드 스케줄', s: '주간 편성 · 휴무' },   // 11/25 부소장 Claude 제작 (rmsched/{cfg | 월요일 | hol-연도}, 규칙 v29 isBoss)
  { g:1,o:4,k:'bed', href: './floors/', ic: '🛏', t: '층별 담당 현황', s: 'A키 · B키 · 린넨실 사용자' },   // 12/7 Claude 제작 (floors/current, 규칙 v39 — 하우스키퍼는 보기만)
  { g:1,o:3,k:'people', go: 'people', ic: '👥', t: '인사', s: '입퇴사 · 면담 · 직원 명단' },
  { g:0,o:2,k:'bell', go: 'hk', ic: '🛎️', t: '하우스키퍼', s: '야간 보고서 · 근무 · 연차' },
  { g:1,o:2,k:'drop', go: 'cs', ic: '🧽', t: '미화 / 사우나', s: '스케줄 · 캐셔 휴무' },
  { g:0,o:4,k:'key', href: './keys/', ic: '🔑', t: '플로어 키', s: '키 서명 · 오후 대조' },
  { g:0,o:3,k:'bag', href: './lost/', ic: '🧳', t: '습득물', s: '관리대장 · 귀중품' },
  // 12/20 소장님 「합쳐」: 재고조사 + 객실/사우나 수불서 → 한 칸 「재고, 수불」 (관리와 결산이 6칸이라 낮은 화면에서 넘침) — 누르면 둘 중 고르기 (#stock). 하우스키퍼는 수불서를 안 보므로 재고조사로 바로
  { g:2,o:1,k:'box', go: 'stock', ic: '📦', t: '재고 · 수불', s: '재고조사 · 객실/사우나 수불서' },
  { g:2,o:2,k:'site', go: 'field', ic: '📱', t: '현장 관리', s: '문서 양식 · 보고 · 공지' },
  { g:2,o:3,k:'sum', go: 'close', ic: '📊', t: '결산', s: '근태 · 룸메이드 결산 · 연차' },
  { g:2,o:4,k:'link', go: 'apps', ic: '🔗', t: '현장 앱 열기', s: '정비 레포트 · 정비 지원' + (HR_HIDE ? '' : ' · 입퇴사 서류'), wide: 1 }
];
const FIELD = ['../rm/', '../dirty/', '../unies-contract/', './exitw/'];
let route = { sec: '', tab: '' }, fromHome = false;
// 🧩 정비보고서 창 안에서 여는 허브 (11/27): ?embed=asg | notes | blocks → 로그인되면 그 창을 바로 엶. 자동 배정을 사용자가 닫으면(올리는 중 아니면) 정비보고서 창에 알려서 겹창을 닫음
const EMBQ = new URLSearchParams(location.search).get('embed') || '';
let EMBED = EMBQ || (/^#(assign|work\/asg)/.test(location.hash) ? 'asg' : ''), embedDone = false;
window.__hubBusy = () => !!(up && (up.sending || (up.res && !up.sent)));
function embedOpen() {
  if (!EMBED || embedDone || !admin) return; embedDone = true; if (EMBQ) document.body.classList.add('embed');
  if (EMBED === 'notes') { openAsgNotes(); return; }
  if (EMBED === 'send') { sendFromJbr(new URLSearchParams(location.search).get('d') || ''); return; }
  openAssignUI(EMBED === 'blocks' ? 'blocks' : '').then(() => { const o = new MutationObserver(() => { if (document.getElementById('asp') || document.querySelector('.vp')) return; if (!EMBQ || window.__hubBusy() || (up && up.sent && !up.sent.done)) return; o.disconnect(); try { window.parent.postMessage({ hub: 'embedclose' }, location.origin); } catch (e) {} }); o.observe(document.body, { childList: true }); });
}
function parseRoute() {
  const m = location.hash.replace(/^#/, '').split('/');
  if (m[0] === 'assign' || (m[0] === 'work' && m[1] === 'asg')) { m[0] = 'work'; m[1] = 'up'; if (!EMBED) EMBED = 'asg'; }   // 예전 자동 배정 주소 → 자동 배정 창을 바로 엶 (11/27 탭 뺌)
  const sec = SECS[m[0]] && !((m[0] === 'people' || m[0] === 'close') && isHk()) ? m[0] : '';
  const tabs = sec && SECS[sec].tabs;
  let tab = tabs && tabs.some(t => t[0] === m[1]) ? m[1] : '';
  if (sec === 'close' && CLOSE_ITEMS.some(x => x.k && x.k === m[1])) tab = m[1];   // 12/1 소장님: 결산 = 항목 목록 → 하나씩 골라 들어감
  if (tabs && !tab) tab = up ? 'up' : tabs[0][0];
  return { sec, tab };
}
function goSec(sec, tab) {
  const h = '#' + sec + (tab ? '/' + tab : '');
  if (location.hash === h) return;
  if (!route.sec) { fromHome = true; location.hash = h; } else location.replace(h);
}
function goHome() {
  if (fromHome) { history.back(); return; }
  posSave(); history.replaceState(null, '', location.pathname + location.search);
  route = parseRoute(); draw(); arrive(true);
}
// 👀 보던 자리 기억 (12/27 소장님): 안쪽 화면 · 습득물 같은 다른 쪽에 갔다가 뒤로 오면 보던 자리로. 새로 들어간 화면은 늘 맨 위. 이 창에서 30분 동안만
let want = null, wantT = 0, navTo = '';
const posAll = () => { try { return JSON.parse(sessionStorage.getItem('hub_pos') || '{}') || {}; } catch (e) { return {}; } };
function posSave() { if (want !== null || !admin) return; const P = posAll(); P[route.sec + '/' + route.tab] = { y: Math.round(window.scrollY), t: Date.now() }; try { sessionStorage.setItem('hub_pos', JSON.stringify(P)); } catch (e) {} }
function arrive(back) {   // back = 뒤로 온 것. navTo = 아래 메뉴 줄에서 고른 곳('top' 맨 위 · 'todo' 확인할 것)
  try { if (!(history.state && history.state.seen)) history.replaceState(Object.assign({}, history.state, { seen: 1 }), ''); } catch (e) {}
  const p = posAll()[route.sec + '/' + route.tab], f = navTo; navTo = ''; clearTimeout(wantT);
  want = f === 'todo' ? 'todo' : !f && back && p && Date.now() - p.t < 1800e3 ? p.y : null;
  if (want === null) { window.scrollTo(0, 0); return; }
  wantT = setTimeout(() => { want = null; }, 10000); settle();
}
function settle() {   // 자료를 다 읽어 화면 길이가 찰 때까지 그릴 때마다 다시 맞춤
  if (want === null) return;
  if (want !== 'todo') window.scrollTo(0, want);
  else { const e = document.querySelector('.hm-todo'); if (e) window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 12); else if (view.st) { window.scrollTo(0, 0); UI.say('지금 확인할 것이 없어요.'); } }
  if (view.st) want = null;
}
['touchstart', 'wheel', 'keydown'].forEach(k => window.addEventListener(k, () => { if (want !== null && view.st) want = null; }, { passive: true }));
window.addEventListener('pagehide', posSave);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') posSave(); });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
function navHome(how) { navTo = how; if (route.sec) goHome(); else arrive(false); }
// 📄 정비보고서 연결 (2026-11-21): 오늘 켜져 있을 때만. 조용히 멈추는 게 제일 위험 → 근무 시간(7~18시)에 15분 넘게 소식 없으면 끊김 경고
const RS_URL = '../rm/?link=1';
function rsItems(v, now, H) {
  const r = v.rs; if (!r || r.__err || !r.on || r.day !== v.d) return [];
  const it = (lv, title, sub) => ({ lv, title, sub, href: RS_URL, rs: 1 });
  const gap = Math.round((now - Number(r.at || 0)) / 60000);
  // 12/4 소장님 「진짜 실시간 연동으로」: 서버가 실제 반영 중(5분 안 소식)이면 PC 창은 쉬는 게 정상 → 끊김·대기 경고 안 띄움
  if (srvLive(v, now)) return [];   // 12/4: 서버가 반영 중이면 PC 연결 창 얘기는 아예 안 함 (카드도 숨김)
  if (gap > 15 && H >= 7 && H < 18) return [it('bad', '정비보고서 연결이 ' + gap + '분째 끊겼어요', '오더테이커 PC에서 연결 창이 닫혔거나 PC가 꺼졌어요 · 그동안은 손으로 해 주세요')];
  if (r.state === 'perm') return [it('bad', '정비보고서 폴더를 다시 허락해 주세요', '오더테이커 PC 연결 창에서 "다시 허락하기"')];
  if (r.state === 'stop') return [it('bad', '정비보고서 연결 멈춤', String(r.msg || '').slice(0, 150))];
  if (r.pend) return [it('wait', '정비보고서 변경 ' + r.pend + '건 확인 대기', '연결 창에서 "이대로 반영"을 눌러야 메이드·더티에 들어가요')];
  return [it('ok', '정비보고서 연결됨', hm(r.at) + ' 확인' + (r.fileAt ? ' · 엑셀 저장 ' + hm(r.fileAt) : '') + (r.mode === 'auto' ? ' · 자동 반영' : ' · 확인 후 반영') + (r.diff ? ' · 엑셀과 다름 ' + r.diff : ''))];
}
function rsCardHtml() {
  if (srvLive(view.st || {}, asOf())) return '';   // 12/4 소장님 「연결 창 안 켜도 되면 삭제」 — 서버가 멈췄거나 꺼졌을 때만 비상용으로 보임
  const v = view.st || {}, r = v.rs && !v.rs.__err ? v.rs : null, x = v.d ? rsItems(v, asOf(), Number(seoul().toISOString().slice(11, 13)))[0] : null;
  return '<div class="card"><h2>📄 정비보고서 연결 <small>엑셀 → 앱 자동 반영</small></h2>' +
    (x ? '<p class="' + (x.lv === 'bad' ? 'err' : x.lv === 'wait' ? 'waitbox' : 'okbox') + '">' + (x.lv === 'ok' ? '✅ ' : x.lv === 'bad' ? '❗ ' : '⏳ ') + esc(x.title) + '<br><small>' + esc(x.sub) + '</small></p>'
      : '<p class="note" style="margin:0 0 10px">' + (r && r.on ? '오늘은 아직 연결 소식이 없어요.' : '아직 연결 안 됨.') + ' 오더테이커 PC(크롬)에서 연결 창을 열고 정비보고서 폴더를 한 번 골라 두면, 엑셀에서 바꾼 방(추가·빠짐·재실·시간)이 메이드 화면과 정비보조 더티에 들어가요.</p>') +
    '<a class="big-btn sec" style="display:block;text-align:center;text-decoration:none;margin-top:10px" href="' + RS_URL + '" target="_blank" rel="noopener">연결 창 열기 (새 탭 · 켜 두기)</a></div>';
}
// ☁ 서버 연동 jbrSync (11/28 소장님: 실제 반영 전 비상 장치) — meta/rsync_srv { mode shadow|live|off, runMode, state, at, hold{hash,n,lines}, go } · meta/rsync_cmp(그림자 비교)
//   ① 보류: 20건 넘게 한꺼번에 → 허브에서 확인 후 [반영] (go = hash) ② 멈춤: 5분 넘게 소식 없음 → 빨강 (실제 반영 중이면 PC 연결 창이 대신 맡음) ③ 모드 단추: 소장만
const srvLive = (v, now) => { const r = v && v.srv; return !!(r && !r.__err && r.runMode === 'live' && r.mode === 'live' && now - Number(r.at || 0) < 5 * 60000); };   // rm srvLiveOf 와 같은 뜻
const SRV_MODE = { shadow: '비교만 (PC 연결 창이 반영)', live: '실제 반영 (서버)', off: '꺼짐' };
function srvItems(v, now) {
  const r = v.srv; if (!r || r.__err || !r.at) return [];
  const mode = r.mode === 'live' ? 'live' : r.mode === 'off' ? 'off' : 'shadow', gap = Math.round((now - Number(r.at || 0)) / 60000);
  const it = (lv, title, sub) => ({ lv, title, sub, go: 'work/up' });
  if (mode === 'off') return [];
  if (gap > 5) return [it(mode === 'live' ? 'bad' : 'wait', '☁ 서버 연동이 ' + gap + '분째 멈췄어요', mode === 'live' ? '그동안 메이드 휴대폰 반영이 멈춰요 — 비상: 아래 「📄 정비보고서 연결」 카드에서 오더테이커 PC 연결 창을 열어 두세요' : '비교 기록만 멈춤 — 메이드 휴대폰 반영은 PC 연결 창이 계속 해요')];
  if (r.state === 'hold' && r.hold) return [it('bad', '☁ 서버 반영 보류 — ' + (r.hold.n || 0) + '건이 한꺼번에 바뀌어요', '정비보고서가 크게 바뀌었어요 · 맞으면 오늘 정비 → 보고서 올리기에서 [반영]')];
  return [it('ok', '☁ 서버 연동 · ' + SRV_MODE[mode], hm(r.at) + ' 확인' + (r.state ? ' · ' + ({ ok: '이상 없음', wait: '바뀜 기다림', excel: '엑셀 사본인 날', noplan: '휴대폰에 보내기 전' }[r.state] || r.state) : ''))];
}
function srvCardHtml() {
  const v = view.st || {}, r = v.srv && !v.srv.__err ? v.srv : null;
  const mode = r && r.mode === 'live' ? 'live' : r && r.mode === 'off' ? 'off' : 'shadow', boss = admin && admin.label === '소장';
  const x = r ? srvItems(v, asOf())[0] : null;
  let h = '<div class="card"><h2>☁ 서버 연동 <small>정비보고서 → 메이드 휴대폰 (PC 창 없이)</small></h2>';
  if (!r) return h + '<p class="note" style="margin:0">서버 소식이 아직 없어요 (배포 전이거나 읽기 권한 없음).</p></div>';
  h += '<p class="' + (!x ? 'note' : x.lv === 'bad' ? 'err' : x.lv === 'wait' ? 'waitbox' : 'okbox') + '">' + (x ? (x.lv === 'ok' ? '✅ ' : x.lv === 'bad' ? '❗ ' : '⏳ ') + esc(x.title) + '<br><small>' + esc(x.sub) + '</small>' : '지금 모드: ' + esc(SRV_MODE[mode])) + '</p>';
  if (r.state === 'hold' && r.hold) h += '<div class="waitbox" style="margin:8px 0"><b>보류된 ' + (r.hold.n || 0) + '건</b> <small>(' + hm(r.hold.at) + ')</small><br><small>' + (r.hold.lines || []).slice(0, 12).map(esc).join('<br>') + ((r.hold.lines || []).length > 12 ? '<br>…' : '') + '</small>' +
    '<div class="btn2" style="margin-top:8px"><button class="big-btn" data-srvgo="' + esc(r.hold.hash) + '">맞아요 — 반영</button><button class="big-btn sec" data-ref="1">↻ 다시 보기</button></div><p class="note" style="margin:6px 0 0">아니면 정비보고서를 먼저 고치세요 (고치면 새로 계산해요).</p></div>';
  // 12/20 소장님 「옛 흔적 정리」: 그림자 비교 줄 · 「비교만」 단추 · 「처음 며칠은 PC 창도」 뺌 (12/4부터 실제 반영 — 비교 기록이 안 쌓임). 끄기는 비상용으로 남김
  h += '<p class="note" style="margin:8px 0 4px">모드 ' + (boss ? '(소장님만 바꿀 수 있어요)' : '— 소장 로그인에서만 바꿔요') + '</p><div class="seg2" style="margin:0">' +
    [['live', '실제 반영'], ['off', '끄기 (비상)']].map(([k, l]) => '<button data-srvmode="' + k + '" aria-pressed="' + (mode === k) + '"' + (boss ? '' : ' disabled') + '>' + l + '</button>').join('') + '</div>' +
    '<p class="note" style="margin:6px 0 0">평소엔 「실제 반영」 그대로 두세요. 서버가 5분 넘게 멈추면 위에 빨간 줄이 떠요.</p></div>';
  return h;
}
async function srvAct(t) {
  if (t.hasAttribute('data-srvgo')) { if (!(await UI.ask('보류된 변경을 메이드 휴대폰에 반영할까요?'))) return;
    try { await S.merge('meta/rsync_srv', { go: t.getAttribute('data-srvgo'), goBy: (admin && admin.label) || '', goAt: S.SERVER_TIME }); UI.say('반영하라고 보냈어요 — 1분 안에 서버가 넣어요.'); load(true); } catch (e) { UI.say('저장 못 했어요: ' + (e && (e.code || e.message) || e)); } return; }
  const m = t.getAttribute('data-srvmode'); if (!m || !(admin && admin.label === '소장')) return;
  const msg = { live: '서버가 메이드 휴대폰에 직접 반영해요 (평소 상태).', shadow: '서버는 계산 · 비교만 하고, 반영은 PC 연결 창이 해요.', off: '서버 연동을 꺼요 (비상용). 그동안은 오더테이커 PC 연결 창이 켜져 있어야 메이드 휴대폰에 들어가요.' }[m];
  if (!(await UI.ask('☁ 서버 연동을 「' + SRV_MODE[m] + '」로 바꿀까요?\n\n' + msg))) return;
  try { await S.merge('meta/rsync_srv', { mode: m, modeBy: admin.label, modeAt: S.SERVER_TIME }); load(true); } catch (e) { UI.say('저장 못 했어요: ' + (e && (e.code || e.message) || e)); }
}
// 첫 화면 '지금 확인할 것': 오늘 한눈에에서 문제·주의만 + 이상 보고 · 연차 승인 대기 · 퇴사일 지남
function todoItems(v) {
  const L = statusItems(v).filter(x => x.lv !== 'ok').map(x => Object.assign({ go: /휴대폰 오류/.test(x.title) ? 'field' : 'work/now' }, x));
  const p = progress(v);
  const IS = issueList(v);   // 12/24 소장님: 개수만 있던 것 → 호수 · 내용까지
  if (IS.length) L.push({ lv: 'wait', title: '이상 보고 ' + IS.length + '실 · ' + IS.slice(0, 3).map(x => x.room + '호').join(', ') + (IS.length > 3 ? ' 외 ' + (IS.length - 3) + '실' : ''),
    sub: IS.slice(0, 3).map(x => (IS.length > 1 ? x.room + '호 ' : '') + x.text).join(' / ') + (IS.length > 3 ? ' / 나머지는 눌러서 보기' : ''), go: 'work/now' });
  if (typeof v.lvq === 'number' && v.lvq) L.push({ lv: 'bad', title: '휴가신청서 승인 대기 ' + v.lvq + '건', sub: '연차 관리에서 승인 · 반려', href: './leave/' });
  keyTodo(v).forEach(x => L.push(x));
  lostTodo(v).forEach(x => L.push(x));
  xwTodo(v).forEach(x => L.push(x));
  pushTodo(v).forEach(x => L.push(x));
  nightWait(v).forEach(n => L.push({ lv: 'wait', title: '야간 보고서 ' + md(n.date) + ' 밤 승인 대기', sub: n.need, href: './night/#' + n.date }));
  const r = v.hr;
  // 12/21 소장님 「사직서를 제출했다면 자동 퇴사」: 퇴사일은 사직서를 내야 생김 → 퇴사일이 지나면 퇴사로 봄, 할 일 알림 안 띄움
  const rk = x => x.lv === 'bad' ? 0 : x.lv === 'info' ? 2 : 1;
  return L.sort((a, b) => rk(a) - rk(b));   // 12/9 금색 안내(info)는 맨 아래
}
// 🟢 퇴실 감지 (12/17): 회사 PC 하비스 인디게이터 판독 프로그램이 30초마다 exitw/hb 를 씀 → 3분 넘게 없으면 끊김. 한 번도 연결 안 했으면(문서 없음) 안 띄움
function xwTodo(v, now) {
  const h = v && v.xw; if (!h || h.__err || !h.at) return [];
  const at = typeof h.at === 'number' ? h.at : h.at.toMillis ? h.at.toMillis() : 0, age = (now || Date.now()) - at;
  const t = new Date(at + 9 * 3600e3).toISOString().slice(11, 16);
  if (age > 3 * 60e3) return [{ lv: 'bad', title: '인디게이터 화면 연결 끊김', sub: '퇴실 감지 PC 마지막 소식 ' + t + ' · PC · 프로그램 · 인터넷 확인', href: './exitw/' }];
  if (h.ok === false) return [{ lv: 'bad', title: '인디게이터 화면이 안 보임', sub: '퇴실 감지 PC는 켜져 있지만 하비스 화면을 못 읽어요' + (h.msg ? ' · ' + h.msg : ''), href: './exitw/' }];
  return [];
}
// 📭 알림을 못 받는 휴대폰 (12/30 소장님 「재발하지 않으려면」): 서버가 보낸 퇴실 · 우선정비 알림을 이어서 2번 넘게 못 받은 메이드 (메이드 앱이 스스로 찾아 push_miss 에 씀, 사흘 안 것만)
function pushTodo(v, now) {
  const ms = x => (typeof x === 'number' ? x : x && x.toMillis ? x.toMillis() : 0);
  const names = D => (Array.isArray(D) ? D : []).map(x => x.data || {}).filter(x => x.name && x.miss >= 2 && (now || Date.now()) - ms(x.at) < 3 * 864e5).map(x => x.name).filter((n, i, a) => a.indexOf(n) === i);
  const N = names(v && v.pm), W = names(v && v.dm), out = [];
  if (N.length) out.push({ lv: 'bad', title: '알림을 못 받는 휴대폰 ' + N.length + '명', sub: N.join(', ') + ' · 그분 휴대폰 메이드 앱에서 「켜짐」을 눌러 점검', href: '../rm/' });
  // 12/30 소장님 「넣어줘」: 정비보조의 더티 요청 알림도 (정비 지원 앱이 dreq_miss 에 씀)
  if (W.length) out.push({ lv: 'bad', title: '더티 요청 알림을 못 받는 정비보조 ' + W.length + '명', sub: W.join(', ') + ' · 그분 휴대폰에서 정비 지원 앱을 닫았다 다시 열고 휴대폰 알림 설정 확인', href: '../dirty/' });
  return out;
}
// 🧳 습득물 (2026-11-22): 오늘 접수 중 확인 안 한 것 · 경찰 인계 대기 · 30일 폐기 대상 (meta/lost_sum = 서버 함수 lostDaily 가 매일 아침 셈)
function lostTodo(v) {
  const L = [], lt = Array.isArray(v.lt) ? v.lt.map(x => x.data || {}) : [], s = v.ls && !v.ls.__err ? v.ls : null;
  const un = lt.filter(x => !x.chk).length;
  if (un) L.push({ lv: 'wait', title: '습득물 확인 안 함 ' + un + '건', sub: '오늘 접수 ' + lt.length + '건 · 실물을 받으면 [확인]', href: './lost/' });
  if (s && s.dispose) L.push({ lv: 'wait', title: '습득물 폐기 대상 ' + s.dispose + '건', sub: '일반 물품 30일 지남 · ' + md(s.day) + ' 아침 기준', href: './lost/#todo' });
  if (s && s.food) L.push({ lv: 'wait', title: '습득물 음식 3일 지남 ' + s.food + '건', sub: '습득물 냉장고 정리', href: './lost/#todo' });
  return L;
}
// 🔑 플로어키: 키 서명 누락(시작한 층만) · 대조 때 키 없음(미반납 · 서명 없이 없음)
function keyTodo(v) {
  const k = v.ks; if (!k) return [];
  const L = [], late = k.late.concat(k.nosign);
  if (late.length) L.push({ lv: 'bad', title: '플로어 키 미반납 ' + late.length + '개', sub: late.map(x => x.floor + '층 ' + x.key + '키' + (x.takers.length ? ' ' + x.takers.map(d => d.maid).join('·') : ' 서명 없음')).join(', '), href: './keys/' });
  // 11/20: 그 층 객실을 시작했는데 키 답이 없는 경우만 (시작 전 층은 앱이 첫 객실 때 물어봄 → 알림 아님)
  if (k.unanswered.length) L.push({ lv: 'bad', title: '키 서명 누락 ' + k.unanswered.length + '명', sub: k.unanswered.map(u => u.name + ' ' + u.floors.join('·') + '층 (객실 시작함)').join(', '), href: './keys/' });
  return L;
}
// 🌙 야간 보고서: 제출됐고 내(소장 · 부소장) 확인이 아직인 것 — 어젯밤 · 오늘 밤 두 문서만 읽음
function nightWait(v) {
  if (isHk() || !Array.isArray(v.ng)) return [];
  // 12/9 소장 · 부소장 중 한 분만 승인하면 끝 (승인됨) → 둘 다 승인 전인 것만
  return v.ng.filter(n => n && !n.__err && n.state === '제출' && !(n.ok && (n.ok['소장'] || n.ok['부소장']))).map(n => {
    const need = (n.items || []).filter(it => { const q = n.stock && n.stock[it.name] && n.stock[it.name].qty; return typeof q === 'number' && q <= it.low; }).map(it => it.name);
    return { date: n.date, need: (n.main ? n.main + ' 작성 · ' : '') + (need.length ? '발주 필요: ' + need.join(', ') : '발주 필요 없음') };
  });
}
function badgeOf(t, v) {
  if (!v) return '';
  const B = (lv, x) => '<i class="hm-bd ' + lv + '">' + esc(x) + '</i>';
  if (t.go === 'work') {
    const p = progress(v), nb = statusItems(v).filter(x => x.lv === 'bad').length;
    if (nb) return B('bad', '확인 ' + nb);
    return p.total ? B('ok', p.pct + '%') : '';
  }
  if (t.go === 'field') return Array.isArray(v.errs) && v.errs.length ? B('wait', '오류 ' + v.errs.length) : '';
  if (t.href === './night/' || t.go === 'hk') { const n = nightWait(v).length; return n ? B('wait', '승인 ' + n) : ''; }   // 12/6 소장님: 첫 화면 하우스키퍼 단추의 NEW(새 근무 스케줄) 표시는 뺌
  if (t.href === './keys/') {
    const k = v.ks; if (!k) return v.kc && v.kc.from && v.kc.on !== false && v.kc.from > v.d ? B('wait', md(v.kc.from) + ' 시작') : '';
    const bad = k.late.length + k.nosign.length; if (bad) return B('bad', '미반납 ' + bad);
    if (k.unanswered.length) return B('bad', '누락 ' + k.unanswered.length);
    return B('ok', '대조 ' + k.checked + '/' + k.cells);
  }
  if (t.href === './lost/') { const lt = Array.isArray(v.lt) ? v.lt : [], s = v.ls && !v.ls.__err ? v.ls : null; const un = lt.filter(x => !(x.data || {}).chk).length; if (un) return B('wait', '확인 ' + un); if (s && s.police) return B('bad', '귀중품 ' + s.police); return lt.length ? B('ok', '오늘 ' + lt.length) : ''; }
  if (t.href === './leave/') return typeof v.lvq === 'number' && v.lvq ? B('bad', '승인 ' + v.lvq) : '';
  if (t.go === 'people') {
    const r = v.hr; if (!r || r.__err) return '';
    if (r.join.length) return B('wait', '입사 ' + r.join.length);
    if (r.soon.length) return B('wait', '퇴사 ' + r.soon.length);
  }
  return '';
}
let ML = null, FD = null, NAV = null;
// 🔎 찾기 (12/27 소장님): 호실 · 이름 · 메뉴. 직원 명단은 인사 4자리를 넣은 동안만 찾음
function finder() { if (!FD) FD = setupFind({ S, esc, ymd, addDays, md, hm, view: () => view.st, admin: () => admin, isHk, staffOk: () => PIN.passed(), inspOk: () => PIN.passed('insp') }); return FD; }
function meal() { if (!ML) ML = setupMeal({ S, esc, ymd, addDays, md, draw: () => draw(), go: s => goSec(s, ''), who: () => (admin ? admin.label : ''), uid: () => (user ? user.uid : '') }); return ML; }
// ---------- 첫 화면 (12/6 소장님 디자인 결정: B 오늘판 + 목록 · 화면 맞춤 · 숫자 5개 · 선 아이콘)
// 넓은 화면(1100px~): 왼쪽 오늘 숫자 · 지금 확인할 것 · 최근 소식 / 가운데 메뉴 세 묶음 / 아래 오늘 일정 · 층별 진행 — 모니터 높이에 맞춰 꽉 채움
// 휴대폰 · 좁은 화면: 같은 내용을 위에서 아래로 (숫자 → 확인할 것 → 메뉴 묶음 → 소식 · 일정 · 층별)
const GRP = ['오늘 운영', '사람과 근무', '관리와 결산'];
const IC = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', find: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', warn: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5M12 16.2v.1"/>',
  clean: '<path d="M4 20h16M6 20l2-8h8l2 8M12 12V3"/>', subul: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9h16M4 14h16M10 9v11M15 9v11"/>', doc: '<path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5"/>',
  check: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5M8.5 11l2 2 3-3.5"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  leave: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 15l2 2 4-4M9 3v4M15 3v4"/>', people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5a3 3 0 010 6M21 20c0-2.6-1.6-4.8-4-5.6"/>',
  bell: '<path d="M4 18h16M6 18a6 6 0 0112 0M12 9V7M10 6h4"/>', drop: '<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M14 9l2 2"/>', bag: '<rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V5h6v2M9 11v5M15 11v5"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>', site: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  sum: '<path d="M5 20V10M10 20V5M15 20v-7M20 20V8M3 20h18"/>',
  mega: '<path d="M4 10v4h3l7 4V6L7 10H4zM17 9a4 4 0 010 6"/>', moon: '<path d="M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z"/>',
  pen: '<path d="M4 20l1-5L15.5 4.5a2.1 2.1 0 013 3L8 18l-4 2zM13.5 6.5l4 4"/>', list: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
  trend: '<path d="M3 17l6-6 4 4 7-8M15 7h5v5"/>', folder: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
  bowl: '<path d="M3 12h18a9 9 0 01-18 0zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4"/>', card: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
  bed: '<path d="M3 18V7M3 13h18v5M21 18v-5a3 3 0 00-3-3h-7v3M7 11.5a1.5 1.5 0 100-.01"/>', basket: '<path d="M3 10h18l-2 10H5zM7 10l4-6M17 10l-4-6M9 14v3M12 14v3M15 14v3"/>', screen: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>', receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3"/>', link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>'
};
// 12/6 디자인 작은 부품 5: 안쪽 화면 제목 · 메뉴 칸의 이모지 → 같은 선 아이콘 한 벌 (모르는 이모지는 그대로)
const EM_IC = { '📣': 'mega', '📝': 'doc', '📋': 'list', '🌙': 'moon', '✏️': 'pen', '🗓️': 'cal', '📅': 'cal', '📑': 'doc', '📈': 'trend', '🗂️': 'folder', '🧖': 'drop', '🧹': 'clean', '💳': 'card', '📲': 'site',
  '🔍': 'check', '👥': 'people', '📱': 'site', '📊': 'sum', '🍚': 'bowl', '🛎️': 'bell', '🧽': 'drop', '🔗': 'link', '📦': 'box', '🔑': 'key', '🧳': 'bag', '🛏': 'bed', '🧾': 'receipt', '💧': 'drop', '🧺': 'basket', '📺': 'screen', '🕗': 'clock' };   // 12/20 하우스키퍼 「매일 기록」 칸도 같은 상자 아이콘 (소장님 제보)
const lineIcons = h => h.split('<span class="ic">' + BROOM + '</span>').join('<span class="ic ln">' + icSvg('clean') + '</span>').split('<span class="hm-ic">' + BROOM + '</span>').join('<span class="hm-ic ln">' + icSvg('clean') + '</span>').replace(/<span class="(ic|hm-ic)">([^<]{1,8})<\/span>/g, (m, c, e) => EM_IC[e.trim()] ? '<span class="' + c + ' ln">' + icSvg(EM_IC[e.trim()]) + '</span>' : m);
const icSvg = k => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[k] || IC.doc) + '</svg>';
const tms = x => typeof x === 'number' ? x : x && x.toMillis ? x.toMillis() : x && x.seconds ? x.seconds * 1000 : Number(x) || 0;
const hmMin = t => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : null; };
// 오늘 숫자 5개 (12/6 소장님): 정비 완료/총 · 초과 정비수 · 출근 메이드 · 정비 보조 · 습득물 대기
//   초과 정비수 (12/6 소장님): 메이드마다 배정 유닛이 1인 기준(9, 이 PC 에 기억한 값)을 넘는 만큼만 더한 합계. 예) 9·11·13실 → 0+2+4 = 6실. 더티 지원이 필요한지 보는 숫자
function kpiOf(v) {
  const p = progress(v), sp = v.sup && !v.sup.__err && Array.isArray(v.sup.plan) ? v.sup.plan : [];
  const sup = Array.from(new Set(sp.map(x => x && x.w).filter(Boolean))).length;
  // 12/6 소장님: 정비 보조 칸 설명 = 하는 일 짧게 (더티 = 메이드 지원 있는 사람, 기타 = 메이드 없이 다른 일만)
  //   12/6 소장님: 아침 배분 뒤 정비 지원 앱에서 「일 바꾸기」(근태 줄 구분 출근/업무 · 업무 더티/기타 업무)로 바꾸면 그 마지막 값을 따름
  const task = {}; (Array.isArray(v.satt) ? v.satt : []).map(x => x.data || {}).filter(x => x.tab === '근태' && Array.isArray(x.row)).sort((a, b) => Number(a.at || 0) - Number(b.at || 0))
    .forEach(x => { const r = x.row; if (r[2] && (r[3] === '출근' || r[3] === '업무') && (r[4] === '더티' || r[4] === '기타 업무')) task[r[2]] = r[4]; });
  const pW = Array.from(new Set(sp.map(x => x && x.w).filter(Boolean))), hasM = w => sp.some(x => x && x.w === w && x.m && Number(x.n) > 0);
  const dW = new Set(pW.filter(w => task[w] ? task[w] === '더티' : hasM(w))), eW = new Set(pW.filter(w => !dW.has(w)));
  const supTxt = !sp.length ? (v.nd ? '더티 지원 없음' : '더티 배분 전') : dW.size && eW.size ? '<span>더티 ' + dW.size + '명 ·</span> <span>기타 ' + eW.size + '명</span>' : dW.size ? '더티 ' + dW.size + '명' : eW.size ? '기타 업무 ' + eW.size + '명' : '더티 없음';
  let base = 9; try { const o = JSON.parse(localStorage.getItem('jbr_exc') || 'null'); if (o && +o.base > 0) base = +o.base; } catch (e) {}
  const ppl = (p.maids || 0) + sup, per = {};
  if (v.base && Array.isArray(v.base.rooms)) { const seen = {}; v.base.rooms.forEach(x => { if (x && x.name && !seen[x.room]) { seen[x.room] = 1; per[x.name] = (per[x.name] || 0) + (ROYAL[x.room] ? 2 : 1); } }); }
  const ov = Object.keys(per).map(n => ({ n, u: per[n], o: per[n] - base })).filter(x => x.o > 0).sort((a, b) => b.o - a.o);
  const over = Object.keys(per).length ? ov.reduce((t, x) => t + x.o, 0) : null;
  const lt = Array.isArray(v.lt) ? v.lt : [], lost = lt.filter(x => !(x.data || {}).chk).length;
  return { p, sup, supTxt, base, ppl, over, ov, lost };
}
function kpiHtml(v) {
  if (!v) return '<div class="card hb-k"><p class="note" style="margin:0">오늘 숫자를 읽는 중…</p></div>';
  // 12/20 소장님 선택 첫 화면 7번: 남색 주인공 칸(정비 완료 / 총 정비 + 금색 원) + 두 칸씩 숫자 카드 2장 — 숫자 · 누르면 가는 곳은 그대로
  const k = kpiOf(v), p = k.p, left = Math.max(0, p.total - p.doneU);
  const R = 58, C = 2 * Math.PI * R, off = C * (1 - (p.total ? p.doneU / p.total : 0));
  const ring = '<div class="hb7-ring"><svg viewBox="0 0 140 140" aria-hidden="true"><defs><linearGradient id="hb7g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6DFA6"/><stop offset="1" stop-color="#C79A3B"/></linearGradient></defs>' +
    '<circle cx="70" cy="70" r="' + R + '" stroke="rgba(255,255,255,.10)" stroke-width="11" fill="none"/>' +
    (p.total ? '<circle cx="70" cy="70" r="' + R + '" stroke="url(#hb7g)" stroke-width="11" fill="none" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 70 70)"/>' : '') +
    '</svg><div class="c"><b class="n7">' + (p.total ? p.pct + '<small>%</small>' : '-') + '</b><span>완료</span></div></div>';
  const kk = (tag, attr, lb, ic, s, c, val, em) => '<' + tag + ' ' + attr + ' style="--s:' + s + ';--c:' + c + '"><span class="lb"><s>' + icSvg(ic) + '</s>' + lb + '</span><span class="v">' + val + '<em>' + em + '</em></span></' + tag + '>';
  // 12/24 소장님: 초과 정비수 설명은 옆 칸처럼 숫자 옆 한 줄 (「메이드 N명」, 기준 실수 · 이름은 마우스 올리면)
  const ovT = esc(k.ov.length ? k.ov.map(x => x.n + ' ' + x.u + '실(+' + x.o + ')').join(' · ') : '기준 ' + k.base + '실 넘는 메이드 없음');
  return '<div class="hb-k">' +
    '<button class="hb7-hero" data-go="work" title="오늘 정비 진행"><span class="l"><span class="lb"><i>TODAY</i>정비 완료 / 총 정비</span>' +
    '<b class="big n7">' + (p.total ? p.doneU + '<small>/ ' + p.total + '</small>' : p.doneU ? p.doneU + '<small>실</small>' : '-') + '</b>' +
    heroMeta(v, p, left, k.base) + '</span>' + ring + '</button>' +
    '<div class="card hb7-k a">' +
    kk('button', 'data-go="work" title="' + ovT + '"', '초과 정비수', 'trend', '#E8EEF8', '#1D3A6E', '<b class="n7' + (k.over > 0 ? ' bad' : '') + '">' + (k.over == null ? '-' : k.over + '<small>실</small>') + '</b>', k.over == null ? '배정 전' : k.over ? '메이드 ' + k.ov.length + '명' : k.base + '실 이하') +
    kk('button', 'data-go="work"', '출근 메이드', 'people', '#E3F4EA', '#0F7A3A', '<b class="n7">' + (p.maids || '-') + '<small>명</small></b>', p.maids && p.total ? '인당 ' + (p.total / p.maids).toFixed(1) + '실' : '오늘 출근') +
    '</div><div class="card hb7-k b">' +
    kk('button', 'data-go="work/dirty"', '정비 보조', 'clean', '#E2F3F0', '#0F766E', '<b class="n7">' + (k.sup || '-') + (k.sup ? '<small>명</small>' : '') + '</b>', k.supTxt) +
    kk('a', 'href="./lost/"', '습득물 대기', 'bag', '#FFF1D6', '#B7791F', '<b class="n7' + (k.lost ? ' wait' : '') + '">' + k.lost + '<small>건</small></b>', k.lost ? '실물 확인 전' : '모두 확인') +
    '</div></div>';
}
// 12/24 소장님: 남색 판 아래 줄 — 정비 중 = 남은 객실 · 완료 예상 시각 · 기준 (인당 객실은 아래 「출근 메이드」와 겹쳐 뺌)
//   정비가 다 끝나면 = 내일 미리보기 (rmsched_hk/{내일} = 룸메이드 스케줄의 HK 전파: 정비 수 · 출근 · 인당 · 초과정비 = 메이드별 인계 유닛이 기준(9)을 넘는 만큼의 합)
export function tmrOf(hk, base) {
  if (!hk || hk.__err || !Array.isArray(hk.rm)) return null;
  const s = hk.sum || {}, U = hk.rm.map(r => (r && r.u != null && r.u !== '' && isFinite(+r.u) ? +r.u : null)).filter(u => u != null);
  const ppl = +s.ppl > 0 ? +s.ppl : U.length, jb = +s.jb > 0 ? +s.jb : U.reduce((t, u) => t + u, 0);
  if (!ppl && !jb) return null;
  const ov = hk.rm.filter(r => r && isFinite(+r.u) && +r.u > base).map(r => ({ n: String(r.n || ''), u: +r.u, o: +r.u - base }));
  return { date: hk.date, jb, ppl, per: +s.per > 0 ? +s.per : ppl ? jb / ppl : 0, over: ov.reduce((t, x) => t + x.o, 0), ov, hasU: U.length > 0 };
}
function heroMeta(v, p, left, base) {
  // 12/24 소장님: 저녁 6시부터는 남은 방(늦은 정비 · 이월)이 있어도 내일을 보여 줌 — 남은 실은 제목 줄에
  const eve = seoul().getUTCHours() >= 18, T = (p.total && left === 0) || eve ? tmrOf(v.hk1, base) : null;
  if (T) {
    const dw = T.date ? DAYS[new Date(T.date + 'T12:00:00Z').getUTCDay()] : '', ovT = T.ov.length ? T.ov.map(x => x.n + ' ' + x.u + '(+' + x.o + ')').join(' · ') : '기준 ' + base + '실 넘는 메이드 없음';
    return '<span class="meta tmr" data-tl="' + esc('내일 ' + (T.date ? md(T.date) + ' (' + dw + ')' : '') + (left > 0 ? ' · 오늘 ' + left + '실 남음' : ' 스케줄 인계')) + '">' +
      '<span><b>' + T.jb + '</b>정비</span><span><b>' + T.ppl + '</b>출근</span><span><b>' + T.per.toFixed(1) + '</b>인당</span>' +
      '<span title="' + esc(ovT) + '"><b' + (T.over > 0 ? ' class="ov"' : '') + '>' + (T.hasU ? T.over : '-') + '</b>초과정비</span></span>';
  }
  let eta = null; if (p.total && left > 0) { try { const F = flowOf(v); if (F.left > 0 && F.eta != null) eta = F.eta; } catch (e) {} }
  return '<span class="meta"><span><b>' + (p.total ? left : '-') + '</b>남은 객실</span>' +
    (eta != null ? '<span><b' + (eta > FLOW_END ? ' class="ov"' : '') + '>' + (eta >= 24 * 60 ? '내일' : hhmm(eta)) + '</b>완료 예상</span>' : '') +
    '<span><b>' + hm(view.at) + '</b>기준</span></span>';
}
// 최근 소식: 오늘 자료에 시각이 있는 것만 (새로 읽지 않음)
function newsOf(v) {
  const N = [], add = (t, x) => { if (t) N.push({ t, x }); };
  const u = v.up && !v.up.__err && v.up.date === v.d ? v.up : null;
  if (u && u.state === 'done') add(tms(u.doneAt), '배정표 메이드 휴대폰 보냄' + (u.who ? ' · ' + u.who : ''));
  (Array.isArray(v.lt) ? v.lt : []).forEach(x => { const d = x.data || {}; add(tms(d.at), '습득물 접수' + (d.room ? ' · ' + d.room + '호' : '') + (d.item ? ' ' + String(d.item).slice(0, 16) : '')); });
  const pr = v.pr && !v.pr.__err && Array.isArray(v.pr.list) ? v.pr.list : [];
  pr.forEach(x => add(tms(x.upd || x.at), '우선정비 ' + String(x.name || '').slice(0, 14) + ' ' + (x.rooms || []).length + '실' + (x.until ? ' · ' + x.until + '까지' : '')));
  const la = v.la && !v.la.__err && v.la.rooms ? Object.keys(v.la.rooms).map(k => Object.assign({ k }, v.la.rooms[k] || {})) : [];
  const ls = la.filter(x => x.set).sort((a, b) => b.set - a.set);
  if (ls.length) add(ls[0].set, '늦은퇴실 ' + la.length + '실' + (ls[0].at ? ' · 마지막 ' + ls[0].k + '호 ' + ls[0].at : ''));
  la.filter(x => x.out && x.outAt).forEach(x => add(x.outAt, '늦은퇴실 퇴실 · ' + x.k + '호'));
  const r = Array.isArray(v.recs) ? v.recs.map(x => x.data || {}).filter(d => d.status === '완료' || d.status === '이상') : [];
  if (r.length) { const l = r.reduce((a, b) => (Number(b.at) > Number(a.at) ? b : a)); add(Number(l.at), '정비 완료 ' + r.length + '실째 · ' + l.room + '호'); }
  return N.sort((a, b) => b.t - a.t).slice(0, 6);
}
function newsHtml(v) {
  const N = v ? newsOf(v) : [];
  return '<div class="card hb-n"><h2>최근 소식 <small>오늘</small></h2>' + (N.length ? '<ul>' + N.map(n => '<li><i>' + hm(n.t) + '</i><span>' + esc(n.x) + '</span></li>').join('') + '</ul>' : '<p class="note" style="margin:0">오늘 소식이 아직 없어요.</p>') + '</div>';
}
// 오늘 일정 (8시~20시 띠): 배정 보냄 · 우선정비 마감 · 늦은퇴실 시각 + 지금 위치
function schedHtml(v) {
  const E = [], u = v && v.up && !v.up.__err && v.up.date === v.d && v.up.state === 'done' ? v.up : null;
  const mOf = t => { const d = seoul(t); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  if (u && tms(u.doneAt)) E.push({ m: mOf(tms(u.doneAt)), x: '배정 보냄', c: '#1D3A6E' });
  const pr = v && v.pr && !v.pr.__err && Array.isArray(v.pr.list) ? v.pr.list : [];
  pr.forEach(x => { const m = hmMin(x.until); if (m != null) E.push({ m, x: String(x.name || '우선정비').slice(0, 10) + ' ' + (x.rooms || []).length + '실', c: '#C2410C' }); });
  const la = v && v.la && !v.la.__err && v.la.rooms ? v.la.rooms : {}, LG = {};
  Object.keys(la).forEach(k => { const m = hmMin(la[k] && la[k].at); if (m != null) LG[m] = (LG[m] || 0) + 1; });
  Object.keys(LG).forEach(m => E.push({ m: +m, x: '늦은퇴실 ' + LG[m] + '실', c: '#7C3AED' }));
  E.sort((a, b) => a.m - b.m);
  const S0 = 8 * 60, S1 = 20 * 60, pos = m => (Math.max(0, Math.min(1, (m - S0) / (S1 - S0))) * 100).toFixed(2) + '%', now = mOf(Date.now());
  let h = '<div class="card hb-s"><h2>오늘 일정 <small>우선정비 · 늦은퇴실 시각은 정비보고서에서 넣어요</small></h2><div class="hb-tl' + (E.length ? '' : ' e') + '"><i class="ax"></i>' +
    [8, 10, 12, 14, 16, 18, 20].filter(x => !(now >= S0 && now <= S1 && Math.abs(now - x * 60) < 50)).map(x => '<span class="h' + (x === 8 ? ' f' : x === 20 ? ' l' : '') + '" style="left:' + pos(x * 60) + '">' + x + '시</span>').join('') +   // 12/6: 「지금」과 겹치는 시각 글자는 숨김
    E.map((e, i) => '<i class="dt" style="left:' + pos(e.m) + ';background:' + e.c + '"></i><span class="ev" data-p="' + parseFloat(pos(e.m)) + '" style="left:' + pos(e.m) + ';top:' + [54, 74, 94][i % 3] + 'px;color:' + e.c + ';background:' + e.c + '1A">' + esc(e.x) + '</span>').join('') +
    (now >= S0 && now <= S1 ? '<span class="now" style="left:' + pos(now) + '"><b>지금 ' + Math.floor(now / 60) + ':' + String(now % 60).padStart(2, '0') + '</b></span>' : '') + '</div>';
  if (!E.length) h += '<p class="note" style="margin:0">오늘 정해진 시각이 아직 없어요.</p>';
  return h + '</div>';
}
// 12/20 소장님: 「오늘 일정」 → 「오늘 진행 흐름」 — 시간마다 누적 완료(남색) · 17:30 마감 속도(금색 점선) · 예상(빨강/초록 점선)
//   + 95% · 마지막 방 완료 예상 시각 · 가장 늦을 메이드 3명(계산은 flowcalc.js, 1/1) · 체크인 전 최대 VC(meta/vcmax_{날}) · 지금 VC(exitw/hb)
//   늦은퇴실 · 우선정비 시각은 그래프 아래 꼬리표로 그대로. 정비보고서 ✓(시각 없음)은 지금 점에만 더함
const FLOW_END = 17 * 60 + 30, FL0 = 8 * 60, FL1 = 20 * 60;
export function flowOf(v, nowMs) {
  const now = nowMs || Date.now(), mOf = t => { const d = seoul(t); return d.getUTCHours() * 60 + d.getUTCMinutes(); }, nm = mOf(now);
  const A = asgRooms(v), W = {}, OWN = {}; A.forEach(x => { W[x.room] = x.w; });
  (v && v.base && Array.isArray(v.base.rooms) ? v.base.rooms : []).forEach(x => { if (x && x.name && W[String(x.room)] != null && !OWN[String(x.room)]) OWN[String(x.room)] = String(x.name); });
  const total = A.reduce((t, x) => t + x.w, 0), done = doneRooms(v);
  const doneU = A.reduce((t, x) => t + (done[x.room] ? x.w : 0), 0);
  // 완료 시각 = 메이드가 누른 시각과 하비스 공실 중 먼저 (1/1). 완료로 친 방만
  const T = [], X = xdRooms(v), R = {};
  (Array.isArray(v && v.recs) ? v.recs : []).forEach(x => { const d = x.data || {}, r = String(d.room || ''), t = Number(d.at); if ((d.status === '완료' || d.status === '이상') && t && !(R[r] && R[r].t <= t)) R[r] = { t, who: String(d.maid || '') }; });
  A.forEach(x => { if (!done[x.room]) return; const r = R[x.room], c = clAt(X[x.room], now), t = r && c ? Math.min(r.t, c) : (r && r.t) || c; if (t) T.push({ t, m: mOf(t), w: x.w, who: OWN[x.room] || (r && r.who) || '' }); });
  T.sort((a, b) => a.t - b.t);
  // 누적 점 (15분마다, 8시 ~ 지금)
  const pts = []; let c = 0, i = 0; const end = Math.min(Math.max(nm, FL0), FL1);
  for (let m = FL0; m <= end; m += 15) { while (i < T.length && T[i].m <= m) c += T[i++].w; pts.push([m, c]); }
  if (pts.length && pts[pts.length - 1][0] !== end) pts.push([end, c]);
  if (pts.length) pts[pts.length - 1][1] = Math.max(pts[pts.length - 1][1], doneU);   // 정비보고서 ✓ 는 지금 점에
  const h1 = T.filter(x => x.t >= now - 3600e3).reduce((t, x) => t + x.w, 0);
  const left = Math.max(0, total - doneU), need = left && nm < FLOW_END ? left / ((FLOW_END - nm) / 60) : null;
  // 메이드별: 배정(OWN) · 완료 · 끝낸 시각 → 남은 방을 이어 놓음 (flowcalc.js)
  const M = {}; A.forEach(x => { const n = OWN[x.room] || ''; M[n] = M[n] || { n, all: 0, dn: 0, ts: [] }; M[n].all += x.w; if (done[x.room]) M[n].dn += x.w; });
  T.forEach(x => { if (M[x.who]) for (let k = 0; k < x.w; k++) M[x.who].ts.push(x.m); });
  // 누가 맡았는지 모르는 날(배정표 이름 없음 'x')이나 완료가 아직 하나도 없으면 예상 안 함
  const E = doneU && !M.x ? etaOf(Object.values(M), nm) : { most: null, last: null, late: [] };
  const last = left === 0 ? (T.length ? T[T.length - 1].m : nm) : E.last, eta = left === 0 ? last : E.most != null ? E.most : E.last, late = E.late.slice(0, 3);
  return { now: nm, total, doneU, left, pts, h1, eta, most: left > 0 && E.most != null, last, need, late };
}
const hhmm = m => { m = Math.round(m); return Math.floor(m / 60) % 24 + ':' + String(m % 60).padStart(2, '0'); };
function flowHtml(v) {
  const F = flowOf(v), x = m => ((Math.max(FL0, Math.min(FL1, m)) - FL0) / (FL1 - FL0) * 1000).toFixed(1), H = 110, y = n => (H - (F.total ? Math.min(1, n / F.total) : 0) * H).toFixed(1);
  let h = '<div class="card hb-s hb-pf"><h2>오늘 진행 흐름 <small>남색 = 실제 완료 · 금색 점선 = 17:30 마감 속도 · 붉은 점선 = 예상 · 보라 숫자 = 늦은퇴실 방 수</small></h2>';
  if (!F.total) return h + '<p class="note" style="margin:0">오늘 배정이 올라오면 진행 흐름이 보여요.</p></div>';
  const P = F.pts.map(p => x(p[0]) + ',' + y(p[1])).join(' '), last = F.pts[F.pts.length - 1] || [F.now, F.doneU];
  const late = F.eta != null && F.eta > FLOW_END, ec = late ? '#B42318' : '#1E8E3E';
  // 꼬리표: 우선정비 마감 · 늦은퇴실 (오늘 일정 칸에서 옮김)
  const E = [], pr = v.pr && !v.pr.__err && Array.isArray(v.pr.list) ? v.pr.list : [];
  pr.forEach(p => { const m = hmMin(p.until); if (m != null) E.push({ m, t: '우선정비 ' + (p.rooms || []).length, b: '#FFEDD5', c: '#C2410C' }); });
  const la = v.la && !v.la.__err && v.la.rooms ? v.la.rooms : {}, LG = {};
  Object.keys(la).forEach(k => { const m = hmMin(la[k] && la[k].at); if (m == null) return; const g = LG[Math.floor(m / 60)] = LG[Math.floor(m / 60)] || { m, n: 0 }; g.m = Math.min(g.m, m); g.n++; });   // 한 시간 안은 한 꼬리표로
  Object.values(LG).forEach(g => E.push({ m: g.m, t: String(g.n), b: '#EDE6FD', c: '#6D28D9', k: 'n' }));
  E.sort((a, b) => a.m - b.m);
  const pc = m => (+x(m) / 10).toFixed(2) + '%', py = n => (+y(n) + 8).toFixed(1) + 'px', NS = ' vector-effect="non-scaling-stroke"';
  // 선 · 면은 SVG(늘어나도 됨), 글자 · 점 · 꼬리표는 HTML(폭이 좁아도 글자가 찌그러지지 않게)
  const svg = '<svg class="fl-svg" viewBox="0 -8 1000 ' + (H + 8) + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="flg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D3A6E" stop-opacity=".26"/><stop offset="1" stop-color="#1D3A6E" stop-opacity=".02"/></linearGradient></defs>' +
    [8, 10, 12, 14, 16, 18, 20].map(t => '<line x1="' + x(t * 60) + '" x2="' + x(t * 60) + '" y1="0" y2="' + H + '" stroke="#EEF1F6"' + NS + '/>').join('') +
    '<line x1="0" x2="1000" y1="' + H + '" y2="' + H + '" stroke="#CBD5E1"' + NS + '/>' +
    '<polyline points="' + x(9 * 60) + ',' + H + ' ' + x(FLOW_END) + ',0" fill="none" stroke="#C8A96A" stroke-width="1.8" stroke-dasharray="6 5"' + NS + '/>' +
    (P ? '<path d="M' + x(FL0) + ',' + H + ' L' + P.replace(/ /g, ' L') + ' L' + x(last[0]) + ',' + H + ' Z" fill="url(#flg)"/><polyline points="' + P + '" fill="none" stroke="#1D3A6E" stroke-width="2.6" stroke-linejoin="round"' + NS + '/>' : '') +
    (F.left && F.eta != null ? '<polyline points="' + x(last[0]) + ',' + y(last[1]) + ' ' + (F.most ? x(F.eta) + ',' + y(F.total * .95) + ' ' : '') + x(F.last) + ',0" fill="none" stroke="' + ec + '" stroke-width="2" stroke-dasharray="3 5" opacity=".75"' + NS + '/>' : '') +
    (F.now >= FL0 && F.now <= FL1 ? '<line x1="' + x(F.now) + '" x2="' + x(F.now) + '" y1="-8" y2="' + H + '" stroke="#1D3A6E"' + NS + '/>' : '') + '</svg>' +
    '<i class="fl-dot g" style="left:' + pc(FLOW_END) + ';top:' + py(F.total) + '"></i>' +
    (F.left && F.eta != null ? '<i class="fl-dot" style="left:' + pc(F.eta) + ';top:' + py(F.most ? F.total * .95 : F.total) + ';background:' + ec + '"></i>' : '') +
    (F.now >= FL0 && F.now <= FL1 ? '<i class="fl-dot now" style="left:' + pc(last[0]) + ';top:' + py(last[1]) + '"></i>' : '') +
    '<div class="fl-ax">' + [8, 10, 12, 14, 16, 18, 20].map(t => '<span style="left:' + pc(t * 60) + '">' + t + '시</span>').join('') + '</div>' +
    '<div class="fl-ev">' + E.map(e => '<span' + (e.k ? ' class="' + e.k + '"' : '') + ' data-p="' + (+x(e.m) / 10) + '" style="left:' + pc(e.m) + ';color:' + e.c + ';background:' + e.b + '">' + esc(e.t) + '</span>').join('') + '</div>';
  const s1 = F.left === 0 ? '<div><span>오늘 정비</span><b>모두 끝</b><em class="ok">' + F.total + '실 완료</em></div>'
    : '<div><span>' + (F.most ? '거의 끝 <i>95% 완료 예상</i>' : '마지막 방 완료 예상') + '</span><b>' + (F.eta != null ? (F.eta >= 24 * 60 ? '내일' : hhmm(F.eta)) : '-') + '</b><em class="' + (F.eta == null ? '' : late ? 'bad' : 'ok') + '">' + (F.eta == null ? (F.doneU ? '메이드 배정을 못 읽어요' : '아직 완료 기록이 없어요') : late ? '17:30 목표보다 ' + dur(F.eta - FLOW_END) + ' 늦어요' : '17:30 목표보다 ' + dur(FLOW_END - F.eta) + ' 빨라요') + '</em>' + (F.most && F.last != null ? '<em>마지막 방은 ' + (F.last >= 24 * 60 ? '자정 넘음' : hhmm(F.last) + '쯤') + '</em>' : '') + '</div>' +
      '<div><span>최근 1시간</span><b>' + F.h1 + '<small>실</small></b><em>' + (F.need ? '17:30까지 끝내려면 시간당 ' + Math.ceil(F.need) + '실' : '남은 ' + F.left + '실') + '</em></div>';
  const xw = v.xw && !v.xw.__err && typeof v.xw.vc === 'number' && Date.now() - Number(v.xw.at || 0) < 3 * 60e3 ? v.xw.vc : null;
  const vl = xw == null || !vcPm() ? -1 : xw <= 59 ? 2 : xw <= 80 ? 1 : 0;   // 1/2 소장님: VC 여유 · 보통 · 부족 (jbr/index.html VC_WARN 80 · VC_DANGER 59 와 같은 기준) · 12시 전에는 단어 없이 숫자만(-1)
  const vm = v.vm && !v.vm.__err && typeof v.vm.vc === 'number' ? v.vm.vc : null;
  const vf = vm != null && Number(v.vm.from) ? seoul(Number(v.vm.from)) : null, vfrom = vf && vf.getUTCHours() * 60 + vf.getUTCMinutes() > 8 * 60 ? hhmm(vf.getUTCHours() * 60 + vf.getUTCMinutes()) : '';   // 늦게 켰으면 「9:40부터 기록」
  const lt = F.late.length ? '<ol class="fl-lt">' + F.late.map(m => '<li><span>' + esc(m.n) + '</span><small>' + m.rem + '실 남음</small><b class="' + (m.eta != null && m.eta > FLOW_END ? 'bad' : '') + '">' + (m.eta == null ? '-' : m.eta >= 24 * 60 ? '자정 넘음' : hhmm(m.eta)) + '</b></li>').join('') + '</ol>' : F.left ? '<p class="fl-no" style="color:#64748B">아직 계산 전이에요</p>' : '<p class="fl-no">남은 메이드가 없어요</p>';
  const s2 = '<div><span>가장 늦을 메이드 <i>하비스 공실 포함</i></span>' + lt + '</div>' +
    '<div class="fl-vc"><span>VC (전체 공실)</span><div class="vr"><p><small>체크인 전 최대</small>' + (vm == null ? '<b class="off">기록 없음</b>' : '<b>' + vm + '</b>') + '</p><p><small>지금</small>' + (xw == null ? '<b class="off">판독기 꺼짐</b>' : '<b class="v' + (vl < 0 ? 'n' : vl) + '">' + xw + '</b>' + (vl < 0 ? '' : '<i class="v' + vl + '">' + ['여유', '보통', '부족'][vl] + '</i>')) + '</p></div>' + (vfrom ? '<em>' + vfrom + '부터 기록</em>' : '') + '</div>';
  return h + '<div class="fl-w"><div class="fl-c">' + svg + '</div><div class="fl-s s1">' + s1 + '</div><div class="fl-s s2">' + s2 + '</div></div></div>';
}
const dur = m => { m = Math.round(Math.max(0, m)); return (m >= 60 ? Math.floor(m / 60) + '시간 ' : '') + (m % 60 ? (m % 60) + '분' : (m >= 60 ? '' : '0분')); };
// 층별 진행: 오늘 배정된 방(정비보고서 저장본) 중 완료 비율 — 누르면 정비보고서
// 오늘 배정된 방 (정비보고서 저장본, 담당 있는 방 · 같은 방 한 번) — 로얄은 2실. 위 숫자와 층별 진행이 같이 씀
function asgRooms(v) {
  const rooms = v && v.base && Array.isArray(v.base.rooms) ? v.base.rooms : [], seen = {}, L = [];
  rooms.forEach(x => { if (!x || !x.name) return; const r = String(x.room || ''); if (!r || seen[r]) return; seen[r] = 1; L.push({ room: r, w: ROYAL[r] ? 2 : 1 }); });
  return L;
}
function floorsOf(v) {
  const rooms = asgRooms(v);
  if (!rooms.length) return [];
  const done = doneRooms(v);
  const F = {}; rooms.forEach(x => { const f = x.room.slice(0, -2) || '0'; F[f] = F[f] || { f: +f, n: 0, d: 0 }; F[f].n += x.w; if (done[x.room]) F[f].d += x.w; });
  return Object.values(F).sort((a, b) => b.f - a.f);
}
// 층 칩 (12/6 소장님 채택): 31층~4층 모든 층을 한 판에 · 진행률만큼 진한 초록 (배정 없는 층은 회색 「-」) · 누르면 정비보고서 그 층
const FLOOR_ALL = Array.from({ length: 28 }, (_, i) => 31 - i);
function floorHtml(v) {
  // 12/20 첫 화면 7번: 층 칩 → 31층~4층 두 줄 기둥 막대 (완료 / 배정 실 수) · 누르면 정비보고서 그 층 (그대로)
  const F = floorsOf(v), M = {}; F.forEach(x => { M[x.f] = x; });
  const tot = F.reduce((t, x) => t + x.n, 0), dn = F.reduce((t, x) => t + x.d, 0);
  return '<div class="card hb-f"><h2>층별 진행 <small>' + (tot ? '전체 ' + dn + '/' + tot + '실 · 누르면 그 층' : '누르면 정비보고서') + '</small></h2>' + (F.length ? '<div class="hb7-tw">' +
    FLOOR_ALL.map(f => { const x = M[f], at = ' href="./jbr/?fl=' + f + '" data-jbrwin="1" data-fl="' + f + '"';
      if (!x) return '<a class="no"' + at + ' title="' + f + '층 배정 없음"><b>' + f + '층</b><span></span><em>-</em></a>';
      const q = x.n ? x.d / x.n : 0;
      return '<a' + at + ' title="' + f + '층 ' + x.d + '/' + x.n + '실 완료 (' + Math.round(q * 100) + '%)"><b>' + f + '층</b><span><i style="width:' + Math.round(q * 100) + '%"></i></span><em>' + x.d + '/' + x.n + '</em></a>'; }).join('') + '</div>'
    : '<p class="note" style="margin:0">오늘 배정이 올라오면 층마다 진행이 보여요.</p>') + '</div>';
}
function homeHtml() {
  const v = view.st;
  let todo = '';
  if (!v) todo = '<div class="card hm-ok"><span>오늘 상황을 읽는 중…</span></div>';
  else {
    const T = todoItems(v), nb = T.filter(x => x.lv === 'bad').length, nt = T.filter(x => x.lv !== 'info').length;   // 금색 안내는 확인할 것 수에서 뺌
    if (T.length) {
      todo = '<div class="card hm-todo' + (nb ? '' : ' w') + '"><h2>' + (nt ? '지금 확인할 것 ' + nt : '오늘 안내') + ' <button class="ref" data-ref="1">' + (view.busy ? '읽는 중…' : '↻ ' + hm(view.at)) + '</button></h2><ul>' +
        T.map(x => {
          const inner = '<span class="hm-i ' + x.lv + '"></span><span class="hm-t"><b>' + esc(x.title) + '</b>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</span><span class="hm-c">›</span>';
          return '<li class="' + x.lv + '">' + (x.href ? '<a href="' + x.href + '"' + (x.rs ? ' target="_blank" rel="noopener"' : '') + '>' + inner + '</a>' : '<button data-go="' + x.go + '">' + inner + '</button>') + '</li>';
        }).join('') + '</ul></div>';
    }   // 12/24 소장님: 확인할 것이 없을 때의 「모두 정상 · 새로 고침」 칸은 뺌 (위 초록 표시와 같은 말 → 그걸 누르면 새로 고침)
  }
  return '<div class="hb hb7">' + kpiHtml(v) + '<div class="hb-l">' + todo + (v && v.bd ? BD.html(v.bd, esc) : '') + newsHtml(v) + '</div>' +
    '<div class="hb-m">' + groupsHtml(v) + '</div><div class="hb-b">' + (v ? flowHtml(v) + floorHtml(v) : '') + '</div></div>';
}
// 메뉴 세 묶음: 첫 화면 · 휴대폰 「전체 메뉴」 같이 씀
function groupsHtml(v) {
  const tiles = TILES.filter(t => !(isHk() && (t.go === 'people' || t.go === 'close' || t.href === './leave/' || t.href === './rmsched/' || t.href === './subul/')))
    .map(t => (t.go === 'stock' && isHk() ? Object.assign({}, t, { go: undefined, href: '../inventory/', t: '재고조사', s: '객실 · 사우나 재고' }) : t));   // 12/20 하우스키퍼는 수불서가 없으니 재고조사로 바로
  return GRP.map((g, gi) => { const L = tiles.filter(t => t.g === gi).sort((a, b) => a.o - b.o); if (!L.length) return '';
    return '<section class="hb-g g' + gi + '"><h3>' + g + '</h3><div class="hb-list">' + L.map(t => {
      const inner = '<span class="hb-ic">' + icSvg(t.k) + '</span><span class="hb-tx"><b>' + esc(t.t) + '</b><small>' + esc(t.s) + '</small></span>' + badgeOf(t, v) + '<span class="hb-go">›</span>';
      return t.href ? '<a class="hb-row" href="' + t.href + '"' + (t.win ? ' data-jbrwin="1"' : '') + '>' + inner + '</a>' : '<button class="hb-row" data-go="' + t.go + '">' + inner + '</button>';
    }).join('') + '</div></section>'; }).join('');
}
// 화면 맞춤 (넓은 화면만): 모니터 높이에 맞춰 첫 화면을 꽉 채우고, 큰 모니터는 살짝 키움 (1440×900 = 1배 · 1920×1080 ≈ 1.2배)
// 12/6 소장님: 휴대폰(좁은 폭)에서 「오늘 일정」 꼬리표가 겹침 → 그린 뒤 실제 폭을 재서, 겹치면 다음 줄로 내리고 칸 밖으로 나가지 않게 (줄 수만큼 높이)
function packTl() {
  document.querySelectorAll('.hb-tl:not(.e)').forEach(tl => {
    const W = tl.clientWidth, ends = [], L = Array.from(tl.querySelectorAll('.ev'));
    if (!W || !L.length) return;
    L.forEach(e => { e.style.transform = 'none'; e.style.left = '0px'; });
    L.forEach(e => {
      const w = e.offsetWidth, c = parseFloat(e.dataset.p) / 100 * W, x = Math.max(0, Math.min(W - w, c - w / 2));
      let ln = ends.findIndex(end => x >= end + 6); if (ln < 0) { ln = ends.length; ends.push(0); }
      ends[ln] = x + w; e.style.left = x + 'px'; e.style.top = (54 + ln * 22) + 'px';
    });
    tl.style.height = Math.max(76, 54 + ends.length * 22 + 6) + 'px';
  });
  // 12/20 「오늘 진행 흐름」 꼬리표: 시각 글자 아래 따로 한 줄 · 겹치면 아래 줄로 · 그래프 선은 안 가림
  document.querySelectorAll('.hb-pf .fl-ev').forEach(ev => {
    const W = ev.clientWidth, L = Array.from(ev.querySelectorAll('span')), ends = [];
    if (!W) return;
    L.forEach(e => { const w = e.offsetWidth, c = parseFloat(e.dataset.p) / 100 * W, x0 = Math.max(0, Math.min(W - w, c - w / 2));
      let ln = ends.findIndex(end => x0 >= end + 4);
      if (ln < 0) { if (ends.length < 2) { ln = ends.length; ends.push(0); } else ln = ends[0] <= ends[1] ? 0 : 1; }   // 두 줄까지만
      ends[ln] = Math.max(ends[ln], x0 + w); e.style.transform = 'none'; e.style.left = x0 + 'px'; e.style.top = (ln * 22) + 'px'; });
    const c = ev.closest('.fl-c'); if (c) c.style.paddingBottom = (26 + ends.length * 22) + 'px';
  });
}
// 12/27 소장님: 안쪽 화면도 노트북 · PC 에서는 좌우를 넓게, 되도록 한 화면에 (휴대폰 · 1000px 아래는 예전 한 줄 그대로)
//   노트북 1000~1599px / 큰 모니터 1600px~ 배치는 index.html 끝 body.sw
function fitSec(m, ti) {
  const b = document.body, sg = m && m.querySelector('.sg'), sec = route.sec;
  const on = !!(sg && admin && window.innerWidth >= 1000);
  Array.from(b.classList).forEach(c => { if (/^s-/.test(c)) b.classList.remove(c); });
  b.classList.toggle('sw', on);
  if (!on) return;
  b.classList.add('s-' + sec); if (route.tab) b.classList.add('s-' + sec + '-' + route.tab);
  const z = Math.max(1, Math.min(1.25, window.innerWidth / 1440, window.innerHeight / 900));   // 첫 화면과 같은 비율로 큰 모니터는 살짝 키움
  m.style.zoom = z === 1 ? '' : String(z);
  if (ti) ti.style.maxWidth = Math.round((window.innerWidth >= 1600 ? 1768 : 1568) * z) + 'px';
  const foot = m.querySelector('.foot'), top = sg.getBoundingClientRect().top + window.scrollY;
  m.style.setProperty('--sh', Math.max(0, Math.floor((window.innerHeight - top - (foot ? foot.getBoundingClientRect().height : 0) - 14 * z) / z)) + 'px');
}
function fitHome() {
  packTl();
  const m = $('#main'), b = document.body; if (!m) return;
  const on = !!(admin && !route.sec && window.innerWidth >= 1100 && document.querySelector('.hb'));
  b.classList.toggle('hw', on);
  b.classList.toggle('home', !!(admin && !route.sec && document.querySelector('.hb7')));
  const ti = document.querySelector('.top-in');
  if (!on) { m.style.zoom = ''; m.style.removeProperty('--hbh'); if (ti) ti.style.maxWidth = ''; fitSec(m, ti); return; }
  fitSec(null);
  const top = document.querySelector('.top'), th = top ? top.offsetHeight : 0, room = window.innerHeight - th - 52;
  // 12/6 소장님: 화면 확대(Ctrl +)를 쓰거나 노트북처럼 낮은 화면이면 아래 「오늘 일정 · 층별 진행」이 잘림 → 높이가 모자라면 내용을 조금 줄여(최소 0.72배) 한 화면에 맞춤
  const z = room < 720 ? Math.max(0.72, room / 720) : Math.max(1, Math.min(1.25, window.innerWidth / 1440, window.innerHeight / 900));
  m.style.zoom = z === 1 ? '' : String(z);
  if (ti) ti.style.maxWidth = Math.round(1568 * z) + 'px';   // 제목 띠도 아래 내용과 같은 폭
  const avail = window.innerHeight - th - 52 * z;
  if (avail / z >= 700) m.style.setProperty('--hbh', Math.floor(avail / z) + 'px'); else m.style.removeProperty('--hbh');   // 아주 낮은 화면(0.72배로도 모자람)은 아래로 내려 봄
  // 12/27: 아래 「층별 진행 · 메뉴」 칸이 눌려 글자가 겹치지 않게 — 메뉴 글자가 다 들어갈 높이를 지키고, 모자라면 화면이 조금 아래로 길어짐
  const flow = document.querySelector('.hb7 .hb-s');
  if (flow && avail / z >= 700) {
    const menu = Math.max(0, ...Array.from(document.querySelectorAll('.hb7 .hb-list'), l => Array.from(l.querySelectorAll('.hb-row')).reduce((t, x) => t + Math.max(x.querySelector('.hb-tx').offsetHeight, x.querySelector('.hb-ic').offsetHeight) + 2, 14)));
    const need = 196 + 32 + flow.offsetHeight + Math.max(230, menu + 28);
    if (need > avail / z) m.style.setProperty('--hbh', Math.ceil(need) + 'px');
  }
  fitTodo();
}
// 12/27: 「지금 확인할 것」이 길면 최근 소식이 자리를 내주고, 그래도 넘치면 그 칸 안에서만 내려 봄 (아래 칸은 안 밀림)
// 12/30 소장님: 소식을 통째로 숨기지 말고 남는 자리에 온전히 들어가는 줄만(새 소식부터) 보이고, 한 줄도 안 들어가면 숨김
let todoTop = 0;
function fitTodo() {
  const l = document.querySelector('.hb7 .hb-l'); if (!l) return;
  const ul = l.querySelector('.hm-todo ul'), nw = l.querySelector('.hb-n');
  const over = () => !!ul && ul.scrollHeight > ul.clientHeight + 1;
  l.classList.remove('nonews', 'more');
  if (nw) {
    const L = Array.from(nw.querySelectorAll('li')), cut = () => nw.scrollHeight > nw.clientHeight + 1;
    nw.classList.remove('tight'); L.forEach(x => x.classList.remove('cut'));
    if (cut()) nw.classList.add('tight');   // 다 안 들어가면 칸 위아래 여백을 조금 줄여 한 줄이라도 더
    let n = L.length; while (n > 0 && cut()) L[--n].classList.add('cut');
    if (over() || cut() || (L.length && !n)) l.classList.add('nonews');
  }
  if (!over()) return;
  l.classList.add('more'); ul.scrollTop = todoTop;
  const end = () => l.classList.toggle('end', ul.scrollTop + ul.clientHeight >= ul.scrollHeight - 2);
  end(); ul.onscroll = () => { todoTop = ul.scrollTop; end(); };
}
window.addEventListener('resize', () => fitHome());
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { packTl(); if (document.body.classList.contains('hw')) fitTodo(); });   // 글꼴이 늦게 오면 꼬리표 폭 · 소식 줄 높이가 바뀜
function secHtml() {
  const S0 = SECS[route.sec], sec = route.sec;
  const CI = sec === 'close' && CLOSE_ITEMS.find(x => x.k && x.k === route.tab);
  let h = '<div class="hm-sec">' + (CI ? '<button class="hm-back" data-cback="1" aria-label="결산 목록으로">‹</button><b><span class="hm-ic">' + CI.ic + '</span>' + esc(CI.t) + '</b>' : '<button class="hm-back" data-home="1" aria-label="첫 화면으로">‹</button><b><span class="hm-ic">' + S0.ic + '</span>' + esc(S0.t) + '</b>') +
    (sec === 'work' || sec === 'people' ? '<button class="ref" data-ref="1">' + (view.busy || ex.busy ? '읽는 중…' : '↻ 새로 고침') + '</button>' : '') + '</div>';
  if (S0.tabs) h += '<div class="hm-tabs" role="tablist">' + S0.tabs.map(t => '<button role="tab" data-tab="' + t[0] + '" aria-pressed="' + (route.tab === t[0]) + '">' + esc(t[1]) + (t[0] === 'up' && up && !up.sent ? ' •' : '') + '</button>').join('') + '</div>';
  h += '<div class="sg' + (isHk() ? ' hk' : '') + '">';   // 12/27 노트북 · PC 배치 틀 (휴대폰에선 아무 모양 없음)
  if (sec === 'work') {
    if (route.tab === 'up') h += '<div>' + upHtml() + '</div><div>' + rsCardHtml() + srvCardHtml() + '</div>';
    else if (route.tab === 'dirty') h += exHtml();
    else if (route.tab === 'asg') h += assignCardHtml();
    else h += '<div class="sg-st">' + statusHtml() + (view.st ? issueHtml(view.st) : '') + '</div><div>' + progHtml() + rmCardHtml() + '</div>';
  } else if (sec === 'quality') h += inspCardHtml() + vocCardHtml();
  else if (sec === 'people' && !PIN.passed()) h += '<div class="card"><h2>🔒 비밀번호가 필요해요</h2><p class="note" style="margin:0 0 12px">직원 명단 · 입퇴사 정보가 있는 화면이에요.</p><button class="big-btn" data-unlock="people">비밀번호 넣고 보기</button></div>';
  else if (sec === 'people') h += (view.st ? hrHtml(view.st) : '<div class="card"><p class="note" style="margin:0">읽는 중…</p></div>') + talkCardHtml() + staffHtml() +
    '<div class="card"><h2>🔒 화면 비밀번호</h2><p class="note" style="margin:0 0 12px">인사 · 연차·근무 화면에 들어갈 때 묻는 숫자 4자리예요. 한 번 넣으면 이 창에서 30분 동안 다시 안 물어요.</p><button class="big-btn sec" data-pinchg="1">비밀번호 바꾸기</button></div>';
  else if (sec === 'field') h += fieldHtml();
  else if (sec === 'close' && !PIN.passed('close')) h += '<div class="card"><h2>🔒 비밀번호가 필요해요</h2><p class="note" style="margin:0 0 12px">결산 특이사항 · 입퇴사 현황 · 정비보조 · 사우나 · 미화 근태 · 연차 대장이 있는 화면이에요.</p><button class="big-btn" data-unlock="close">비밀번호 넣고 보기</button></div>';   // 11/29 소장님: 결산 잠금
  else if (sec === 'close') { if (!CL) CL = setupClose({ S, esc, ymd, draw: () => draw() }); if (!CLG) CLG = setupClosing({ S, esc, ymd, PIN, xlsx: XW, draw: () => draw(), who: () => (admin ? admin.label : ''), uid: () => (user ? user.uid : '') }); if (!CSA) CSA = setupSupAtt({ S, esc, ymd, XW, draw: () => draw(), who: () => (admin ? admin.label : ''), uid: () => (user ? user.uid : '') }); if (!HA) HA = setupHand({ S, esc, ymd, xlsx: XW, draw: () => draw(), who: () => (admin ? admin.label : '') });
    const it = CLOSE_ITEMS.find(x => x.k && x.k === route.tab);
    if (!it) h += '<div class="hm-grid">' + CLOSE_ITEMS.map(x => { const inner = '<span class="hm-ic">' + x.ic + '</span><span class="hm-tx"><b>' + esc(x.t) + '</b><small>' + esc(x.s) + '</small></span>';
        return x.href ? '<a class="hm-tile" href="' + x.href + '"' + (x.win ? ' data-jbrwin="1"' : '') + '>' + inner + '</a>' : '<button class="hm-tile" data-cmenu="' + x.k + '">' + inner + '</button>'; }).join('') + '</div>' +
      (admin && !admin.hk ? '<div class="card"><button class="big-btn sec" data-pinchg="close">🔒 결산 비밀번호 바꾸기</button></div>' : '');
    else h += it.k === 'notes' ? CLG.html() : it.k === 'sup' ? CSA.html() : it.k === 'mgr' ? (MGO = MGO || setupMgrOt({ S, ymd, XW, draw: () => draw(), who: () => (admin ? admin.label : ''), uid: () => (user ? user.uid : '') })).html() : HA.html(); }
  else if (sec === 'apps') h += linksHtml();
  else if (sec === 'stock') h += '<div class="hm-grid">' + [['../inventory/', 'box', '재고조사', '객실 · 사우나 재고'], ['./subul/', 'subul', '객실/사우나 수불서', '월 마감 입출고 · 검수 · 엑셀']].filter(x => !(isHk() && x[0] === './subul/'))
    .map(x => '<a class="hm-tile" href="' + x[0] + '"><span class="hm-ic ln">' + icSvg(x[1]) + '</span><span class="hm-tx"><b>' + esc(x[2]) + '</b><small>' + esc(x[3]) + '</small></span></a>').join('') + '</div>';   // 12/20 재고조사 + 수불서 한 칸에서 고르기
  else if (sec === 'meal') h += meal().secHtml();
  else if (sec === 'hk') h += hkSecHtml();
  else if (sec === 'cs') h += '<div class="hm-grid">' + (isHk() ? [['mihwa', '🧹', '미화 스케줄', '한 달 근무표 보기'], ['sauna', '🧖', '사우나 스케줄', '한 달 근무표 보기'], ['cashier', '💳', '사우나 캐셔 휴무', '확정 휴무 보기'], ['check', '📋', '사우나 체크리스트', '여 · 남 온도 · 남녀 점검표 · 언제든 출력']]   // 12/6 소장님: 하우스키퍼는 편성 없이 스케줄표 보기만
      : [['mihwa', '🧹', '미화 스케줄', '한 달 근무표 · 반장 편성 · 완료본 누구나'], ['sauna', '🧖', '사우나 스케줄', '빈칸에 근무자가 직접 · 누구나 편성'], ['cashier', '💳', '사우나 캐셔 휴무', '두 분 월간 휴무 신청 · 부소장 · 소장 중 한 분 확정'], ['check', '📋', '사우나 체크리스트', '여 · 남 온도 · 남녀 점검표 · 언제든 출력'], ['settle', '📊', '사우나 결산', '재고 입력 · 출고 자동 계산 · 사우나 근무자 작성'], ['buy', '✏️', '사우나 구매신청서', '구매수량 · 긴급 · 입고 완료 · 사우나 근무자 작성'], ['crew', '📲', '근무자 앱 (계정 없이)', '공통 4자리로 들어가는 미화 · 사우나 앱 · 주소 /hub/cs/']]).map(x =>
      '<a class="hm-tile" href="' + (x[0] === 'crew' ? './cs/' : x[0] === 'settle' || x[0] === 'buy' ? '../inventory/?go=' + x[0] /* 12/14 재고조사 앱에서 옮김 */ : x[0] === 'check' ? './misched/checklist.html' : './misched/' + (x[0] === 'cashier' ? 'cashier.html' : '?p=' + x[0]))   /* 12/10 소장님: 🖨 사우나 체크리스트 2종 출력 */ + '"><span class="hm-ic">' + x[1] + '</span><span class="hm-tx"><b>' + x[2] + '</b><small>' + x[3] + '</small></span></a>').join('') + '</div>' + (isHk() ? '' :
      '<div class="card"><p class="note" style="margin:0">근무자는 계정 없이 「📲 근무자 앱」에서 공통 4자리로 들어가요 (4자리는 스케줄 화면 「🔑 근무자 공통 4자리」에서 소장 · 부소장이 정함). 미화 편성은 반장 4자리, 사우나는 누구나.</p></div>');
  return h + '</div>';
}
const KEEP = ['#ntcard', '#ntcard .nt-list', '[data-keep=cs-b]', '[data-keep=cs-c]', '[data-keep=sa]'];
let drawnAt = '';
function draw() {
  head(); if (NAV && !admin) NAV.update();
  if (user === null) { $('#main').innerHTML = ''; fitHome(); return; }   // 12/20 여는 중: 빈 바탕 + 밝은 머리띠 (예전 「여는 중…」 칸 없앰)
  if (!admin) { $('#main').innerHTML = loginHtml(); fitHome(); reveal(); return; }
  // 12/27 노트북 · PC: 칸 안에서 내려 보던 자리(공지 목록 등)를 다시 그려도 그대로
  const at = route.sec + '/' + route.tab, keep = drawnAt === at ? KEEP.map(q => { const e = document.querySelector(q); return e ? e.scrollTop : 0; }) : [];
  drawnAt = at;
  $("#main").innerHTML = (route.sec ? lineIcons(secHtml()) : homeHtml()) +
    '<div class="foot">객실 통합 관리 시스템 ' + VER + ' · <button data-logout="1">로그아웃</button></div>';
  fitHome();
  keep.forEach((y, i) => { const e = y && document.querySelector(KEEP[i]); if (e) e.scrollTop = y; });
  settle(); if (NAV) NAV.update();
  if (route.sec || view.st) reveal();   // 첫 화면은 오늘 숫자를 다 읽은 뒤 한 번에 보임
}
// 12/20 소장님: 첫 화면이 60% 먼저 보이고 0.3초 뒤 다 보이는 게 불편 → 다 그린 뒤(글꼴 포함) 한 번에 나타냄. 늦어도 3초면 그냥 보임
let revealed = false;
function reveal() {
  if (revealed) return; revealed = true;
  const go = () => requestAnimationFrame(() => { fitHome(); document.body.classList.remove('boot'); });
  const f = document.fonts && document.fonts.ready;
  if (f) Promise.race([f, new Promise(r => setTimeout(r, 600))]).then(go); else go();
}
setTimeout(() => { if (!revealed) { revealed = true; document.body.classList.remove('boot'); } }, 3000);
window.addEventListener('hashchange', () => {
  if (/^#(assign|work\/asg)/.test(location.hash)) { EMBED = 'asg'; embedDone = false; setTimeout(embedOpen, 0); }   // 예전 자동 배정 주소
  posSave(); route = parseRoute();
  if (!route.sec) fromHome = false;
  draw(); arrive(!!(history.state && history.state.seen));
  if (route.sec === 'work' && route.tab === 'dirty') loadEx(false);
});
route = parseRoute();
{ let ref = false; try { const u = new URL(document.referrer), h = new URL('./', location.href); ref = u.origin === h.origin && u.pathname.startsWith(h.pathname) && u.pathname !== location.pathname; } catch (e) {}
  arrive(!!(history.state && history.state.seen) || (ref && !route.sec)); }   // 습득물 등에서 「‹ 처음으로」 로 와도 보던 자리
NAV = setupNav({ backLayer, pressAs, icSvg, home: navHome, groups: () => groupsHtml(view.st), isHome: () => !route.sec, show: () => admin && !EMBQ, todoN: () => (view.st ? todoItems(view.st).filter(x => x.lv !== 'info').length : 0) });

// ---------- 직원 명단 (정비 레포트 · 정비 지원과 같은 화면 파일 — 여기선 전 파트)
// 정비보조 이름 고르기 목록 맞추기 (2026-11-19): 정비 지원 앱 명단(dirty index.html '정비보조 명단' sync)과 같은 규칙
//   직종 '정비보조' 재직·입사 진행 = sup_meta/roster.add 에 넣음, 퇴사 = hide 로 뺌, 이름 고침 = 예전 이름 뺌, 명단에서 지움 = add 에서 뺌
//   예전엔 허브에서 정비보조를 넣어도 정비 지원 이름 고르기에 안 나왔음. 바뀐 게 있을 때만 한 번 씀
//   12/5 소장님: 직종 '하우스맨'도 같이 → 이름 고르기에 넣고 roster.hm(하우스맨 = 출근 · 퇴근 버튼 없음)도 맞춤
async function supRosterSync(list, info) {
  try {
    info = info || {};
    const nm = x => String(x || '').trim(), sup = list.filter(p => p.job === '정비보조' || p.job === '하우스맨');
    const active = [], gone = [], rm = nm(info.removed), on = p => (p.status || '재직') !== '퇴사' && !(/^\d{4}-\d{2}-\d{2}$/.test(p.left || '') && p.left < ymd());   // 12/21 사직서 퇴사일 지나면 퇴사
    sup.forEach(p => { const n = nm(p.name); if (!n) return; if (!on(p)) gone.push(n); else active.push(n); });
    const supA = sup.filter(p => p.job === '정비보조' && on(p)).map(p => nm(p.name));
    const hm = sup.filter(p => p.job === '하우스맨' && on(p)).map(p => nm(p.name)).filter((n, i, a) => n && a.indexOf(n) === i && supA.indexOf(n) < 0).sort();
    if (info.renamedFrom) gone.push(nm(info.renamedFrom));
    const g0 = await S.get('sup_meta/roster') || {}, g = { add: (g0.add || []).slice(), hide: (g0.hide || []).slice(), hm: Array.isArray(g0.hm) ? g0.hm.slice() : [] };
    const goneF = gone.filter(n => active.indexOf(n) < 0), uniq = (n, i, a) => a.indexOf(n) === i;
    const add = g.add.concat(active).filter((n, i, a) => uniq(n, i, a) && goneF.indexOf(n) < 0 && (n !== rm || active.indexOf(n) >= 0));
    const hide = g.hide.filter(n => active.indexOf(n) < 0).concat(goneF).filter(uniq);
    if (JSON.stringify(add) === JSON.stringify(g.add) && JSON.stringify(hide) === JSON.stringify(g.hide) && JSON.stringify(hm) === JSON.stringify(g.hm)) return;
    await S.set('sup_meta/roster', { add, hide, hm, at: S.SERVER_TIME, uid: user.uid });
  } catch (e) { UI.say('정비 지원 이름 고르기 목록을 못 맞췄어요: ' + (e && (e.code || e.message) || e) + '\n정비 지원 앱 관리자 화면의 「👥 정비보조 명단」을 한 번 열면 다시 맞춰져요.'); }
}
function openStaff() {
  const go = () => window.StaffBook.open({ jobs: JOBS, title: '👥 전 파트 직원 명단',
    api: { list: () => S.getQuery('staff', []).then(xs => xs.map(x => Object.assign({}, x.data, { id: x.id }))),
      save: (id, d) => { const o = {}; Object.keys(d).forEach(k => { if (k !== 'id' && d[k] !== undefined) o[k] = d[k]; }); o.at = S.SERVER_TIME; o.uid = user.uid; return S.set('staff/' + id, o); },
      del: id => S.del('staff/' + id),
      newId: () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }, onChange: supRosterSync });
  if (window.StaffBook) { go(); return; }
  const sc = document.createElement('script');
  sc.src = new URL('../rm/app/staff.js?v=' + VER, import.meta.url).href;
  sc.onload = go; sc.onerror = () => UI.say('명단 화면을 못 불러왔어요. 인터넷을 확인하고 다시 눌러 주세요.');
  document.head.appendChild(sc);
}

// ---------- 누르기
document.addEventListener('click', e => {
  // 12/14: 방 변경 더티 알림(sup/{오늘}/auto) 지우기 — 관리자만 (규칙: delete isAdmin)
  { const ac = e.target.closest && e.target.closest('[data-autoclr]');
    if (ac) {
      if (!admin || ac.disabled) return;
      ac.disabled = true; ac.textContent = '지우는 중…';
      const d = ymd();
      Promise.all(String(ac.dataset.autoclr).split(',').filter(Boolean).map(id => S.del('sup/' + d + '/auto/' + id)))
        .then(() => { UI.say('알림을 지웠어요'); reload(true); }, err => { console.warn(err); ac.disabled = false; ac.textContent = '알림 지우기'; UI.say('알림을 못 지웠어요: ' + (err && err.message || err)); });
      return;
    } }
  // 📋 정비보고서 (11/27 소장님): 노트북 · PC 는 주소창 · 탭 없는 따로 창으로 (이미 열려 있으면 그 창을 앞으로). 휴대폰 · 창이 막히면 그냥 이동
  { const jw = e.target.closest && e.target.closest('[data-jbrwin]');
    if (jw && !(window.matchMedia && matchMedia('(pointer:coarse)').matches)) {
      e.preventDefault();
      const fl = jw.dataset.fl, feat = 'popup,left=0,top=0,width=' + (screen.availWidth || 1600) + ',height=' + (screen.availHeight || 900);
      if (fl) {   // 12/6 층 칩: 정비보고서 창이 이미 열려 있으면 다시 읽지 않고 그 층만 보여 줌
        const w = window.open('', 'jbr_window', feat);
        if (!w) { location.href = jw.href; return; }
        let open = false; try { open = /\/jbr\//.test(w.location.pathname); } catch (er) {}
        if (open) w.postMessage({ jbrFl: +fl }, location.origin); else w.location.href = jw.href;
        try { w.focus(); } catch (er) {}
        return;
      }
      const w = window.open(jw.href, 'jbr_window', 'popup,left=0,top=0,width=' + (screen.availWidth || 1600) + ',height=' + (screen.availHeight || 900));
      if (w) { try { w.focus(); } catch (er) {} } else location.href = jw.href;
      return;
    } }
  // 🧳📝 습득물 · 하우스키핑 인수인계 (12/9 소장님): 정비보고서처럼 노트북 · PC 는 따로 창 (오더테이커가 늘 띄워 두는 화면). 휴대폰 · 태블릿 · 창이 막히면 그냥 이동
  { const a = e.target.closest && e.target.closest('a[href]');
    const m = a && !a.target && !(e.ctrlKey || e.metaKey || e.shiftKey) && !(window.matchMedia && matchMedia('(pointer:coarse)').matches) && /\/hub\/(lost|hkho)\/$/.exec(new URL(a.href, location.href).pathname);
    if (m) {
      e.preventDefault();
      const w = window.open(a.href, m[1] + '_window', 'popup,left=0,top=0,width=' + (screen.availWidth || 1600) + ',height=' + (screen.availHeight || 900));
      if (w) { try { w.focus(); } catch (er) {} } else location.href = a.href;
      return;
    } }
  if (e.target.closest && e.target.closest('[data-hkleave]')) { import('./hkleave.js?v=' + VER).then(m => m.open()).catch(err => { console.warn(err); UI.say('연차 현황을 열지 못했어요. 새로 고침 후 다시 해 주세요.'); }); return; }
  const t = e.target.closest && e.target.closest('[data-cmenu],[data-cback],[data-who],[data-login],[data-ref],[data-staff],[data-paperq],[data-logout],[data-up],[data-upd],[data-hdist],[data-voc],[data-vclose],[data-act],[data-sup],[data-actclose],[data-actlogin],[data-asg],[data-go],[data-tab],[data-home],[data-rm],[data-rmclose],[data-unlock],[data-pinchg],a[href="./leave/"],a[href="./insp/"],[data-srvgo],[data-srvmode]');
  if (!t || (t.closest && t.closest('#dz'))) return;
  if (t.matches('a[href="./insp/"]') && !PIN.passed('insp')) { e.preventDefault(); PIN.gate('🔍 인스펙션', 'insp').then(ok => { if (ok) location.href = './insp/'; }); return; }   // 11/28 소장님: 인스펙션도 4자리
  if (t.matches('a[href="./leave/"]') && !PIN.passed()) { e.preventDefault(); PIN.gate('룸메이드 연차 · 근무').then(ok => { if (ok) location.href = './leave/'; }); return; }
  if (t.matches('a[href="./leave/"]')) return;
  if (t.hasAttribute('data-unlock')) { const uk = t.getAttribute('data-unlock') === 'close' ? 'close' : ''; PIN.gate(uk ? '📊 결산' : '인사', uk).then(ok => { if (ok) draw(); }); return; }
  if (t.hasAttribute('data-srvgo') || t.hasAttribute('data-srvmode')) { srvAct(t); return; }
  if (t.hasAttribute('data-pinchg')) { PIN.change(['insp', 'close'].includes(t.getAttribute('data-pinchg')) ? t.getAttribute('data-pinchg') : ''); return; }
  if (t.hasAttribute('data-go') && t.getAttribute('data-go').split('/')[0] === 'close' && !PIN.passed('close')) { PIN.gate('📊 결산', 'close').then(ok => { if (ok) goSec('close', ''); }); return; }
  if (t.hasAttribute('data-go') && t.getAttribute('data-go').split('/')[0] === 'people' && !PIN.passed()) { PIN.gate('인사').then(ok => { if (ok) goSec('people', ''); }); return; }
  if (t.hasAttribute('data-rm')) { openRm(t.getAttribute('data-rm')); return; }
  if (t.hasAttribute('data-rmclose')) { closeRm(); return; }
  if (t.hasAttribute('data-go')) { const g = t.getAttribute('data-go').split('/'); goSec(g[0], g[1] || ''); return; }
  if (t.hasAttribute('data-tab')) { goSec(route.sec, t.getAttribute('data-tab')); return; }
  if (t.hasAttribute('data-home')) { goHome(); return; }
  if (t.hasAttribute('data-cmenu')) { closeFromMenu = true; location.hash = '#close/' + t.getAttribute('data-cmenu'); return; }   // 12/1 결산 항목 (뒤로 = 목록)
  if (t.hasAttribute('data-cback')) { if (closeFromMenu) { closeFromMenu = false; history.back(); } else location.replace('#close'); return; }
  if (t.hasAttribute('data-voc')) { openVoc(); return; }
  if (t.hasAttribute('data-act')) { openAct('act'); return; }
  if (t.hasAttribute('data-sup')) { openAct('sup'); return; }
  if (t.hasAttribute('data-actlogin')) { actLogin(); return; }
  if (t.hasAttribute('data-asg')) { if (t.getAttribute('data-asg') === 'notes') { openAsgNotes(); return; } openAssignUI(t.getAttribute('data-asg') === 'blocks' ? 'blocks' : ''); return; }
  if (t.hasAttribute('data-actclose')) { closeAct(); return; }
  if (t.hasAttribute('data-vclose')) { closeVoc(); load(false); return; }
  if (t.hasAttribute('data-hdist')) { openDist(); return; }
  if (t.hasAttribute('data-up')) {
    const a = t.getAttribute('data-up');
    if (a === 'pick') pickXlsx();
    else if (a === 'send') upSend(false);
    else if (a === 'reset') { clearTimeout(upPoll); up = null; draw(); }
    return;
  }
  if (t.hasAttribute('data-upd')) { if (up && !up.sent && !up.sending) { up.date = t.getAttribute('data-upd'); if (up.buf) upBuild(); else draw(); } return; }
  if (t.hasAttribute('data-who')) { const pw = ($('#pw') || {}).value || ''; login.who = Number(t.getAttribute('data-who')); draw(); const el = $('#pw'); if (el) { el.value = pw; el.focus(); } return; }
  if (t.hasAttribute('data-login')) { doLogin(); return; }
  if (t.hasAttribute('data-ref')) { reload(true); return; }
  if (t.hasAttribute('data-staff')) { openStaff(); return; }
  if (t.hasAttribute('data-paperq')) { import('./paperq.js?v=' + VER).then(m => m.openPaper({ S, today: ymd(), uid: user.uid, by: admin.label, onSaved: async L => { await supRosterSync(L); reload(true); } }))
    .catch(err => { console.warn(err); UI.say('창을 열지 못했어요. 새로 고침 후 다시 해 주세요.'); }); return; }   // 📄 1/1 종이 사직서
  if (t.hasAttribute('data-logout')) {
    UI.ask('로그아웃할까요?\n이 기기의 정비 레포트 · 정비 지원 관리자도 같이 로그아웃돼요.', { ok: '로그아웃' }).then(ok => { if (ok) { PIN.forget(); S.signOut(); } }); return;
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'pw') doLogin(); });
// 새 버전 (11/13 → 11/26): 예전엔 버전이 다르면 바로 새로 고침 → 이제 쉬는 순간에만 (autoreload.js)
// 안 바꾸는 때: 창(정비 레포트 · 정비 지원 · 자동 배정 · 배정 의견 등 .vp) 열림 · 정비보고서 올리는 중 · VOC 창 · 시험 중
if (!window.__hubFast && window.AutoReload) window.AutoReload.start({
  key: 'hub', cur: VER, url: 'version.json',
  safe: () => !document.querySelector('.vp') && !/-lock\b/.test(document.body.className) && !(up && !up.sent) && !vocOpen
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reload(false); });

S.onUser(u => {
  if (vocOpen && !(u && !u.anon)) closeVoc();
  user = u || false;
  admin = u && !u.anon ? ADMINS.filter(a => (a.uid && a.uid === u.uid) || (!a.uid && a.email === u.email))[0] || null : null;
  view = { st: null, busy: false, err: '', at: 0 };
  ex = { rows: null, acts: null, at: 0, busy: false, d: '' };
  if (NT) NT.reset();
  if (ML) ML.reset();
  draw();
  if (admin) reload(true);
  if (admin) setTimeout(embedOpen, 0);
  setTimeout(xwListen, 0);   // 🟢 12/17 퇴실 감지 경고 실시간
});
setInterval(() => { if (admin && document.visibilityState === 'visible') { if (stale()) reload('auto'); else { head(); xwRedraw(); liveCheck(); } } }, 60000);
// 12/24 소장님: 첫 화면을 켜 두면 배정 · 습득물 · 승인 대기가 옛것으로 남고 자정이 지나도 어제 숫자 → 날이 바뀌면 바로, 아니면 10분마다(밤 10시~아침 6시 30분마다) 저절로 새로 읽음
//   첫 화면만 (안쪽 화면은 쓰던 글이 지워질 수 있어 안 함) · 창이 떠 있거나 인터넷이 끊겼으면 다음에
function stale() {
  if (!view.st || view.busy || route.sec || navigator.onLine === false || document.querySelector('.vp')) return false;
  if (view.st.d !== ymd()) return true;
  const H = seoul().getUTCHours();
  return Date.now() - view.at >= (H >= 22 || H < 6 ? 30 : 10) * 60000;
}
// 🟢 12/17 17시: 첫 화면 「인디게이터 화면이 안 보임」이 PC가 다시 잘 읽은 뒤에도 그대로 남음(첫 화면은 열 때 한 번만 읽음)
//   → 퇴실 감지 살아있음(exitw/hb, 1분에 한 번 바뀜)만 실시간으로 듣고, 경고가 바뀌면 첫 화면만 다시 그림 (3분 끊김은 1분 타이머로)
let xwUnsub = null, xwSig = '';
// 12/20: 「오늘 진행 흐름」 칸의 VC · 최대 VC 도 바뀌면 다시 그림
const vcPm = () => seoul(Date.now()).getUTCHours() >= 12;   // VC 진단은 12시부터 (1/2 소장님)
function xwSigOf(v) { return JSON.stringify([vcPm(), xwTodo(v), v.xw && v.xw.vc, v.vm && v.vm.vc]); }
// 12/20 「가장 늦을 메이드」 실시간: 오늘 메이드 완료 기록(recs)을 들어서, 첫 화면이면 20초에 한 번까지 다시 그림
let rcUnsub = null, rcDay = '', rcT = 0;
function recsListen(d) {
  if (rcDay === d && rcUnsub) return;
  if (rcUnsub) { try { rcUnsub(); } catch (e) {} rcUnsub = null; }
  rcDay = d; if (!admin || typeof S.listenQuery !== 'function') return;
  let first = true;
  rcUnsub = S.listenQuery('days/' + d + '/recs', [], L => { if (first) { first = false; return; } if (!view.st || view.st.d !== d) return; view.st.recs = L.map(x => ({ id: x.id, data: x.data }));
    if (rcT) return; rcT = setTimeout(() => { rcT = 0; if (!route.sec && !document.querySelector('.vp')) draw(); }, 20000); }, () => { rcUnsub = null; });
}
function xwRedraw() {
  if (!view.st) return;
  const sig = xwSigOf(view.st);
  if (sig === xwSig) return;
  xwSig = sig;
  if (!route.sec && !document.querySelector('.vp')) draw();
}
// 1/1: 오늘 하비스 퇴실 · 공실(exitw/{오늘})도 들어서 예상 종료시각에 바로 씀 — 다시 그리기는 1분에 한 번까지. 날이 바뀌면 load 뒤 recsListen 이 새 날로
let xdUnsub = null, xdDay = '', xdT = 0;
function xdListen() {
  const d = ymd(); if (xdUnsub && xdDay === d) return;
  if (xdUnsub) { try { xdUnsub(); } catch (e) {} xdUnsub = null; }
  xdDay = d; if (!admin || typeof S.listenDoc !== 'function') return;
  xdUnsub = S.listenDoc('exitw/' + d, x => { if (!view.st || view.st.d !== d) return; view.st.xd = x || null;
    if (xdT) return; xdT = setTimeout(() => { xdT = 0; if (!route.sec && !document.querySelector('.vp')) draw(); }, 60000); }, () => { xdUnsub = null; });
}
function xwListen() {
  if (xwUnsub) { try { xwUnsub(); } catch (e) {} xwUnsub = null; }
  xwSig = '';
  if (!admin || typeof S.listenDoc !== 'function') return;
  xdListen();
  xwUnsub = S.listenDoc('exitw/hb', x => { if (!view.st) return; if (!xwSig) xwSig = xwSigOf(view.st); view.st.xw = x || null; xwRedraw();
    keepVcMax(S, x, admin && admin.label).then(ch => { if (ch && view.st && x) { view.st.vm = { vc: x.vc, at: Number(x.at), from: (view.st.vm && !view.st.vm.__err && view.st.vm.from) || Number(x.at) }; xwRedraw(); } }); }, () => {});
}
draw();
