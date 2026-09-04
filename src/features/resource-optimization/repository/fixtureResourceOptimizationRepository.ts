import type {
  ForecastPoint,
  ForecastRange,
  MetricType,
  OptimizationResourceNode,
  ResourceMetricDiagnosis,
  ResourceOptimizationDiagnosis,
  ScaleUpPrediction,
} from '../types/resourceOptimization'
import { METRIC_TITLES } from '../types/resourceOptimization'
import type { ResourceOptimizationRepository } from './resourceOptimizationRepository'

/**
 * 읽기 전용 fixture 구현 (013/016 선례 — specs/018 research R-3e).
 * 시계열은 고정 파라미터의 순수 공식으로 모듈 로드 시 1회 생성한다 —
 * 같은 입력이면 항상 같은 값(결정적, FR-024). Math.random·현재 시각 미사용.
 * 표시값(displayValue·usageRate·날짜)은 전부 리터럴 권위값이다(FR-011).
 */

/** Figma 13:121602 트리 구조 재현 — 진단 leaf 3개 + 비진단 leaf 1개(가드 검증). */
const RESOURCE_TREE: OptimizationResourceNode[] = [
  { id: 'openstack-gpu-1', label: 'Openstack-GPU', parentId: null, diagnosable: false },
  { id: 'openstack-200', label: 'openstack-200', parentId: null, diagnosable: false },
  { id: 'cm-nfs', label: 'cm-nfs', parentId: 'openstack-200', diagnosable: true },
  { id: 'cm-web', label: 'cm-web', parentId: 'openstack-200', diagnosable: true },
  { id: 'openstack-50', label: 'openstack-50', parentId: null, diagnosable: false },
  { id: 'cm-batch', label: 'cm-batch', parentId: 'openstack-50', diagnosable: true },
  // 진단 결과 없는 leaf — 클릭해도 선택되지 않아야 한다(FR-004 가드 검증)
  { id: 'cm-legacy', label: 'cm-legacy', parentId: 'openstack-50', diagnosable: false },
  { id: 'openstack-bfarm', label: 'Openstack-B팜', parentId: null, diagnosable: false },
  { id: 'openstack-gpu-2', label: 'Openstack-GPU', parentId: null, diagnosable: false },
  { id: 'vcenter-43', label: 'vcenter-43', parentId: null, diagnosable: false },
  { id: 'vcenter-90', label: 'vcenter-90', parentId: null, diagnosable: false },
]

/** 실제 구간 날짜(02.08~02.19, 분석 시점 02.19 포함) — 'MM.DD' 리터럴. */
const ACTUAL_DATES = [
  '02.08', '02.09', '02.10', '02.11', '02.12', '02.13',
  '02.14', '02.15', '02.16', '02.17', '02.18', '02.19',
] as const

/** 예측 구간 날짜(02.20~03.21) — 예측기간 텍스트·Slider 도메인과 일치. */
const FORECAST_DATES = [
  '02.20', '02.21', '02.22', '02.23', '02.24', '02.25', '02.26', '02.27', '02.28',
  '03.01', '03.02', '03.03', '03.04', '03.05', '03.06', '03.07', '03.08', '03.09',
  '03.10', '03.11', '03.12', '03.13', '03.14', '03.15', '03.16', '03.17', '03.18',
  '03.19', '03.20', '03.21',
] as const

const ANALYSIS_INDEX = ACTUAL_DATES.length - 1

const FORECAST_RANGE: ForecastRange = {
  dates: [...FORECAST_DATES],
  defaultRange: [0, FORECAST_DATES.length - 1],
  minLabel: '02. 20',
  maxLabel: '03. 21',
}

interface SeriesParams {
  /** 실제 구간 기준값·진폭 — metric별 상이한 결정적 곡선(research R-1e) */
  base: number
  amplitude: number
  /** 예측 구간 1점당 증가량(양수=증설 접근) */
  slope: number
  /** 파형 위상 — 자원·metric 조합마다 달라 곡선이 겹치지 않는다 */
  phase: number
  /** 마지막 실제 값 = 카드 '사용률' 표시값과 일치시키는 권위값 */
  lastActual: number
  /** 실제 구간 결측 index — 'X' 표기 검증(FR-014/018) */
  missingActualIndex?: number
}

function clamp(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value * 100) / 100))
}

/** 고정 파라미터 순수 공식 — 호출마다 동일한 배열을 만든다(결정적). */
function buildPoints(params: SeriesParams): ForecastPoint[] {
  const { base, amplitude, slope, phase, lastActual, missingActualIndex } = params
  const points: ForecastPoint[] = []

  ACTUAL_DATES.forEach((category, index) => {
    const isLast = index === ANALYSIS_INDEX
    const wave = base + amplitude * Math.sin(index * 0.9 + phase)
    const actual = missingActualIndex === index ? null : clamp(isLast ? lastActual : wave)
    points.push({
      category,
      actual,
      // 분석 시점 점은 forecast도 보유해 실선→점선 경계가 이어진다(data-model §3)
      forecast: isLast ? clamp(lastActual) : null,
      lowerBound: isLast ? clamp(lastActual) : null,
      upperBound: isLast ? clamp(lastActual) : null,
    })
  })

  FORECAST_DATES.forEach((category, index) => {
    const step = index + 1
    const wave = amplitude * Math.sin((ANALYSIS_INDEX + step) * 0.7 + phase)
    const forecast = clamp(lastActual + slope * step + wave)
    points.push({
      category,
      actual: null,
      forecast,
      lowerBound: clamp(forecast - 4 - step * 0.35),
      upperBound: clamp(forecast + 4 + step * 0.5),
    })
  })

  return points
}

interface MetricFixture {
  metricType: MetricType
  usageRate: number
  threshold: number
  scaleUp: ScaleUpPrediction
  series: SeriesParams
}

function buildMetric(fixture: MetricFixture): ResourceMetricDiagnosis {
  return {
    metricType: fixture.metricType,
    title: METRIC_TITLES[fixture.metricType],
    usageRate: fixture.usageRate,
    threshold: fixture.threshold,
    scaleUp: fixture.scaleUp,
    points: buildPoints(fixture.series),
    analysisIndex: ANALYSIS_INDEX,
  }
}

/** cm-nfs — 스펙 고정값(CPU 279일/36.92%, 메모리 14일/97.43%, 디스크 365+일/28.73%). */
const CM_NFS_DIAGNOSIS: ResourceOptimizationDiagnosis = {
  resourceId: 'cm-nfs',
  resourceName: 'cm-nfs',
  analyzedAt: '2026. 02. 19 00:10:14',
  forecastPeriodText: '2026. 02. 20 ~ 2026. 03. 21',
  range: FORECAST_RANGE,
  metrics: [
    buildMetric({
      metricType: 'cpu',
      usageRate: 36.92,
      threshold: 90,
      scaleUp: {
        displayValue: '279일',
        predictedDate: '2026. 11. 25',
        description: '279일 후',
        trendStartLabel: '26.02.19',
        trendEndLabel: '26.11.25',
        trendStartValue: 36.92,
        trendEndValue: 90,
      },
      series: { base: 40, amplitude: 3.5, slope: 0.55, phase: 0.4, lastActual: 36.92, missingActualIndex: 3 },
    }),
    buildMetric({
      metricType: 'memory',
      usageRate: 97.43,
      threshold: 90,
      scaleUp: {
        displayValue: '14일',
        predictedDate: '2026. 03. 05',
        description: '14일 후',
        trendStartLabel: '26.02.19',
        trendEndLabel: '26.03.05',
        trendStartValue: 84,
        trendEndValue: 90,
      },
      series: { base: 82, amplitude: 3, slope: 0.45, phase: 1.1, lastActual: 97.43 },
    }),
    buildMetric({
      metricType: 'disk',
      usageRate: 28.73,
      threshold: 90,
      scaleUp: {
        displayValue: '365+일',
        predictedDate: '2027. 02. 19 이후',
        description: '365일 초과',
        trendStartLabel: '26.02.19',
        trendEndLabel: '27.02.19',
        trendStartValue: 28.73,
        trendEndValue: 52,
      },
      series: { base: 26, amplitude: 2.5, slope: 0.28, phase: 2.2, lastActual: 28.73 },
    }),
  ],
}

/** cm-web — 자원 전환 시 갱신 검증용(값·분석 시각이 cm-nfs와 다르다, SC-003). */
const CM_WEB_DIAGNOSIS: ResourceOptimizationDiagnosis = {
  resourceId: 'cm-web',
  resourceName: 'cm-web',
  analyzedAt: '2026. 02. 19 01:42:08',
  forecastPeriodText: '2026. 02. 20 ~ 2026. 03. 21',
  range: FORECAST_RANGE,
  metrics: [
    buildMetric({
      metricType: 'cpu',
      usageRate: 61.08,
      threshold: 90,
      scaleUp: {
        displayValue: '96일',
        predictedDate: '2026. 05. 26',
        description: '96일 후',
        trendStartLabel: '26.02.19',
        trendEndLabel: '26.05.26',
        trendStartValue: 61.08,
        trendEndValue: 90,
      },
      series: { base: 58, amplitude: 4.5, slope: 0.6, phase: 0.9, lastActual: 61.08 },
    }),
    buildMetric({
      metricType: 'memory',
      usageRate: 45.31,
      threshold: 90,
      scaleUp: {
        displayValue: '212일',
        predictedDate: '2026. 09. 19',
        description: '212일 후',
        trendStartLabel: '26.02.19',
        trendEndLabel: '26.09.19',
        trendStartValue: 45.31,
        trendEndValue: 90,
      },
      series: { base: 46, amplitude: 3, slope: 0.4, phase: 1.8, lastActual: 45.31, missingActualIndex: 6 },
    }),
    buildMetric({
      metricType: 'disk',
      usageRate: 73.5,
      threshold: 90,
      scaleUp: {
        displayValue: '41일',
        predictedDate: '2026. 04. 01',
        description: '41일 후',
        trendStartLabel: '26.02.19',
        trendEndLabel: '26.04.01',
        trendStartValue: 73.5,
        trendEndValue: 90,
      },
      series: { base: 70, amplitude: 2, slope: 0.5, phase: 2.7, lastActual: 73.5 },
    }),
  ],
}

/** cm-batch — 접힌 그룹(openstack-50) 하위 진단 leaf. */
const CM_BATCH_DIAGNOSIS: ResourceOptimizationDiagnosis = {
  resourceId: 'cm-batch',
  resourceName: 'cm-batch',
  analyzedAt: '2026. 02. 18 23:05:51',
  forecastPeriodText: '2026. 02. 20 ~ 2026. 03. 21',
  range: FORECAST_RANGE,
  metrics: [
    buildMetric({
      metricType: 'cpu',
      usageRate: 18.4,
      threshold: 90,
      scaleUp: {
        displayValue: '365+일',
        predictedDate: '2027. 02. 18 이후',
        description: '365일 초과',
        trendStartLabel: '26.02.18',
        trendEndLabel: '27.02.18',
        trendStartValue: 18.4,
        trendEndValue: 40,
      },
      series: { base: 19, amplitude: 2, slope: 0.2, phase: 0.2, lastActual: 18.4 },
    }),
    buildMetric({
      metricType: 'memory',
      usageRate: 88.02,
      threshold: 90,
      scaleUp: {
        displayValue: '6일',
        predictedDate: '2026. 02. 25',
        description: '6일 후',
        trendStartLabel: '26.02.18',
        trendEndLabel: '26.02.25',
        trendStartValue: 88.02,
        trendEndValue: 90,
      },
      series: { base: 85, amplitude: 2.5, slope: 0.7, phase: 1.4, lastActual: 88.02 },
    }),
    buildMetric({
      metricType: 'disk',
      usageRate: 54.19,
      threshold: 90,
      scaleUp: {
        displayValue: '148일',
        predictedDate: '2026. 07. 16',
        description: '148일 후',
        trendStartLabel: '26.02.18',
        trendEndLabel: '26.07.16',
        trendStartValue: 54.19,
        trendEndValue: 90,
      },
      series: { base: 52, amplitude: 3.5, slope: 0.35, phase: 3.1, lastActual: 54.19 },
    }),
  ],
}

const DIAGNOSES: Record<string, ResourceOptimizationDiagnosis> = {
  'cm-nfs': CM_NFS_DIAGNOSIS,
  'cm-web': CM_WEB_DIAGNOSIS,
  'cm-batch': CM_BATCH_DIAGNOSIS,
}

export const fixtureResourceOptimizationRepository: ResourceOptimizationRepository = {
  getResourceTree() {
    return RESOURCE_TREE
  },

  getDiagnosis(resourceId) {
    return DIAGNOSES[resourceId] ?? null
  },

  getDefaultResourceId() {
    return 'cm-nfs'
  },
}
