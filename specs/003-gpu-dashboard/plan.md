# Implementation Plan: GPU 대시보드

**Branch**: `003-gpu-dashboard` | **Date**: 2026-08-31 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-gpu-dashboard/spec.md`

## Summary

`/dashboard/gpu` 라우트에 GPU 대시보드 페이지를 구현한다. 기존 공통 레이아웃(AppLayout)은 변경하지
않고 Outlet 내부 페이지로 구성하며, Figma 3개 노드(1:14127, 1:19119, 1:20450)를 화면 기준으로,
innogrid-ui MCP 문서를 컴포넌트 기준으로 사용한다. 데이터는 타입 안전한 mock 공급 계층
(`(filter, thresholds) => GpuDashboardViewModel` 순수 함수 + 훅)에서 공급하고 API 계약은 만들지
않는다. 산점도 2개는 clarify 결정에 따라 echarts 직접 구현, Top5 시계열은 `@innogrid/ui/charts`
LineChart, 필터는 DropdownMenu(체크형)+커스텀 트리거, 임계값 팝업은 직접 컨테이너+Slider/Button.
전체 설계 근거는 [research.md](./research.md) D-1~D-9와 매핑표 R-005.

## Technical Context

**Language/Version**: TypeScript ~6.0, React 19.2 (함수형 컴포넌트)

**Primary Dependencies**: `@innogrid/ui@0.0.54`(로컬 tgz — 메인 + `/charts` 진입점),
react-router-dom 7.18(useSearchParams), Tailwind CSS v4(`@theme` 토큰), **echarts ^6 신규 추가**
(clarify 2026-08-31 결정 — @innogrid/ui가 동일 major를 내부 사용하므로 번들 중복 없음).
TanStack Query·Zustand는 이번 범위에서 사용하지 않음(spec FR-014, D-4).

**Storage**: 없음 — mock fixture(정적 TS 모듈). 임계값·보기 모드는 세션 내 컴포넌트 상태, 필터는 URL.

**Testing**: 테스트 스크립트 없음 → 게이트는 `npm run lint` + `npm run build`(tsc -b 포함),
시각·상호작용 검증은 [quickstart.md](./quickstart.md) 체크리스트.

**Target Platform**: 데스크톱 웹 1920px 기준 (Figma 정의 범위 — 반응형 범위 외)

**Project Type**: SPA 프론트엔드 (기능 중심 구조: app/pages/features/shared)

**Performance Goals**: mock 단계 — 별도 수치 목표 없음. 초기 진입 시 전 영역 즉시 렌더(SC-002).

**Constraints**: 공통 레이아웃 무변경 원칙 — 단, MainContent가 breadcrumb/title 슬롯을 항상
렌더하는 것이 구현 중 확인되어 사용자 결정(2026-08-31)으로 AppLayout에 라우트 handle 기반
슬롯 전달만 최소 추가함(research D-6 개정). Header/Navigation/menuTree는 무변경.
API·TanStack Query 생성 금지, Figma asset 만료 URL 코드 잔류 금지, innogrid-ui 컴포넌트
스타일 덮어쓰기 금지(Badge/IconButton/Switch/Slider는 className/style 미지원 — 래퍼로만 배치 조정).

**Scale/Scope**: 1개 페이지, feature 컴포넌트 ~10개, mock fixture 1세트, router.tsx 최소 수정.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | ✅ PASS | 후보 16종 MCP props/examples/spec 조회 + 설치본 d.ts 교차 검증 완료(R-003). 직접 구현은 MCP 부재 확인 후로 한정: 요약/Top5 카드 골격(카드 컴포넌트 부재), 산점도(ScatterChart 문서 부재 + 사용자 결정), 필터 트리거(Select 다중선택이 칩 방식), 팝업 컨테이너(Popover 문서 부재·트리거 제약). 각각 R-005 매핑표에 근거 기록. |
| II. Spec-Driven | ✅ PASS | spec 003 + Clarifications 2회 반영. 충돌(ScatterChart 문서↔설치본)은 조용히 해소하지 않고 clarify로 사용자 결정 획득. API 구조 추측 없음(계약 미생성). |
| III. Reuse Before Creation | ✅ PASS | AppLayout·menuTree·라우터 파생 구조 재사용, `/dashboard/gpu` 라우트 기존 항목 활용. 신규 패키지는 echarts 1개 — clarify에서 사용자가 직접 구현(=echarts)을 선택해 승인 근거 확보. |
| IV. Type Safety | ✅ PASS | ViewModel·fixture·Props 전 타입 정의(data-model.md). any/단언/@ts-ignore 계획 없음. |
| V. Minimal Change Scope | ✅ PASS | 수정 파일: router.tsx(오버라이드 매핑), index.css(토큰 3개 추가), 신규는 전부 `src/pages/GpuDashboardPage.tsx` + `src/features/gpu-dashboard/**`. 공통 코드 리팩터링 없음. |

**Post-Phase 1 재점검**: data-model·quickstart 설계 후에도 위반 없음. 신규 추상화는 mock 공급
계층 1개(FR-014가 요구)와 echarts 래퍼 1개(직접 구현 결정의 최소 구현체)로 한정.

## Project Structure

### Documentation (this feature)

```text
specs/003-gpu-dashboard/
├── plan.md              # 본 파일
├── research.md          # Phase 0 — Figma 조사 기록, MCP↔설치본 교차 검증, 결정 D-1~D-9, 매핑표
├── data-model.md        # Phase 1 — mock 데이터 모델 + 페이지 ViewModel (API 계약 없음)
├── quickstart.md        # Phase 1 — 정적 게이트 + 시각/상호작용 검증 절차
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks 산출물 (본 명령이 만들지 않음)
```

`contracts/`는 의도적으로 생성하지 않는다 — 이 기능의 외부 인터페이스는 없고(API 미연동),
UI 계약은 R-005 매핑표와 data-model.md의 ViewModel이 대신한다.

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                          # [수정] 경로별 element 오버라이드 매핑 추가 (D-7)
├── index.css                               # [수정] 토큰 3개 추가: gray-25, gray-100, status-positive (D-9)
├── pages/
│   └── GpuDashboardPage.tsx                # [신규] breadcrumb+타이틀+필터 상태(URL)+임계값 상태, feature 조합만
├── features/
│   └── gpu-dashboard/
│       ├── assets/                         # [신규] Figma download_assets로 저장한 SVG (만료 URL 금지)
│       ├── components/
│       │   ├── DashboardFilterBar.tsx      # 드롭다운 5종 + 자동갱신 Switch + 새로고침 IconButton
│       │   ├── FilterDropdown.tsx          # 커스텀 트리거(라벨/N 선택됨) + DropdownMenu (단일/다중 겸용)
│       │   ├── SummaryCardRow.tsx          # 요약 카드 5장
│       │   ├── SummaryCard.tsx             # 카드 골격 (직접 구현 — 카드 컴포넌트 부재)
│       │   ├── ThresholdPopup.tsx          # 임계값 팝업 (직접 컨테이너 + Slider/Button/IconButton)
│       │   ├── DistributionChartCard.tsx   # 분포 카드 골격 + 범례
│       │   ├── ScatterChart.tsx            # echarts 직접 래퍼 (init/setOption/resize/dispose)
│       │   ├── TopRankCard.tsx             # Top5 카드 골격 + 리스트/차트 토글(IconButton)
│       │   ├── TopRankList.tsx             # 순위 행 + Badge + 미수집 패딩
│       │   └── TopRankChart.tsx            # LineChart(@innogrid/ui/charts) + customTooltip
│       ├── hooks/
│       │   └── useGpuDashboardData.ts      # 페이지 유일 진입점: (filter, thresholds) → ViewModel + refresh
│       ├── model/
│       │   ├── fixtures.ts                 # 원시 mock (UI 직접 import 금지)
│       │   ├── getGpuDashboardData.ts      # 순수 집계 함수
│       │   └── getFilterOptions.ts
│       └── types/
│           └── dashboard.ts                # data-model.md의 타입 전부
```

**Structure Decision**: 기능 중심 구조(rules/architecture.md)를 따른다. 페이지는 조합만 담당하고
집계·표시 로직은 feature 내부에 둔다. 도메인 특화 컴포넌트이므로 shared에 두지 않는다.
컴포넌트 분할은 Figma의 독립 UI 영역(필터/요약/분포/Top5) 및 상태 경계(보기 모드, 팝업)와 일치한다.

## 구현 순서 개요 (tasks 생성 참고용)

1. 토큰 추가(index.css) → 타입(types/dashboard.ts) → fixture·provider·훅 (데이터 먼저, UI 없이 build 통과)
2. 라우트 오버라이드 + 페이지 골격(breadcrumb/타이틀/섹션 배치)
3. 필터 바(FilterDropdown, Switch, IconButton) + URL 상태 연결
4. 요약 카드 + 임계값 팝업 (assets 다운로드 포함)
5. 분포 카드(echarts 의존성 추가 → ScatterChart 래퍼 → 툴팁/범례/빈 상태)
6. Top5 카드(리스트 → 미수집 패딩 → LineChart 차트 보기 → 범례형 툴팁)
7. quickstart.md 전체 검증(시각 대조 + 체크리스트) → lint/build 게이트

## Complexity Tracking

> Constitution Check 위반은 없으나, 직접 구현·신규 의존성 판단 근거를 남긴다.

| 항목 | 필요한 이유 | 더 단순한 대안을 기각한 이유 |
|---|---|---|
| echarts 직접 의존성 추가 | 산점도 필수(FR-009), MCP 문서화 차트에 산점도 없음 | 설치본 미문서화 ScatterChart는 constitution I 위반 소지 — clarify에서 사용자가 직접 구현 선택 |
| ScatterChart 래퍼 직접 구현 | echarts를 React 생명주기에 연결할 최소 코드 | echarts-for-react 추가 설치는 불필요한 신규 패키지(래퍼 ~50줄로 충분) |
| FilterDropdown 커스텀 트리거 | Figma의 "라벨+N 선택됨" 필드 표현 | Select isMulti는 MCP 명세상 칩 UI — Figma와 불일치 |
| SummaryCard/TopRankCard/팝업 컨테이너 직접 구현 | 디자인 시스템에 카드·앵커 팝오버 부재(MCP 46개 목록 확인) | 해당 없음 — 대응 컴포넌트 자체가 없음 |
