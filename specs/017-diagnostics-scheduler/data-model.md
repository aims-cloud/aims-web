# Data Model: 스케줄러 UI (017-diagnostics-scheduler)

**Date**: 2026-09-03 | **Source**: spec.md Key Entities + research.md

## 1. SchedulerStatus

```ts
export type SchedulerStatus = 'Completed' | 'Running' | 'Failed' | 'Pending'
```

- 화면 표기는 영문 원문 그대로(Figma "Completed" pill — R-1a). 라벨 매핑은 presentation에 두되 현재는 항등.
- Badge 색 매핑(FR-006 단일 관리, research R-1f 결정):

```ts
export const SCHEDULER_STATUS_COLORS: Record<SchedulerStatus, BadgeProps['color']> = {
  Completed: 'important', // 초록 — Figma 확정
  Running: 'normal',      // 파랑
  Failed: 'error',        // 빨강
  Pending: 'neutral',     // 회색
}
```

## 2. Scheduler

```ts
export interface Scheduler {
  id: string             // 스케줄 ID — 사용자 입력 식별자, 편집 불가(FR-023)
  name: string           // 스케줄명
  resourceType: string   // 리소스 종류 — RESOURCE_TYPE_OPTIONS 값
  cronExpression: string // 실행 주기 — Quartz cron 문자열, 해석하지 않음
  description: string    // 설명 — 빈 값 허용('' → '-' 표시)
  autoRun: boolean       // 자동 실행 여부
  enabled: boolean       // 사용 여부
  createdBy: string      // 생성자
  createdAt: string      // 등록 일시 'YYYY-MM-DD HH:mm:ss'
  updatedBy: string      // 수정자
  updatedAt: string      // 수정 일시
  status: SchedulerStatus       // 처리 상태 — 최근 실행 결과와 일치
  lastRunStartedAt: string | null // 목록 '시작 시간' — 최근 실행 시작(권위값, Assumptions)
  lastRunEndedAt: string | null   // 목록 '종료 시간' — 최근 실행 종료(Running이면 null → '-')
  manualRunResult: ManualRunResult // 즉시 실행 결정적 결과(FR-026)
}
```

- boolean 표시: 목록·상세 모두 `예`/`아니오`(FR-029 일관 표기 — presentation `formatBoolean`).
- 정렬: 문자열 컬럼은 문자열, 시작/종료 시간은 timestamp accessorFn(null → -1 최하위) — 011~016 패턴.

## 3. ManualRunResult (즉시 실행 결정성 — FR-026 확정)

```ts
export interface ManualRunResult {
  status: 'Completed' | 'Failed' // 스케줄러별 fixture가 지정한 고정 결과
  message: string | null          // Failed면 오류 메시지, Completed면 null
  durationSeconds: number         // 종료 시각 = 시작 시각 + duration
}
```

- `runNow(id)` 동작: `startedAt = 실행 시점(new Date())`, `endedAt = startedAt + durationSeconds`. 결과 status/message는 `manualRunResult` 고정값 — 같은 스케줄러는 항상 같은 결과(무작위 없음). 연속 실행 시 이력이 각각 추가된다(Edge Case).
- 실행 후 스케줄러 갱신: `status`·`lastRunStartedAt`·`lastRunEndedAt`을 추가된 이력과 일치시킴(FR-027).

## 4. SchedulerRun (실행 이력)

```ts
export interface SchedulerRun {
  id: string              // `run-${Date.now()}` (즉시 실행 생성분) / fixture 고정 id
  schedulerId: string     // 소속 스케줄 ID
  startedAt: string       // 시작 시간 'YYYY-MM-DD HH:mm:ss'
  endedAt: string | null  // 종료 시간 — null → '-'
  status: SchedulerStatus // 처리 상태
  message: string | null  // 메시지 — null → '-'
}
```

- 이력 테이블 첫 컬럼 '스케줄 ID'는 `schedulerId` 표시(Figma 상세 이력 — R-1d).
- 정렬 기본값 없음(fixture 순서 = 최신순 배치), 클라이언트 페이지네이션 10건.

## 5. SchedulerDraft (생성/편집 폼)

```ts
export interface SchedulerDraft {
  id: string             // create에서만 입력, edit은 표시 전용(disabled)
  name: string
  resourceType: string   // '' = 미선택
  cronExpression: string
  autoRun: boolean       // 기본 false(Figma OFF)
  enabled: boolean       // 기본 false
  description: string
}
```

검증 규칙(FR-014/015 — 제출 시 필드 오류 표시, research D5):

| 필드 | 규칙 | 오류 문구 |
|------|------|-----------|
| id | 필수(trim 비어있지 않음). create에서 기존 id와 중복 금지 | '스케줄 ID를 입력해주세요.' / '이미 존재하는 스케줄 ID입니다.' |
| name | 필수 | '스케줄명을 입력해주세요.' |
| resourceType | 필수 선택 | '리소스 종류를 선택해주세요.' |
| cronExpression | 필수 + 공백 구분 토큰 수 6 또는 7(그 이상의 구문 해석 없음 — Clarifications) | '실행 주기를 입력해주세요.' / '실행 주기는 공백으로 구분된 6개 또는 7개 필드여야 합니다.' |

- create 제출: `create(draft)` → 생성된 상세로 이동. edit 제출: `update(id, draft)`(id 불변) → 해당 상세로 복귀(FR-016/024).
- 생성 시 `createdBy/updatedBy = '관리자'` 계열 fixture 고정값, `createdAt/updatedAt = 제출 시점`, `status = 'Pending'`, `lastRun* = null`(실행 전). 수정 시 `updatedBy/updatedAt`만 갱신.

## 6. RESOURCE_TYPE_OPTIONS

화면 검증에 필요한 최소 fixture 옵션만(Clarifications — 전체 자원 체계 금지):

```ts
export const RESOURCE_TYPE_OPTIONS = ['VM', 'GPU', 'Storage'] as const
```

fixture 스케줄러의 `resourceType`도 이 값만 사용한다.

## 7. SchedulerRepository (FR-031)

```ts
export interface SchedulerRepository {
  list(): Scheduler[]
  get(id: string): Scheduler | undefined
  create(draft: SchedulerDraft): Scheduler
  update(id: string, draft: SchedulerDraft): Scheduler | undefined
  remove(id: string): void
  runNow(id: string): SchedulerRun | undefined  // §3 규칙으로 이력 1건 추가 + 스케줄러 갱신
  listRuns(schedulerId: string): SchedulerRun[]
  subscribe(listener: () => void): () => void
}
```

- 구현: `fixtureSchedulerRepository`(mocks) — 모듈 `let` 배열 + `Set<listener>` + `emitChange`, 페이지에서 `useSyncExternalStore(repo.subscribe, () => repo.list())` 구독(billing-charge 선례 — 참조 안정성 위해 목록 스냅숏 캐시).
- 주입: 각 페이지 상단 1줄 `const schedulerRepository: SchedulerRepository = fixtureSchedulerRepository` + "단일 주입 지점 — API 전환 시 이 한 줄만 교체한다" 주석.
- 컴포넌트는 props로만 데이터 수신 — fixture 배열 직접 import 금지.

## 8. Fixture 데이터 규칙

- 스케줄러 6~8건: 4개 상태 모두 최소 1건, 리소스 종류 3종 분포, 설명 빈 값 1건(→ '-'), Running 1건은 `lastRunEndedAt: null`. 이력 0건 스케줄러 1건 포함(빈 상태 Edge Case).
- 실행 이력: 스케줄러별 0~5건, 행별 상이한 결정적 시각(더미 반복 금지 — R-1e), Failed 이력에는 메시지 문자열, Completed는 null.
- `manualRunResult`: 대부분 Completed, 최소 1건 Failed(+메시지) — 즉시 실행 실패 경로 검증용.
- 검색 fixture: 4필드(id·name·resourceType·description) 부분 일치를 구분 검증할 수 있는 값 구성.

## 9. Presentation (schedulerPresentation.ts — FR-006/029 단일 관리)

- `SCHEDULER_STATUS_COLORS`(§1), `SCHEDULER_STATUS_LABELS`(항등 — 원문 표기)
- `formatBoolean(value: boolean): '예' | '아니오'`
- `displayValue(value: string | null): string` — null/'' → '-'
- `filterSchedulers(items, keyword)`: id·name·resourceType·description 4필드 소문자 부분 일치(FR-004)
- `filterRuns(items, keyword)`: 이력 검색 — schedulerId·status·message 등 텍스트 컬럼 부분 일치(하단 패널·상세 공용)
- 날짜는 fixture가 'YYYY-MM-DD HH:mm:ss' 문자열 권위값 + 즉시 실행 생성분은 `toFullText(date)` 헬퍼(011 선례 padStart)로 동일 포맷 생성

# Phase 2: API 연동 데이터 모델 (2026-09-14)

Phase 1 §1~§9는 이력으로 보존한다(§3 ManualRunResult·§6 RESOURCE_TYPE_OPTIONS·§7 SchedulerRepository·§8 fixture 규칙은 Phase 2에서 폐기). DTO는 [contracts/api-contract.md](./contracts/api-contract.md) §1, 매핑은 [contracts/api-query-contract.md](./contracts/api-query-contract.md) §4.

## 1. 타입 변경 (`types/scheduler.ts`)

### SchedulerStatus

```ts
export type SchedulerStatus = 'Completed' | 'Running' | 'Failed' | 'Pending' | 'Unknown'
```
- 서버 `lastRunStatus`/`run.status`: COMPLETED·RUNNING·FAILED → 대응, null → Pending(실행 전), 그 외 → Unknown(`statusRaw` 원문 병기, neutral). Badge 색은 Phase 1 R-1f 유지 + Unknown=`neutral`.

### Scheduler (ViewModel)

| 필드 | Phase 1 | Phase 2 | 이유 |
|---|---|---|---|
| id | 사용자 입력 스케줄 ID | **서버 PK 문자열**(`String(ScheduleResponse.id)`) — 라우트·key·삭제 | DIFF-002 |
| scheduleKey | — | **신규** `scheduleId`(업무 키) — 화면 "스케줄 ID" | DIFF-002 |
| resourceType | `string`(fixture enum) | `string \| null`(서버 enum 4종, 빈 값 null → "-") | DIFF-010 |
| status / statusRaw | 4종 | 5종 + 원문 | DIFF-004 |
| lastRunStartedAt / lastRunEndedAt | 로컬 문자열 | UTC → 로컬 변환, null 유지 | DIFF-003 |
| lastRunMessage / nextRunAt | — | **신규** `string \| null` — 상세 카드 2행 | DIFF-021 |
| createdBy / updatedBy | 단일 문자열 | `이름 (email)` 조합(이름 없으면 email) | DIFF-003 |
| manualRunResult | 결정적 시뮬레이션 | **삭제** | DIFF-016 |

### SchedulerRun

| 필드 | Phase 2 |
|---|---|
| id | `String(runId)` |
| schedulerId | `String(scheduleId)`(PK, 내부) |
| scheduleKey | 이력 표 "스케줄 ID" 컬럼 |
| startedAt / endedAt | 로컬 변환, RUNNING이면 endedAt null |
| status / statusRaw | 매핑 + 원문 |
| message | null → "-" |
| triggerType / triggeredBy / targetCount / successCount / failedCount | 보존(현재 화면 비표시) |

### SchedulerDraft (폼 로컬 상태)

```ts
export interface SchedulerDraft {
  scheduleKey: string     // create 입력, edit 표시 전용(요청에서 생략)
  name: string
  resourceType: string    // '' = 미선택(Figma 필수)
  cronExpression: string
  autoRun: boolean        // 기본 false(Figma) — 항상 명시 전송
  enabled: boolean        // 기본 false(Figma) — 항상 명시 전송
  description: string
}
```

검증 규칙(DIFF-012·013 — 계약 문면만):

| 필드 | 규칙 | 오류 문구 |
|---|---|---|
| scheduleKey(create) | 필수, `/^[A-Za-z0-9][A-Za-z0-9._-]{0,49}$/` | '스케줄 ID를 입력해주세요.' / '영문·숫자로 시작하는 영문·숫자·_ . - 50자 이내로 입력해주세요.' |
| name | 필수, 100자 이내 | '스케줄명을 입력해주세요.' / '스케줄명은 100자 이내여야 합니다.' |
| resourceType | 필수 선택 | '리소스 종류를 선택해주세요.' |
| cronExpression | 필수, 공백 구분 **6개** 필드, 120자 이내 | '실행 주기를 입력해주세요.' / '실행 주기는 공백으로 구분된 6개 필드여야 합니다(연도 필드 미지원).' / '실행 주기는 120자 이내여야 합니다.' |
| description | 300자 이내 | '설명은 300자 이내여야 합니다.' |

- 중복 스케줄 ID·구문·간격·일/요일 규칙은 서버(409/400 message) + `validateCron` 미리보기. 필드 수만 맞는 입력을 유효한 cron으로 보장하지 않는다.

### 신규 타입

```ts
export interface ResourceTypeOption { code: string; label: string }          // GET resource-types
export interface CronPreview { cronExpression: string; timezone: string; nextRuns: { at: string; localTime: string; dayOfWeek: string }[] }
export interface SchedulerListQuery { keyword?: string; page: number; size: number; sort: string }   // sort '{field},{asc|desc}', 기본 'createdAt,desc'
export interface RunsListQuery { page: number; size: number; sort: string }                          // 기본 'startedAt,desc'
export interface SchedulerPage<T> { items: T[]; page: number; size: number; totalElements: number; totalPages: number }
```

## 2. 화면 상태 (Phase 2 변경)

### 목록 페이지

| 상태 | Phase 1 | Phase 2 |
|---|---|---|
| 목록 데이터 | fixture `useSyncExternalStore` + 클라이언트 필터 | `useSchedulesQuery(listQuery)` — `listQuery` 로컬 상태(`{keyword?, page, size, sort}`), 검색 적용·정렬 변경 시 page 1 |
| rowSelection | 단일 선택 | 유지, id = PK. 현재 페이지 응답에 없으면 해제 |
| deleteTarget / 즉시 실행 | fixture 호출 | `useDeleteSchedules`·`useRunScheduleNow` + `isPending` 가드 |
| 새로고침 | 재마운트 | `listQuery` 초기값 복귀 + `refetch()`, 선택·탭 초기화 |
| 로딩·오류 | 없음 | query 상태 파생 |

### 하단 패널

| 상태 | Phase 2 |
|---|---|
| 상세 탭 | 목록 항목 그대로(요청 0건) |
| 이력 탭 | `useScheduleRunsQuery(id, runsQuery, active)` — `runsQuery` 로컬 상태, 탭 활성 시 조회, 현재 페이지 클라이언트 검색(`filterRuns`) |
| 행 변경 | `key={id}` 재마운트로 탭·검색·페이지 초기화(Phase 1 유지) |

### 상세 페이지

| 상태 | Phase 2 |
|---|---|
| scheduler | `useScheduleQuery(id)` 5상태(로딩/미존재/권한/오류/성공), 비숫자 param 선처리 |
| runs | `useScheduleRunsQuery(id, runsQuery, true)` |
| 편집·삭제·즉시 실행 | mutation + pending 가드, 삭제 성공 시 목록 이동 |

### 폼 페이지

| 상태 | Phase 2 |
|---|---|
| draft | 로컬 상태(Phase 1 유지). edit 초기값은 `useScheduleQuery(id)` 성공 후 `draftFromScheduler` |
| resourceTypes | `useResourceTypesQuery()` |
| cronPreview | `useValidateCron()` 결과(성공 `CronPreview` / 400 message) — blur 시 호출, 입력 변경 시 초기화 |
| 제출 | `useCreateSchedule` / `useUpdateSchedule(id)`, 성공 시 응답 id로 상세 이동, 실패 시 draft 유지 |

## 3. 상태 전이 (Phase 2)

```
[목록 진입] → schedules(list {page:1,size:10,sort:'createdAt,desc'}) 로딩 → 표 / 빈 / 오류
  검색·정렬·페이지 변경 → 새 key 조회 → 선택 행 응답에 없으면 해제
  행 클릭 → 하단 패널(상세 탭). 이력 탭 → runs(id, {page:1,...}) 조회
  즉시 실행(enabled·미실행 중) → POST run(pending) → 응답 status: COMPLETED 토스트 / FAILED issue 토스트 → detail·runs·list invalidate
      409(사용 중지·실행 중)·404·5xx·timeout → 요청 실패 토스트(+ "실행 여부는 실행 이력에서 확인")
  삭제 → AlertDialog(이력 함께 삭제 안내) → DELETE ids → 성공: 닫힘·토스트·선택 해제·invalidate / 409 실행 중: 유지·message
  새로고침 → query 초기화 + refetch
[생성] → resource-types 로딩 → 입력 → cron blur → validate → 미리보기/필드 오류 → 생성 → POST → 성공: 응답 id 상세 이동 / 400·409: draft 유지·토스트
[편집 :id] → detail 조회(5상태) → 프리필(스케줄 ID disabled+안내) → PUT(scheduleId 생략) → 성공: 상세 / 실패: 유지
[상세 :id] → detail 5상태 + runs → 편집/삭제/즉시 실행 동일
```
