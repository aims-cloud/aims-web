# Tasks: 자원 탐색기 확장 — 자원별 개요·모니터링과 GPU 관측·진단

**Input**: Design documents from `/specs/009-gpu-observability/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: 자동화 테스트 미요청 — 검증은 quickstart.md 수동 절차(브라우저 vs Figma 대조 + 008 회귀).

**Organization**: User Story별 페이즈. 공유 기반(타입·vm fixture·트리 전환·패널 공용 셸)은 Foundational에 격리. 008 feature(`src/features/resource-explorer/`) 내부 확장 — 라우터·shared 무변경.

## Format: `[ID] [P?] [Story] Description`

## Path Conventions

- Feature: `src/features/resource-explorer/`
- 문서 근거: research.md R-00~R-11, contracts/ui-contract.md, data-model.md

---

## Phase 1: Setup

- [X] T001 Figma 원본 asset 보강 in `src/features/resource-explorer/assets/` — 패널 닫기 X 아이콘(Figma '모달 닫기' 24px, 10:81988)을 download_assets로 저장(panel-close.svg). vm 화면 카드·정보 아이콘은 008 기존 asset 재사용을 우선하고 렌더 대조에서 부족분만 추가(R-10d·e — 다운로드 불가 항목은 구현 노트 기록)

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: 이 페이즈 완료 전 스토리 작업 시작 금지

- [X] T002 ViewModel 확장 in `src/features/resource-explorer/types/explorer.ts` — data-model.md 전 항목: VmSummaryViewModel(동형 별칭)·VmDetailViewModel·VmGpuGroupViewModel·GpuInstanceItemViewModel(gpuType 'PassThrough'|'MIG')·GpuInstanceDetailViewModel·HealthCardViewModel(status 5종 유니언)·OpenPanel/PanelScope·GpuCollectHealth·CollectOverviewViewModel·GpuCollectStatusViewModel·PcieReplayViewModel·ClocksEventViewModel·XidInterpretation(2변형 판별 유니언)·XidErrorEntryViewModel·XidSummaryViewModel. 008 GpuHealthSummaryViewModel.cards를 HealthCardViewModel[]로 교체(any 금지)
- [X] T003 fixture 확장 1부 in `src/features/resource-explorer/model/fixtures.ts` — ① 트리 vm 계열 defined 전환(group-vm·vm-01·vm-gpu·vm-gpu-01·vm-gpu-02 → true, vm 나머지 카테고리는 false 유지 — FR-001) ② VM_SUMMARY_FIXTURES(8건 내외, 트리 vm resource와 id 일치… 트리에 vm-01만 있으므로 트리에 vm-02~ 추가해 목록과 정합 — FR-020) ③ VM_DETAIL·VM_GPU_GROUP(items 2건: PassThrough·MIG 혼합)·GPU_INSTANCE_DETAIL(2건) ④ vm 참조 알람 fixture 추가(vm 그룹 알람 탭 스코프). 기존 노드 fixture는 HealthCard 이관 외 수정 금지(SC-005)
- [X] T004 [P] 사이드패널 셸 in `src/features/resource-explorer/components/SidePanel.tsx` — 우측 780px 오버레이·좌측 그림자·제목 20px Bold·우상단 X(panel-close.svg)·overflow-y-auto 본문·하단 버튼 없음 (R-03, 10:82856 구조)
- [X] T005 [P] 패널 매트릭스 in `src/features/resource-explorer/components/PanelMatrix.tsx` — 좌측 라벨 열(bg-gray-10·180px)+동적 GPU 열, 행 42px, 헤더 행(항목·GPU 라벨), 셀 ReactNode (R-05, 10:82856 보더 구조)
- [X] T006 [P] 패널 섹션 제목·SeriesChart 공용화 — `src/features/resource-explorer/components/PanelSection.tsx`(● 불릿+16px SemiBold 제목+본문, R-07-3) 신규, NodeOverview 내부 SeriesChart 함수를 `src/features/resource-explorer/components/SeriesChart.tsx`로 추출(NodeOverview import 교체 — 동작 불변)

**Checkpoint**: 타입·fixture·패널 공용 부품 준비 완료

---

## Phase 3: User Story 1 - 자원 트리 탐색 확장 (Priority: P1) 🎯 MVP

**Goal**: vm 계열 트리 선택 → 화면 전환 경로 개통(FR-001~003), 노드 계열 회귀 없음

**Independent Test**: quickstart A — vm 계열 선택·헤더 경로·미정의 카테고리 빈 상태·008 회귀

- [X] T007 [US1] 페이지 vm 계열 분기 골격 in `src/pages/ResourceExplorerPage.tsx` — resolveExplorerTarget 결과의 vm 계열(kind resource-group/resource/metric-category/metric-item, group-vm 계열 id)을 화면 컴포넌트 연결 전 임시 빈 상태로 분기하고 헤더 경로 "(가상머신)" 표기 확인(explorerTree.ts의 headerTitle 기반 — 수정 불필요 예상, 어긋나면 buildPath 보정)
- [X] T008 [US1] quickstart A 실행 검증 — vm 그룹·vm 01·vm GPU·GPU 01/02 선택 전환, vm CPU·Disk 등 빈 상태 유지, 노드 계열 전 화면 회귀 스모크. 트리 유형 칩 미표시(plan Complexity — R-08)를 확인하고 기록

**Checkpoint**: vm 계열 진입 경로 완성(MVP)

---

## Phase 4: User Story 2 - 자원 종류별 개요·기본 정보 (Priority: P1)

**Goal**: vm 화면 4종 (10:47114·10:46612·10:46787·10:46948)

**Independent Test**: quickstart B — 화면별 카드·목록·Key-Value 구성 대조

- [X] T009 [US2] NodeTopFive 제목 주입 in `src/features/resource-explorer/components/NodeTopFive.tsx` — SectionCard 제목 "노드 Top 5" 하드코딩을 `title` prop(기본값 유지)으로 확장(vm 재사용 — Clarifications Q2, 기존 노드 화면 불변)
- [X] T010 [US2] 가상머신 그룹 개요 in `src/features/resource-explorer/components/VmGroupOverview.tsx` — Tabs [개요·알람], MetricCard 4종(가상머신 수=vm fixture 집계·Running·Stop·Error — 기존 카드 아이콘 재사용), NodeTopFive(title "가상머신 Top 5")+NodeListSection(title "가상머신 목록", onSelectVm) 재사용, 알람 탭 AlarmHistoryTab(vm 스코프 알람 주입) (FR-004)
- [X] T011 [P] [US2] 개별 가상머신 개요 in `src/features/resource-explorer/components/VmOverview.tsx` — Tabs [개요·모니터링(빈 상태)], 주요 지표 MetricCard 5종(VRAM 없음)+최근 업데이트, SectionCard "모니터링 요약"+SeriesChart 6종 2열, SectionCard "가상머신 정보"(Q3 제목 교정)+KeyValueTable 11필드(시스템 상태 Badge·가상 시스템명 링크 시각·우측 장식) (FR-005, 10:46612)
- [X] T012 [P] [US2] 가상머신 GPU 그룹 in `src/features/resource-explorer/components/VmGpuGroupOverview.tsx` — Tabs [개요·모니터링(빈 상태)], MetricCard 6종, SectionCard "GPU 인스턴스 목록"+Table 7컬럼(타입 텍스트·수집 상태 Badge·정렬·페이지네이션·grid h-[604px]) (FR-006, 10:46787)
- [X] T013 [P] [US2] GPU 인스턴스 상세 in `src/features/resource-explorer/components/VmGpuInstanceDetail.tsx` — Tabs [개요·모니터링(빈 상태)], MetricCard 6종, SectionCard "가상머신 할당 정보"+KeyValueTable 7필드(라이선스 Badge "활성화"·vm 링크 시각), SectionCard "GPU 기본 정보"+KeyValueTable 6필드 (FR-007, 10:46948)
- [X] T014 [US2] 페이지 연결·검증 in `src/pages/ResourceExplorerPage.tsx` — T007 임시 분기를 실제 컴포넌트로 교체, quickstart B 실행(Figma 4화면 대조, 카드 아이콘 부족분 T001 노트 처리)

**Checkpoint**: vm 계열 화면 완성

---

## Phase 5: User Story 3 - 개요/모니터링 탭 관측 지표 (Priority: P1)

**Goal**: vm 그래프·탭 구성·알람 스코프 검증 (구현 대부분 US2에 포함 — 검증 중심)

**Independent Test**: quickstart C

- [X] T015 [US3] quickstart C 실행 검증 — vm 01 모니터링 요약 그래프 6종(LineChart, % valueDomain), 탭 구성(그룹 [개요·알람]/나머지 [개요·모니터링] 빈 상태 — FR-008), vm 그룹 알람 탭이 vm 참조 알람만 표시(스코프). 어긋나면 해당 컴포넌트 보정 후 재검증

**Checkpoint**: P1 관측 지표 완성

---

## Phase 6: User Story 4 - GPU별 데이터 수집 상태 (Priority: P1)

**Goal**: 상태 카드 교체(5종·hover·클릭) + 수집 상태 패널 2변형 (10:83962·10:81578·10:81986)

**Independent Test**: quickstart D

- [X] T016 [US4] fixture 확장 2부 in `src/features/resource-explorer/model/fixtures.ts` — 기존 GPU health cards를 HealthCardViewModel[]로 이관(카테고리: collect normal·ecc count·pcie warning·clocks normal / GPU 01: pcie critical 포함 / GPU 02는 US7에서 stopped 조정), CollectOverview·GpuCollectStatus 3건(healthy/failed/no-data — Figma 예시 값)·단일 변형용 metrics 체크리스트(11/12·✅5/❌2)
- [X] T017 [US4] 상태 요약 카드 교체 in `src/features/resource-explorer/components/GpuHealthSummary.tsx` — HealthCardViewModel 기반 status 5종 시각(normal 초록 체크·count 값·warning 노랑 배경/보더·critical 빨강·stopped 회색 ⊘), hover 커서, `onOpenPanel?(kind)` 클릭 배선(FR-009·010). GpuOverview·GpuDetail의 health props 타입 추종 수정
- [X] T018 [US4] 수집 상태 패널 in `src/features/resource-explorer/components/CollectStatusPanel.tsx` — SidePanel+scope 분기: category=요약 표(PanelMatrix 또는 KeyValue 2열)+GPU별 상태 카드(점 3색), instance=GPU 정보 표+PanelSection "수집 지표 상세" 체크리스트(✅/❌ 아이콘 — health-check/기존 asset 재사용, 부족 시 T001 보강) (FR-013·014)
- [X] T019 [US4] 페이지 패널 상태·배선 in `src/pages/ResourceExplorerPage.tsx` — `openPanel: OpenPanel` useState, setSelectedId 시 null(트리 전환 닫기), GpuOverview·GpuDetail에 onOpenPanel 전달(카테고리/인스턴스 스코프), `{openPanel?.kind === 'collect' && <CollectStatusPanel …/>}` 렌더. quickstart D 실행 검증

**Checkpoint**: 수집 상태 관측 완성

---

## Phase 7: User Story 5 - GPU 이상 지표 세부·추이 (Priority: P2)

**Goal**: PCIe·Clocks 패널 (10:82148·10:82512·10:82856)

**Independent Test**: quickstart E

- [X] T020 [P] [US5] fixture 추가 in `src/features/resource-explorer/model/fixtures.ts` — PcieReplayViewModel(GPU-01 847/+12/+38·GPU-02 53/+0/+1 + 추이 시리즈 2개)·ClocksEventViewModel(이벤트 9종 Figma 순서, GPU-01 활성 6종·GPU-02 GPU_IDLE, 상세 안내 카드 2건)
- [X] T021 [P] [US5] PCIe 패널 in `src/features/resource-explorer/components/PcieReplayPanel.tsx` — PanelSection "GPU별 현황"+PanelMatrix(누적값·최근 1시간·최근 24시간), PanelSection "증가 추이 (최근 24시간)"+LineChart 다중 시리즈(범례·"단위: 회/h" 표기). scope instance면 해당 GPU 필터(Clarifications) (FR-015)
- [X] T022 [P] [US5] Clocks 패널 in `src/features/resource-explorer/components/ClocksEventPanel.tsx` — PanelSection "활성 이벤트 현황"+PanelMatrix(체크 아이콘 셀), category="GPU별 상세 안내" 카드들/instance=1열+"상세 안내" 1건 (FR-016, 10:82856 구조)
- [X] T023 [US5] 페이지 배선·검증 in `src/pages/ResourceExplorerPage.tsx` — pcie·clocks 패널 렌더 분기 추가, quickstart E 실행(카드 노랑 강조·매트릭스 값·차트·스코프 필터 대조)

**Checkpoint**: 이상 지표 드릴다운 완성

---

## Phase 8: User Story 6 - XID Error 진단 (Priority: P2)

**Goal**: XID Errors 패널 — Accordion+해석 2변형 (10:82936·10:83559)

**Independent Test**: quickstart F

- [X] T024 [P] [US6] fixture 추가 in `src/features/resource-explorer/model/fixtures.ts` — XidSummaryViewModel(총 3건·"3시간 전") + 항목 3건: 항목1 candidates(안내 문구+후보 2: "손상되거나 잘못된 푸시 버퍼 스트림"/"GPU 세마포어 타임아웃"+원인 태그들 — Figma 문구 그대로), 항목2 single(발생 이유·즉시 조치·원인 조사·정밀 진단 — placeholder는 예시 문장 대체, FR-018), 항목3 candidates(접힘 확인용)
- [X] T025 [US6] XID 패널 in `src/features/resource-explorer/components/XidErrorsPanel.tsx` — SidePanel+요약 표+innogrid-ui **Accordion**(label 노드: XID 코드 칩+GPU 라벨+우측 상대 시각 / component: PanelSection "발생 컨텍스트" 카드 2(재발 빈도·워크로드)+"오류 내용" interpretation 분기(candidates: 안내 박스+후보 카드+원인 칩 — Badge 우선, 불일치 시 직접 pill R-10b / single: 발생 이유·즉시 조치·원인 조사 문단+정밀 진단 회색 박스)+"XID Errors 자세히 보기" 링크 시각). scope instance면 해당 GPU 항목만 (FR-017)
- [X] T026 [US6] 페이지 배선·검증 in `src/pages/ResourceExplorerPage.tsx` — HealthCardKind 'ecc' 클릭 → xid 패널 매핑(Clarifications Q1), quickstart F 실행(Accordion 펼침/접힘·2변형·링크 무동작·R-10a Accordion 시각 판정 기록)

**Checkpoint**: 진단 흐름 완성

---

## Phase 9: User Story 7 - 목록 탐색·예외 상태 (Priority: P3)

**Goal**: 정렬·페이지네이션·카드 5종 상태 완비 (R-09 배치)

**Independent Test**: quickstart G

- [X] T027 [US7] stopped 상태 배치 in `src/features/resource-explorer/model/fixtures.ts` — GPU 02 인스턴스 health cards 중 clocks를 stopped("중지")로 조정, GPU 02 상태 요약 level은 normal 유지(카드 상태와 요약 문구 독립 — Figma 가이드 기준)
- [X] T028 [US7] quickstart G 실행 검증 — GPU 인스턴스 목록 정렬·페이지네이션, 카드 5종 상태 각 1곳 이상 렌더(카테고리 normal·count·warning / GPU 01 critical / GPU 02 stopped), vm 그룹 목록 검색·필터·빈 상태(008 동일). 어긋나면 fixture·컴포넌트 보정

**Checkpoint**: 전 스토리 완성

---

## Phase 10: Polish & Cross-Cutting

- [X] T029 `npm run lint`·`npm run build` 통과 확인 (repo 루트 — 실패 시 수정 후 재실행)
- [X] T030 잔존물 검사 — `grep -r "figma.com/api/mcp" src/` 0건, 전 화면·패널 순회 콘솔 오류 0건, 성공 메시지·자동 갱신류 부재(FR-019)
- [X] T031 quickstart A~H 전체 재검증 + R-10a~e 판정을 `specs/009-gpu-observability/research.md`에 기록 + 008 화면 회귀 최종 확인(SC-005) + 트리 칩 미표시(Complexity) 완료 보고 명시

---

## Dependencies & Execution Order

- **Phase 1 → 2**: T001(X 아이콘)은 T004(SidePanel)의 전제. T002(types) → T003(fixtures) 순차, T004·T005·T006은 T002 이후 병렬
- **US1(P3단계)**: Foundational 이후 — 이후 모든 스토리의 진입 경로
- **US2**: US1 이후. T009(NodeTopFive prop) → T010, T011~T013 병렬(서로 다른 파일), T014가 수렴
- **US3**: US2 이후(검증 중심)
- **US4**: US1 이후 독립 가능하나 페이지 파일 충돌상 US2 이후 순차 권장. T016 → T017 → T018 → T019
- **US5·US6**: US4 이후(패널 상태·onOpenPanel 배선 의존). T020~T022 병렬 후 T023, T024 → T025 → T026
- **US7**: US4 이후(카드 상태 구조 의존)
- **fixtures.ts를 만지는 태스크(T003·T016·T020·T024·T027)는 같은 파일 — 스토리 간 병렬 금지, 순차 수행**
- **ResourceExplorerPage.tsx를 만지는 태스크(T007·T014·T019·T023·T026)도 순차**

## Implementation Strategy

MVP = Phase 1~3(US1 진입 경로). 이후 P1(US2→US3→US4) → P2(US5→US6) → P3(US7) 순 증분. 각 Checkpoint에서 quickstart 해당 절 실행. 008 회귀 스모크는 US1과 Polish에서 2회.
