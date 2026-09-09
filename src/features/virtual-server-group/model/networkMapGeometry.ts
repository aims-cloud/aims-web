import type { EdgeLineType, EdgeShape, NetworkMapEdge, NetworkMapNode } from '../types/virtualServerGroup'

/** Figma 15:183951 — 노드 원 40px, 아래 4px 간격 + 2줄 라벨 여유 */
export const NODE_SIZE = 40
export const LABEL_SPACE = 44

/**
 * VSG-API-UI-DIFF-008: 좌표는 API에 없다 — serverId 정렬 순 인덱스로 결정적 자동 배치(6열, 행 간격 140).
 * 매 조회 시 재계산되며 저장되지 않는다(data-model §4 규칙 승계).
 */
export function autoLayoutNodes(count: number): Point[] {
  return Array.from({ length: count }, (_, index) => ({
    x: 80 + 160 * (index % 6),
    y: 80 + 140 * Math.floor(index / 6),
  }))
}

export interface Point {
  x: number
  y: number
}

export function nodeCenter(node: NetworkMapNode): Point {
  return { x: node.position.x + NODE_SIZE / 2, y: node.position.y + NODE_SIZE / 2 }
}

/**
 * 같은 노드 쌍에 반대 방향 간선이 있으면 두 간선을 수직 방향으로 ±10px 벌린다(Figma 15:183542).
 * 부호는 (sourceId < targetId) 기준으로 정해 두 간선이 서로 반대편에 놓인다.
 */
export function parallelOffset(edges: NetworkMapEdge[], edge: NetworkMapEdge): number {
  const hasReverse = edges.some(
    (other) =>
      other.id !== edge.id && other.sourceId === edge.targetId && other.targetId === edge.sourceId,
  )
  if (!hasReverse) return 0
  return edge.sourceId < edge.targetId ? -10 : 10
}

interface Geometry {
  from: Point
  to: Point
  shape: EdgeShape
  offset: number
}

/** 선 방향의 단위 수직 벡터 */
function normal(from: Point, to: Point): Point {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy) || 1
  return { x: -dy / length, y: dx / length }
}

/** 노드 경계에서 시작·종료하도록 양 끝을 반지름만큼 안쪽으로 당긴다(화살표가 원 위에 놓임). */
function trimToNodeEdge(from: Point, to: Point): { from: Point; to: Point } {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy) || 1
  const r = NODE_SIZE / 2 + 2
  const ux = dx / length
  const uy = dy / length
  return {
    from: { x: from.x + ux * r, y: from.y + uy * r },
    to: { x: to.x - ux * r, y: to.y - uy * r },
  }
}

function shifted(p: Point, n: Point, offset: number): Point {
  return { x: p.x + n.x * offset, y: p.y + n.y * offset }
}

/** SVG path d 문자열 — straight/curved(quadratic)/orthogonal (research R-4) */
export function edgePath({ from, to, shape, offset }: Geometry): string {
  const n = normal(from, to)
  const trimmed = trimToNodeEdge(from, to)
  const a = shifted(trimmed.from, n, offset)
  const b = shifted(trimmed.to, n, offset)
  if (shape === 'curved') {
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    const control = shifted(mid, n, 40)
    return `M ${a.x} ${a.y} Q ${control.x} ${control.y} ${b.x} ${b.y}`
  }
  if (shape === 'orthogonal') {
    const midX = (a.x + b.x) / 2
    return `M ${a.x} ${a.y} L ${midX} ${a.y} L ${midX} ${b.y} L ${b.x} ${b.y}`
  }
  return `M ${a.x} ${a.y} L ${b.x} ${b.y}`
}

export interface LabelPlacement {
  x: number
  y: number
  /** degree. straight만 선 각도, 그 외 0 */
  angle: number
}

/** 라벨은 선 중점에서 수직으로 12px 띄운다. 직선은 Figma처럼 선 각도로 회전한다. */
export function edgeLabelPosition({ from, to, shape, offset }: Geometry): LabelPlacement {
  const n = normal(from, to)
  const mid = shifted({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }, n, offset)
  if (shape === 'straight') {
    let angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI
    // 글자가 뒤집히지 않게 -90~90 범위로
    if (angle > 90) angle -= 180
    if (angle < -90) angle += 180
    const above = shifted(mid, n, -12)
    return { x: above.x, y: above.y, angle }
  }
  const lift = shape === 'curved' ? 32 : 12
  const above = shifted(mid, n, lift)
  return { x: above.x, y: above.y, angle: 0 }
}

export function dashArray(lineType: EdgeLineType): string | undefined {
  if (lineType === 'dashed') return '8 4'
  if (lineType === 'dotted') return '2 3'
  return undefined
}

/** 캔버스 크기 — 노드 최대 좌표 + 여백. Figma 카드 최소 높이는 페이지에서 보장한다. */
export function canvasSize(nodes: NetworkMapNode[]): { width: number; height: number } {
  const maxX = nodes.reduce((max, node) => Math.max(max, node.position.x), 0)
  const maxY = nodes.reduce((max, node) => Math.max(max, node.position.y), 0)
  return { width: maxX + NODE_SIZE + 160, height: maxY + NODE_SIZE + LABEL_SPACE + 80 }
}

/** 첫 연결 행의 도착 IP:PORT, 2개 이상이면 ' 외 N' (data-model §1 [제안]) */
export function edgeLabelText(edge: NetworkMapEdge): string {
  const first = edge.endpoints[0]
  if (first === undefined) return ''
  // VSG-API-UI-DIFF-011 / VSG-API-UI-DIFF-030: 파싱 실패(raw) 행은 서버 원문을 그대로 라벨로 쓴다(":0" 같은 위장 값 금지)
  const base = first.raw !== undefined ? first.raw.target : `${first.targetIp}:${first.targetPort}`
  const rest = edge.endpoints.length - 1
  return rest > 0 ? `${base} 외 ${rest}` : base
}
