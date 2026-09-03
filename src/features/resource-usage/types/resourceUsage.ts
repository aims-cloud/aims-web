/**
 * 리소스 사용률 도메인 타입 (specs/013-resource-usage/data-model.md).
 * API 미연동 — 화면 ViewModel + fixture 전용.
 */

/** 탭 구분 — URL `?tab=` 값과 동일(Clarifications) */
export type ResourceUsageKind = 'node' | 'virtual-server' | 'pod'

/** 사용률 1개 — percentage는 저장하지 않고 파생한다(R-4) */
export interface UsageMetric {
  used: number
  total: number
}

/** total 0은 0%로 안전 처리(FR-007) */
export function metricPercent(metric: UsageMetric): number {
  if (metric.total <= 0) return 0
  return Math.round((metric.used / metric.total) * 100)
}

/** 정렬용 수치 — 값 없음(null)은 최하위(FR-016, 표시 문자열 정렬 금지) */
export function metricSortValue(metric: UsageMetric | null): number {
  if (metric === null) return -1
  return metricPercent(metric)
}

/** 상단 목록 행 — 파드는 disk/gpu 지표가 없다(null, 컬럼에도 미노출 — FR-006) */
export interface ResourceUsageItem {
  id: string
  kind: ResourceUsageKind
  resourceType: string
  displayName: string
  deploymentZone: string
  tags: string[]
  /** 관측일 YYYY-MM-DD — 날짜 필터 일치 기준(R-5) */
  observedDate: string
  cpuMax: UsageMetric
  cpuAvg: UsageMetric
  cpuMin: UsageMetric
  memMax: UsageMetric
  memAvg: UsageMetric
  memMin: UsageMetric
  diskMax: UsageMetric | null
  diskAvg: UsageMetric | null
  diskMin: UsageMetric | null
  gpuMax: UsageMetric | null
}

/** 하단 기간별 행 — 지표 집합은 리소스 kind를 따른다(FR-009) */
export interface PeriodUsageItem {
  id: string
  resourceId: string
  targetName: string
  /** 기간 표기 — 표본 일 단위(2025-07-01) */
  period: string
  cpuMax: UsageMetric
  cpuAvg: UsageMetric
  cpuMin: UsageMetric
  memMax: UsageMetric
  memAvg: UsageMetric
  memMin: UsageMetric
  diskMax: UsageMetric | null
  diskAvg: UsageMetric | null
  diskMin: UsageMetric | null
  gpuMax: UsageMetric | null
}
