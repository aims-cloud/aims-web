import type { DisplayNode, NodeSize, PositionedNode, Viewport } from '../types/topology'
import {
  CARD_BODY_PADDING,
  CARD_HEADER_HEIGHT,
  CARD_MAX_ROWS,
  CARD_WIDTH,
  MAX_SCALE,
  META_LINE_HEIGHT,
  MIN_SCALE,
  NODE_HEIGHT,
  NODE_WIDTH,
  PORT_ROW_HEIGHT,
  SUBNET_ROW_HEIGHT,
  VM_ROW_HEIGHT,
} from './layoutConstants'

/**
 * 토폴로지 기하 헬퍼. 022의 networkMapGeometry는 40px 원형 노드 전제라 승계하지 않고
 * 카드형 노드용으로 새로 둔다(research R-07).
 */

/** variant + 행 수로 크기를 결정한다(DOM 측정 없음, 결정론적). */
export function nodeSize(node: Omit<DisplayNode, 'size'>): NodeSize {
  switch (node.variant) {
    case 'card-network': {
      const subnets = node.subnets ?? []
      // 서브넷 행 + 포트 행(포트 없음 문구는 1행) — CARD_MAX_ROWS 초과 시 스크롤 상한
      let rows = 0
      let height = 0
      for (const subnet of subnets) {
        rows += 1
        height += SUBNET_ROW_HEIGHT
        const portRows = Math.max(subnet.ports.length, 1)
        rows += portRows
        height += portRows * PORT_ROW_HEIGHT
      }
      const capped = rows > CARD_MAX_ROWS ? SUBNET_ROW_HEIGHT + (CARD_MAX_ROWS - 1) * PORT_ROW_HEIGHT : height
      const body = subnets.length === 0 ? SUBNET_ROW_HEIGHT : capped
      return { width: CARD_WIDTH, height: CARD_HEADER_HEIGHT + node.meta.length * META_LINE_HEIGHT + body + CARD_BODY_PADDING }
    }
    case 'card-project-vms': {
      const rows = Math.max(Math.min(node.vms?.length ?? 0, CARD_MAX_ROWS), 1)
      return { width: CARD_WIDTH, height: CARD_HEADER_HEIGHT + rows * VM_ROW_HEIGHT + CARD_BODY_PADDING }
    }
    default:
      return { width: NODE_WIDTH, height: NODE_HEIGHT + node.meta.length * META_LINE_HEIGHT }
  }
}

/** 부모 하단 중앙 → 자식 상단 중앙 3차 베지어. */
export function edgePath(from: PositionedNode | Rect, to: PositionedNode | Rect): string {
  const fx = from.x + widthOf(from) / 2
  const fy = from.y + heightOf(from)
  const tx = to.x + widthOf(to) / 2
  const ty = to.y
  const midY = fy + (ty - fy) / 2
  return `M ${fx} ${fy} C ${fx} ${midY}, ${tx} ${midY}, ${tx} ${ty}`
}

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

function widthOf(item: PositionedNode | Rect): number {
  return 'size' in item ? item.size.width : item.width
}

function heightOf(item: PositionedNode | Rect): number {
  return 'size' in item ? item.size.height : item.height
}

export function bboxOf(rects: Rect[]): Rect {
  if (rects.length === 0) return { x: 0, y: 0, width: 0, height: 0 }
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const r of rects) {
    minX = Math.min(minX, r.x)
    minY = Math.min(minY, r.y)
    maxX = Math.max(maxX, r.x + r.width)
    maxY = Math.max(maxY, r.y + r.height)
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
}

export function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale))
}

/** 콘텐츠 전체가 뷰포트에 들어가는 변환(화면 맞춤). */
export function fitTransform(content: NodeSize, viewport: NodeSize, padding: number): Viewport {
  if (content.width <= 0 || content.height <= 0 || viewport.width <= 0 || viewport.height <= 0) {
    return { scale: 1, tx: padding, ty: padding }
  }
  const scale = clampScale(
    Math.min((viewport.width - padding * 2) / content.width, (viewport.height - padding * 2) / content.height, 1),
  )
  return {
    scale,
    tx: (viewport.width - content.width * scale) / 2,
    ty: (viewport.height - content.height * scale) / 2,
  }
}
