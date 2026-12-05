// 🧳 습득물 관리대장 셈 (2026-11-22) — 화면 · 서버 함수 · 시험이 같이 씀 (Firebase 없음)
// 대장 한 줄 = lost/{id} { date, no, room, item, cat, police, place, note, by, src('app'|'hub'), chk, act, actDay, actBy, memo, clientAt, at }
// 규칙 (소장님 11/22): 귀중품 · 카드 · 신분증 → 찾아가지 않으면 경찰 인계 / 그 밖은 한 달 보관 뒤 폐기
// 12/5 소장님 분류 기준 (lostgrade.js): 🚨 경찰 인계(police, 귀중품) / 📞 사전 연락 필요(call) — 외투 · 명품 옷 · 누가 봐도 고가
//   call: true/false = 사람이 정함(허브 저장 · 메이드 접수), 없으면(옛 줄) 기준으로 제안. [고객 연락] 조치를 고르면 연락 대기에서 빠짐
import { grade } from './lostgrade.js?v=2026.12.05-7';
export { grade };
export const CATS = ['의류', '잡화', '귀중품', '파손주의', '음식', '기타'];
export const DONE = ['F/D', '택배', '직접인계', '폐기', '경찰 인계'];            // 조치 완료 (엑셀 대장 '설정' 시트와 같은 뜻 + 경찰 인계)
export const KEEP = ['고객 연락', '고객요청', '직원요청', '귀중품 보관함', '습득물 냉장고', '파손주의 보관함'];   // 완료 아님 — 처리 대기에 남음 (12/2 고객요청 · 직원요청 추가)
export const ACTS = DONE.concat(KEEP);
export const DISPOSE_DAYS = 30;

const dayMs = d => Date.parse(d + 'T00:00:00Z');
export const ageDays = (x, today) => Math.round((dayMs(today) - dayMs(x.date)) / 864e5);
// 12/2: 조치 여러 개 고르기 — act 는 ', ' 로 이은 글 (예: '고객요청, 귀중품 보관함'), 하나라도 완료 조치면 조치 완료
export const SEP = ', ';
export const actList = a => String((a && typeof a === 'object' ? a.act : a) || '').split(',').map(v => v.trim()).filter(Boolean);
export const actJoin = arr => ACTS.filter(a => arr.indexOf(a) >= 0).join(SEP);   // 단추 순서대로
export const actToggle = (act, a) => { const L = actList(act); const i = L.indexOf(a); if (i >= 0) L.splice(i, 1); else L.push(a); return actJoin(L); };
export const hasDone = act => actList(act).some(a => DONE.indexOf(a) >= 0);
export const isDone = x => hasDone(x.act);
export const isValuable = x => x.cat === '귀중품' || !!x.police;
/** 📞 사전 연락 필요 품목 (경찰 인계 품목은 아님) */
export const isCall = x => !!x && !isValuable(x) && (x.call === true || (x.call == null && ((x.ai && x.ai.call === true) || grade(x).g === 'call')));
/** 고객에게 연락했거나 고객이 먼저 찾음 */
export const called = x => actList(x).some(a => a === '고객 연락' || a === '고객요청');
const tOf = x => Number(x.clientAt) || Number(x.at) || 0;
export const byTime = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : tOf(a) - tOf(b));

/** 처리할 것: 폐기 대상(30일 지난 일반 물품) · 경찰 인계 대기(귀중품) · 고객 연락 대기 · 확인 안 함(오늘 · 어제) */
export function todo(list, today) {
  const L = (list || []).filter(x => x && x.date && !isDone(x));
  return {
    dispose: L.filter(x => !isValuable(x) && x.cat !== '음식' && !(isCall(x) && !called(x)) && ageDays(x, today) >= DISPOSE_DAYS).sort(byTime),   // 연락 대기인 것은 연락부터
    call: L.filter(x => isCall(x) && !called(x)).sort(byTime),
    food: L.filter(x => x.cat === '음식' && ageDays(x, today) >= 3).sort(byTime),   // 음식은 오래 두지 않게 (3일)
    police: L.filter(x => isValuable(x)).sort(byTime),
    unchecked: (list || []).filter(x => x && !x.chk && ageDays(x, today) <= 1).sort(byTime)
  };
}
/** 귀중품 모아보기 (그 달) — 보관 중 먼저, 조치 완료 뒤 */
export function valuables(list, ym) {
  const L = (list || []).filter(x => x && x.date && x.date.slice(0, 7) === ym && isValuable(x));
  return L.filter(x => !isDone(x)).sort(byTime).concat(L.filter(isDone).sort(byTime));
}
/** 엑셀 (그 달): '대장' 한 장 + '귀중품 모아보기' — xlsxw.book 모양 */
export function excel(list, ym) {
  const L = (list || []).filter(x => x && x.date && x.date.slice(0, 7) === ym).sort(byTime);
  const H = ['발견일', '객실 번호', '습득물 내용', '분류', '확인', '조치 내용', '조치일', '특이사항', '접수'];
  const md = d => Number(d.slice(5, 7)) + '/' + Number(d.slice(8));
  const row = x => [md(x.date), x.room, x.item, x.cat + (x.police ? ' · 경찰 인계' : isCall(x) ? ' · 사전 연락' : ''), x.chk ? 1 : '', x.act, x.actDay ? md(x.actDay) : '', [x.note, x.memo].filter(Boolean).join(' / '), x.src === 'app' ? x.by + ' (앱)' : (x.by || '수기')]
    .map((v, i) => ({ v: v == null ? '' : v, s: i === 2 || i === 7 ? 'wrap' : 'cell' }));
  const title = Number(ym.slice(0, 4)) + '년 ' + Number(ym.slice(5)) + '월';
  const V = valuables(L, ym), open = V.filter(x => !isDone(x)).length;
  const sheet = (name, t, sub, rows) => ({
    name, cols: [8, 9, 26, 9, 6, 18, 8, 22, 12], merge: ['A1:I1', 'A2:I2'], freeze: 3,
    rows: [[{ v: t, s: 'title' }], [{ v: sub, s: 'sub' }], H.map(v => ({ v, s: 'head' }))].concat(rows.length ? rows.map(row) : [[{ v: '없음', s: 'cell' }]])
  });
  return [
    sheet('대장', '객실 습득물 관리 대장 · ' + title, '총 ' + L.length + '건 · 조치 완료 ' + L.filter(isDone).length + '건', L),
    sheet('귀중품 모아보기', '귀중품 모아보기 · ' + title, '보관 중 ' + open + '건 / 조치 완료 ' + (V.length - open) + '건', V)
  ];
}
/** 대장 한 줄 검사 (허브 수기 기재 · 고치기) — 틀리면 글, 맞으면 '' */
export function check(x) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x.date || '')) return '날짜를 골라 주세요.';
  if (!x.room || !(/^\d{3,4}$/.test(x.room) || x.room === '공용')) return '객실 번호(3~4자리) 또는 "공용"을 적어 주세요.';
  if (!String(x.item || '').trim()) return '습득물 내용을 적어 주세요.';
  if (CATS.indexOf(x.cat) < 0) return '분류를 골라 주세요.';
  if (x.act && actList(x.act).some(a => ACTS.indexOf(a) < 0)) return '조치를 골라 주세요.';
  return '';
}

// ---------- 🔍 찾기 (2026-12-04 소장님: 검색창 하나로 물건 · 특이사항 · 호실 + 단어가 정확하지 않아도 비슷한 물건 + 호실 · 기간)
// 글자는 띄어쓰기 · 대소문자 무시. 낱말마다(띄어 쓴 것) 모두 맞아야 「찾은 것」.
//   숫자 3~4자리 = 호실 (1316) · 숫자 1~2자리 또는 「13층」 = 그 층 · 그 밖 = 물건 이름 · 분류 · 메이드 메모 · 특이사항 · 조치 · 접수자
// 「비슷한 물건」 = 아래 묶음(같은 무리 말) + 글자가 많이 겹치는 말(오타 · 붙여쓰기). AI(Gemini)는 화면에서 따로 더함
export const SIMILAR = [
  ['지갑', '카드지갑', '명함지갑', '동전지갑', '반지갑', '장지갑', '머니클립', '파우치', '손가방', '클러치'],
  ['파우치', '화장품가방', '화장품파우치', '세면가방', '세면도구', '파우치백', '손가방', '클러치', '지갑', '필통'],
  ['가방', '백팩', '배낭', '쇼핑백', '에코백', '크로스백', '숄더백', '토트백', '손가방', '클러치', '캐리어', '파우치', '보스턴백'],
  ['휴대폰', '핸드폰', '스마트폰', '아이폰', '갤럭시', '휴대전화', '폴더폰', '폰케이스'],
  ['충전기', '충전선', '케이블', '어댑터', '아답터', '보조배터리', '멀티탭', 'c타입', '8핀', '충전'],
  ['이어폰', '에어팟', '버즈', '헤드폰', '헤드셋', '블루투스', '무선이어폰', '이어폰케이스'],
  ['시계', '손목시계', '스마트워치', '애플워치', '갤럭시워치', '워치'],
  ['반지', '귀걸이', '목걸이', '팔찌', '발찌', '피어싱', '액세서리', '악세사리', '악세서리', '주얼리', '브로치'],
  ['안경', '선글라스', '썬글라스', '안경집', '안경케이스', '렌즈', '콘택트렌즈', '렌즈통'],
  ['옷', '의류', '티셔츠', '셔츠', '남방', '블라우스', '바지', '반바지', '청바지', '치마', '스커트', '원피스', '자켓', '재킷', '점퍼', '잠바', '패딩', '바람막이', '가디건', '후드', '후드티', '맨투맨', '니트', '조끼', '코트', '잠옷', '속옷', '양말', '레깅스'],
  ['수영복', '래시가드', '비키니', '수영모', '물안경', '수경', '튜브', '구명조끼', '아쿠아슈즈'],
  ['모자', '캡모자', '야구모자', '비니', '버킷햇', '벙거지', '썬캡', '선캡'],
  ['신발', '슬리퍼', '운동화', '샌들', '구두', '크록스', '부츠', '쪼리', '아쿠아슈즈'],
  ['화장품', '립스틱', '립밤', '틴트', '로션', '스킨', '토너', '에센스', '크림', '선크림', '썬크림', '파운데이션', '쿠션', '팩트', '향수', '고데기', '드라이기', '헤어롤', '빗', '파우치'],
  ['신분증', '주민등록증', '운전면허증', '면허증', '여권', '학생증', '사원증', '외국인등록증'],
  ['카드', '신용카드', '체크카드', '교통카드', '멤버십카드', '카드지갑', '지갑'],
  ['현금', '지폐', '동전', '봉투', '돈봉투', '상품권', '외화', '달러', '엔화'],
  ['장난감', '인형', '레고', '피규어', '미니카', '로봇', '블록', '공룡', '애착인형'],
  ['아기', '유아', '젖병', '쪽쪽이', '공갈젖꼭지', '기저귀', '턱받이', '아기띠', '유모차', '이유식', '애착인형'],
  ['약', '약봉투', '약통', '영양제', '안약', '연고', '파스', '밴드', '비타민', '인슐린'],
  ['우산', '양산', '장우산', '접이식우산', '우비'],
  ['열쇠', '차키', '자동차키', '스마트키', '키링', '열쇠고리', '키홀더'],
  ['책', '노트', '공책', '다이어리', '수첩', '필통', '볼펜', '서류', '파일'],
  ['노트북', '태블릿', '아이패드', '갤럭시탭', '마우스', '키보드', '맥북', '전자책', '닌텐도', '게임기'],
  ['카메라', '디카', '고프로', '액션캠', '삼각대', '셀카봉', '짐벌', '렌즈'],
  ['텀블러', '물병', '보온병', '컵', '머그', '빨대컵', '보틀'],
  ['음식', '술', '맥주', '소주', '와인', '양주', '음료', '과자', '김치', '반찬', '과일', '케이크', '도시락'],
  ['머리끈', '헤어밴드', '머리띠', '머리핀', '집게핀', '헤어핀', '곱창밴드', '헤어집게'],
  ['목도리', '머플러', '스카프', '장갑', '숄', '넥워머'],
  ['베개', '쿠션', '담요', '이불', '목베개'],
  ['전자담배', '담배', '라이터', '액상'],
  // 색 (「검은 지갑」 ↔ 「검정 지갑」)
  ['검정', '검은', '검정색', '블랙', '까만', '까망'], ['흰색', '하얀', '하얀색', '화이트', '흰'], ['빨간', '빨강', '빨간색', '레드'], ['파란', '파랑', '파란색', '블루', '남색', '네이비'],
  ['노란', '노랑', '노란색', '옐로우'], ['초록', '초록색', '녹색', '그린'], ['분홍', '분홍색', '핑크'], ['회색', '그레이', '쥐색'], ['갈색', '브라운', '밤색'], ['보라', '보라색', '퍼플'], ['금색', '골드'], ['은색', '실버']
];
export const norm = s => String(s == null ? '' : s).toLowerCase().replace(/[\s()\[\]·.,/_\-~]+/g, '');
const big = s => { const o = []; for (let i = 0; i < s.length - 1; i++) o.push(s.slice(i, i + 2)); return o; };
/** 글자 겹침 (두 글자씩) 0~1 — 「에어팟」 ≈ 「에어팟프로」, 「바람막기」 ≈ 「바람막이」 */
export function near(a, b) {
  a = norm(a); b = norm(b); if (a.length < 2 || b.length < 2) return 0;
  const A = big(a), B = big(b); let n = 0; const left = B.slice();
  A.forEach(x => { const i = left.indexOf(x); if (i >= 0) { n++; left.splice(i, 1); } });
  return 2 * n / (A.length + B.length);
}
/** 긴 이름 안에서 가장 비슷한 토막 (「바람막기」 ↔ 「검정 바람막이」) */
export function nearIn(w, item) {
  w = norm(w); item = norm(item); let b = near(w, item);
  for (let n = w.length - 1; n <= w.length + 1; n++) for (let i = 0; i + n <= item.length; i++) b = Math.max(b, near(w, item.slice(i, i + n)));
  return b;
}
/** 낱말 → 같은 무리 말들 (자기 빼고, 두 글자 이상) */
export function kin(t) {
  t = norm(t); if (t.length < 2) return [];
  const out = new Set();
  SIMILAR.forEach(g => { if (g.some(w => { w = norm(w); return w === t || (w.length >= 2 && (w.indexOf(t) >= 0 || t.indexOf(w) >= 0)); })) g.forEach(w => { w = norm(w); if (w.length >= 2 && w !== t) out.add(w); }); });
  return [...out];
}
/** 검색 글 → 낱말 { room:[호실], floor:[층], words:[말] } */
export function parseQ(q) {
  const R = { room: [], floor: [], words: [] };
  String(q || '').trim().split(/\s+/).filter(Boolean).forEach(t => {
    let m;
    if ((m = /^(\d{3,4})호?$/.exec(t))) R.room.push(m[1]);
    else if ((m = /^(\d{1,2})(층|f|F)?$/.exec(t))) R.floor.push(String(Number(m[1])));
    else if (norm(t)) R.words.push(norm(t));
  });
  return R;
}
const textOf = x => norm([x.item, x.cat, x.note, x.memo, x.act, x.by, x.ai && x.ai.item, x.room, x.police ? '경찰' : '', isCall(x) ? '연락' : ''].join(' '));
const floorOf = r => /^\d{3,4}$/.test(r || '') ? String(Number(String(r).slice(0, -2))) : '';
/**
 * 찾기: list 중 기간(from~to, 'YYYY-MM-DD', 빈 칸 = 끝없음) · 상태(st: ''|'open'|'done') 안에서
 *  → { hit:[찾은 것], like:[{x, why}] 비슷한 물건 } — 둘 다 최근 날짜 먼저
 */
export function search(list, q, o) {
  o = o || {};
  const Q = parseQ(q);
  const L = (list || []).filter(x => x && x.date && (!o.from || x.date >= o.from) && (!o.to || x.date <= o.to) &&
    (!o.st || (o.st === 'done' ? isDone(x) : !isDone(x))));
  const placeOk = x => (!Q.room.length || Q.room.indexOf(String(x.room)) >= 0) && (!Q.floor.length || Q.floor.indexOf(floorOf(x.room)) >= 0);
  const newest = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (Number(b.clientAt) || 0) - (Number(a.clientAt) || 0));
  if (!Q.room.length && !Q.floor.length && !Q.words.length) return { hit: L.slice().sort(newest), like: [], q: Q, empty: true };
  const hit = [], like = [];
  const K = Q.words.map(kin);
  L.forEach(x => {
    if (!placeOk(x)) return;
    const T = textOf(x);
    if (Q.words.every(w => T.indexOf(w) >= 0)) { hit.push(x); return; }
    // 비슷한 물건: 낱말마다 그대로 있거나 · 같은 무리 말이 있거나 · 물건 이름과 글자가 많이 겹침 — 적어도 하나는 「비슷함」으로 맞아야
    const item = norm(x.item); let why = [];
    const ok = Q.words.every((w, i) => {
      if (T.indexOf(w) >= 0) return true;
      const k = K[i].filter(v => T.indexOf(v) >= 0)[0]; if (k) { why.push(k); return true; }
      if (w.length >= 3 && nearIn(w, item) >= 0.6) { why.push('글자 비슷'); return true; }
      return false;
    });
    if (ok && why.length) like.push({ x, why: why.filter((v, i, a) => a.indexOf(v) === i).join(' · ') });
  });
  hit.sort(newest); like.sort((a, b) => newest(a.x, b.x));
  return { hit, like, q: Q };
}
