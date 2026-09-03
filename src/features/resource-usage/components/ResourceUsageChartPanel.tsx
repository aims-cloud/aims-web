/**
 * 하단 '차트' 탭 — Figma에 차트 활성 디자인이 없어(연구 R-6, 16:189401 hidden 포함 확인)
 * 임의 차트를 발명하지 않고 명시적 준비/빈 상태만 렌더한다(FR-018, Clarifications).
 * 디자인 확보 시 이 컴포넌트만 교체하는 seam.
 */
export default function ResourceUsageChartPanel() {
  return (
    <div className="flex h-[300px] items-center justify-center rounded-md border border-gray-75 bg-white">
      <p className="text-[13px] font-medium text-gray-300">차트 데이터가 준비되지 않았습니다.</p>
    </div>
  )
}
