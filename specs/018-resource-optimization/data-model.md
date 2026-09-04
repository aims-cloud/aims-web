# Data Model: 자원 최적화 진단 UI (018-resource-optimization)

**Date**: 2026-09-04 | **Source**: spec.md Key Entities + research.md

## 1. MetricType

```ts
export type MetricType = 'cpu' | 'memory' | 'disk'
export const METRIC_TITLES: Record<MetricType, string> = {
  cpu: 'CPU',
  memory: '메모리',
  disk: '디스크 공간',
}
```

## 2. OptimizationResourceNode (트리 — flat parentId, ExplorerTreePanel 선례)

```ts
export interface OptimizationResourceNode {
  id: string             // 'openstack-200', 'cm-nfs' …
  label: string
  parentId: string | null
  /** 진단 결과 보유 leaf만 true — 선택 가능(FR-004). 그룹 노드는 항상 false */
  diagnosable: boolean
}
```

- Tree adapter: `createTreeAdapter<OptimizationResourceNode>({ id: 'id', label: 'label', parentId: 'parentId', metadata: (item) => item })`.
- 선택 가드: `onChangeSelect`에서 `metadata.diagnosable`가 아닌 id는 무시(설치 Tree에 노드 disabled prop 부재 — research R-3b). `selectMode: 'leaf-only'`로 그룹 선택은 Tree가 차단.

## 3. ForecastPoint (사용률 시계열 한 점)

```ts
export interface ForecastPoint {
  /** X축 라벨 'MM.DD' — fixture 권위값(계산 없음) */
  category: string
  /** 실제 사용률 — 예측 구간·결측이면 null (0 변환 금지, FR-014) */
  actual: number | null
  /** 예측 사용률 — 실제 구간이면 null */
  forecast: number | null
  lowerBound: number | null
  upperBound: number | null
}
```

- 경계 규칙: 분석 시점 index(`analysisIndex`)의 점은 actual과 forecast를 모두 가져 실선→점선이 이어져 보인다(Figma — 경계 명확·연속).
- band는 lowerBound~upperBound 사이만 채움 — echarts stack 트릭(lower + (upper−lower) delta, research R-3a). delta 계산은 chartOptions 렌더 변환일 뿐 예측 계산이 아니다.

## 4. ScaleUpPrediction (증설 예측 — 카드 좌측 + 툴팁)

```ts
export interface ScaleUpPrediction {
  /** 카드 큰 값 '279일' | '14일' | '365+일' — fixture display value(FR-011) */
  displayValue: string
  /** 툴팁 '예측일 : 2026. 03. 07 (21일 후)'의 날짜 부분 */
  predictedDate: string
  /** 툴팁 괄호 설명 '21일 후' */
  description: string
  /** 미니 추세 그래프 X 라벨 — 분석일 'YY.MM.DD' */
  trendStartLabel: string
  /** 미니 추세 그래프 X 라벨 — 예측일 'YY.MM.DD' (초록) */
  trendEndLabel: string
  /** 미니 추세선 시작/끝 Y 값(사용률 %) — 임계 교차를 표현하는 fixture 값 */
  trendStartValue: number
  trendEndValue: number
}
```

## 5. ResourceMetricDiagnosis (metric별 진단 — 카드 1장)

```ts
export interface ResourceMetricDiagnosis {
  metricType: MetricType
  title: string                 // METRIC_TITLES[metricType]
  /** 현재 사용률 % — '36.92%' 표기용 fixture 값 */
  usageRate: number
  /** 증설 기준 임계값 % — 빨간 수평선·툴팁 '90' 라벨 */
  threshold: number
  scaleUp: ScaleUpPrediction
  /** 실제+예측 시계열 — analysisIndex 이전 actual, 이후 forecast/bounds */
  points: ForecastPoint[]
  /** points에서 분석 시점(수직 점선) 위치 */
  analysisIndex: number
}
```

## 6. ResourceOptimizationDiagnosis (자원 1개의 진단 전체)

```ts
export interface ResourceOptimizationDiagnosis {
  resourceId: string
  resourceName: string          // 헤더 '[cm-nfs] …'
  analyzedAt: string            // '2026. 02. 19 00:10:14' — fixture 권위값
  forecastPeriodText: string    // '2026. 02. 20 ~ 2026. 03. 21'
  /** 그래프 범위 Slider 대상 — 예측 구간 날짜 배열 'MM.DD'(min~max), 기본 범위 index */
  range: ForecastRange
  metrics: ResourceMetricDiagnosis[]   // 항상 [cpu, memory, disk] 순
}

export interface ForecastRange {
  /** 예측 구간 날짜 라벨 배열 — Slider index의 도메인 */
  dates: string[]
  /** 초기(기본) 선택 [startIndex, endIndex] — 페이지 재진입 시 복원값(FR-021) */
  defaultRange: [number, number]
  /** 팝업 하단 양끝 라벨 'MM. DD' */
  minLabel: string
  maxLabel: string
}
```

- **graphRange 적용 규칙**(research R-3c 확정): 차트 X축 = 실제 구간 전체 + 예측 구간 중 `dates[startIndex]~dates[endIndex]`에 해당하는 점. 즉 범위는 예측 구간의 표시 폭만 제한하고 과거(실제) 구간은 항상 표시한다. 3개 metric 차트에 동일 graphRange 적용(FR-021).
- fixture는 모든 자원의 `range.dates` 길이를 동일하게 구성(Assumptions) — 자원 변경 시 graphRange index 유지가 안전.

## 7. ResourceOptimizationRepository (FR-023 — 읽기 전용, 013/016 선례)

```ts
export interface ResourceOptimizationRepository {
  /** 분류 트리 전체(flat) */
  getResourceTree(): OptimizationResourceNode[]
  /** 자원별 진단 결과 — 없으면 null(no-diagnosis 방어) */
  getDiagnosis(resourceId: string): ResourceOptimizationDiagnosis | null
  /** 초기 선택 — fixture가 지정한 첫 진단 가능 leaf(cm-nfs) */
  getDefaultResourceId(): string
}
```

- 구현 `fixtureResourceOptimizationRepository`: 동기·읽기 전용 — subscribe·스냅숏 캐시 불필요. 페이지 단일 주입 1줄 + 주석.
- Math.random·`new Date()` 기반 값 생성 금지 — 모든 시각·수치는 리터럴(FR-024).

## 8. Fixture 데이터 규칙

- 트리: Figma 구조 재현 — `Openstack-GPU`, `openstack-200`(자식 `cm-nfs`·`cm-web`), `openstack-50`, `Openstack-B팜`, `Openstack-GPU-2`, `vcenter-43`, `vcenter-90`. 진단 보유 leaf 최소 3개(cm-nfs·cm-web + 1) — 자원 전환 검증용. 진단 없는 leaf 1개 포함(선택 가드 검증).
- cm-nfs 진단(스펙 고정값): CPU 279일·36.92%, 메모리 14일·97.43%, 디스크 365+일·28.73%. analyzedAt `2026. 02. 19 00:10:14`, 예측기간 `2026. 02. 20 ~ 2026. 03. 21`.
- 시계열: metric별 상이한 결정적 곡선(R-1e — 동일 모양 반복 금지). 실제 구간에 null 결측 1점 이상 포함(cm-web 등 — 'X' 표기 검증). threshold 90.
- 다른 자원은 값·기간을 달리해 갱신 검증(SC-003).

## 9. Presentation (optimizationPresentation.ts)

- `toMonthDayLabel(date: string): string` — 'MM. DD'(Slider thumb·min/max 라벨).
- `formatUsageRate(value: number): string` — '36.92%'.
- graphRange 관련: `sliceForecastPoints(points, analysisIndex, range, dates)` — §6 적용 규칙 구현(표시 변환일 뿐 예측 계산 아님).
- 차트 tooltip formatter: actual null → 'X'(FR-018) — chartOptions.ts에 배치.
