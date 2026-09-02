/**
 * 통합 보고서 도메인 타입 (specs/012-integrated-report/data-model.md).
 * API 미연동 — 화면 ViewModel + fixture 전용. request/response 모델을 만들지 않는다.
 * kind/resourceType 옵션 집합은 Figma에 미노출이라 관측 값에서 유추했다(research R-5) —
 * API 연동 시 서버 enum으로 교체한다.
 */
export type ReportKind = 'openstack' | 'vmware'
export type ReportFrequency = 'daily' | 'monthly' | 'yearly'
export type ReportResourceType = 'server' | 'virtualServer'

/** 01 개요 · 03 자원 현황 공용 행 — 값은 표시 문자열(0대, 0 Core, 0%) */
export interface ReportUsageRow {
  label: string
  total: string
  used: string
  usageRate: string
}

/** 02 서버정보 행 — Figma에 빈 상태만 정의되어 초기 fixture는 전부 [] (research R-7) */
export interface ReportKeyValue {
  label: string
  value: string
}

/** 04 일별 사용 현황 행 — 구분/CPU 평균/CPU 최대/메모리 평균/메모리 최대/디스크 평균/디스크 최대 */
export interface ReportDailyUsageRow {
  label: string
  cpuAvg: string
  cpuMax: string
  memAvg: string
  memMax: string
  diskAvg: string
  diskMax: string
}

/** 04 섹션의 대상별 카드 1장 — average는 파란 하이라이트 요약 행 */
export interface ReportDailyUsageGroup {
  targetName: string
  rows: ReportDailyUsageRow[]
  average: ReportDailyUsageRow
}

/** 05 섹션 차트 1개 — values는 seriesNames 순서, y축 0~100(%) */
export interface ReportChartPoint {
  category: string
  values: number[]
}

export interface ReportChart {
  id: string
  title: string
  seriesNames: string[]
  points: ReportChartPoint[]
}

/** 05 섹션의 대상별 카드 1장 — 2열 차트 그리드 */
export interface ReportChartGroup {
  targetName: string
  charts: ReportChart[]
}

/** 통합 보고서 1건 — 메타 + 문서 본문 */
export interface IntegratedReport {
  id: string
  title: string
  kind: ReportKind
  frequency: ReportFrequency
  periodStart: string
  periodEnd: string
  resourceType: ReportResourceType
  targetIds: string[]
  includeCharts: boolean
  author: string
  /** 카드 표기용 생성 일시 (YYYY-MM-DD) */
  createdAtText: string
  /** 문서 메타 스트립용 생성일자 (YYYY-MM-DD HH:mm:ss) */
  createdAtFullText: string
  overview: ReportUsageRow[]
  serverInfo: ReportKeyValue[]
  resourceStatuses: ReportUsageRow[]
  dailyUsages: ReportDailyUsageGroup[]
  /** includeCharts=false면 빈 배열 — 05 섹션 빈 상태 */
  resourceUsageSeries: ReportChartGroup[]
}

/** 생성/수정 폼 상태 — 필수 검증 전이므로 전 필드 미입력 허용 */
export interface ReportDraft {
  kind: ReportKind | null
  frequency: ReportFrequency | null
  startDate: Date | null
  endDate: Date | null
  title: string
  resourceType: ReportResourceType | null
  targetIds: string[]
  includeCharts: boolean | null
}

/** 대상 트리 fixture 노드 — leaf만 보고서 대상으로 선택된다 */
export interface ReportTargetNode {
  id: string
  name: string
  children?: ReportTargetNode[]
}
