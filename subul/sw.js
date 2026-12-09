// 객실 수불서 서비스 워커 (2026-12-09) — 휴대폰 홈 화면 앱(설치형)으로 인식시키는 용도만
// 화면 파일은 저장하지 않고 그대로 통과 (자료는 Firestore 가 휴대폰에 따로 보관)
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function () {});
