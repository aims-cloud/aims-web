/**
 * 화면 표시용 도메인 모델 (specs/022-virtual-server-group/data-model.md).
 * 실제 API 계약이 아니다 — 백엔드 연동 시 별도 API 타입과 매핑 계층을 정의한다.
 */

export interface VirtualServerGroup {
  id: string
  deploymentZone: string
  name: string
  /** 빈 문자열 허용. 표시 시 '-' */
  description: string
  enabled: boolean
  createdBy: string
  /** 'YYYY-MM-DD HH:mm:ss' */
  createdAt: string
}

export type VirtualServerStatus = 'powered-on' | 'powered-off'

/** 그룹과 독립적으로 존재한다. 그룹 삭제·소속 해제로 변하지 않는다(SC-006). */
export interface VirtualServer {
  id: string
  deploymentZone: string
  host: string
  name: string
  /** 1개 이상 */
  ipAddresses: string[]
  status: VirtualServerStatus
  createdAt: string
}

/** 다대다 소속. (groupId, virtualServerId) 쌍은 고유하다. */
export interface GroupMembership {
  groupId: string
  virtualServerId: string
}

/** 맵 노드 좌표. 노드 존재 여부는 GroupMembership에서 파생한다. */
export interface NetworkMapNode {
  groupId: string
  /** 노드 id로 사용 — 그룹 안에서 고유 */
  virtualServerId: string
  position: { x: number; y: number }
}

export type EdgeLineType = 'solid' | 'dashed' | 'dotted'
export type EdgeShape = 'straight' | 'curved' | 'orthogonal'
export type EdgeArrow = 'forward' | 'backward' | 'both' | 'none'

export interface EdgeStyle {
  /** '#RRGGBB' 대문자 */
  color: string
  /** 정수 ≥ 1 */
  width: number
  lineType: EdgeLineType
  shape: EdgeShape
  arrow: EdgeArrow
}

/** 연결 행 — 한 간선 안에서 4-tuple 중복 불가 */
export interface ConnectionEndpointPair {
  sourceIp: string
  /** 1~65535 */
  sourcePort: number
  targetIp: string
  targetPort: number
}

/** (sourceId, targetId) 방향 쌍은 그룹 안에서 고유. sourceId !== targetId (FR-045). */
export interface NetworkMapEdge {
  id: string
  groupId: string
  sourceId: string
  targetId: string
  style: EdgeStyle
  /** 1개 이상 */
  endpoints: ConnectionEndpointPair[]
}

/** 그룹 생성·편집 입력 */
export interface GroupInput {
  deploymentZone: string
  name: string
  enabled: boolean
  description: string
}

/** 맵 저장 입력 — 그룹의 좌표·간선 전체를 교체한다 */
export interface NetworkMapInput {
  nodes: NetworkMapNode[]
  edges: NetworkMapEdge[]
}
