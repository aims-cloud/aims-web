import { fetchDashboard, fetchGpuRankings, fetchTrends, type GpuMetric } from '../../gpu-dashboard/api/gpuDashboardApi'
import type { MetricSeriesViewModel } from '../types/explorer'

/**
 * VM GPU 집계 조회 — RESOURCE-EXPLORER-API-UI-DIFF-061 / RESOURCE-EXPLORER-UI-DESIGN-032.
 *
 * **왜 003(GPU 대시보드) API를 차용하는가**
 * `resource-explorer/vm/gpu/**` 7 operation은 2026-09-18 실측에서 **403 빈 본문 = 미매핑**이다(A-13).
 * 반면 `GPU 대시보드` 태그는 `vmId`(array) 필터를 받고 **전부 200**이라, VM 스코프 GPU 지표를 집계 형태로는 얻을 수 있다.
 * 사용자 결정(2026-09-18 Q-14 = 옵션 1)에 따라 이 집계 API를 차용해 화면을 연다.
 *
 * **한계 — 화면에 반드시 밝힌다**
 * 1. `vm/gpu/*`가 주려던 것과 **성격이 다르다**: 저쪽은 *인스턴스별* util·VRAM·타입·할당 정보,
 *    이쪽은 *집계*(할당·유휴·고활용 GPU 수, VRAM 합계, Top N)다. 인스턴스 목록이 아니다.
 * 2. **대시보드 `vmId`가 트리 `vmId`와 같은 식별 체계인지 미검증(A-14)** — 실측 환경에 GPU 장착 VM이
 *    0건이어서(`filter-options.vms` 빈 배열) 대조할 표본이 없었다. 값이 다르면 GPU가 있어도 0으로 보인다.
 *    그래서 화면에 **출처와 미검증 사실을 표시**해, "GPU 없음"과 "식별자 불일치"를 사용자가 구분할 수 있게 한다.
 *
 * **계약 주의**
 * - `from`/`to`는 **ISO 8601 필수**. Unix 초를 보내면 403이다(2026-09-18 실측 — 003 자체 규약과 동일).
 * - `metric` enum 4종(`GPU_UTILIZATION`·`VRAM_UTILIZATION`·`VRAM_USED`·`PEAK_VRAM`)만 허용. 그 밖은 403.
 * - VRAM 단위가 **MB**다(`vramUsedMb`·`vramTotalMb`·`peakVramMb`) — 노드 GPU의 GB와 섞지 않는다.
 *
 * 003의 DTO·fetch 함수를 그대로 재사용한다(헌법 III). 008이 010 알람 패널을 재사용한 선례(DIFF-017)와 같은 방식이며,
 * 같은 endpoint 계약을 두 곳에 중복 선언하지 않는다.
 */
export interface VmGpuScope {
  roleName: string
  nsId: string
  infraId: string
  vmId: string
}

export const VM_GPU_AGGREGATE_METRICS: { code: GpuMetric; label: string }[] = [
  { code: 'GPU_UTILIZATION', label: 'GPU Utilization' },
  { code: 'VRAM_UTILIZATION', label: 'VRAM Utilization' },
  { code: 'VRAM_USED', label: 'VRAM Used' },
  { code: 'PEAK_VRAM', label: 'Peak VRAM' },
]

/** ISO 8601 구간 — 대시보드 계약은 `step`을 받지 않는다(노드 GPU의 `from/to/step`과 다름) */
export interface IsoRange {
  from: string
  to: string
}

/** `vmId`는 array 파라미터다 — 단일 VM 스코프이므로 1개만 보낸다 */
function scopeParams(scope: VmGpuScope, range: IsoRange) {
  return { vmId: [scope.vmId], from: range.from, to: range.to }
}

/** 통합 조회에서 `summary`만 쓴다 — 분포·Top N·임계치는 008 화면 요구가 아니다 */
export function fetchVmGpuAggregate(scope: VmGpuScope, range: IsoRange, signal?: AbortSignal) {
  return fetchDashboard(scopeParams(scope, range), signal)
}

/** GPU 할당 단위 Top N — VM에 붙은 GPU를 사용률 순으로 보여준다(인스턴스 목록의 대용) */
export function fetchVmGpuRankings(scope: VmGpuScope, range: IsoRange, metric: GpuMetric, signal?: AbortSignal) {
  return fetchGpuRankings(metric, scopeParams(scope, range), signal)
}

/** GPU 단위 시계열 — 응답은 GPU별 계열 배열이다 */
export function fetchVmGpuTrends(scope: VmGpuScope, range: IsoRange, metric: GpuMetric, signal?: AbortSignal) {
  return fetchTrends('gpus', metric, scopeParams(scope, range), signal)
}

/** 003 `GpuTrendDto[]`(GPU별 계열) → 008 차트 모델. 보간·집계를 만들지 않고 null을 보존한다(DIFF-029) */
export function mapVmGpuTrend(dtos: unknown, metric: GpuMetric, label: string, unit: string | null): MetricSeriesViewModel {
  const list = Array.isArray(dtos) ? dtos : []
  return {
    metric,
    name: label,
    unit,
    series: list.map((entry, index) => {
      const dto = (entry ?? {}) as { id?: string | null; name?: string | null; dataPoints?: { timestamp?: number | null; value?: number | null }[] | null }
      return {
        name: dto.name ?? dto.id ?? `gpu-${index + 1}`,
        points: (dto.dataPoints ?? [])
          .filter((point): point is { timestamp: number; value?: number | null } => typeof point?.timestamp === 'number')
          .map((point) => ({ timestamp: point.timestamp, value: typeof point.value === 'number' ? point.value : null })),
      }
    }),
  }
}

/** metric별 단위 — 대시보드 응답에 `unit`이 없는 조회(summary·trends)용 표시 단위 */
export function vmGpuMetricUnit(metric: GpuMetric): string {
  return metric === 'VRAM_USED' || metric === 'PEAK_VRAM' ? 'MB' : '%'
}
