import type { KeyboardEvent } from 'react'
import { CARD_MAX_ROWS, VM_ROW_HEIGHT } from '../../model/layoutConstants'
import type { PositionedNode, VmRow } from '../../types/topology'
import NodeShell from './NodeShell'
import StatusDot from './StatusDot'

interface ProjectVmCardProps {
  node: PositionedNode
  selected: boolean
  /** 선택된 VM 표시 ID. */
  selectedVmDisplayId: string | null
  onSelect: () => void
  onSelectVm: (vm: VmRow) => void
}

/**
 * TOPOLOGY-API-UI-DIFF-018: 컴퓨트 프로젝트 카드 — VM은 카드 내부 행(네트워크 카드의 포트 행과 대칭).
 * VM 행은 상세 API(servers/{id})가 있어 선택 대상이다.
 */
export default function ProjectVmCard({ node, selected, selectedVmDisplayId, onSelect, onSelectVm }: ProjectVmCardProps) {
  const vms = node.vms ?? []
  const scrollable = vms.length > CARD_MAX_ROWS

  return (
    <div className="absolute" style={{ left: node.x, top: node.y }}>
      <NodeShell
        displayId={node.id}
        layer={node.layer}
        label={node.label}
        name={node.name}
        status={node.status}
        selected={selected}
        width={node.size.width}
        height={node.size.height}
        onSelect={onSelect}
      >
        <div
          className={`mt-1 flex flex-col border-t border-gray-50 ${scrollable ? 'overflow-y-auto' : ''}`}
          style={scrollable ? { maxHeight: CARD_MAX_ROWS * VM_ROW_HEIGHT } : undefined}
        >
          {vms.length === 0 && <div className="flex h-8 items-center pl-4 text-[11px] text-gray-300">VM 없음</div>}
          {vms.map((vm) => {
            const vmSelected = selectedVmDisplayId === vm.displayId
            const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                event.stopPropagation()
                onSelectVm(vm)
              }
            }
            return (
              <div
                key={vm.displayId}
                role="button"
                tabIndex={0}
                aria-pressed={vmSelected}
                aria-label={`VM ${vm.name} ${vm.status.text}`}
                data-canvas-interactive="true"
                data-testid={`topology-node-${vm.displayId}`}
                className={`flex h-8 items-center gap-2 border-b border-gray-25 pl-4 pr-3 outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
                  vmSelected ? 'bg-blue-10' : 'hover:bg-gray-10'
                }`}
                onClick={(event) => {
                  event.stopPropagation()
                  onSelectVm(vm)
                }}
                onKeyDown={onKeyDown}
              >
                <span className="shrink-0 text-[10px] text-gray-300">VM</span>
                <span className="min-w-0 flex-1 truncate text-[11px] text-gray-900" title={vm.name}>
                  {vm.name === '' ? '-' : vm.name}
                </span>
                <StatusDot status={vm.status} className="max-w-[55%]" />
              </div>
            )
          })}
        </div>
      </NodeShell>
    </div>
  )
}
