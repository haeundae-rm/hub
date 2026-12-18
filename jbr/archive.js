// 🗄 정비보고서 매달 바깥 보관 (2026-12-18 소장님 「1번 진행해줘」)
//   왜: 서버 백업은 98일까지 + 모두 같은 구글(파이어베이스) 프로젝트 안. 임금 · 결산 자료는 3년 보관해야 함
//   어떻게: 소장 · 부소장이 정비보고서를 열면 (하루 한 번 넘지 않게) 지난달 자료가 아직 안 보관됐거나 그 뒤 바뀌었으면
//     ① 「⬇ 월 엑셀」과 똑같은 정비결산 엑셀 (결산 화면 숫자 그대로 — 메이드별 정비수 · 연장근로 · 근태 · 시상 · 날마다 격자)
//     ② 원본 자료 (그달 정비보고서 문서 전부 + 명단/시상/근태 설정 + 변경 기록 전부, gzip JSON — 앱을 다시 세울 때 쓰는 것)
//     를 소장님 구글 드라이브 「정비보고서 보관 (자동)/YYYY-MM/」 에 올림 (Apps Script 웹 앱 cloud/archive_gas/Code.gs, 소장님 계정으로 실행)
//   기록: meta/archive = { months: { 'YYYY-MM': { at, sig, by, files:[{name,url,size}], folder } } }  (규칙 그대로: meta 쓰기 관리자)
//   서버 계산을 따로 만들지 않은 까닭: 결산 숫자 계산이 정비보고서 화면 안에만 있음 → 똑같이 다시 만들면 숫자가 어긋날 수 있음. 화면 계산을 그대로 씀
//   서버가 「아직 안 보관됨」을 알려 줌: Apps Script 가 매일 아침 3일~10일에 지난달 보관이 없으면 소장님 메일로 알림

export const URL_GAS = 'https://script.google.com/macros/s/AKfycbzPK53RPOgxIxRIYr9QE2F0clqxI5ib72yS7xDchkepXJRNeC5485CXXuGuMhGwM_g_ig/exec';   // Apps Script 「정비보고서 보관」 (소장님 계정, 12/18 배포 — 고칠 땐 같은 배포에 새 버전)
export const RE_MIN = 20 * 3600e3;   // 같은 달을 다시 올리는 간격 (바뀌었을 때만, 하루 한 번 꼴)

// 'YYYY-MM-DD' → 지난달 'YYYY-MM'
export function prevMonth(today) { const y = +today.slice(0, 4), m = +today.slice(5, 7); return m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0'); }

// 그달 자료가 바뀌었는지 알아보는 짧은 글자 (문서마다 저장 시각 + 설정 저장 시각)
export function sigOf(docs, m, cfg) {
  const s = (docs || []).filter(d => d && d.date && d.date.slice(0, 7) === m).map(d => d.date + ':' + Number(d.at || 0)).sort().join('|') + '#' + Number((cfg && cfg.at) || 0);
  let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36) + '.' + s.length;
}

// 올릴지: 아직 없음 → 올림 · 바뀜 + 지난번에서 RE_MIN 지남 → 올림 · 그 밖엔 안 함
export function need(prev, sig, now) {
  if (!prev || !prev.at) return 'first';
  if (prev.sig !== sig && now - Number(prev.at) >= RE_MIN) return 'changed';
  return '';
}

const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
async function gz(text) {
  if (typeof CompressionStream !== 'function') return { blob: new Blob([text], { type: 'application/json' }), ext: '.json', mime: 'application/json' };
  const s = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
  return { blob: await new Response(s).blob(), ext: '.json.gz', mime: 'application/gzip' };
}

// ctx: { S, m, docs, cfg, by, ver, book: () => Promise<{blob, fn}>, url?, post?(url, bodyText) }
export async function run(ctx) {
  const { S, m } = ctx;
  const cur = await S.get('meta/archive', true).catch(() => S.get('meta/archive'));
  const prev = cur && cur.months && cur.months[m], sig = sigOf(ctx.docs, m, ctx.cfg), why = need(prev, sig, Date.now());
  if (!why) return { skip: true, m };
  const days = (ctx.docs || []).filter(d => d && d.date && d.date.slice(0, 7) === m).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!days.length) return { skip: true, m, empty: true };
  // ② 원본 자료: 변경 기록까지 (날마다 한 번 읽기)
  const logs = {};
  for (const d of days) { try { logs[d.date] = (await S.getQuery('jbr/' + d.date + '/log', [])).map(x => Object.assign({ id: x.id }, x.data)).sort((a, b) => Number(a.at || 0) - Number(b.at || 0)); } catch (e) { logs[d.date] = { err: String((e && (e.code || e.message)) || e) }; } }
  const raw = JSON.stringify({ kind: 'jbr-archive', v: 1, m, made: Date.now(), by: ctx.by, ver: ctx.ver, sig, days, cfg: ctx.cfg || null, logs });
  const R = await gz(raw);
  // ① 정비결산 엑셀 (화면과 같은 계산)
  const B = await ctx.book();
  const files = [
    { n: B.fn, mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', b64: await b64(B.blob) },
    { n: '원본자료_' + m + R.ext, mime: R.mime, b64: await b64(R.blob) }
  ];
  const body = JSON.stringify({ t: await S.idToken(), m, why, by: ctx.by, n: days.length, files });
  const post = ctx.post || (async (u, b) => { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: b, redirect: 'follow' }); return r.json(); });
  const res = await post(ctx.url || URL_GAS, body);
  if (!res || !res.ok) throw new Error((res && res.err) || '드라이브 응답 없음');
  const rec = { at: Date.now(), sig, by: ctx.by, why, n: days.length, files: (res.files || []).map(f => ({ name: String(f.name || '').slice(0, 120), url: String(f.url || '').slice(0, 300), size: Number(f.size) || 0 })), folder: String(res.folder || '').slice(0, 300) };
  await S.merge('meta/archive', { months: { [m]: rec }, at: S.SERVER_TIME, by: ctx.by });
  return { ok: true, m, why, rec };
}
