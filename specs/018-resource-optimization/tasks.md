# Tasks: 자원 최적화 진단 UI (018-resource-optimization)

**Input**: `specs/018-resource-optimization/` — spec.md, plan.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: 자동화 테스트 없음 — quickstart.md 브라우저 시나리오 + build/lint 검증(기존 011~017 방식).

**Organization**: User Story별 Phase. `[P]` = 다른 파일·의존 없음(동일 파일 수정 task는 [P] 금지).

## Format: `- [ ] T0xx [P?] [USn?] 설명 in 파일경로 (의존: ...)`

---

## Phase 1: Setup — 조사 (plan 단계에서 완료)

- [X] T001 Figma 4개 상태 판독 — 기본 13:121602·증설 툴팁 13:121849·안내 툴팁 13:122088·범위 팝업 13:122327 스크린샷/design context, 더미 판정 5건 → research.md R-1 (완료)
- [X] T002 INNOGRID UI 설치 타입 조사 — Tree/createTreeAdapter/Tooltip/TooltipIcon/Slider(2-thumb)/Popover(iconPath 제약)/Loading/BaseChart/LineChart 한계/CHART_COLORS·STATUS_COLORS → research.md R-2 (완료)
- [X] T003 기존 패턴 조사 — ExplorerTreePanel(Tree)·SeriesChart/ReportChartCard(차트 카드)·ThresholdPopup(anchored popup)·013/016 읽기 전용 repo·router 1줄 → research.md R-3 (완료)

---

## Phase 2: Foundational — 타입·모델·저장소 (모든 US 차단)

- [X] T004 자원 트리·진단·ForecastPoint 타입 정의 in src/features/resource-optimization/types/resourceOptimization.ts — MetricType·METRIC_TITLES·OptimizationResourceNode·ForecastPoint·ScaleUpPrediction·ResourceMetricDiagnosis·ResourceOptimizationDiagnosis·ForecastRange(data-model §1~§6 그대로). 검증: tsc 통과, null 결측 필드 `number | null`
- [X] T005 [P] presentation formatter 정의 in src/features/resource-optimization/model/optimizationPresentation.ts — toMonthDayLabel('MM. DD')·formatUsageRate·sliceForecastPoints(graphRange 적용 규칙 data-model §6 — 실제 구간 유지+예측 구간 slice) (의존: T004). 검증: 예측 계산 없음(표시 변환만)
- [X] T006 [P] ResourceOptimizationRepository interface 작성 in src/features/resource-optimization/repository/resourceOptimizationRepository.ts — getResourceTree/getDiagnosis(null 허용)/getDefaultResourceId, 읽기 전용·subscribe 없음(013/016 선례, data-model §7) (의존: T004)
- [X] T007 fixture 자원 계층 + CPU/메모리/디스크 진단 fixture 작성 in src/features/resource-optimization/repository/fixtureResourceOptimizationRepository.ts — 트리(Figma 구조: Openstack-GPU·openstack-200(cm-nfs·cm-web)·openstack-50·Openstack-B팜·vcenter-43·vcenter-90, 진단 leaf 3개+비진단 leaf 1개), cm-nfs 고정값(CPU 279일/36.92%·메모리 14일/97.43%·디스크 365+일/28.73%, analyzedAt 2026. 02. 19 00:10:14, 예측기간 2026. 02. 20 ~ 2026. 03. 21), metric별 상이한 결정적 시계열(실제 구간 null 결측 ≥1점 포함), threshold 90, range.dates 자원 간 동일 길이, getDefaultResourceId='cm-nfs' (의존: T004, T006). 검증: Math.random/new Date 값 생성 없음, 리터럴만

**Checkpoint**: `npx tsc --noEmit -p tsconfig.app.json` 통과

---

## Phase 3: User Story 2 — 자원 분류 탐색 (P1)

**Goal**: Tree 기반 분류 패널(검색·leaf-only 선택·진단 가드)

**Independent Test**: quickstart S2 (페이지 조합 후 브라우저 검증 — Phase 6 checkpoint에서 통합 확인)

- [X] T008 [US2] ResourceClassificationTree 구현 in src/features/resource-optimization/components/ResourceClassificationTree.tsx — Tree+createTreeAdapter(flat parentId, metadata=item, ExplorerTreePanel 선례), title '분류', customSize {width: 296, height: '100%'}, config {selectMode: 'leaf-only', searchPlaceholder: '검색어를 입력해주세요.', defaultExpandDepth}, onChangeSelect에서 diagnosable leaf만 부모 콜백(FR-004 가드), selectedId 제어 (의존: T004). 검증: 그룹/비진단 leaf 클릭 시 선택 불변

**Checkpoint(S2 준비)**: 트리 컴포넌트 tsc 통과 — 브라우저 검증은 Phase 6

---

## Phase 4: User Story 3 + 4 — 진단 헤더·카드 골격 (P1)

**Goal**: '[자원명] 인프라 증설 예측' 헤더 + outline pill, 공통 ResourceForecastCard 골격

- [X] T009 [P] [US3] OptimizationHeader 구현 in src/features/resource-optimization/components/OptimizationHeader.tsx — 제목 행 '[{resourceName}] 인프라 증설 예측'(border-b) + 정보 행: 분석시간 초록 outline pill·예측기간 파란 outline pill(로컬 span — plan Complexity Tracking, 기존 토큰 우선)·우측 설정 IconButton(aria/tooltip '그래프 범위 설정', onClickSettings) (의존: T004). 검증: 날짜는 props 값 그대로(계산 없음)
- [X] T010 [P] [US4] ResourceForecastCard 구현 in src/features/resource-optimization/components/ResourceForecastCard.tsx — metric 공통 카드(FR-010): 제목 헤더(border-b) + 좌(~190px) '인프라 증설 시점 예측'+TooltipIcon 슬롯·큰 파란 displayValue·구분선·'사용률' {formatUsageRate} 행 / 우 '인프라 자원 사용률 예측 그래프'+TooltipIcon·차트 슬롯(children 또는 render prop) (의존: T004, T005). 검증: '365+일' display value 그대로 표시

**Checkpoint**: 헤더·카드 골격 tsc 통과

---

## Phase 5: User Story 5 — BaseChart 예측 차트 (P1)

**Goal**: 실제/예측/신뢰구간/기준선 2종을 단일 BaseChart renderer로

- [X] T011 [US5] BaseChart option 빌더 구현 in src/features/resource-optimization/model/chartOptions.ts — buildForecastChartOption(points, analysisIndex, threshold, graphRange): X category·Y 0~100(splitLine 점선), 실제=회색 실선(connectNulls false — **null 단절, 0 변환 금지**), 예측=파랑 #268EFF lineStyle.type 'dashed', **confidence band**=lower(stack 'band', 투명 line)+upper−lower delta(areaStyle 파란 반투명), **분석 시점 markLine(xAxis, 회색 dashed 수직)**·**증설 기준 markLine(yAxis=threshold, STATUS_COLORS.error 빨강 수평)**, tooltip formatter actual null→'X'(FR-018) + buildTrendChartOption(scaleUp, threshold — 툴팁 미니 차트: 초록 추세선·임계 수평선·교차 수직 점선·양끝 라벨) (의존: T004, T005). 검증: option 타입 EChartsCoreOption, 직접 SVG 없음
- [X] T012 [US5] ResourceForecastChart 구현 in src/features/resource-optimization/components/ResourceForecastChart.tsx — BaseChart(@innogrid/ui/charts 첫 사용) + chartOptions, 고정 높이 래퍼, role="img"+aria-label(FR-022). BaseChart의 MarkLine 등록 여부 확인 — 미등록 시 echarts/core use([MarkLineComponent]) 보강(research R-3a 리스크) (의존: T011). 검증: dev 서버에서 실선·점선·band·기준선 2종 렌더 + 콘솔 echarts 오류 없음

**Checkpoint(S5 일부)**: 차트 단독 렌더 확인(임시 페이지 조합 전이면 Phase 6에서 통합 검증)

---

## Phase 6: User Story 1 — 페이지 조합·라우팅 (P1) 🎯 MVP

**Goal**: 트리+헤더+3카드 조합, 초기 cm-nfs, 라우트 연결 — S1~S5 통합 검증 지점

- [X] T013 [US1] ResourceOptimizationPage 조합 in src/pages/ResourceOptimizationPage.tsx — 저장소 단일 주입 1줄(+주석), selectedResourceId(초기 getDefaultResourceId)·graphRange(초기 diagnosis.range.defaultRange)·isRangeOpen 상태, 레이아웃 `flex h-full gap-4 overflow-hidden px-6 pb-6`(좌 shrink-0 트리/우 min-w-0 flex-1 카드+세로 스크롤), 자원 변경 시 3카드 동시 갱신(FR-009)·graphRange 유지, no-diagnosis 방어 OptimizationEmptyState + empty state 컴포넌트 in src/features/resource-optimization/components/OptimizationEmptyState.tsx (의존: T007, T008, T009, T010, T012)
- [X] T014 [US1] 라우트 연결 in src/app/router.tsx — pageElements `/diagnostics/resource-optimization`→ResourceOptimizationPage 1줄 + pageHandles breadcrumb `['CMP','지능형 예측 진단','자원 최적화 진단']`/title '자원 최적화 진단' 1줄(ui-contract §1, 자식 라우트 없음) (의존: T013)

**Checkpoint(S1~S5)**: 진입·초기 cm-nfs·트리 탐색/검색/가드·헤더 pill·3카드 값·차트 5요소·null 단절 — quickstart S1~S5 브라우저 통과

---

## Phase 7: User Story 6 + 7 — 툴팁 2종 (P2)

**Goal**: 증설 예측 시점 rich Tooltip + 그래프 안내 TooltipIcon

- [X] T015 [US6] ScaleUpForecastTooltip 구현 in src/features/resource-optimization/components/ScaleUpForecastTooltip.tsx — rich content: 제목 '증설 예측 시점'·'예측일 : {predictedDate} ({description})'·미니 추세 BaseChart(buildTrendChartOption — 추세선 초록·90 임계·교차 수직 점선·분석일/예측일 라벨, 직접 SVG 금지) (의존: T011). 검증: metric·자원별 fixture 값
- [X] T016 [US6] [US7] 카드에 툴팁 연결 in src/features/resource-optimization/components/ResourceForecastCard.tsx — 증설 예측 제목 옆 TooltipIcon content={<ScaleUpForecastTooltip/>}(hover+focus — Radix), 그래프 제목 옆 TooltipIcon content '과거 값이 존재하지 않을 경우 X로 표시됩니다.'(FR-018), 아이콘 접근 label (의존: T010, T015). 검증: quickstart S6·S7

**Checkpoint(S6·S7)**: 두 툴팁 hover/focus 표시 — quickstart S6·S7 통과

---

## Phase 8: User Story 8 — 그래프 범위 (P2)

**Goal**: ThresholdPopup 패턴 팝업 + 2-thumb Slider, 3개 차트 공통 적용

- [X] T017 [US8] GraphRangePopup 구현 in src/features/resource-optimization/components/GraphRangePopup.tsx — ThresholdPopup 패턴(absolute right-0 top-[calc(100%+8px)] z-10 w-[380px] … drop-shadow), 헤더 '그래프 범위'+IconButton close_sm(aria '닫기'), Slider value=[startIndex,endIndex] min 0 max dates.length-1 step 1 showTooltip valueFormatter=toMonthDayLabel(dates[i]) + 시작/종료 접근 설명(FR-022), 하단 min/max 라벨, 즉시 적용(적용 버튼 없음 — Figma) (의존: T005). 검증: start ≤ end(Radix 교차 방지)
- [X] T018 [US8] 페이지에 범위 상태 연결 in src/pages/ResourceOptimizationPage.tsx — OptimizationHeader 설정 아이콘 앵커(relative)에 GraphRangePopup 토글, graphRange를 3개 ResourceForecastChart에 공통 전달(sliceForecastPoints), 팝업 재오픈 시 유지·재진입 시 defaultRange(FR-021) (의존: T013, T017). 검증: quickstart S8 — 3차트 동시 반영·최소 범위 정상·자원 변경 시 유지

**Checkpoint(S8)**: 범위 팝업·Slider·공통 적용 — quickstart S8 통과

---

## Phase 9: Polish & 최종 검증

- [X] T019 접근성 검증 — 트리 키보드 탐색, TooltipIcon focus 열림, 팝업 닫기 aria-label, Slider 시작/종료 구분 설명, 차트 색+형태 병용(FR-022). 대상: ResourceClassificationTree.tsx·ResourceForecastCard.tsx·GraphRangePopup.tsx·ResourceForecastChart.tsx
- [X] T020 Figma 4상태 시각 대조 — ui-contract §10 체크리스트(기본/증설 툴팁/안내 툴팁/범위 팝업)와 브라우저 비교(SC-002)
- [X] T021 금지 사항 grep 검사 — src/features/resource-optimization·src/pages/ResourceOptimizationPage.tsx에 fetch/axios/Math.random/new Date 값 생성/신규 패키지/직접 SVG path 없음, fixture 직접 import는 페이지 주입 1줄뿐(FR-023/024)
- [X] T022 `npm run build` 통과 (프로젝트 루트)
- [X] T023 `npm run lint` 통과 (프로젝트 루트)

---

## Dependencies & Execution Order

```text
Phase 2: T004 → T005·T006[P] → T007
US2: T008 (T004 후)
US3/4: T009·T010[P] (T004·T005 후)
US5: T011 → T012
US1: T013(T007+T008+T009+T010+T012) → T014 ✅ S1~S5
US6/7: T015 → T016 ✅ S6·S7
US8: T017 → T018 ✅ S8
Polish: T019~T023
```

- 동일 파일 순차: ResourceForecastCard.tsx(T010→T016), ResourceOptimizationPage.tsx(T013→T018). router.tsx는 T014 1회.
- US1(페이지 조합)이 통합 지점이므로 S1~S5 브라우저 checkpoint는 Phase 6에 배치 — US2~US5 컴포넌트는 tsc checkpoint로 선검증.

## Implementation Strategy

- **MVP**: Phase 2~6(T004~T014) — 트리·헤더·카드·차트·라우팅으로 S1~S5 검증 가능.
- 이후 툴팁(Phase 7) → 범위(Phase 8) 누적, 각 checkpoint에서 quickstart 해당 시나리오 브라우저 검증.
- 마지막 Polish에서 접근성·Figma 4상태 대조·grep·build·lint.
