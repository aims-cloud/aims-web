import { CARD_MAX_ROWS, PORT_ROW_HEIGHT, SUBNET_ROW_HEIGHT } from '../../model/layoutConstants'
import type { PositionedNode } from '../../types/topology'
import NodeShell from './NodeShell'
import StatusDot from './StatusDot'

interface NetworkCardProps {
  node: PositionedNode
  selected: boolean
  /** TOPOLOGY-API-UI-DIFF-011: 선택된 VM의 id — 같은 vmId 포트 행만 강조(이름 매칭 금지). */
  highlightVmId: string | null
  onSelect: () => void
}

/**
 * 네트워크 카드 (캡처: 헤더 + MTU/공유 meta + 서브넷 행(이름·CIDR 칩) + 포트 행(VM/IP·MAC)).
 * 포트는 노드가 아니라 카드 내부 행이다. `ports: []`면 "포트 없음"(FR-010).
 * 행 수가 CARD_MAX_ROWS를 넘으면 내부 스크롤로 배치 붕괴를 막는다.
 */
export default function NetworkCard({ node, selected, highlightVmId, onSelect }: NetworkCardProps) {
  const subnets = node.subnets ?? []
  const totalRows = subnets.reduce((sum, s) => sum + 1 + Math.max(s.ports.length, 1), 0)
  const scrollable = totalRows > CARD_MAX_ROWS
  const bodyMaxHeight = SUBNET_ROW_HEIGHT + (CARD_MAX_ROWS - 1) * PORT_ROW_HEIGHT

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
        {node.meta.length > 0 && (
          <div className="-mt-2 flex flex-wrap gap-x-3 pl-4 pr-3">
            {node.meta.map((line) => (
              <span key={line} className="text-[11px] leading-[18px] text-gray-500">
                {line}
              </span>
            ))}
          </div>
        )}
        <div
          className={`mt-1 flex flex-col border-t border-gray-50 ${scrollable ? 'overflow-y-auto' : ''}`}
          style={scrollable ? { maxHeight: bodyMaxHeight } : undefined}
        >
          {subnets.length === 0 && (
            <div className="flex h-6 items-center pl-4 text-[11px] text-gray-300">서브넷 없음</div>
          )}
          {subnets.map((subnet) => (
            <div key={subnet.id} className="flex flex-col">
              <div className="flex h-6 items-center gap-2 bg-gray-10 pl-4 pr-3">
                <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-gray-900" title={subnet.name}>
                  {subnet.name === '' ? '-' : subnet.name}
                </span>
                {subnet.cidr !== '' && (
                  <span className="shrink-0 rounded bg-blue-10 px-1.5 text-[11px] text-blue-500">{subnet.cidr}</span>
                )}
              </div>
              {subnet.ports.length === 0 ? (
                <div className="flex h-8 items-center pl-6 text-[11px] text-gray-300">포트 없음</div>
              ) : (
                subnet.ports.map((port) => {
                  const highlighted = highlightVmId !== null && port.vmId === highlightVmId
                  return (
                    <div
                      key={port.portId}
                      data-testid={`topology-port-${port.portId}`}
                      className={`flex h-8 items-center gap-2 border-b border-gray-25 pl-6 pr-3 ${
                        highlighted ? 'bg-blue-10' : ''
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate text-[11px] text-gray-900" title={port.vmName}>
                        {port.vmName === '' ? '-' : port.vmName}
                      </span>
                      <span className="flex shrink-0 flex-col items-end leading-[13px]">
                        <span className="text-[11px] text-gray-600">{port.ipAddress === '' ? '-' : port.ipAddress}</span>
                        <span className="text-[10px] text-gray-300">{port.macAddress === '' ? '-' : port.macAddress}</span>
                      </span>
                      <StatusDot status={port.status} className="w-[52px] justify-end" />
                    </div>
                  )
                })
              )}
            </div>
          ))}
        </div>
      </NodeShell>
    </div>
  )
}
