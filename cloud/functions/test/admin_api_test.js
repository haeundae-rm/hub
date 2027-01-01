// 12/4 — 진짜 firebase-admin 에 index.js 가 쓰는 함수가 다 있는지 (가짜만 쓰는 시험이 놓친 것: 14판에서 admin.firestore 가 사라져 배포본이 매번 오류)
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const A = require('firebase-admin/app'), F = require('firebase-admin/firestore'), M = require('firebase-admin/messaging');
ok(typeof A.initializeApp === 'function', 'initializeApp');
ok(typeof F.getFirestore === 'function' && typeof F.FieldValue.serverTimestamp === 'function', 'getFirestore · FieldValue.serverTimestamp');
ok(['getAll', 'runTransaction'].every(k => typeof F.Firestore.prototype[k] === 'function') && 'readTime' in F.DocumentSnapshot.prototype, 'getAll · runTransaction · readTime (otLive)');
ok(typeof M.getMessaging === 'function', 'getMessaging');
const src = require('fs').readFileSync(__dirname + '/../index.js', 'utf8');
ok(!/\badmin\.(firestore|messaging|initializeApp)\b/.test(src), 'index.js 에 옛 admin.firestore 식 없음');
console.log(pass + ' 통과 / ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
