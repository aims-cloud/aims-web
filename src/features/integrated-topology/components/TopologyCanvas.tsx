import { useMemo, type PointerEvent as ReactPointerEvent, type Ref } from 'react'
import { Loading } from '@innogrid/ui'
import type { LayoutResult, PositionedNode, Selection, Viewport, VmRow } from '../types/topology'
import GroupBox from './nodes/GroupBox'
import NetworkCard from './nodes/NetworkCard'
import ProjectVmCard from './nodes/ProjectVmCard'
import TopologyNode from './nodes/TopologyNode'

interface TopologyCanvasProps {
  layout: LayoutResult
  selection: Selection | null
  onSelect: (selection: Selection | null) => void
  viewport: Viewport
  dragging: boolean
  containerRef: Ref<HTMLDivElement>
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void
  /** true를 반환하면 드래그였으므로 빈 영역 클릭 해제를 하지 않는다. */
  onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => boolean
  /** 데이터 있는 상태의 재조회 표시. */
  refreshing: boolean
}

const LAYER_LABELS = { network: '네트워크 레이어', compute: '컴퓨트 레이어' } as const

/**
 * 토폴로지 캔버스 — 격자 배경 + 변환 레이어(간선 SVG → 그룹 → 노드). 직접 구현
 * (innogrid-ui에 그래프 컴포넌트 없음, research R-02·R-07). 배치는 layout.ts 결과를 그대로 그린다.
 * 선택 강조는 kind+resourceId 일치 노드 전부(TOPOLOGY-API-UI-DIFF-009).
 */
export default function TopologyCanvas({
  layout,
  selection,
  onSelect,
  viewport,
  dragging,
  containerRef,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  refreshing,
}: TopologyCanvasProps) {
  const selectedNodeIds = useMemo(() => {
    if (selection === null) return new Set<string>()
    // 게이트웨이 노드의 자원은 외부 네트워크 자체(networkId)이므로 네트워크 카드와 서로 강조한다.
    const sameResource = (kind: string) =>
      kind === selection.kind ||
      (selection.kind === 'gateway' && kind === 'network') ||
      (selection.kind === 'network' && kind === 'gateway')
    return new Set(
      layout.nodes.filter((n) => sameResource(n.kind) && n.resourceId === selection.resourceId).map((n) => n.id),
    )
  }, [layout.nodes, selection])

  const highlightVmId = selection?.kind === 'vm' ? selection.resourceId : null

  const selectNode = (node: PositionedNode) =>
    onSelect({ displayNodeId: node.id, kind: node.kind, resourceId: node.resourceId })
  const selectVm = (vm: VmRow) => onSelect({ displayNodeId: vm.displayId, kind: 'vm', resourceId: vm.id })

  return (
    <div
      ref={containerRef}
      data-testid="topology-canvas"
      // select-none: 캔버스 클릭·드래그 시 노드 내부 텍스트가 선택(드래그)되는 현상 방지
      className={`relative h-full w-full select-none overflow-hidden bg-white ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      style={{
        backgroundImage: 'radial-gradient(var(--color-gray-75) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(event) => {
        const wasDrag = onPointerUp(event)
        if (!wasDrag && (event.target as HTMLElement).closest('[data-canvas-interactive]') === null) onSelect(null)
      }}
      onPointerCancel={onPointerUp}
    >
      {refreshing && (
        <div className="absolute right-4 top-4 z-10 flex items-center gap-2 rounded border border-gray-75 bg-white px-3 py-1.5 text-[12px] text-gray-500">
          <Loading size="small" />
          재조회 중
        </div>
      )}
      <div
        className="absolute left-0 top-0"
        style={{
          width: layout.width,
          height: layout.height,
          transform: `translate(${viewport.tx}px, ${viewport.ty}px) scale(${viewport.scale})`,
          transformOrigin: '0 0',
        }}
      >
        {(['network', 'compute'] as const).map((layer) => {
          const band = layout.layers[layer]
          if (band === undefined) return null
          return (
            <span
              key={layer}
              className="absolute left-0 text-[12px] font-medium text-gray-300"
              style={{ top: band.y }}
            >
              {LAYER_LABELS[layer]}
            </span>
          )
        })}
        <svg
          className="absolute left-0 top-0 overflow-visible"
          width={Math.max(layout.width, 1)}
          height={Math.max(layout.height, 1)}
          aria-hidden="true"
        >
          {layout.edges.map((edge) => {
            const active = selectedNodeIds.has(edge.sourceId) || selectedNodeIds.has(edge.targetId)
            return (
              <path
                key={edge.id}
                data-testid={`topology-edge-${edge.id}`}
                d={edge.path}
                fill="none"
                stroke={active ? 'var(--color-brand)' : 'var(--color-gray-200)'}
                strokeWidth={active ? 1.5 : 1}
                strokeDasharray={edge.style === 'dashed' ? '6 4' : undefined}
              />
            )
          })}
        </svg>
        {layout.groups.map((group) => (
          <GroupBox key={group.id} group={group} />
        ))}
        {layout.nodes.map((node) => {
          const selected = selectedNodeIds.has(node.id)
          switch (node.variant) {
            case 'card-network':
              return (
                <NetworkCard
                  key={node.id}
                  node={node}
                  selected={selected}
                  highlightVmId={highlightVmId}
                  onSelect={() => selectNode(node)}
                />
              )
            case 'card-project-vms':
              return (
                <ProjectVmCard
                  key={node.id}
                  node={node}
                  selected={selected}
                  selectedVmDisplayId={selection?.kind === 'vm' ? selection.displayNodeId : null}
                  onSelect={() => selectNode(node)}
                  onSelectVm={selectVm}
                />
              )
            default:
              return <TopologyNode key={node.id} node={node} selected={selected} onSelect={() => selectNode(node)} />
          }
        })}
      </div>
    </div>
  )
}
