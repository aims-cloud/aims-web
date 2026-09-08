import { IconButton } from '@innogrid/ui'

interface CanvasControlsProps {
  onZoomIn: () => void
  onZoomOut: () => void
  onFit: () => void
}

/**
 * 캔버스 좌하단 컨트롤 (캡처 판독: + / − / 화면 맞춤).
 * TOPOLOGY-API-UI-DIFF-003: 캡처의 네 번째 잠금 아이콘은 용도가 확정되지 않고(드래그 잠금 추정)
 * 조회 전용 화면에 편집 잠금 개념이 없어 렌더하지 않는다.
 * 아이콘은 innogrid-ui IconButton 유니온(plus·minus·fullScreen)만 사용한다.
 */
export default function CanvasControls({ onZoomIn, onZoomOut, onFit }: CanvasControlsProps) {
  return (
    <div
      data-testid="topology-controls"
      data-canvas-interactive="true"
      className="absolute bottom-4 left-4 z-10 flex flex-col gap-1 rounded border border-gray-75 bg-white p-1 shadow-sm"
    >
      <IconButton icon="plus" tooltip="확대" onClick={onZoomIn} />
      <IconButton icon="minus" tooltip="축소" onClick={onZoomOut} />
      <IconButton icon="fullScreen" tooltip="화면 맞춤" onClick={onFit} />
    </div>
  )
}
