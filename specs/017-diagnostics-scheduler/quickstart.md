# Quickstart: 스케줄러 UI 검증 (017-diagnostics-scheduler)

## Prerequisites

```powershell
Set-Location C:\Users\INNOGRID\desktop\workspace\aims-cloud-front
npm run dev   # 검증용 서버(세션 전용 포트), 종료 시 TaskStop
```

브라우저에서 `/diagnostics/scheduler` 진입.

## 시나리오

### S1. 목록 (US1)

1. LNB 지능형 예측 진단 > 스케줄러 → breadcrumb `CMP > 지능형 예측 진단 > 스케줄러`, 제목 "스케줄러".
2. 툴바: 생성(활성) + 편집·삭제·즉시 실행(비활성) + 검색 + Excel·새로고침.
3. 10컬럼 순서·정렬(시작/종료 시간은 시각 기준, null 최하위)·페이지네이션(fixture 건수 — 326/58 하드코딩 아님).
4. 검색 "GPU" 등 → 4필드(ID·이름·리소스 종류·설명) 부분 일치, 1페이지 복귀. 0건 → '검색 결과가 없습니다.'
5. Badge: Completed=초록, Running=파랑, Failed=빨강, Pending=회색 (ui-contract §9).

### S2. 행 선택·하단 패널 (US2)

1. 행 클릭 → 단일 강조 + 하단 패널(기본 상세 탭) + 편집·삭제·즉시 실행 활성.
2. 상세 탭 11필드(2열, 처리 상태 Badge full-width 마지막 행), boolean 예/아니오, 빈 값 '-'.
3. 실행 이력 탭 → 5컬럼 이력. 이력 검색·페이지 변경 후 **다른 행 선택** → 상세 탭 복귀 + 이력 검색·페이지 초기화.
4. 다른 행 클릭 시 선택이 누적되지 않고 이동(015 수정판 wrapper).
5. 상세 보기 → `/diagnostics/scheduler/:id`.
6. 검색으로 선택 행이 결과에서 제외되면 선택·패널 해제(FR-012).

### S3. 생성 (US3)

1. 생성 → `/create`, 제목 "스케줄러 생성", 7필드 순서, Switch 2종 OFF, 하단 취소·생성.
2. 빈 제출 → 필수 4필드 오류 표시(생성 차단). 실행 주기 "1 2 3" → 6~7필드 오류. 기존 ID 입력 → 중복 오류.
3. 유효 입력(cron `0 0 12 * * ?`) 생성 → 생성된 항목의 상세로 이동, 목록에 추가 확인(status Pending, 시작/종료 '-').
4. 취소 → 저장 없이 목록.
5. 실행 주기 placeholder '실행 주기를 입력해주세요.'(Figma 오기 수정 확인).

### S4. Cron 도움말 모달 (US4)

1. 자세히 → "실행주기 설명 (Cron Expression)" 모달: 안내 박스 + 필드 표 7행 + 특수문자 9종 + 예제 표(ui-contract §6 전문).
2. 긴 콘텐츠 내부 스크롤, X·Escape 닫기, focus trap. 닫은 후 폼 입력값 유지.

### S5. 상세 (US5)

1. 상세 진입 → breadcrumb 마지막 '상세', 제목 "스케줄러 상세", 편집·삭제·즉시 실행 버튼.
2. 상세 정보 = 하단 패널과 동일 구성(공유 컴포넌트). 실행 이력 영역: 검색·Excel·새로고침 + 5컬럼 정렬·페이지네이션.
3. URL 직접 진입 동작. 잘못된 id(`/diagnostics/scheduler/none`) → 안내 + 목록 이동 경로(빈 상세 아님). 이력 0건 스케줄러 → '실행 이력이 없습니다.'

### S6. 편집 (US6)

1. 편집(목록/상세) → `/:id/edit`, 기존 값 초기값, **스케줄 ID 비활성**, 하단 취소·저장.
2. 저장 → 값 갱신 + 상세 복귀(수정 일시 갱신). 취소 → 저장 없이 복귀.
3. 잘못된 id로 edit 진입 → 안내 후 목록 유도.

### S7. 삭제 (US7)

1. 선택 후 삭제 → AlertDialog. 취소 → 유지. 확인 → 목록에서 제거 + 선택·패널 해제.
2. 상세에서 삭제 확인 → 목록으로 이동.

### S8. 즉시 실행 (US8)

1. 선택 후 즉시 실행 → 이력 1건 추가, 목록의 처리 상태·시작/종료 시간 갱신.
2. 같은 스케줄러 반복 실행 → 매번 동일한 결과 status(결정적), 이력은 각각 추가.
3. manualRunResult가 Failed인 스케줄러 → Failed Badge + 메시지 표시.
4. 하단 이력 탭과 상세 페이지 이력이 동일 결과 표시(FR-027).

### S9. 새로고침·Excel

1. 검색·정렬·페이지·선택·탭 변경 후 새로고침 → 전체 초기 상태 복원(FR-028).
2. Excel 버튼 → 동작 없음(no-op seam), 콘솔 오류 없음.

## 최종 검증

```powershell
npm run build
npm run lint
```

- fetch/axios/서버 URL/Math.random/신규 패키지 없음(grep 확인), 컴포넌트의 fixture 직접 import 없음.
- Figma 4노드 스크린샷과 구조·상태 시각 대조(SC-002).

## C. Phase 2 검증 (API 연동, 2026-09-14 계획)

전제: 로그인 상태(ADMIN 테스트 계정), 실제 백엔드. 변경·오류 경로는 개발자도구에서 `window.fetch`를 감싸 해당 요청만 대체한다(백엔드 변경 없음, 앱 코드에 fixture fallback 없음). **실서버 실제 변경(생성·편집·즉시 실행·삭제)은 사용자 승인 후 지정된 테스트 스케줄로만** 수행한다. 인증정보는 기록하지 않는다. 계약: [contracts/api-contract.md](./contracts/api-contract.md) · [contracts/api-query-contract.md](./contracts/api-query-contract.md).


**C0 기록(2026-09-14)**: `/v3/api-docs` 재조회 결과 `/scheduler/schedules*` 8개·`/scheduler/workloads/resource-types` 파라미터·스키마·`ScheduleRequest.required`(scheduleId·name·cronExpression) 모두 api-contract §0·§1과 동일. 서버 스케줄 0건 → 목록 항목·이력 행·이력 `sort` 허용 필드 실측(R-8a·b)은 미수행.

**C0 (착수 직전 필수, FR-041)**: `/v3/api-docs` 재조회 → `/scheduler/schedules*` 8개·`/scheduler/workloads/resource-types`의 파라미터·스키마가 api-contract §0·§1과 같은지, `ScheduleRequest` required(scheduleId·name·cronExpression)가 그대로인지 확인해 이 절 상단에 1줄 기록. 서버에 스케줄이 있으면 목록 항목·이력 행을 GET 실측해 §2 추기(R-8b), 이력 `sort` 허용 필드 실측(R-8a).

| # | 시나리오 | 기대 | 근거 |
|---|---|---|---|
| C1 | 목록 진입 | `GET /scheduler/schedules?page=1&size=10&sort=createdAt,desc` 1건. 10컬럼, 전체 건수 = `totalElements`, 페이지 수 = `totalPages`. 0건이면 "등록된 스케줄러가 없습니다." | DIFF-001·005·023 |
| C2 | 정렬 클릭(스케줄 ID·시작 시간) / 페이지 이동 | `sort=scheduleId,asc` / `page=2` 요청 각 1건, 클라이언트 재정렬·재페이징 없음 | DIFF-005 |
| C3 | 검색 "zzz-none" | `keyword=zzz-none&page=1` 1건 → "검색 결과가 없습니다." | DIFF-005 |
| C4 | 행 선택 후 다음 페이지 | 선택 id가 응답에 없으면 선택·패널 해제 | DIFF-006 |
| C5 | 새로고침 | query 초기값 복귀 + 재요청 1건, 선택·탭 초기화 | DIFF-007 |
| C6 | Excel 버튼(목록·이력) | 비활성, 툴팁 "Excel 내보내기는 아직 지원되지 않습니다", 요청 0건 | DIFF-008, Clarify Q2 |
| C7 | 하단 패널 이력 탭 | 탭 클릭 시 `GET /{id}/runs?page=1&size=10&sort=startedAt,desc` 1건. 스케줄 ID 컬럼 = scheduleKey. 검색창 placeholder "현재 페이지에서 검색", 0건 "현재 페이지에 일치하는 이력이 없습니다.", 요청 0건 | DIFF-019, Clarify Q3 |
| C8 | 상태 배지(fetch 대체) | `lastRunStatus null` → Pending·시작/종료 "-", `RUNNING` → Running·종료 "-", `'FOO'` → "Unknown · FOO" 중립(Completed 위장 없음) | DIFF-003·004 |
| C9 | 상세 직접 진입 `/diagnostics/scheduler/{PK}` | `GET /{id}` 1건 + runs 1건. `999999` → 미존재+목록 링크, `abc` → 요청 0건. 카드에 "다음 실행 예정"·"최근 실행 메시지" 행, 생성자 `이름 (email)` | DIFF-002·021·022, Clarify Q5 |
| C10 | 생성 폼 진입 | `GET /scheduler/workloads/resource-types` 1건 → 옵션 VM·GPU·NPU·CONTAINER(Storage 없음). 사용 여부 아래 안내 1줄 | DIFF-010·011 |
| C11 | 실행 주기 blur | `POST /cron/validate` 1건. `0 0 12 * * ?` → 미리보기 3건 `localTime (요일)` + Asia/Seoul. `0 0 12 * * ? 2026` → 필드 오류(서버 message "연도 필드…"). `1 2 3` → 클라이언트 6필드 오류(요청 0건) | DIFF-013 |
| C12 | 스케줄 ID 형식 | `1abc-`·`한글`·51자 → 클라이언트 형식 오류(요청 0건). 중복은 fetch 대체 409 → 토스트 message, draft 유지 | DIFF-012 |
| C13 | 생성 200(fetch 대체 `{id: 777, ...}`) | POST body `{scheduleId,name,resourceType,cronExpression,autoRun:false,enabled:false,description}`(엔진·정책 없음), 성공 토스트, `/diagnostics/scheduler/777` 이동 | DIFF-011·014 |
| C14 | 편집 진입·저장 | `GET /{id}` 프리필, 스케줄 ID disabled + 안내. PUT body에 `scheduleId` 없음·6필드 명시. 성공 → 상세. 400(fetch 대체) → draft 유지·토스트 | DIFF-012·014·015 |
| C15 | Running 스케줄(fetch 대체) | 편집 버튼 활성, 즉시 실행·삭제 비활성 + 툴팁 | DIFF-017, Clarify Q4 |
| C16 | 사용 여부 OFF 스케줄 | 즉시 실행 비활성 + 툴팁 "사용 여부가 꺼진 스케줄은 즉시 실행할 수 없습니다" | DIFF-017 |
| C17 | 즉시 실행 200 COMPLETED(fetch 대체, 2초 지연) | pending 중 버튼 비활성·중복 클릭 요청 1건, "즉시 실행이 완료되었습니다.", detail·runs·list 재조회. 토스트 1회(재조회로 반복 없음) | DIFF-016 |
| C18 | 즉시 실행 200 FAILED / 409 / 네트워크 오류(fetch 대체) | FAILED → issue 토스트 "즉시 실행이 실패로 끝났습니다. {message}" / 409 → 서버 message 실패 토스트 / 네트워크 오류 → "즉시 실행 요청에 실패했습니다.". 자동 재시도 요청 0건. 공통 client에 timeout이 없어 timeout 시나리오는 없음(응답까지 pending) | DIFF-016 |
| C19 | 삭제 | 문구에 "실행 이력도 함께 삭제되며, 실행 중인 스케줄은 삭제할 수 없습니다". 409(fetch 대체) → 다이얼로그 유지·토스트. 200 → 닫힘·토스트·선택 해제·list 재조회, 상세는 목록 이동. 실행 취소·강제 종료 요청 0건 | DIFF-018 |
| C20 | 오류 상태(fetch 대체 403 빈 body / 네트워크) | 목록 "권한이 없어 조회할 수 없습니다." / 네트워크 문구, 이전 행 미표시 | DIFF-023 |
| C21 | Cron 도움말 | 상단 6필드·연도/C 미지원·60초·Asia/Seoul 안내 1건, 년도 행·C 행·연도 예제 "(미지원)" 병기, Figma 원문 유지 | DIFF-013 |
| C22 | lint·build, 금지 사항 | 0 오류. `repository/`·`mocks/` 부재, `useSyncExternalStore`·`Math.random`·`setTimeout`·cron 파서·xlsx 0건, DIFF 주석 24종 매트릭스 대조 | — |
| C23 | 실서버 실제 생성 → 편집 → 즉시 실행 → 삭제 | **사용자 승인 후** 테스트 스케줄(예: `test-017-<날짜>`, 사용 여부 ON, 자동 실행 OFF)로 수행 후 삭제. 이력 행 실측·`sort` 허용 필드·즉시 실행 소요 시간(R-8a~c)을 api-contract에 추기 | FR-041 |

### 합격 기준 (Phase 2)

- C0 기록 후 C1~C22 통과, C23은 승인 시에만
- `npm run lint`·`npm run build` 무오류

### 실행 기록 (2026-09-14, dev 서버 · 로그인 상태 · 목록/상세 GET은 실서버, 나머지는 `window.fetch` 대체)

| # | 결과 | 비고 |
|---|---|---|
| C1 | [X] | 실서버 `GET /schedules?page=1&size=10&sort=createdAt,desc` 1건(StrictMode 중복은 abort) → "등록된 스케줄러가 없습니다." fetch 대체 13건 → 10컬럼·전체 13·2페이지 |
| C2 | [X] | 스케줄 ID 정렬 → `sort=scheduleId,asc` 1건, 다음 페이지 → `page=2` 1건, 클라이언트 재정렬 없음 |
| C3 | [X] | `keyword=zzz-none&page=1` 1건 → "검색 결과가 없습니다." |
| C4 | [X] | 2페이지 행 선택 후 1페이지 이동 → 선택·하단 패널 해제 |
| C5 | [X] | 정렬·검색 후 새로고침 → `page=1&size=10&sort=createdAt,desc` 재요청, 검색어·선택 초기화 |
| C6 | [X] | 목록·이력 Excel 버튼 `disabled` + title "Excel 내보내기는 아직 지원되지 않습니다", 요청 0건 |
| C7 | [X] | 이력 탭 클릭 시 `GET /{id}/runs?page=1&size=10&sort=startedAt,desc`, 스케줄 ID=scheduleKey, placeholder "현재 페이지에서 검색", 0건 문구, 검색 요청 0건 |
| C8 | [X] | null→Pending·시작/종료 "-", RUNNING→Running·종료 "-", 'FOO'→"Unknown · FOO"(중립) |
| C9 | [X] | `/101` → GET /{id} + runs 각 1건, 13항목 카드(다음 실행 예정·최근 실행 메시지), 생성자 "홍길동 (a@x.com)". 실서버 `/101`(미존재) → 404 안내+목록 링크. `/abc` → 요청 0건·안내 |
| C10 | [X] | `GET /workloads/resource-types` 1건 → VM·GPU·NPU·CONTAINER, 사용 여부 아래 안내 1줄 |
| C11 | [X] | `0 0 12 * * ?` blur → validate 1건, 미리보기 3건 "localTime (요일) … · Asia/Seoul 기준". 7필드·`1 2 3` → 클라이언트 6필드 오류·요청 0건. 6필드 서버 400(fetch 대체) → message 인라인 |
| C12 | [X] | `-bad key` → 형식 오류·요청 0건. 409(fetch 대체) → 서버 message 토스트, 경로·입력값 유지 |
| C13 | [X] | POST body `{name, cronExpression, autoRun:false, enabled:false, description, resourceType, scheduleId}`(엔진·정책 없음) → 토스트 1회, `/diagnostics/scheduler/777` 이동 |
| C14 | [X] | 편집 GET 프리필, 스케줄 ID disabled + "생성 후 변경할 수 없습니다.", PUT body에 `scheduleId` 없음·6필드 명시(`enabled:true` 보존). 400 → 토스트·draft 유지, 200 → 상세 이동 |
| C15 | [X] | Running 행: 편집 활성, 즉시 실행 비활성(title "실행 중입니다."), 삭제는 활성(DIFF-017·018 결정 — 서버 409 message로 안내) |
| C16 | [X] | 사용 여부 OFF: 즉시 실행 비활성 + title "사용 여부가 꺼진 스케줄은 즉시 실행할 수 없습니다." |
| C17 | [X] | 2.5초 지연 중 버튼 로딩·비활성, 2회 클릭 → POST 1건, "즉시 실행이 완료되었습니다." 1회, detail·runs 재조회, 토스트 반복 없음 |
| C18 | [X] | FAILED → issue "즉시 실행이 실패로 끝났습니다. engine down" / 409 → 서버 message / 네트워크 → 공통 "서버에 연결할 수 없습니다…" — 각 POST 1건(자동 재시도 0건) |
| C19 | [X] | 문구에 대상 `'이름' (scheduleKey)`·이력 삭제·실행 중 불가 안내. 409 → 다이얼로그 유지·토스트. 200 → 닫힘·토스트·목록 이동·list 재조회, 다른 요청 0건 |
| C20 | [ ] | 403 빈 body → "권한이 없어 조회할 수 없습니다." + 이전 행 미표시·전체 0 확인. 네트워크 오류 문구는 MCP 탭 `visibilityState=hidden`으로 TanStack 재시도가 멈춰 최종 상태 미관찰 |
| C21 | [X] | 도움말 상단 주의사항 1건(6필드·연도/C 미지원·60초·Asia/Seoul), "년도 (미지원)" 행, Figma 원문 유지 |
| C22 | [X] | `npx tsc -b`·`npx eslint .`·`npx vite build` 0 오류. `repository/`·`mocks/` 부재, 금지 패턴 grep 0건, DIFF-001~024 코드 주석 전부 존재 |
| C23 | [ ] | 사용자 승인 대기 — 실서버 변경 미수행 |

