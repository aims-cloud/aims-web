# Research: 자원 탐색기 확장 — GPU 관측·진단

**Date**: 2026-09-02 | **Spec**: [spec.md](./spec.md)

spec 단계(2026-09-01)에 수행한 Figma 전수 조사와 plan 단계 컴포넌트 검증을 통합 기록한다. NEEDS CLARIFICATION 없음(spec Clarifications 5건 확정 — 기본값 3 + 사용자 확정 2).

## R-00. Figma 조사 이력 — spec 화면 인벤토리 전 노드 확인 완료

| 방법 | 노드 |
|---|---|
| get_metadata (구조·hidden — 분할 추출) | 루트 10:77078(315KB)·10:46611(98KB) 로컬 분석 — 화면·패널·라벨·hidden 버튼 판별 |
| get_screenshot | vm 계열 10:47114·10:46612·10:46787·10:46948 / 패널 화면 10:81578·10:82936·10:82148·10:82512 / 독립 패널 10:81986·10:83559 / 가이드 10:83962 |
| get_design_context (텍스트·구조 확정) | 라벨 4종(10:77812·10:47110·10:47112·10:47345), Clocks 단일 패널 10:82856(전문), 상태 요약 카드 세트 10:81688(전문 — 카드 4종 라벨·상태 색 토큰) |

hidden 확인: 전 패널의 하단 "모달 버튼 조합" hidden → 렌더하지 않음(spec 명시). 10:82856 export 1×1 실패 반복 → design_context로 대체 확인(내용 확정, 시각은 카테고리 변형과 동일 구조).

## R-01. 구조 — `features/resource-explorer` 확장 (신규 feature 없음)

**Decision**: 008 feature 내부에 추가한다 — `types/explorer.ts` 확장, `model/fixtures.ts`에 vm·GPU 관측 fixture 추가, `components/`에 vm 화면 4종+패널 5종+상태 카드 교체 컴포넌트. 라우트·AppLayout·Navigation 무변경(사용자 지시 4).

**Rationale**: 같은 페이지(트리 선택 전환)의 화면 추가 — 도메인 동일. 별도 feature로 나누면 트리·페이지 분기가 feature 경계를 넘는다.

## R-02. ViewModel — 자원별 분리 + 판별 유니언 (사용자 지시 11·12)

**Decision**: vm 계열은 노드 타입을 재사용하지 않고 **자원별 타입**으로 정의하되, 구조가 동형인 곳만 공유 타입을 참조한다.

- `VmSummaryViewModel` = 노드와 동형(이름·별칭·상태·IP·지표 3종) → **기존 `NodeSummaryViewModel`을 `ResourceSummaryViewModel`로 개명하지 않는다**(008 코드 최소 변경 — constitution V). vm 요약은 같은 필드 구성의 별도 인터페이스로 선언하고 `NodeListSection`은 구조적 타이핑으로 그대로 받는다(TS 구조 호환 — 이름 변경 불필요).
  - 재검토: 구조가 100% 동일하므로 **type alias**(`type VmSummaryViewModel = NodeSummaryViewModel`)는 "무리한 단일 타입 합침"이 아니라 동형 별칭 — 목록 컴포넌트 재사용과 정합. 채택.
- 패널 데이터는 discriminated union으로: `HealthCardState.status: 'normal' | 'count' | 'warning' | 'critical' | 'stopped'`(FR-009), `XidInterpretation = { kind: 'candidates', notice, candidates[] } | { kind: 'single', reason, immediateAction, investigation, precisionGuide }`(FR-017 두 변형), `GpuCollectHealth = 'healthy' | 'failed' | 'no-data'`.
- 사이드패널 열림 상태: `type OpenPanel = { kind: 'collect' | 'pcie' | 'clocks' | 'xid'; scope: { type: 'category' } | { type: 'instance'; gpuId: string } } | null` — Clarifications(인스턴스 스코프 필터) 반영.

## R-03. 사이드패널 — 대응 컴포넌트 부재, 직접 구현

**Decision**: 우측 780px 고정 오버레이 패널은 innogrid-ui 46종에 대응 없음(Drawer/SidePanel/Sheet 부재 — list_components 재확인). Modal은 중앙 다이얼로그로 형태 불일치. **직접 구현**: `absolute right-0 top-0 h-full w-[780px] bg-white shadow + X(IconButton 아님 — Figma '모달 닫기' 24px 아이콘, 기존 asset 필요 여부 확인) + overflow-y-auto 본문`. 페이지 콘텐츠 영역 기준 오버레이(Figma: GNB 아래 화면 우측 전체 높이).

**Rationale**: design-system rule의 "대응 부재 시 직접 구현 허용" — 부재 확인 완료. 닫기 버튼은 단순 X 버튼(24px) — Figma '모달 닫기' 아이콘 asset 다운로드.

## R-04. XID 목록 — innogrid-ui **Accordion** 채택

**Decision**: `Accordion`(single) 사용 — `components[].label: ReactNode`(설치본 SingleAccordionProps 확인)로 Figma 헤더(XID 번호 칩·GPU 이름·우측 상대 시각)를 구성하고 `component`에 펼침 본문(발생 컨텍스트·오류 내용·정밀 진단·링크)을 넣는다. Figma는 한 항목만 펼친 예시 — 단일 펼침(Accordion 기본 collapsible)과 부합.

**Alternatives**: MultiAccordion(다중 펼침) — Figma 근거상 판별 불가, 단일 예시를 따름. 직접 구현 — 대응 컴포넌트 존재로 금지.

**이월(R-10a)**: Accordion 내장 헤더 시각(높이·화살표 위치)이 Figma XID 행(42px·우측 chevron)과 일치하는지 실행 대조.

## R-05. 매트릭스 표(PCIe 현황·Clocks 활성 이벤트) — 직접 구현

**Decision**: 좌측 라벨 열(bg-gray-10 고정 180px) + GPU 동적 열의 전치 매트릭스는 Table(행 데이터·가상 스크롤·정렬 지향)과 책임이 다르고 KeyValueTable(2쌍 고정)과도 다름 → div 기반 직접 구현(`PanelMatrix` — 셀은 텍스트 또는 체크 아이콘). Figma 10:82856 design_context의 보더·행높이 42px 구조를 그대로 따른다.

## R-06. 신규·재사용 innogrid-ui 검증표

| Figma 요소 | 컴포넌트 | MCP 근거 | 설치본(0.0.54) |
|---|---|---|---|
| XID Error 상세 목록 | **Accordion**(single) | props 9건(label 노드 허용·value/onValueChange 제어·testid) | exports/feedback.d.ts ✔ label: ReactNode ✔ |
| PCIe 증가 추이 차트 | **LineChart** | 003·008 실사용 | ✔ |
| vm 개요 그래프·카드·정보 | 008 컴포넌트 재사용(MetricCard·SeriesChart 패턴·SectionCard·KeyValueTable) | 008 검증 | ✔ |
| vm 그룹 화면 | 008 NodeGroupOverview 구성 재사용(카드+Top5+목록+알람 탭) | 008 검증 | ✔ |
| GPU 인스턴스 목록 | **Table**(정렬·페이지네이션) | 기검증 | ✔ |
| 수집 상태·라이선스·시스템 상태 칩 | **Badge** 래퍼 | 기검증 | ✔ |
| 상태 카드 ⓘ | 기존 health-info asset | 008 | ✔ |
| 사이드패널·매트릭스·수집 카드·지표 체크리스트·XID 후보 카드 | 직접 구현(R-03·R-05·R-07) | 부재 확인 | — |

## R-07. 직접 구현 허용 대상 (46종 대조 부재 확인)

1. **사이드패널 셸**(R-03) — `SidePanel.tsx`(제목·X·본문 슬롯).
2. **패널 매트릭스**(R-05) — `PanelMatrix.tsx`.
3. **패널 섹션 제목**(● 불릿 + 16px SemiBold — 10:82856) — 패널 내 단순 요소.
4. **GPU별 수집 상태 카드**(상태 점 3색+필드 3개 — 10:81578) — 카드 부재 기확인.
5. **수집 지표 체크리스트**(✅/❌ 2열 — 10:81986) — 부재.
6. **XID 후보 카드·안내 박스·원인 칩**(10:82936) — 원인 칩은 회색/붉은 소형 칩 — Badge color 7종으로 표현 가능하면 Badge, 시각 불일치 시 TypeChip 선례의 직접 pill(구현 시 판정, R-10b).
7. **상태 요약 카드 상태 확장**(FR-009 5종) — 008 GpuHealthSummary의 카드를 상태 driven으로 교체(warning 배경·critical 배경·stopped ⊘ 아이콘·hover·onClick).

## R-08. 트리 유형 칩 — Tree 컴포넌트 제약으로 **미표시** (spec FR-002와 차이)

**Decision**: `TreeAdapterConfig.label`은 `string | (item)=>string` 전용(설치본 재확인), 라벨 뒤 커스텀 노드 슬롯 없음(treeNodeIcon은 라벨 앞 아이콘 전용) → vm GPU 트리 항목의 PassThrough/MIG 칩(10:47114)은 **렌더 불가**. 임의 텍스트 병기("GPU 01 (PassThrough)")는 Figma에 없는 표현을 창작하므로 하지 않는다. 유형 정보는 GPU 인스턴스 목록의 "타입" 컬럼과 인스턴스 상세 "타입" 필드로 제공된다.

**처리**: plan Complexity Tracking에 기재 + 완료 보고에서 사용자에게 명시(디자인 시스템에 트리 라벨 노드 슬롯 추가 요청 여지).

## R-09. 상태 카드 fixture 배치 (FR-009 5종·수집 3종·XID 2변형 재현 지도)

| 상태 | 재현 위치 |
|---|---|
| 카드 normal(정상)·count(개수)·warning(노랑 1개) | 노드 GPU 카테고리(10:45444 기존 partial 세트 유지 — 수집 상태 normal·ECC count·PCIe warning·Clocks normal) |
| 카드 critical(빨강) | GPU 01 인스턴스(기존 critical 세트 — PCIe critical) |
| 카드 stopped(중지 ⊘) | GPU 02 인스턴스 카드 중 1개(Clocks)를 stopped로 변경 |
| 수집 Healthy/Failed/NO DATA | 수집 상태 패널(카테고리) GPU별 카드 3건 — Figma 예시 그대로 |
| XID candidates/single | XID 패널 Accordion 항목 1(candidates)·항목 2(single) — 항목 3은 접힘 유지 |

## R-10. 구현 단계 이월 확인 항목 — 구현에서 전부 확정 (2026-09-02)

| ID | 항목 | 확인 결과 |
|---|---|---|
| R-10a | Accordion 내장 헤더 시각 | 실행 대조 통과 — label 노드(XID 코드·GPU·우측 상대 시각)와 우측 chevron이 Figma XID 행 구조와 일치. 펼침/접힘·단일 펼침(collapsible) 동작 확인 |
| R-10b | XID 원인 칩 | Badge 미사용 — Figma 칩은 붉은 소형 pill(연분홍 배경·빨강 글자)로 Badge 7색과 형태가 달라 직접 pill(`bg-red-500/10 text-red-500`, TypeChip 선례)로 구현, 렌더가 10:82936과 일치 |
| R-10c | 사이드패널 오버레이 | 페이지 콘텐츠 영역 기준 `absolute right-0 h-full w-[780px]` + 좌측 그림자 — Figma(GNB 아래 전체 높이) 대조 통과 |
| R-10d | 패널 X 아이콘 | Figma '모달 닫기'(10:81988) 원본 SVG 저장(panel-close.svg) |
| R-10e | vm 계열 카드 아이콘 | 전부 008 기존 asset 재사용으로 충당(card-vm·card-utilization·card-network·card-pie·card-gpu-chip·card-power·card-temperature·card-fan). 신규 다운로드: panel-close·health-stopped(중지 ⊘)·clocks-check(#A53FF4 활성 체크)·metric-uncollected(빨강 X 원) 4종 |

**구현 중 보정 2건**: ① 수집 상태 단일 변형의 상태 칩을 health 기반 색(healthy=important·failed=error·no-data=neutral)으로 — 고정 초록이면 "실패"에 초록 칩이 되는 모순(렌더 대조에서 발견). ② 미수집 지표 아이콘을 health-error(느낌표)에서 Figma 원본 metric-uncollected(X 원)로 교체.

## R-11. User Story → Figma → 컴포넌트 → fixture 연결 (사용자 지시 9)

| US | Figma | 컴포넌트 | fixture 상태 |
|---|---|---|---|
| US1 | 10:47114 트리 | fixtures.ts defined 전환(+ 칩 미표시 R-08) | EXPLORER_TREE_ITEMS 수정 |
| US2 | 10:47114/46612/46787/46948 | VmGroupOverview(008 구성 재사용)·VmOverview·VmGpuGroupOverview·VmGpuInstanceDetail | VM_SUMMARY·VM_DETAIL·VM_GPU_GROUP·GPU_INSTANCE_* |
| US3 | 10:46612 그래프·탭 | SeriesChart 재사용·Tabs·EmptyTabContent | VM_DETAIL.summarySeries |
| US4 | 10:83962 카드·10:81578·10:81986 | HealthSummaryCard(교체)·SidePanel·CollectStatusPanel(2변형) | HealthCardState·GpuCollectStatus 3종 |
| US5 | 10:82148·10:82512·10:82856 | PcieReplayPanel(PanelMatrix+LineChart)·ClocksEventPanel(2스코프) | PcieReplayStat·ClocksEventStatus |
| US6 | 10:82936·10:83559 | XidErrorsPanel(Accordion+후보 카드/단일 해석) | XidErrorEntry 2변형 |
| US7 | 10:46787 목록·카드 상태 | Table 정렬·페이지네이션·R-09 배치 | GPU_INSTANCE_ITEMS·stopped 카드 |
