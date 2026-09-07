import { useRef, useState, type PointerEvent as ReactPointerEvent, type MouseEvent } from 'react'
import nodeServerIcon from '../assets/node-server.svg'
import {
  canvasSize,
  dashArray,
  edgeLabelPosition,
  edgeLabelText,
  edgePath,
  NODE_SIZE,
  nodeCenter,
  parallelOffset,
  type Point,
} from '../model/networkMapGeometry'
import type { NetworkMapEdge, NetworkMapNode } from '../types/virtualServerGroup'

interface NetworkMapCanvasProps {
  nodes: NetworkMapNode[]
  /** virtualServerId → 표시 이름 */
  nodeLabels: Record<string, string>
  edges: NetworkMapEdge[]
  /** "요소간 연결" on — 노드 드래그로 연결 생성 */
  connectMode: boolean
  highlightedEdgeId: string | null
  /** 좌표는 캔버스 좌상단 기준 px */
  onNodeContextMenu: (virtualServerId: string, x: number, y: number) => void
  onEdgeContextMenu: (edgeId: string, x: number, y: number) => void
  /** 같은 id가 올 수 있다(자기 연결) — 판정은 페이지가 한다 */
  onConnect: (sourceId: string, targetId: string) => void
  /** Figma 카드 높이 최소값 */
  minHeight: number
}

interface DragState {
  sourceId: string
  current: Point
}

/**
 * 가상서버 네트워크 맵 캔버스 — 직접 구현 (research R-2: innogrid-ui에 그래프 컴포넌트 없음,
 * 004 TopologyGraph 방식 승계). 간선은 SVG path + marker, 노드는 절대 배치 HTML.
 * 편집 상태(draft)는 페이지가 소유하고 이 컴포넌트는 표시·이벤트만 담당한다.
 */
export default function NetworkMapCanvas({
  nodes,
  nodeLabels,
  edges,
  connectMode,
  highlightedEdgeId,
  onNodeContextMenu,
  onEdgeContextMenu,
  onConnect,
  minHeight,
}: NetworkMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<DragState | null>(null)

  const nodeById = new Map(nodes.map((node) => [node.virtualServerId, node]))
  const size = canvasSize(nodes)
  const width = Math.max(size.width, 800)
  const height = Math.max(size.height, minHeight)

  const relativePoint = (event: { clientX: number; clientY: number }): Point => {
    const rect = containerRef.current?.getBoundingClientRect()
    return rect === undefined
      ? { x: event.clientX, y: event.clientY }
      : { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  const handleNodeContextMenu = (event: MouseEvent, id: string) => {
    event.preventDefault()
    event.stopPropagation()
    const point = relativePoint(event)
    onNodeContextMenu(id, point.x, point.y)
  }

  const handleEdgeContextMenu = (event: MouseEvent, id: string) => {
    event.preventDefault()
    event.stopPropagation()
    const point = relativePoint(event)
    onEdgeContextMenu(id, point.x, point.y)
  }

  const handleNodePointerDown = (event: ReactPointerEvent, id: string) => {
    if (!connectMode || event.button !== 0) return
    event.preventDefault()
    setDrag({ sourceId: id, current: relativePoint(event) })
  }

  const handlePointerMove = (event: ReactPointerEvent) => {
    if (drag === null) return
    setDrag({ ...drag, current: relativePoint(event) })
  }

  const handleNodePointerUp = (event: ReactPointerEvent, id: string) => {
    if (drag === null) return
    event.stopPropagation()
    onConnect(drag.sourceId, id)
    setDrag(null)
  }

  const cancelDrag = () => setDrag(null)

  if (nodes.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-[13px] text-gray-300"
        style={{ minHeight }}
        data-testid="network-map-empty"
      >
        표시할 가상서버가 없습니다.
      </div>
    )
  }

  const dragSource = drag === null ? undefined : nodeById.get(drag.sourceId)

  return (
    <div
      ref={containerRef}
      className={`relative ${connectMode ? 'cursor-crosshair' : ''}`}
      style={{ width, height }}
      data-testid="network-map-canvas"
      onPointerMove={handlePointerMove}
      onPointerUp={cancelDrag}
      onPointerLeave={cancelDrag}
    >
      <svg className="absolute inset-0" width={width} height={height} aria-hidden="true">
        <defs>
          {edges.map((edge) => (
            <marker
              key={`marker-${edge.id}`}
              id={`vsg-arrow-${edge.id}`}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="8"
              markerHeight="8"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill={edge.style.color} />
            </marker>
          ))}
        </defs>
        {edges.map((edge) => {
          const source = nodeById.get(edge.sourceId)
          const target = nodeById.get(edge.targetId)
          if (source === undefined || target === undefined) return null
          const geometry = {
            from: nodeCenter(source),
            to: nodeCenter(target),
            shape: edge.style.shape,
            offset: parallelOffset(edges, edge),
          }
          const d = edgePath(geometry)
          const label = edgeLabelPosition(geometry)
          const highlighted = highlightedEdgeId === edge.id
          const marker = `url(#vsg-arrow-${edge.id})`
          const arrow = edge.style.arrow
          return (
            <g key={edge.id} data-testid={`network-map-edge-${edge.id}`}>
              <path
                d={d}
                fill="none"
                stroke={edge.style.color}
                strokeWidth={highlighted ? edge.style.width + 1 : edge.style.width}
                strokeOpacity={highlightedEdgeId !== null && !highlighted ? 0.5 : 1}
                strokeDasharray={dashArray(edge.style.lineType)}
                markerEnd={arrow === 'forward' || arrow === 'both' ? marker : undefined}
                markerStart={arrow === 'backward' || arrow === 'both' ? marker : undefined}
              />
              {/* 히트 영역 — 보이지 않는 넓은 선으로 우클릭을 받는다 */}
              <path
                d={d}
                fill="none"
                stroke="transparent"
                strokeWidth={12}
                className="cursor-context-menu"
                onContextMenu={(event) => handleEdgeContextMenu(event, edge.id)}
              />
              <text
                x={label.x}
                y={label.y}
                fontSize={13}
                fill="var(--color-gray-600)"
                textAnchor="middle"
                transform={`rotate(${label.angle} ${label.x} ${label.y})`}
                className="select-none"
              >
                {edgeLabelText(edge)}
              </text>
            </g>
          )
        })}
        {drag !== null && dragSource !== undefined && (
          <line
            x1={nodeCenter(dragSource).x}
            y1={nodeCenter(dragSource).y}
            x2={drag.current.x}
            y2={drag.current.y}
            stroke="var(--color-gray-300)"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
        )}
      </svg>
      {nodes.map((node) => {
        const label = nodeLabels[node.virtualServerId] ?? node.virtualServerId
        return (
          <div
            key={node.virtualServerId}
            data-testid={`network-map-node-${node.virtualServerId}`}
            className="absolute flex flex-col items-center gap-1"
            style={{ left: node.position.x, top: node.position.y, width: NODE_SIZE }}
          >
            <div
              role="button"
              tabIndex={0}
              aria-label={label}
              className="flex size-10 items-center justify-center rounded-full border border-gray-600 bg-white outline-none focus-visible:ring-2 focus-visible:ring-status-positive"
              onContextMenu={(event) => handleNodeContextMenu(event, node.virtualServerId)}
              onPointerDown={(event) => handleNodePointerDown(event, node.virtualServerId)}
              onPointerUp={(event) => handleNodePointerUp(event, node.virtualServerId)}
              onKeyDown={(event) => {
                // 키보드 사용자용 메뉴 열기(Shift+F10·ContextMenu 키 대체)
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onNodeContextMenu(node.virtualServerId, node.position.x + NODE_SIZE, node.position.y + NODE_SIZE / 2)
                }
              }}
            >
              <img src={nodeServerIcon} alt="" className="h-5 w-5" />
            </div>
            <span className="max-w-[88px] whitespace-normal break-words text-center text-[13px] font-medium leading-[1.4] text-gray-600">
              {label}
            </span>
          </div>
        )
      })}
    </div>
  )
}
