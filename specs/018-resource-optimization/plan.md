# Implementation Plan: 자원 최적화 진단 UI

**Branch**: `develop` | **Date**: 2026-09-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/018-resource-optimization/spec.md`

## Summary

지능형 예측 진단 > 자원 최적화 진단 단일 페이지(`/diagnostics/resource-optimization`)를 구현한다. 좌측 Tree(selectMode 'leaf-only') 분류 패널 + 우측 진단 카드(헤더 outline pill 2종, CPU/메모리/디스크 공간 공통 ResourceForecastCard 3장). 예측 차트는 LineChart의 표현 한계(점선·신뢰구간·기준선 불가 — research R-2)로 **BaseChart raw echarts option**(repo 첫 사용)을 단일 renderer로 공유하고, 증설 예측 시점 rich Tooltip(미니 추세 차트 포함)·TooltipIcon 안내·ThresholdPopup 패턴 범위 팝업(2-thumb Slider, [startIndex,endIndex])을 제공한다. 데이터는 읽기 전용 ResourceOptimizationRepository + fixture(013/016 선례 — subscribe 없음)로 결정적 제공, AI 예측·계산·API 없음.

## Technical Context

**Language/Version**: TypeScript 5.x + React 19

**Primary Dependencies**: @innogrid/ui@0.0.54(Tree·createTreeAdapter·Tooltip·TooltipIcon·Slider·IconButton·Loading·Button), @innogrid/ui/charts(BaseChart·CHART_COLORS·STATUS_COLORS), echarts(기존 의존 — markLine 컴포넌트 등록 필요 시), react-router, Tailwind CSS 4 — 신규 패키지 없음

**Storage**: 읽기 전용 fixture repository(동기 — subscribe·mutation 없음)

**Testing**: 브라우저 수동 검증(quickstart.md) + `npm run build` + `npm run lint`

**Target Platform**: 데스크톱 웹(1920px 기준)

**Project Type**: React SPA 프론트엔드(features/pages 구조)

**Performance Goals**: 해당 없음(fixture 시계열 수십 포인트 × 3 차트)

**Constraints**: AI 예측·회귀·증설일 계산·API·polling 금지(FR-024), Math.random·현재 시각 값 생성 금지, 새 차트 라이브러리·직접 SVG path 금지(FR-015), null→0 변환 금지(FR-014), Figma 코드 복사 금지, fixture 직접 import 금지(FR-023)

**Scale/Scope**: 화면 1개(오버레이 3종 포함), 라우트 1개(pageElements/pageHandles 각 1줄), feature 신규 파일 ~13개

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS(부재 판정 2건 기록) | Tree/Tooltip/TooltipIcon/Slider/IconButton/Loading/BaseChart 전부 설치 d.ts 검증(research R-2). 직접 구현 2건은 부재 판정: ① 범위 팝업 컨테이너 — Popover가 iconPath 트리거 전용이라 ThresholdPopup 선례 복제(Clarifications 허용) ② outline pill — Badge는 solid 전용(R-3f). Complexity Tracking 기록. |
| II. Spec-Driven | PASS | Figma 더미 불일치 4건(X축 기간·툴팁 날짜·범위 max·동일 차트 반복)을 R-1e에 판정 기록 — fixture 일관 구성으로 처리, 보고에 명시. |
| III. Reuse | PASS | ExplorerTreePanel(트리)·SeriesChart/ReportChartCard(카드+차트 셸)·ThresholdPopup(팝업)·013/016 읽기 전용 repo·router 1줄 패턴 재사용. |
| IV. Type Safety | PASS | OptimizationResourceNode/ResourceOptimizationDiagnosis/ResourceMetricDiagnosis/ForecastPoint/ForecastRange/ScaleUpPrediction 명시 타입(data-model.md). echarts option은 EChartsCoreOption 타입 사용. |
| V. Minimal Scope | PASS | 단일 라우트, Figma에 없는 통계·필터·상세 페이지 없음. |

**Post-Design Re-check**: PASS — Phase 1 산출물에 신규 위반 없음.

## Project Structure

### Documentation (this feature)

```text
specs/018-resource-optimization/
├── spec.md
├── plan.md              # 이 파일
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── ui-contract.md   # Phase 1
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks 산출
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                                   # [수정] pageElements/pageHandles 각 1줄 (자식 라우트 없음)
├── pages/
│   └── ResourceOptimizationPage.tsx                 # [신규] 트리+진단 결과 조합, selectedResourceId·graphRange·팝업 상태
└── features/resource-optimization/
    ├── types/resourceOptimization.ts                # [신규] 데이터 모델 6종 + MetricType
    ├── repository/
    │   ├── resourceOptimizationRepository.ts        # [신규] 읽기 전용 interface
    │   └── fixtureResourceOptimizationRepository.ts # [신규] fixture 구현(트리·자원별 진단 — 결정적)
    ├── model/
    │   ├── optimizationPresentation.ts              # [신규] MM.DD·기간 표기 formatter, index↔date 변환
    │   └── chartOptions.ts                          # [신규] BaseChart option 빌더(메인 예측 차트 + 툴팁 미니 차트), null→'X' tooltip formatter
    └── components/
        ├── ResourceClassificationTree.tsx           # [신규] Tree+createTreeAdapter, '분류', leaf-only+진단 가드
        ├── OptimizationHeader.tsx                   # [신규] '[자원명] 인프라 증설 예측' + 분석시간/예측기간 outline pill + 설정 아이콘
        ├── ResourceForecastCard.tsx                 # [신규] metric 공통 카드(제목·좌 요약·우 차트) — 3장 공유
        ├── ResourceForecastChart.tsx                # [신규] BaseChart 단일 renderer(실선·점선·band·markLine 2종)
        ├── ScaleUpForecastTooltip.tsx               # [신규] rich Tooltip content(예측일·남은 기간·미니 추세 BaseChart)
        ├── GraphRangePopup.tsx                      # [신규] ThresholdPopup 패턴 + 2-thumb Slider(MM.DD)
        └── OptimizationEmptyState.tsx               # [신규] no-diagnosis 방어 안내
```

**Structure Decision**: 기능 중심 구조(사용자 지정 파일 구성 그대로). 페이지는 상태 연결·조합만 담당하고 차트 option·formatter는 model 계층에 분리(3개 카드 + 툴팁 미니 차트가 chartOptions 공유).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 범위 팝업 컨테이너 직접 구현(ThresholdPopup 패턴) | 설치 Popover는 `iconPath` 트리거 전용(d.ts 확정)이라 설정 IconButton 앵커·Slider 콘텐츠 구성 불가 | Popover 사용 시 Figma 트리거·레이아웃 재현 불가 — 003에서 동일 판정으로 확립된 선례. Clarifications 19 허용 |
| 분석시간/예측기간 outline pill 직접 구현(span) | Badge는 solid 배경 7색뿐 — outline 시각 부재 | Badge 사용 시 Figma outline 시각과 불일치. 색은 기존 토큰 우선 매핑 |
