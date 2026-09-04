/**
 * 진단 결과 없음 방어 안내 (specs/018 Assumptions — 정상 흐름에서는 진단 가능
 * leaf만 선택되므로 도달하지 않지만, 데이터 부재 시 빈 화면 대신 안내를 보여준다).
 */
export default function OptimizationEmptyState({ message }: { message: string }) {
  return (
    <div className="flex h-full items-center justify-center p-10">
      <p className="text-[13px] font-medium text-gray-400">{message}</p>
    </div>
  )
}
