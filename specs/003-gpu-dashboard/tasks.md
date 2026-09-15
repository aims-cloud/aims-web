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

---

# Phase 2 Tasks: API 연동 (2026-09-15)

**Input**: [plan.md](./plan.md) Phase 2 · [spec.md](./spec.md) Phase 2·Clarifications 2026-09-15 · [data-model.md](./data-model.md) P2-1~P2-4 · [contracts/api-contract.md](./contracts/api-contract.md) · [contracts/api-query-contract.md](./contracts/api-query-contract.md) · [api-ui-differences.md](./api-ui-differences.md) DIFF-001~022 · [research.md](./research.md) R-007~R-010 · [quickstart.md](./quickstart.md) §B

**Prerequisites**: Phase 1 태스크 T001~T031 완료(mock UI). **기존 ID·완료 체크는 보존**하고 Phase 2는 **T032부터** 부여한다. 완료된 UI 골격(카드·산점도·Top5·팝업·필터 트리거)은 다시 만들지 않고 데이터 흐름·상태 표시·계약 차이만 수정한다.

**Tests**: 프로젝트에 테스트 러너가 없다(`package.json` scripts: dev·build·lint·preview, 테스트 파일 0건). 사용자가 단위·회귀 테스트를 요청했으므로 **T034에서 vitest 도입 승인을 받은 뒤** 순수 함수(mapper·변환·정규화·key) 단위 테스트를 작성한다. 승인 전에는 테스트 태스크를 시작하지 않으며, 미승인 시 해당 항목은 quickstart §B 수동 검증으로 대체하고 `[ ]`로 남긴다. **Mock/fixture는 테스트 fixture로만 유지**하고 운영 fallback으로 쓰지 않는다.

**Organization**: 사용자 지정 순서(계약·차이 문서화 → DTO·변환·단위 테스트 → 필터 → 요약 → 산점도 → Top5·시계열 → 임계값 → 새로고침 → 상태 표시 → Mock 제거 → 주석 → 회귀·빌드)를 Phase 8~17로 배치한다. 스토리 라벨은 Phase 1과 동일(US1 조회 · US2 Top5 전환 · US3 필터·새로고침 · US4 임계값 · US5 분포 툴팁).

**경로**: `src/features/gpu-dashboard/{api,hooks,model,components,types}/`, `src/pages/dashboard/GpuDashboardPage.tsx`, `src/shared/api/{types,httpClient}.ts`

---

## Phase 8: Setup — 계약·차이 문서 확정, 테스트 러너

**Purpose**: 구현 직전에 계약이 조사 시점과 같은지 재확인하고 실측 미확인 항목(A-1~A-8)을 채운다. 달라지면 코드보다 문서를 먼저 고친다.

- [x] T032 계약 재확인·실측(quickstart B0) — 로그인 세션에서 `/v3/api-docs`를 재조회해 `specs/003-gpu-dashboard/contracts/api-contract.md` §1~§2(12 endpoint·스키마·`metric` enum·`from/to` required)와 대조하고, GET만으로 실측한다: `filter-options`(A-1 `gpuTypes`/`allocationTypes` 값 집합), `thresholds`, `dashboards/gpu`(A-6 `dataSource`·A-8 null 분포·Top 항목 수), `rankings/gpus?metric=VRAM_USED|PEAK_VRAM`(A-5 `unit`), `trends/gpus` 최근 1시간(포인트 수·간격), 배열 파라미터를 반복 키와 콤마로 각각 전송(A-2), `from`을 UTC `Z`로 전송(A-3). 결과를 api-contract §7·§8과 `contracts/api-query-contract.md` §2·§3(직렬화·시간대)에 반영하고 quickstart §B 상단에 1줄 기록. **`PUT /thresholds`는 호출하지 않는다**
- [x] T033 [P] 차이 대응표·계획 문서 확정 — `specs/003-gpu-dashboard/api-ui-differences.md` DIFF-001~022가 T032 실측 결과와 충돌하지 않는지 확인(특히 DIFF-002 직렬화, DIFF-005·015 유형 축, DIFF-013 `unit`), 필요 시 결정·근거 갱신. `contracts/api-query-contract.md` §10 주석 위치 매트릭스와 구현 파일 목록을 대조해 남길 DIFF ID를 파일별로 확정한다
- [x] T034 테스트 러너 도입 승인 요청 — **결과: 미승인(2026-09-15) → T041·T043·T068 `[ ]` 유지, quickstart §B 수동 검증 대체**. — `package.json`에 테스트 스크립트·러너가 없음을 근거로 `vitest`(devDependency) 추가와 `"test": "vitest run"` 스크립트를 사용자에게 제안한다(CLAUDE.md 패키지 추가 규칙: 승인 후 설치). 승인 시 `npm i -D vitest` 후 `vite.config.ts`에 `test: { environment: 'node' }`를 추가하고 `src/features/gpu-dashboard/model/__tests__/` 골격을 만든다. **미승인 시 T040~T041·T068의 단위 테스트는 `[ ]`로 남기고 quickstart §B 수동 검증으로 대체한다**

**Checkpoint**: 계약 동일(또는 문서 갱신 완료), 실측 8항목 기록, 테스트 러너 결정.

---

## Phase 9: Foundational — 공통 배열 파라미터 · 타입 · 변환 · API · mapper · query · 훅

**⚠️ CRITICAL**: 이 Phase 완료 전 UI 연결 태스크 시작 금지. mock 계층(`model/fixtures.ts`·`getGpuDashboardData.ts`·`getFilterOptions.ts`)은 Phase 16(T063)에서 삭제하므로 이 단계에서는 공존한다(빌드 유지).

- [x] T035 `src/shared/api/types.ts`·`src/shared/api/httpClient.ts` 수정 — `QueryParams` 값 타입에 `readonly string[]`을 추가하고 `buildUrl`에서 배열은 원소마다 `search.append(key, value)`(반복 키), 빈 배열·`undefined`는 생략. 기존 스칼라 동작은 변경하지 않는다. T032 실측이 콤마만 허용하면 `join(',')`로 바꾸고 query contract §2를 먼저 갱신. 주석 `GPU-DASHBOARD-API-UI-DIFF-002`. 기존 사용처(007·011·017·021) 회귀 없음을 `npx tsc -b`로 확인
- [x] T036 `src/features/gpu-dashboard/types/dashboard.ts` 수정 — data-model P2-4 그대로: `PeriodPreset`, `AppliedFilter`, `AppliedRange`, `GpuSummary`(`allocatedGpuCount`·`idleGpuCount`·`highUsageGpuCount`·`vramUtilizationPercent`·`vramUsedMb`·`vramTotalMb`·`peakVramMb` 전부 `number | null`), `DistributionPoint`, `TopRankItem`(`value: number | null`, `unit: string | null`, `vmId`·`vmName`·`allocationType`·`gpuType`), `TrendSeries{ id, name, points[{timestamp, value|null}] }`, `ThresholdSettings{ idleGpuUtil, highGpuUtil, highVramUtil }`, `GpuDashboardFilterOptions`(+`allocationTypes`). 삭제: `GpuAllocationType` 열거·`isGpuAllocationType`·`activeGpuCount`·`peakVram.vmName`·`gpuCountByType`·`GpuDistributionPoint{gpuId,type,vmName}`·`TopRankSeriesPoint`·`ThresholdSettings.active`. `TopRankKind` 6종은 유지. 주석 DIFF-007·010·011·012·013·022
- [x] T037 [P] `src/features/gpu-dashboard/model/gpuDashboardFormat.ts` 신규 — 공통 변환 계층: `displayNumber(v: number | null, digits?)`(null → `-`, 0 → `0`), `formatPercent(v)`(소수 1자리 + `%`), `formatGb(mb: number | null)`(÷1024 소수 1자리, null → `-`), `formatUsedTotalGb(usedMb, totalMb)`(`765.0 / 1875.0 GB`, 한쪽 null이면 `-`), `formatHm(unixSeconds)`(로컬 `HH:mm`), `formatLastUpdated(date)`. 컴포넌트·mapper는 산술을 하지 않는다. 주석 DIFF-009·016·022
- [x] T038 [P] `src/features/gpu-dashboard/model/period.ts` 신규 — `PERIOD_OPTIONS`(1h·6h·24h·7d, 라벨 Phase 1 그대로), `DEFAULT_PERIOD = '1h'`(Clarify 2026-09-15), `toRange(now: Date, preset): AppliedRange`(`to = now.toISOString()`, `from = now − preset`), `isPeriodPreset(value)`. 주석 DIFF-006
- [x] T039 `src/features/gpu-dashboard/api/gpuDashboardApi.ts` 신규 — api-contract §2 DTO(서버 키 그대로, 전 필드 optional): `GpuDashboardResponseDto`·`GpuSummaryDto`·`GpuDistributionDto`·`GpuRankingDto`·`GpuTrendDto{dataPoints[{timestamp,value}]}`·`GpuFilterOptionsDto`·`GpuThresholdDto`·`UpdateGpuThresholdRequest`. 함수: `fetchDashboard(params, signal)`=`GET /api/v1/dashboards/gpu`, `fetchGpuRankings(metric, params, signal)`=`GET …/rankings/gpus`(`limit: 5`), `fetchVmTrends`/`fetchGpuTrends(metric, params, signal)`=`GET …/trends/{vms|gpus}`, `fetchFilterOptions(signal)`, `fetchThresholds(signal)`, `updateThresholds(body)`=`PUT …/thresholds`. `params`는 `AppliedFilter`+`AppliedRange`를 `QueryParams`로 변환(`role`/`deploymentId`는 원소 1개 배열, 빈 배열·null 생략, `from`/`to`). `/summary`·`/distributions/*`·`/rankings/vms`는 함수를 만들지 않는다(미사용 명시 주석). `dataSource`는 DTO에만. 주석 DIFF-001·002·003·006·013·016·020
- [x] T040 `src/features/gpu-dashboard/api/gpuDashboardMapper.ts` 신규 — `MappingError(field)`(`erasableSyntaxOnly` 준수: 명시 필드); `mapSummary`, `mapDistribution(list)`(배열 아니면 MappingError, util null 보존), `mapRankings(list, vmNameById)`(`value`·`unit` null 보존, `vmName = vmNameById.get(vmId) ?? null`, `allocationType`·`gpuType` 원값), `mapTrends(list)`(`dataPoints`를 `timestamp` 오름차순 정렬, `value` null 보존, 보간·생성 금지), `mapFilterOptions`(`deploymentIds` 라벨=ID, `allocationTypes` 보존, `periods = PERIOD_OPTIONS`), `mapThresholds`, `mapDashboard(dto, vmNameById)`. 숫자가 아니면 null(0은 0). 알 수 없는 enum 문자열(`unit`·`allocationType`)은 원값 보존. 주석 DIFF-004·007·009~015·022
- [ ] T041 [P] 단위 테스트(T034 승인 시) `src/features/gpu-dashboard/model/__tests__/gpuDashboardFormat.test.ts`·`period.test.ts`·`src/features/gpu-dashboard/api/__tests__/gpuDashboardMapper.test.ts` — ① `0`은 `'0'`, `null`은 `'-'`, 빈 배열은 빈 목록(포인트 0) ② `formatGb(783300)` = `765.0`, `formatUsedTotalGb`에 한쪽 null ③ `mapTrends`가 역순 입력을 정렬하고 `value: null` 결측을 보존(채우지 않음) ④ 알 수 없는 `unit`·`allocationType`이 원값으로 남음 ⑤ `mapRankings`가 3건 입력에 3건 출력(패딩은 UI 책임) ⑥ `toRange`가 `to − from = 1h` ISO `Z` ⑦ 비배열 `data`에 MappingError. 테스트 fixture는 `__tests__/fixtures.ts`에 두고 운영 코드가 import하지 않는다
- [x] T042 `src/features/gpu-dashboard/api/gpuDashboardQueries.ts` 신규 — query contract §3·§4·§8: `normalizeFilter(url state) → AppliedFilter`(`vmIds`·`gpuTypes` `localeCompare` 정렬 + 중복 제거, `period` 기본 `1h`), `gpuDashboardKeys{ all, filterOptions(), thresholds(), dashboard(f, r), gpuRanking(metric, f, r), trends(scope, metric, f, r) }`, `CARD_METRIC: Record<TopRankKind, { scope: 'vms'|'gpus'; metric }>`(①vm GPU_UTILIZATION ②vm VRAM_UTILIZATION ③gpu GPU_UTILIZATION ④gpu VRAM_UTILIZATION ⑤gpu VRAM_USED ⑥gpu PEAK_VRAM), `AUTO_REFRESH_INTERVAL_MS = 60_000`(Clarify 근거 주석), `shouldRetry`(401·403·MappingError 미재시도, 그 외 1회), `classifyGpuDashboardError`·`gpuDashboardErrorMessage(error, fallback)`. 주석 DIFF-006·013·018·019
- [ ] T043 [P] 단위 테스트(T034 승인 시) `src/features/gpu-dashboard/api/__tests__/gpuDashboardQueries.test.ts` — `normalizeFilter`가 `['b','a']`와 `['a','b']`·중복을 같은 key로 만들고, `period` 미지정 시 `'1h'`, `dashboard(f, r)` key가 `r` 변경 시 달라짐(늦은 응답 격리 근거), `shouldRetry`가 403·MappingError에 false
- [x] T044 `src/features/gpu-dashboard/hooks/useGpuDashboardQueries.ts` 신규 — query contract §5: `useGpuFilterOptionsQuery()`(staleTime 5분), `useGpuThresholdsQuery()`, `useGpuDashboardQuery(f, r)`, `useGpuRankingQuery(metric, f, r)`, `useGpuTrendsQuery(scope, metric, f, r, enabled)`. 공통 `retry: shouldRetry`, `refetchOnWindowFocus: false`, `refetchOnReconnect: false`, **`refetchInterval` 미사용**(자동 갱신은 페이지 타이머 — D-18). `vmNameById`는 옵션 쿼리 데이터에서 `useMemo`로 만들어 mapper에 주입(`select` 또는 queryFn 인자). 주석 DIFF-001·016·018·021
- [x] T045 `src/features/gpu-dashboard/hooks/useGpuThresholdMutation.ts` 신규 — `useMutation({ mutationFn: (body: UpdateGpuThresholdRequest) => updateThresholds(body).then(mapThresholds), meta: mutationToast({ success: toastMessages.updated('임계값'), failure: toastMessages.failed('임계값 저장') }), onSuccess: invalidate thresholds()·dashboard 접두 key })`. 3필드 전체 전송. 주석 DIFF-008

**Checkpoint**: `npx tsc -b` 통과(신규 모듈 미사용 상태), T034 승인 시 `npm test` 통과.

---

## Phase 10: User Story 3 — 필터 API·요청 파라미터 연결 (P3)

**Goal**: 드롭다운 옵션이 `filter-options`에서 오고, URL 상태가 정규화 필터·공통 기간으로 변환되어 모든 조회가 같은 조건을 쓴다.

**Independent Test**: quickstart B1(옵션 1건, 기간 "최근 1시간" 선택 시작)·B2(정규화로 순서 변경 시 요청 0건)·B3(직렬화)·B17(옵션 오류).

- [x] T046 [US3] `src/pages/dashboard/GpuDashboardPage.tsx` 수정(필터 부분) — `useSearchParams` 파싱을 `normalizeFilter`로 교체(`isGpuAllocationType` 필터링 제거 — 유형 값은 서버 옵션 그대로), `period` 없으면 URL에 `period=1h`를 기록(초기 진입 시 replace), `AppliedRange` 상태 + `applyRange(now)`(필터 변경·수동 새로고침·자동 갱신에서 호출). `useGpuFilterOptionsQuery` 연결. 주석 DIFF-003·005·006
- [x] T047 [US3] `src/features/gpu-dashboard/components/DashboardFilterBar.tsx` 수정 — props에 `optionsStatus: { isLoading; isError; errorMessage }` 추가: 로딩 중 드롭다운 비활성(placeholder 유지), 오류 시 비활성 + 툴바 우측 오류 문구("조회 조건을 불러오지 못했습니다") + 새로고침 유도. 유형 드롭다운은 `options.gpuTypes`(서버 값) 사용, 배포영역 라벨은 ID. 기간 드롭다운은 기본 `1h` 선택 표시. `FilterDropdown`·`Switch`·`IconButton` 구성은 그대로. 주석 DIFF-004·005·021

**Checkpoint**: quickstart B1~B3·B17 통과.

---

## Phase 11: User Story 1 — 요약 카드 · 분포 산점도 연결 (P1)

**Goal**: 통합 응답으로 요약 5장과 분포 2장을 채운다. 카드1은 할당 GPU 수, 카드2 분포는 유형별 집계.

**Independent Test**: quickstart B5(카드1 제목·아이콘)·B6(MB→GB, Peak 보조 없음)·B7(0/null)·B8(분포 툴팁·유형별 점·null 포인트 제외).

- [x] T048 [US1] `src/features/gpu-dashboard/components/SummaryCardRow.tsx`·`SummaryCard.tsx` 수정 — props를 `{ summary: GpuSummary | undefined; thresholds: ThresholdSettings | undefined; status: WidgetStatus; lastUpdatedAt?: Date; onRetry }`로. 카드1 제목 "할당 GPU 수", 보조 문구는 임계값 파생 제거(고정 문구 없음 또는 `-`), **설정 아이콘 제거**. 카드2 보조 "GPU Utilization < {idle}%", 카드3 "GPU Utilization > {high}% & VRAM Utilization > {highVram}%"(서버 임계치 값). 카드4 `formatPercent` + `formatUsedTotalGb`, 카드5 `formatGb(peakVramMb)` + 보조 표기 없음. 값 null → `-`, 0 → `0`. 주석 DIFF-007·009·010·022
- [x] T049 [US1] `src/features/gpu-dashboard/components/DistributionSection.tsx` 수정 — 카드1: `vmDistribution` 포인트(`gpuUtil`·`vramUtil` 둘 다 non-null만), 툴팁 `이름 / GPU: N개 / GPU Utilization: x% / VRAM Utilization: y%`(유형 세부 제거). 카드2: `typeDistribution` — 점 1개 = 유형(`name`), 계열 색은 유형 순서대로 `CHART_COLORS`, 범례 = 서버 유형명, 툴팁 `유형명 / GPU: N개 / Util 2종`. 제목·축 라벨·카드 골격·`ScatterChart` 래퍼는 유지. 주석 DIFF-011·012·022
- [x] T050 [US1] `src/pages/dashboard/GpuDashboardPage.tsx` 수정(조회 조합) — `useGpuDashboardQuery(f, r)` 연결, `data.summary`·`vmDistribution`·`typeDistribution`을 각 섹션에 전달, `WidgetStatus`(`isPending`·`isFetching`·`isError`·`hasData`·`error`)를 계산해 전달. 주석 DIFF-001

**Checkpoint**: quickstart B5~B8 통과(B7·B8의 null·빈 배열은 fetch 대체).

---

## Phase 12: User Story 1·2 — Top5 목록 · 시계열 연결 (P1·P2)

**Goal**: Top5 ①~④는 통합 응답, ⑤⑥은 순위 2건, 차트 보기는 카드별 지연 시계열.

**Independent Test**: quickstart B9(5개 미만 `-` 빈 행, null 미수집)·B10(메타·Badge·unit)·B11(차트 전환 시 1건, 정렬·결측).

- [x] T051 [US1] `src/features/gpu-dashboard/components/TopRankList.tsx` 수정 — 입력 `items: TopRankItem[]`(0~5). 행: 이름(null → `-`), `allocationType`이 있을 때만 `TypeChip`, 메타 `역할: {role} | 배포영역: {deployZone} | 가상머신: {vmName ?? vmId}`(null → `-`), 값 `displayNumber(value)` + `unit ?? ''`. `value === null` 행은 값 `-` + 라벨 "미수집". 항목 수 < 5면 남는 자리는 **"-" 빈 행**(bg gray-10 유지, "미수집" 문구 없음). 주석 DIFF-013·014·015·017·022
- [x] T052 [P] [US1] `src/features/gpu-dashboard/components/TypeChip.tsx` 수정 — `type: string`을 받아 알려진 값(PassThrough·MIG·vGPU)은 기존 색, 그 외는 기본 색(`text-gray-600`)으로 원값 표시. `GpuAllocationType` 열거 의존 제거. 주석 DIFF-015
- [x] T053 [US2] `src/features/gpu-dashboard/components/TopRankChart.tsx` 수정 — 입력 `series: TrendSeries[]`. `LineChart` data는 timestamp 합집합을 오름차순으로 만들고 계열별 값을 채우되 **없는 시점은 `undefined`로 두어 끊김 표시**(`connectNulls`/보간 금지). `categoryKey='time'` = `formatHm(timestamp)`, `valueKeys` = 계열 `name ?? id`, 색은 `CHART_COLORS`. 범례형 툴팁 마크업 유지. 값 도메인은 `metric`이 UTILIZATION일 때만 `[0,100]`. 주석 DIFF-016·022
- [x] T054 [US2] `src/features/gpu-dashboard/components/TopRankCard.tsx` 수정 — props `{ kind, title, items, status, filter: AppliedFilter, range: AppliedRange }`. 내부 `view` 상태(리스트/차트) 유지. **`useGpuTrendsQuery(CARD_METRIC[kind].scope, metric, filter, range, view === 'chart')`를 카드 안에서 호출**(리스트 보기 요청 0건). 차트 보기: 로딩 문구 / 빈 배열 "표시할 데이터가 없습니다" / 오류 문구 + 다시 시도(`refetch`). 주석 DIFF-016·019
- [x] T055 [US1] `src/pages/dashboard/GpuDashboardPage.tsx` 수정(Top5 조합) — ①~④는 `data.vmGpuUtilizationTop`·`vmVramUtilizationTop`·`gpuUtilizationTop`·`gpuVramUtilizationTop`, ⑤⑥은 `useGpuRankingQuery('VRAM_USED'|'PEAK_VRAM', f, r)`. 카드별 `status`를 통합 쿼리(①~④)/개별 쿼리(⑤⑥)에서 계산해 전달. 주석 DIFF-013

**Checkpoint**: quickstart B9~B11 통과.

---

## Phase 13: User Story 4 — 임계값 설정 연결 (P4, 지원 범위만)

**Goal**: 서버 임계치를 초기값으로 표시하고 적용은 PUT, 취소는 draft 폐기. 활성 임계값 팝업은 제거.

**Independent Test**: quickstart B16(초기값·공용 안내·PUT body 3필드·토스트 1회·닫힘·재조회·취소 0건·400 유지).

- [x] T056 [US4] `src/features/gpu-dashboard/components/ThresholdPopup.tsx` 수정 — props에 `isSubmitting`, `notice`(공용 안내 문구) 추가. 본문 하단에 "이 설정은 모든 사용자에게 공통 적용됩니다." 1줄(11px gray-300, Figma 규칙 문구 아래). 적용 버튼 `isLoading={isSubmitting}`·`disabled`, 취소·닫기는 pending 중 차단. draft/적용/취소 분리는 Phase 1 그대로. 주석 DIFF-008
- [x] T057 [US4] `src/features/gpu-dashboard/components/SummaryCardRow.tsx` 수정(임계값 부분) — 팝업 대상을 카드2(유휴: `idleGpuUtil` 1슬라이더)·카드3(고활용: `highGpuUtil`·`highVramUtil` 2슬라이더)로 한정, 카드1 팝업 제거. 초기값은 `thresholds` 쿼리 데이터(로딩 중·오류 시 설정 아이콘 비활성). 적용 → `mutation.mutate({ idleGpuUtilization, highGpuUtilization, highVramUtilization }, { onSuccess: 닫기 })` — 변경하지 않은 필드도 서버 현재값으로 채워 3필드 전송. 실패 시 팝업 유지(토스트는 공통). 클라이언트 재집계 없음. 주석 DIFF-007·008
- [x] T058 [US4] `src/pages/dashboard/GpuDashboardPage.tsx` 수정(임계값 부분) — `useGpuThresholdsQuery()`·`useGpuThresholdMutation()`을 연결하고 로컬 `thresholds` useState·`DEFAULT_THRESHOLDS` 참조를 제거. 주석 DIFF-008

**Checkpoint**: quickstart B16(fetch 대체 200/400) 통과. 실서버 PUT은 승인 후.

---

## Phase 14: User Story 3 — 수동·자동 새로고침 연결 (P3)

**Goal**: 수동 새로고침은 필터 유지 + 새 기간으로 전체 재조회, 자동 갱신은 60초 타이머로 기간 이동, 이탈·비활성 탭·OFF 시 요청 없음.

**Independent Test**: quickstart B12(수동)·B13(자동 ON/OFF·hidden·이탈).

- [x] T059 [US3] `src/pages/dashboard/GpuDashboardPage.tsx` 수정(새로고침) — `handleRefresh = () => applyRange(new Date())`(필터 유지, 활성 쿼리는 새 key로 재조회, 차트 보기 카드 포함). 자동 갱신: `autoRefresh` useState(기본 `true`) + `useEffect`에서 `autoRefresh`가 true일 때만 `setInterval(tick, AUTO_REFRESH_INTERVAL_MS)`, `tick`은 `document.visibilityState === 'hidden'`이면 건너뛰고 아니면 `applyRange(new Date())`; cleanup에서 `clearInterval`. `refetchInterval`·중복 타이머 금지. 새로고침 아이콘은 통합 쿼리 `isFetching` 동안 disabled. 주석 DIFF-018
- [x] T060 [US3] `src/features/gpu-dashboard/components/DashboardFilterBar.tsx` 수정(새로고침 부분) — `isRefreshing` prop → `IconButton disabled`. 자동 갱신 `Switch`는 기본 켜짐 유지, `disabled` 없음(주기 확정됨). 성공 토스트 호출 없음. 주석 DIFF-018

**Checkpoint**: quickstart B12·B13 통과(B13은 60초·120초 대기 포함, hidden은 탭 전환으로 확인).

---

## Phase 15: 위젯별 로딩 · 빈 상태 · 미수집 · 오류 · 재시도 (Cross-cutting)

**Goal**: 7상태(로딩·갱신 중·유효한 0·미수집·조회 결과 없음·최초 오류·갱신 실패)를 위젯별로 구분하고 이전 데이터 유지 시 오래됨을 표시한다.

- [x] T061 `src/features/gpu-dashboard/model/widgetStatus.ts` 신규 + 각 위젯 컴포넌트 수정 — `WidgetStatus{ isPending; isFetching; isError; hasData; errorMessage?; lastUpdatedAt? }`와 `deriveWidgetStatus(query)` 헬퍼. `SummaryCard`: 최초 로딩 값 영역 innogrid `Skeleton`, 최초 오류 값 `-` + 섹션 상단 오류 문구 + `Button size=small` "다시 시도". `DistributionChartCard`·`TopRankCard`: 카드 안 로딩 문구 / 오류 문구 + 다시 시도. **갱신 실패(`isError && hasData`)**: 이전 데이터 유지 + 섹션 헤더에 `Badge color=neutral` "마지막 갱신 {HH:mm} · 갱신 실패". 조회 성공·자동 갱신 성공 토스트 없음, 401·403은 공통 client 결과만 표시(중복 알림 없음). 주석 DIFF-019·022
- [x] T062 상태 표시 검증(결과: quickstart §B 실행 기록)(브라우저, fetch 대체) — quickstart B7(0/null)·B9(5개 미만·미수집)·B14(갱신 실패 → 이전 값 + 배지, 다시 시도 1건)·B15(최초 실패 문구·403 "권한이 없어 조회할 수 없습니다."·토스트 0)·B17(옵션 오류). **일부 위젯만 실패**(순위 ⑤만 500) 시 나머지 위젯 정상 표시 확인. 결과를 `specs/003-gpu-dashboard/quickstart.md` §B 표에 기록

**Checkpoint**: B7·B9·B14·B15·B17 통과.

---

## Phase 16: 런타임 Mock 의존 제거 · 차이 주석 · 문서

- [x] T063 mock 계층 삭제 — `src/features/gpu-dashboard/model/fixtures.ts`·`getGpuDashboardData.ts`·`getFilterOptions.ts`·`hooks/useGpuDashboardData.ts` 삭제 후 `grep -rn "fixtures\|getGpuDashboardData\|getFilterOptions\|useGpuDashboardData\|DEFAULT_THRESHOLDS\|MOCK_" src` 0건 확인(테스트 fixture `__tests__/fixtures.ts`만 허용). **API 실패 시 대체 데이터를 제공하는 코드가 없어야 한다**(DIFF-001)
- [x] T064 DIFF 주석 전수 확인 — `src/features/gpu-dashboard`·`src/pages/dashboard/GpuDashboardPage.tsx`·`src/shared/api/{types,httpClient}.ts` 대상 `grep -rn "GPU-DASHBOARD-API-UI-DIFF" src`가 `specs/003-gpu-dashboard/contracts/api-query-contract.md` §10 매트릭스의 파일을 모두 포함하고(DIFF-001~022 전부), 형식 `<화면 요구> ↔ <API 근거> → <결정·제한>`을 따르며, 대응표에 없는 ID가 코드에 없는지 확인. 축약 표기(`DIFF-001·002`)는 grep 매칭이 안 되므로 코드에서는 ID를 완전 표기
- [x] T065 문서 갱신 — `specs/003-gpu-dashboard/quickstart.md` §B 실행 기록(B0 실측 1줄 포함), `specs/003-gpu-dashboard/contracts/api-contract.md` §7·§8에 T032 실측값·해소 항목 추기, `specs/003-gpu-dashboard/api-ui-differences.md`에 구현 반영 확인·미확정 잔여(Q-4·Q-6·Q-7, B-1~B-8), `specs/003-gpu-dashboard/research.md` R-009 U-1~U-11 판정, `specs/003-gpu-dashboard/spec.md` Status를 "Phase 2 구현 완료"(미검증 병기)로 갱신

---

## Phase 17: 회귀 테스트 · 빌드 검증

- [x] T066 빌드·린트·금지 사항 — `npx tsc -b`, `npm run lint`, `npm run build` 0 오류. `grep -rn -E "(^|[^e])fetch\(|axios|https?://|Math\.random|refetchInterval|useSyncExternalStore" src/features/gpu-dashboard src/pages/dashboard/GpuDashboardPage.tsx` 0건, `figma.com/api/mcp/asset` 0건(Phase 1 규칙 유지)
- [x] T067 quickstart §B(B13 hidden tick·페이지 이탈 후 0건은 미검증 — quickstart 기록) 조회·필터·갱신 브라우저 검증 — B1(진입 5건·trends 0·from/to 동일)·B2(정규화 요청 0건)·B3(직렬화 형식)·B4(3초 지연 대체 후 빠른 필터 변경 → 늦은 응답 미표시)·B5·B6·B8·B10·B11(차트 전환 1건, 재전환 0건, 결측 끊김)·B12(수동 새로고침 `to` 갱신)·B13(자동 60초 ON, OFF 120초 0건, hidden tick 생략, 이탈 후 0건)을 확인하고 `specs/003-gpu-dashboard/quickstart.md` §B 표에 기록. **미검증 항목은 `[ ]` 유지**
- [ ] T068 회귀 단위 테스트(T034 승인 시) `npm test` — T041·T043에 추가: 인증 오류 분류(`ApiError 403` → forbidden, 재시도 없음), `CARD_METRIC` 6장 매핑 고정, `mapDashboard`가 `thresholds`·`dataSource`를 화면 모델로 노출하지 않음, 임계치 요청 body가 3필드 전체. 승인 없으면 `[ ]` 유지하고 완료 보고에 명시
- [ ] T069 실서버 임계값 저장 검증(B16 실서버) — **사용자 승인 후** 현재 값을 GET으로 기록 → 값 1 변경 PUT → 토스트·재조회 확인 → **원래 값으로 PUT 원복** → `specs/003-gpu-dashboard/quickstart.md` §B B16 행에 기록. 미승인 시 `[ ]` 유지
- [x] T070 완료 보고 — 연동한 API·조회 시점, AI가 변경한 화면·규칙과 근거(카드1·카드2·Peak 보조·임계값 공용·자동 갱신 60초), 상태 표시 규칙, 차이 주석 위치, 미검증·미확정 항목(Q-4·Q-6·Q-7, B-1~B-8, 미승인 테스트), 검증 결과를 `specs/003-gpu-dashboard/quickstart.md` §B·`api-ui-differences.md` 기준으로 정리

---

## Dependencies & Execution Order (Phase 2)

- **Phase 8** T032(로그인 필요) → T033 ∥ T034. T032가 계약 변경을 발견하면 문서 갱신 후 Phase 9
- **Phase 9** T035 → T036 → (T037 ∥ T038) → T039 → T040 → (T041 ∥ T042) → T043 → T044 → T045. T041·T043은 T034 승인 후
- **Phase 10** T046(T042·T044 후) → T047
- **Phase 11** T048 ∥ T049(T036·T037 후) → T050(T044·T046 후)
- **Phase 12** T051 ∥ T052 → T053 → T054(T044·T053 후) → T055(T050 후)
- **Phase 13** T056 → T057(T048 후) → T058(T045 후)
- **Phase 14** T059(T050·T055 후) → T060
- **Phase 15** T061(T048·T049·T054 후) → T062(브라우저)
- **Phase 16** T063(T050·T055·T058·T059 후 — 마지막 참조 제거 뒤) → T064 → T065
- **Phase 17** T066 → T067 → T068(T034 승인 시) → T069(승인 시) → T070

**같은 파일 순차 수정 주의**: `GpuDashboardPage.tsx`(T046·T050·T055·T058·T059), `SummaryCardRow.tsx`(T048·T057), `DashboardFilterBar.tsx`(T047·T060)는 병행 금지.

### Parallel Opportunities

- Phase 8: T033 ∥ T034
- Phase 9: T037 ∥ T038, T041 ∥ T042
- Phase 11: T048 ∥ T049 / Phase 12: T051 ∥ T052

---

## Implementation Strategy (Phase 2)

**MVP(API) = Phase 8~11 (T032~T050)**: 계약 실측 + 기반 계층 + 필터·요약·분포 연결. 이 시점에 실데이터 요약·분포 데모 가능(Top5는 mock 잔존).

**증분 순서**: Top5·시계열(T051~T055) → 임계값(T056~T058) → 새로고침(T059~T060) → 상태 표시(T061~T062) → Mock 제거·주석·문서(T063~T065) → 검증(T066~T070).

### 주의

- **미지원·미검증 항목은 완료 처리하지 않는다** — 테스트 러너 미승인·실서버 PUT 미승인·B13 대기 미수행은 `[ ]`와 완료 보고 명시.
- 계약에 없는 endpoint·필드 사용 금지, 데이터 생성(유추·보간·재계산·가짜 시계열) 금지, fixture는 테스트 전용.
- 조회 성공·자동 갱신에 토스트 없음. 임계치 PUT만 공통 토스트.
- 물리 GPU·MIG/vGPU를 클라이언트에서 합산하지 않는다(서버 값 그대로).

---

## Notes (Phase 2)

- 추가 39 태스크(T032~T070): Setup 3 · Foundational 11 · US3 필터 2 · US1 요약·분포 3 · US1/US2 Top5 5 · US4 임계값 3 · US3 새로고침 2 · 상태 2 · Mock·주석·문서 3 · 검증 5
- [P] 6건: T033, T037, T038, T041, T043, T052
- Phase 1 태스크 T001~T031과 완료 체크는 변경하지 않는다(이력 보존)
