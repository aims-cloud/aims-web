import { useEffect, useMemo, useState } from 'react'
import { useQueries, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query'
import { fetchUnitHardware } from '../api/rackLayoutApi'
import { MappingError, mapUnitHardware } from '../api/rackLayoutMapper'
import { rackLayoutErrorMessage, rackLayoutKeys, shouldRetry } from '../api/rackLayoutQueries'
import { countHealth, toDeviceHealthReading, type HardwareOutcome } from '../model/rackOperationsSummary'
import type { RackDevice, RackLayout, RackSummary } from '../types/rackLayout'
import type { DeviceHealthReading, HealthCounts, SectionResult } from '../types/rackOperations'
import type { UnitHardwareResult } from './useRackLayoutQueries'

/**
 * 운영 정보 조회 훅 (specs/019 Phase 3, contracts/operational-data-contract.md §5).
 *
 * - 장비 상태는 기존 `rackLayoutKeys.hardware` 키·응답을 그대로 쓴다(Modal 과 캐시 공유, 새 endpoint 없음).
 * - 조회는 선택 대상에 대해서만(FR-062). BMC 미연동 장비(bmcEndpointId null)는 호출하지 않는다(DIFF-037).
 * - 섹션 실패는 `SectionResult` 로만 드러나고 layout 조회·Canvas 에 전파되지 않는다(FR-061).
 * - RACK-LAYOUT-API-UI-DIFF-036: 선택 없음 단계는 캐시 관찰만(enabled:false) — 선제 호출 0.
 */

/** 60초 — 자동 갱신 주기(FR-066)와 같다. 서버 수집 주기가 아니라 화면 조회 주기다(DIFF-040). */
export const OPERATIONS_STALE_TIME_MS = 60_000

function hardwareQueryOptions(rackId: number, device: RackDevice, enabled: boolean) {
  return {
    queryKey: rackLayoutKeys.hardware(rackId, device.unitId),
    queryFn: ({ signal }: { signal: AbortSignal }): Promise<UnitHardwareResult> =>
      fetchUnitHardware(rackId, device.unitId, signal).then((raw) => {
        if (raw === undefined) return { status: 'not-connected' as const, detail: null }
        const detail = mapUnitHardware(raw)
        return { status: detail.live ? ('live' as const) : ('snapshot' as const), detail }
      }),
    enabled,
    staleTime: OPERATIONS_STALE_TIME_MS,
    retry: shouldRetry,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  }
}

function outcomeOf(q: UseQueryResult<UnitHardwareResult, unknown>): HardwareOutcome {
  if (q.isError) return { kind: 'error', reason: q.error instanceof MappingError ? 'contract-error' : 'fetch-failed' }
  if (q.data === undefined) return { kind: 'pending' }
  return { kind: 'result', live: q.data.status === 'live', detail: q.data.detail }
}

export interface RackHealthReadings {
  readings: DeviceHealthReading[]
  counts: HealthCounts
  /** 조회 대상(BMC 연동) 장비 수와 완료 수 — 진행 "n/N" */
  queried: number
  settled: number
  /** 조회 실패 장비의 재시도(해당 장비 키만) */
  retryFailed: () => void
  /** 가장 최근 성공 응답 시각(상태 섹션 갱신 표기) */
  lastSuccessAt: Date | null
}

/**
 * 랙 선택 단계 — 그 랙의 BMC 연동 장비만 조회해 4단계 건수를 만든다(FR-055·062).
 * `enabled=false` 면 캐시만 관찰한다(선택 없음 단계 합산용).
 */
export function useRackHealthReadings(layout: RackLayout | null, enabled: boolean): RackHealthReadings {
  const devices = useMemo(() => layout?.devices ?? [], [layout])
  const rackId = layout?.rack.id ?? -1
  const linked = useMemo(() => devices.filter((d) => d.bmcEndpointId !== null), [devices])

  const queries = useQueries({
    queries: linked.map((d) => hardwareQueryOptions(rackId, d, enabled)),
  })

  const readings = useMemo(() => {
    const byUnit = new Map<number, UseQueryResult<UnitHardwareResult, unknown>>()
    linked.forEach((d, i) => byUnit.set(d.unitId, queries[i]))
    return devices
      .map((d) => {
        const q = byUnit.get(d.unitId)
        return toDeviceHealthReading(rackId, d, q === undefined ? { kind: 'pending' } : outcomeOf(q))
      })
  }, [devices, linked, queries, rackId])

  const lastSuccessAt = useMemo(() => {
    const t = queries.reduce((max, q) => Math.max(max, q.dataUpdatedAt), 0)
    return t === 0 ? null : new Date(t)
  }, [queries])

  return {
    readings: readings.filter((r): r is DeviceHealthReading => r !== null),
    counts: countHealth(readings),
    queried: linked.length,
    settled: queries.filter((q) => q.isSuccess || q.isError).length,
    retryFailed: () => queries.forEach((q) => { if (q.isError) void q.refetch() }),
    lastSuccessAt,
  }
}

export interface CachedHealthAggregate {
  counts: HealthCounts
  /** 조회된(캐시에 1건 이상 결과가 있는) 랙 수 / 표시 랙 수 */
  queriedRackCount: number
  rackCount: number
}

/**
 * 선택 없음 단계 — 표시 랙 전체의 캐시된 하드웨어 결과만 합산한다. 네트워크 호출 0(DIFF-036).
 * 전체 랙 상세를 선제 조회하는 요약 API 가 없어 "n/N 랙 조회됨" 으로 범위를 드러낸다.
 */
export function useCachedHealthAggregate(racks: readonly RackSummary[], layoutByRackId: ReadonlyMap<number, RackLayout>): CachedHealthAggregate {
  const entries = useMemo(
    () =>
      racks.flatMap((rack) => {
        const layout = layoutByRackId.get(rack.id)
        if (layout === undefined) return []
        return layout.devices.filter((d) => d.bmcEndpointId !== null).map((device) => ({ rackId: rack.id, device }))
      }),
    [racks, layoutByRackId],
  )
  const queries = useQueries({ queries: entries.map((e) => hardwareQueryOptions(e.rackId, e.device, false)) })

  return useMemo(() => {
    const counts: HealthCounts = { normal: 0, warning: 0, critical: 0, unknown: 0, pending: 0 }
    const queriedRacks = new Set<number>()
    entries.forEach((e, i) => {
      const q = queries[i]
      if (q.data === undefined && !q.isError) return
      queriedRacks.add(e.rackId)
      const r = toDeviceHealthReading(e.rackId, e.device, outcomeOf(q))
      if (r !== null) counts[r.health] += 1
    })
    // BMC 미연동 장비는 호출 없이 미수집으로 셈(조회된 랙에 한정)
    racks.forEach((rack) => {
      if (!queriedRacks.has(rack.id)) return
      const layout = layoutByRackId.get(rack.id)
      layout?.devices.forEach((d) => { if (d.bmcEndpointId === null) counts.unknown += 1 })
    })
    return { counts, queriedRackCount: queriedRacks.size, rackCount: racks.length }
  }, [entries, queries, racks, layoutByRackId])
}

/** 장비 선택 단계 — 해당 장비 1건의 상태 섹션(FR-055·059). device 가 없으면 조회하지 않는다. */
export function useDeviceHealthSection(rackId: number, device: RackDevice | null): SectionResult<DeviceHealthReading> {
  const placeholder: RackDevice = { unitId: -1, name: '', type: '', startUnit: 1, unitSize: 1, colorKey: 'gray', bmcEndpointId: null }
  const target = device ?? placeholder
  const enabled = device !== null && device.bmcEndpointId !== null
  const q = useQuery(hardwareQueryOptions(rackId, target, enabled))
  const retry = () => { void q.refetch() }

  if (device === null) {
    return { status: 'idle', data: null, errorMessage: null, unavailableReason: null, lastSuccessAt: null, retry }
  }
  const reading = toDeviceHealthReading(rackId, device, outcomeOf(q))
  if (device.bmcEndpointId === null) {
    return { status: 'unavailable', data: reading, errorMessage: null, unavailableReason: 'bmc-not-linked', lastSuccessAt: null, retry }
  }
  if (q.isError) {
    return {
      status: 'error',
      data: reading,
      errorMessage: rackLayoutErrorMessage(q.error),
      unavailableReason: reading?.unavailableReason ?? 'fetch-failed',
      lastSuccessAt: q.dataUpdatedAt === 0 ? null : new Date(q.dataUpdatedAt),
      retry,
    }
  }
  if (q.data === undefined) {
    return { status: 'loading', data: null, errorMessage: null, unavailableReason: null, lastSuccessAt: null, retry }
  }
  return {
    status: reading?.unavailableReason === null ? 'success' : 'unavailable',
    data: reading,
    errorMessage: null,
    unavailableReason: reading?.unavailableReason ?? null,
    lastSuccessAt: new Date(q.dataUpdatedAt),
    retry,
  }
}

/** 경과 시간 표기용 현재 시각 — 60초 틱. 네트워크 없음(FR-059). */
export function useElapsedNow(intervalMs = OPERATIONS_STALE_TIME_MS): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])
  return now
}

/** 선택 대상의 상태 키만 무효화 — 60초 자동 갱신·패널 새로고침(FR-066, DIFF-040). layout·집계 키는 제외. */
export function useInvalidateOperations() {
  const queryClient = useQueryClient()
  return (rackId: number, unitIds: readonly number[]) => {
    unitIds.forEach((unitId) => {
      void queryClient.invalidateQueries({ queryKey: rackLayoutKeys.hardware(rackId, unitId), refetchType: 'active' })
    })
  }
}
