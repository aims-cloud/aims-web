import type { KeyboardEvent, ReactNode } from 'react'
import type { DisplayStatus, LayerKind } from '../../types/topology'
import StatusDot from './StatusDot'

interface NodeShellProps {
  displayId: string
  layer: LayerKind
  label: string
  name: string
  status: DisplayStatus | undefined
  selected: boolean
  width: number
  height: number
  onSelect: () => void
  children?: ReactNode
}

const LAYER_BAR_CLASS: Record<LayerKind, string> = {
  network: 'bg-brand',
  compute: 'bg-status-good',
}

/**
 * 노드·카드 공통 셸 (contracts/ui-contract.md §5). 캡처의 좌측 컬러 띠·헤더(유형 라벨·이름·상태)를
 * 기존 토큰으로 재구성한다. 노드 드래그 이동은 없다(FR-027).
 */
export default function NodeShell({
  displayId,
  layer,
  label,
  name,
  status,
  selected,
  width,
  height,
  onSelect,
  children,
}: NodeShellProps) {
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect()
    }
  }
  const ariaLabel = status === undefined ? `${label} ${name}` : `${label} ${name} ${status.text}`

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={ariaLabel}
      data-canvas-interactive="true"
      data-testid={`topology-node-${displayId}`}
      className={`absolute flex cursor-pointer flex-col overflow-hidden rounded border bg-white text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
        selected ? 'border-brand ring-2 ring-brand/30' : 'border-gray-75'
      }`}
      style={{ width, height }}
      onClick={(event) => {
        event.stopPropagation()
        onSelect()
      }}
      onKeyDown={onKeyDown}
    >
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${LAYER_BAR_CLASS[layer]}`} />
      <div className="flex h-14 shrink-0 items-center gap-2 pl-4 pr-3">
        <span className="shrink-0 text-[11px] text-gray-300">{label}</span>
        <span className="min-w-0 flex-1 truncate font-medium text-gray-900" title={name}>
          {name === '' ? '-' : name}
        </span>
        {status !== undefined && <StatusDot status={status} className="max-w-[40%]" />}
      </div>
      {children}
    </div>
  )
}
