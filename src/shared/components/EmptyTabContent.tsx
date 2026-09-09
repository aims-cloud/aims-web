/**
 * 내용이 Figma에 정의되지 않은 탭의 빈 상태 안내
 * (spec Assumptions — 탭은 노출하되 내용은 빈 상태만 표시).
 */
export default function EmptyTabContent({ message = '표시할 데이터가 없습니다.' }: { message?: string }) {
  return (
    <div className="flex min-h-[120px] items-center justify-center text-[13px] text-gray-300">
      {message}
    </div>
  )
}
