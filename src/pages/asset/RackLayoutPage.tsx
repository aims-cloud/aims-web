import { lazy, Suspense, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import RackLayoutTabs, { type RackLayoutTab } from '../../features/rack-layout/components/RackLayoutTabs'
import { Loading } from '@innogrid/ui'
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
import type { RackDevice, RackSummary, SelectedRackUnit } from '../../features/rack-layout/types/rackLayout'

/**
 * 3D 패널은 별도 청크 — three/fiber/drei 는 3D 탭 최초 진입 시에만 로드된다(FR-038, SC-015).
 */
const Rack3dPanel = lazy(() => import('../../features/rack-layout/components/three/Rack3dPanel'))

/**
 * 자산 관리 > 랙실장도 (Figma 13:128593, specs/019-rack-layout).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - 페이지는 조회 훅 소비와 필터·검색·선택 상태 조합만 담당한다 — 좌표 계산·검증·필터
 *   규칙은 model 순수 함수, DTO 변환은 api/rackLayoutMapper 소관.
 * - 2D/3D 탭 모두 활성(FR-002 개정 2026-09-22). 3D 는 같은 filteredRacks·layouts 를 소비하며(FR-029)
 *   치수·배치·외형은 표현용 기본값·범용 형상이다(DIFF-026~030). 두 패널은 언마운트 대신 hidden 전환으로
 *   스크롤·카메라 상태를 유지한다.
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
  const [activeTab, setActiveTab] = useState<RackLayoutTab>('2d')
  // 3D 탭을 한 번 열면 마운트를 유지한다 — 카메라·텍스처 보존(3d-view-contract §1 visible)
  const [has3dMounted, setHas3dMounted] = useState(false)
  const [selectedUnit, setSelectedUnit] = useState<SelectedRackUnit | null>(null)
  const [scrollRoot, setScrollRoot] = useState<HTMLDivElement | null>(null)

  const { visibleRackIds, registerRack } = useVisibleRackIds(scrollRoot)

  // 장비명 검색 중에는 전체 랙 layout 을 보강 조회해야 결과를 확정할 수 있다(DIFF-008/025).
  const searching = keyword.trim() !== ''
  // 3D 탭에서는 2D 뷰포트의 가시 영역 관측이 동작하지 않으므로(hidden) 전체 랙을 동시 4건 큐로 조회한다(DIFF-025 큐 재사용).
  const layouts = useRackLayoutsQueries(racks, { visibleRackIds, loadAll: searching || activeTab === '3d' })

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

  const handleSelectDevice = (rack: RackSummary, device: RackDevice) =>
    setSelectedUnit({
      rackId: rack.id,
      rackName: rack.name,
      unitId: device.unitId,
      unit: device.startUnit,
      assetName: device.name,
      assetType: device.type,
    })

  const handleTabChange = (tab: RackLayoutTab) => {
    setActiveTab(tab)
    if (tab === '3d') setHas3dMounted(true)
  }

  return (
    <div className="flex h-full flex-col px-6 pb-6">
      <RackLayoutTabs value={activeTab} onChange={handleTabChange} />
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
        <div id="rack-layout-panel-2d" role="tabpanel" aria-labelledby="rack-layout-tab-2d" hidden={activeTab !== '2d'} className="flex min-h-0 flex-1 flex-col">
        <RackViewport
          racks={filteredRacks}
          layouts={layouts}
          searchIncomplete={searching && layouts.pendingCount > 0}
          state={viewportState}
          errorMessage={racksQuery.isError ? rackLayoutErrorMessage(racksQuery.error) : undefined}
          onRetryList={() => void racksQuery.refetch()}
          onSelectDevice={handleSelectDevice}
          onScrollRootChange={setScrollRoot}
          registerRack={registerRack}
        />
        </div>
        {has3dMounted && (
          <div id="rack-layout-panel-3d" role="tabpanel" aria-labelledby="rack-layout-tab-3d" hidden={activeTab !== '3d'} className="flex min-h-0 flex-1 flex-col">
            {/* 청크 로딩 폴백은 innogrid Loading 만 — drei 를 여기서 import 하면 3D 라이브러리가 2D 번들에 섞인다(SC-015) */}
            <Suspense
              fallback={
                <div className="flex min-h-[320px] flex-1 items-center justify-center rounded-md border border-gray-75 bg-gray-10" aria-busy>
                  <Loading size="large" label="3D 보기를 준비하는 중입니다." />
                </div>
              }
            >
              <Rack3dPanel
                racks={filteredRacks}
                layouts={layouts}
                onSelectDevice={handleSelectDevice}
                onBackTo2d={() => setActiveTab('2d')}
                visible={activeTab === '3d'}
              />
            </Suspense>
          </div>
        )}
      </div>
      {selectedUnit !== null && (
        <RackUnitHardwareModal selected={selectedUnit} onClose={() => setSelectedUnit(null)} />
      )}
    </div>
  )
}
