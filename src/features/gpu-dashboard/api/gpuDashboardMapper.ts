import { PERIOD_OPTIONS } from '../model/period'
import type {
  DistributionPoint,
  FilterOption,
  GpuDashboardData,
  GpuDashboardFilterOptions,
  GpuSummary,
  ThresholdSettings,
  TopRankItem,
  TrendSeries,
} from '../types/dashboard'
import type {
  GpuDashboardResponseDto,
  GpuDistributionDto,
  GpuFilterOptionsDto,
  GpuRankingDto,
  GpuSummaryDto,
  GpuThresholdDto,
  GpuTrendDto,
} from './gpuDashboardApi'

/**
 * 서버 DTO → 화면 모델 (query contract §1). null 보존, 단위 변환 없음(표시 계층 `gpuDashboardFormat.ts`).
 *
 * GPU-DASHBOARD-API-UI-DIFF-022: 숫자가 아니면 null(미수집), 0은 0. 알 수 없는 enum 문자열(unit·allocationType)은 원값 보존.
 */
export class MappingError extends Error {
  readonly field: string
  constructor(field: string, reason: string) {
    super(`GPU 대시보드 응답의 ${field} 필드를 해석할 수 없습니다 (${reason}).`)
    this.name = 'MappingError'
    this.field = field
  }
}

const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

const str = (value: unknown): string | null => (typeof value === 'string' ? value : null)

function requireArray<T>(value: T[] | null | undefined, field: string): T[] {
  if (value === null || value === undefined) return []
  if (!Array.isArray(value)) throw new MappingError(field, '배열이 아님')
  return value
}

/** GPU-DASHBOARD-API-UI-DIFF-007·010: activeGpuCount·peakVram.vmName 없음 — 계약 필드만 매핑 */
export function mapSummary(dto: GpuSummaryDto | null | undefined): GpuSummary {
  const source = dto ?? {}
  return {
    allocatedGpuCount: num(source.allocatedGpuCount),
    idleGpuCount: num(source.idleGpuCount),
    highUsageGpuCount: num(source.highUtilizationGpuCount),
    vramUtilizationPercent: num(source.vramUtilization),
    vramUsedMb: num(source.vramUsedMb),
    vramTotalMb: num(source.vramTotalMb),
    peakVramMb: num(source.peakVramMb),
  }
}

/** GPU-DASHBOARD-API-UI-DIFF-011·012: VM·유형 분포 공통 형태(gpuCount만, 유형 세부·소속 VM 없음) */
export function mapDistribution(list: GpuDistributionDto[] | null | undefined, field: string): DistributionPoint[] {
  return requireArray(list, field).map((item, index) => ({
    id: str(item.id) ?? `${field}-${index}`,
    name: str(item.name),
    gpuUtil: num(item.gpuUtilization),
    vramUtil: num(item.vramUtilization),
    gpuCount: num(item.gpuCount),
  }))
}

/**
 * GPU-DASHBOARD-API-UI-DIFF-013: `unit` 서버 문자열 그대로.
 * GPU-DASHBOARD-API-UI-DIFF-014: `vmId` → 옵션(`vms{id,name}`)에서 이름 조회, 없으면 null(UI가 vmId 표시).
 * GPU-DASHBOARD-API-UI-DIFF-015: Badge는 `allocationType` 원값. 3건 입력이면 3건 출력(5개 패딩은 UI 책임, DIFF-017).
 */
export function mapRankings(
  list: GpuRankingDto[] | null | undefined,
  field: string,
  vmNameById: ReadonlyMap<string, string>,
): TopRankItem[] {
  return requireArray(list, field).map((item, index) => {
    const vmId = str(item.vmId)
    return {
      id: str(item.id) ?? `${field}-${index}`,
      name: str(item.name),
      value: num(item.value),
      unit: str(item.unit),
      role: str(item.projectName),
      deployZone: str(item.credentialName),
      vmId,
      vmName: vmId === null ? null : (vmNameById.get(vmId) ?? null),
      allocationType: str(item.allocationType),
      gpuType: str(item.gpuType),
    }
  })
}

/** GPU-DASHBOARD-API-UI-DIFF-016: `timestamp` 오름차순 정렬, `value` null 보존(보간·생성 금지). timestamp 없는 포인트는 버린다. */
export function mapTrends(list: GpuTrendDto[] | null | undefined): TrendSeries[] {
  return requireArray(list, 'trends').map((series, index) => ({
    id: str(series.id) ?? `trend-${index}`,
    name: str(series.name),
    points: requireArray(series.dataPoints, 'trends.dataPoints')
      .flatMap((point) => {
        const timestamp = num(point.timestamp)
        return timestamp === null ? [] : [{ timestamp, value: num(point.value) }]
      })
      .sort((a, b) => a.timestamp - b.timestamp),
  }))
}

const toOptions = (values: string[] | null | undefined, field: string): FilterOption[] =>
  requireArray(values, field)
    .filter((value): value is string => typeof value === 'string')
    .map((value) => ({ value, label: value }))

/**
 * GPU-DASHBOARD-API-UI-DIFF-004: `deploymentIds` 표시명 없음 → label = ID.
 * GPU-DASHBOARD-API-UI-DIFF-005: 유형 옵션 = `gpuTypes` 원값. `allocationTypes`는 보존만(대응 파라미터 없음).
 * GPU-DASHBOARD-API-UI-DIFF-021: 옵션은 서버 응답만 사용 — 클라이언트가 선택지를 만들지 않는다. periods만 클라이언트 프리셋.
 */
export function mapFilterOptions(dto: GpuFilterOptionsDto | null | undefined): GpuDashboardFilterOptions {
  const source = dto ?? {}
  return {
    roles: toOptions(source.roles, 'roles'),
    deployZones: toOptions(source.deploymentIds, 'deploymentIds'),
    vms: requireArray(source.vms, 'vms').flatMap((vm) => {
      const id = str(vm.id)
      return id === null ? [] : [{ value: id, label: str(vm.name) ?? id }]
    }),
    gpuTypes: toOptions(source.gpuTypes, 'gpuTypes'),
    allocationTypes: requireArray(source.allocationTypes, 'allocationTypes').filter(
      (value): value is string => typeof value === 'string',
    ),
    periods: PERIOD_OPTIONS,
  }
}

/** GPU-DASHBOARD-API-UI-DIFF-008: 서버 임계치 3종. 활성 기준 없음(DIFF-007). */
export function mapThresholds(dto: GpuThresholdDto | null | undefined): ThresholdSettings {
  const source = dto ?? {}
  return {
    idleGpuUtil: num(source.idleGpuUtilization),
    highGpuUtil: num(source.highGpuUtilization),
    highVramUtil: num(source.highVramUtilization),
  }
}

/** 통합 응답. `thresholds`(단일 출처는 `/thresholds` 쿼리)·`dataSource`는 화면 모델로 노출하지 않는다. */
export function mapDashboard(
  dto: GpuDashboardResponseDto | null | undefined,
  vmNameById: ReadonlyMap<string, string>,
): GpuDashboardData {
  if (dto === null || dto === undefined || typeof dto !== 'object') throw new MappingError('data', '객체가 아님')
  return {
    summary: mapSummary(dto.summary),
    vmDistribution: mapDistribution(dto.vmDistribution, 'vmDistribution'),
    typeDistribution: mapDistribution(dto.gpuTypeDistribution, 'gpuTypeDistribution'),
    vmGpuUtilizationTop: mapRankings(dto.vmGpuUtilizationTop, 'vmGpuUtilizationTop', vmNameById),
    vmVramUtilizationTop: mapRankings(dto.vmVramUtilizationTop, 'vmVramUtilizationTop', vmNameById),
    gpuUtilizationTop: mapRankings(dto.gpuUtilizationTop, 'gpuUtilizationTop', vmNameById),
    gpuVramUtilizationTop: mapRankings(dto.gpuVramUtilizationTop, 'gpuVramUtilizationTop', vmNameById),
  }
}
