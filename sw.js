// 객실 통합 관리(관리자 허브) — 서비스 워커
// 12/19 📴 오프라인 모드: 인터넷이 끊긴 채 정비보고서 창을 새로고침하거나 닫았다 다시 열어도 화면이 열리게
//   - 허브 화면 파일(/hub/ · 함께 쓰는 /rm/app/ 프로그램)은 '인터넷 먼저' — 연결되면 늘 새 파일(지금과 똑같이), 받을 때마다 사본을 PC 에 둠
//     인터넷이 끊겼거나 8초 넘게 응답이 없을 때만 그 사본으로 열기 (사본이 없으면 평소처럼 실패)
//   - Firebase 프로그램(주소에 버전이 들어 있어 안 바뀜)은 '사본 먼저'
//   - version.json(새 버전 확인)과 저장 자료(Firestore)는 건드리지 않음 — 자료는 Firestore 가 PC 보관함에 따로 둠
//   - 사본은 주소의 ?v= 를 떼고 한 칸에 덮어씀 → 버전이 바뀌어도 쌓이지 않음
const CACHE = 'hub-shell-v1';
const WAIT = 8000;
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.indexOf('hub-shell-') === 0 && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
const keyOf = u => u.origin + u.pathname;
self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const u = new URL(req.url);
  if (u.origin === self.location.origin && /^\/(hub|rm\/app)\//.test(u.pathname) && !/version\.json$/.test(u.pathname) && /(\/|\.html|\.js|\.css|\.json|\.png|\.svg)$/.test(u.pathname)) {
    e.respondWith(netFirst(e, req, keyOf(u)));
  } else if (u.origin === 'https://www.gstatic.com' && u.pathname.indexOf('/firebasejs/') === 0) {
    e.respondWith(cacheFirst(e, req));
  }
});
function keep(e, key, res) {
  if (res && res.ok && (res.type === 'basic' || res.type === 'cors' || res.type === 'default')) { const c = res.clone(); e.waitUntil(caches.open(CACHE).then(x => x.put(key, c)).catch(() => {})); }
  return res;
}
function netFirst(e, req, key) {
  return new Promise(resolve => {
    let done = false;
    const fin = r => { if (!done && r) { done = true; resolve(r); } };
    const net = fetch(req).then(res => keep(e, key, res));
    e.waitUntil(net.catch(() => {}));
    const fallback = async () => { const c = await caches.open(CACHE).then(x => x.match(key)).catch(() => null); if (c) fin(c); return c; };
    const t = setTimeout(fallback, WAIT);
    net.then(res => { clearTimeout(t); fin(res); })
      .catch(async () => { clearTimeout(t); if (!(await fallback())) fin(Response.error()); });
  });
}
async function cacheFirst(e, req) {
  const c = await caches.open(CACHE), hit = await c.match(req);
  if (hit) return hit;
  return keep(e, req, await fetch(req));
}
