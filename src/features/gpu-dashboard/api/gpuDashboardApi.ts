import { apiClient, type QueryParams } from '../../../shared/api'
import type { AppliedFilter, AppliedRange } from '../types/dashboard'

/**
 * GPU 대시보드 API (Swagger 태그 `GPU 대시보드`, specs/003-gpu-dashboard/contracts/api-contract.md).
 *
 * GPU-DASHBOARD-API-UI-DIFF-001: mock fixture 공급 계층 ↔ 실서버 12 endpoint → 공통 apiClient만 사용.
 *   API 실패 시 fixture fallback 없음. 통합 endpoint 1회 + 순위 2회 + (차트 보기 시) 시계열.
 * GPU-DASHBOARD-API-UI-DIFF-002: 다중 선택 ↔ `string[]` 파라미터 → 공통 QueryParams 배열(반복 키).
 * GPU-DASHBOARD-API-UI-DIFF-020: `/summary`·`/distributions/*`·`/rankings/vms`는 통합 응답이 대체하므로
 *   함수를 만들지 않는다. `dataSource`는 DTO에만 두고 화면에 노출하지 않는다(실측값 "THANOS", 의미 미확인 A-6).
 * Bearer 주입·envelope 해제·인증 실패 재시도는 공통 client 책임.
 */
const BASE = '/api/v1/dashboards/gpu'

export type GpuMetric = 'GPU_UTILIZATION' | 'VRAM_UTILIZATION' | 'VRAM_USED' | 'PEAK_VRAM'
export type TrendScope = 'vms' | 'gpus'

/** Swagger에 required·nullable 표기가 없어 전 필드 optional. 서버 키 그대로. */
export interface GpuSummaryDto {
  allocatedGpuCount?: number | null
  idleGpuCount?: number | null
  highUtilizationGpuCount?: number | null
  vramUtilization?: number | null
  vramUsedMb?: number | null
  vramTotalMb?: number | null
  peakVramMb?: number | null
}

export interface GpuDistributionDto {
  id?: string | null
  name?: string | null
  gpuUtilization?: number | null
  vramUtilization?: number | null
  gpuCount?: number | null
}

export interface GpuRankingDto {
  id?: string | null
  name?: string | null
  value?: number | null
  unit?: string | null
  projectName?: string | null
  credentialName?: string | null
  vmId?: string | null
  gpuType?: string | null
  allocationType?: string | null
}

export interface GpuTrendDataPointDto {
  /** Unix 초 */
  timestamp?: number | null
  value?: number | null
}

export interface GpuTrendDto {
  id?: string | null
  name?: string | null
  dataPoints?: GpuTrendDataPointDto[] | null
}

export interface GpuThresholdDto {
  idleGpuUtilization?: number | null
  highGpuUtilization?: number | null
  highVramUtilization?: number | null
}

/** PUT body — 3필드 전체 전송(부분 갱신 계약 없음, DIFF-008) */
export interface UpdateGpuThresholdRequest {
  idleGpuUtilization: number
  highGpuUtilization: number
  highVramUtilization: number
}

export interface GpuFilterOptionsDto {
  roles?: string[] | null
  deploymentIds?: string[] | null
  vms?: { id?: string | null; name?: string | null }[] | null
  gpuTypes?: string[] | null
  allocationTypes?: string[] | null
}

export interface GpuDashboardResponseDto {
  summary?: GpuSummaryDto | null
  vmDistribution?: GpuDistributionDto[] | null
  gpuTypeDistribution?: GpuDistributionDto[] | null
  vmGpuUtilizationTop?: GpuRankingDto[] | null
  vmVramUtilizationTop?: GpuRankingDto[] | null
  gpuUtilizationTop?: GpuRankingDto[] | null
  gpuVramUtilizationTop?: GpuRankingDto[] | null
  thresholds?: GpuThresholdDto | null
  dataSource?: string | null
}

/**
 * GPU-DASHBOARD-API-UI-DIFF-003: URL 필터 상태(role·zone·vms·types·period) ↔ 공통 파라미터
 *   `role[]`·`deploymentId[]`·`vmId[]`·`gpuTypes[]`·`from`·`to` → null·빈 배열은 생략.
 * GPU-DASHBOARD-API-UI-DIFF-006: `from/to`는 모든 조회에 함께 보낸다(요약·분포·순위의 집계 시점 의미는 A-4 미확인).
 */
export function toQueryParams(filter: AppliedFilter, range: AppliedRange): QueryParams {
  return {
    role: filter.role === null ? undefined : [filter.role],
    deploymentId: filter.deploymentId === null ? undefined : [filter.deploymentId],
    vmId: filter.vmIds.length === 0 ? undefined : filter.vmIds,
    gpuTypes: filter.gpuTypes.length === 0 ? undefined : filter.gpuTypes,
    from: range.from,
    to: range.to,
  }
}

/** #1 통합 조회 — 요약·분포 2·Top5 ①~④·임계치·dataSource */
export function fetchDashboard(params: QueryParams, signal?: AbortSignal) {
  return apiClient.get<GpuDashboardResponseDto>(BASE, { params, signal })
}

/**
 * GPU-DASHBOARD-API-UI-DIFF-013: Top5 ⑤ VRAM Used·⑥ Peak VRAM ↔ 통합 응답에 없음 → `/rankings/gpus` 2회.
 * 실측 2026-09-15: 알 수 없는 `metric`은 403 빈 body → enum 외 값을 보내지 않는다.
 */
export function fetchGpuRankings(metric: GpuMetric, params: QueryParams, signal?: AbortSignal) {
  return apiClient.get<GpuRankingDto[]>(`${BASE}/rankings/gpus`, {
    params: { ...params, metric, limit: 5 },
    signal,
  })
}

/** GPU-DASHBOARD-API-UI-DIFF-016: 시계열은 카드가 차트 보기일 때만 `/trends/{vms|gpus}` 조회. `from/to` 필수. */
export function fetchTrends(scope: TrendScope, metric: GpuMetric, params: QueryParams, signal?: AbortSignal) {
  return apiClient.get<GpuTrendDto[]>(`${BASE}/trends/${scope}`, {
    params: { ...params, metric, limit: 5 },
    signal,
  })
}

export function fetchFilterOptions(signal?: AbortSignal) {
  return apiClient.get<GpuFilterOptionsDto>(`${BASE}/filter-options`, { signal })
}

export function fetchThresholds(signal?: AbortSignal) {
  return apiClient.get<GpuThresholdDto>(`${BASE}/thresholds`, { signal })
}

/** #11 — 유일한 변경 API. 서버 공용 정책 저장(DIFF-008). */
export function updateThresholds(body: UpdateGpuThresholdRequest) {
  return apiClient.put<GpuThresholdDto>(`${BASE}/thresholds`, { body })
}
