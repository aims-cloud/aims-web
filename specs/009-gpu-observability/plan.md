# Implementation Plan: 자원 탐색기 확장 — 자원별 개요·모니터링과 GPU 관측·진단

**Branch**: `009-gpu-observability` | **Date**: 2026-09-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/009-gpu-observability/spec.md`

## Summary

008 자원 탐색기를 두 방향으로 확장한다. ① 가상머신 계열 화면 4종(그룹·개별 vm·vm GPU 그룹·GPU 인스턴스 — Figma 10:46611)을 defined로 전환해 008의 빈 상태를 대체한다. ② 노드 GPU 계열 화면의 상태 요약 카드를 상태 5종·hover·클릭 가능하게 교체하고, 우측 780px 사이드패널 4종(수집 상태·PCIe Replay Counter·Clocks Event Reasons·XID Errors — Figma 10:77078)을 추가한다. XID 목록은 innogrid-ui Accordion, 추이 차트는 LineChart, 패널 셸·매트릭스는 직접 구현(부재 확인). 데이터는 표시용 ViewModel fixture — 실시간 수집·polling 없음.

## Technical Context

**Language/Version**: TypeScript 5.x (strict), React 18

**Primary Dependencies**: @innogrid/ui@0.0.54 — **Accordion 신규 사용**(label: ReactNode 검증) + Tree/Table/Tabs/Badge/Select/SearchInput/Modal/Button/IconButton/Switch/DateField(008 기검증), @innogrid/ui/charts LineChart

**Storage**: N/A — fixtures.ts 확장 (features/resource-explorer/model)

**Testing**: npm run lint, npm run build, 브라우저 vs Figma 대조(quickstart.md) + 008 회귀 확인

**Target Platform**: 데스크톱 브라우저 (1920px)

**Project Type**: SPA — 기존 페이지(`/observability/resource-explorer`) 내 확장, 라우트·AppLayout·Navigation 무변경

**Performance Goals**: 트리 선택·패널 열기 즉시 반영(전부 클라이언트 상태)

**Constraints**: 실시간 수집·polling·자동 갱신 금지(FR-019), 진단 문구 창작 금지(FR-018), Figma 임시 asset URL 잔존 금지, 자원별 ViewModel 분리+판별 유니언(R-02), 기존 008 화면 회귀 없음(SC-005)

**Scale/Scope**: 신규 화면 4종 + 사이드패널 4종(변형 7) + 상태 카드 교체, User Story 7건(P1×4·P2×2·P3×1), 기존 파일 수정은 feature 내부(fixtures·types·페이지 분기·GpuHealthSummary)로 한정

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS (예외 1건 Complexity 기재) | Accordion MCP props+설치본 label:ReactNode 교차 검증(R-04·R-06). 직접 구현 7건은 부재 확인(R-07). 예외: 트리 유형 칩은 Tree label:string 제약으로 미표시(R-08 — 아래 Complexity Tracking) |
| II. Spec-Driven | PASS | FR-001~021 ↔ R-01~R-11 매핑, Clarifications 5건 확정 반영(XID 트리거=ECC 카드, 인스턴스 패널 스코프 필터) |
| III. Reuse Before Creation | PASS | 008 컴포넌트 대량 재사용(NodeListSection·NodeTopFive·MetricCard·SectionCard·SeriesChart 패턴·KeyValueTable·EmptyTabContent·Badge 래퍼), vm 요약은 동형 별칭(R-02) |
| IV. Type Safety | PASS | 판별 유니언(HealthCardState.status 5종·XidInterpretation 2변형·OpenPanel 스코프), any/@ts-ignore 금지 |
| V. Minimal Change Scope | PASS | 신규 파일 위주, 기존 수정: fixtures/types/explorerTree(defined 전환)·ResourceExplorerPage(분기·패널 상태)·GpuHealthSummary(카드 상태·클릭). 라우터·shared 무변경 |

**Post-Phase 1 재평가**: PASS 유지 — 설계 산출물에서 추가 위반 없음.

## Project Structure

### Documentation (this feature)

```text
specs/009-gpu-observability/
├── plan.md              # 이 파일
├── research.md          # Phase 0 — R-00~R-11
├── data-model.md        # Phase 1 — ViewModel(판별 유니언)
├── quickstart.md        # Phase 1 — US별 수동 검증
├── contracts/
│   └── ui-contract.md   # Phase 1 — 컴포넌트 계약
└── tasks.md             # /speckit-tasks 출력
```

### Source Code (repository root)

```text
src/features/resource-explorer/
├── assets/                                  # [추가] 패널 X(모달 닫기)·수집 상태 점·부족분 카드 아이콘 (R-10d·e)
├── types/explorer.ts                        # [수정] vm·패널 ViewModel + 판별 유니언 추가
├── model/
│   ├── fixtures.ts                          # [수정] vm 계열·패널 fixture 추가, 트리 defined 전환
│   └── explorerTree.ts                      # [무변경 예상 — 경로 규칙 기존 로직 재사용]
├── components/
│   ├── GpuHealthSummary.tsx                 # [수정] 카드 상태 5종·hover·onClick(패널 열기) — FR-009·010
│   ├── SidePanel.tsx                        # [신규] 패널 셸(제목·X·본문) — R-03
│   ├── PanelMatrix.tsx                      # [신규] 좌측 라벨 열 매트릭스 — R-05
│   ├── CollectStatusPanel.tsx               # [신규] 수집 상태(카테고리·단일 변형) — FR-013·014
│   ├── PcieReplayPanel.tsx                  # [신규] 현황 매트릭스+추이 LineChart — FR-015
│   ├── ClocksEventPanel.tsx                 # [신규] 활성 이벤트 매트릭스+상세 안내 — FR-016
│   ├── XidErrorsPanel.tsx                   # [신규] Accordion+후보 카드/단일 해석 — FR-017
│   ├── VmGroupOverview.tsx                  # [신규] 카드 4+Top5+목록+알람 탭(008 구성 재사용) — FR-004
│   ├── VmOverview.tsx                       # [신규] 지표 카드 5+요약 그래프 6+가상머신 정보 11필드 — FR-005
│   ├── VmGpuGroupOverview.tsx               # [신규] 카드 6+GPU 인스턴스 목록 — FR-006
│   └── VmGpuInstanceDetail.tsx              # [신규] 카드 6+할당 정보+기본 정보 — FR-007
└── (SeriesChart는 NodeOverview 내부 함수 — vm에서도 쓰도록 공용 파일로 분리 검토는 tasks에서)

src/pages/ResourceExplorerPage.tsx           # [수정] vm 계열 분기 + OpenPanel 상태(트리 전환 시 닫기)
```

**Structure Decision**: 신규 feature 없이 008 feature 확장(R-01). 사이드패널 열림 상태(`OpenPanel`)는 페이지가 보유 — 노드 GPU 화면(카테고리·인스턴스)에서만 열리고 트리 선택 변경 시 닫힌다(spec Assumptions). Zustand·TanStack Query 미사용(008 R-07 승계).

## Figma → innogrid-ui 매핑 (요약 — 상세 research.md R-06·R-07)

| Figma | 구현 | 검증 |
|---|---|---|
| XID Error 상세 Accordion | **Accordion**(label 노드로 XID 칩+GPU+시각 구성) | MCP 9 props + SingleAccordionProps ✔ |
| 추이 차트 | **LineChart** | 003·008 ✔ |
| vm 화면 카드·목록·정보·탭 | 008 컴포넌트 재사용 | ✔ |
| 사이드패널 셸·매트릭스·수집 카드·체크리스트·XID 후보 카드 | 직접 구현(부재 확인 R-03·05·07) | 46종 대조 ✔ |
| 상태 요약 카드 5종 상태 | GpuHealthSummary 교체(직접 구현 유지) | 008 선례 |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 트리 GPU 항목 유형 칩(PassThrough/MIG) **미표시** — spec FR-002와 차이 (R-08) | innogrid-ui Tree의 adapter label이 `string` 전용이고 라벨 뒤 커스텀 노드 슬롯이 없음(설치본 type.d.ts 확인). 칩 렌더가 컴포넌트 계약상 불가 | ① 라벨 문자열 병기("GPU 01 (PassThrough)") — Figma에 없는 표현 창작으로 기각. ② Tree 미사용·직접 트리 구현 — 대응 컴포넌트 존재 시 직접 구현 금지(constitution I)로 기각. 유형 정보는 GPU 인스턴스 목록 "타입" 컬럼·상세 필드로 제공되며, 완료 보고에서 사용자에게 명시한다 |
