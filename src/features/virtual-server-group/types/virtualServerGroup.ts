/**
 * 화면 표시용 도메인 모델 (specs/022-virtual-server-group/data-model.md §7, Phase 2).
 * API DTO(api/vsgApi.ts)와 분리되며 mapper(api/vsgMapper.ts)가 이 형태로 확정한다.
 *
 * VSG-API-UI-DIFF-001: 식별자는 서버 발급 값 — 그룹 `id`(int64 → 문자열), 가상서버 `serverId`(UUID),
 *   소속 해제 `memberId`. Phase 1의 `vsg-###`/`vs-###` 결정적 ID는 폐기.
 */

export interface VirtualServerGroup {
  id: string
  deploymentZone: string
  name: string
  /** 빈 문자열 허용. 표시 시 '-' */
  description: string
  enabled: boolean
  createdBy: string
  /** 'YYYY-MM-DD HH:mm:ss' (서버 date-time을 로컬 포맷) */
  createdAt: string
  /** 서버 memberCount — 배포영역 변경 제한 판정(FR-025). 부재 시 undefined(추측 금지) */
  memberCount: number | undefined
}

/**
 * VSG-API-UI-DIFF-016: 서버 status는 자유 문자열. ACTIVE/SHUTOFF만 매핑하고 나머지는 unknown+원문.
 * 미지 값을 켜짐으로 취급하지 않는다.
 */
export type VirtualServerStatusKind = 'powered-on' | 'powered-off' | 'unknown'
export interface VirtualServerStatus {
  kind: VirtualServerStatusKind
  raw: string
}

/** 그룹 소속 가상서버 (GET /servers). VSG-API-UI-DIFF-005: 생성 일시 없음, ip 단일, connections 서버 계산 */
export interface GroupMember {
  memberId: string
  serverId: string
  deploymentZone: string
  name: string
  host: string
  ip: string
  /** 서버가 계산한 연결 표시 문자열 목록(형식 서버 정의) */
  connections: string[]
  status: VirtualServerStatus
}

/** 추가 후보 (GET /candidates). VSG-API-UI-DIFF-006: 필터는 서버 수행 */
export interface CandidateServer {
  serverId: string
  deploymentZone: string
  name: string
  ip: string
  status: VirtualServerStatus
}

/** 배포영역 옵션 (GET /topology/deploy-zones). VSG-API-UI-DIFF-004 */
export interface DeployZoneOption {
  name: string
  provider: string
  configured: boolean
}

/**
 * 맵 노드. VSG-API-UI-DIFF-008: 좌표는 API에 없어 클라이언트가 결정적 자동 배치로 매 조회 시 계산(비저장).
 * `virtualServerId` = 서버 `serverId` (캔버스 호환을 위해 필드명 유지).
 */
export interface NetworkMapNode {
  virtualServerId: string
  name: string
  ip: string
  status: VirtualServerStatus
  position: { x: number; y: number }
}

export type EdgeLineType = 'solid' | 'dashed' | 'dotted'
export type EdgeShape = 'straight' | 'curved' | 'orthogonal'
export type EdgeArrow = 'forward' | 'backward' | 'both' | 'none'

/** VSG-API-UI-DIFF-009: 스타일은 API 미지원 — 표시 전용(DEFAULT_EDGE_STYLE), 저장되지 않는다 */
export interface EdgeStyle {
  color: string
  width: number
  lineType: EdgeLineType
  shape: EdgeShape
  arrow: EdgeArrow
}

/**
 * 연결 행 = API 간선 1건. VSG-API-UI-DIFF-011: `"{ip}:{port}"` 직렬화.
 * 파싱 실패 시 `raw`에 원문을 보존하고(읽기 전용) 저장 시 그대로 전송한다.
 */
export interface ConnectionEndpointPair {
  /** 서버 NetworkEdge.id — 새 행은 undefined */
  apiEdgeId?: string
  sourceIp: string
  /** 1~65535 */
  sourcePort: number
  targetIp: string
  targetPort: number
  raw?: { source: string; target: string }
}

/** UI 간선 = 같은 (sourceId, targetId)의 API 간선 묶음. id = `${sourceId}->${targetId}` (VSG-API-UI-DIFF-019) */
export interface NetworkMapEdge {
  id: string
  sourceId: string
  targetId: string
  style: EdgeStyle
  /** 1개 이상 */
  endpoints: ConnectionEndpointPair[]
}

export interface NetworkMapState {
  nodes: NetworkMapNode[]
  edges: NetworkMapEdge[]
}

/** 그룹 생성·편집 입력 — GroupRequest 4필드와 1:1(전체 교체 시 유실 없음) */
export interface GroupInput {
  deploymentZone: string
  name: string
  enabled: boolean
  description: string
}
