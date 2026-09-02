# Tasks: 통합 보고서 UI

**Input**: Design documents from `/specs/012-integrated-report/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: 명세에 테스트 요청 없음 — 검증은 quickstart.md 브라우저 절차 + lint/build 게이트.

**Organization**: User Story(US1~US6)별 독립 구현·검증. 조사(Figma 하위 노드·설치본 타입)는 plan 단계에서 완료(research.md R-1·R-2) — 구현 시 각 task에서 해당 R 항목을 재확인하고 미검증 API를 추측하지 않는다. INNOGRID UI로 해결되는 요소를 직접 구현하는 task 없음(직접 구현은 Complexity Tracking 2건 — 문서 semantic table·카드 레이아웃 — 만).

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Figma 원본 asset export — 상세(10:95554) 헤더의 프린트·Excel 아이콘(32px)을 `src/features/integrated-report/assets/pdf.svg`·`excel.svg`로 저장(research R-8, feature 간 import 금지 — 011 excel.svg 재사용 불가)

## Phase 2: Foundational (모든 US의 전제)

- [X] T002 [P] 타입 정의(data-model.md) — ReportKind/ReportFrequency/ReportResourceType union, IntegratedReport, ReportDraft, ReportUsageRow/ReportKeyValue/ReportDailyUsageGroup/ReportChartGroup, ReportTargetNode in `src/features/integrated-report/types/report.ts`
- [X] T003 [P] 대상 트리 fixture(Openstack-GPU/Openstack-B팜(cm-nfs·cm-web)/Openstack_LB/vcenter-43/vcenter-90 + leaf 보강) in `src/features/integrated-report/mocks/reportTargets.ts` (depends on T002)
- [X] T004 초기 보고서 fixture 5건 — 첫 건은 상세 표본(기간 2025-07-01~31·superadmin·개요/자원현황 4행·serverInfo []·일별 11행+평균·차트 2×2 3계열) 정합, 건수는 배열 길이로만 노출 in `src/features/integrated-report/mocks/reports.ts` (depends on T002)
- [X] T005 [P] repository 인터페이스(listReports/getReportById/createReport/updateReport/removeReport/subscribe — 동기+구독, contracts C-1) in `src/features/integrated-report/repository/reportRepository.ts` (depends on T002)
- [X] T006 fixture repository 구현 — module-scope 상태+스냅샷 캐시(useSyncExternalStore 안정 참조)+listener 집합, createReport는 결정적 본문 템플릿 생성(includeCharts=false→차트 []), updateReport는 메타만 갱신·본문 유지(research R-9) in `src/features/integrated-report/repository/fixtureReportRepository.ts` (depends on T004, T005)
- [X] T007 [P] 폼 검증 순수 함수 — validateDraft(7필드 필수+targetIds≥1+시작≤종료, Figma에 없는 형식 규칙 금지, research R-10) + 제목 검색 matcher(부분 일치·대소문자 무시) in `src/features/integrated-report/model/reportValidation.ts` (depends on T002)
- [X] T008 [P] presentation model — KIND/FREQUENCY/RESOURCE_TYPE 라벨 맵, formatReportTypeLine(`[월간] 서버 보고서`), 기간 표시, draftFromReport(edit 프리필) in `src/features/integrated-report/model/reportPresentation.ts` (depends on T002)
- [X] T009 라우트 4종 + 페이지 스켈레톤 — `src/app/router.tsx`에 `/report/integrated`(pageElements/pageHandles, breadcrumb ['CMP','보고서','통합 보고서'])·children `new`(선언 순서: :reportId보다 먼저)·`:reportId`·`:reportId/edit` 추가(contracts C-3), `src/pages/IntegratedReportPage.tsx`·`src/pages/IntegratedReportFormPage.tsx` 빈 골격 생성

**Checkpoint**: `/report/integrated` 진입 시 빈 페이지 렌더 + LNB '통합 보고서' 활성, build 통과

## Phase 3: US1 — 보고서 목록 조회 (P1) 🎯 MVP

**Goal**: 좌측 카드 목록 + 제목 검색 + 빈 상태 + 독립 스크롤 (Figma 10:105049)

**Independent Test**: quickstart US1 — 카드 5건·유형 표기·검색·빈 상태 문구 구분·좌측만 스크롤

- [X] T010 [US1] ReportCard — 340px 카드(헤더 42px bg gray+제목+⋮ 슬롯, 본문 라벨/값 3행), 선택 시 파란 테두리+aria-current, role="button"+tabIndex+Enter/Space(research R-12), menu 슬롯은 children/prop으로 받아 US4에서 주입 in `src/features/integrated-report/components/ReportCard.tsx` (depends on T008)
- [X] T011 [US1] ReportListPanel — '보고서 목록' 헤더 + SearchInput(placeholder '보고서 검색', 제목 필터) + 카드 목록(overflow-y-auto 독립 스크롤) + 빈 상태 분기('보고서가 없습니다.'/'검색 결과가 없습니다.') in `src/features/integrated-report/components/ReportListPanel.tsx` (depends on T010)
- [X] T012 [US1] IntegratedReportPage 배선 — useSyncExternalStore(reportRepository) 구독+단일 주입 지점 상수, 상단 '보고서 생성' Button(primary)→/report/integrated/new, 좌 380px/우 flex 레이아웃, 카드 클릭→navigate(:reportId) in `src/pages/IntegratedReportPage.tsx` (depends on T011)
- [X] T013 [US1] 브라우저 검증(quickstart US1) + Figma 10:105049 좌측 패널 대조·보정

**Checkpoint**: 목록 조회 단독 데모 가능 (MVP)

## Phase 4: US2 — 보고서 상세 미리보기 (P1)

**Goal**: 우측 문서형 미리보기 + URL 직접 접근 + 섹션별 빈 상태 (Figma 10:95554)

**Independent Test**: quickstart US2 — 빈 상태 문구·카드 선택→문서 렌더·URL 직접 접근·미존재 reportId 오류 상태·독립 스크롤

- [X] T014 [P] [US2] ReportEmptyState — 필드_상태(문서+ⓘ 아이콘+문구 prop, 13px gray-300) 공용 컴포넌트 in `src/features/integrated-report/components/ReportEmptyState.tsx`
- [X] T015 [P] [US2] ReportHeader — 제목 36px SemiBold 파랑 + 메타 3칸(조회기간/작성자/생성일자, border rounded-6) in `src/features/integrated-report/components/ReportHeader.tsx` (depends on T008)
- [X] T016 [P] [US2] ReportOverviewSection — semantic 4열 표(구분/전체/사용량/사용률, 헤더 bg·셀 42px — research R-6) 01/03 공용(섹션 제목 prop), 데이터 없으면 빈 상태 in `src/features/integrated-report/components/ReportOverviewSection.tsx` (depends on T014)
- [X] T017 [P] [US2] ReportServerInfoSection — 02 서버정보(초기 fixture 항상 빈 배열 → '서버 정보가 없습니다.' 빈 상태, research R-7) in `src/features/integrated-report/components/ReportServerInfoSection.tsx` (depends on T014)
- [X] T018 [P] [US2] ReportDailyUsageSection — 대상별 카드(헤더 44px=대상명) + semantic 7열 표 + '평균' 요약 행 파란 하이라이트(정렬 아이콘·기능 없음 — R-6) in `src/features/integrated-report/components/ReportDailyUsageSection.tsx` (depends on T014)
- [X] T019 [US2] ReportChartCard(LineChart @innogrid/ui/charts — SeriesChart 선례: valueConfig name/color CHART_COLORS.light/showSymbol false, valueDomain [0,100], 하단 범례) + ReportResourceChartsSection(대상별 카드+2열 그리드, includeCharts=false→빈 상태) in `src/features/integrated-report/components/ReportChartCard.tsx`·`ReportResourceChartsSection.tsx` (depends on T014)
- [X] T020 [US2] ReportPreview — '보고서' 헤더+PDF/Excel asset 버튼(aria-label, no-op named callback seam — FR-017, 선택 시에만 표시) + 상태 분기(미선택 빈 상태/미존재 오류 상태/문서: 회색 배경+흰 종이 960px+섹션 5개, overflow-y-auto) in `src/features/integrated-report/components/ReportPreview.tsx` (depends on T015~T019, T001)
- [X] T021 [US2] IntegratedReportPage에 :reportId 배선(useParams→getReportById, 활성 카드 표시) 후 브라우저 검증(quickstart US2 — URL 직접 접근·미존재 ID·LNB 활성 유지 포함) in `src/pages/IntegratedReportPage.tsx` (depends on T020)

**Checkpoint**: 목록+미리보기 P1 핵심 완성

## Phase 5: US3 — 통합 보고서 생성 (P1)

**Goal**: /report/integrated/new 폼 + 검증 + fixture 추가 + 상세 이동 (Figma 10:97196)

**Independent Test**: quickstart US3 — 빈 제출 차단·7필드 오류 문구·생성→카드 추가+상세 이동·미포함 시 차트 빈 상태·새로고침 초기화

- [X] T022 [P] [US3] ReportTargetSelector — innogrid Tree(checkable, createTreeAdapter({id,label:'name',children}), controlled checked=targetIds, onChangeChecked에서 leaf만 저장, customSize 560×373, 대상 없음 빈 상태) in `src/features/integrated-report/components/ReportTargetSelector.tsx` (depends on T003)
- [X] T023 [US3] ReportForm — 종류 Select/주기 RadioGroupButton(vertical, 초기 미선택)/기간 DateField(isRange)/제목 Input/유형 Select/대상 ReportTargetSelector/차트 RadioGroupButton + showErrors 검증 UX(제출 시도 후 필드별 red-500 문구, 010 마법사 패턴) + 푸터(취소 secondary/제출 primary, border-t), mode: 'create'|'edit' prop in `src/features/integrated-report/components/ReportForm.tsx` (depends on T007, T008, T022)
- [X] T024 [US3] IntegratedReportFormPage create 모드 배선 — validateDraft 통과 시 createReport→navigate(`/report/integrated/:id`), 취소→목록, 브라우저 검증(quickstart US3 — Figma 10:97196 대조 포함) in `src/pages/IntegratedReportFormPage.tsx` (depends on T023)

**Checkpoint**: P1 전체(US1~US3) 완성

## Phase 6: US4 — 보고서 수정 (P2)

**Goal**: 카드 ⋮ 메뉴 → edit 모드 폼(프리필) → 메타만 갱신

**Independent Test**: quickstart US4 — 프리필 확인·제목 변경 저장→카드/문서 즉시 갱신·본문 유지

- [X] T025 [US4] ReportCardMenu — DropdownMenu(trigger: ⋮ 버튼 aria-label '보고서 메뉴', menus: 수정/삭제(color negative), 카드 클릭과 이벤트 분리 stopPropagation) ※ Figma는 복제/삭제이나 사용자 요청 우선(research R-4) — 수정→navigate(`:reportId/edit`), 삭제 onSelect는 콜백 prop(US5 배선) in `src/features/integrated-report/components/ReportCardMenu.tsx` + ReportCard/ListPanel에 주입 (depends on T012)
- [X] T026 [US4] FormPage edit 모드 — `:reportId/edit`에서 getReportById→draftFromReport 프리필(미존재 시 안내+목록 복귀), 저장 시 updateReport(메타만)→navigate(`:reportId`), 제출 버튼/타이틀 '수정'/'통합 보고서 수정', 브라우저 검증(quickstart US4) in `src/pages/IntegratedReportFormPage.tsx` (depends on T023, T025)

## Phase 7: US5 — 보고서 삭제 (P2)

**Goal**: AlertDialog 확인 후 fixture 제거, 선택 중이면 빈 상태 전환

**Independent Test**: quickstart US5 — 즉시 삭제 안 됨·취소 무변화·확정 시 제거·선택 삭제→/report/integrated+빈 상태·전체 삭제 시 목록 빈 상태

- [X] T027 [US5] ReportDeleteDialog(AlertDialog type 'error', title·본문에 보고서 제목, 확인 '삭제'/취소) in `src/features/integrated-report/components/ReportDeleteDialog.tsx` + IntegratedReportPage 배선(메뉴 삭제→다이얼로그 open state, 확정 시 removeReport+선택 중이면 navigate('/report/integrated')), 브라우저 검증(quickstart US5) (depends on T025)

## Phase 8: US6 — 내보내기 (P2)

**Goal**: PDF/Excel 버튼 시각+seam 검증 (T020에서 렌더 완료)

**Independent Test**: quickstart US6 — accessible name·클릭 시 오류/네트워크 0

- [X] T028 [US6] PDF/Excel 버튼 검증·보정 — aria-label('PDF 내보내기'/'Excel 내보내기')·named no-op callback seam·클릭 오류 0·아이콘 Figma 원본 확인, 브라우저 검증(quickstart US6) in `src/features/integrated-report/components/ReportPreview.tsx` (depends on T020)

## Phase 9: Polish & Cross-Cutting

- [X] T029 접근성 검증(FR-018~020) — Tab 순서(생성→검색→카드→⋮→PDF/Excel), 카드 Enter/Space 선택, Tree 키보드 체크, 오류 색+텍스트, 필요 시 보정
- [X] T030 `npm run lint`·`npm run build` 통과, 콘솔 오류 0·보고서 관련 네트워크 요청 0 확인
- [X] T031 Figma 3화면(10:105049/10:95554/10:97196) 최종 대조·보정 + research.md 최종 판정 기입(Tree 시각 정합·LineChart 범례 등 구현 중 발견 사항)

## Dependencies & Execution Order

- Phase 1 → Phase 2 → US1 → US2(US1 페이지 의존) → US3 → US4(US1 카드·US3 폼 의존) → US5(US4 메뉴 의존) → US6(US2 미리보기 의존) → Polish
- Phase 2 내 병렬: T002 완료 후 T003∥T004∥T005∥T007∥T008, 이후 T006, T009 독립.
- US2 내 병렬: T014~T019 중 T014 완료 후 T015∥T016∥T017∥T018∥T019.

## Parallel Example: Phase 2

```text
T002 types → T003 targets ∥ T004 reports ∥ T005 interface ∥ T007 validation ∥ T008 presentation → T006 repository ∥ T009 routes
```

## Implementation Strategy

MVP = Phase 1~3(US1 목록). 이후 US2 미리보기 → US3 생성으로 P1 완성 → 수정/삭제/내보내기(P2) → Polish. 각 Checkpoint에서 quickstart 해당 절 수행, phase 완료 시 build 확인.
