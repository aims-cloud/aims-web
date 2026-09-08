import type {
  DisplayGroup,
  DisplayNode,
  GraphModel,
  LayerBand,
  LayerKind,
  LayoutResult,
  PositionedEdge,
  PositionedGroup,
  PositionedNode,
} from '../types/topology'
import {
  GROUP_HEADER_HEIGHT,
  GROUP_PADDING,
  LAYER_GAP,
  LAYER_LABEL_HEIGHT,
  ROW_GAP,
  SIBLING_GAP,
} from './layoutConstants'
import { bboxOf, edgePath, type Rect } from './topologyGeometry'

/**
 * 계층 트리 배치 (research R-07). 순수 함수 — 페이지가 useMemo로 호출한다.
 * 노드·그룹을 하나의 트리로 보고 서브트리 폭 합으로 x를, 부모 하단 + ROW_GAP으로 y를 결정한다.
 * 그룹 박스는 배치 후 후손 bbox + 패딩으로 감싼다. 네트워크 레이어 위, 컴퓨트 아래(DIFF-011).
 */

interface TreeItem {
  id: string
  isGroup: boolean
  width: number
  height: number
  children: TreeItem[]
  subtreeWidth: number
  x: number
  y: number
}

function buildForest(model: GraphModel, layer: LayerKind): TreeItem[] {
  const items = new Map<string, TreeItem>()
  for (const node of model.nodes) {
    if (node.layer !== layer) continue
    items.set(node.id, {
      id: node.id,
      isGroup: false,
      width: node.size.width,
      height: node.size.height,
      children: [],
      subtreeWidth: 0,
      x: 0,
      y: 0,
    })
  }
  for (const group of model.groups) {
    if (group.layer !== layer) continue
    items.set(group.id, {
      id: group.id,
      isGroup: true,
      width: 0,
      height: GROUP_HEADER_HEIGHT,
      children: [],
      subtreeWidth: 0,
      x: 0,
      y: 0,
    })
  }

  const hasParent = new Set<string>()
  // 간선(부모→자식)이 트리 구조. 소스가 그룹이면 그룹의 자식.
  for (const edge of model.edges) {
    const parent = items.get(edge.sourceId)
    const child = items.get(edge.targetId)
    if (parent === undefined || child === undefined || hasParent.has(child.id)) continue
    parent.children.push(child)
    hasParent.add(child.id)
  }
  return [...items.values()].filter((item) => !hasParent.has(item.id))
}

function measure(item: TreeItem): number {
  const pad = item.isGroup ? GROUP_PADDING * 2 : 0
  if (item.children.length === 0) {
    item.subtreeWidth = Math.max(item.width, item.isGroup ? 160 : 0) + pad
    return item.subtreeWidth
  }
  const childrenWidth =
    item.children.reduce((sum, child) => sum + measure(child), 0) + SIBLING_GAP * (item.children.length - 1)
  item.subtreeWidth = Math.max(item.width, childrenWidth) + pad
  return item.subtreeWidth
}

function place(item: TreeItem, x: number, y: number) {
  const pad = item.isGroup ? GROUP_PADDING : 0
  item.x = x + (item.subtreeWidth - item.width) / 2
  item.y = y
  if (item.children.length === 0) return
  const childrenWidth =
    item.children.reduce((sum, child) => sum + child.subtreeWidth, 0) + SIBLING_GAP * (item.children.length - 1)
  let cx = x + pad + (item.subtreeWidth - pad * 2 - childrenWidth) / 2
  const cy = y + item.height + (item.isGroup ? GROUP_PADDING : ROW_GAP)
  for (const child of item.children) {
    place(child, cx, cy)
    cx += child.subtreeWidth + SIBLING_GAP
  }
}

function collect(item: TreeItem, out: Map<string, TreeItem>) {
  out.set(item.id, item)
  for (const child of item.children) collect(child, out)
}

function descendants(item: TreeItem, out: TreeItem[]) {
  for (const child of item.children) {
    out.push(child)
    descendants(child, out)
  }
}

function layoutLayer(model: GraphModel, layer: LayerKind, offsetY: number): { rects: Map<string, Rect>; band: LayerBand } | null {
  const roots = buildForest(model, layer)
  if (roots.length === 0) return null

  let x = 0
  const placed = new Map<string, TreeItem>()
  const top = offsetY + LAYER_LABEL_HEIGHT
  for (const root of roots) {
    measure(root)
    place(root, x, top)
    collect(root, placed)
    x += root.subtreeWidth + SIBLING_GAP * 2
  }

  // 그룹 박스: 후손 bbox + 패딩, 헤더는 위쪽(그룹 y 위치)
  const rects = new Map<string, Rect>()
  let maxBottom = top
  for (const item of placed.values()) {
    if (item.isGroup) continue
    rects.set(item.id, { x: item.x, y: item.y, width: item.width, height: item.height })
    maxBottom = Math.max(maxBottom, item.y + item.height)
  }
  for (const item of placed.values()) {
    if (!item.isGroup) continue
    const kids: TreeItem[] = []
    descendants(item, kids)
    const inner = bboxOf(kids.filter((k) => !k.isGroup).map((k) => ({ x: k.x, y: k.y, width: k.width, height: k.height })))
    const rect: Rect =
      kids.length === 0
        ? { x: item.x, y: item.y, width: 160, height: GROUP_HEADER_HEIGHT }
        : {
            x: inner.x - GROUP_PADDING,
            y: item.y,
            width: inner.width + GROUP_PADDING * 2,
            height: inner.y + inner.height + GROUP_PADDING - item.y,
          }
    rects.set(item.id, rect)
    maxBottom = Math.max(maxBottom, rect.y + rect.height)
  }
  return { rects, band: { y: offsetY, height: maxBottom - offsetY } }
}

export function layoutGraph(model: GraphModel): LayoutResult {
  const rectById = new Map<string, Rect>()
  const layers: LayoutResult['layers'] = {}
  let cursorY = 0

  const network = layoutLayer(model, 'network', cursorY)
  if (network !== null) {
    network.rects.forEach((r, id) => rectById.set(id, r))
    layers.network = network.band
    cursorY = network.band.y + network.band.height + LAYER_GAP
  }
  const compute = layoutLayer(model, 'compute', cursorY)
  if (compute !== null) {
    compute.rects.forEach((r, id) => rectById.set(id, r))
    layers.compute = compute.band
    cursorY = compute.band.y + compute.band.height
  }

  const nodes: PositionedNode[] = model.nodes.flatMap((node: DisplayNode) => {
    const r = rectById.get(node.id)
    return r === undefined ? [] : [{ ...node, x: r.x, y: r.y }]
  })
  const groups: PositionedGroup[] = model.groups.flatMap((group: DisplayGroup) => {
    const r = rectById.get(group.id)
    return r === undefined ? [] : [{ ...group, x: r.x, y: r.y, width: r.width, height: r.height }]
  })
  const edges: PositionedEdge[] = model.edges.flatMap((edge) => {
    const from = rectById.get(edge.sourceId)
    const to = rectById.get(edge.targetId)
    if (from === undefined || to === undefined) return []
    // 그룹 → 자식 간선은 그룹 헤더 하단에서 시작
    const source: Rect = model.groups.some((g) => g.id === edge.sourceId) ? { ...from, height: GROUP_HEADER_HEIGHT } : from
    return [{ ...edge, path: edgePath(source, to) }]
  })

  const all = bboxOf([...rectById.values()])
  return {
    nodes,
    groups,
    edges,
    width: Math.max(0, all.x + all.width),
    height: Math.max(0, cursorY, all.y + all.height),
    layers,
  }
}
