import { useRef, type PointerEvent as ReactPointerEvent } from 'react'
import type { LayoutResult, NodeSize, Viewport } from '../types/topology'

interface CanvasMinimapProps {
  layout: LayoutResult
  viewport: Viewport
  viewportSize: NodeSize
  onCenterOn: (contentX: number, contentY: number) => void
}

const MINIMAP_WIDTH = 200
const MINIMAP_HEIGHT = 130

/**
 * 우하단 미니맵 (캡처 판독). 콘텐츠 bbox를 축소한 SVG에 노드·그룹 rect와 현재 뷰포트 rect를 그린다.
 * 클릭·드래그로 뷰포트 중심을 이동한다 — 데이터 요청 없음(FR-025).
 */
export default function CanvasMinimap({ layout, viewport, viewportSize, onCenterOn }: CanvasMinimapProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const draggingRef = useRef(false)
  if (layout.width <= 0 || layout.height <= 0) return null

  const scale = Math.min(MINIMAP_WIDTH / layout.width, MINIMAP_HEIGHT / layout.height)
  const drawW = layout.width * scale
  const drawH = layout.height * scale
  const offsetX = (MINIMAP_WIDTH - drawW) / 2
  const offsetY = (MINIMAP_HEIGHT - drawH) / 2

  const view = {
    x: -viewport.tx / viewport.scale,
    y: -viewport.ty / viewport.scale,
    width: viewportSize.width / viewport.scale,
    height: viewportSize.height / viewport.scale,
  }

  const toContent = (event: ReactPointerEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (rect === undefined) return null
    const x = (event.clientX - rect.left - offsetX) / scale
    const y = (event.clientY - rect.top - offsetY) / scale
    return { x: Math.min(Math.max(x, 0), layout.width), y: Math.min(Math.max(y, 0), layout.height) }
  }

  return (
    <div
      data-testid="topology-minimap"
      data-canvas-interactive="true"
      className="absolute bottom-4 right-4 z-10 rounded border border-gray-75 bg-white/90 shadow-sm"
    >
      <svg
        ref={svgRef}
        role="img"
        aria-label="미니맵"
        width={MINIMAP_WIDTH}
        height={MINIMAP_HEIGHT}
        className="block cursor-pointer"
        onPointerDown={(event) => {
          event.stopPropagation()
          draggingRef.current = true
          event.currentTarget.setPointerCapture(event.pointerId)
          const p = toContent(event)
          if (p !== null) onCenterOn(p.x, p.y)
        }}
        onPointerMove={(event) => {
          if (!draggingRef.current) return
          const p = toContent(event)
          if (p !== null) onCenterOn(p.x, p.y)
        }}
        onPointerUp={(event) => {
          draggingRef.current = false
          event.currentTarget.releasePointerCapture(event.pointerId)
        }}
      >
        <g transform={`translate(${offsetX} ${offsetY}) scale(${scale})`}>
          {layout.groups.map((g) => (
            <rect
              key={g.id}
              x={g.x}
              y={g.y}
              width={g.width}
              height={g.height}
              fill="none"
              stroke="var(--color-gray-200)"
              strokeWidth={2 / scale}
              strokeDasharray={`${6 / scale} ${4 / scale}`}
            />
          ))}
          {layout.nodes.map((n) => (
            <rect key={n.id} x={n.x} y={n.y} width={n.size.width} height={n.size.height} fill="var(--color-gray-200)" />
          ))}
          <rect
            x={view.x}
            y={view.y}
            width={view.width}
            height={view.height}
            fill="var(--color-brand)"
            fillOpacity={0.12}
            stroke="var(--color-brand)"
            strokeWidth={2 / scale}
          />
        </g>
      </svg>
    </div>
  )
}
