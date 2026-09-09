import { parseEndpoint, serializeEndpoint } from '../model/edgeForm'
import { autoLayoutNodes } from '../model/networkMapGeometry'
import { DEFAULT_EDGE_STYLE, formatDateTime } from '../model/virtualServerGroupPresentation'
import type {
  CandidateServer,
  ConnectionEndpointPair,
  DeployZoneOption,
  GroupInput,
  GroupMember,
  NetworkMapEdge,
  NetworkMapNode,
  NetworkMapState,
  VirtualServerGroup,
  VirtualServerStatus,
} from '../types/virtualServerGroup'
import type {
  CandidateServerResponse,
  DeployZoneResponse,
  EdgeRequestBody,
  GroupRequest,
  GroupServerResponse,
  GroupSummaryResponse,
  NetworkEdgeResponse,
  NetworkMapResponse,
  NetworkNodeResponse,
} from './vsgApi'

/**
 * DTO → 도메인 mapper (specs/022-virtual-server-group/data-model.md §6~§8).
 * 필수 구조(식별자·배열)만 검증하고 선택 필드는 '' / undefined로 통과시킨다. 0·false·빈 배열은 값이다.
 * 계약 불일치는 MappingError로 노출하고 빈 데이터로 숨기지 않는다(FR-067).
 * 메시지에는 필드 경로와 이유만 담는다(값 미포함).
 */
export class MappingError extends Error {
  readonly field: string
  constructor(field: string, reason: string) {
    super(`가상서버 그룹 응답의 ${field} 필드를 해석할 수 없습니다 (${reason}).`)
    this.name = 'MappingError'
    this.field = field
  }
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value === '') throw new MappingError(field, '문자열 아님')
  return value
}

function stringOrEmpty(value: unknown, field: string): string {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw new MappingError(field, '문자열 아님')
  return value
}

function requireId(value: unknown, field: string): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new MappingError(field, '정수 아님')
  return String(value)
}

function optionalNumber(value: unknown, field: string): number | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'number' || Number.isNaN(value)) throw new MappingError(field, '숫자 아님')
  return value
}

function requireBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') throw new MappingError(field, 'boolean 아님')
  return value
}

function requireArray<T>(value: unknown, field: string): T[] {
  if (!Array.isArray(value)) throw new MappingError(field, '배열 아님')
  return value as T[]
}

function requireObject<T extends object>(value: unknown, field: string): T {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new MappingError(field, '객체 아님')
  return value as T
}

/** VSG-API-UI-DIFF-003: date-time → 'YYYY-MM-DD HH:mm:ss'(D-10 포맷). 파싱 불가면 원문 */
function formatServerDateTime(value: string): string {
  if (value === '') return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : formatDateTime(date)
}

/**
 * VSG-API-UI-DIFF-016: ACTIVE→powered-on, SHUTOFF→powered-off, 그 외 unknown(원문 병기).
 * 기본값을 powered-on으로 두지 않는다.
 */
export function toVmStatus(raw: string | undefined): VirtualServerStatus {
  const value = raw ?? ''
  switch (value.toUpperCase()) {
    case 'ACTIVE':
      return { kind: 'powered-on', raw: value }
    case 'SHUTOFF':
      return { kind: 'powered-off', raw: value }
    default:
      return { kind: 'unknown', raw: value }
  }
}

// ── 그룹 ──────────────────────────────────────────────────────────
export function mapGroup(raw: GroupSummaryResponse | undefined, field = 'group'): VirtualServerGroup {
  const g = requireObject<GroupSummaryResponse>(raw, field)
  return {
    // VSG-API-UI-DIFF-001: int64 id → 문자열(라우트·query key)
    id: requireId(g.id, `${field}.id`),
    // VSG-API-UI-DIFF-003: deployZone → deploymentZone
    deploymentZone: requireString(g.deployZone, `${field}.deployZone`),
    name: requireString(g.name, `${field}.name`),
    description: stringOrEmpty(g.description, `${field}.description`),
    enabled: g.enabled === undefined ? false : requireBoolean(g.enabled, `${field}.enabled`),
    createdBy: stringOrEmpty(g.createdBy, `${field}.createdBy`),
    createdAt: formatServerDateTime(stringOrEmpty(g.createdAt, `${field}.createdAt`)),
    memberCount: optionalNumber(g.memberCount, `${field}.memberCount`),
  }
}

export function mapGroups(raw: GroupSummaryResponse[] | undefined): VirtualServerGroup[] {
  return requireArray<GroupSummaryResponse>(raw, 'groups').map((g, i) => mapGroup(g, `groups[${i}]`))
}

/** GroupRequest 4필드 전체 — 전체 교체(PUT)에서 부분 전송 유실 방지 */
export function toGroupRequest(input: GroupInput): GroupRequest {
  return {
    deployZone: input.deploymentZone,
    name: input.name,
    description: input.description,
    enabled: input.enabled,
  }
}

// ── 소속·후보 ─────────────────────────────────────────────────────
// VSG-API-UI-DIFF-005: GroupServer{memberId,serverId,deployZone,vmName,host,ip,connections,status} — 생성 일시 없음
export function mapMembers(raw: GroupServerResponse[] | undefined): GroupMember[] {
  return requireArray<GroupServerResponse>(raw, 'servers').map((m, i) => {
    const field = `servers[${i}]`
    const connections = m.connections === undefined ? [] : requireArray<unknown>(m.connections, `${field}.connections`)
    return {
      memberId: requireId(m.memberId, `${field}.memberId`),
      serverId: requireString(m.serverId, `${field}.serverId`),
      deploymentZone: stringOrEmpty(m.deployZone, `${field}.deployZone`),
      name: stringOrEmpty(m.vmName, `${field}.vmName`),
      host: stringOrEmpty(m.host, `${field}.host`),
      ip: stringOrEmpty(m.ip, `${field}.ip`),
      connections: connections.map((c, j) => stringOrEmpty(c, `${field}.connections[${j}]`)),
      status: toVmStatus(stringOrEmpty(m.status, `${field}.status`)),
    }
  })
}

// VSG-API-UI-DIFF-006: 후보 필터(배포영역·소속)는 서버 수행 — 클라이언트 재필터 없음
export function mapCandidates(raw: CandidateServerResponse[] | undefined): CandidateServer[] {
  return requireArray<CandidateServerResponse>(raw, 'candidates').map((c, i) => {
    const field = `candidates[${i}]`
    return {
      serverId: requireString(c.serverId, `${field}.serverId`),
      deploymentZone: stringOrEmpty(c.deployZone, `${field}.deployZone`),
      name: stringOrEmpty(c.vmName, `${field}.vmName`),
      ip: stringOrEmpty(c.ip, `${field}.ip`),
      status: toVmStatus(stringOrEmpty(c.status, `${field}.status`)),
    }
  })
}

// VSG-API-UI-DIFF-004: DeployZone{name,provider,configured} — 옵션 값 name, configured=false는 "(미설정)"
export function mapDeployZones(raw: DeployZoneResponse[] | undefined): DeployZoneOption[] {
  return requireArray<DeployZoneResponse>(raw, 'deploy-zones').map((z, i) => ({
    name: requireString(z.name, `deploy-zones[${i}].name`),
    provider: stringOrEmpty(z.provider, `deploy-zones[${i}].provider`),
    configured: requireBoolean(z.configured, `deploy-zones[${i}].configured`),
  }))
}

// ── 네트워크 맵 ───────────────────────────────────────────────────
export function edgeId(sourceId: string, targetId: string): string {
  return `${sourceId}->${targetId}`
}

/**
 * VSG-API-UI-DIFF-011: 같은 (sourceServerId, targetServerId)의 API 간선을 UI 간선 1개로 그룹핑하고
 * 각 API 간선을 연결 행 1개로 둔다. endpoint 문자열은 "{ip}:{port}"로 파싱, 실패 시 raw 보존.
 * VSG-API-UI-DIFF-010: 노드에 없는 serverId를 참조하는 간선은 제외(해제 cascade 미확정 방어).
 */
// VSG-API-UI-DIFF-030: endpoint 4-tuple까지 동일한 서버 중복 간선도 행으로 모두 보존(apiEdgeId 구분)
export function groupApiEdges(raw: NetworkEdgeResponse[], nodeIds: Set<string>, field: string): NetworkMapEdge[] {
  const byKey = new Map<string, NetworkMapEdge>()
  raw.forEach((e, i) => {
    const f = `${field}[${i}]`
    const sourceId = requireString(e.sourceServerId, `${f}.sourceServerId`)
    const targetId = requireString(e.targetServerId, `${f}.targetServerId`)
    if (!nodeIds.has(sourceId) || !nodeIds.has(targetId)) return
    const sourceText = stringOrEmpty(e.sourceEndpoint, `${f}.sourceEndpoint`)
    const targetText = stringOrEmpty(e.targetEndpoint, `${f}.targetEndpoint`)
    const source = parseEndpoint(sourceText)
    const target = parseEndpoint(targetText)
    const pair: ConnectionEndpointPair =
      source !== null && target !== null
        ? {
            apiEdgeId: e.id === undefined ? undefined : requireId(e.id, `${f}.id`),
            sourceIp: source.ip,
            sourcePort: source.port,
            targetIp: target.ip,
            targetPort: target.port,
          }
        : {
            apiEdgeId: e.id === undefined ? undefined : requireId(e.id, `${f}.id`),
            sourceIp: '',
            sourcePort: 0,
            targetIp: '',
            targetPort: 0,
            raw: { source: sourceText, target: targetText },
          }
    const key = edgeId(sourceId, targetId)
    const existing = byKey.get(key)
    if (existing === undefined) {
      byKey.set(key, { id: key, sourceId, targetId, style: { ...DEFAULT_EDGE_STYLE }, endpoints: [pair] })
    } else {
      existing.endpoints.push(pair)
    }
  })
  return [...byKey.values()]
}

export function mapNetworkMap(raw: NetworkMapResponse | undefined): NetworkMapState {
  const m = requireObject<NetworkMapResponse>(raw, 'network-map')
  const nodesRaw = requireArray<NetworkNodeResponse>(m.nodes, 'network-map.nodes')
  // VSG-API-UI-DIFF-008: 좌표 없음 → serverId 정렬 후 결정적 자동 배치(비저장)
  const sorted = nodesRaw
    .map((n, i) => ({
      virtualServerId: requireString(n.serverId, `network-map.nodes[${i}].serverId`),
      name: stringOrEmpty(n.vmName, `network-map.nodes[${i}].vmName`),
      ip: stringOrEmpty(n.ip, `network-map.nodes[${i}].ip`),
      status: toVmStatus(stringOrEmpty(n.status, `network-map.nodes[${i}].status`)),
    }))
    .sort((a, b) => a.virtualServerId.localeCompare(b.virtualServerId))
  const positions = autoLayoutNodes(sorted.length)
  const nodes: NetworkMapNode[] = sorted.map((n, i) => ({ ...n, position: positions[i] }))
  const nodeIds = new Set(nodes.map((n) => n.virtualServerId))
  const edges = groupApiEdges(requireArray<NetworkEdgeResponse>(m.edges, 'network-map.edges'), nodeIds, 'network-map.edges')
  return { nodes, edges }
}

/** UI 간선 행 N → EdgeRequest N. raw 행은 원문 그대로 전송(유실 방지). VSG-API-UI-DIFF-029 */
export function toEdgeRequests(edges: NetworkMapEdge[]): EdgeRequestBody[] {
  const out: EdgeRequestBody[] = []
  for (const edge of edges) {
    for (const pair of edge.endpoints) {
      out.push({
        sourceServerId: edge.sourceId,
        targetServerId: edge.targetId,
        sourceEndpoint: pair.raw?.source ?? serializeEndpoint(pair.sourceIp, pair.sourcePort),
        targetEndpoint: pair.raw?.target ?? serializeEndpoint(pair.targetIp, pair.targetPort),
      })
    }
  }
  return out
}
