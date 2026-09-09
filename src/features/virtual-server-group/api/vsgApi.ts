import { apiClient } from '../../../shared/api'

/**
 * 가상서버 그룹 API DTO + fetch/mutate (specs/022-virtual-server-group/contracts/api-contract.md).
 * Swagger 태그 `토폴로지 > 가상서버 그룹` 12 endpoint 중 11개 + `/topology/deploy-zones`.
 * Swagger에 required·nullable·enum·오류 스키마가 없어 전 필드 optional — 필수성은 mapper가 판정한다.
 * 인증·envelope 언래핑·401/403 갱신은 023 공통 apiClient가 담당한다.
 *
 * VSG-API-UI-DIFF-024: 가상서버 자체 삭제 API(`/api/v1/vms/*`, 태그 `VM 관리`)는 이 feature에서 호출하지 않는다.
 *   그룹 삭제·소속 해제는 아래 vm-groups endpoint만 사용한다.
 * VSG-API-UI-DIFF-012: `GET /vm-groups/{id}/histories`(행위 이력)는 탭 디자인 미확정으로 연결하지 않는다.
 */

const BASE = '/api/v1/vm-groups'

export interface GroupSummaryResponse {
  id?: number
  deployZone?: string
  name?: string
  description?: string
  enabled?: boolean
  createdBy?: string
  createdAt?: string
  memberCount?: number
  connectionCount?: number
}

export interface GroupRequest {
  deployZone?: string
  name?: string
  description?: string
  enabled?: boolean
}

export interface GroupServerResponse {
  memberId?: number
  serverId?: string
  deployZone?: string
  vmName?: string
  host?: string
  ip?: string
  connections?: string[]
  status?: string
}

export interface CandidateServerResponse {
  serverId?: string
  deployZone?: string
  vmName?: string
  ip?: string
  status?: string
}

export interface AddServersRequest {
  serverIds?: string[]
}

export interface NetworkNodeResponse {
  serverId?: string
  vmName?: string
  ip?: string
  status?: string
}

export interface NetworkEdgeResponse {
  id?: number
  sourceServerId?: string
  sourceEndpoint?: string
  targetServerId?: string
  targetEndpoint?: string
}

export interface NetworkMapResponse {
  groupId?: number
  nodes?: NetworkNodeResponse[]
  edges?: NetworkEdgeResponse[]
}

export interface EdgeRequestBody {
  sourceServerId?: string
  sourceEndpoint?: string
  targetServerId?: string
  targetEndpoint?: string
}

export interface NetworkMapRequest {
  edges?: EdgeRequestBody[]
}

export interface DeployZoneResponse {
  name?: string
  provider?: string
  configured?: boolean
}

// ── 그룹 ──────────────────────────────────────────────────────────
export function fetchGroups(signal?: AbortSignal) {
  return apiClient.get<GroupSummaryResponse[]>(BASE, { signal })
}

export function fetchGroup(groupId: string, signal?: AbortSignal) {
  return apiClient.get<GroupSummaryResponse>(`${BASE}/${encodeURIComponent(groupId)}`, { signal })
}

export function createGroup(body: GroupRequest) {
  return apiClient.post<GroupSummaryResponse>(BASE, { body })
}

/** 전체 교체 — GroupRequest 4필드를 항상 모두 보낸다 */
export function updateGroup(groupId: string, body: GroupRequest) {
  return apiClient.put<GroupSummaryResponse>(`${BASE}/${encodeURIComponent(groupId)}`, { body })
}

export function deleteGroup(groupId: string) {
  return apiClient.delete<unknown>(`${BASE}/${encodeURIComponent(groupId)}`)
}

// ── 소속·후보 ─────────────────────────────────────────────────────
export function fetchGroupServers(groupId: string, signal?: AbortSignal) {
  return apiClient.get<GroupServerResponse[]>(`${BASE}/${encodeURIComponent(groupId)}/servers`, { signal })
}

export function addGroupServers(groupId: string, body: AddServersRequest) {
  return apiClient.post<unknown>(`${BASE}/${encodeURIComponent(groupId)}/servers`, { body })
}

/** 단건 제거 — bulk API 없음(VSG-API-UI-DIFF-025). 소속 해제이며 가상서버 삭제가 아니다 */
export function removeGroupServer(groupId: string, memberId: string) {
  return apiClient.delete<unknown>(
    `${BASE}/${encodeURIComponent(groupId)}/servers/${encodeURIComponent(memberId)}`,
  )
}

export function fetchCandidates(groupId: string, signal?: AbortSignal) {
  return apiClient.get<CandidateServerResponse[]>(`${BASE}/${encodeURIComponent(groupId)}/candidates`, {
    signal,
  })
}

// ── 네트워크 맵 ───────────────────────────────────────────────────
export function fetchNetworkMap(groupId: string, signal?: AbortSignal) {
  return apiClient.get<NetworkMapResponse>(`${BASE}/${encodeURIComponent(groupId)}/network-map`, { signal })
}

/** "연결 전체 교체" — edges만 전송, 노드 좌표·스타일은 API에 없다(VSG-API-UI-DIFF-008·009) */
export function saveNetworkMap(groupId: string, body: NetworkMapRequest) {
  return apiClient.put<NetworkMapResponse>(`${BASE}/${encodeURIComponent(groupId)}/network-map`, { body })
}

// ── 배포영역 ──────────────────────────────────────────────────────
export function fetchDeployZones(signal?: AbortSignal) {
  return apiClient.get<DeployZoneResponse[]>('/api/v1/topology/deploy-zones', { signal })
}
