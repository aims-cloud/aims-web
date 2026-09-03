# Tasks: 리소스 사용률 UI

**Input**: Design documents from `/specs/013-resource-usage/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: 명세에 테스트 요청 없음 — 검증은 quickstart.md 브라우저 절차 + lint/build 게이트.

**Organization**: User Story(US1~US8)별 구현·검증. 조사(Figma 4노드·차트 활성 탐색·설치본 타입)는 plan 단계 완료(research R-1~R-9, 차트 활성 부재 확정) — 구현 시 각 task에서 해당 R 항목을 재확인한다. **Table/Tabs/Progress/Select/DateField/SearchInput을 직접 구현하는 task 없음**(전부 innogrid-ui 검증 API 사용). 가상서버 탭 필터는 Figma 기준 6종(R-1e 충돌 기록 — 사용자 확인 대상).

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Excel asset 복사(`src/features/log-management/assets/excel.svg` → `src/features/resource-usage/assets/excel.svg`, feature 간 import 금지) + plan에서 다운로드한 `assets/resource-vmware.svg`(소프트웨어 아이콘, R-1c) 존재 확인

## Phase 2: Foundational (모든 US의 전제)

- [X] T002 [P] 타입 정의(data-model.md) — ResourceUsageKind/UsageMetric(+metricPercent·metricSortValue: total 0 안전, null→-1), ResourceUsageItem(파드 disk/gpu null), PeriodUsageItem in `src/features/resource-usage/types/resourceUsage.ts`
- [X] T003 탭별 목록 fixture — kind별 12~15건(VMWARE/OPENSTACK 혼합, 9%<10% 정렬 검증 값, gpuMax null 행, total 0 행, 파드 disk/gpu null, observedDate 분포), 결정적 생성(난수 금지) in `src/features/resource-usage/mocks/resourceUsages.ts` (depends on T002)
- [X] T004 기간별 fixture — 일부 리소스만 기간 행 5~10개(2025-07-01~ 연속 일자), 기간 데이터 없는 리소스 포함(빈 상태 검증용) in `src/features/resource-usage/mocks/periodUsages.ts` (depends on T002)
- [X] T005 [P] repository — `ResourceUsageRepository`(listUsages(kind)/listPeriodUsages(resourceId), 동기·읽기 전용, contracts C-1) in `src/features/resource-usage/repository/resourceUsageRepository.ts` + fixture 구현 in `src/features/resource-usage/repository/fixtureResourceUsageRepository.ts` (depends on T003, T004)
- [X] T006 [P] 필터 모델 — ResourceUsageFilter, matchesUsageFilter(AND·'all'/null 통과·이름 대소문자 무시 부분 일치·observedDate 일치), 옵션 파생(resource/zone/tag = fixture 유니크+'전체', dateSetting = '전체' 1개 — R-5) in `src/features/resource-usage/model/resourceUsageFilters.ts` (depends on T003)
- [X] T007 [P] presentation — kind 라벨(탭명·이름 컬럼 라벨), "-" 표시, formatUsageText(`${used} / ${total}`) in `src/features/resource-usage/model/resourceUsagePresentation.ts` (depends on T002)
- [X] T008 라우트 등록 + 페이지 스켈레톤 — `src/app/router.tsx` pageElements/pageHandles에 `/report/resource-usage`(breadcrumb ['CMP','보고서','리소스 사용률']) 추가, `src/pages/ResourceUsagePage.tsx` 빈 골격 생성(contracts C-4)

**Checkpoint**: `/report/resource-usage` 빈 페이지 + LNB 활성, build 통과

## Phase 3: US1 — 리소스 사용률 탭 조회 (P1) 🎯 MVP 골격

**Goal**: 탭_large 3탭 + `?tab=` 동기화 + 탭 전환 초기화 골격 (Figma 공통)

**Independent Test**: quickstart US1 — 기본 node 탭, 전환 시 URL 갱신, 무효 tab 교정, `key={kind}` 재마운트 초기화

- [X] T009 [US1] ResourceUsagePage 탭 골격 — Tabs type 'secondary'(탭_large, labels 3종), useSearchParams `tab` 읽기/쓰기(무효→'node' replace 교정), 탭 콘텐츠 영역 `key={kind}` 재마운트(선택·필터·정렬·페이지 일괄 초기화 — contracts C-2) in `src/pages/ResourceUsagePage.tsx` (depends on T007, T008)
- [X] T010 [US1] 브라우저 검증(quickstart US1 — 직접 URL 진입·무효 값 교정 포함)

## Phase 4: US2 — 탭별 사용률 목록 (P1)

**Goal**: 공통 Table + kind별 column factory (Figma 10:99826/15:185557/15:187100)

**Independent Test**: quickstart US2 — 노드/가상서버 12컬럼·가로 스크롤, 파드 8컬럼(Disk/GPU 없음), 건수 fixture 파생

- [X] T011 [P] [US2] ResourceTypeCell(아이콘 24px 컨테이너+16px svg+텍스트 — assets/resource-vmware.svg) in `src/features/resource-usage/components/ResourceTypeCell.tsx` (depends on T001)
- [X] T012 [P] [US2] UsageMetricCell — 위 행 `used / total`(gray-300)·`pct%`(gray-600) justify-between + innogrid Progress(value=pct, color '#0066ff', customSize height 4·width '100%'), null→"-"(R-1c·R-4) in `src/features/resource-usage/components/UsageMetricCell.tsx` (depends on T002)
- [X] T013 [US2] column factory — usageListColumns(kind)·periodUsageColumns(kind): 공통(리소스 종류/이름 kind 라벨) + kind별 지표 집합(파드 CPU/Memory만 — FR-006), 사용률 컬럼 accessorFn=metricSortValue(수치 정렬)·cell=UsageMetricCell in `src/features/resource-usage/model/resourceUsageColumns.ts` (depends on T011, T012)
- [X] T014 [US2] ResourceUsageTable — 공통 상단 표(내부 useTableSort/useTablePagination·useClientPagination·rowHeight 52·단일 선택 rowSelection props·pageResetKey effect·빈 상태 2문구·가로 스크롤은 Table 내장) in `src/features/resource-usage/components/ResourceUsageTable.tsx` (depends on T013)
- [X] T015 [US2] 페이지 배선 — 단일 주입 지점 상수 + listUsages(kind) + 고정 높이 grid 래퍼 + 탭별 렌더, 브라우저 검증(quickstart US2 — 파드 컬럼 부재·건수 확인) in `src/pages/ResourceUsagePage.tsx` (depends on T009, T014, T005)

## Phase 5: US3 — 사용률 셀 표현 (P1)

**Goal**: 3요소 병행·"-"·total 0 안전 (FR-007)

**Independent Test**: quickstart US3

- [X] T016 [US3] 셀 표현 검증·보정 — 값 셀 3요소(숫자 병기), gpuMax null 행 "-", total 0 행 0% 무오류, Figma 셀(16:189445) 대조 in `src/features/resource-usage/components/UsageMetricCell.tsx`

**Checkpoint**: 목록 MVP(탭+목록+셀) 데모 가능

## Phase 6: US4 — Row 선택과 기간별 사용률 (P1)

**Goal**: 단일 선택 → 하단 패널(기간별 기본) + 독립 상태 (Figma 16:189401)

**Independent Test**: quickstart US4 — 선택 강조·재클릭 유지·교체·빈 상태·상하단 독립·파드 지표 축소

- [X] T017 [P] [US4] PeriodUsageTable — listPeriodUsages(resourceId)+periodUsageColumns(kind), 자체 useTableSort/useTablePagination(상단과 독립 — FR-011), rowHeight 52, 빈 상태 '기간별 사용률 데이터가 없습니다.' in `src/features/resource-usage/components/PeriodUsageTable.tsx` (depends on T013, T005)
- [X] T018 [US4] ResourceUsageDetailPanel — Tabs type 'primary'(탭_small ['기간별','차트'], 기본 기간별) + 우측 버튼 슬롯 + 기간별 표/차트 영역 전환 in `src/features/resource-usage/components/ResourceUsageDetailPanel.tsx` (depends on T017)
- [X] T019 [US4] 페이지 선택 배선 — useTableSelection 단일 선택(재클릭 유지 — Clarifications), 선택 행 파생(filtered 기준), 하단 패널 조건 렌더·선택 변경 시 detailKey 재마운트(하단 상태 초기화), 브라우저 검증(quickstart US4) in `src/pages/ResourceUsagePage.tsx` (depends on T015, T018)

**Checkpoint**: P1 전체(US1~US4) 완성

## Phase 7: US5 — 필터링 (P2)

**Goal**: kind별 필터 툴바 + AND 결합 + 선택 해제 (R-1b·R-5)

**Independent Test**: quickstart US5 — AND 축소·대소문자 무시·1페이지 복귀·선택 해제·0건 문구

- [X] T020 [US5] ResourceUsageToolbar — kind별 필터 구성(node: 리소스·배포영역·날짜설정·날짜·검색 / virtual-server: 리소스·배포영역·태그·날짜설정·날짜·검색(Figma 6종 — R-1e) / pod: 배포영역·날짜설정·날짜·검색), Select label+'전체' 옵션·DateField 단일(type 'date', isRange 미사용)·구분선·SearchInput, 우측 버튼 슬롯 in `src/features/resource-usage/components/ResourceUsageToolbar.tsx` (depends on T006)
- [X] T021 [US5] 페이지 필터 배선 — filter state+applyFilter(pageResetKey++), matchesUsageFilter 사전 필터, **선택 Row가 filtered에서 제외되면 selection·하단 패널 해제**(FR-015), 브라우저 검증(quickstart US5) in `src/pages/ResourceUsagePage.tsx` (depends on T019, T020)

## Phase 8: US6 — 정렬·페이지네이션 (P2)

**Goal**: 수치 정렬·fixture 파생 페이징 (FR-016~017)

**Independent Test**: quickstart US6

- [X] T022 [US6] 정렬·페이징 검증·보정 — CPU(최대) 정렬이 9%<10% 수치 순인지, 이름 정렬, 페이지 이동·크기 변경, 건수=fixture 길이(326 아님) 확인 in `src/features/resource-usage/components/ResourceUsageTable.tsx`

## Phase 9: US7 — 차트 탭 (P3)

**Goal**: placeholder 빈 상태 (차트 활성 디자인 부재 확정 — R-6)

**Independent Test**: quickstart US7

- [X] T023 [US7] ResourceUsageChartPanel — 명시적 준비/빈 상태(문서+ⓘ 스타일 빈 상태 + '차트 데이터가 준비되지 않았습니다.'), DetailPanel 차트 탭에 배선(임의 차트·시계열 발명 금지), 브라우저 검증(quickstart US7) in `src/features/resource-usage/components/ResourceUsageChartPanel.tsx`·`ResourceUsageDetailPanel.tsx` (depends on T018)

## Phase 10: US8 — Excel·새로고침 (P3)

**Goal**: 상·하단 버튼 + 영역별 초기화 (FR-019~020)

**Independent Test**: quickstart US8

- [X] T024 [US8] 상단 Excel(asset 버튼, aria-label '목록 Excel 내보내기', no-op named seam)·refresh(IconButton — 필터·정렬·페이지·선택 초기화: toolbarKey/tableKey 재마운트+setRowSelection({})) 배선 in `src/features/resource-usage/components/ResourceUsageToolbar.tsx`·`src/pages/ResourceUsagePage.tsx` (depends on T021)
- [X] T025 [US8] 하단 Excel(aria-label '기간별 Excel 내보내기')·refresh(하단 표 정렬·페이지만 초기화 — detailKey 재마운트, 상단 불변) 배선 + 브라우저 검증(quickstart US8) in `src/features/resource-usage/components/ResourceUsageDetailPanel.tsx` (depends on T019)

## Phase 11: Polish & Cross-Cutting

- [X] T026 접근성 검증 — 키보드 Row 선택(Table 내장), Excel/refresh accessible name, 사용률 숫자 병기(FR-007), Tab 이동, 필요 시 보정
- [X] T027 `npm run lint`·`npm run build` 통과, 콘솔 오류 0·관련 네트워크 요청 0
- [X] T028 Figma 4화면(10:99826/15:185557/15:187100/16:189401) 최종 시각 대조·보정 + research.md 최종 판정 기입(가상서버 필터 6종 채택 결과 포함)

## Dependencies & Execution Order

- Phase 1 → Phase 2 → US1 → US2 → US3(US2 셀 의존) → US4 → US5(US4 배선 의존) → US6 → US7(US4 패널 의존) → US8(US5·US4 의존) → Polish
- Phase 2 병렬: T002 → T003∥T004 → T005, T006∥T007 병렬, T008 독립.
- US2 병렬: T011∥T012 → T013 → T014 → T015.

## Parallel Example: Phase 2

```text
T002 types → T003 usages ∥ T004 periods → T005 repository ∥ T006 filters ∥ T007 presentation ∥ T008 route
```

## Implementation Strategy

MVP = Phase 1~5(탭+목록+셀). 이후 US4 선택·하단으로 P1 완성 → 필터/정렬(P2) → 차트 placeholder·Excel/새로고침(P3) → Polish. 각 Checkpoint에서 quickstart 해당 절 수행, phase 완료 시 build 확인.
