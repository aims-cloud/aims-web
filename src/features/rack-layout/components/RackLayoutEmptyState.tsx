import { Button, Loading } from '@innogrid/ui'

export type RackViewportState = 'loading' | 'error' | 'empty-server' | 'empty-filter'

const MESSAGES: Record<RackViewportState, string> = {
  loading: '랙 정보를 불러오는 중입니다.',
  error: '랙 정보를 불러오지 못했습니다.',
  // RACK-LAYOUT-API-UI-DIFF-022: 서버 데이터 0건과 필터 결과 0건을 구분한다.
  'empty-server': '등록된 랙이 없습니다.',
  'empty-filter': '조건에 맞는 랙이 없습니다.',
}

/**
 * 랙 목록 영역 상태 표시 (specs/019 FR-007 개정 — RACK-LAYOUT-API-UI-DIFF-022).
 * 로딩·조회 실패·서버 0건·필터 0건을 서로 다른 상태로 표시한다 —
 * 오류를 빈 목록으로 위장하지 않는다(OptimizationEmptyState·CanvasStateMessage 선례).
 */
export default function RackLayoutEmptyState({
  state,
  message,
  onRetry,
}: {
  state: RackViewportState
  message?: string
  onRetry?: () => void
}) {
  return (
    <div
      className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3"
      role={state === 'error' ? 'alert' : 'status'}
    >
      {state === 'loading' && <Loading size="large" />}
      <p
        className={`text-[13px] font-medium ${state === 'error' ? 'text-red-500' : 'text-gray-400'}`}
      >
        {message ?? MESSAGES[state]}
      </p>
      {state === 'error' && onRetry !== undefined && (
        <Button color="secondary" size="small" onClick={onRetry}>
          다시 시도
        </Button>
      )}
    </div>
  )
}
