import { useCallback, useState } from 'react'
import type { NetworkMapEdge, NetworkMapState } from '../types/virtualServerGroup'

export type { NetworkMapState }

function clone(saved: NetworkMapState): NetworkMapState {
  return {
    nodes: saved.nodes.map((node) => ({ ...node, position: { ...node.position } })),
    edges: saved.edges.map((edge) => ({
      ...edge,
      style: { ...edge.style },
      endpoints: edge.endpoints.map((pair) => ({ ...pair, raw: pair.raw === undefined ? undefined : { ...pair.raw } })),
    })),
  }
}

/**
 * 맵 편집 draft (ui-contract §7). 저장된 상태와 분리되어 간선 삭제·추가·수정을 누적한다.
 * - saved(= network-map query 데이터) 참조가 바뀌면 dirty가 아닐 때만 재동기화한다.
 *   VSG-API-UI-DIFF-013: dirty 상태에서는 refetch 결과가 미저장 draft를 덮어쓰지 않는다.
 *   그룹 전환은 페이지가 key={groupId}로 재마운트해 draft를 초기화한다(T064).
 * - dirty 상태의 draft는 사용자 작업 보호를 위해 유지한다(이탈은 useBlocker가 막는다).
 */
export function useNetworkMapDraft(saved: NetworkMapState) {
  const [draft, setDraft] = useState<NetworkMapState>(() => clone(saved))
  const [dirty, setDirty] = useState(false)
  const [syncedSaved, setSyncedSaved] = useState(saved)

  // saved 참조가 바뀌면 dirty가 아닐 때만 draft를 재동기화한다 — 렌더 중 상태 조정 패턴.
  if (saved !== syncedSaved) {
    setSyncedSaved(saved)
    if (!dirty) setDraft(clone(saved))
  }

  const removeEdge = useCallback((edgeId: string) => {
    setDraft((prev) => ({ ...prev, edges: prev.edges.filter((edge) => edge.id !== edgeId) }))
    setDirty(true)
  }, [])

  const upsertEdge = useCallback((edge: NetworkMapEdge) => {
    setDraft((prev) => {
      const exists = prev.edges.some((item) => item.id === edge.id)
      return {
        ...prev,
        edges: exists ? prev.edges.map((item) => (item.id === edge.id ? edge : item)) : [...prev.edges, edge],
      }
    })
    setDirty(true)
  }, [])

  /** 취소 — 마지막 저장 상태로 복원 */
  const reset = useCallback(() => {
    setDraft(clone(saved))
    setDirty(false)
  }, [saved])

  /** 저장 완료 후 호출 — draft는 그대로, dirty만 해제 */
  const markSaved = useCallback(() => {
    setDirty(false)
  }, [])

  return { draft, dirty, removeEdge, upsertEdge, reset, markSaved }
}
