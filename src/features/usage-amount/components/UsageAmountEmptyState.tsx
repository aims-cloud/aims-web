interface UsageAmountEmptyStateProps {
  message: string
}

/** 차트 빈 상태·기간 오류 안내 (FR-021 — 015 빈 상태 선례의 고정 높이 중앙 정렬). */
export default function UsageAmountEmptyState({ message }: UsageAmountEmptyStateProps) {
  return (
    <div className="flex h-[380px] items-center justify-center rounded-md border border-gray-50 text-[13px] font-medium text-gray-300">
      {message}
    </div>
  )
}
