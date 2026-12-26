// 앱 설치 모음(apps/) 시험: node test/apps_run.mjs — 주소 복사 · 보내기(공유 창 / 없으면 글 복사) · 가로 넘침. SHOT=폴더 면 사진도
import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), T = { html: 'text/html', png: 'image/png' };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, new URL(q.url, 'http://x').pathname); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(e ? '' : d); }); });
await new Promise(r => srv.listen(0, r));
const O = 'http://localhost:' + srv.address().port, U = O + '/hub/apps/', URLS = ['/rm/install/', '/dirty/install/?k=1', '/hub/install/?k=1'].map(x => O + x);
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const b = await chromium.launch();
const open = async (w, init) => {
  const c = await b.newContext({ viewport: { width: w, height: 860 }, deviceScaleFactor: 2, locale: 'ko-KR', permissions: ['clipboard-read', 'clipboard-write'] });
  if (!process.env.SHOT) await c.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  if (init) await c.addInitScript(init);
  const p = await c.newPage(); p.on('pageerror', e => ok(false, '오류 ' + e.message)); await p.goto(U); return p;
};
const clip = p => p.evaluate(() => navigator.clipboard.readText());
let p = await open(390, () => { navigator.share = d => { window.__s = d; return Promise.resolve(); }; });
for (let i = 0; i < 3; i++) { await p.click(`[data-copy="${i}"]`); await p.waitForSelector(`[data-copy="${i}"].ok`); ok(await clip(p) === URLS[i], '주소 복사 ' + URLS[i]); }
for (let i = 0; i < 3; i++) { await p.click(`[data-send="${i}"]`); ok(await p.evaluate(() => window.__s.url) === URLS[i], '보내기 → 공유 창 ' + i); }
p = await open(390, () => { navigator.share = () => Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })); });
await p.click('[data-send="0"]'); await p.waitForTimeout(100); ok(await p.locator('.tip').first().innerText() === '', '공유 창을 닫으면 아무 말 없음');
p = await open(390, () => { Object.defineProperty(navigator, 'share', { value: undefined }); });
await p.click('[data-send="1"]'); await p.waitForSelector('.tip:not(:empty)'); ok((await clip(p)).endsWith(URLS[1]) && /붙여 넣어/.test(await p.locator('.tip').nth(1).innerText()), '공유 창이 없으면 보낼 글 복사');
p = await open(390, () => { const c = navigator.clipboard; c.writeText = () => Promise.reject(new Error('막힘')); });
await p.click('[data-copy="2"]'); await p.waitForSelector('[data-copy="2"].ok'); ok(await clip(p) === URLS[2], '새 복사 기능이 막혀도 옛 방식으로 복사');
await Promise.all([320, 390, 1000, 1093, 1288, 1440].map(async w => { const q = await open(w); const [a, z] = await q.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); ok(a <= z, '가로 넘침 없음 ' + w); ok(await q.evaluate(() => [...document.images].every(i => i.naturalWidth > 0)), '아이콘 그림 ' + w); if (process.env.SHOT) { await q.evaluate(() => document.fonts.ready); await q.screenshot({ path: path.join(process.env.SHOT, 'apps_' + w + '.png') }); } }));
await b.close(); srv.close(); console.log(bad ? '실패 ' + bad : '모두 통과'); process.exit(bad ? 1 : 0);
