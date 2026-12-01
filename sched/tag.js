// hub/sched/tag.js — 🏷️ 근무 칸 표시 · 메모 (2026-12-01, 소장님 요청)
// 근무 글자(A·E·C·O…)는 그대로 두고, 칸 위쪽에 작은 글씨로 반차 · 연차 · 대휴(절반) · 대휴 표시나 메모를 붙임. 휴무 칸에도 붙일 수 있음
// 저장: hksched/{YYYY-MM}.tags = { 이름: { 날짜: '반차'|'연차'|'대휴½'|'대휴' } } · 메모는 원래 있던 notes = { 이름: { 날짜: '글' } }
// 편성 계산(solver)·인원 집계에는 안 들어감 (표시만). 나중에 연차 관리로 자동 넘길 때 tags 를 그대로 읽으면 됨 (반차 0.5 · 연차 1)
export const TAGS = ['반차', '연차', '대휴½', '대휴'];
export const TAG_LONG = { '반차': '반차', '연차': '연차', '대휴½': '대휴(절반)', '대휴': '대휴' };
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const tagOf = (tags, n, d) => ((tags || {})[n] || {})[d] || '';
// 칸 위쪽 작은 글씨: 표시가 있으면 표시, 없으면 메모 앞부분 (잘리면 칸에 마우스를 올리거나 아래 메모 목록에서 전체)
export function topHtml(tag, note) {
  const t = tag || note || '';
  return t ? '<s class="tp' + (tag ? ' k' : '') + '">' + esc(t) + '</s>' : '';
}
// 메모 목록 한 줄 글: '반차 · 병원' / '반차' / '병원'
export const lineText = (tag, note) => [tag ? TAG_LONG[tag] || tag : '', note || ''].filter(Boolean).join(' · ');
