import type { RackLayoutsResult } from '../hooks/useRackLayoutQueries'
import { RACK_GAP } from '../model/rackLayoutGeometry'
import type { RackDevice, RackSummary } from '../types/rackLayout'
import RackFrame from './RackFrame'
import RackLayoutEmptyState, { type RackViewportState } from './RackLayoutEmptyState'

interface RackViewportProps {
  /** 필터·검색을 통과한 랙 */
  racks: RackSummary[]
  layouts: RackLayoutsResult
  /** 장비명 검색 중 layout 로딩이 남아 결과가 확정되지 않았는지(DIFF-008) */
  searchIncomplete: boolean
  state: RackViewportState | 'ready'
  errorMessage?: string
  onRetryList: () => void
  onSelectDevice: (rack: RackSummary, device: RackDevice) => void
  /** 스크롤 컨테이너 — 가시 영역 판정(IntersectionObserver)의 root. 페이지가 상태로 보관한다. */
  onScrollRootChange: (element: HTMLDivElement | null) => void
  /** 랙 프레임 ref 콜백 — useVisibleRackIds 가 제공한다 */
  registerRack: (rackId: number) => (element: HTMLElement | null) => (() => void) | undefined
}

/**
 * 2D 랙 목록 뷰포트 (Figma 13:128593 — specs/019 US4).
 * 줄바꿈 없이 가로 배치(간격 32px), 넘치면 가로 스크롤(FR-008 — 랙 축소 금지).
 *
 * RACK-LAYOUT-API-UI-DIFF-022: 로딩·조회 실패·서버 0건·필터 0건을 구분해 표시한다.
 * RACK-LAYOUT-API-UI-DIFF-025: 각 랙 프레임을 IntersectionObserver 에 등록해 보이는 랙부터
 *   layout 을 조회한다(랙 수만큼 동시 요청 금지).
 * RACK-LAYOUT-API-UI-DIFF-008: 장비명 검색은 조회된 layout 기준이라, 로딩이 남아 있으면
 *   결과가 확정되지 않았음을 안내한다 — 일부 랙만 검색한 결과를 전체 결과처럼 보이지 않게 한다.
 */
export default function RackViewport({
  racks,
  layouts,
  searchIncomplete,
  state,
  errorMessage,
  onRetryList,
  onSelectDevice,
  onScrollRootChange,
  registerRack,
}: RackViewportProps) {
  if (state !== 'ready') {
    return <RackLayoutEmptyState state={state} message={errorMessage} onRetry={onRetryList} />
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {searchIncomplete && (
        <p role="status" className="text-[13px] font-medium text-gray-300">
          장비 정보를 불러오는 중 — 결과가 더 늘어날 수 있습니다.
        </p>
      )}
      <div ref={onScrollRootChange} className="min-h-0 flex-1 overflow-x-auto overflow-y-auto">
        <div className="flex w-max items-start pb-4" style={{ columnGap: RACK_GAP }}>
          {racks.map((rack) => (
            <div key={rack.id} ref={registerRack(rack.id)}>
              <RackFrame
                rack={rack}
                layout={layouts.layoutByRackId.get(rack.id)}
                state={layouts.stateByRackId.get(rack.id) ?? 'idle'}
                error={layouts.errorByRackId.get(rack.id)}
                stale={layouts.staleRackIds.has(rack.id)}
                onRetry={() => layouts.retry(rack.id)}
                onSelectDevice={(device) => onSelectDevice(rack, device)}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
