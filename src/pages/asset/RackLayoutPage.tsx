import { useMemo, useState } from 'react'
import RackLayoutTabs from '../../features/rack-layout/components/RackLayoutTabs'
import RackLayoutToolbar from '../../features/rack-layout/components/RackLayoutToolbar'
import RackViewport from '../../features/rack-layout/components/RackViewport'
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
import { fixtureRackLayoutRepository } from '../../features/rack-layout/repository/fixtureRackLayoutRepository'
import type { RackLayoutRepository } from '../../features/rack-layout/repository/rackLayoutRepository'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-021, ui-contract). */
const rackLayoutRepository: RackLayoutRepository = fixtureRackLayoutRepository

/**
 * 자산 관리 > 랙실장도 (Figma 13:128594, specs/019-rack-layout).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - 페이지는 필터·검색·새로고침 상태 조합만 담당한다 — 좌표 계산·검증·필터
 *   규칙은 model 순수 함수(geometry/validation/filters) 소관.
 * - 2D만 구현 — 3D 탭은 비활성 표시뿐(FR-002).
 */
export default function RackLayoutPage() {
  const racks = rackLayoutRepository.listRacks()
  const [filter, setFilter] = useState<RackFilter>(EMPTY_RACK_FILTER)
  const [keyword, setKeyword] = useState('')
  // 새로고침 시 툴바·뷰포트를 재마운트해 입력과 가로 스크롤 위치를 복원한다(FR-018).
  const [refreshKey, setRefreshKey] = useState(0)

  const filteredRacks = useMemo(
    () => racks.filter((rack) => matchesRackFilter(rack, filter, keyword)),
    [racks, filter, keyword],
  )

  const locationOptions = useMemo(() => {
    const entries = LOCATION_FILTER_ORDER.map((key) => [
      key,
      locationOptionsFor(racks, filter, key),
    ])
    return Object.fromEntries(entries) as Record<LocationFilterKey, string[]>
  }, [racks, filter])

  const handleRefresh = () => {
    setFilter(EMPTY_RACK_FILTER)
    setKeyword('')
    setRefreshKey((key) => key + 1)
  }

  return (
    <div className="flex h-full flex-col px-6 pb-6">
      <RackLayoutTabs />
      <div className="flex min-h-0 flex-1 flex-col gap-5 rounded-b-md rounded-tr-md border border-gray-75 bg-white p-5">
        <RackLayoutToolbar
          key={`toolbar-${refreshKey}`}
          classificationOptions={classificationOptions(racks)}
          locationOptions={locationOptions}
          filter={filter}
          onChangeClassification={(value) =>
            setFilter((prev) => ({ ...prev, classification: value }))
          }
          onChangeLocation={(key, value) =>
            setFilter((prev) => applyLocationChange(prev, key, value))
          }
          onSearch={setKeyword}
          onClickRefresh={handleRefresh}
        />
        <RackViewport key={`viewport-${refreshKey}`} racks={filteredRacks} />
      </div>
    </div>
  )
}
