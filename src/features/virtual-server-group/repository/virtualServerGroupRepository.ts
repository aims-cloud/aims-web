import type {
  GroupInput,
  GroupMembership,
  NetworkMapEdge,
  NetworkMapInput,
  NetworkMapNode,
  VirtualServer,
  VirtualServerGroup,
} from '../types/virtualServerGroup'

/** repository가 소유하는 저장 데이터 전체. 변경 시 새 객체로 교체된다(useSyncExternalStore). */
export interface VirtualServerGroupSnapshot {
  groups: VirtualServerGroup[]
  /** 읽기 전용 — 이 feature는 가상서버 자체를 변경하지 않는다(FR-007) */
  virtualServers: VirtualServer[]
  memberships: GroupMembership[]
  nodePositions: NetworkMapNode[]
  edges: NetworkMapEdge[]
}

/**
 * 가상서버 그룹 데이터 경계 (specs/022 contracts/virtual-server-group-repository.md).
 * 컴포넌트는 이 인터페이스만 알고, 구현(fixture/API)은 page에서 1줄로 주입한다.
 */
export interface VirtualServerGroupRepository {
  getSnapshot(): VirtualServerGroupSnapshot
  subscribe(listener: () => void): () => void

  createGroup(input: GroupInput): VirtualServerGroup
  updateGroup(id: string, input: GroupInput): VirtualServerGroup | undefined
  /** 그룹·소속·좌표·간선을 제거한다. 가상서버는 남는다. */
  removeGroup(id: string): void

  /** 이미 소속인 id는 무시한다. */
  addMembers(groupId: string, virtualServerIds: string[]): void
  /** 소속·좌표와 해당 노드에 연결된 간선을 제거한다. */
  removeMembers(groupId: string, virtualServerIds: string[]): void

  /** 그룹의 좌표·간선을 입력으로 교체한다. */
  saveNetworkMap(groupId: string, input: NetworkMapInput): void
}
