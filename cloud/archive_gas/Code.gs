// 🗄 정비보고서 매달 바깥 보관 — 받는 쪽 (2026-12-18)
// Apps Script 웹 앱: 소장님 구글 계정으로 실행 → 소장님 「내 드라이브 / 정비보고서 보관 (자동) / YYYY-MM /」 에 파일 저장
// 보내는 쪽: hub/jbr/archive.js (소장 · 부소장이 정비보고서를 열면 지난달 것을 올림)
// 본인 확인: 파이어베이스 로그인 표(idToken)를 구글에 물어 계정 번호(uid)를 받고, 소장 · 부소장 · 봇 계정만 받음 (규칙 isBoss 와 같은 목록)
// 배포: 실행 = 나 · 액세스 = 모든 사용자 (로그인 표로 막으므로). 고칠 땐 「배포 관리 → 연필 → 새 버전」 (주소 그대로)
// 매일 아침 확인(checkDaily, 시간 트리거 09시): 3일~10일에 지난달 보관이 없으면 소장님 메일로 알림

var API_KEY = 'AIzaSyCyESLB9lGONuwXQUWBz6hPw09u9Zq9yFQ';   // 파이어베이스 웹 키 (원래 공개 — 앱 코드에도 있음)
var BOSS = ['wytSL9o4vvN4U2G3z6R64hafC9t2', 'Fz4T5ZzIxShOdVkNpF9gzMmOLED2', 'iw2orXgIgPgTbLUQa0b41XJ9Dvd2'];
var ROOT = '정비보고서 보관 (자동)';
var TZ = 'Asia/Seoul';

function doPost(e) {
  try {
    var q = JSON.parse(e.postData.contents);
    var uid = who_(q.t);
    if (BOSS.indexOf(uid) < 0) return out_({ ok: false, err: '권한 없음 (소장 · 부소장 계정만)' });
    if (!/^\d{4}-\d{2}$/.test(String(q.m || ''))) return out_({ ok: false, err: '달 형식' });
    var mf = folder_(folder_(DriveApp.getRootFolder(), ROOT), q.m);
    var stamp = Utilities.formatDate(new Date(), TZ, 'yyyyMMdd_HHmm');
    var files = (q.files || []).slice(0, 4).map(function (f) {
      var name = stamp + '_' + String(f.n || 'file').replace(/[\\\/:*?"<>|]/g, '_').slice(0, 80);
      var blob = Utilities.newBlob(Utilities.base64Decode(String(f.b64 || '')), String(f.mime || 'application/octet-stream'), name);
      var x = mf.createFile(blob);
      return { name: name, url: x.getUrl(), size: x.getSize() };
    });
    var P = PropertiesService.getScriptProperties(), first = !P.getProperty('last_' + q.m);
    P.setProperty('last_' + q.m, JSON.stringify({ at: Date.now(), by: String(q.by || ''), why: String(q.why || ''), n: files.length }));
    if (first) mail_('[정비보고서] ' + label_(q.m) + ' 자동 보관 완료',
      label_(q.m) + ' 정비보고서를 구글 드라이브에 보관했어요.\n\n폴더: ' + mf.getUrl() + '\n' + files.map(function (f) { return '· ' + f.name + ' (' + Math.round(f.size / 1024) + 'KB)'; }).join('\n') +
      '\n\n결산을 고쳐 자료가 바뀌면 하루 한 번 꼴로 새 판이 같은 폴더에 더 쌓여요 (예전 판은 지우지 않음).\n올린 사람: ' + String(q.by || '') + ' · 날짜 수: ' + String(q.n || ''));
    return out_({ ok: true, folder: mf.getUrl(), files: files });
  } catch (err) {
    return out_({ ok: false, err: String(err && err.message || err) });
  }
}

// 살아 있는지 (브라우저로 주소를 열면)
function doGet() { return out_({ ok: true, app: 'jbr-archive', v: 1 }); }

// 매일 09시 (시간 트리거): 3일~10일에 지난달 보관이 없으면 메일
function checkDaily() {
  var now = new Date(), d = +Utilities.formatDate(now, TZ, 'd');
  if (d < 3 || d > 10) return;
  var y = +Utilities.formatDate(now, TZ, 'yyyy'), m = +Utilities.formatDate(now, TZ, 'M');
  var pm = m === 1 ? (y - 1) + '-12' : y + '-' + ('0' + (m - 1)).slice(-2);
  if (PropertiesService.getScriptProperties().getProperty('last_' + pm)) return;
  mail_('[정비보고서] ' + label_(pm) + ' 자동 보관이 아직 안 됐어요',
    label_(pm) + ' 정비보고서가 아직 구글 드라이브에 보관되지 않았어요.\n\n소장 또는 부소장 계정으로 허브 정비보고서를 열어 2~3분 두면 저절로 올라가요.\n그래도 이 메일이 계속 오면 Claude 에게 알려 주세요.');
}

// 처음 한 번 실행: 매일 09시 확인 트리거 만들기 (이미 있으면 그대로)
function setup() {
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'checkDaily'; });
  if (!has) ScriptApp.newTrigger('checkDaily').timeBased().everyDays(1).atHour(9).inTimezone(TZ).create();
  folder_(DriveApp.getRootFolder(), ROOT);
  return has ? '이미 있음' : '만듦';
}

function who_(t) {
  if (!t) return '';
  var r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + API_KEY, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken: String(t) }),
    headers: { Referer: 'https://haeundae-rm.github.io/' }, muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) return '';
  var u = (JSON.parse(r.getContentText()).users || [])[0];
  return u ? String(u.localId || '') : '';
}
function folder_(parent, name) { var it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }
function label_(m) { return (+m.slice(0, 4)) + '년 ' + (+m.slice(5)) + '월'; }
function mail_(subj, body) { try { MailApp.sendEmail(Session.getEffectiveUser().getEmail(), subj, body); } catch (e) {} }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
