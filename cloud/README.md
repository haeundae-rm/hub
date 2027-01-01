# 서버 함수 (Cloud Functions) — 해운대 객실 앱

처음 만든 날: 2026-11-22. GitHub Pages 로 공개되는 폴더지만 비밀 값은 없음 (키 파일·비밀번호 없음).

## 들어 있는 함수
| 이름 | 언제 | 하는 일 |
|---|---|---|
| `jbrSync` | 1분마다 (2026-11-28) | 📋 정비보고서(앱) → 메이드 휴대폰 반영 계산. `meta/rsync_srv.mode`: 없음·`shadow` = 계산만 하고 `meta/rsync_cmp` 에 남김 (PC 「정비보고서 연결」이 실제 반영한 것과 비교) / `live` = 서버가 반영 · PC 연결 창은 쉼 (서버가 5분 넘게 멈추면 PC 가 다시 맡음) / `off`. (12/4부터 20건 넘어도 보류 없음 — 실수는 정비보고서 📜 변경 기록 「⏪ 이 전으로」). 계산 부품은 `functions/rm/*.mjs` = rm/app/engine.js · rsync.js 사본 (rm 을 고치면 같이 복사, 시험이 확인) |
| `exitWatch` · `exitTick` | 판독 PC 가 `exitw/{날}` 을 고칠 때 · 1분마다 (2026-12-24) | 🟢 퇴실 감지 처리를 정비보고서 창 없이: 「1 퇴실」 · 되돌림 · 정비완료 · 메이드 알림(`meta/xwn_{날}`) · 늦은퇴실 · 이월 카드. `meta/exit_srv.mode`: 없음 · `shadow` = 계산만 하고 창이 한 일과 비교(`meta/exit_state`) / `live` = 서버가 처리, 창은 쉼 (3분 넘게 멈추면 창이 다시 맡음) / `off`. 바꾸는 곳 = 허브 → 퇴실 감지 (소장). 계산은 `exitsrv.js` (jbr/index.html xwAuto · xwCarry 와 같은 규칙, 같이 고칠 것) |
| `otLive` | 정비보고서(`jbr/{날}`), 시상, VOC 차감(`jbr/cfg-{달}`)이 바뀔 때 (2027-01-01) | 📊 메이드 「내 근무」 달력 배정과 OT 를 바로 다시 셈 → 바뀐 사람만 `leave_work/ot_{번호}_{달}`. 메모, 완료만 바뀐 저장은 읽기 0. 하루 첫 변경 때 이번 달, 지난달을 통째로 맞춤. 상태 `meta/ot_srv`(on 이면 결산 창은 안 올림, 실패하면 창이 예전처럼). 계산은 `otcalc.js` = 결산(jbr/index.html)과 같은 코드, 시험이 확인 |
| `dreqPush` | 메이드가 🔔 더티 요청(`sup/{날짜}/req/{메이드}`)을 새로 보낼 때 | 담당 정비보조(ws) 이름으로 등록된 휴대폰(`push/{uid}`, 정비 지원 앱 '알림 받기')에 푸시. 결과는 `meta/push_fn` |

| `rmPush` | 허브 정비보고서가 `meta/xwn_{날}`(🟢 하비스 퇴실) · `meta/late_{날}`(🔔 늦은 퇴실) · `meta/prio_{날}`(🟠 우선정비)를 고칠 때 (2026-12-18) | 새로 생긴 방만 → 지금 담당 메이드(배정표 + 변경 계산, 2인 1조 짝 포함) 휴대폰(`push_rm/{uid}`, 메이드 레포트 앱이 알림 허용된 폰을 저절로 등록)에 푸시. 켤 때 이미 퇴실(first) · 완료한 방 · 늦은 퇴실 방의 하비스 퇴실 · 30분 지난 소식은 안 보냄. 앱 화면이 보이면 휴대폰 sw.js 가 안 띄움(앱이 소리). meta 의 다른 문서는 이름만 보고 끝(읽기 0). 결과 `meta/rmpush_fn`. 판단은 `functions/rmpush.js` |
| `rmPushTest` | 메이드 앱 「🔔 켜짐 → 시험 알림」이 `push_rm/{uid}.test` 를 찍을 때 | 그 휴대폰에만 서버에서 시험 푸시 |
- 지역 서울(asia-northeast3, Firestore 와 같음), 동시 최대 2개, 메모리 256MiB, 30초.
- 휴대폰 목록은 `push` 에서 `app == 'dirty'` 한 조건으로만 읽음 (복합 색인 금지 규칙).
- 못 받는 토큰(앱 삭제 등)은 함수가 지움. 3주 넘게 앱을 안 연 휴대폰은 보내지 않음.

## 배포 (소장님이 Cloud Shell 에서 — GitHub 에 키를 두지 않기 위해)
1. 크롬에서 업무용 구글 계정으로 https://console.cloud.google.com/?project=haeundae-rm&cloudshell=true 열기 → 아래쪽 검은 창(Cloud Shell)이 뜰 때까지 기다림 (처음엔 '승인' 창이 뜨면 승인)
2. 아래 한 줄을 통째로 붙여 넣고 Enter (2~5분):
   ```
   rm -rf hub && git clone --depth 1 https://github.com/haeundae-rm/hub && cd hub/cloud/functions && npm install --no-audit --no-fund && cd .. && npx -y firebase-tools@latest deploy --only functions --project haeundae-rm
   ```
3. 물어보는 것
   - "API 를 켤까요?" 류 → `Y`
   - "How many days do you want to keep container images…" → `1` Enter (지난 판 이미지 보관료 아낌)
   - 로그인하라고 나오면: `npx -y firebase-tools@latest login --no-localhost` → 나오는 주소를 열어 업무용 계정으로 허용 → 받은 코드 붙여 넣기 → 2번 다시
4. 끝에 `✔ Deploy complete!` 가 나오면 성공. 처음 배포에서 "권한 전파 중, 몇 분 뒤 다시" 오류가 나면 3~5분 뒤 2번을 그대로 다시.

### 함수 하나만 올릴 때 (다른 함수는 그대로)
위 한 줄에서 `--only functions` 를 `--only functions:이름` 으로. 퇴실 감지 처리:
```
rm -rf hub && git clone --depth 1 https://github.com/haeundae-rm/hub && cd hub/cloud/functions && npm install --no-audit --no-fund && cd .. && npx -y firebase-tools@latest deploy --only functions:exitWatch,functions:exitTick --project haeundae-rm
```

## 고친 뒤 다시 배포
위 2번 한 줄을 그대로 (항상 GitHub main 의 최신 판을 받아 배포).

## 시험
`cd cloud/functions && npm install && node test/dreq_test.js` — 보낼지·누구에게·문구 판단 (Firebase 없이)

## 🔒 Firestore 규칙 기준 파일 `firestore.rules` (2026-12-06)
- 이 파일 = Firebase 콘솔 「Firestore → 규칙」에 **게시된 것과 한 글자도 같은 전문** (지금 v61). 콘솔에서 바꾸면 이 파일도 같은 PR 로 바꿀 것.
- PR 마다 GitHub 「저장 규칙 검사」(`.github/workflows/rules-check.yml`)가 허브 · 룸메이드 앱 코드가 저장하는 경로와 칸이 이 규칙에 있는지 봄
  (`node tools/rules_check.mjs . ../rm`, `--all` 이면 코드만으론 확인 못 한 곳 목록). 12/5 습득물 `call` 칸 사고 재발 방지.
- 시험(`node test/<이름>_run.js`)의 가짜 저장소 `test/fake_store.js` 도 이 파일을 읽어, 규칙 목록에 없는 칸 · 경로 저장은 진짜처럼 거절함 (끄기: `window.__noRules`).
- 새 칸을 저장하는 코드 → 이 파일의 `keys().hasOnly([...])` 목록에도 넣고, 머리글에 `vNN` 한 줄을 붙인 뒤, 합친 다음 소장님이 콘솔에 전문을 게시. **게시 전에 앱을 넣으면 저장이 막힘** → 규칙 먼저 게시, 앱은 그 뒤.
