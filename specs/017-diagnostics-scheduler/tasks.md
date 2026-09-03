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
