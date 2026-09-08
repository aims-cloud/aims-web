import type { PositionedNode } from '../../types/topology'
import NodeShell from './NodeShell'

interface TopologyNodeProps {
  node: PositionedNode
  selected: boolean
  onSelect: () => void
}

/** variant 'node' — 프로젝트·라우터·외부 게이트웨이·가용영역·물리노드·VM 없는 프로젝트. */
export default function TopologyNode({ node, selected, onSelect }: TopologyNodeProps) {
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
          <div className="-mt-2 flex flex-col pb-1 pl-4 pr-3">
            {node.meta.map((line) => (
              <span key={line} className="truncate text-[11px] leading-[18px] text-gray-500" title={line}>
                {line}
              </span>
            ))}
          </div>
        )}
      </NodeShell>
    </div>
  )
}
