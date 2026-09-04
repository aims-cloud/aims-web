import { RACK_GAP } from '../model/rackLayoutGeometry'
import type { RackLayout } from '../types/rackLayout'
import RackFrame from './RackFrame'
import RackLayoutEmptyState from './RackLayoutEmptyState'

/**
 * 2D 랙 목록 뷰포트 (Figma 13:128594 — specs/019 US4).
 * 줄바꿈 없이 가로 배치(간격 32px), 넘치면 가로 스크롤(FR-008 — 랙 축소 금지).
 * 부모가 key 재마운트로 새로고침 시 스크롤 위치를 복원한다(FR-018).
 */
export default function RackViewport({ racks }: { racks: RackLayout[] }) {
  if (racks.length === 0) {
    return <RackLayoutEmptyState />
  }
  return (
    <div className="min-h-0 flex-1 overflow-x-auto overflow-y-auto">
      <div className="flex w-max items-start pb-4" style={{ columnGap: RACK_GAP }}>
        {racks.map((rack) => (
          <RackFrame key={rack.id} rack={rack} />
        ))}
      </div>
    </div>
  )
}
