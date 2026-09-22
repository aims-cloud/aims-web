import { Button } from '@innogrid/ui'

interface Rack3dUnsupportedProps {
  reason: 'unsupported' | 'error'
  onBackTo2d: () => void
  onRetry?: () => void
}

/** WebGL2 미지원·초기화 오류 안내 (specs/019 FR-036·SC-018). 캔버스 대신 표시한다. */
export default function Rack3dUnsupported({ reason, onBackTo2d, onRetry }: Rack3dUnsupportedProps) {
  return (
    <div role="alert" className="flex h-full min-h-[320px] flex-col items-center justify-center gap-3 rounded-md border border-gray-75 bg-gray-10 text-center">
      <p className="text-[13px] font-medium text-gray-700">
        {reason === 'unsupported'
          ? '3D 표시를 지원하지 않는 환경입니다(WebGL2 필요). 2D 로 확인하세요.'
          : '3D 장면을 초기화하지 못했습니다. 다시 시도하거나 2D 로 확인하세요.'}
      </p>
      <div className="flex gap-2">
        {reason === 'error' && onRetry !== undefined && (
          <Button size="small" color="secondary" onClick={onRetry}>다시 시도</Button>
        )}
        <Button size="small" onClick={onBackTo2d}>2D 로 보기</Button>
      </div>
    </div>
  )
}
