import type { ExplorerNodeKind, ExplorerTreeItem } from '../types/explorer'
import { EXPLORER_TREE_ITEMS } from './fixtures'

export interface ExplorerTarget {
  item: ExplorerTreeItem
  kind: ExplorerNodeKind
  defined: boolean
  /** 우측 헤더 제목 (FR-008) */
  title: string
  /** 우측 헤더 보조 경로 — "역할 A > Openstack-GPU > node 01 (노드)" (FR-008) */
  path: string[]
}

const itemById = new Map(EXPLORER_TREE_ITEMS.map((item) => [item.id, item]))

/** 자기 자신부터 루트 방향의 조상 체인(자기 포함, 루트 '전체 자원' 제외) */
function ancestorChain(item: ExplorerTreeItem): ExplorerTreeItem[] {
  const chain: ExplorerTreeItem[] = []
  let current: ExplorerTreeItem | undefined = item
  while (current !== undefined && current.parentId !== null) {
    chain.unshift(current)
    current = current.parentId === null ? undefined : itemById.get(current.parentId)
  }
  return chain
}

/**
 * 헤더 보조 경로 규칙 (Figma 10:44160·10:44313·10:44963 대조):
 * - 역할: [역할 이름] ("관리자 · 관리자")
 * - 자원 유형 그룹: [역할, 배포영역] ("노드 · 역할 A > Openstack-GPU")
 * - 개별 자원: [역할, 배포영역]
 * - 메트릭 카테고리·개별 항목: [역할, 배포영역, "node 01 (노드)"]
 */
function buildPath(item: ExplorerTreeItem): string[] {
  const chain = ancestorChain(item)
  const role = chain.find((entry) => entry.kind === 'role')
  const group = chain.find((entry) => entry.kind === 'resource-group')
  const resource = chain.find((entry) => entry.kind === 'resource')

  if (item.kind === 'role') return [item.label]

  const path: string[] = []
  if (role !== undefined) path.push(role.label)
  if (group?.deploymentZone !== undefined) path.push(group.deploymentZone)
  if (item.kind === 'metric-category' || item.kind === 'metric-item') {
    if (resource !== undefined && group !== undefined) {
      path.push(`${resource.label} (${group.headerTitle ?? group.label})`)
    }
  }
  return path
}

/** 선택 노드 → 우측 컨텍스트 대상 해석. 미존재 id는 null. */
export function resolveExplorerTarget(selectedId: string): ExplorerTarget | null {
  const item = itemById.get(selectedId)
  if (item === undefined) return null
  return {
    item,
    kind: item.kind,
    defined: item.defined,
    title: item.headerTitle ?? item.label,
    path: buildPath(item),
  }
}
