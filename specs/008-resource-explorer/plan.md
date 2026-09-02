# Implementation Plan: 자원 탐색기 UI

**Branch**: `008-resource-explorer` | **Date**: 2026-09-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/008-resource-explorer/spec.md`

## Summary

관측 > 자원 탐색기 페이지를 Figma `10:44081`(13화면+모달 1)의 정의대로 구현한다. 좌측 자원 트리(innogrid-ui **Tree**)에서 계층(역할→그룹→노드→메트릭 카테고리→개별 항목)을 탐색하면 우측 컨텍스트(헤더·탭·콘텐츠)가 전환된다. 노드 그룹 개요(카드·Top5·목록), 개별 노드 개요(지표·그래프·정보), 카테고리/항목 개요 5종, 모니터링 차트 그리드, 알람 발생 이력·정책, 역할 요약, 대상 자원 모달을 표시한다. 데이터는 표시용 ViewModel fixture — 트리·목록·Top5·카드가 같은 노드 fixture를 공유하고, 알람은 노드를 참조한다. API·서버 변경 동작 없음(버튼·링크·토글은 Figma 표시 범위까지).

## Technical Context

**Language/Version**: TypeScript 5.x (strict), React 18

**Primary Dependencies**: Vite, Tailwind CSS, @innogrid/ui@0.0.54 (**Tree·Switch·DateField·DropdownMenu 신규 사용** + Table/Select/SearchInput/Badge/Tabs/Modal/Button/IconButton 기검증), @innogrid/ui/charts **LineChart**(003 기검증), react-router-dom

**Storage**: N/A — 표시용 mock fixture (features/resource-explorer/model/fixtures.ts)

**Testing**: npm run lint, npm run build, 브라우저 실행 화면 vs Figma 스크린샷 대조 (quickstart.md)

**Target Platform**: 데스크톱 브라우저 (1920px 기준)

**Project Type**: SPA 프론트엔드 (기존 AppLayout/MainContent 내 콘텐츠)

**Performance Goals**: 트리 선택 → 우측 전환 즉시 반영(전부 클라이언트 상태)

**Constraints**: 백엔드 API 미연동·가짜 요청 금지, Figma 미정의 동작 추가 금지(FR-024~029), Figma 임시 asset URL 잔존 금지(R-10), 상태 관리는 지역 상태만(R-07 — Zustand·TanStack Query 미사용)

**Scale/Scope**: 라우트 1건, 화면 상태 13종 + 모달 1종, User Story 8건(P1×2·P2×4·P3×2), 신규 feature 1개

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS | 신규 요소 전부 MCP props/examples/spec 조회 + 설치본 d.ts 교차 검증(R-05). 직접 구현 8건은 46종 목록 대조로 부재 확인(R-06). MCP 미문서 prop 사용 계획 없음 |
| II. Spec-Driven | PASS | spec FR-001~030 ↔ research R-01~R-12 ↔ 본 plan 매핑. Figma 미정의 영역은 FR-024~029로 경계 |
| III. Reuse Before Creation | PASS | Tree·LineChart·KeyValueTable·EmptyTabContent·페이지 사전 필터링(R-04)·Badge 래퍼 패턴 재사용. IpUsageIndicator는 feature 경계·표현 차이로 미재사용(R-06-5 정당화) |
| IV. Type Safety | PASS | ViewModel 전부 명시 타입(data-model.md), any/@ts-ignore 금지, 판별 유니언(NodeStatus·AlarmLevel·HealthLevel) |
| V. Minimal Change Scope | PASS | 기존 수정은 router.tsx 2줄뿐. 나머지 전부 신규 feature 내부 |

**Post-Phase 1 재평가**: PASS 유지 — 설계 산출물에서 새 위반 없음. Complexity Tracking 기재 사항 없음.

## Project Structure

### Documentation (this feature)

```text
specs/008-resource-explorer/
├── plan.md              # 이 파일
├── research.md          # Phase 0 — Figma 조사 이력·컴포넌트 결정 R-00~R-12
├── data-model.md        # Phase 1 — 표시용 ViewModel
├── quickstart.md        # Phase 1 — US별 수동 검증 절차
├── contracts/
│   └── ui-contract.md   # Phase 1 — 컴포넌트 계약
└── tasks.md             # /speckit-tasks 출력 (본 명령 생성 아님)
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                          # [수정] pageElements·pageHandles 각 1줄
├── features/resource-explorer/
│   ├── assets/                             # [신규] Figma 원본 SVG (트리·카드 아이콘, R-10)
│   ├── types/explorer.ts                   # [신규] ViewModel 타입 (data-model.md)
│   ├── model/
│   │   ├── fixtures.ts                     # [신규] 트리·노드·메트릭·알람 fixture
│   │   ├── explorerTree.ts                 # [신규] 트리 데이터·선택 대상 해석(kind→화면)
│   │   └── listFilters.ts                  # [신규] 목록·알람 검색 술어 (react-refresh 제약)
│   ├── components/
│   │   ├── ExplorerTreePanel.tsx           # [신규] Tree 래퍼(adapter·아이콘·검색)
│   │   ├── ContextHeader.tsx               # [신규] 우측 헤더(대상명·경로)
│   │   ├── SectionCard.tsx                 # [신규] 컨텐츠_헤더 섹션 컨테이너 (R-06-3)
│   │   ├── PillTabs.tsx                    # [신규] 탭_xsmall pill (R-06-2)
│   │   ├── MetricCard.tsx                  # [신규] 지표/상태 카드 (R-06-1)
│   │   ├── GaugeCell.tsx                   # [신규] 테이블 게이지 셀 (R-06-5)
│   │   ├── NodeStatusBadge.tsx / AlarmLevelBadge.tsx  # [신규] Badge 래퍼 (R-06-7)
│   │   ├── NodeGroupOverview.tsx           # [신규] US2 (카드+Top5+노드 목록)
│   │   ├── NodeTopFive.tsx                 # [신규] US2 Top5 (리스트·미수집)
│   │   ├── NodeListSection.tsx             # [신규] US2·US8 공용 노드 목록
│   │   ├── NodeOverview.tsx                # [신규] US3 (지표+모니터링 요약+정보)
│   │   ├── CpuOverview.tsx / FileSystemOverview.tsx / FileSystemDetail.tsx
│   │   ├── GpuOverview.tsx / GpuDetail.tsx # [신규] US4 (+GpuHealthSummary)
│   │   ├── MonitoringTab.tsx               # [신규] US5 (필터+Switch+차트 그리드+DropdownMenu)
│   │   ├── AlarmHistoryTab.tsx / AlarmPolicyTab.tsx   # [신규] US6·US7
│   │   ├── PolicyTargetModal.tsx           # [신규] US7 모달
│   │   └── RoleOverview.tsx                # [신규] US8
│   └── (빈 상태는 shared/EmptyTabContent 재사용 — R-08)
├── pages/
│   └── ResourceExplorerPage.tsx            # [신규] 트리 선택 상태 보유, kind별 화면 조합
└── shared/  # 수정 없음 (KeyValueTable·EmptyTabContent 재사용)
```

**Structure Decision**: 단일 라우트 페이지가 선택 상태(selectedId)를 보유하고 `explorerTree.ts`의 kind 해석으로 우측 화면 컴포넌트를 전환한다(R-07). feature 간 import 없음 — 다른 feature 참조 불필요(자원 탐색기는 독립 도메인).

## Figma → innogrid-ui 매핑 (요약 — 상세는 research.md R-11)

| Figma | 컴포넌트 | 검증 |
|---|---|---|
| 자원 트리 패널 | **Tree** + createTreeAdapter (selectMode 'all', autoCollapseOthers false, treeNodeIcon) | MCP 36 props·23예제 + d.ts ✔ |
| 자동 갱신 토글 | **Switch** | MCP + d.ts ✔ |
| 기간·일시 범위 | **DateField** (isRange, type 'date'/'datetime') | MCP 예제 + RangeFieldProps ✔ |
| 차트 ⋮ 메뉴 | **DropdownMenu** (children 트리거 + menus 2항목) | MCP + d.ts ✔ |
| 시계열 차트 | **LineChart** (@innogrid/ui/charts) | 003 실사용 ✔ |
| 탭_small / 목록·검색·칩·테이블·모달·페이지네이션 | Tabs / Select·SearchInput·Badge·Table·Modal (기검증) | 005~007 ✔ |
| 카드·pill 탭·섹션·Top5 리스트·게이지 셀·상태 요약 | 직접 구현 (부재 확인 R-06) | 46종 대조 ✔ |

## Complexity Tracking

> Constitution Check 위반 없음 — 기재 사항 없음.
