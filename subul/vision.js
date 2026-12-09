/* 📷 사진 읽기 (Claude API) — 2026-12-09 부소장 Claude
   사진을 줄여(JPEG) Claude 에게 보내고, 돌아온 JSON 을 그대로 돌려줌.
   API 키: Firestore subul/cfg.key (규칙 v45 — 소장 · 부소장 · 봇만 읽고 씀). 키는 이 앱에서 소장 · 부소장이 직접 넣음. */
(function () {
  const MODEL = 'claude-sonnet-5-5';
  const URL_ = 'https://api.anthropic.com/v1/messages';

  // 사진 → JPEG base64 (긴 쪽 1800px) — 글자 읽기에 충분하고 요금 · 시간 줄임
  async function toJpeg(file, max = 1800) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('사진을 열 수 없어요')); i.src = url; });
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.88).split(',')[1];
    } finally { URL.revokeObjectURL(url); }
  }

  // 글에서 JSON 하나 꺼내기 (```json … ``` 이든 그냥 { … } 이든)
  function pickJson(text) {
    const m = /```(?:json)?\s*([\s\S]*?)```/.exec(text); const s = m ? m[1] : text;
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0 || b < a) throw new Error('답에서 결과를 찾지 못했어요');
    return JSON.parse(s.slice(a, b + 1));
  }

  async function ask(key, prompt, files, maxTokens = 8000) {
    const imgs = [];
    for (const f of files) imgs.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: await toJpeg(f) } });
    const res = await fetch(URL_, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, messages: [{ role: 'user', content: [...imgs, { type: 'text', text: prompt }] }] }),
    });
    if (!res.ok) {
      let msg = ''; try { const j = await res.json(); msg = j.error && j.error.message || ''; } catch (e) {}
      const why = res.status === 401 ? 'API 키가 맞지 않아요 (사진 읽기 설정에서 다시 넣어 주세요)' : res.status === 429 ? '잠시 요청이 많아요. 1분 뒤 다시 해 주세요' : res.status === 400 && /credit|balance/i.test(msg) ? 'Anthropic 계정 잔액(크레딧)이 부족해요' : `사진 읽기 실패 (${res.status})`;
      const e = new Error(why); e.status = res.status; e.detail = msg; throw e;
    }
    const j = await res.json();
    const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n');
    return pickJson(text);
  }

  window.SubulVision = { ask, pickJson, toJpeg, MODEL };
})();
