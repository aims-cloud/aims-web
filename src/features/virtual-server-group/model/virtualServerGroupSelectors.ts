import type { VirtualServerGroupSnapshot } from '../repository/virtualServerGroupRepository'
import type {
  NetworkMapEdge,
  NetworkMapNode,
  VirtualServer,
  VirtualServerGroup,
} from '../types/virtualServerGroup'

/**
 * 스냅샷 → 파생 값 순수 함수 (contracts/virtual-server-group-repository.md §5).
 * 저장 상태를 만들지 않으며 컴포넌트는 이 함수 결과만 표시한다(FR-004).
 */

export function selectGroup(
  snapshot: VirtualServerGroupSnapshot,
  groupId: string,
): VirtualServerGroup | undefined {
  return snapshot.groups.find((group) => group.id === groupId)
}

/** 소속 순서 유지 */
export function selectMembers(snapshot: VirtualServerGroupSnapshot, groupId: string): VirtualServer[] {
  const byId = new Map(snapshot.virtualServers.map((server) => [server.id, server]))
  return snapshot.memberships
    .filter((membership) => membership.groupId === groupId)
    .map((membership) => byId.get(membership.virtualServerId))
    .filter((server): server is VirtualServer => server !== undefined)
}

/** 같은 배포영역 ∧ 미소속 (Clarification Q4). 다른 그룹 소속은 포함한다. */
export function selectCandidates(
  snapshot: VirtualServerGroupSnapshot,
  groupId: string,
): VirtualServer[] {
  const group = selectGroup(snapshot, groupId)
  if (group === undefined) return []
  const memberIds = new Set(
    snapshot.memberships
      .filter((membership) => membership.groupId === groupId)
      .map((membership) => membership.virtualServerId),
  )
  return snapshot.virtualServers.filter(
    (server) => server.deploymentZone === group.deploymentZone && !memberIds.has(server.id),
  )
}

export function selectGroupEdges(
  snapshot: VirtualServerGroupSnapshot,
  groupId: string,
): NetworkMapEdge[] {
  return snapshot.edges.filter((edge) => edge.groupId === groupId)
}

/** 좌표 없는 노드의 결정적 자동 배치 (data-model §4): 기존 최대 y 아래 행, 6열 */
export function autoPlaceNode(existing: NetworkMapNode[], index: number): { x: number; y: number } {
  const maxY = existing.reduce((max, node) => Math.max(max, node.position.y), 0)
  const rowY = existing.length === 0 ? 80 : maxY + 140
  return { x: 80 + 160 * (index % 6), y: rowY + 140 * Math.floor(index / 6) }
}

/** 소속 가상서버 × 저장 좌표. 좌표가 없으면 방어적으로 자동 배치한다(단일 writer는 repository). */
export function selectNodes(snapshot: VirtualServerGroupSnapshot, groupId: string): NetworkMapNode[] {
  const members = selectMembers(snapshot, groupId)
  const positioned = snapshot.nodePositions.filter((node) => node.groupId === groupId)
  const byServer = new Map(positioned.map((node) => [node.virtualServerId, node]))
  const result: NetworkMapNode[] = []
  let placedIndex = 0
  for (const member of members) {
    const saved = byServer.get(member.id)
    if (saved !== undefined) {
      result.push(saved)
    } else {
      result.push({
        groupId,
        virtualServerId: member.id,
        position: autoPlaceNode(positioned, placedIndex),
      })
      placedIndex += 1
    }
  }
  return result
}

/**
 * 상세 표 "연결 (IP:PORT)" — 출발 간선은 도착 IP:PORT, 도착 간선은 출발 IP:PORT.
 * 쉼표 join, 없으면 '-' (data-model §1 [제안]).
 */
export function selectConnectionText(
  snapshot: VirtualServerGroupSnapshot,
  groupId: string,
  virtualServerId: string,
): string {
  const parts: string[] = []
  for (const edge of selectGroupEdges(snapshot, groupId)) {
    if (edge.sourceId === virtualServerId) {
      edge.endpoints.forEach((pair) => parts.push(`${pair.targetIp}:${pair.targetPort}`))
    } else if (edge.targetId === virtualServerId) {
      edge.endpoints.forEach((pair) => parts.push(`${pair.sourceIp}:${pair.sourcePort}`))
    }
  }
  return parts.length === 0 ? '-' : parts.join(', ')
}

/** 소속 해제 시 함께 삭제될 간선 개수(FR-034 다이얼로그 문구) */
export function countEdgesTouching(
  snapshot: VirtualServerGroupSnapshot,
  groupId: string,
  virtualServerIds: string[],
): number {
  const ids = new Set(virtualServerIds)
  return selectGroupEdges(snapshot, groupId).filter(
    (edge) => ids.has(edge.sourceId) || ids.has(edge.targetId),
  ).length
}

/** 배포영역 distinct 정렬 — 폼 Select 옵션 */
export function selectDeploymentZones(snapshot: VirtualServerGroupSnapshot): string[] {
  const zones = new Set<string>()
  snapshot.virtualServers.forEach((server) => zones.add(server.deploymentZone))
  snapshot.groups.forEach((group) => zones.add(group.deploymentZone))
  return [...zones].sort()
}
