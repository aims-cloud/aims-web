# API 계약: 스케줄러 (Phase 2 — API 연동)

**Feature**: 017-diagnostics-scheduler Phase 2 | **작성일**: 2026-09-14 | **기준**: `/v3/api-docs` 직접 재조회(2026-09-14) 태그 `스케줄러 (스케줄)` 8 endpoint + `스케줄러` `getResourceTypes` | **실측**: ADMIN 세션(브라우저)에서 **GET과 검증 전용 POST(`cron/validate`)만** 호출. 스케줄 생성·편집·즉시 실행·실제 삭제는 조사 목적으로 실행하지 않았다(`DELETE ?ids=999999`는 "없는 ID 무시" 계약 확인용 — 데이터 변경 없음). 인증 정보·토큰은 기록하지 않는다. | **공통**: 023 `apiClient`(Bearer 자동 주입, envelope 언래핑, GET만 인증 갱신 1회 재시도, `ApiError`), 025 공통 Mutation 토스트(`meta: mutationToast`)

이 Swagger는 다른 도메인과 달리 **필드 description·enum·required·오류 status가 대부분 기재**되어 있다. 아래 "미기재"는 그래도 남는 항목이다. 조사 시점 서버의 스케줄은 0건이라 목록 항목·실행 이력 행은 실측하지 못했다(스키마·description 기준).

## 0. Endpoint 목록

### 0-1. 스케줄 (태그 `스케줄러 (스케줄)`) — 007 연동 대상

| # | Method | Path | operationId | summary / description 요지 | 요청 | 응답 | 실측 |
|---|---|---|---|---|---|---|---|
| 1 | GET | `/api/v1/scheduler/schedules` | getSchedules | 스케줄 목록 — 검색어·리소스 종류·사용 여부 필터, 컬럼 정렬, 페이징. `page` 1부터, `sort` `'{필드},{asc\|desc}'` | query `keyword?`, `resourceType?`(enum VM\|GPU\|NPU\|CONTAINER), `enabled?`(boolean), `page?`(≥1, 기본 1), `size?`(1~100, 기본 10), `sort?`(기본 `createdAt,desc`) | `ApiResponsePageResponseScheduleResponse` `{items[], page, size, totalElements, totalPages}` | 200 `totalElements 0`(서버 스케줄 없음). `sort=foo,asc` → 400 "정렬할 수 없는 필드입니다: foo (가능한 값: autoRun, createdAt, cronExpression, description, enabled, lastRunAt, lastRunFinishedAt, lastRunStatus, name, nextRunAt, resourceType, scheduleId, updatedAt)". `resourceType=STORAGE` → 400 "값을 해석할 수 없습니다 — STORAGE (가능한 값: VM, GPU, NPU, CONTAINER)". `size=500` → 400 "size: 100 이하여야 합니다" |
| 2 | POST | `/api/v1/scheduler/schedules` | createSchedule | 스케줄 생성 — 스케줄 ID·스케줄명·실행 주기 필수. 리소스 종류 비우면 실행 때 VM. 스케줄 ID 중복 409, 실행 주기 잘못 400 | body `ScheduleRequest`(required: scheduleId, name, cronExpression) | `ApiResponseScheduleResponse` | 미실행(변경) |
| 3 | DELETE | `/api/v1/scheduler/schedules` | deleteSchedules | 스케줄 삭제 — `ids` 콤마 구분 다중. **실행 중인 스케줄이 하나라도 포함되면 409로 전체 거부**, 없는 ID는 무시. **실행 이력은 함께 삭제**, 배치 결정 이력은 연결만 끊음 | query `ids` **required** `integer[]` | `ApiResponseVoid` | `?ids=999999` → 200 `{success:true}`(없는 ID 무시 확인) |
| 4 | GET | `/api/v1/scheduler/schedules/{id}` | getSchedule | 스케줄 상세 — 전체 필드(리소스 종류 포함) | path `id` int64 | `ApiResponseScheduleResponse` | `999999` → 404 `{success:false,message:"스케줄을 찾을 수 없습니다: 999999"}`. `abc` → **400** `{success:false,message:"id: 값을 해석할 수 없습니다 — abc (기대 형식: Long)"}`(005·006의 403 빈 body와 다름) |
| 5 | PUT | `/api/v1/scheduler/schedules/{id}` | updateSchedule | 스케줄 편집 — **스케줄 ID는 업무 키라 변경 불가**. 실행 주기·사용 여부를 바꾸면 다음 실행 예정 시각 재계산 | path `id`, body `ScheduleRequest`(편집에서는 비운 필드 = 기존 값 유지, scheduleId는 생략 가능·보내면 기존과 같아야 함 — 다르면 400) | `ApiResponseScheduleResponse` | 미실행(변경) |
| 6 | POST | `/api/v1/scheduler/schedules/{id}/run` | runNow | 즉시 실행 — **지금 한 번 실행하고 완료된 실행 이력을 돌려준다(동기)**. 사용 여부 꺼짐 또는 이미 실행 중이면 409. 대상 워크로드 없어도 정상('대상 없음') | path `id` | `ApiResponseScheduleRunResponse` | `999999` → 404 message. 존재 스케줄 실행은 미실행(변경) |
| 7 | POST | `/api/v1/scheduler/schedules/cron/validate` | validateCron | 실행 주기 검증 — `cronExpression`(Quartz)을 검증하고 다음 5회 실행 시각을 요일과 함께 반환. **입력은 KST(UTC+9) 해석, 응답 `at`은 UTC**. 연도 필드(7번째)·특수문자 C·일과 요일 동시 지정 미지원 | body `{cronExpression: string}`(`additionalProperties: string`) | `ApiResponseCronPreviewResponse` | 실측 §3-2(검증 전용, 상태 변경 없음) |
| 8 | GET | `/api/v1/scheduler/schedules/{id}/runs` | getRuns | 실행 이력 — 페이징·정렬. **자동 실행이 대상 0건으로 끝난 회차는 이력을 남기지 않음**(상세의 최근 실행 메시지에만) | path `id`, query `page?`(≥1), `size?`(1~100), `sort?`(기본 `startedAt,desc`) | `ApiResponsePageResponseScheduleRunResponse` | `999999` → 404 message. 존재 스케줄 없음 → 항목 미실측 |
| 9 | GET | `/api/v1/scheduler/schedules/{id}/runs/{runId}` | getRunDetail | 실행 상세 — 실행 요약 + 워크로드별 배치 결정(선택 노드·점수·사유) | path `id`, `runId` | `ApiResponseScheduleRunDetailResponse` `{run, decisions[]}` | 미실측. **Figma에 실행 상세 화면 없음 → 이번 범위 외** |

### 0-2. 리소스 종류 (태그 `스케줄러`)

| # | Method | Path | operationId | 용도 | 실측 |
|---|---|---|---|---|---|
| 10 | GET | `/api/v1/scheduler/workloads/resource-types` | getResourceTypes | "워크로드·스케줄 생성 화면의 선택지" | 200 `data: [{code:'VM',label:'VM'},{code:'GPU',label:'GPU'},{code:'NPU',label:'NPU'},{code:'CONTAINER',label:'CONTAINER'}]`(스키마는 `ApiResponseObject` — 형태는 실측으로 확정) |

### 0-3. 존재하지 않는 계약

- **Excel 다운로드**: 스케줄·실행 이력 export endpoint 없음(`export` 검색 결과는 Prometheus 타겟 파일 갱신만).
- **실행 이력 검색**: `getRuns`에 `keyword` 파라미터 없음(페이지·정렬만).
- **목록 검색 대상 필드**: `keyword`가 어떤 필드를 대상으로 하는지 description 미기재(Phase 1은 스케줄 ID·스케줄명·리소스 종류·설명 4필드).
- **실행 ID로 상태 폴링**: `runNow`가 동기라 별도 접수·폴링 endpoint 없음. 진행 중(RUNNING) 행은 목록 `lastRunStatus`·`getRuns`로만 확인(자동 실행 회차).
- **idempotency 키·중복 실행 방지 파라미터**: 없음. 대신 "이미 실행 중이면 409".
- **삭제 시 이력 처리 선택지**: 없음(항상 실행 이력 함께 삭제).
- **오류 응답 스키마**: 전 endpoint 200만 정의. status·message는 description과 실측(§3)으로 확인.

### 0-4. 혼동 금지 — 이름이 비슷한 다른 자원

| Path / 스키마 | 태그 | 정체 | 이번 범위 |
|---|---|---|---|
| `/api/v1/scheduler/workloads*`(createWorkload·scheduleWorkload·changeWorkloadStatus·history·dispatches) | 스케줄러 | 배치 대상 **워크로드**와 1회성 배치 실행 | 무관 — 스케줄 화면은 워크로드를 다루지 않는다 |
| `/api/v1/scheduler/policies*`, `/engines`, `/node-power-specs`, `/mdc-power-budgets`, `/mdc-links` | 스케줄링 정책·엔진·전력 | `ScheduleRequest.engine/policyId/maxPower*/maxTemperature*/placementOrder`의 선택지 | 무관 — Figma 폼에 해당 필드 없음. 요청에서 생략(편집 시 "비우면 기존 값 유지") |
| `/api/v1/scheduler/history*`, `/dispatches*` | 스케줄러 / 디스패치 | 배치 결정 이력·실행 계층 콜백 | 무관 |
| `/api/v1/scheduler/optimization/*`, `/nodes*`, `/benchmark/*`, `/thermal/*`, `/metrics-source`, `/constraints` | 진단·노드 | 자원 최적화 진단(018 등) | 무관 |

## 1. 스키마

```ts
// ScheduleRequest — 생성·편집 공용. required: scheduleId, name, cronExpression (생성 기준)
interface ScheduleRequest {
  scheduleId: string       // 업무 키(화면의 스케줄 ID). "영문·숫자로 시작하는 영문·숫자·_ . - 50자 이내". 생성 필수, 중복 409. 편집: 생략 가능, 보내면 기존과 같아야(다르면 400)
  name: string             // 스케줄명 100자 이내. 생성 필수
  resourceType?: 'VM' | 'GPU' | 'NPU' | 'CONTAINER'   // 비우면 저장은 비고 실행 때 VM 해석. 편집에서 비우면 기존 값 유지
  cronExpression: string   // Quartz 6필드(초 분 시 일 월 요일), KST 해석, 120자 이내, 최소 간격 60초. 연도·C·일+요일 동시 구체값 → 400. 생성 필수
  autoRun?: boolean        // 생성 시 비우면 false. 편집에서 비우면 기존 값 유지
  enabled?: boolean        // 끄면 자동 실행·즉시 실행 모두 차단(즉시 실행 409). 생성 시 비우면 true. 편집에서 비우면 기존 값 유지
  description?: string     // 300자 이내
  engine?: 'weighted' | 'power' | 'temperature'   // ─┐
  policyId?: number                                 //  │ Figma 폼에 없음 — 요청에서 생략(정책 기본값 적용).
  maxPowerBudgetWatts?: number                      //  │ 편집 시 생략하면 기존 값 유지라 유실 없음
  maxTemperatureCelsius?: number                    //  │
  placementOrder?: 'PRIORITY_THEN_AGE' | 'PRIORITY_THEN_SIZE'  // ─┘
}

// ScheduleResponse — 목록 항목 = 상세 = 생성/편집 응답
interface ScheduleResponse {
  id: number                 // 스케줄 PK — 상세·편집·즉시 실행·실행 이력 경로의 {id}, 삭제 ids
  scheduleId: string         // 사용자가 정한 업무 키(화면의 스케줄 ID). 생성 후 불변
  name: string
  resourceType?: 'VM'|'GPU'|'NPU'|'CONTAINER'   // 저장값 그대로라 비어 있을 수 있음(실행은 VM 해석)
  cronExpression: string     // 입력 원문(Quartz), KST 해석
  autoRun: boolean
  enabled: boolean
  description?: string
  engine?: string; policyId?: number; maxPowerBudgetWatts?: number; maxTemperatureCelsius?: number
  placementOrder: 'PRIORITY_THEN_AGE' | 'PRIORITY_THEN_SIZE'   // 해석값(저장 비어 있으면 PRIORITY_THEN_AGE)
  lastRunStatus?: 'RUNNING' | 'COMPLETED' | 'FAILED'   // 최근 실행 처리 상태(화면 배지). 실행 전 null
  lastRunAt?: string         // 최근 실행 시작(UTC, 화면의 시작 시간). 실행 전 null
  lastRunFinishedAt?: string // 최근 실행 종료(UTC, 화면의 종료 시간). 실행 중·실행 전 null
  lastRunMessage?: string    // 최근 실행 결과 메시지. 자동 실행 대상 0건 회차는 이력 행 없이 이 메시지만 남음
  nextRunAt?: string         // 다음 자동 실행 예정(UTC). autoRun && enabled 일 때만
  createdBy: string          // 로그인 계정(email)
  createdByName?: string     // 생성 시점 사용자 이름. "화면은 이름(email)로 조합해 표시". 원장에 없으면 null
  createdAt: string          // UTC
  updatedBy: string; updatedByName?: string; updatedAt: string
}

// ScheduleRunResponse — getRuns 항목 = runNow 응답
interface ScheduleRunResponse {
  runId: number              // 실행 PK
  scheduleId: number         // 스케줄 PK(주의: 화면의 스케줄 ID는 scheduleKey)
  scheduleKey: string        // 실행 시점의 업무 키(화면의 스케줄 ID)
  triggerType: 'AUTO' | 'MANUAL'
  status: 'RUNNING' | 'COMPLETED' | 'FAILED'   // RUNNING = 진행 중(또는 중단 뒤 회수 전)
  startedAt: string          // UTC
  finishedAt?: string        // UTC, RUNNING이면 null
  message?: string
  targetCount: number; successCount: number; failedCount: number; truncated: boolean
  engineId?: string; policyName?: string
  triggeredBy: string        // 즉시 실행은 사용자 email, 자동 실행은 SYSTEM
}

// CronPreviewResponse
interface CronPreviewResponse {
  cronExpression: string     // trim 원문
  timezone: string           // 서버 해석 시간대, 기본 'Asia/Seoul'
  nextRuns: { at: string /*UTC*/; localTime: string /*yyyy-MM-dd HH:mm:ss*/; dayOfWeek: string /*한국어*/ }[]  // 최대 5건
}

// PageResponse<T>: { items: T[]; page: number; size: number; totalElements: number; totalPages: number }
// getResourceTypes data(실측): { code: string; label: string }[]
```

## 2. 실측 요약 (2026-09-14)

| 호출 | 결과 |
|---|---|
| `GET /scheduler/schedules?page=1&size=2` | 200 `{items:[], page:1, size:2, totalElements:0, totalPages:0}` |
| `GET /scheduler/schedules?resourceType=VM&enabled=true&size=1&sort=scheduleId,asc` | 200(빈 페이지) — 필터·정렬 파라미터 수용 |
| `GET /scheduler/schedules?keyword=zzz-none&size=1` | 200(빈 페이지) |
| `GET /scheduler/workloads/resource-types` | 200 `[{code,label}]` 4종 VM·GPU·NPU·CONTAINER |
| `GET /scheduler/schedules/999999` · `/999999/runs` · `POST /999999/run` | 404 `{success:false,message:"스케줄을 찾을 수 없습니다: 999999"}` |
| `GET /scheduler/schedules/abc` | 400 `{success:false,message:"id: 값을 해석할 수 없습니다 — abc (기대 형식: Long)"}` |
| `DELETE /scheduler/schedules?ids=999999` | 200 `{success:true}`(없는 ID 무시) |

## 3. 오류 응답

### 3-1. 공통

| 상황 | 응답 |
|---|---|
| 미존재 id | 404 `{success:false, message:"스케줄을 찾을 수 없습니다: {id}"}` |
| 비숫자 id | **400** `{success:false, message:"id: 값을 해석할 수 없습니다 — {값} (기대 형식: Long)"}` — 프런트는 `/^\d+$/` 사전 검증으로 요청 자체를 막는다 |
| 잘못된 query(sort 필드·resourceType·size) | 400 + 허용 값 목록이 message에 포함 |
| 스케줄 ID 중복(생성) | 409(description) |
| 편집에서 scheduleId 변경 | 400(description) |
| 즉시 실행: 사용 여부 꺼짐 / 이미 실행 중 | 409(description) |
| 삭제: 실행 중 포함 | 409 전체 거부(description) |
| 미인증·권한 부족 | 403 빈 body → 공통 인증 계층(023) |

### 3-2. `validateCron` 실측(검증 전용 POST, 상태 변경 없음)

| 입력 | 결과 |
|---|---|
| `0 0 12 * * ?` | 200 `{cronExpression, timezone:'Asia/Seoul', nextRuns:[{at:'2026-09-14T03:00:00Z', localTime:'2026-09-14 12:00:00', dayOfWeek:'월요일'}, …5건]}` |
| `0 0 12 ? * MON-FRI` | 200 |
| `0 0 2 1 * MON` | 400 "일과 요일 중 하나는 ? 또는 * 여야 합니다. 둘 다 지정하면 두 조건을 모두 만족하는 날에만 실행되어 의도와 크게 달라집니다" |
| `* * * * *`(5필드) | 400 "cron 은 6필드여야 합니다(현재 5개). 형식: [초] [분] [시] [일] [월] [요일]" |
| `0 0 12 * * ? 2026`(7필드) | 400 "연도 필드(7번째)는 지원하지 않습니다. 앞 6필드만 입력하세요: [초] [분] [시] [일] [월] [요일]" |
| `*/10 * * * * ?` | 400 "실행 간격이 너무 짧습니다(10초). 최소 60초 이상이어야 합니다 — 확인 주기가 10초라 그보다 짧은 실행은 유실됩니다" |
| `''` | 400 "실행 주기(cron)는 필수입니다" |

## 4. 스케줄러 특화 확인 항목 (사용자 요청) — Swagger·실측 근거와 판정

| 항목 | 근거 | 판정 |
|---|---|---|
| 서버 내부 ID vs 사용자 입력 스케줄 ID | `ScheduleResponse.id`(PK, 경로·삭제 ids) ≠ `scheduleId`(업무 키, 화면 "스케줄 ID"). 실행 이력의 `scheduleId`는 PK, `scheduleKey`가 업무 키 | **확정**: 라우트·query key·삭제는 `String(id)`(PK), 화면 표시·검색은 `scheduleId`. 이력 "스케줄 ID" 컬럼은 `scheduleKey` |
| 스케줄 ID 생성 주체·중복 범위·수정 가능 | 사용자가 정함(description "사용자가 정한 업무 키"), 형식 "영문·숫자로 시작하는 영문·숫자·_ . - 50자 이내", 중복 409(범위 = 전체 스케줄), 생성 후 불변(편집에서 변경 시 400) | **확정**: 폼 클라이언트 형식 검증(정규식·50자)은 계약 문면이라 적용, 중복은 서버 409 message. 편집은 `scheduleId` 생략 |
| Cron 종류 | "Quartz 표기", 6필드(초 분 시 일 월 요일) | **확정**: Quartz 6필드. **7번째 연도 필드·특수문자 `C` 미지원**(Phase 1 도움말·검증의 "6개 또는 7개"와 충돌) |
| 필드 수·특수문자·시간대·검증 API | 6필드 고정, 120자, 최소 간격 60초, 일+요일 동시 구체값 금지(한쪽 `*`/`?`), KST 해석·응답 UTC, `validateCron` 존재(다음 5회 미리보기) | **확정**: `validateCron`을 폼에서 사용(blur 시 미리보기·오류), 제출은 서버 400 message로도 안내 |
| 자동 실행 vs 사용 여부 | `autoRun`: 실행 주기에 따른 자동 실행 여부. `enabled`: 끄면 **자동 실행과 즉시 실행 모두 차단**. `nextRunAt`은 둘 다 켜져 있을 때만 | **확정**: 사용 여부가 상위 스위치. 생성 기본값 서버 `autoRun false`·`enabled true`(비울 때) ↔ Figma 둘 다 OFF → 폼은 항상 명시값 전송 |
| 사용 중지 상태에서 즉시 실행 | "사용 여부가 꺼져 있으면 409" | **확정**: `enabled=false`면 즉시 실행 버튼 비활성 + 툴팁, 그래도 409면 message |
| 실행 중 재실행·편집·삭제 | 재실행: 409("이미 실행 중"). 편집: 제한 서술 없음(주기·사용 여부 변경 시 다음 예정 재계산). 삭제: 실행 중 포함 시 409 전체 거부 | **확정**: 재실행·삭제는 서버 409 message 안내(클라이언트 사전 차단은 `lastRunStatus==='RUNNING'`일 때 버튼 비활성 보조). 편집은 허용 |
| 즉시 실행 응답이 접수인지 완료인지 | "지금 한 번 실행하고 **완료된 실행 이력을 돌려줍니다(동기)**" | **확정**: 완료 응답 — `ScheduleRunResponse.status`(COMPLETED/FAILED)를 결과로 표시. "접수" 표현 없음. 요청 중 pending 표시 필요(동기라 수 초 이상 걸릴 수 있음) |
| 실행 ID와 상태 조회 | `runId` + `getRuns`(페이징)·`getRunDetail`(배치 결정). 폴링 endpoint 없음 | **확정**: 즉시 실행 후 목록·상세·이력 invalidate로 반영. RUNNING(자동 실행 진행 중) 갱신은 새로고침만(폴링 없음) |
| 중복 방지·idempotency | 파라미터 없음. "이미 실행 중이면 409" | **확정**: 서버 409에 의존 + 요청 중 버튼 비활성(pending) |
| 목록 처리 상태·시작/종료 시간 기준 | `lastRunStatus`·`lastRunAt`·`lastRunFinishedAt` = **최근 실행**(자동·수동 불문). 실행 전 null | **확정**: Phase 1 가정("최근 실행")과 일치. null → 'Pending' 상태·"-" |
| 삭제가 진행 중 실행·과거 이력에 미치는 영향 | 실행 중 포함 시 409 거부. 성공 시 **실행 이력 함께 삭제**, 배치 결정 이력은 연결만 끊음 | **확정**: 확인 문구에 "실행 이력도 함께 삭제됩니다" 명시 |
| 리소스 종류 선택지 | `getResourceTypes` 실측 4종 `{code,label}` = `ScheduleRequest.resourceType` enum과 동일 | **확정**: API로 옵션 로드(Phase 1 fixture `Storage`는 서버에 없음 → 제거) |
| 검색·정렬·페이지·전체 건수 | 전부 서버(`keyword`·`sort`·`page/size`·`totalElements`). 정렬 허용 13필드 실측 | **확정**: 서버 페이지네이션·정렬로 전환(011 선례). 클라이언트 페이지네이션 제거 |
| Excel | export API 없음 | **미지원 확정** |

## 5. 화면 ↔ 계약 매핑

| 화면 요소 | 계약 | 비고 |
|---|---|---|
| 목록 10컬럼·검색·정렬·페이지 | #1 `getSchedules` | 컬럼→sort 필드: 스케줄 ID`scheduleId`·스케줄명`name`·리소스 종류`resourceType`·실행 주기`cronExpression`·설명`description`·자동 실행`autoRun`·사용 여부`enabled`·시작`lastRunAt`·종료`lastRunFinishedAt`·처리 상태`lastRunStatus` |
| 하단 패널 상세 탭·상세 정보 카드 | #4 `getSchedule`(상세) / 목록 항목(패널) | 생성자·수정자 = `createdByName(createdBy)` 조합 |
| 하단 패널·상세 실행 이력 | #8 `getRuns` | 서버 페이지·정렬. 검색 파라미터 없음(DIFF) |
| 생성 폼 | #2 + #10(리소스 종류) + #7(실행 주기 검증) | `{scheduleId, name, resourceType, cronExpression, autoRun, enabled, description}` 전송 |
| 편집 폼 | #5 | `scheduleId` 생략, 나머지 명시값. 엔진·정책 필드 생략 → 기존 유지 |
| 삭제 다이얼로그 | #3 `ids=[id]` | 단일 선택 UI. 실행 중 409 |
| 즉시 실행 | #6 | 동기 완료 응답 |
| Excel(목록·이력) | — | 미지원 |
