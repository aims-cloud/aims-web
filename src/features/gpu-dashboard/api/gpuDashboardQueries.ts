import { ApiError } from '../../../shared/api'
import { DEFAULT_PERIOD, isPeriodPreset } from '../model/period'
import type { AppliedFilter, AppliedRange, TopRankKind } from '../types/dashboard'
import type { GpuMetric, TrendScope } from './gpuDashboardApi'
import { MappingError } from './gpuDashboardMapper'

/**
 * GPU 대시보드 query key·필터 정규화·재시도·오류 분류 (query contract §3·§4·§8).
 */

/** URL Search Params 상태(Phase 1 키 유지: role·zone·vms·types·period) */
export interface GpuDashboardUrlState {
  role: string | null
  zone: string | null
  vms: string | null
  types: string | null
  period: string | null
}

const normalizeList = (raw: string | null): readonly string[] =>
  Array.from(
    new Set(
      (raw ?? '')
        .split(',')
        .map((value) => value.trim())
        .filter((value) => value !== ''),
    ),
  ).sort((a, b) => a.localeCompare(b))

/**
 * GPU-DASHBOARD-API-UI-DIFF-003: URL 상태 → 정규형. 다중 선택은 정렬 + 중복 제거로 선택 순서가 달라도 같은 key.
 * GPU-DASHBOARD-API-UI-DIFF-005: 유형 값은 서버 옵션 그대로(Phase 1의 PassThrough/MIG/vGPU 열거 검사 제거).
 * GPU-DASHBOARD-API-UI-DIFF-006: period 미지정·미지 값은 기본 `1h`.
 */
export function normalizeFilter(state: GpuDashboardUrlState): AppliedFilter {
  const role = state.role === null || state.role === '' ? null : state.role
  const deploymentId = state.zone === null || state.zone === '' ? null : state.zone
  return {
    role,
    deploymentId,
    vmIds: normalizeList(state.vms),
    gpuTypes: normalizeList(state.types),
    period: isPeriodPreset(state.period) ? state.period : DEFAULT_PERIOD,
  }
}

/**
 * `range`가 key에 들어가므로 새로고침(새 `to`)마다 새 key가 되어 늦은 응답이 최신 화면을 덮어쓰지 않는다.
 */
export const gpuDashboardKeys = {
  all: ['gpu-dashboard'] as const,
  filterOptions: () => ['gpu-dashboard', 'filter-options'] as const,
  thresholds: () => ['gpu-dashboard', 'thresholds'] as const,
  dashboards: () => ['gpu-dashboard', 'dashboard'] as const,
  dashboard: (filter: AppliedFilter, range: AppliedRange) =>
    ['gpu-dashboard', 'dashboard', filter, range] as const,
  gpuRanking: (metric: GpuMetric, filter: AppliedFilter, range: AppliedRange) =>
    ['gpu-dashboard', 'ranking', 'gpus', metric, filter, range] as const,
  trends: (scope: TrendScope, metric: GpuMetric, filter: AppliedFilter, range: AppliedRange) =>
    ['gpu-dashboard', 'trends', scope, metric, filter, range] as const,
}

/** GPU-DASHBOARD-API-UI-DIFF-013: Top5 카드 6장 ↔ 순위·시계열 `metric` enum 매핑(⑤⑥은 별도 순위 조회) */
export const CARD_METRIC: Record<TopRankKind, { scope: TrendScope; metric: GpuMetric }> = {
  vmGpuUtil: { scope: 'vms', metric: 'GPU_UTILIZATION' },
  vmVramUtil: { scope: 'vms', metric: 'VRAM_UTILIZATION' },
  gpuGpuUtil: { scope: 'gpus', metric: 'GPU_UTILIZATION' },
  gpuVramUtil: { scope: 'gpus', metric: 'VRAM_UTILIZATION' },
  gpuVramUsed: { scope: 'gpus', metric: 'VRAM_USED' },
  gpuPeakVram: { scope: 'gpus', metric: 'PEAK_VRAM' },
}

export const TOP_RANK_TITLES: Record<TopRankKind, string> = {
  vmGpuUtil: 'vm Top5 - GPU Utilization',
  vmVramUtil: 'vm Top5 - VRAM Utilization',
  gpuGpuUtil: 'GPU 할당 단위 Top5 - GPU Utilization',
  gpuVramUtil: 'GPU 할당 단위 Top5 - VRAM Utilization',
  gpuVramUsed: 'GPU 할당 단위 Top5 - VRAM Used',
  gpuPeakVram: 'GPU 할당 단위 Top5 - Peak VRAM',
}

/**
 * GPU-DASHBOARD-API-UI-DIFF-018: 자동 갱신 주기 ↔ Figma·API 어디에도 없음 → 60초(Clarify 2026-09-15).
 * 페이지 타이머 1곳에서만 사용한다. 임의 변경 금지.
 */
export const AUTO_REFRESH_INTERVAL_MS = 60_000

const NO_RETRY = new Set([401, 403])
/** 인증(401·403)은 공통 client가 갱신을 담당하고, 계약 위반은 재시도해도 같으므로 제외. 그 외 1회. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY.has(error.status)) return false
  if (error instanceof MappingError) return false
  return failureCount < 1
}

/**
 * GPU-DASHBOARD-API-UI-DIFF-019: 위젯 오류 문구 분류.
 * 실측 2026-09-15: 요청 검증 실패(미지 metric·from/to 누락)도 403 빈 body로 온다 → 'forbidden' 문구는
 * 권한 외 원인일 수 있어 요청은 항상 계약대로 구성한다(B-목록 기록).
 */
export type GpuDashboardErrorKind = 'forbidden' | 'network' | 'contract' | 'server'

export function classifyGpuDashboardError(error: unknown): GpuDashboardErrorKind {
  if (error instanceof MappingError) return 'contract'
  if (error instanceof ApiError) {
    if (error.status === 403) return 'forbidden'
    if (error.status === 0) return 'network'
  }
  return 'server'
}

const DEFAULT_MESSAGES: Record<GpuDashboardErrorKind, string> = {
  forbidden: '권한이 없어 조회할 수 없습니다.',
  network: '네트워크 오류가 발생했습니다.',
  contract: '응답 형식을 해석할 수 없습니다.',
  server: 'GPU 대시보드 데이터를 불러오지 못했습니다.',
}

export function gpuDashboardErrorMessage(error: unknown, fallback?: string): string {
  const kind = classifyGpuDashboardError(error)
  if (kind === 'contract' && error instanceof MappingError) return `${DEFAULT_MESSAGES.contract} (${error.field})`
  if (
    kind === 'server' &&
    error instanceof ApiError &&
    error.status >= 400 &&
    error.status < 500 &&
    error.message !== ''
  ) {
    return error.message
  }
  if (kind === 'server' && fallback !== undefined) return fallback
  return DEFAULT_MESSAGES[kind]
}
