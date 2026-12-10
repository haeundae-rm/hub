/* 📷 사진 읽기 (무료 · 기기 안에서) — 2026-12-09 부소장 Claude
   Tesseract.js(무료 글자인식)로 사진의 글자 위치를 읽고, 화면에 그려진 표의 머리글 · 날짜 · 품목명과 맞춰
   어느 칸에 어떤 숫자가 있는지 찾음. 사진은 밖으로 보내지 않음 (글자인식 도구 · 글자 자료만 jsdelivr 에서 한 번 받음).
   화면 캡처 · 인쇄물 · 반듯하게 찍은 사진은 잘 되고, 손글씨 · 비뚤어진 사진은 틀릴 수 있어 반영 전 미리보기로 확인. */
(function () {
  const TJS = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  let worker = null;
  function load(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('글자인식 도구를 받지 못했어요. 인터넷 연결을 확인해 주세요.')); document.head.appendChild(s); }); }
  async function getWorker(progress) {
    if (worker) return worker;
    if (!window.Tesseract) await load(TJS);
    worker = await Tesseract.createWorker(['kor', 'eng'], 1, { logger: m => { if (progress && m && m.status) progress(m.status, m.progress || 0); } });
    await worker.setParameters({ tessedit_pageseg_mode: '11', preserve_interword_spaces: '1' });
    return worker;
  }
  // 사진을 글자 읽기 좋게: 긴 쪽 2400px 이하 (작은 캡처는 키움) · 흑백
  async function prep(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('사진을 열 수 없어요')); i.src = url; });
      const big = Math.max(img.naturalWidth, img.naturalHeight);
      const k = big < 1200 ? 1600 / big : Math.min(1, 2400 / big);
      const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.filter = 'grayscale(1) contrast(1.25)'; g.drawImage(img, 0, 0, c.width, c.height);
      return c;
    } finally { URL.revokeObjectURL(url); }
  }
  async function readWords(file, progress) {
    const w = await getWorker(progress); const cv = await prep(file);
    const { data } = await w.recognize(cv, {}, { blocks: true });
    const lines = [];
    for (const b of data.blocks || []) for (const p of b.paragraphs) for (const l of p.lines)
      lines.push(l.words.filter(x => x.text && x.text.trim()).map(x => ({ t: x.text.trim(), x0: x.bbox.x0, y0: x.bbox.y0, x1: x.bbox.x1, y1: x.bbox.y1, cf: x.confidence })));
    return { lines, W: cv.width, H: cv.height, cv };
  }

  const norm = t => String(t ?? '').replace(/[\s新·•\-–—_()（）\[\]{}:：,.'"|ㅣ]/g, '').toLowerCase();
  // 한 줄 안에서 붙어 있는 낱말을 이어 붙인 덩어리 (한글이 한 글자씩 끊겨 읽히는 것 보완)
  function tokens(lines) {
    const out = [];
    for (const ws of lines) {
      for (let i = 0; i < ws.length; i++) {
        let t = '', x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (let j = i; j < Math.min(ws.length, i + 6); j++) {
          const w = ws[j]; if (j > i) { const h = Math.max(w.y1 - w.y0, 8); if (w.x0 - ws[j - 1].x1 > h * 1.2) break; }
          t += w.t; x0 = Math.min(x0, w.x0); y0 = Math.min(y0, w.y0); x1 = Math.max(x1, w.x1); y1 = Math.max(y1, w.y1);
          out.push({ n: norm(t), x: (x0 + x1) / 2, y: (y0 + y1) / 2 });
        }
      }
    }
    return out;
  }
  // 1차식 맞추기 (튀는 점 빼고): 표 좌표 s → 사진 좌표 d
  function fit(pts, tol) {
    let best = null;
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const p = pts[i], q = pts[j]; if (Math.abs(q.s - p.s) < 15) continue;
      const a = (q.d - p.d) / (q.s - p.s); if (!(a > 0.1 && a < 20)) continue; const b = p.d - a * p.s;
      const inl = pts.filter(r => Math.abs(a * r.s + b - r.d) < tol);
      if (!best || inl.length > best.length) best = inl;
    }
    if (!best || best.length < 2) return null;
    const n = best.length, sx = best.reduce((t, r) => t + r.s, 0), sy = best.reduce((t, r) => t + r.d, 0);
    const sxx = best.reduce((t, r) => t + r.s * r.s, 0), sxy = best.reduce((t, r) => t + r.s * r.d, 0);
    const den = n * sxx - sx * sx; if (!den) return null;
    const a = (n * sxy - sx * sy) / den; const b = (sy - a * sx) / n;
    return { a, b, n };
  }
  /* table: 화면의 표, isEdit(td): 읽을 칸이면 열쇠값 · 아니면 null
     → { ok, cells: [{ key, td, text, num }] } (사진에서 그 칸 자리에 있는 글자) */
  function mapTable(table, read, isEdit) {
    const tb = table.getBoundingClientRect();
    const cells = [...table.querySelectorAll('td,th')].map(td => { const r = td.getBoundingClientRect(); return { td, x: r.left - tb.left + r.width / 2, y: r.top - tb.top + r.height / 2, w: r.width, h: r.height, key: isEdit(td) }; }).filter(c => c.w > 0 && c.h > 0);
    const anchors = cells.filter(c => c.key == null).map(c => ({ ...c, n: norm(c.td.textContent) })).filter(c => c.n.length >= 2 && !/^\d{1,3}$/.test(c.n));
    const cnt = {}; anchors.forEach(c => { cnt[c.n] = (cnt[c.n] || 0) + 1; });
    const tk = tokens(read.lines); const tc = {}; tk.forEach(t => { (tc[t.n] = tc[t.n] || []).push(t); });
    const px = [], py = [];
    for (const c of anchors) {
      if (cnt[c.n] !== 1) continue; const m = tc[c.n]; if (!m) continue;
      const xs = new Set(m.map(t => Math.round(t.x / 8))), ys = new Set(m.map(t => Math.round(t.y / 8)));
      if (xs.size === 1 && ys.size === 1) { px.push({ s: c.x, d: m[0].x }); py.push({ s: c.y, d: m[0].y }); }
    }
    const tolX = read.W * 0.02 + 6, tolY = read.H * 0.012 + 6;
    let fx = fit(px, tolX), fy = fit(py, tolY);
    // 머리글이 구역마다 되풀이되는 표(수불서): 한쪽 맞춤으로 같은 글자 중 어느 칸인지 가려서 다른 쪽도 맞춤
    const byText = {}; anchors.forEach(c => { (byText[c.n] = byText[c.n] || []).push(c); });
    const more = (f, axis) => {
      const out = [];
      for (const [n, cs] of Object.entries(byText)) {
        const m = tc[n]; if (!m || cs.length < 2) continue;
        for (const t of m) {
          let best = null, bd = Infinity;
          for (const c of cs) { const d = Math.abs(f.a * (axis === 'y' ? c.y : c.x) + f.b - (axis === 'y' ? t.y : t.x)); if (d < bd) { bd = d; best = c; } }
          if (best && bd < (axis === 'y' ? tolY : tolX)) out.push(axis === 'y' ? { s: best.x, d: t.x } : { s: best.y, d: t.y });
        }
      }
      return out;
    };
    if (fy) { const p2 = more(fy, 'y'); if (p2.length) fx = fit(px.concat(p2), tolX) || fx; }
    if (fx && !fy) { const p2 = more(fx, 'x'); if (p2.length) fy = fit(py.concat(p2), tolY); }
    if (!fx || !fy) return { ok: false, anchors: Math.min(px.length, py.length) };
    const words = read.lines.flat(); const out = [];
    for (const c of cells) {
      if (c.key == null) continue;
      const cx = fx.a * c.x + fx.b, cy = fy.a * c.y + fy.b, hw = fx.a * c.w * 0.46, hh = fy.a * c.h * 0.46;
      if (cx - hw < 0 || cy - hh < 0 || cx + hw > read.W || cy + hh > read.H) continue;
      const inside = words.filter(w => { const wx = (w.x0 + w.x1) / 2, wy = (w.y0 + w.y1) / 2; return Math.abs(wx - cx) < hw && Math.abs(wy - cy) < hh; }).sort((p, q) => p.x0 - q.x0);
      if (!inside.length) { out.push({ key: c.key, td: c.td, text: '', num: null, rect: { left: cx - hw, top: cy - hh, width: hw * 2, height: hh * 2 } }); continue; }
      let text = ''; inside.forEach((w, i) => { if (i && w.x0 - inside[i - 1].x1 > (w.y1 - w.y0) * 0.6) text += ' '; text += w.t; });
      const raw = text.replace(/[,\s]/g, '').replace(/[Oo]/g, '0').replace(/[lI|]/g, '1').replace(/\.$/, '');
      const num = /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : null;
      out.push({ key: c.key, td: c.td, text: text.trim(), num });
    }
    return { ok: true, cells: out, fit: { x: fx.n, y: fy.n } };
  }

  // 한 글자짜리 숫자(5, 1 …)는 놓치기 쉬워서: 비어 보이는 칸을 잘라 표 선을 지우고 키운 뒤 숫자로 한 번 더 읽음
  function cellCanvas(read, r) {
    const g = read.cv.getContext('2d');
    const x0 = Math.max(0, Math.round(r.left - r.width * 0.1)), x1 = Math.min(read.W, Math.round(r.left + r.width * 1.1));
    const y0 = Math.max(0, Math.round(r.top + r.height * 0.1)), y1 = Math.min(read.H, Math.round(r.top + r.height * 0.9));
    const w = x1 - x0, h = y1 - y0; if (w < 4 || h < 4) return null;
    const d = g.getImageData(x0, y0, w, h).data; const dark = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) dark[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11 < 140 ? 1 : 0;
    const colLine = [], rowLine = [];
    for (let x = 0; x < w; x++) { let n = 0; for (let y = 0; y < h; y++) n += dark[y * w + x]; colLine[x] = n / h > 0.6; }
    for (let y = 0; y < h; y++) { let n = 0; for (let x = 0; x < w; x++) n += dark[y * w + x]; rowLine[y] = n / w > 0.6; }
    let bx0 = w, bx1 = -1, by0 = h, by1 = -1, ink = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (dark[y * w + x] && !colLine[x] && !rowLine[y]) { ink++; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
    if (ink < 6 || bx1 < 0) return null;
    const cx0 = Math.max(0, bx0 - 3), cy0 = Math.max(0, by0 - 3), cw = Math.min(w, bx1 + 4) - cx0, ch = Math.min(h, by1 + 4) - cy0;
    const k = 60 / ch; const out = document.createElement('canvas'); out.width = Math.round(cw * k) + 50; out.height = 110;
    const og = out.getContext('2d'); og.fillStyle = '#fff'; og.fillRect(0, 0, out.width, out.height);
    const tmp = document.createElement('canvas'); tmp.width = cw; tmp.height = ch; const tg = tmp.getContext('2d'); const im = tg.createImageData(cw, ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const sx = cx0 + x, sy = cy0 + y; const v = dark[sy * w + sx] && !colLine[sx] && !rowLine[sy] ? 0 : 255; const o = (y * cw + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = v; im.data[o + 3] = 255; }
    tg.putImageData(im, 0, 0); og.imageSmoothingEnabled = true; og.drawImage(tmp, 25, 25, Math.round(cw * k), 60);
    return out;
  }
  async function refine(read, cells) {
    const todo = cells.filter(c => c.rect && !c.text).slice(0, 500); if (!todo.length) return cells;
    const w = await getWorker();
    await w.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: '0123456789,.-' });
    try {
      for (const c of todo) {
        const cv = cellCanvas(read, c.rect); if (!cv) continue;
        const { data } = await w.recognize(cv);
        const t = (data.text || '').trim(); const raw = t.replace(/[,\s]/g, '').replace(/\.$/, '');
        if (/^-?\d+(\.\d+)?$/.test(raw) && (data.confidence ?? 100) > 50) { c.text = t; c.num = Number(raw); }
      }
    } finally { await w.setParameters({ tessedit_pageseg_mode: '11', tessedit_char_whitelist: '' }); }
    return cells;
  }

  window.SubulVision = { refine, readWords, mapTable, norm, tokens, fit };
})();
