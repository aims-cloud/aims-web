import { apiClient } from '../../../shared/api'

/**
 * 네트워크 구역 API (specs/005-network-zone/contracts/api-contract.md, 2026-09-09 오후 Swagger 갱신본 기준).
 *
 * NETWORK-ZONE-API-UI-DIFF-001: Phase 1 fixture ↔ 태그 `네트워크 > 네트워크 구역` (ZoneSummary 스키마 확정)
 *   → 실측·스키마 키를 DTO로 두고 mapper에서 필수 구조만 검증한다. 인증·토큰은 공통 apiClient가 주입한다.
 * NETWORK-ZONE-API-UI-DIFF-002: 생성 POST / 편집 PUT(ZoneRequest{name,description}, required 미기재) / 삭제 DELETE — 갱신본에서 확인되어 연동.
 * NETWORK-ZONE-API-UI-DIFF-020: 인터페이스 저장(PUT /interfaces 전체 교체)·후보(interface-candidates)는 계약은 있으나
 *   Figma 디자인이 없어 호출 함수를 두지 않는다(추측 UI 금지).
 * NETWORK-ZONE-API-UI-DIFF-004: 행위 이력(GET /histories, HistoryRow)은 사용자 지시로 임시 표에 연동한다.
 * 유사 자원 혼동 금지(FR-033): /topology/deploy-zones(배포영역)·/network/vpcs*(Tumblebug VPC)·/ips/subnets(IP 관리)는 사용하지 않는다.
 */
const BASE = '/api/v1/network/zones'

/** ZoneSummary — 목록 항목 = 상세 = 생성/편집 응답 (전 필드 optional, required 미기재) */
export interface ZoneResponse {
  id?: number
  name?: string
  description?: string | null
  createdBy?: string
  updatedBy?: string
  createdAt?: string
  updatedAt?: string
  subnetCount?: number
  interfaceCount?: number
}

/** ZoneRequest — 생성·편집 공용(편집은 PUT 전체 교체, 두 필드가 전부라 유실 없음) */
export interface ZoneRequest {
  name: string
  description: string
}

/** ZoneInterface */
export interface InterfaceResponse {
  id?: number
  deployZone?: string
  networkName?: string
  openstackNetworkId?: string
  datacenter?: string | null
}

/** HistoryRow (전 필드 optional, enum 미기재) */
export interface HistoryResponse {
  id?: number
  performedBy?: string
  clientIp?: string
  target?: string
  action?: string
  result?: string
  detail?: string
  startedAt?: string
  completedAt?: string
}

export function fetchZoneHistories(zoneId: string, signal?: AbortSignal) {
  return apiClient.get<HistoryResponse[]>(`${BASE}/${encodeURIComponent(zoneId)}/histories`, { signal })
}

export function fetchZones(signal?: AbortSignal) {
  return apiClient.get<ZoneResponse[]>(BASE, { signal })
}

export function fetchZone(zoneId: string, signal?: AbortSignal) {
  return apiClient.get<ZoneResponse>(`${BASE}/${encodeURIComponent(zoneId)}`, { signal })
}

export function createZone(body: ZoneRequest) {
  return apiClient.post<ZoneResponse>(BASE, { body })
}

export function updateZone(zoneId: string, body: ZoneRequest) {
  return apiClient.put<ZoneResponse>(`${BASE}/${encodeURIComponent(zoneId)}`, { body })
}

/** NETWORK-ZONE-API-UI-DIFF-003: 구역만 삭제한다. 하위 서브넷·인터페이스를 프런트가 연쇄 삭제하지 않는다(거부 시 서버 message 안내) */
export function deleteZone(zoneId: string) {
  return apiClient.delete<unknown>(`${BASE}/${encodeURIComponent(zoneId)}`)
}

// NETWORK-ZONE-API-UI-DIFF-009: 탭 디자인 미정 ↔ interfaces GET 200 → 임시 4컬럼 표에 사용(Clarify 2026-09-09 Q2=B)
export function fetchZoneInterfaces(zoneId: string, signal?: AbortSignal) {
  return apiClient.get<InterfaceResponse[]>(`${BASE}/${encodeURIComponent(zoneId)}/interfaces`, { signal })
}
