/**
 * GPU 대시보드 화면 모델 (Phase 2 API 연동).
 * 명세: specs/003-gpu-dashboard/data-model.md P2-4 · contracts/api-query-contract.md §3
 *
 * 서버 DTO는 `api/gpuDashboardApi.ts`에 두고, 이 파일은 컴포넌트가 소비하는 형태만 정의한다.
 * 값이 없는 필드는 `null`로 보존한다(0으로 바꾸지 않음 — FR-018·FR-023).
 */

export interface FilterOption {
  value: string
  label: string
}

/** 기간 프리셋. 기본 `1h`(Clarify 2026-09-15). */
export type PeriodPreset = '1h' | '6h' | '24h' | '7d'

/**
 * query key와 요청에 쓰는 정규형 필터. 다중 선택은 정렬·중복 제거되어
 * 선택 순서만 달라도 같은 key가 된다(query contract §3).
 * null·빈 배열 = 파라미터 생략(서버 전체 범위, FR-016).
 */
export interface AppliedFilter {
  role: string | null
  deploymentId: string | null
  vmIds: readonly string[]
  gpuTypes: readonly string[]
  period: PeriodPreset
}

/** ISO 8601 UTC(`Z`). 새로고침 시점에 1회 계산해 모든 위젯이 공유한다. */
export interface AppliedRange {
  from: string
  to: string
}

export interface GpuDashboardFilterOptions {
  roles: FilterOption[]
  /** GPU-DASHBOARD-API-UI-DIFF-004: 배포영역 표시명 ↔ `deploymentIds: string[]`(ID만) → label = ID */
  deployZones: FilterOption[]
  vms: FilterOption[]
  /** GPU-DASHBOARD-API-UI-DIFF-005: 유형 필터 옵션 = 서버 `gpuTypes` 그대로(Clarify 2026-09-15) */
  gpuTypes: FilterOption[]
  /** 대응 필터 파라미터가 없어 화면에 노출하지 않는다(api-contract A-1). */
  allocationTypes: string[]
  periods: FilterOption[]
}

/**
 * GPU-DASHBOARD-API-UI-DIFF-007: Figma "활성 GPU 수(GPU Util > 10%)" ↔ `summary.allocatedGpuCount`(임계값 없음)
 *   → 카드1은 "할당 GPU 수". 활성 임계치는 화면 모델에서 제거.
 * GPU-DASHBOARD-API-UI-DIFF-010: Peak VRAM 대상 VM ↔ 계약에 필드 없음 → 보조 표기 없음.
 */
export interface GpuSummary {
  allocatedGpuCount: number | null
  idleGpuCount: number | null
  highUsageGpuCount: number | null
  /** 0~100 */
  vramUtilizationPercent: number | null
  /** MB — 표시 시 formatGb(DIFF-009) */
  vramUsedMb: number | null
  vramTotalMb: number | null
  peakVramMb: number | null
}

/**
 * GPU-DASHBOARD-API-UI-DIFF-011: VM 툴팁 "GPU: 4개 (PassThrough 3 / MIG 1)" ↔ `gpuCount`만 → 유형 세부 없음.
 * GPU-DASHBOARD-API-UI-DIFF-012: 카드2 개별 GPU 3계열 산점도 ↔ `/distributions/types` 유형별 집계 → 점 1개 = 유형 1개.
 * util이 null이면 산점도에서 포인트를 제외한다(축·범례 유지, DIFF-022).
 */
export interface DistributionPoint {
  id: string
  name: string | null
  gpuUtil: number | null
  vramUtil: number | null
  gpuCount: number | null
}

export type TopRankKind =
  | 'vmGpuUtil'
  | 'vmVramUtil'
  | 'gpuGpuUtil'
  | 'gpuVramUtil'
  | 'gpuVramUsed'
  | 'gpuPeakVram'

/**
 * GPU-DASHBOARD-API-UI-DIFF-013: 단위 `'%' | 'GB'` 고정 ↔ 서버 `unit: string` → 서버 값 그대로 표시.
 * GPU-DASHBOARD-API-UI-DIFF-014: 메타 "가상머신" 이름 ↔ `vmId`만 → filter-options `vms`에서 이름 조회, 없으면 vmId.
 * GPU-DASHBOARD-API-UI-DIFF-022: `value === null` = 미수집(항목은 있으나 값 없음). 0은 유효한 0.
 */
export interface TopRankItem {
  id: string
  name: string | null
  value: number | null
  unit: string | null
  role: string | null
  deployZone: string | null
  vmId: string | null
  vmName: string | null
  allocationType: string | null
  gpuType: string | null
}

export interface TrendPoint {
  /** Unix 초 */
  timestamp: number
  /** null = 결측(끊김으로 표시, 보간 금지) */
  value: number | null
}

/** GPU-DASHBOARD-API-UI-DIFF-016: 시계열은 `/trends` 응답의 계열(name)·포인트만 사용한다. 집계값으로 만들지 않는다. */
export interface TrendSeries {
  id: string
  name: string | null
  /** timestamp 오름차순 */
  points: TrendPoint[]
}

/** GPU-DASHBOARD-API-UI-DIFF-008: 서버 공용 정책(GET/PUT /thresholds). 활성 기준 없음(DIFF-007). */
export interface ThresholdSettings {
  idleGpuUtil: number | null
  highGpuUtil: number | null
  highVramUtil: number | null
}

/** 통합 조회(`GET /dashboards/gpu`)를 화면 모델로 변환한 결과. thresholds·dataSource는 노출하지 않는다. */
export interface GpuDashboardData {
  summary: GpuSummary
  vmDistribution: DistributionPoint[]
  typeDistribution: DistributionPoint[]
  vmGpuUtilizationTop: TopRankItem[]
  vmVramUtilizationTop: TopRankItem[]
  gpuUtilizationTop: TopRankItem[]
  gpuVramUtilizationTop: TopRankItem[]
}
