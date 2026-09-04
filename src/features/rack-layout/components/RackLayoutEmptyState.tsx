/**
 * 필터·검색 결과 0건 안내 (specs/019 FR-007 — 랙 프레임 없이 문구만,
 * OptimizationEmptyState 선례).
 */
export default function RackLayoutEmptyState() {
  return (
    <div className="flex h-full min-h-[240px] items-center justify-center">
      <p className="text-[13px] font-medium text-gray-400">조건에 맞는 랙이 없습니다.</p>
    </div>
  )
}
