import { useCallback, useEffect, useRef } from 'react'
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchRackLayout, fetchRacks, fetchUnitHardware } from '../api/rackLayoutApi'
import { mapRackLayout, mapRacks, mapUnitHardware } from '../api/rackLayoutMapper'
import { rackLayoutKeys, shouldRetry } from '../api/rackLayoutQueries'
import type { RackLayout, RackSummary, RackUnitHardware } from '../types/rackLayout'

/**
 * 랙실장도 조회 훅 (specs/019 plan F, data-model §14).
 * 자동 재조회는 전부 끈다 — 갱신은 새로고침 버튼의 무효화로만 한다(FR-027).
 */

/**
 * RACK-LAYOUT-API-UI-DIFF-006: 필터·옵션·랙 이름 검색의 단일 원천.
 * 옵션 조회 endpoint 가 없어 무필터로 1회 조회하고 옵션·계층을 결과에서 파생한다.
 */
export function useRacksQuery() {
  return useQuery({
    queryKey: rackLayoutKeys.racks,
    queryFn: ({ signal }) => fetchRacks(signal).then(mapRacks),
    retry: shouldRetry,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}

/** RACK-LAYOUT-API-UI-DIFF-025: 동시에 진행할 layout 요청 수 상한. */
const CONCURRENCY_LIMIT = 4

export type RackLayoutState = 'idle' | 'pending' | 'error' | 'ready'

export interface RackLayoutsResult {
  layoutByRackId: Map<number, RackLayout>
  stateByRackId: Map<number, RackLayoutState>
  errorByRackId: Map<number, unknown>
  /**
   * 이미 받아 둔 layout 은 있지만 마지막 재조회가 실패한 랙 — 기존 슬롯은 그대로 두되
   * "최신 정보를 가져오지 못했습니다" 경고를 띄워 실패를 숨기지 않는다(FR-025·SC-008).
   */
  staleRackIds: Set<number>
  retry: (rackId: number) => void
  /** 새로고침 — 무효화 후 현재 대상 랙의 layout 을 큐에 다시 넣는다(DIFF-019). */
  refresh: () => void
  /** 아직 layout 이 도착하지 않은 랙 수 — 장비명 검색 결과 확정 여부 판정용(DIFF-008) */
  pendingCount: number
}

/**
 * 랙별 layout 조회 + 동시 요청 제한 (RACK-LAYOUT-API-UI-DIFF-020/025).
 *
 * - 화면 요구: 랙마다 슬롯·장비를 그려야 한다.
 * - API 계약: 일괄 조회 endpoint 가 없어 랙 1개당 1요청이다.
 * - 결정: 랙 수만큼 동시 요청을 보내지 않도록 조회를 **큐**로 돌린다.
 *   `loadAll=false`(기본)면 가시 영역 랙만, `loadAll=true`(장비명 검색 중)면 전체를
 *   대상으로 넣되 진행 중 요청이 CONCURRENCY_LIMIT 를 넘지 않게 순차 실행한다.
 *   TanStack Query v5 에 동시 실행 제한 옵션이 없어(research R-7) `queryClient.fetchQuery`
 *   를 큐에서 호출하고, `useQueries` 는 `enabled: false` 로 캐시만 관찰한다.
 *   동시성 라이브러리는 설치하지 않는다(헌장 III·FR-022).
 */
export function useRackLayoutsQueries(
  racks: RackSummary[],
  options: { visibleRackIds: number[]; loadAll: boolean },
): RackLayoutsResult {
  const { visibleRackIds, loadAll } = options
  const queryClient = useQueryClient()

  // enabled:false — 이 관찰자는 요청을 보내지 않고 캐시 상태만 읽는다. 실제 요청은 아래 큐가 낸다.
  const results = useQueries({
    queries: racks.map((rack) => ({
      queryKey: rackLayoutKeys.layout(rack.id),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        fetchRackLayout(rack.id, signal).then((raw) => mapRackLayout(rack, raw)),
      enabled: false,
      retry: shouldRetry,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    })),
  })

  const rackById = new Map(racks.map((rack) => [rack.id, rack]))
  const rackByIdRef = useRef(rackById)
  rackByIdRef.current = rackById

  const runLayoutQuery = useCallback(
    (rackId: number, force: boolean) => {
      const rack = rackByIdRef.current.get(rackId)
      if (rack === undefined) return Promise.resolve()
      return queryClient
        .fetchQuery({
          queryKey: rackLayoutKeys.layout(rack.id),
          queryFn: ({ signal }: { signal: AbortSignal }) =>
            fetchRackLayout(rack.id, signal).then((raw) => mapRackLayout(rack, raw)),
          retry: shouldRetry,
          // 이미 받은 layout 은 다시 요청하지 않는다(스크롤 왕복 시 재요청 방지).
          // 갱신은 새로고침의 invalidateQueries 로만 일어난다(DIFF-019).
          staleTime: force ? 0 : Infinity,
        })
        .then(
          () => undefined,
          // 오류는 쿼리 캐시에 남아 관찰자(useQueries)가 오류 상태로 표시한다.
          () => undefined,
        )
    },
    [queryClient],
  )

  const queueRef = useRef<number[]>([])
  const queuedRef = useRef(new Set<number>())
  const activeRef = useRef(0)
  const rackIdsKeyRef = useRef('')
  const wantedRef = useRef<number[]>([])

  /** 큐를 비울 때까지 최대 CONCURRENCY_LIMIT 개의 worker 가 순차로 하나씩 가져간다. */
  const pump = useCallback(() => {
    const drain = async () => {
      for (;;) {
        const rackId = queueRef.current.shift()
        if (rackId === undefined) break
        await runLayoutQuery(rackId, false)
      }
      activeRef.current -= 1
    }
    while (activeRef.current < CONCURRENCY_LIMIT && queueRef.current.length > 0) {
      activeRef.current += 1
      void drain()
    }
  }, [runLayoutQuery])

  const rackIdsKey = racks.map((rack) => rack.id).join(',')
  const wantedKey = loadAll ? rackIdsKey : [...visibleRackIds].sort((a, b) => a - b).join(',')

  useEffect(() => {
    // 랙 목록 자체가 바뀌면 큐를 비우고 다시 채운다.
    if (rackIdsKeyRef.current !== rackIdsKey) {
      rackIdsKeyRef.current = rackIdsKey
      queueRef.current = []
      queuedRef.current.clear()
    }
    const wanted = wantedKey === '' ? [] : wantedKey.split(',').map(Number)
    wantedRef.current = wanted
    // 화면 배치 순서(=목록 순서)대로 넣어 왼쪽 랙부터 채운다.
    const ordered = rackIdsKey === '' ? [] : rackIdsKey.split(',').map(Number)
    for (const rackId of ordered) {
      if (!wanted.includes(rackId)) continue
      if (queuedRef.current.has(rackId)) continue
      queuedRef.current.add(rackId)
      queueRef.current.push(rackId)
    }
    pump()
  }, [rackIdsKey, wantedKey, pump])

  const layoutByRackId = new Map<number, RackLayout>()
  const stateByRackId = new Map<number, RackLayoutState>()
  const errorByRackId = new Map<number, unknown>()
  const staleRackIds = new Set<number>()
  let pendingCount = 0

  racks.forEach((rack, index) => {
    const result = results[index]
    if (result === undefined) return
    if (result.data !== undefined) {
      layoutByRackId.set(rack.id, result.data)
      stateByRackId.set(rack.id, 'ready')
      // 재조회 실패로 화면 값이 과거 응답이면 그 사실을 드러낸다(조용한 stale 금지).
      if (result.isError) staleRackIds.add(rack.id)
      return
    }
    if (result.isError) {
      errorByRackId.set(rack.id, result.error)
      stateByRackId.set(rack.id, 'error')
      return
    }
    // 큐 대기 중이면 'idle' — 빈 랙이 아니라 조회 대기 상태로 표시한다.
    stateByRackId.set(rack.id, result.fetchStatus === 'fetching' ? 'pending' : 'idle')
    pendingCount += 1
  })

  /**
   * RACK-LAYOUT-API-UI-DIFF-019: 새로고침은 목록만 다시 받는 것으로 끝나지 않는다.
   * layout 관찰자는 enabled:false 라 invalidateQueries 만으로는 재요청이 일어나지 않으므로,
   * 큐 기록을 비우고 현재 대상 랙을 다시 넣어 동시 제한을 지키며 재조회한다.
   */
  const refresh = useCallback(() => {
    queuedRef.current.clear()
    queueRef.current = [...wantedRef.current]
    pump()
  }, [pump])

  const retry = useCallback(
    (rackId: number) => {
      void runLayoutQuery(rackId, true)
    },
    [runLayoutQuery],
  )

  return { layoutByRackId, stateByRackId, errorByRackId, staleRackIds, retry, refresh, pendingCount }
}

export type UnitHardwareStatus = 'live' | 'snapshot' | 'not-connected'

export interface UnitHardwareResult {
  status: UnitHardwareStatus
  detail: RackUnitHardware | null
}

/**
 * 하드웨어 상세 — 선택한 슬롯이 있을 때만 조회한다(FR-026).
 * rackId·unitId 는 layout 응답 원본 값을 그대로 경로에 넣는다(자산 id·인덱스 금지).
 *
 * RACK-LAYOUT-API-UI-DIFF-014: BMC 미연동은 200 + data 없음 → 오류가 아니라
 * 'not-connected' 상태로 구분한다. 404 는 ApiError 로 오류 상태가 된다.
 */
export function useUnitHardwareQuery(rackId: number, unitId: number) {
  return useQuery<UnitHardwareResult>({
    queryKey: rackLayoutKeys.hardware(rackId, unitId),
    queryFn: ({ signal }) =>
      fetchUnitHardware(rackId, unitId, signal).then((raw) => {
        if (raw === undefined) return { status: 'not-connected', detail: null }
        const detail = mapUnitHardware(raw)
        // DIFF-015: live=false 는 마지막 저장 스냅샷 — 실시간으로 표현하지 않는다.
        return { status: detail.live ? 'live' : 'snapshot', detail }
      }),
    retry: shouldRetry,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
