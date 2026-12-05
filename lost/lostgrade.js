// 🏷 습득물 소장님 분류 기준 (2026-12-05) — 물건 이름 · 메모 글자로 「경찰 인계(귀중품) / 사전 연락 필요」 제안
//   ★ 같은 파일이 rm/app/lostgrade.js 에도 있음 — 고치면 둘 다 똑같이 고칠 것
//   1. 🚨 경찰 인계 품목 (귀중품): 카드류 · 신분증 · 여권 · 명품 브랜드 제품 · 고가로 보이는 전자제품(태블릿 · 노트북 · 게임기 …)
//      + 원래 규칙(11/22) 현금 · 지갑 · 휴대폰 · 귀금속
//   2. 📞 사전 연락 필요 품목 (선제적으로 고객 연락): 외투 · 명품 브랜드 옷(티셔츠 등) · 누가 봐도 고가로 보이는 것
//   제안일 뿐 — 사람이 체크 칸으로 바꿀 수 있음. 사진이 있으면 AI 판단(ai.police · ai.call)도 같이 씀
export const norm = s => String(s == null ? '' : s).toLowerCase().replace(/[\s()\[\]·.,/_\-~'"]+/g, '');

// 카드류 · 신분증 · 여권 · 현금 · 지갑
const ID = ['카드', '신분증', '주민등록증', '주민증', '면허증', '운전면허', '여권', '패스포트', 'passport', '외국인등록증', '학생증', '사원증', '현금', '지폐', '돈봉투', '수표', '상품권', '외화', '달러', '엔화', '지갑', '머니클립'];
// 고가 전자제품
const ELEC = ['노트북', '맥북', '랩탑', '태블릿', '아이패드', 'ipad', '갤럭시탭', '갤탭', '게임기', '닌텐도', '플스', '플레이스테이션', 'ps4', 'ps5', '스팀덱', '휴대폰', '핸드폰', '스마트폰', '아이폰', 'iphone', '휴대전화', '갤럭시폰', '갤럭시s', '갤럭시z',
  '스마트워치', '애플워치', '갤럭시워치', '에어팟', 'airpods', '갤럭시버즈', '버즈', '무선이어폰', '블루투스이어폰', '헤드폰', '카메라', '디카', '미러리스', 'dslr', '고프로', '액션캠', '드론', '전자책', '킨들'];
// 귀금속
const JEWEL = ['귀금속', '금반지', '금목걸이', '금팔찌', '금귀걸이', '다이아', '진주목걸이', '골드바', '18k', '14k', '24k'];
// 명품 브랜드 (한글 · 영어)
const BRAND = ['명품', '루이비통', '루이뷔통', '샤넬', '구찌', '에르메스', '프라다', '디올', '버버리', '셀린느', '생로랑', '입생로랑', '발렌시아가', '보테가', '펜디', '고야드', '미우미우', '로에베', '지방시', '발렌티노', '톰브라운', '몽클레어', '몽클레르', '롤렉스', '오메가', '까르띠에', '티파니', '불가리', '반클리프', '몽블랑', '페라가모', '막스마라', '스톤아일랜드', '메종마르지엘라', '마르지엘라', '크롬하츠', '골든구스', '파텍필립', '쇼파드',
  'louisvuitton', 'chanel', 'gucci', 'hermes', 'prada', 'dior', 'burberry', 'celine', 'saintlaurent', 'ysl', 'balenciaga', 'bottega', 'fendi', 'goyard', 'miumiu', 'loewe', 'givenchy', 'valentino', 'thombrowne', 'moncler', 'rolex', 'omega', 'cartier', 'tiffany', 'bulgari', 'bvlgari', 'montblanc', 'ferragamo', 'maxmara', 'stoneisland', 'margiela', 'chromehearts', 'goldengoose'];
// 옷 (명품 옷은 경찰이 아니라 고객 연락)
const CLOTH = ['티셔츠', '셔츠', '반팔', '긴팔', '맨투맨', '후드', '니트', '스웨터', '가디건', '블라우스', '원피스', '치마', '스커트', '바지', '청바지', '반바지', '레깅스', '조끼', '모자', '목도리', '머플러', '스카프', '옷', '의류'];
// 외투
const COAT = ['외투', '아우터', '코트', '패딩', '점퍼', '잠바', '자켓', '재킷', '바람막이', '무스탕', '트렌치', '파카', '야상', '블레이저', '플리스', '후리스', '롱패딩', '숏패딩', '경량패딩', '다운점퍼', '구스다운'];
// 누가 봐도 고가 (글자로 알 수 있는 것만 — 사진은 AI가 따로 봄)
const PRICEY = ['고가', '고급', '비싼', '비싸', '브랜드', '시계', '골프채', '골프클럽', '골프백', '유모차', '카시트', '전동킥보드', '캐리어'];
// 값싼 것 — 위 말이 들어 있어도 제안 안 함 (예: 카드 충전기 X, 「충전기」 「케이블」 「케이스」만 있는 것)
const CHEAP = ['충전기', '충전선', '케이블', '어댑터', '아답터', '케이스', '거치대', '보조배터리', '장난감', '모형', '포토카드', '포카', '명함', '영수증', '쿠폰', '옷장', '옷걸이', '룸키', '키카드', '객실카드', '카드키'];

// 전자제품 딸린 것 (「노트북 충전기」는 노트북이 아님)
const ACC = ['충전기', '충전선', '케이블', '어댑터', '아답터', '거치대', '보조배터리', '파우치', '필름'];
const has = (t, L) => L.filter(w => t.indexOf(norm(w)) >= 0);
// 「카드키 · 룸키」처럼 값싼 말 안에만 들어 있으면 빼기: 값싼 말을 지운 글에서 다시 찾음
const strip = t => CHEAP.reduce((s, w) => s.split(norm(w)).join(' '), t);

/**
 * 물건 글 → { g: 'police' | 'call' | '', why: '여권' }
 *  x = 대장 한 줄 { item, note } 또는 글
 */
export function grade(x) {
  const raw = norm(typeof x === 'string' ? x : [x && x.item, x && x.note].join(' '));
  if (!raw) return { g: '', why: '' };
  const t = strip(raw);
  const brand = has(t, BRAND), cloth = has(t, CLOTH), coat = has(t, COAT);
  const id = has(t, ID), elec = has(t, ELEC), jewel = has(t, JEWEL);
  if (id.length) return { g: 'police', why: id[0] };
  if (elec.length && !has(raw, ACC).length) return { g: 'police', why: elec[0] };
  if (jewel.length) return { g: 'police', why: jewel[0] };
  if (brand.length && !cloth.length && !coat.length) return { g: 'police', why: brand.filter(b => b !== '명품').length ? '명품 ' + brand.filter(b => b !== '명품')[0] : '명품' };
  if (brand.length) return { g: 'call', why: '명품 옷' };
  if (coat.length) return { g: 'call', why: '외투' };
  const p = has(t, PRICEY);
  if (p.length) return { g: 'call', why: '고가 ' + p[0] };
  return { g: '', why: '' };
}
export const GRADE_TEXT = {
  police: '🚨 경찰 인계 품목 — 카드 · 신분증 · 여권 · 명품 · 고가 전자제품',
  call: '📞 사전 연락 필요 — 외투 · 명품 옷 · 누가 봐도 고가'
};
