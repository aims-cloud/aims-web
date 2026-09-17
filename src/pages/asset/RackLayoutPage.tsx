import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import RackLayoutTabs from '../../features/rack-layout/components/RackLayoutTabs'
import RackLayoutToolbar from '../../features/rack-layout/components/RackLayoutToolbar'
import RackUnitHardwareModal from '../../features/rack-layout/components/RackUnitHardwareModal'
import RackViewport from '../../features/rack-layout/components/RackViewport'
import type { RackViewportState } from '../../features/rack-layout/components/RackLayoutEmptyState'
import { rackLayoutErrorMessage, rackLayoutKeys } from '../../features/rack-layout/api/rackLayoutQueries'
import {
  useRackLayoutsQueries,
  useRacksQuery,
} from '../../features/rack-layout/hooks/useRackLayoutQueries'
import { useVisibleRackIds } from '../../features/rack-layout/hooks/useVisibleRackIds'
import {
  EMPTY_RACK_FILTER,
  LOCATION_FILTER_ORDER,
  applyLocationChange,
  classificationOptions,
  locationOptionsFor,
  matchesRackFilter,
  type LocationFilterKey,
  type RackFilter,
} from '../../features/rack-layout/model/rackLayoutFilters'
import type { SelectedRackUnit } from '../../features/rack-layout/types/rackLayout'

/**
 * 자산 관리 > 랙실장도 (Figma 13:128593, specs/019-rack-layout).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - 페이지는 조회 훅 소비와 필터·검색·선택 상태 조합만 담당한다 — 좌표 계산·검증·필터
 *   규칙은 model 순수 함수, DTO 변환은 api/rackLayoutMapper 소관.
 * - 2D만 구현 — 3D 탭은 비활성 표시뿐(FR-002). layout 의 placement 로 3D 를 만들지 않는다(DIFF-021).
 *
 * RACK-LAYOUT-API-UI-DIFF-001: fixture repository 를 제거하고 실 API 조회로 전환했다.
 * RACK-LAYOUT-API-UI-DIFF-006/008: 서버에 옵션·검색 endpoint 가 없어 무필터 목록 1회 조회 결과에서
 *   옵션·필터·검색을 파생한다. 장비명 검색은 조회된 layout 기준이라 완료 전에는 결과를 확정하지 않는다.
 * RACK-LAYOUT-API-UI-DIFF-019: 새로고침은 필터·검색어·스크롤을 유지한 채 서버 재조회만 한다.
 * RACK-LAYOUT-API-UI-DIFF-025: layout 은 가시 영역 랙부터 동시 4건 제한으로 조회한다.
 */
export default function RackLayoutPage() {
  const queryClient = useQueryClient()
  const racksQuery = useRacksQuery()
  const racks = useMemo(() => racksQuery.data ?? [], [racksQuery.data])

  const [filter, setFilter] = useState<RackFilter>(EMPTY_RACK_FILTER)
  const [keyword, setKeyword] = useState('')
  const [selectedUnit, setSelectedUnit] = useState<SelectedRackUnit | null>(null)
  const [scrollRoot, setScrollRoot] = useState<HTMLDivElement | null>(null)

  const { visibleRackIds, registerRack } = useVisibleRackIds(scrollRoot)

  // 장비명 검색 중에는 전체 랙 layout 을 보강 조회해야 결과를 확정할 수 있다(DIFF-008/025).
  const searching = keyword.trim() !== ''
  const layouts = useRackLayoutsQueries(racks, { visibleRackIds, loadAll: searching })

  const filteredRacks = useMemo(
    () =>
      racks.filter((rack) =>
        matchesRackFilter(
          rack,
          filter,
          keyword,
          layouts.layoutByRackId.get(rack.id)?.devices.map((device) => device.name) ?? [],
        ),
      ),
    [racks, filter, keyword, layouts],
  )

  const locationOptions = useMemo(() => {
    const entries = LOCATION_FILTER_ORDER.map((key) => [
      key,
      locationOptionsFor(racks, filter, key),
    ])
    return Object.fromEntries(entries) as Record<LocationFilterKey, string[]>
  }, [racks, filter])

  const viewportState: RackViewportState | 'ready' = (() => {
    if (racksQuery.isPending) return 'loading'
    if (racksQuery.isError) return 'error'
    if (racks.length === 0) return 'empty-server'
    if (filteredRacks.length === 0) return 'empty-filter'
    return 'ready'
  })()

  // 조회 성공에는 토스트를 띄우지 않는다 — 변경 작업이 없는 화면이다(plan I).
  const handleRefresh = () => {
    void queryClient.invalidateQueries({ queryKey: rackLayoutKeys.all })
    // layout 관찰자는 enabled:false 라 무효화만으로는 재요청되지 않는다 — 큐를 다시 채운다.
    layouts.refresh()
  }

  return (
    <div className="flex h-full flex-col px-6 pb-6">
      <RackLayoutTabs />
      <div className="flex min-h-0 flex-1 flex-col gap-5 rounded-b-md rounded-tr-md border border-gray-75 bg-white p-5">
        <RackLayoutToolbar
          classificationOptions={classificationOptions(racks)}
          locationOptions={locationOptions}
          filter={filter}
          optionsLoading={racksQuery.isPending}
          optionsError={racksQuery.isError}
          onChangeClassification={(value) => setFilter((prev) => ({ ...prev, category: value }))}
          onChangeLocation={(key, value) =>
            setFilter((prev) => applyLocationChange(prev, key, value))
          }
          onSearch={setKeyword}
          onClickRefresh={handleRefresh}
        />
        <RackViewport
          racks={filteredRacks}
          layouts={layouts}
          searchIncomplete={searching && layouts.pendingCount > 0}
          state={viewportState}
          errorMessage={racksQuery.isError ? rackLayoutErrorMessage(racksQuery.error) : undefined}
          onRetryList={() => void racksQuery.refetch()}
          onSelectDevice={(rack, device) =>
            setSelectedUnit({
              rackId: rack.id,
              rackName: rack.name,
              unitId: device.unitId,
              unit: device.startUnit,
              assetName: device.name,
              assetType: device.type,
            })
          }
          onScrollRootChange={setScrollRoot}
          registerRack={registerRack}
        />
      </div>
      {selectedUnit !== null && (
        <RackUnitHardwareModal selected={selectedUnit} onClose={() => setSelectedUnit(null)} />
      )}
    </div>
  )
}
