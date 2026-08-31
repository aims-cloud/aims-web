# Tasks: GPU 대시보드

**Input**: Design documents from `/specs/003-gpu-dashboard/`

**Prerequisites**: plan.md, spec.md, research.md(D-1~D-9, 매핑표 R-005), data-model.md, quickstart.md

**Tests**: spec에서 테스트 작성을 요구하지 않음 → 테스트 태스크 없음. 검증은 quickstart.md 체크리스트 + lint/build 게이트.

**Organization**: spec.md의 User Story 5개(P1~P5) 기준. 각 스토리는 독립 검증 가능.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 병렬 가능 (다른 파일, 미완료 태스크 의존 없음)
- **[Story]**: US1~US5 (스토리 페이즈 태스크에만)

## Path Conventions

plan.md 구조 기준 — 신규 코드는 `src/pages/GpuDashboardPage.tsx`와 `src/features/gpu-dashboard/**`,
수정은 `src/app/router.tsx`, `src/index.css`, `package.json`뿐이다.
공통 레이아웃(AppLayout/Header/Navigation/menuTree)은 수정 금지.

---

## Phase 1: Setup

**Purpose**: 의존성·토큰·디렉터리 준비

- [x] T001 `package.json`에 `echarts` 의존성 추가(@innogrid/ui와 동일 major `^6`) 후 `npm install` — 근거: research.md D-1 (clarify 2026-08-31 사용자 결정)
- [x] T002 [P] `src/index.css` `@theme`에 토큰 3개 추가: `--color-gray-25: #F2F2F2`, `--color-gray-100: #CFCFCF`, `--color-status-positive: #0066FF` (research.md D-9)
- [x] T003 [P] `src/features/gpu-dashboard/{assets,components,hooks,model,types}` 디렉터리 골격 생성

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 모든 스토리가 의존하는 타입·mock 공급 계층·라우트 연결

**⚠️ CRITICAL**: 이 페이즈 완료 전에 스토리 작업 시작 금지

- [x] T004 `src/features/gpu-dashboard/types/dashboard.ts`에 data-model.md의 타입 전부 정의: `GpuAllocationType`, `FilterOption`, `GpuDashboardFilter`, `GpuDashboardFilterOptions`, `ThresholdSettings`, `GpuSummaryMetrics`, `VmDistributionPoint`, `GpuDistributionPoint`, `TopRankKind`, `TopRankItem`, `TopRankSeriesPoint`, `TopRankCardData`, `GpuDashboardViewModel`
- [x] T005 `src/features/gpu-dashboard/model/fixtures.ts`에 원시 mock 작성 — VM·GPU 할당 단위 레코드(유형 3종 분포, Figma 예시값 포함: 활성 49/유휴 57/고활용 33, VRAM 38.5% 783.3/1920GB, Peak 85GB VM 01, Top5 92/90/88/60%, 94.2/90/88/60.5/54.5GB), 시계열(HH:mm 6포인트), 필터 선택지(기간 프리셋 포함), 미수집 케이스(항목 4개인 카드 1개 이상). UI에서 직접 import 금지 대상
- [x] T006 [P] `src/features/gpu-dashboard/model/getFilterOptions.ts` — `() => GpuDashboardFilterOptions`
- [x] T007 `src/features/gpu-dashboard/model/getGpuDashboardData.ts` — `(filter, thresholds) => GpuDashboardViewModel` 순수 함수: 필터로 거르고(미선택=전체, FR-016) 임계값으로 요약 3종 집계, Top5 정렬·상위 5 절단, 분포 포인트 매핑
- [x] T008 `src/features/gpu-dashboard/hooks/useGpuDashboardData.ts` — `(filter, thresholds) => { data, refresh }`. 페이지의 유일한 데이터 진입점(research.md D-5)
- [x] T009 `src/app/router.tsx`에 경로별 element 오버라이드 매핑 추가(D-7: `pageElements` 맵, `/dashboard/gpu` → `GpuDashboardPage`) + `src/pages/GpuDashboardPage.tsx` 최소 골격(제목 텍스트만) 생성 → `/dashboard/gpu` 진입 확인

**Checkpoint**: `npm run build` 통과, Navigation에서 GPU 대시보드 진입 시 골격 페이지 표시

---

## Phase 3: User Story 1 - GPU 대시보드 조회 (Priority: P1) 🎯 MVP

**Goal**: 진입 시 breadcrumb·제목·요약 카드 5장·분포 차트 2개·Top5 카드 6장(리스트 보기)이 mock 데이터로 표시

**Independent Test**: quickstart.md US1 체크리스트 — 진입 → 전 영역 렌더 확인 (SC-001, SC-002)

### Implementation for User Story 1

- [x] T010 [US1] Figma MCP `download_assets`로 요약 카드 아이콘 5종(노드 1:18005~1:18009 내 `자원 탐색기_카드_아이콘`)과 드롭다운 arrow SVG를 `src/features/gpu-dashboard/assets/`에 저장. IconButton 후보(refresh/list/graph/filter_sm/close_sm)는 Figma 글리프와 스크린샷 대조해 일치 여부 기록 — 불일치 아이콘만 추가 다운로드 (research.md R-001; 만료 URL 코드 잔류 금지)
- [x] T011 [P] [US1] `src/pages/GpuDashboardPage.tsx` 상단에 `BreadCrumb`(items: CMP/대시보드/GPU 대시보드, path 없음) + 페이지 타이틀 렌더 (D-6, Figma 1:17981·1:17983 — h58 px24 / h28)
- [x] T012 [P] [US1] `src/features/gpu-dashboard/components/SummaryCard.tsx` — 카드 골격 직접 구현(315.2×145 비례, white bg, border gray-75, radius 6, 헤더 아이콘+13px 제목, 우측 정렬 28px Bold 값 + 13px gray-300 보조 설명, 보조 표기 슬롯). 설정 아이콘은 optional prop 슬롯만 (활성화는 US4). 근거: 카드 컴포넌트 부재(R-005)
- [x] T013 [US1] `src/features/gpu-dashboard/components/SummaryCardRow.tsx` — 카드 5장 행(gap 12), `GpuSummaryMetrics` + 임계값에서 파생한 보조 설명 문구 렌더. 세 번째 카드 명칭은 Figma 1:20450 텍스트 노드 재확인 후 그대로 사용 (spec Assumptions)
- [x] T014 [P] [US1] `src/features/gpu-dashboard/components/ScatterChart.tsx` — echarts 직접 래퍼(init/setOption/resize/dispose, ~50줄), props: 포인트 배열·계열 구성·색상(`@innogrid/ui/charts`의 `CHART_COLORS`)·tooltip formatter 슬롯 (D-1)
- [x] T015 [US1] `src/features/gpu-dashboard/components/DistributionChartCard.tsx` — 카드 골격(806×360 비례, 헤더 h52 제목 14px SemiBold) + 축 라벨(Y "VRAM Utilization" rotate-90, X "GPU Utilization") + 하단 색 원 범례 + 포인트 0개 시 빈 차트 상태 (Figma 1:18012)
- [x] T016 [US1] GpuDashboardPage에 분포 카드 2장 연결 — 카드1 VM 단일 계열, 카드2 PassThrough·MIG·vGPU 3계열, ViewModel의 `vmDistribution`/`gpuDistribution` 사용
- [x] T017 [P] [US1] `src/features/gpu-dashboard/components/TopRankList.tsx` — 순위 행(이름 14px SemiBold + 유형 Badge(type 있을 때, color 매핑 PassThrough=normal/MIG=neutral/vGPU=purple 잠정 — 구현 시 Figma 색 대조) + 메타 "역할|배포영역|가상머신" 세로 구분선 + 우측 24px 값) + 5개 미만 시 "미수집" 행 패딩(h74, bg gray-10, FR-013)
- [x] T018 [US1] `src/features/gpu-dashboard/components/TopRankCard.tsx` — 카드 골격(헤더 제목 + 우측 bg gray-25 radius 4 아이콘 묶음: IconButton `list`/`graph`) + 리스트 보기 렌더. 전환 동작은 US2에서 활성화
- [x] T019 [US1] `src/pages/GpuDashboardPage.tsx` 전체 조립 — 필터 행 자리(placeholder), 요약 행, 수평 구분선, 분포 행(2열), 구분선, Top5 그리드(2열 3행, gap 12), px24 콘텐츠 패딩, `useGpuDashboardData` 연결(필터는 아직 빈 값=전체)

**Checkpoint**: US1 독립 검증 — 진입 시 전 영역 mock 렌더 (quickstart US1). MVP 배포 가능 지점

---

## Phase 4: User Story 2 - Top5 리스트/차트 전환 (Priority: P2)

**Goal**: 카드 6장 각각 리스트↔시계열 차트 전환, 차트 hover 범례형 툴팁

**Independent Test**: quickstart.md US2 체크리스트 — 토글·독립 상태·툴팁·미수집

### Implementation for User Story 2

- [x] T020 [P] [US2] `src/features/gpu-dashboard/components/TopRankChart.tsx` — `@innogrid/ui/charts` `LineChart` 사용: `data=series`, `categoryKey='time'`, `valueKeys=items의 name`, `valueConfig`로 계열명·색, Util 카드는 `valueDomain=[0,100]`, `customTooltip`으로 Figma 범례형 툴팁(제목+색 원+라벨+우측 정렬 값, 1:21883) 구현, 높이는 래퍼 div (D-8)
- [x] T021 [US2] `src/features/gpu-dashboard/components/TopRankCard.tsx`에 보기 모드 useState 추가 — IconButton `list`/`graph` 클릭으로 TopRankList↔TopRankChart 전환, 카드별 독립 상태, 활성 아이콘 시각 상태(Figma 1:18090 vs 1:19119 헤더 대조)

**Checkpoint**: US1+US2 동작 — 6장 전환·데이터 정합(SC-003)

---

## Phase 5: User Story 3 - 조회 조건 필터 (Priority: P3)

**Goal**: 드롭다운 5종(다중 2종 체크박스+"N 선택됨"+전체 선택), URL 상태, 자동 갱신 토글, 새로고침

**Independent Test**: quickstart.md US3 체크리스트 — 선택/전체선택/URL 유지/데이터 갱신

### Implementation for User Story 3

- [x] T022 [P] [US3] `src/features/gpu-dashboard/components/FilterDropdown.tsx` — 커스텀 트리거(180×32, radius 4, 좌측 13px gray-300 라벨, placeholder "선택해주세요." gray-200 / 단일 선택값 / "N(status-positive SemiBold) 선택됨", 열림 시 border input-active, arrow SVG) + `DropdownMenu`(단일: 일반 항목, 다중: `menus[].checked/onCheckedChange` 체크형 + "전체 …" indeterminate 행 + `hasSeparator`) (D-2, Figma 1:17988~92·1:18100)
- [x] T023 [US3] `src/features/gpu-dashboard/components/DashboardFilterBar.tsx` — FilterDropdown 5개(역할·배포영역: 단일, 가상머신·유형: 다중, 기간: 단일 프리셋) + 우측 "자동 갱신" `<label>` + `Switch` + 세로 구분선 + IconButton `refresh`(tooltip). 선택지는 `getFilterOptions()` (Figma 1:17985)
- [x] T024 [US3] `src/pages/GpuDashboardPage.tsx`에 URL Search Params 연동 — `useSearchParams`로 `role,zone,vms,types,period` 파싱/직렬화(다중은 콤마), `GpuDashboardFilter`로 변환해 훅에 전달 (D-4)
- [x] T025 [US3] 필터 변경→ViewModel 갱신(FR-015)·새로고침 버튼→`refresh()`·자동 갱신 토글 useState(기본 on, 폴링 없음 — spec Assumptions)·전체 해제 시 placeholder 복귀 확인

**Checkpoint**: US1~US3 동작 — URL 공유/새로고침 후 조건 유지

---

## Phase 6: User Story 4 - 임계값 설정 (Priority: P4)

**Goal**: 요약 카드 1~3의 설정 아이콘 → 앵커 팝업 → 슬라이더 조정 → 적용 시 재집계

**Independent Test**: quickstart.md US4 체크리스트 — 3종 팝업 열기→조정→적용/취소

### Implementation for User Story 4

- [x] T026 [P] [US4] `src/features/gpu-dashboard/components/ThresholdPopup.tsx` — 직접 컨테이너(380px, white, border gray-100, radius 4, drop-shadow, 카드 하단 앵커 absolute): 헤더(13px SemiBold 제목 + close 아이콘) + 섹션(12px 제목 + `Slider` 단일값 `[v]` `showTooltip` `valueFormatter=%` `onValueCommit` + 규칙 문구 11px gray-300) + 푸터(`Button` secondary "취소" / primary "적용", size medium). 고활용 변형은 슬라이더 섹션 2개 (D-3, Figma 1:22994~96)
- [x] T027 [US4] `SummaryCard`/`SummaryCardRow`에 설정 아이콘(카드 1~3만) + 팝업 열림 상태(동시 1개, spec Edge Case) + draft 임계값 관리 — 적용 시 페이지 `ThresholdSettings` useState 커밋 → `getGpuDashboardData` 재집계·규칙 문구 갱신, 취소/닫기 시 draft 폐기 (FR-007·FR-008)

**Checkpoint**: US1~US4 동작 — 임계값 3종 전 과정(SC-004)

---

## Phase 7: User Story 5 - 분포 차트 툴팁 (Priority: P5)

**Goal**: 분포 포인트 hover 시 대상별 상세 툴팁

**Independent Test**: quickstart.md US5 체크리스트

### Implementation for User Story 5

- [x] T028 [US5] `ScatterChart.tsx`/`DistributionChartCard.tsx`에 echarts tooltip formatter 구현 — VM: 이름/GPU 구성("GPU: 4개 (PassThrough 3 / MIG 1)")/GPU Util/VRAM Util, GPU: "gpu 01 (MIG)"/가상머신/GPU Util/VRAM Util. 카드 형태(white, 제목 행+본문 행)는 Figma 1:18053·1:18070 대조 (FR-010)

**Checkpoint**: 전 스토리 기능 완성

---

## Phase 8: Polish & Cross-Cutting Concerns

- [x] T029 [P] 아키텍처 검사 — `grep`으로 ① `figma.com/api/mcp/asset` 코드 내 0건 ② pages·components에서 `fixtures` 직접 import 0건(SC-006) ③ AppLayout/Header/Navigation/menuTree diff 없음 확인 (quickstart 아키텍처 확인 절)
- [x] T030 `npm run lint` + `npm run build` 통과 (tsconfig noUnusedLocals 유의)
- [x] T031 quickstart.md 시각 검증 — 1920px에서 Figma 3노드(1:14127/1:19119/1:20450) 상태 재현·대조(Claude in Chrome 스크린샷 권장), 상호작용 체크리스트 전 항목 확인, 잔여 이슈 기록

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (P1)**: 없음 — 즉시 시작
- **Foundational (P2)**: Setup 완료 후 — 모든 스토리 차단
- **US1 (P3)**: Foundational 완료 후
- **US2 (P4)**: US1의 TopRankCard(T018) 완료 후 (같은 파일 T021 수정)
- **US3 (P5)**: Foundational 완료 후 시작 가능 — T024·T025는 US1의 페이지 조립(T019)과 같은 파일이므로 T019 이후 권장
- **US4 (P6)**: US1의 SummaryCard(T012·T013) 완료 후
- **US5 (P7)**: US1의 ScatterChart(T014·T015) 완료 후
- **Polish (P8)**: 원하는 스토리 완료 후

### Within Phases

- T004 → T005 → T007 → T008 (타입→fixture→집계→훅), T006은 T004 후 병렬
- T010(assets)은 T012·T022의 아이콘 사용 전 완료 권장
- T019는 T011~T018 완료 후 (페이지 조립)

### Parallel Opportunities

- Phase 1: T002 ∥ T003 (T001과도 파일 겹침 없음)
- Phase 2: T006 ∥ T007 (T004·T005 완료 후)
- US1: T011 ∥ T012 ∥ T014 ∥ T017 (서로 다른 파일) → 이후 T013·T015·T016·T018 → T019
- US2 시작 시 T020은 T021과 병렬 가능(다른 파일)
- US3: T022는 T023 전 단독, T024·T025는 순차
- US4: T026 ∥ (T027 준비) — T027은 T026 완료 후

## Parallel Example: User Story 1

```text
# T010 완료 후 동시 착수 가능:
Task: "T011 BreadCrumb+타이틀 (src/pages/GpuDashboardPage.tsx)"
Task: "T012 SummaryCard 골격 (components/SummaryCard.tsx)"
Task: "T014 ScatterChart echarts 래퍼 (components/ScatterChart.tsx)"
Task: "T017 TopRankList (components/TopRankList.tsx)"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 → Phase 2 (build 통과 + 라우트 진입 확인)
2. Phase 3(US1) 완료 → quickstart US1 체크리스트로 독립 검증 → **MVP**
3. 이후 US2→US3→US4→US5 순으로 증분 추가, 각 체크포인트에서 검증

### Incremental Delivery

각 스토리 완료 시 quickstart.md 해당 절만 검증하고 커밋. Polish(T029~T031)는 최종 1회.

## Notes

- 공통 레이아웃 4파일(AppLayout/Header/Navigation/menuTree)은 어떤 태스크에서도 수정하지 않는다
- innogrid-ui 컴포넌트에 className/style 전달 금지(타입상 불가) — 배치는 래퍼 요소로
- 색·간격은 T002 토큰과 기존 `--color-gray-*` 사용, `bg-[#...]` 임의 값 금지
- 각 태스크 완료 시 커밋 (메시지 예: `feat: gpu-dashboard T012 요약 카드 골격`)
