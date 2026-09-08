import { Button, Loading } from '@innogrid/ui'

export type CanvasState = 'loading' | 'no-zone' | 'unconfigured' | 'error' | 'empty' | 'no-layer'

interface CanvasStateMessageProps {
  state: CanvasState
  message?: string
  onRetry?: () => void
}

const DEFAULT_MESSAGES: Record<CanvasState, string> = {
  loading: '토폴로지를 불러오는 중입니다.',
  'no-zone': '설정된 배포영역이 없습니다.',
  unconfigured: '선택한 배포영역은 아직 연동 설정이 완료되지 않았습니다.',
  error: '토폴로지를 불러오지 못했습니다.',
  empty: '표시할 토폴로지 자원이 없습니다.',
  'no-layer': '표시할 레이어를 선택하세요.',
}

/**
 * 캔버스 상태 6종 (contracts/ui-contract.md §4). 오류·빈 데이터·미설정·빈 목록·레이어 미선택을
 * 서로 다른 상태로 구분한다(FR-003·FR-005·SC-004). 오류를 빈 데이터로 위장하지 않는다.
 */
export default function CanvasStateMessage({ state, message, onRetry }: CanvasStateMessageProps) {
  const text = message ?? DEFAULT_MESSAGES[state]
  return (
    <div
      data-testid={`topology-canvas-state-${state}`}
      role={state === 'error' ? 'alert' : 'status'}
      className="flex h-full w-full flex-col items-center justify-center gap-3 text-[13px] text-gray-300"
    >
      {state === 'loading' && <Loading size="large" />}
      <p className={state === 'error' ? 'text-red-500' : ''}>{text}</p>
      {state === 'error' && onRetry !== undefined && (
        <Button color="secondary" size="small" onClick={onRetry}>
          다시 시도
        </Button>
      )}
    </div>
  )
}
