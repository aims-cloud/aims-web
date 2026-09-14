# Query·Mutation·Mapper 계약: 스케줄러 (Phase 2 — API 연동)

**Feature**: 017-diagnostics-scheduler Phase 2 | **작성일**: 2026-09-14 | **기준**: contracts/api-contract.md, api-ui-differences.md(DIFF-001~024), spec Clarifications 2026-09-14(Q1~Q5), 011 감사 로그 서버 페이지 선례(`features/log-management/api/auditLogQueries.ts`·`components/LogTable.tsx`), 025 공통 Mutation 토스트

## 1. 모듈 경계

```text
features/diagnostics-scheduler/
├── api/schedulerApi.ts          [신규] fetchSchedules(query) · fetchSchedule(id) · createSchedule(body) · updateSchedule(id, body) · deleteSchedules(ids) · runScheduleNow(id) · validateCron(expr) · fetchScheduleRuns(id, query) · fetchResourceTypes(). DTO ScheduleRequest·ScheduleResponse·ScheduleRunResponse·CronPreviewResponse·PageResponse<T>·ResourceTypeResponse
├── api/schedulerMapper.ts       [신규] mapSchedule(raw) · mapSchedulePage(raw, fallback) · mapRun(raw) · mapRunPage · mapCronPreview · mapResourceTypes · toScheduleRequest(draft, mode) · formatActor · formatServerDateTime · MappingError
├── api/schedulerQueries.ts      [신규] schedulerKeys · SCHEDULE_ID_PATTERN · shouldRetry · classifyScheduleError · schedulerErrorMessage · SCHEDULE_SORT_FIELDS(컬럼→서버 필드)
├── hooks/useSchedulerQueries.ts [신규] useSchedulesQuery(query) · useScheduleQuery(id) · useScheduleRunsQuery(id, query, enabled) · useResourceTypesQuery()
├── hooks/useSchedulerMutations.ts [신규] useCreateSchedule · useUpdateSchedule(id) · useDeleteSchedules · useRunScheduleNow · useValidateCron
├── model/schedulerQuery.ts      [신규] SchedulerListQuery·RunsListQuery 타입, INITIAL_LIST_QUERY, withPage/withSort/withKeyword(011 logQuery 동형)
├── model/schedulerPresentation.ts [수정] 상태 매핑(Unknown)·formatBoolean·displayValue 유지, filterSchedulers 삭제(서버 검색), filterRuns는 "현재 페이지 내 검색"용으로 유지
├── model/schedulerValidation.ts [수정] 계약 문면 검증(DIFF-012·013)
├── model/cronHelpContent.ts     [수정] 6필드·미지원 주석(DIFF-013)
├── types/scheduler.ts           [수정] Scheduler(id=PK, scheduleKey…)·SchedulerRun·SchedulerDraft·ResourceTypeOption·CronPreview. RESOURCE_TYPE_OPTIONS·ManualRunResult 삭제
├── repository/ · mocks/         [삭제] SchedulerRepository·fixtureSchedulerRepository(DIFF-001)
└── components/                  [수정] Table·HistoryTable(controlled 서버 정렬·페이지), Toolbar·HistoryToolbar(Excel 비활성·isRefreshing·isRunning), Form(검증·미리보기·isSubmitting), DetailGrid(2행), StatusBadge(Unknown), BottomPanel(이력 훅 직접 사용 — feature 내부)
pages/diagnostics/SchedulerPage.tsx · SchedulerDetailPage.tsx · SchedulerFormPage.tsx   # 훅 조합·라우팅·로컬 UI 상태만
```

- 컴포넌트·페이지는 훅만 사용하고 `apiClient`·토큰을 다루지 않는다. 서버 데이터의 별도 snapshot(`useSyncExternalStore`·모듈 상태) 없음 — Query cache가 유일한 출처.
- 폼 draft·탭·선택·검색 입력은 컴포넌트 로컬 상태. 목록 query(`keyword/page/size/sort`)는 페이지 로컬 상태(011과 동일 — URL 반영은 011 선례를 따라 미도입).
- 다른 feature import 없음(017은 단독 도메인). 하단 패널은 같은 feature 안이라 `useScheduleRunsQuery`를 직접 호출한다.

## 2. Query Key

```ts
export const schedulerKeys = {
  all: ['schedules'] as const,
  list: (query: SchedulerListQuery) => ['schedules', 'list', query] as const,        // {keyword?, page, size, sort}
  detail: (id: string) => ['schedules', 'detail', id] as const,                      // id = 서버 PK 문자열
  runs: (id: string, query: RunsListQuery) => ['schedules', 'runs', id, query] as const,  // {page, size, sort}
  resourceTypes: ['schedules', 'resource-types'] as const,
}
```

- **key에 넣는 조건 = 서버가 받는 조건 전부**(`keyword`·`page`·`size`·`sort`). 정렬·페이지가 서버 파라미터이므로 007과 달리 key에 포함한다(DIFF-005). `keyword`는 trim 후 빈 값이면 키에서 제외.
- 서버/클라이언트 페이지네이션 중복 없음: Table은 `useClientPagination` 없이 `totalCount=totalElements`, `pagination={pageIndex: page-1, pageSize: size}`, `onPaginationChange`로 query 갱신(011 `LogTable`).
- 실행 이력 key는 스케줄 PK + 페이지 조건. 하단 패널과 상세 페이지가 같은 key를 공유한다.
- 개별 실행 상태(`/runs/{runId}`)는 key를 두지 않는다(범위 외, DIFF-020).

## 3. 조회 훅

| 훅 | key | fetch → map | enabled | 옵션 | 사용처 |
|---|---|---|---|---|---|
| `useSchedulesQuery(query)` | `list(query)` | `fetchSchedules(toListParams(query))` → `mapSchedulePage(raw, {page,size})` | 항상 | `retry: shouldRetry`, focus/reconnect off, `staleTime 0`(기본), placeholderData 없음(011) | 목록 페이지 |
| `useScheduleQuery(id)` | `detail(id)` | `fetchSchedule` → `mapSchedule` | `SCHEDULE_ID_PATTERN` | `initialData` = 목록 캐시(`['schedules','list']`)에서 `find`, `staleTime 0` | 상세 페이지, 편집 페이지(프리필) |
| `useScheduleRunsQuery(id, query, enabled)` | `runs(id, query)` | `fetchScheduleRuns` → `mapRunPage` | 패턴 + enabled(하단 패널은 이력 탭 활성 시) | COMMON | 하단 패널 이력 탭, 상세 이력 영역 |
| `useResourceTypesQuery()` | `resourceTypes` | `fetchResourceTypes` → `mapResourceTypes` | 항상(폼에서만 마운트) | `staleTime 5분`(선택지, 변경 드묾) | 생성·편집 폼 |

- 자동 재조회 없음(focus/reconnect off, polling 없음 — Clarify Q1). RUNNING 갱신은 새로고침·재진입.
- 목록 `refetch()` = 새로고침. 조건 변경은 새 key로 요청. 재조회 실패 시 이전 행 미표시(`isError ? [] : data.items`).

## 4. Mapper

### ScheduleResponse → Scheduler

| ViewModel | DTO | 규칙 | DIFF |
|---|---|---|---|
| id | `id` | `String(정수)`, 아니면 MappingError — 라우트·삭제·key | 002 |
| scheduleKey | `scheduleId` | 필수 문자열 — 화면 "스케줄 ID" | 002 |
| name / cronExpression | | 필수 문자열 | |
| resourceType | `resourceType` | 없음 → null("-", VM 위장 없음) | 010 |
| description | | null·'' → '' (표시 "-") | |
| autoRun / enabled | | boolean 필수 | 011 |
| status | `lastRunStatus` | `COMPLETED→'Completed'`, `RUNNING→'Running'`, `FAILED→'Failed'`, null→`'Pending'`, 그 외 → `'Unknown'` + `statusRaw` | 004 |
| lastRunStartedAt / lastRunEndedAt | `lastRunAt` / `lastRunFinishedAt` | ISO UTC → 로컬 `YYYY-MM-DD HH:mm:ss`, null → null("-"). Running이면 종료 null | 003 |
| lastRunMessage / nextRunAt | | null → null("-"); nextRunAt 로컬 변환 | 021 |
| createdBy / updatedBy | `createdByName`+`createdBy` | `이름 (email)` / 이름 없으면 `email` | 003 |
| createdAt / updatedAt | | 로컬 변환 | 003 |

**시간대 표기(사용자 지시 "몰래 변환 금지")**: 서버 UTC ISO를 브라우저 로컬(KST 운영 환경)로 변환해 표시하는 것은 005~007과 동일 규칙이며, 실행 주기(cron)는 서버가 KST로 해석한다는 사실을 폼 미리보기와 도움말에 "한국 시간(Asia/Seoul) 기준" 문구로 **명시**한다. 미리보기는 서버 `localTime`(Asia/Seoul)과 `dayOfWeek`를 그대로 표시하고 브라우저 시간대로 재계산하지 않는다(DIFF-013).

### ScheduleRunResponse → SchedulerRun

| ViewModel | DTO | 규칙 |
|---|---|---|
| id | `runId` | `String(정수)` |
| schedulerId | `scheduleId` | PK 문자열(내부) |
| scheduleKey | `scheduleKey` | 이력 표 "스케줄 ID" 컬럼 |
| startedAt / endedAt | `startedAt` / `finishedAt` | 로컬 변환, RUNNING이면 endedAt null("-") |
| status | `status` | 위와 동일 매핑(null 없음, 그 외 Unknown) |
| message | | null → null("-") |
| triggerType / targetCount / successCount / failedCount | | 보존(표시는 message 컬럼만 — Figma 5컬럼) |

### SchedulerDraft → ScheduleRequest (`toScheduleRequest(draft, mode)`)

```ts
create: { scheduleId: draft.scheduleKey.trim(), name: draft.name.trim(), resourceType: draft.resourceType, cronExpression: draft.cronExpression.trim(), autoRun: draft.autoRun, enabled: draft.enabled, description: draft.description.trim() }
edit:   { name, resourceType, cronExpression, autoRun, enabled, description }   // scheduleId 생략(불변, DIFF-012). engine·policyId·maxPower*·maxTemperature*·placementOrder 생략 → 서버 기존 값 유지(DIFF-015)
```
- 항상 명시 boolean 전송(DIFF-011). 클라이언트 검증 = 계약 문면(형식·길이·6필드)만(DIFF-012·013). 필드 오류 매핑: 서버 오류 스키마에 필드 정보가 없어 400/409 message는 토스트 + 폼 유지(실행 주기 400은 `validateCron` 미리보기로 필드 아래에 선행 표시).

### CronPreviewResponse → CronPreview

`{ cronExpression, timezone, nextRuns: {at, localTime, dayOfWeek}[] }` 그대로. 표시는 `localTime (dayOfWeek)` 최대 3건 + `timezone`.

## 5. Mutation·캐시 갱신·토스트

| 훅 | 요청 | 재시도 | 성공 시 갱신 | 토스트(025 meta) |
|---|---|---|---|---|
| `useCreateSchedule()` | `POST /scheduler/schedules` | 없음 | `setQueryData(detail(created.id))`, invalidate `['schedules','list']` | "스케줄러가 생성되었습니다." / "스케줄러 생성에 실패했습니다…"(409 중복·400 형식은 서버 message 우선) |
| `useUpdateSchedule(id)` | `PUT /{id}` | 없음 | `setQueryData(detail(id))`, invalidate list | "스케줄러가 수정되었습니다." / "스케줄러 수정에 실패했습니다…" |
| `useDeleteSchedules()` | `DELETE ?ids={id}` (단일 선택 UI, 배열 1건) | 없음 | `removeQueries(detail(id))`·`removeQueries(runs(id))`, invalidate list | "스케줄러가 삭제되었습니다." / 409(실행 중) 서버 message |
| `useRunScheduleNow()` | `POST /{id}/run` (**동기 완료**, timeout 없음 — 응답까지 pending) | **없음(중복 실행 위험 — 자동 재시도 금지)** | invalidate `detail(id)`·`runs(id)`(전 페이지)·list | `success(run)`: `status==='Completed'` → "즉시 실행이 완료되었습니다."(positive) / `Failed` → `{status:'issue', message:'즉시 실행이 실패로 끝났습니다. {message}'}` / 그 외 → `{status:'neutral', message:'즉시 실행 결과: {statusRaw}'}`. **요청 실패**(409 사용 중지·실행 중, 404, 5xx, 네트워크) → failure "즉시 실행 요청에 실패했습니다."(4xx message 우선) |
| `useValidateCron()` | `POST /cron/validate` | 없음 | 없음(캐시 안 함) | **토스트 없음**(`meta` 미지정) — 결과는 폼 필드 아래 인라인 표시. 400 message는 필드 오류로 |

- 토스트는 025 MutationCache에서 mutation 최종 결과에 1회 — 재조회·invalidate로 반복되지 않는다(이력 표가 다시 로드돼도 토스트 없음). 취소(Abort)·이전 세션·401은 025가 생략.
- "접수" 문구는 쓰지 않는다 — 이 API는 동기 완료(DIFF-016). **공통 `httpClient`에는 요청 timeout이 없다**(실측 2026-09-14) → 즉시 실행은 응답이 올 때까지 pending을 유지하고(버튼 로딩·중복 클릭 차단) 임의 timeout을 두지 않는다(운영 정책 미기재 — §F). 네트워크 단절(status 0)·5xx·4xx는 "요청 실패"로 분류하고 실제 작업 실패(200+FAILED)와 구분한다. failure 문구는 "즉시 실행 요청에 실패했습니다."(4xx message 우선) — 409·404처럼 실행되지 않은 것이 확정인 경우에 이력 확인을 유도하지 않는다.
- 다른 사용자의 실행과 혼동 방지: 결과 토스트는 **이 mutation의 응답 `run`만** 사용하고, 목록/이력 재조회 결과로 토스트를 만들지 않는다. `triggeredBy`는 이력 표에 표시하지 않지만 ViewModel에 보존.
- 즉시 실행 pending 중 같은 스케줄의 즉시 실행·삭제 버튼 비활성(중복 제출 방지). 저장 성공 후 재조회 실패는 화면 오류 표시가 담당(저장 실패로 표현 안 함).

## 6. 오류 분류·화면 상태

`classifyScheduleError`: 404 not-found("존재하지 않는 스케줄러입니다.") / 403 forbidden("권한이 없어 조회할 수 없습니다.") / 0 network / MappingError contract / 그 외 server(4xx message 그대로, 5xx 기본 "스케줄러를 불러오지 못했습니다."). 비숫자 라우트 param은 요청 전 not-found 처리(서버 400 "기대 형식: Long"을 만나지 않음).

| 화면 | loading | empty | search-empty | error | not-found | forbidden |
|---|---|---|---|---|---|---|
| 목록 Table | isLoading | "등록된 스케줄러가 없습니다."(keyword 없음·totalElements 0) | "검색 결과가 없습니다."(keyword 있음) | isError+message(이전 행 미표시) | — | 권한 문구 |
| 상세·편집 페이지 | 로딩 문구 | — | — | 오류+재시도 | 미존재+목록 링크 | 권한+목록 링크 |
| 이력 Table | isLoading | "실행 이력이 없습니다." | "현재 페이지에 일치하는 이력이 없습니다."(클라이언트 검색) | isError+message | (페이지 선처리) | 권한 문구 |
| 리소스 종류 Select | isLoading | 옵션 없음 | — | isError+"리소스 종류를 불러오지 못했습니다." | — | — |

## 7. 선택·행 이벤트·정렬

- 단일 선택(`rowSelection`, 015 유지 wrapper 그대로), 선택 id = 서버 PK 문자열. 현재 페이지 응답에 선택 id가 없으면 해제(DIFF-006). 페이지·정렬·검색 변경은 새 응답 → 동일 규칙.
- 정렬은 controlled: Table `sorting` ↔ query `sort` 문자열(`{field},{asc|desc}`) 상호 변환(011 `LogTable`). 컬럼 id → 서버 필드 매핑은 `SCHEDULE_SORT_FIELDS`(DIFF-005). 이력 정렬 허용 필드는 R-8a 실측 후 확정 — 400이면 해당 컬럼 `enableSorting:false`.
- 이력 검색은 현재 페이지 응답에 대한 클라이언트 `filterRuns`(Clarify Q3) — placeholder "현재 페이지에서 검색".

## 8. DIFF 주석 위치 매트릭스

| DIFF | 코드 위치 |
|---|---|
| 001 | `schedulerApi.ts` 헤더, 페이지 3종, repository·mocks 삭제 커밋 |
| 002 | `types/scheduler.ts`, `schedulerMapper.ts`, `schedulerQueries.ts SCHEDULE_ID_PATTERN`, 페이지 3종 |
| 003·004 | `schedulerMapper.ts`, `schedulerPresentation.ts`, `SchedulerStatusBadge.tsx` |
| 005·006·007 | `schedulerQueries.ts schedulerKeys·SCHEDULE_SORT_FIELDS`, `useSchedulerQueries.ts`, `SchedulerTable.tsx`, `SchedulerPage.tsx` |
| 008 | `SchedulerToolbar.tsx`, `SchedulerHistoryToolbar.tsx` |
| 009 | `useSchedulerQueries.ts`(COMMON 옵션 주석) |
| 010 | `schedulerApi.ts fetchResourceTypes`, `useSchedulerQueries.ts useResourceTypesQuery`, `SchedulerForm.tsx`, `types/scheduler.ts` |
| 011·012·013·014·015 | `schedulerValidation.ts`, `cronHelpContent.ts`, `SchedulerForm.tsx`, `schedulerMapper.ts toScheduleRequest`, `useSchedulerMutations.ts` |
| 016·017 | `useSchedulerMutations.ts useRunScheduleNow`, `SchedulerToolbar.tsx`, `SchedulerPage.tsx`, `SchedulerDetailPage.tsx` |
| 018 | `useSchedulerMutations.ts useDeleteSchedules`, 페이지 2종(AlertDialog 문구·`return false`) |
| 019 | `useSchedulerQueries.ts useScheduleRunsQuery`, `SchedulerHistoryTable.tsx`, `SchedulerHistoryToolbar.tsx`, `SchedulerBottomPanel.tsx`, `SchedulerDetailPage.tsx` |
| 020·024 | `schedulerApi.ts` 헤더 |
| 021 | `SchedulerDetailGrid.tsx` |
| 022·023 | `schedulerQueries.ts classifyScheduleError`, 페이지 3종, Table 2종 |

주석 형식: `// SCHEDULER-API-UI-DIFF-0NN: <Figma/명세 요구> ↔ <Swagger 근거> → <처리·제한>`.
