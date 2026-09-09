import type { NetworkMapEdge } from '../types/virtualServerGroup'

/**
 * query 데이터 → 파생 값 순수 함수 (Phase 2: 스냅샷 입력에서 서버 응답 입력으로 개정, VSG-API-UI-DIFF-015).
 * selectCandidates·selectConnectionText·selectDeploymentZones·selectMembers·selectNodes는 서버 응답이
 * 대체하므로 제거했다(DIFF-005·006·008).
 */

/** 소속 해제 시 함께 사라질 UI 간선 개수(FR-034 다이얼로그 문구) — network-map 캐시 입력 */
export function countEdgesTouching(edges: NetworkMapEdge[], serverIds: string[]): number {
  const ids = new Set(serverIds)
  return edges.filter((edge) => ids.has(edge.sourceId) || ids.has(edge.targetId)).length
}
