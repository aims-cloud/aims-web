/**
 * 자원 최적화 진단 도메인 타입 (specs/018-resource-optimization data-model.md).
 * 모든 예측 값·날짜는 fixture 권위값이며 프론트엔드에서 계산하지 않는다(FR-011/024).
 */

export type MetricType = 'cpu' | 'memory' | 'disk'

export const METRIC_TITLES: Record<MetricType, string> = {
  cpu: 'CPU',
  memory: '메모리',
  disk: '디스크 공간',
}

/** 분류 트리 노드 — flat parentId(ExplorerTreePanel 선례) */
export interface OptimizationResourceNode {
  id: string
  label: string
  parentId: string | null
  /** 진단 결과 보유 leaf만 true — 선택 가능(FR-004). 그룹 노드는 항상 false */
  diagnosable: boolean
}

/** 사용률 시계열 한 점 — null은 결측(0 변환 금지, FR-014) */
export interface ForecastPoint {
  /** X축 라벨 'MM.DD' — fixture 권위값 */
  category: string
  /** 실제 사용률 — 예측 구간·결측이면 null */
  actual: number | null
  /** 예측 사용률 — 실제 구간이면 null(분석 시점 점은 둘 다 보유해 경계가 이어진다) */
  forecast: number | null
  lowerBound: number | null
  upperBound: number | null
}

/** 증설 예측 — 카드 좌측 큰 값 + 정보 툴팁(FR-011/016) */
export interface ScaleUpPrediction {
  /** 카드 큰 값 '279일' | '14일' | '365+일' — fixture display value */
  displayValue: string
  /** 툴팁 '예측일 : {predictedDate} ({description})' */
  predictedDate: string
  description: string
  /** 미니 추세 그래프 — X 양끝 라벨(분석일/예측일)과 추세선 시작·끝 Y값 */
  trendStartLabel: string
  trendEndLabel: string
  trendStartValue: number
  trendEndValue: number
}

/** metric별 진단 — 카드 1장(FR-010) */
export interface ResourceMetricDiagnosis {
  metricType: MetricType
  title: string
  /** 현재 사용률 % — 표기용 fixture 값 */
  usageRate: number
  /** 증설 기준 임계값 % — 빨간 수평선·툴팁 라벨 */
  threshold: number
  scaleUp: ScaleUpPrediction
  /** analysisIndex 이전 actual, 이후 forecast/bounds */
  points: ForecastPoint[]
  /** points에서 분석 시점(회색 수직 점선) 위치 */
  analysisIndex: number
}

/** 그래프 범위 Slider 도메인(FR-019~021) */
export interface ForecastRange {
  /** 예측 구간 날짜 라벨 배열 — Slider index의 도메인 */
  dates: string[]
  /** 초기(기본) 선택 [startIndex, endIndex] — 페이지 재진입 시 복원값 */
  defaultRange: [number, number]
  /** 팝업 하단 양끝 라벨 'MM. DD' */
  minLabel: string
  maxLabel: string
}

/** 자원 1개의 진단 전체 */
export interface ResourceOptimizationDiagnosis {
  resourceId: string
  resourceName: string
  /** '2026. 02. 19 00:10:14' — fixture 권위값 */
  analyzedAt: string
  /** '2026. 02. 20 ~ 2026. 03. 21' */
  forecastPeriodText: string
  range: ForecastRange
  /** 항상 [cpu, memory, disk] 순(FR-010) */
  metrics: ResourceMetricDiagnosis[]
}
