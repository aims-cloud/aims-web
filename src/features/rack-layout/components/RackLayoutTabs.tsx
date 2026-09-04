/**
 * 2D/3D 카드형 탭 (Figma 13:128594 — specs/019 FR-002).
 *
 * 직접 구현한다 — 설치 Tabs는 labels/components 병렬 배열이라 개별 탭
 * disabled가 불가능하고(d.ts 확정, plan Complexity Tracking), Figma 탭도
 * 카드형(브라우저 탭 스타일)이라 밑줄형 Tabs 시각과 다르다(Clarifications 3).
 * 3D는 콘텐츠 전환 없이 비활성 표시만 한다 — "준비 중" 콘텐츠 금지.
 */
export default function RackLayoutTabs() {
  return (
    <div role="tablist" aria-label="랙실장도 보기 방식" className="flex">
      <button
        type="button"
        role="tab"
        aria-selected="true"
        className="w-[156px] rounded-t-md border border-b-0 border-gray-75 bg-white py-3 text-[14px] font-semibold text-gray-900"
      >
        2D
      </button>
      <button
        type="button"
        role="tab"
        aria-selected="false"
        aria-disabled="true"
        disabled
        className="w-[156px] rounded-t-md border border-b-0 border-transparent bg-gray-25 py-3 text-[14px] font-medium text-gray-300"
      >
        3D
      </button>
    </div>
  )
}
