// 🖼 도착 대비 현황 공유 이미지 (2027-01-01 소장님: 머리줄 내비를 누르면 원청 공유용 네모난 이미지로)
//   정사각형 1080 (2배 = 2160px) 를 캔버스에 직접 그림 → 바깥 도구 없이, 인터넷이 끊겨도 만들어짐
//   원청에 나가는 그림이라 메이드 성함, 입력한 분, 「더 배정」(안에서 볼 것)은 넣지 않음. 소장님 문서 규칙: 가운뎃점 안 씀
//   쓰는 곳: index.html arrShot() — window.ARRSHOT.open({ day, now, at, src, today, vc, vmax: Promise, want, dn, ag, pct, rows:[{ t, want, ok, need, pct }], more, onMore })
//   1/1 소장님: 위쪽 칸 = 체크인 전 최대 VC / 현재 VC / 도착 예정 / 정비완료 / 정비율. 최대 VC 는 이미 저장되던 meta/vcmax_{날} (06시 ~ 14시 직전, vcmax.js)
//   정비완료 = 배정된 방 중 마친 방 (정비율과 같은 셈). 숫자를 못 받으면 「—」
(() => {
  const S = 1080, K = 2, P = 52, NAVY = '#14284B', INK = '#1F2A3D', MUTE = '#6B7689', LINE = '#E6EAF0', RED = '#C62828', GREEN = '#1E7E45', GOLD = '#96702A', BLUE = '#2F6DB5';
  const F = (w, px) => w + ' ' + px + "px Inter,'Noto Sans KR','Malgun Gothic',sans-serif", DOW = ['일', '월', '화', '수', '목', '금', '토'];
  const LV = [['여유', GREEN, '#fff', LINE], ['보통', '#8A5A00', '#FFF7E3', '#F2D49B'], ['부족', RED, '#FDECEC', '#F3B5B5']];
  const WORDS = '실시간 한화리조트 해운대 객실과 도착 대비 객실 정비 현황 년월일화수목금토 기준 전체 공실 진단 여유 보통 부족 예정 남은 완료 정비율 타입 준비 전산 하비스 배정 중 비율';

  async function fonts() {   // 글자 모양을 먼저 받아 둠 (못 받아도 2.5초 뒤 컴퓨터 글꼴로)
    if (!document.fonts || !document.fonts.load) return;
    const L = []; [500, 700, 900].forEach(w => L.push(document.fonts.load(w + " 24px 'Noto Sans KR'", WORDS))); [600, 700, 800].forEach(w => L.push(document.fonts.load(w + ' 24px Inter', '0123456789%:ABCXYZ')));
    await Promise.race([Promise.all(L).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
  }
  function paint(D) {
    const cv = document.createElement('canvas'); cv.width = cv.height = S * K; const c = cv.getContext('2d'); c.scale(K, K); c.textBaseline = 'middle';
    const box = (x, y, w, h, r, fill, line) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = 1.5; c.stroke(); } };
    const txt = (s, x, y, font, color, al) => { c.font = font; c.fillStyle = color; c.textAlign = al || 'left'; c.fillText(s, x, y); return c.measureText(s).width; };
    // 숫자 + 작은 단위(실, %)를 한 덩어리로 가운데 (cx) 또는 오른쪽 끝(al = 'right') 맞춤
    const num = (v, u, x, y, px, color, al) => { c.font = F(800, px); const a = c.measureText(v).width; c.font = F(700, px * .5); const b = u ? c.measureText(u).width + px * .08 : 0, x0 = al === 'right' ? x - a - b : x - (a + b) / 2;
      txt(v, x0, y, F(800, px), color); if (u) txt(u, x0 + a + px * .08, y + px * .14, F(700, px * .5), color); };
    c.fillStyle = '#F2F5F9'; c.fillRect(0, 0, S, S); c.fillStyle = NAVY; c.fillRect(0, 0, S, 10);
    // 머리: 제목 왼쪽, 날짜와 시각 오른쪽
    const d = new Date(D.day + 'T00:00:00Z');
    txt('한화리조트 해운대 객실과', P, 62, F(700, 22), GOLD); txt('도착 대비 객실 정비 ' + (D.today ? '실시간 ' : '') + '현황', P - 2, 114, F(900, 48), NAVY);
    txt((d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일 (' + DOW[d.getUTCDay()] + ')', S - P, D.now ? 68 : 114, F(800, 32), NAVY, 'right');
    if (D.now) txt(D.now + ' 기준', S - P, 114, F(700, 26), MUTE, 'right');
    // 큰 숫자 칸
    const T = [['체크인 전 최대 VC'].concat(D.vm ? [String(D.vm.vc), '실', NAVY] : ['—', '', MUTE])];
    if (D.vc && D.vc.lv == null) T.push(['현재 VC', String(D.vc.v), '실', NAVY]);   // 1/2 소장님: 12시 전에는 진단 없이 숫자만
    else if (D.vc) { const l = LV[D.vc.lv] || LV[0]; T.push(['현재 VC', String(D.vc.v), '실', l[1], l[2], l[3], '(진단 : ' + l[0] + ')']); } else if (D.today) T.push(['현재 VC', '—', '', MUTE]);
    T.push(['도착 예정', String(D.want), '실', NAVY]); T.push(['정비완료', String(D.dn), '실', GREEN]); T.push(['정비율'].concat(D.pct != null ? [String(D.pct), '%', BLUE] : ['—', '', MUTE]));
    const gap = 14, kw = (S - 2 * P - gap * (T.length - 1)) / T.length, ky = 166, kh = 146;
    T.forEach((t, i) => { const x = P + i * (kw + gap); box(x, ky, kw, kh, 20, t[4] || '#fff', t[5] || LINE); txt(t[0], x + kw / 2, ky + 32, F(700, 20), t[4] && t[4] !== '#fff' ? t[3] : MUTE, 'center'); num(t[1], t[2], x + kw / 2, ky + 82, 58, t[3]); if (t[6]) txt(t[6], x + kw / 2, ky + 126, F(700, 17), t[3], 'center'); });
    // 타입별 표: 남은 정비 많은 순. 줄 높이는 타입 수에 맞춰
    const ty = ky + kh + 20, th = S - 92 - ty, hh = 54, n = Math.max(1, D.rows.length), rh = Math.min(104, (th - hh - 10) / n), fs = Math.max(21, Math.min(38, rh * .5)), L = P + 32, Rr = S - P - 32;
    const X = { want: 372, ok: 528, bar: 612, pct: 830 };
    box(P, ty, S - 2 * P, th, 22, '#fff', LINE);
    [['타입', L, 'left'], ['도착 예정', X.want, 'right'], ['준비 완료', X.ok, 'right'], ['정비율', X.bar, 'left'], ['남은 정비', Rr, 'right']].forEach(h => txt(h[0], h[1], ty + hh / 2 + 4, F(700, 20), MUTE, h[2]));
    D.rows.forEach((y, i) => { const t0 = ty + hh + i * rh, m = t0 + rh / 2;
      c.fillStyle = LINE; c.fillRect(P + 20, t0, S - 2 * P - 40, 1.5);
      txt(y.t, L, m, F(800, fs), NAVY); num(String(y.want), '', X.want, m, fs * .92, INK, 'right'); num(String(y.ok), '', X.ok, m, fs * .92, INK, 'right');
      if (y.pct != null) { const bw = X.pct - X.bar - 84, bh = Math.max(10, Math.min(16, rh * .2)); box(X.bar, m - bh / 2, bw, bh, bh / 2, '#E8EDF4'); if (y.pct > 0) { const w = Math.max(bh, bw * Math.min(100, y.pct) / 100); box(X.bar, m - bh / 2, w, bh, bh / 2, y.pct >= 100 ? GREEN : BLUE); } txt(y.pct + '%', X.pct, m, F(700, fs * .72), INK, 'right'); }
      else txt('배정 없음', X.bar, m, F(500, fs * .62), MUTE);
      if (y.need) num(String(y.need), '실', Rr, m, fs * 1.14, RED, 'right'); else txt('완료', Rr, m, F(700, fs * .8), GREEN, 'right'); });
    const vf = D.vm && +D.vm.from ? new Date(+D.vm.from + 9 * 36e5).toISOString().slice(11, 16) : '', late = vf > '08:00' ? ' (' + vf + '부터 기록)' : '';   // 그날 늦게 켠 날은 그 시각부터 본 값
    txt('VC는 전체 공실 수, 체크인 전은 06시부터 14시 전까지' + late + (D.at ? ', 도착 예정은 ' + D.at + ' ' + (D.src || '전산') + ' 기준' : ''), P + 4, S - 62, F(500, 18), MUTE);
    txt('정비율은 배정된 ' + D.ag + '실 중 정비를 마친 비율, 준비 완료는 전산 공실을 더한 수', P + 4, S - 34, F(500, 18), MUTE);
    return cv;
  }

  const CSS = '#arrShare{position:fixed;inset:0;z-index:90;background:#0E1B33B8;display:flex;align-items:center;justify-content:center;padding:14px;font-family:Inter,"Noto Sans KR",sans-serif}#arrShare .bx{background:#fff;border-radius:18px;padding:14px;width:min(620px,100%,calc(100vh - 150px));min-width:min(330px,100%);box-shadow:0 18px 50px #0006}#arrShare .hd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 2px 10px;font-weight:800;color:#14284B;font-size:16px}#arrShare button{font:inherit;font-size:15px;font-weight:700;min-height:44px;border-radius:12px;border:1px solid #CBD5E1;background:#fff;color:#14284B;padding:0 14px;cursor:pointer;white-space:nowrap}#arrShare .hd button{min-width:44px;padding:0;border:0;font-size:18px}#arrShare button.pri{background:#14284B;border-color:#14284B;color:#fff;flex:1}#arrShare button:disabled{opacity:.45;cursor:default}#arrShare .im{aspect-ratio:1;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;display:flex;align-items:center;justify-content:center;color:#64748B;background:#F2F5F9}#arrShare img{display:block;width:100%;height:100%}#arrShare .ft{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}#arrShare .ms{min-height:20px;margin:8px 2px 0;font-size:13px;color:#475569}';
  const close = () => { const el = document.getElementById('arrShare'); if (!el) return; if (el._u) URL.revokeObjectURL(el._u); el.remove(); };
  // 이 창이 떠 있는 동안 글자판은 이 창만 (뒤 정비보고서 칸이 Backspace 등으로 바뀌지 않게). Esc = 닫기, Ctrl+C = 복사
  window.addEventListener('keydown', e => { const el = document.getElementById('arrShare'); if (!el) return; e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(); } else if ((e.ctrlKey || e.metaKey) && /^c$/i.test(e.key)) { e.preventDefault(); const b = el.querySelector('[data-as=copy]'); if (b && !b.disabled) b.click(); }
    else if (!/^(Tab|Enter| )$/.test(e.key) || !el.contains(e.target)) e.preventDefault(); }, true);

  async function open(D) {
    close(); if (!document.getElementById('arrShareCss')) { const s = document.createElement('style'); s.id = 'arrShareCss'; s.textContent = CSS; document.head.appendChild(s); }
    const SNP = import('../sched/snap.js').catch(() => null);
    const mob = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)), el = document.createElement('div'); el.id = 'arrShare';
    el.innerHTML = '<div class="bx" role="dialog" aria-label="도착 대비 현황 이미지"><div class="hd"><span>도착 대비 현황 이미지</span><button data-as="x" aria-label="닫기">✕</button></div><div class="im">이미지 만드는 중…</div><div class="ft">' +
      (mob ? '<button class="pri" data-as="save" disabled>보내기</button>' : '<button class="pri" data-as="copy" disabled>복사하기</button><button data-as="save" disabled>파일로 저장</button>') + '<button data-as="more"></button></div><div class="ms" role="status">' + (mob ? '' : '복사한 뒤 카톡 대화창에서 Ctrl+V 로 붙여 넣으세요') + '</div></div>';
    el.querySelector('[data-as=more]').textContent = D.more || '자세히 보기';
    const say = t => { el.querySelector('.ms').textContent = t; };
    ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'dblclick', 'contextmenu'].forEach(k => el.addEventListener(k, e => e.stopPropagation()));
    let blob = null;
    el.addEventListener('click', async e => { e.stopPropagation(); if (e.target === el) return close(); const b = e.target.closest('[data-as]'); if (!b) return; const a = b.dataset.as;
      if (a === 'x') return close();
      if (a === 'more') { close(); if (D.onMore) D.onMore(); return; }
      if (!blob) return;
      if (a === 'copy') { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); say('✓ 복사했어요. 카톡 대화창에서 Ctrl+V 로 붙여 넣으세요'); } catch (x) { say('복사가 안 됐어요. 「파일로 저장」을 눌러 주세요'); } return; }
      const name = '도착대비_정비현황_' + D.day + (D.now ? '_' + D.now.replace(':', '') : '') + '.png', SN = await SNP;
      if (SN) await SN.deliver(blob, name, '도착 대비 객실 정비 현황'); else say('저장하지 못했어요. 인터넷 연결을 확인해 주세요'); });
    document.body.appendChild(el); el.querySelector('[data-as=x]').focus();
    try { const [vm] = await Promise.all([Promise.race([Promise.resolve(D.vmax).catch(() => null), new Promise(r => setTimeout(() => r(null), 3000))]), fonts()]); D.vm = vm && typeof vm.vc === 'number' ? vm : null; const cv = paint(D); blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (!blob) throw new Error('빈 그림'); if (!el.isConnected) return;
      el._u = URL.createObjectURL(blob); const im = new Image(); im.alt = '도착 대비 객실 정비 현황'; im.src = el._u; el.querySelector('.im').replaceChildren(im); el.querySelectorAll('button:disabled').forEach(b => { b.disabled = false; }); }
    catch (x) { say('이미지를 만들지 못했어요: ' + ((x && x.message) || x)); }
  }
  window.ARRSHOT = { open, close, paint };
})();
