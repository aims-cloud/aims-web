# UI Contract: 자원 탐색기 확장 — GPU 관측·진단

**Date**: 2026-09-02 | 컴포넌트 간 props 계약. 타입 상세는 [data-model.md](../data-model.md).

## 페이지 (기존 수정)

### ResourceExplorerPage

- 상태 추가: `openPanel: OpenPanel`(초기 null). `setSelectedId` 시 `openPanel`을 null로(트리 전환 시 패널 닫기 — spec Assumptions).
- 분기 추가: `resource(vm)` → VmOverview / `resource-group(vm)` → VmGroupOverview / `metric-category(vm-gpu)` → VmGpuGroupOverview / `metric-item(vm-gpu-xx)` → VmGpuInstanceDetail — 트리 fixture defined 전환과 함께.
- 노드 GPU 계열 분기(CpuOverview와 동급의 GpuOverview·GpuDetail)에 `onOpenPanel(kind)` 전달, 페이지 하단에 `{openPanel && <해당 Panel …/>}` 렌더.

## 사이드패널 공통

| 컴포넌트 | Props | 비고 |
|---|---|---|
| SidePanel | `title: string`, `onClose()`, `children` | 우측 780px 오버레이·좌측 그림자·우상단 X. 하단 버튼 없음(Figma hidden) |
| PanelMatrix | `rowLabels: string[]`, `columns: { label: string; cells: ReactNode[] }[]` | 좌측 라벨 열 bg-gray-10 180px, 행 42px (10:82856 구조) |

## 패널 4종

| 컴포넌트 | Props | 비고 |
|---|---|---|
| CollectStatusPanel | `scope: PanelScope`, `overview: CollectOverviewViewModel`, `statuses: GpuCollectStatusViewModel[]`, `onClose()` | category=요약 표+GPU별 카드(FR-013) / instance=해당 GPU 정보 표+지표 체크리스트(FR-014) |
| PcieReplayPanel | `scope`, `data: PcieReplayViewModel`, `onClose()` | instance면 perGpu·trendSeries를 해당 GPU로 필터(Clarifications). 추이는 LineChart 다중 시리즈 |
| ClocksEventPanel | `scope`, `data: ClocksEventViewModel`, `onClose()` | category=전체 열+GPU별 상세 안내 / instance=1열+상세 안내 1건(10:82856) |
| XidErrorsPanel | `scope`, `summary: XidSummaryViewModel`, `onClose()` | Accordion(single) — label 노드(XID 코드·GPU·우측 시각), 본문=발생 컨텍스트+interpretation 분기+정밀 진단+링크 시각(이동 없음) |

## 상태 요약 카드 (기존 GpuHealthSummary 교체)

| 컴포넌트 | Props | 비고 |
|---|---|---|
| GpuHealthSummary | `health: { level; message; cards: HealthCardViewModel[] }`, `onOpenPanel?: (kind: HealthCardKind) => void` | 카드 status 5종 시각(FR-009), hover 커서, 클릭 → onOpenPanel(kind). kind 'ecc'는 XID 패널로 매핑(페이지에서) — Clarifications Q1 |

## 가상머신 계열 화면

| 컴포넌트 | Props | 비고 |
|---|---|---|
| VmGroupOverview | `vms: VmSummaryViewModel[]`, `alarms`, `policies`, `onSelectVm(id)` | 008 NodeGroupOverview 구성 재사용 — 카드 첫 항목 "가상머신 수", 섹션 제목 "가상머신 Top 5"·"가상머신 목록"(Clarifications Q2). NodeListSection·NodeTopFive에 제목 주입(필요 시 title props 확장) |
| VmOverview | `detail: VmDetailViewModel` | 탭 [개요·모니터링](모니터링 빈 상태 FR-008), 카드 5종, 그래프 6종, "가상머신 정보" 11필드(Q3 제목 교정)+우측 장식 |
| VmGpuGroupOverview | `group: VmGpuGroupViewModel` | 카드 6종+GPU 인스턴스 목록(정렬·페이지네이션·수집 상태 칩) |
| VmGpuInstanceDetail | `detail: GpuInstanceDetailViewModel` | 카드 6종+할당 정보(라이선스 칩·vm 링크 시각)+기본 정보 |

## 계약 불변 조건

1. 패널은 한 번에 하나만 열리고, 트리 선택 변경·X 클릭으로 닫힌다. 열림 상태는 URL 미반영.
2. 패널·카드 클릭은 데이터 상태를 변경하지 않는다(표시 전용 — SC-005).
3. 진단·안내 문구 fixture는 Figma 문구 + placeholder 대체 예시만(FR-018) — 새 진단 규칙 창작 금지.
4. vm·GPU fixture id는 트리 항목 id와 일치(FR-020). 노드 계열 기존 fixture는 수정 최소화(카드 status 이관 제외).
5. Figma 임시 asset URL은 어떤 파일에도 남지 않는다.
