/**
 * Navigation 최상단 플랫폼 선택 영역 (`LNB_연동 클라우드`).
 *
 * Figma: 4803-47042 / 4803-47035 (`Property 1=default`, `type=cmp`)
 * 높이 58px, 좌우 패딩 25px, 하단 보더 gray-50.
 *
 * Figma에 표시된 상태를 그대로 렌더링한다. 플랫폼 전환 동작과
 * 선택 가능한 플랫폼 목록은 참조 노드에 정의되어 있지 않아
 * 이번 범위에 포함하지 않는다(FR-017).
 */
export default function PlatformSelector() {
  return (
    <div className="flex h-[58px] w-full shrink-0 items-center justify-between border-b border-gray-50 px-[25px]">
      <span className="whitespace-nowrap text-[13px] leading-[1.4] text-gray-300">
        플랫폼
      </span>
      <span className="flex shrink-0 items-center gap-[10px]">
        <span className="size-[10px] shrink-0 rounded-[8px] bg-platform-active" />
        <span className="whitespace-nowrap text-[14px] font-semibold leading-[1.4] text-gray-900">
          CMP
        </span>
      </span>
    </div>
  )
}
