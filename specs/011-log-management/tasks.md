# Tasks: 관측 로그 관리 UI

**Input**: Design documents from `/specs/011-log-management/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: 명세에 테스트 요청 없음 — 검증은 quickstart.md 브라우저 절차 + lint/build 게이트.

**Organization**: User Story(US1~US6)별 독립 구현·검증.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Excel 원본 asset 복사 — `src/features/alarm/assets/excel.svg` → `src/features/log-management/assets/excel.svg` (research R-5, feature 간 import 금지)

## Phase 2: Foundational (모든 US의 전제)

- [X] T002 [P] LogEntry·LogResult 타입 정의(data-model.md) in `src/features/log-management/types/log.ts`
- [X] T003 fixture 26건 작성(결과 3종·null 필드·생성 일시 2026-02~03 분포·대소문자 혼합 — Figma 표본 텍스트 재사용, 전체 건수는 배열 길이로만 노출) in `src/features/log-management/mocks/logs.ts` (depends on T002)
- [X] T004 [P] repository 경계 — `LogRepository` 인터페이스(listLogs/getLogById, 동기) in `src/features/log-management/repository/logRepository.ts` + fixture 구현 in `src/features/log-management/repository/fixtureLogRepository.ts` (depends on T002, T003)
- [X] T005 [P] 필터 모델(isValidRange·matchesLogFilter — 기간 양 끝 포함·검색 5필드 부분 일치 대소문자 무시·AND, 접속 IP 제외) in `src/features/log-management/model/logFilters.ts` (depends on T002)
- [X] T006 [P] 표현 모델(LOG_RESULT_LABELS/COLORS·displayValue·formatUser) in `src/features/log-management/model/logPresentation.ts` (depends on T002)
- [X] T007 shared KeyValueTable 단일 쌍 행 전체 폭 개선 — grep 결과 009에 홀수 사용처 존재해 필러 제거 대신 opt-in `fullWidthLastRow` prop(기본 false, 기존 렌더 보존)으로 조정(research R-4 최종 판정) in `src/shared/components/KeyValueTable.tsx`
- [X] T008 라우트 2종 + 페이지 스켈레톤 — `src/app/router.tsx`에 `/observability/log`(pageElements/pageHandles)·children `observability/log/:logId` 추가(contracts C-3), `src/pages/LogManagementPage.tsx`·`src/pages/LogManagementDetailPage.tsx` 빈 골격 생성

**Checkpoint**: `/observability/log` 진입 시 빈 페이지 렌더, build 통과

## Phase 3: US1 — 로그 목록 조회 (P1) 🎯 MVP

**Goal**: 8컬럼 정렬·페이징 목록 (Figma 10:37545)

**Independent Test**: quickstart US1 — 26건·"-"·Badge 3종·정렬·페이징

- [X] T009 [P] [US1] 결과 Badge(LogResultBadge — union 매핑, 텍스트 포함) in `src/features/log-management/components/LogResultBadge.tsx`
- [X] T010 [US1] 로그 테이블(8컬럼 전 정렬·useClientPagination·단일 선택 rowSelection·빈 상태 분기·기간 무효 시 isError/errorMessage props, 고정 높이 grid 래퍼는 페이지가 제공) in `src/features/log-management/components/LogTable.tsx` (depends on T009)
- [X] T011 [US1] LogManagementPage 목록 배선(fixtureLogRepository.listLogs + 사전 필터 자리 + 테이블) in `src/pages/LogManagementPage.tsx` (depends on T010)
- [X] T012 [US1] 브라우저 검증(quickstart US1) + Figma 10:37545 대조·보정

**Checkpoint**: 목록 조회 단독 데모 가능 (MVP)

## Phase 4: US2 — 로그 상세 조회 (P1)

**Goal**: 하단 패널 + 상세 페이지 (Figma 10:37545 하단·10:40760)

**Independent Test**: quickstart US2 — 행 선택 패널·상세 이동·URL 직접 접근·Not Found

- [X] T013 [P] [US2] KV 구성(LogDetailTable — 화면/사용자(formatUser), 접속 IP/작업, 내용/결과 Badge, 생성/완료 일시, 설명 단일 전체 폭 행 — shared KeyValueTable 사용) in `src/features/log-management/components/LogDetailTable.tsx`
- [X] T014 [US2] 하단 패널(Tabs 'primary' ['상세'] + 절대 배치 tertiary "상세 보기" → navigate) in `src/features/log-management/components/LogBottomPanel.tsx` (depends on T013)
- [X] T015 [US2] 상세 페이지("상세 정보" 카드 — 010 ContentCard 패턴 + LogDetailTable, getLogById null → Not Found 안내) in `src/pages/LogManagementDetailPage.tsx` (depends on T013)
- [X] T016 [US2] LogManagementPage에 행 선택→하단 패널 배선 후 브라우저 검증(quickstart US2 — URL 직접 접근·LNB 활성 유지·Not Found 포함) in `src/pages/LogManagementPage.tsx` (depends on T014, T015)

**Checkpoint**: P1 완성

## Phase 5: US3 — 기간 필터 (P2)

**Goal**: DateField 범위 필터 + 무효 기간 오류 상태

**Independent Test**: quickstart US3

- [X] T017 [US3] 툴바 골격 + 기간 필터(DateField isRange·무효 시 필드 오류 문구 — 설치본 DateField 오류 prop 확인 R-8 확정) in `src/features/log-management/components/LogToolbar.tsx`
- [X] T018 [US3] LogManagementPage 배선 — matchesLogFilter 기간 적용·무효 시 Table 오류 상태·필터 변경 시 pageIndex 0(FR-014), 브라우저 검증(quickstart US3) in `src/pages/LogManagementPage.tsx` (depends on T017)

## Phase 6: US4 — 검색 필터 (P2)

**Goal**: 5필드 부분 일치 검색, 기간과 AND

**Independent Test**: quickstart US4

- [X] T019 [US4] LogToolbar에 SearchInput 추가(onSearch 확정) + 페이지 배선(AND 결합·초기화 시 1페이지·검색 결과 없음 문구 분기), 브라우저 검증(quickstart US4 — 접속 IP 미매칭 포함) in `src/features/log-management/components/LogToolbar.tsx`·`src/pages/LogManagementPage.tsx`

## Phase 7: US5 — 새로고침 초기화 (P2)

**Goal**: 필터·정렬·페이지·선택 초기화

**Independent Test**: quickstart US5

- [X] T020 [US5] refresh IconButton + toolbarKey 재마운트 + 정렬·페이지·선택 초기화 배선, 브라우저 검증(quickstart US5) in `src/features/log-management/components/LogToolbar.tsx`·`src/pages/LogManagementPage.tsx`

## Phase 8: US6 — Excel 버튼 (P3)

**Goal**: 시각 표시 + accessible name (Clarifications)

**Independent Test**: quickstart US6

- [X] T021 [US6] Excel asset 버튼(aria-label "Excel 내보내기", 동작 없음) 툴바 우측 배치, 브라우저 검증(quickstart US6) in `src/features/log-management/components/LogToolbar.tsx`

## Phase 9: Polish & Cross-Cutting

- [X] T022 접근성 검증(FR-018·019 — Tab 이동으로 필터·행 선택·페이지네이션·상세 보기 조작, 아이콘 accessible name) 및 보정
- [X] T023 `npm run lint`·`npm run build` 통과, 콘솔 오류 0·네트워크 요청 0 확인
- [X] T024 목록·상세 Figma(10:37545·10:40760) 최종 대조·보정, research.md 최종 판정 2건(R-4 홀수 사용처·R-8 DateField 오류 prop) 기입

## Dependencies & Execution Order

- Phase 1 → Phase 2 → US1 → US2(US1 테이블·페이지 의존) → US3 → US4(US3 툴바 의존) → US5 → US6 → Polish
- Phase 2 내 병렬: T002 완료 후 T004∥T005∥T006, T007∥T008 독립.

## Parallel Example: Phase 2

```text
T002 types → (T003 fixtures) → T004 repository ∥ T005 filters ∥ T006 presentation ∥ T007 KeyValueTable ∥ T008 routes
```

## Implementation Strategy

MVP = Phase 1~3(US1 목록). 이후 US2로 P1 완성 → 필터 3종(US3~US5) → Excel(US6) → Polish. 각 Checkpoint에서 quickstart 해당 절 수행.
