# Tasks: 스케줄러 UI (017-diagnostics-scheduler)

**Input**: `specs/017-diagnostics-scheduler/` — spec.md, plan.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: 자동화 테스트 없음 — quickstart.md 브라우저 시나리오 + build/lint 검증(기존 011~016 방식).

**Organization**: User Story별 Phase. `[P]` = 다른 파일·의존 없음(동일 파일 수정 task는 [P] 금지).

## Format: `- [ ] T0xx [P?] [USn?] 설명 in 파일경로 (의존: ...)`

---

## Phase 1: Setup — 조사 (plan 단계에서 완료)

- [X] T001 Figma 4노드 판독 — 목록 10:115852·생성 10:118351·실행주기 설명 10:117975·상세 10:119383 스크린샷/구조, 더미·오기 판정 → research.md R-1 (완료)
- [X] T002 INNOGRID UI 검증 — Switch/Badge/Modal/Table/Tabs/AlertDialog MCP + 설치본 d.ts(설치본 우선) → research.md R-2 (완료)
- [X] T003 기존 공통 패턴 조사 — ReportForm 전체 페이지 폼·AlarmHistoryTable·logPresentation·fixture repo·router 수동 라우트·015 선택 wrapper → research.md R-3 (완료)

---

## Phase 2: Foundational — 타입·모델·저장소 (모든 US 차단)

- [X] T004 Scheduler·SchedulerStatus·ManualRunResult·SchedulerRun·SchedulerDraft·RESOURCE_TYPE_OPTIONS 타입 정의 in src/features/diagnostics-scheduler/types/scheduler.ts — data-model.md §1~§6 그대로. 검증: tsc 통과, enum 대신 union
- [X] T005 [P] 처리 상태 Badge 매핑·표시 formatter 정의 in src/features/diagnostics-scheduler/model/schedulerPresentation.ts — SCHEDULER_STATUS_COLORS(Completed=important·Running=normal·Failed=error·Pending=neutral, research R-1f), SCHEDULER_STATUS_LABELS, formatBoolean('예'/'아니오'), displayValue(null/''→'-'), filterSchedulers(4필드 소문자 부분 일치), filterRuns, toFullText (의존: T004). 검증: 매핑이 이 파일 한 곳에만 존재(FR-006)
- [X] T006 [P] Cron 도움말 읽기 전용 상수 작성 in src/features/diagnostics-scheduler/model/cronHelpContent.ts — ui-contract §6a~6d 전문(안내 박스·필드 표 7행·특수문자 9종·예제 18행)을 `as const` 배열/객체로 전사, JSX 없음. 검증: ui-contract 텍스트와 1:1 일치
- [X] T007 [P] SchedulerRepository interface 작성 in src/features/diagnostics-scheduler/repository/schedulerRepository.ts — list/get/create/update/remove/runNow/listRuns/subscribe(data-model §7) (의존: T004)
- [X] T008 fixtureSchedulerRepository 구현 + fixture 데이터 작성 in src/features/diagnostics-scheduler/mocks/fixtureSchedulerRepository.ts — 모듈 let 상태+Set<listener>+emitChange(billing-charge 선례), 스케줄러 6~8건(4상태 전부·리소스 3종·설명 빈 값 1건·Running lastRunEndedAt null·이력 0건 1건)·이력 행별 상이한 결정적 시각·manualRunResult(최소 1건 Failed+메시지), runNow는 data-model §3 규칙(고정 결과+실행 시점 시각, Math.random 금지), create는 status Pending·lastRun null, 목록 스냅숏 캐시로 useSyncExternalStore 참조 안정성 확보 (의존: T004, T007). 검증: 동일 스케줄러 반복 runNow 결과 동일, fetch/서버 URL 없음

**Checkpoint**: `npx tsc --noEmit` 통과 — US 구현 시작 가능

---

## Phase 3: User Story 1 — 스케줄러 목록 조회 (P1) 🎯 MVP

**Goal**: `/diagnostics/scheduler` 목록 — 툴바·10컬럼·검색·정렬·페이지네이션·Badge·빈 상태

**Independent Test**: quickstart S1

- [X] T009 [P] [US1] SchedulerStatusBadge 구현 in src/features/diagnostics-scheduler/components/SchedulerStatusBadge.tsx — presentation 매핑 1줄 렌더(LogResultBadge 선례) (의존: T005)
- [X] T010 [P] [US1] SchedulerToolbar 구현 in src/features/diagnostics-scheduler/components/SchedulerToolbar.tsx — 생성(primary)+편집/삭제/즉시 실행(secondary, hasSelection prop으로 disabled)+세로 구분선+SearchInput('검색어를 입력해주세요.')+우측 Excel(aria-label '엑셀 다운로드', no-op seam)·새로고침 IconButton — 콜백 props만, ui-contract §2 (의존: T004)
- [X] T011 [US1] SchedulerTable 구현 in src/features/diagnostics-scheduler/components/SchedulerTable.tsx — 10컬럼 순서 고정, 전 컬럼 정렬(시작/종료 시간 timestamp accessorFn·null→-1), 예/아니오·'-' 표기, 상태 Badge 셀, useClientPagination 10건, 단일 선택(015 수정판 유지 wrapper — research R-3e 코드 그대로), getRowId=row.id, pageResetKey→pageIndex 0, emptyMessage 삼항('검색 결과가 없습니다.'/'등록된 스케줄러가 없습니다.'), grid h-[520px] 래퍼 (의존: T005, T009). 검증: 다른 행 클릭 시 선택 이동(누적 금지)
- [X] T012 [US1] SchedulerPage 조합 in src/pages/SchedulerPage.tsx — 저장소 단일 주입 1줄(+주석), useSyncExternalStore 구독, 검색어·선택 상태, filterSchedulers useMemo(tanstack pageIndex 리셋 대응), 선택 행이 검색 제외·삭제 시 선택 해제(FR-012), toolbarKey/tableKey 재마운트 새로고침(FR-028 전체 초기화) (의존: T008, T010, T011)
- [X] T013 [US1] 목록 라우트 연결 in src/app/router.tsx — pageElements `/diagnostics/scheduler`→SchedulerPage 1줄 + pageHandles breadcrumb `['CMP','지능형 예측 진단','스케줄러']`/title '스케줄러' 1줄(ui-contract §1) (의존: T012)

**Checkpoint(S1)**: 목록 진입·10컬럼·검색 4필드·정렬·페이지네이션·Badge 색·빈 상태 — quickstart S1 통과

---

## Phase 4: User Story 2 — 행 선택과 하단 탭 패널 (P1)

**Goal**: 단일 선택 → 하단 상세/실행 이력 탭 패널, 상세 보기 이동

**Independent Test**: quickstart S2

- [X] T014 [P] [US2] SchedulerDetailGrid 구현 in src/features/diagnostics-scheduler/components/SchedulerDetailGrid.tsx — KeyValueTable 2열 11필드(ui-contract §4 순서), 처리 상태 Badge full-width 마지막 행(fullWidthLastRow), 예/아니오·'-' 표기 — 하단 패널·상세 공유(FR-009) (의존: T005, T009)
- [X] T015 [P] [US2] SchedulerHistoryToolbar 구현 in src/features/diagnostics-scheduler/components/SchedulerHistoryToolbar.tsx — SearchInput + Excel(no-op seam)·새로고침 아이콘, 콜백 props (의존: T004)
- [X] T016 [P] [US2] SchedulerHistoryTable 구현 in src/features/diagnostics-scheduler/components/SchedulerHistoryTable.tsx — 5컬럼(스케줄 ID·시작·종료·처리 상태 Badge·메시지) 전 컬럼 정렬·클라 페이지네이션 10건, emptyMessage 삼항('실행 이력이 없습니다.'), AlarmHistoryTable 구조 (의존: T005, T009)
- [X] T017 [US2] SchedulerBottomPanel 구현 in src/features/diagnostics-scheduler/components/SchedulerBottomPanel.tsx — Tabs 상세(기본)/실행 이력 + 우측 상세 보기 버튼(onNavigateDetail), 이력 검색·페이지 지역 상태, ui-contract §2 (의존: T014, T015, T016)
- [X] T018 [US2] SchedulerPage에 하단 패널 통합 in src/pages/SchedulerPage.tsx — 선택 행 있을 때만 렌더(FR-008), `key={selectedId}` 재마운트로 행 변경 시 탭·검색·페이지 초기화, listRuns 전달, 상세 보기→`/diagnostics/scheduler/:id` (의존: T012, T017)

**Checkpoint(S2)**: 선택 강조·버튼 활성·기본 상세 탭·행 변경 초기화·상세 보기 이동 — quickstart S2 통과

---

## Phase 5: User Story 3 + 4 — 생성 폼과 Cron 도움말 (P1/P2)

**Goal**: `/create` 전체 페이지 폼 + 실행주기 설명 모달

**Independent Test**: quickstart S3, S4

- [X] T019 [P] [US4] CronHelpModal 구현 in src/features/diagnostics-scheduler/components/CronHelpModal.tsx — Modal size={{width:740}}, title '실행주기 설명 (Cron Expression)', cronHelpContent 상수 map 렌더(안내 박스·필드 표·특수문자 표·예제 표), 내장 스크롤·X/Escape·focus trap, ui-contract §6 (의존: T006). 검증: JSX에 콘텐츠 텍스트 하드코딩 없음
- [X] T020 [US3] SchedulerForm 구현 in src/features/diagnostics-scheduler/components/SchedulerForm.tsx — mode('create'|'edit') props, ReportForm 구조(FieldLabel/FieldError 로컬 헬퍼·외곽 flex h-full min-h-0·본문 overflow-y-auto·max-w-[560px]·하단 액션 바 border-t p-6), 7필드 순서(ui-contract §3 placeholder — 실행 주기 '실행 주기를 입력해주세요.'), edit 시 스케줄 ID disabled, Switch 2종 기본 OFF+외부 label htmlFor, 자세히 버튼→CronHelpModal, 제출 시 검증(필수 4종+cron 6/7토큰+create 중복 ID — data-model §5 오류 문구), 버튼 취소/생성·저장 (의존: T004, T005, T019)
- [X] T021 [US3] SchedulerFormPage 구현 in src/pages/SchedulerFormPage.tsx — mode props, 저장소 주입 1줄, create: 제출→create→`/diagnostics/scheduler/:생성id`·취소→목록 / edit: useParams·기존 값 초기값·미존재 id 가드(안내+'목록으로')·제출→update→상세·취소→상세 (의존: T008, T020)
- [X] T022 [US3] 생성 라우트 연결 in src/app/router.tsx — `...leafRoutes` 뒤 수동 자식 라우트 `diagnostics/scheduler/create`(`:schedulerId`보다 먼저 선언) + handle breadcrumb/title(ui-contract §1) (의존: T013, T021)

**Checkpoint(S3·S4)**: 7필드·Switch OFF·검증 오류·생성→상세 이동·취소→목록·Cron 모달 콘텐츠/스크롤/닫기 — quickstart S3·S4 통과

---

## Phase 6: User Story 5 — 상세 조회 (P1)

**Goal**: `/:schedulerId` 상세 — 버튼 3종·상세 정보·실행 이력·not-found

**Independent Test**: quickstart S5

- [X] T023 [US5] SchedulerDetailPage 구현 in src/pages/SchedulerDetailPage.tsx — 저장소 주입 1줄+useSyncExternalStore, 편집(→edit)·삭제(AlertDialog→remove→목록)·즉시 실행(runNow) 버튼 행, ContentCard '상세 정보'+SchedulerDetailGrid, 하단 실행 이력 영역(단일 탭 헤더+SchedulerHistoryToolbar+SchedulerHistoryTable, 검색·페이지 지역 상태·새로고침 초기화), 미존재 id 가드(안내+'목록으로' — 빈 상세 금지) (의존: T008, T014, T015, T016)
- [X] T024 [US5] 상세 라우트 연결 in src/app/router.tsx — `diagnostics/scheduler/:schedulerId` 수동 자식 라우트(create 뒤) + handle '상세'/'스케줄러 상세' (의존: T022, T023)

**Checkpoint(S5)**: 상세 진입·공유 컴포넌트 동일 표시·이력 정렬/페이지·잘못된 id 안내 — quickstart S5 통과

---

## Phase 7: User Story 6 — 편집 (P2)

**Goal**: `/:schedulerId/edit` — 기존 값 초기화·ID 잠금·저장→상세

**Independent Test**: quickstart S6

- [X] T025 [US6] 편집 라우트 연결 in src/app/router.tsx — `diagnostics/scheduler/:schedulerId/edit` 수동 자식 라우트(`:schedulerId` 뒤) + handle '편집'/'스케줄러 편집', 목록·상세 편집 버튼 연결 확인 (의존: T024)

**Checkpoint(S6)**: 편집 진입·초기값·ID disabled·저장→상세·취소·잘못된 id 가드 — quickstart S6 통과 (폼 로직은 T020~T021에서 구현 완료)

---

## Phase 8: User Story 7 + 8 — 삭제·즉시 실행 (P2)

**Goal**: AlertDialog 삭제, 결정적 즉시 실행 시뮬레이션

**Independent Test**: quickstart S7, S8

- [X] T026 [US7] 목록 삭제 흐름 구현 in src/pages/SchedulerPage.tsx — 삭제 버튼→AlertDialog(스케줄명 포함 확인 문구)→확인 시 remove+선택·패널 해제, 취소 시 유지(FR-025) (의존: T018)
- [X] T027 [US8] 목록 즉시 실행 흐름 구현 in src/pages/SchedulerPage.tsx — 즉시 실행 버튼→runNow(id), useSyncExternalStore 반영으로 목록 상태·시각/하단 이력 탭 즉시 갱신 확인(FR-026/027) (의존: T026 — 동일 파일 순차)

**Checkpoint(S7·S8)**: 삭제 확인/취소, 반복 즉시 실행 결정성, Failed 스케줄러 메시지, 목록·하단·상세 이력 동일 — quickstart S7·S8 통과 (상세 페이지 삭제·즉시 실행은 T023에서 구현)

---

## Phase 9: Polish & 최종 검증

- [X] T028 새로고침·Excel seam 전 화면 재점검 — src/pages/SchedulerPage.tsx·src/pages/SchedulerDetailPage.tsx에서 새로고침 시 검색·정렬·페이지·선택·탭 전체 초기화(FR-028), Excel 클릭 콘솔 오류 없음. quickstart S9
- [X] T029 접근성 검증 — 폼 label/htmlFor·Switch id 연결, 필수 `*`+오류 문구, 아이콘 aria-label, Cron 모달 focus trap·Escape, 키보드 탐색(FR-029). 대상: SchedulerForm.tsx·CronHelpModal.tsx·툴바 2종
- [X] T030 Figma 시각 대조 — 목록 10:115852·생성 10:118351·Cron 모달 10:117975·상세 10:119383 스크린샷과 브라우저 화면 구조·간격·상태 비교(SC-002), Badge 색 매핑 확인(ui-contract §9)
- [X] T031 금지 사항 grep 검사 — src/features/diagnostics-scheduler·src/pages/Scheduler*에 fetch/axios/서버 URL/Math.random/신규 import 패키지 없음, 컴포넌트의 mocks 직접 import 없음(페이지 주입 1줄 제외)(FR-026/031)
- [X] T032 `npm run build` 통과 (프로젝트 루트)
- [X] T033 `npm run lint` 통과 (프로젝트 루트)

---

## Dependencies & Execution Order

```text
Phase 2: T004 → T005·T006·T007[P] → T008
US1: T009·T010[P] → T011 → T012 → T013 ✅ S1
US2: T014·T015·T016[P] → T017 → T018 ✅ S2
US3/4: T019[P]·T020 → T021 → T022 ✅ S3·S4
US5: T023 → T024 ✅ S5
US6: T025 ✅ S6
US7/8: T026 → T027 ✅ S7·S8
Polish: T028~T033
```

- router.tsx 수정 task(T013→T022→T024→T025)는 동일 파일이므로 순차([P] 금지). SchedulerPage.tsx(T012→T018→T026→T027)도 순차.
- US2는 US1(T012)에, US5는 US2 공유 컴포넌트(T014~T016)에, US6은 US3 폼(T020~T021)+US5 라우트에 의존.

## Implementation Strategy

- **MVP**: Phase 2 + US1(T004~T013) — 목록 단독 검증 가능.
- 이후 US2 → US3/4 → US5 → US6 → US7/8 순 누적, 각 Checkpoint에서 quickstart 해당 시나리오를 브라우저로 검증 후 다음 Phase 진행.
- 마지막 Polish에서 접근성·Figma 대조·grep·build·lint.

---

# Phase 2: API 연동 (2026-09-14 추가)

**Input**: spec.md Phase 2(FR-015~018·024~028·031 개정, FR-032~041, Clarifications 2026-09-14 Q1~Q5), plan.md Phase 2, contracts/api-contract.md, contracts/api-query-contract.md, data-model.md §Phase 2, api-ui-differences.md(SCHEDULER-API-UI-DIFF-001~024), research R-5~R-9, quickstart.md §C

Phase 1 태스크 T001~T033과 완료 체크는 그대로 보존한다. Phase 2 태스크는 T034부터 부여하며 사용자 지정 작업 순서(1 기반 확인 → 2 DTO·mapper·key → 3 목록 → 4 상세·패널·이력 → 5 리소스 종류·Cron 폼·도움말 → 6 생성·편집·삭제 → 7 즉시 실행 → 8 토스트·pending·오류·draft → 9 Excel → 10 주석·문서 → 11 검증)를 Phase 10~20으로 배치한다. 페이지 경로는 `src/pages/diagnostics/`.

**공통 규칙(Phase 2)**: 023 `apiClient`만 사용(토큰 미접촉), 조회는 TanStack Query·변경은 Mutation, 컴포넌트에 HTTP 금지, 서버 데이터는 Query cache에만(`useSyncExternalStore`·모듈 상태 금지), API 오류 시 fixture fallback 금지, 계약에 없는 정책(Running 편집 제한·keyword 대상 필드) 추측 금지, 브라우저 cron 파서·예약 실행·폴링 금지(Clarify Q1), 즉시 실행 mutation 자동 재시도 금지, DIFF 주석은 `// SCHEDULER-API-UI-DIFF-0NN: <요구> ↔ <계약> → <처리·제한>`. **실서버 생성·편집·즉시 실행·삭제 검증은 사용자 승인 후 지정된 테스트 스케줄로만, 운영 스케줄은 검증 목적으로 실행·변경 금지. 미지원·미검증 항목은 `[ ]` 유지.**

## Phase 10: 최신 Figma·Swagger·공통 기반 확인 (작업 순서 1)

- [X] T034 `/v3/api-docs` 재조회·GET/validate 실측·Figma 479-78069 `get_metadata` 비교 → `specs/017-diagnostics-scheduler/contracts/api-contract.md`, `api-ui-differences.md`, `research.md` R-5~R-9, spec Clarify Q1~Q5, plan/data-model/quickstart Phase 2 (2026-09-14 조사·clarify·plan 단계 완료)
- [X] T035 [FR-041] 구현 착수 직전 재확인(quickstart C0) — `/v3/api-docs` 직접 재조회: `/scheduler/schedules*` 8개·`/scheduler/workloads/resource-types`의 파라미터·스키마가 api-contract §0·§1과 같은지, `ScheduleRequest.required`(scheduleId·name·cronExpression)가 그대로인지 확인. 서버에 스케줄이 있으면 `GET /scheduler/schedules?size=3`·`GET /{id}`·`GET /{id}/runs?size=3` 실측(R-8b)과 이력 `sort` 허용 필드 실측(각 5컬럼 필드로 요청해 400 message 수집, R-8a)을 api-contract §2에 추기. 결과를 `quickstart.md` §C 상단 1줄 기록. 변경 시 계약·DIFF 먼저 갱신. **생성·편집·즉시 실행·실제 삭제는 실행하지 않는다**
- [X] T036 공통 기반 확인(코드 변경 없음) — `src/shared/api/index.ts`(`apiClient`·`ApiError`·`QueryParams`), `src/shared/notification/mutationToast.ts`(`mutationToast`·`toastMessages`·`toUserErrorMessage`·`success` 함수형·`status:'issue'|'neutral'`), 011 `src/features/log-management/api/auditLogQueries.ts`(`AppliedLogQuery` key·`toListParams`·`mapListPage`)·`components/LogTable.tsx`(controlled sorting↔`sort` 문자열, `totalCount`·`onPaginationChange`)·`model/logQuery.ts`(with* 헬퍼), Phase 1 `src/features/diagnostics-scheduler/*` 전 파일을 열람해 확장·삭제 지점 확정. innogrid `Button isLoading`(설치본 d.ts 확인됨)·`IconButton disabled`·`Select isLoading/isError` props 재확인

## Phase 11: DTO·mapper·query key (작업 순서 2)

- [X] T037 [P] `src/features/diagnostics-scheduler/types/scheduler.ts` 수정 — `SchedulerStatus`에 `'Unknown'` 추가; `Scheduler`를 `{id(PK 문자열), scheduleKey, name, resourceType: string|null, cronExpression, description, autoRun, enabled, status, statusRaw, lastRunStartedAt|null, lastRunEndedAt|null, lastRunMessage|null, nextRunAt|null, createdBy, createdAt, updatedBy, updatedAt}`로 개정(`manualRunResult` 삭제); `SchedulerRun{id, schedulerId, scheduleKey, startedAt, endedAt|null, status, statusRaw, message|null, triggerType, triggeredBy, targetCount, successCount, failedCount}`; `SchedulerDraft.id`→`scheduleKey`; 신규 `ResourceTypeOption{code,label}`·`CronPreview`·`SchedulerListQuery{keyword?, page, size, sort}`·`RunsListQuery{page,size,sort}`·`SchedulerPage<T>`; `RESOURCE_TYPE_OPTIONS`·`ManualRunResult` 삭제. 헤더 주석을 "서버 DTO mapper 출력"으로(DIFF-002·004·010·021 주석)
- [X] T038 [P] `src/features/diagnostics-scheduler/model/schedulerQuery.ts` 신규 — `INITIAL_LIST_QUERY={page:1,size:10,sort:'createdAt,desc'}`, `INITIAL_RUNS_QUERY={page:1,size:10,sort:'startedAt,desc'}`, `withKeyword(q, keyword)`(trim, 빈 값이면 키 제거, page 1), `withPage(q, page)`, `withSort(q, sort|null)`(null이면 기본 sort, page 1), `SCHEDULE_SORT_FIELDS: Record<컬럼id, 서버필드>`(id→scheduleId, name, resourceType, cronExpression, description, autoRun, enabled, lastRunStartedAt→lastRunAt, lastRunEndedAt→lastRunFinishedAt, status→lastRunStatus), `toSortParam(sorting)`/`fromSortParam(sort)` 상호 변환(011 logQuery 동형). DIFF-005 주석
- [X] T039 [P] `src/features/diagnostics-scheduler/api/schedulerApi.ts` 신규 — DTO `ScheduleRequest`(required 3 + optional 5, 엔진·정책 필드 타입만 선언·미사용 주석)·`ScheduleResponse`·`ScheduleRunResponse`·`CronPreviewResponse`·`PageResponse<T>`·`ResourceTypeResponse{code,label}`; 함수 `fetchSchedules(params: {keyword?, page, size, sort}, signal)`=`GET /api/v1/scheduler/schedules`, `fetchSchedule(id, signal)`, `createSchedule(body)`=POST, `updateSchedule(id, body)`=PUT, `deleteSchedules(ids: string[])`=`DELETE ?ids=`(콤마 결합), `runScheduleNow(id)`=`POST /{id}/run`, `validateCron(cronExpression)`=`POST /cron/validate` body `{cronExpression}`, `fetchScheduleRuns(id, params, signal)`=`GET /{id}/runs`, `fetchResourceTypes(signal)`=`GET /api/v1/scheduler/workloads/resource-types`. 헤더에 DIFF-001·016·020·024 주석(워크로드·정책·디스패치 API 혼용 금지, `runNow` 동기 완료)
- [X] T040 `src/features/diagnostics-scheduler/api/schedulerMapper.ts` 신규 — `MappingError`; `formatServerDateTime`(ISO UTC→로컬 `YYYY-MM-DD HH:mm:ss`, null→null, 파싱 불가 원문); `formatActor(name, email)`→`이름 (email)`/`email`; `toStatus(raw|null)`(COMPLETED/RUNNING/FAILED/null→Pending/그 외 Unknown); `mapSchedule(raw, field?)`(id·scheduleId·name·cronExpression 필수, `resourceType` 없음→null, boolean 필수); `mapSchedulePage(raw, fallback{page,size})`; `mapRun(raw)`·`mapRunPage`; `mapCronPreview(raw)`; `mapResourceTypes(raw: unknown)`(배열·`{code,label}` 검증 — `ApiResponseObject`라 런타임 검증 필수); `toScheduleRequest(draft, mode)`(create: scheduleId 포함 / edit: 생략, 항상 명시 boolean, trim, 엔진·정책 필드 미포함). DIFF-002·003·004·010·011·012·015 주석
- [X] T041 `src/features/diagnostics-scheduler/api/schedulerQueries.ts` 신규 — `schedulerKeys{all, list(query), detail(id), runs(id, query), resourceTypes}`, `SCHEDULE_ID_PATTERN=/^\d+$/`(DIFF-002 — 비숫자는 서버 400이라 요청 전 차단), `shouldRetry`(401/403/404·MappingError 미재시도, 그 외 1회 — 조회 전용), `ScheduleErrorKind`·`classifyScheduleError`·`schedulerErrorMessage(error, fallback?)`(404 "존재하지 않는 스케줄러입니다." / 403 / 0 / MappingError / 4xx message / 기본 "스케줄러를 불러오지 못했습니다.", DIFF-022·023). key에 정렬·페이지를 **포함**하는 사유(서버 파라미터, DIFF-005) 주석

## Phase 12: 목록·검색·정렬·페이지네이션 (작업 순서 3, US1·US2)

- [X] T042 [US1] `src/features/diagnostics-scheduler/hooks/useSchedulerQueries.ts` 신규(일부) — `COMMON`(retry·focus/reconnect off), `useSchedulesQuery(query: SchedulerListQuery)`(`schedulerKeys.list(query)`, `fetchSchedules`→`mapSchedulePage`, placeholderData 없음, 폴링 없음 — DIFF-005·009 주석). `useScheduleQuery`·`useScheduleRunsQuery`·`useResourceTypesQuery`는 T045·T049
- [X] T043 [US1] `src/features/diagnostics-scheduler/components/SchedulerTable.tsx` 수정 — 내부 `useTableSort`/`useTablePagination`/`useClientPagination`/`pageResetKey` 제거 → props `schedulers`, `totalCount`, `pagination:{pageIndex,pageSize}`, `onPaginationChange`, `sort: string`, `onSortChange(sort|null)`, `isLoading`, `isError`, `errorMessage`, `filterApplied`, `rowSelection`, `setRowSelection`; sorting은 `fromSortParam(sort)`↔`toSortParam(next)` controlled(011 LogTable); 컬럼 id는 `SCHEDULE_SORT_FIELDS` 키와 일치, 첫 컬럼 "스케줄 ID"는 `scheduleKey` 표시(`getRowId=row.id` PK); 상태 셀 `SchedulerStatusBadge status statusRaw`; 종료 시간 null→"-"(Running); `emptyMessage` "검색 결과가 없습니다."/"등록된 스케줄러가 없습니다.". DIFF-002·005·023 주석. 015 단일 선택 wrapper는 페이지 유지
- [X] T044 [US2] `src/pages/diagnostics/SchedulerPage.tsx` 수정(조회 부분) — `fixtureSchedulerRepository`·`useSyncExternalStore`·`filterSchedulers` 제거 → `listQuery` 로컬 상태(`INITIAL_LIST_QUERY`) + `useSchedulesQuery(listQuery)`; 검색 `withKeyword`, 정렬 `withSort`, 페이지 `withPage`; `schedulers = isError ? [] : data.items`, `totalCount = data.totalElements`; 선택 id가 `data.items`에 없으면 해제(파생, DIFF-006); 새로고침 = `INITIAL_LIST_QUERY` 복귀·선택 해제·툴바 재마운트·`refetch()`(DIFF-007); Table `isLoading/isError/errorMessage(schedulerErrorMessage)`; 툴바 `isRefreshing=isFetching`. 헤더 DIFF-001·005·006·007 주석

**Checkpoint**: quickstart C1~C5 통과 → 목록 MVP(API) 데모 가능

## Phase 13: 상세·하단 패널·실행 이력 조회 (작업 순서 4, US2·US5)

- [X] T045 [US5] `src/features/diagnostics-scheduler/hooks/useSchedulerQueries.ts` 확장 — `useScheduleQuery(id)`(`detail(id)`, `enabled: SCHEDULE_ID_PATTERN`, `initialData`는 `['schedules','list']` 캐시 `items.find`, `staleTime 0`, DIFF-022), `useScheduleRunsQuery(id, query: RunsListQuery, enabled)`(`runs(id, query)`, `fetchScheduleRuns`→`mapRunPage`, 패턴+enabled, DIFF-019)
- [X] T046 [P] [US2] `src/features/diagnostics-scheduler/components/SchedulerHistoryTable.tsx` 수정 — T043과 동형 controlled(`runs`, `totalCount`, `pagination`, `onPaginationChange`, `sort`, `onSortChange`, `isLoading/isError/errorMessage`, `filterApplied`); 첫 컬럼 = `scheduleKey`; 종료 시간 RUNNING null→"-"; 정렬 허용 필드는 T035 실측 결과로 `enableSorting` 결정(불가 컬럼 비활성 + R-8a 주석); `emptyMessage` "현재 페이지에 일치하는 이력이 없습니다."/"실행 이력이 없습니다.". DIFF-019·023 주석
- [X] T047 [P] [US2] `src/features/diagnostics-scheduler/components/SchedulerHistoryToolbar.tsx` 수정 — SearchInput placeholder **"현재 페이지에서 검색"**(Clarify Q3), `isRefreshing?` → refresh `disabled`, Excel 버튼은 T056에서 처리. DIFF-019 주석
- [X] T048 [US2] `src/features/diagnostics-scheduler/components/SchedulerBottomPanel.tsx` 수정 — props `runs` 제거 → `scheduler`만 받고 내부에서 Tabs 제어 상태(`activeTab`) + `runsQuery` 로컬 상태 + `useScheduleRunsQuery(scheduler.id, runsQuery, activeTab === TAB_HISTORY)`(feature 내부라 훅 직접 사용 — plan Structure Decision); 이력 검색은 현재 페이지 응답에 `filterRuns` 클라이언트 필터(`filterApplied = keyword !== ''`); 새로고침 = `INITIAL_RUNS_QUERY`·검색 초기화·`refetch()`. 부모 `key={scheduler.id}` 재마운트 유지. DIFF-019 주석
- [X] T049 [P] [US5] `src/features/diagnostics-scheduler/components/SchedulerDetailGrid.tsx` 수정 — 스케줄 ID = `scheduleKey`, 생성자/수정자 = mapper 조합값, **"다음 실행 예정"(`nextRunAt`??"-")·"최근 실행 메시지"(`lastRunMessage`??"-")** 2행 추가 후 처리 상태 full-width 마지막 행 유지(13항목 홀수 — R-9b), Badge `statusRaw` 전달. DIFF-021 주석(디자인 확인 요청 병기)
- [X] T050 [US5] `src/pages/diagnostics/SchedulerDetailPage.tsx` 수정(조회 부분) — repository 제거 → `useScheduleQuery(schedulerId)` 5상태 분기(비숫자 param → 미존재 안내+목록 Link, isPending 문구, 404/403 → 안내+Link, 그 외 → 오류+재시도 Button, 성공 → 카드) + 이력 영역 `runsQuery` 로컬 상태·`useScheduleRunsQuery(id, runsQuery, true)`·클라이언트 현재 페이지 검색·`SchedulerHistoryTable` controlled. 편집·삭제·즉시 실행 연동은 T054·T055·T057. DIFF-002·019·022 주석
- [X] T051 [P] [US1] `src/features/diagnostics-scheduler/model/schedulerPresentation.ts`·`components/SchedulerStatusBadge.tsx` 수정 — `SCHEDULER_STATUS_COLORS/LABELS`에 `Unknown: 'neutral'`/`'Unknown'`, Badge에 `statusRaw?` prop(Unknown이면 `Unknown · {raw}`), `filterSchedulers` 삭제(서버 검색), `filterRuns`는 현재 페이지용 주석. DIFF-004 주석

**Checkpoint**: quickstart C7·C8·C9(조회 부분) 통과

## Phase 14: 리소스 종류·Cron 폼·도움말 정합성 (작업 순서 5, US3·US4)

- [X] T052 [P] [US4] `src/features/diagnostics-scheduler/model/cronHelpContent.ts` 수정 — `CRON_FORMAT_GUIDE.cautions` 앞에 서버 계약 안내 1건 추가 "이 시스템은 6필드(초 분 시 일 월 요일)만 지원하며 연도 필드와 'C'는 사용할 수 없습니다. 최소 실행 간격은 60초이고 한국 시간(Asia/Seoul) 기준으로 해석됩니다."; `CRON_FIELD_ROWS` 년도 행 `name: '년도 (미지원)'`, `CRON_SPECIAL_CHARACTER_ROWS` `C` 행 description 앞에 "(이 시스템 미지원) "; `CRON_EXAMPLE_ROWS` 연도 포함 예제 3건 설명에 " — 연도 필드 미지원" 병기. Figma 원문 텍스트는 삭제하지 않음. DIFF-013 주석(디자인 문구 갱신 요청)
- [X] T053 [P] [US3] `src/features/diagnostics-scheduler/model/schedulerValidation.ts` 수정 — `existingIds` 옵션 제거(서버 409), `scheduleKey` create: 필수 + `/^[A-Za-z0-9][A-Za-z0-9._-]{0,49}$/`("영문·숫자로 시작하는 영문·숫자·_ . - 50자 이내로 입력해주세요."), `name` 100자, `description` 300자, `cronExpression` 필수 + **공백 구분 6개 필드**("실행 주기는 공백으로 구분된 6개 필드여야 합니다(연도 필드 미지원).") + 120자. 그 외 구문·간격·중복 검증 금지 주석(DIFF-012·013). `emptySchedulerDraft` 필드명 `scheduleKey`
- [X] T054 [US3] `src/features/diagnostics-scheduler/components/SchedulerForm.tsx` 수정 — props `existingIds` 제거 → `resourceTypeOptions: ResourceTypeOption[]`·`resourceTypesLoading`·`resourceTypesError`, `isSubmitting`, `cronPreview: CronPreview | null`·`cronPreviewError: string | null`·`onValidateCron(expr)`(blur 시 호출, 입력 변경 시 부모가 초기화); 리소스 종류 Select 옵션 `{value: code, label}` + `isLoading/isError`+오류 문구("리소스 종류를 불러오지 못했습니다."); 스케줄 ID edit `disabled` + 안내 "생성 후 변경할 수 없습니다."; 실행 주기 아래 미리보기 "다음 실행: {localTime} ({dayOfWeek}) …최대 3건 · {timezone} 기준" 또는 서버 오류 문구(`variant='err'`); 사용 여부 Switch 아래 안내 "끄면 자동 실행과 즉시 실행이 모두 막힙니다."; 제출 버튼 `isLoading={isSubmitting}`·`disabled={isSubmitting}`, 취소 pending 중 차단. DIFF-010·011·012·013 주석

## Phase 15: 생성·편집·삭제 Mutation (작업 순서 6, US3·US6·US7)

- [X] T055 [US3] `src/features/diagnostics-scheduler/hooks/useSchedulerMutations.ts` 신규(일부) — `useCreateSchedule()`(`createSchedule(toScheduleRequest(draft,'create'))`→`mapSchedule`, `meta: mutationToast({success: toastMessages.created('스케줄러'), failure: toastMessages.failed('스케줄러 생성')})`, onSuccess `setQueryData(detail(id))`+invalidate `['schedules','list']`), `useUpdateSchedule(id)`(PUT, `updated('스케줄러')`, onSuccess setQueryData+invalidate list), `useDeleteSchedules()`(`deleteSchedules(ids)`, `deleted('스케줄러')`, onSuccess `removeQueries(detail)`·`removeQueries(['schedules','runs',id])`·invalidate list), `useValidateCron()`(`validateCron`→`mapCronPreview`, **meta 없음** — 인라인 표시). DIFF-012·014·015·018 주석. `useRunScheduleNow`는 T057
- [X] T056 [US3] `src/features/diagnostics-scheduler/hooks/useSchedulerQueries.ts` 확장 — `useResourceTypesQuery()`(`resourceTypes` key, `fetchResourceTypes`→`mapResourceTypes`, `staleTime 5분`, DIFF-010)
- [X] T057 [US3] `src/pages/diagnostics/SchedulerFormPage.tsx` 수정 — repository 제거; create: `useCreateSchedule` + `useResourceTypesQuery` + `useValidateCron`(blur → mutate, 결과/오류를 `cronPreview`/`cronPreviewError` 상태로 폼에 주입, 입력 변경 시 초기화), 성공 → `navigate('/diagnostics/scheduler/' + created.id)`(PK); edit: `useScheduleQuery(schedulerId)` 5상태(비숫자·404 → 안내+'목록으로', 로딩 문구, 오류+재시도) → 성공 시 `draftFromScheduler`(scheduleKey·resourceType??''·…)로 폼 마운트, `useUpdateSchedule(id)` 성공 → 상세; 실패 시 폼·draft 유지(토스트는 025). 취소 규칙 유지. DIFF-002·012·014·022 주석
- [X] T058 [US7] `src/pages/diagnostics/SchedulerPage.tsx`·`SchedulerDetailPage.tsx` 수정(삭제 부분) — AlertDialog 본문 "'{name}' 스케줄러를 삭제하시겠습니까? 실행 이력도 함께 삭제되며, 실행 중인 스케줄은 삭제할 수 없습니다.", `confirmButtonText={isPending?'삭제 중…':'삭제'}`, `onClickConfirm: () => { if(!isPending) deleteSchedules.mutate([id], {onSuccess: 닫기·선택 해제(목록)/navigate 목록(상세)}); return false }`, 409·오류는 다이얼로그 유지(025 토스트). 실행 취소·강제 종료 호출 없음. DIFF-018 주석

**Checkpoint**: quickstart C10~C14·C19 통과(fetch 대체)

## Phase 16: 즉시 실행 API 및 확정된 상태 추적 (작업 순서 7, US8)

- [X] T059 [US8] `src/features/diagnostics-scheduler/hooks/useSchedulerMutations.ts` 확장 — `useRunScheduleNow()`: `mutationFn: (id) => runScheduleNow(id).then(mapRun)`, **`retry: 0` 명시(중복 실행 위험 — 자동 재시도 금지)**, `meta: mutationToast<SchedulerRun, string>({ success: (run) => run.status === 'Completed' ? '즉시 실행이 완료되었습니다.' : run.status === 'Failed' ? { status: 'issue', message: `즉시 실행이 실패로 끝났습니다. ${run.message ?? ''}`.trim() } : { status: 'neutral', message: `즉시 실행 결과: ${run.statusRaw}` }, failure: '즉시 실행 요청에 실패했습니다. 실행 여부는 실행 이력에서 확인해주세요.' })`(4xx message는 025가 우선 표시), onSuccess: invalidate `detail(id)`·`['schedules','runs',id]`·`['schedules','list']`. 결과 토스트는 이 응답 `run`만 사용(재조회·타인 실행으로 토스트 생성 금지, 재조회마다 반복 없음 — MutationCache 1회). "접수" 문구 없음(동기 완료). DIFF-016 주석
- [X] T060 [US8] `src/features/diagnostics-scheduler/components/SchedulerToolbar.tsx` 수정 — props `selectedScheduler: Scheduler | null`(hasSelection 대체)·`isRunning`·`isDeleting`·`isRefreshing`: 즉시 실행 `disabled = !selected || !selected.enabled || selected.status === 'Running' || isRunning || isDeleting` + `tooltip`(사용 중지: "사용 여부가 꺼진 스케줄은 즉시 실행할 수 없습니다" / Running: "실행 중입니다"), `isLoading={isRunning}`; 삭제 `disabled = !selected || isRunning || isDeleting`; **편집은 선택만 있으면 활성**(Clarify Q4); refresh `disabled={isRefreshing}`. Excel은 T062. DIFF-016·017 주석
- [X] T061 [US8] `src/pages/diagnostics/SchedulerPage.tsx`·`SchedulerDetailPage.tsx` 수정(즉시 실행 부분) — `useRunScheduleNow()`, 버튼 → `runNow.mutate(id)`(pending 중 재클릭 차단은 T060 disabled), 상세 페이지 버튼 3종도 동일 조건(`Button isLoading`, Running/사용 중지 비활성+툴팁, 편집 활성). 성공·실패 후 invalidate로 목록·상세·이력 일관 반영. DIFF-016·017 주석

**Checkpoint**: quickstart C15~C18 통과(fetch 대체 — 2초 지연 200 COMPLETED·FAILED·409·네트워크)

## Phase 17: 공통 토스트·pending·오류·draft 보호 (작업 순서 8)

- [X] T062 토스트·pending 점검(코드 정리) — 4 mutation의 `meta` 문구 대조(생성/수정/삭제 = `toastMessages`, 즉시 실행 = 3분류), `useValidateCron`은 meta 없음(인라인만), 컴포넌트·페이지 `showToast` 직접 호출 0건, 성공 시에만 닫기·이동, 요청 중 버튼 `isLoading`/`disabled`·다이얼로그 `return false`·취소 차단 확인. 저장 성공 후 재조회 실패는 Table/페이지 오류 표시(저장 실패 아님). 취소(Abort)·401 생략은 025 확인. DIFF-014·016·018 주석 위치 확정
- [X] T063 draft 보호·오류 상태 점검 — 생성/편집 실패(400·409·5xx·네트워크) 시 `SchedulerForm` 로컬 draft가 유지되는지(모달 아닌 페이지라 리마운트 없음), `cronPreviewError`가 필드 오류로 연결되는지, 목록·상세·이력·리소스 종류 Select의 loading/empty/search-empty/error/403/404 6상태 문구 대조(api-query-contract §6). DIFF-022·023 주석 위치 확정

## Phase 18: 지원되는 Excel 다운로드 (작업 순서 9)

- [X] T064 `src/features/diagnostics-scheduler/components/SchedulerToolbar.tsx`·`SchedulerHistoryToolbar.tsx` 수정 — Excel 버튼 `disabled` + 툴팁 "Excel 내보내기는 아직 지원되지 않습니다"(export API 없음 — no-op seam 함수 `handleExport*Excel` 삭제, 가짜 다운로드·클라이언트 CSV 금지). 접근성 `aria-label`·`aria-disabled` 유지. DIFF-008 주석(Clarify Q2). **미지원 상태이므로 이 태스크 완료 = 비활성 표시 완료**, 실제 다운로드는 API 제공 후 별도

## Phase 19: 차이 주석·문서 갱신 (작업 순서 10)

- [X] T065 fixture·repository 제거 — `src/features/diagnostics-scheduler/repository/schedulerRepository.ts`·`mocks/fixtureSchedulerRepository.ts` 삭제, `grep -rn "fixtureSchedulerRepository\|SchedulerRepository\|useSyncExternalStore\|manualRunResult\|RESOURCE_TYPE_OPTIONS" src` 0건 확인(DIFF-001). `plan.md` Phase 1 Project Structure의 repository·mocks 항목에 "[Phase 2 삭제]" 주석 1줄
- [X] T066 DIFF 주석 전수 확인 — `grep -rn "SCHEDULER-API-UI-DIFF" src`가 api-query-contract §8 매트릭스 위치를 모두 포함하고 형식 `<요구> ↔ <계약> → <처리·제한>`을 따르는지, 대응표에 없는 ID가 코드에 없는지 확인
- [X] T067 문서 갱신 — `api-ui-differences.md` "관련 코드 위치" 실제 경로 확정, `research.md` R-8a(이력 sort 필드)·R-8b(항목 실측)·R-8c(즉시 실행 소요)·R-8d(keyword 대상)·R-8e(디자인 대조)·R-9a~c 판정 기록, `spec.md` Phase 2 상태 "구현 완료"(C23 승인 대기 시 병기), `contracts/api-contract.md` §2에 T035 실측 추기, `checklists/requirements.md` 재평가

## Phase 20: 기능 검증·build·lint (작업 순서 11)

- [X] T068 `npm run lint` + `npm run build`(tsc -b) 오류 0건. `grep -rn "Math.random\|setTimeout\|useSyncExternalStore\|cron-parser\|xlsx" src/features/diagnostics-scheduler src/pages/diagnostics` 0건(quickstart C22)
- [X] T069 quickstart §C 조회·표시 검증(브라우저, 실서버 GET) — C1~C5(목록 요청 파라미터·정렬 필드·페이지·선택 해제·새로고침), C6(Excel 비활성), C7(이력 탭 요청·scheduleKey·현재 페이지 검색 표기), C8(fetch 대체: null→Pending, RUNNING 종료 "-", 'FOO'→Unknown — **Completed 변환 없음**), C9(상세 직접 진입·`999999`·`abc`·13항목·`이름 (email)`), C20(403·네트워크), C21(도움말 주석·Asia/Seoul·6필드). **스케줄 ID(`scheduleKey`)와 서버 ID(PK 라우트) 매핑**을 목록 행→상세 URL로 확인. 결과를 quickstart §C 실행 기록 표에 `[X]`/`[ ]` — 미검증은 `[ ]` 유지
- [X] T070 quickstart §C 폼·변경 검증(fetch 대체 — 실서버 변경 없음) — C10(리소스 종류 API 옵션 4종), C11(cron blur validate 미리보기·서버 400 필드 오류·클라이언트 6필드 오류 요청 0건·**Asia/Seoul 표기**), C12(스케줄 ID 형식·409 중복 draft 유지), C13(POST body 필드·명시 boolean·엔진 필드 없음·응답 id로 이동), C14(편집 GET 프리필·PUT scheduleId 없음·400 draft 유지·**자동 실행/사용 여부 값 보존**), C15(Running: 편집 활성·즉시 실행/삭제 비활성), C16(사용 중지 즉시 실행 비활성), C17(2초 지연 200 COMPLETED → pending 중 중복 클릭 요청 1건·완료 토스트 1회·재조회 후 토스트 반복 없음), C18(FAILED issue 토스트 / 409 요청 실패 / 네트워크·timeout 요청 실패+이력 확인 안내·**자동 재시도 요청 0건**), C19(삭제 문구·409 유지·200 정리·실행 취소 요청 0건). 결과 기록 — 미검증은 `[ ]` 유지
- [ ] T071 실서버 실제 변경 검증(C23) — **사용자 승인 후**, 지정된 테스트 스케줄(예 `test-017-<날짜>`, 사용 여부 ON·자동 실행 OFF)로 생성 → 편집 → 즉시 실행(동기 소요 시간 기록) → 삭제. 운영 스케줄은 실행·변경하지 않는다. 이력 행·`sort` 허용 필드·즉시 실행 응답을 api-contract §2·R-8a~c에 실측 추기. 미승인·미수행 시 `[ ]` 유지
- [X] T072 완료 보고 — 변경·신규·삭제 파일 목록, DIFF-001~024 반영 상태, R-8a~e·R-9a~c 판정, Clarify Q1~Q5 반영 확인, 미검증·미확정 항목(§F, T071)

---

## Dependencies & Execution Order (Phase 2)

- **Phase 10** T035(백엔드 접속 필요) → T036. T035가 계약 변경을 발견하면 T037 이전에 계약·DIFF 갱신
- **Phase 11** T037 ∥ T038 ∥ T039 → T040 → T041
- **Phase 12** T042(T041 후) → T043(T037·T038·T051 후, [P] 가능) → T044 — **`SchedulerPage.tsx` 공유 수정: T044·T058·T061은 순차**
- **Phase 13** T045(T042 후) → T046 ∥ T047 ∥ T049 ∥ T051 → T048(T045·T046·T047 후) → T050(T045·T046·T049 후). `SchedulerDetailPage.tsx` T050·T058·T061 순차
- **Phase 14** T052 ∥ T053 → T054(T053 후)
- **Phase 15** T055 ∥ T056 → T057(T054·T055·T056 후) → T058
- **Phase 16** T059 → T060 → T061 / **Phase 17~18** 구현 후 / **Phase 19** T065는 T044·T050·T057 후(마지막 참조 제거 뒤) / **Phase 20** 전부 후, T071은 승인 후

### Parallel Opportunities (Phase 2)

- Phase 11: T037 ∥ T038 ∥ T039 / Phase 13: T046 ∥ T047 ∥ T049 ∥ T051 / Phase 14: T052 ∥ T053 / Phase 15: T055 ∥ T056

## Implementation Strategy (Phase 2)

**MVP(API) = Phase 10~12 (T034~T044)**: 계약 재확인 + DTO·mapper·key + 서버 검색·정렬·페이지 목록. 이 시점에 실서버 목록 데모 가능.

**증분 순서**: 상세·패널·이력(T045~T051) → 리소스 종류·Cron 폼·도움말(T052~T054) → 생성·편집·삭제(T055~T058) → 즉시 실행(T059~T061) → 토스트·draft 점검(T062~T063) → Excel 비활성(T064) → fixture 삭제·주석·문서(T065~T067) → 검증(T068~T072).

## Notes (Phase 2)

- 다른 feature 수정 없음 — constitution V. 011 코드는 참조만(복제하지 않고 동형 구현)
- 백엔드에 스케줄이 없으면 T035 실측·T069 일부(행 표시)는 fetch 대체로 보완하되 실측 항목은 `[ ]` 유지. T071 없이 구현을 마치면 완료 보고에 "실서버 변경 미검증" 명시
- Phase 1 `useSyncExternalStore` 기반 즉시 반영(SC-003)은 Query invalidate 기반으로 대체된다 — 목록·하단 패널·상세가 같은 key를 공유하므로 일관성은 유지

## Phase 2 실행 기록 (2026-09-14, /speckit-implement)

- T035: `/v3/api-docs` 재조회 — api-contract §0·§1과 동일, `ScheduleRequest.required` 3필드 유지. 서버 스케줄 0건이라 R-8a(이력 sort 허용 필드)·R-8b(항목 실측)는 미측정 → research R-8 판정표에 이월 기록(코드는 응답 필드명으로 요청, 400 시 정렬 비활성 처리는 실측 후 반영).
- T046: 이력 정렬은 `RUN_SORT_FIELDS`(scheduleKey·startedAt·finishedAt·status·message)로 요청하도록 구현. 허용 여부 미실측(R-8a).
- T048: 하단 패널·상세 페이지가 공유하는 `components/SchedulerHistorySection.tsx`를 신설해 툴바·표·runs query 상태를 묶었다(계획의 "훅 직접 사용" 결정 그대로, 중복 제거 목적).
- T054: 실행 주기 blur는 클라이언트 6필드 규칙을 통과한 식만 서버 검증한다(필드 수 오류는 요청 0건).
- T058: `confirmButtonText`는 '삭제' 고정(설치본 AlertDialog는 `return false`로 유지). 삭제 성공 시 상세 페이지의 활성 detail·runs 관찰자가 즉시 404 재조회하지 않도록 `removeQueries(type:'inactive')`로 조정.
- T059: 네트워크 오류(ApiError 0)는 025 공통 `toUserErrorMessage`가 "서버에 연결할 수 없습니다…"를 우선 표시(failure 고정 문구보다 우선) — 공통 정책을 따름.
- T069/T070: 결과는 quickstart §C 실행 기록 표 참조. C20 네트워크 오류 문구는 브라우저 검증 환경(MCP 탭 `visibilityState=hidden`)에서 TanStack 재시도가 일시정지되어 최종 오류 상태를 관찰하지 못함 → 미검증. 나머지 C1~C22 통과.
- T071: 미수행(사용자 승인 대기) — 실서버 생성·편집·즉시 실행·삭제 미검증.
