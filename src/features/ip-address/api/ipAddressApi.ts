import { apiClient, type QueryParams } from '../../../shared/api'
import type { HistoryResponse } from '../../../shared/api/historyMapper'
import type { IpListParams } from '../types/ipAddress'

/**
 * IP 주소 API (태그 `네트워크 > IP 주소`, specs/007-ip-address/contracts/api-contract.md). IP 도메인은 features/ip-address(007)가 소유한다.
 *
 * IP-ADDRESS-API-UI-DIFF-001: Phase 1 fixture ↔ list_5/get_5/reserve/update_5/delete_5/histories_2 → 실서버 조회·변경. fixture fallback 없음.
 * IP-ADDRESS-API-UI-DIFF-005: `list_5` description "조회 시 OpenStack 할당 IP를 동기화"(전체) → 호출부는 자동 재조회를 두지 않는다.
 *   구역·서브넷·상태 필터와 검색(searchField+keyword)은 서버 파라미터로 보낸다. 정렬·페이지 파라미터는 없다(전체 배열).
 * IP-ADDRESS-API-UI-DIFF-020: `/api/v1/ips*`(IP 관리 `IpAllocation`·allocateIp·releaseIp), `/topology/ports/{id}`(포트),
 *   2026-09-08 이전 스냅샷의 `/network/ips*`(제거된 구 endpoint)는 다른 자원 — 사용 금지. 삭제·편집을 그 endpoint로 대체하지 않는다.
 * SUBNET-API-UI-DIFF-014: 서브넷 상세·하단 패널 IP 탭 ↔ `GET /network/ip-addresses/by-subnet/{subnetId}`(listBySubnet,
 *   "서브넷의 IP 목록 (하위 탭)", "해당 서브넷만 동기화 후 반환") → 006 화면은 이 endpoint만 사용.
 */
const BASE = '/api/v1/network/ip-addresses'

/** IpRow (전 필드 optional, status enum은 description "RESERVED|ALLOCATED"만) */
export interface IpRowResponse {
  id?: number
  zoneId?: number
  zoneName?: string
  subnetId?: number
  cidr?: string
  ipAddress?: string
  status?: string
  resourceType?: string | null
  resourceId?: string | null
  resourceName?: string | null
  alias?: string | null
  portGroup?: string | null
  macAddress?: string | null
  description?: string | null
  createdBy?: string
  updatedBy?: string
  createdAt?: string
  updatedAt?: string
}

/**
 * ReserveIpRequest — 예약 생성(단일·범위 공용). required 미기재.
 * IP-ADDRESS-API-UI-DIFF-009·010: description "단일 또는 범위(ipStart~ipEnd) 예약. 예약 상태로 관리되며 자원에 즉시 할당되지 않음".
 *   단일은 `ipEnd` 생략(잠정 — api-ui-differences §E), 범위는 둘 다. `zoneId`는 계약에 없다(서브넷이 구역을 결정).
 *   응답 `ApiResponseInteger.data`의 의미(건수 vs id)는 미기재 → 해석하지 않는다.
 */
export interface ReserveIpRequest {
  subnetId: number
  ipStart: string
  ipEnd?: string
  description: string
}

/** IP-ADDRESS-API-UI-DIFF-011: `update_5` "IP 주소 편집 (설명)" — 설명만 받는다(부분 갱신, 전체 교체 아님) */
export interface UpdateIpRequest {
  description: string
}

function toQueryParams(params: IpListParams): QueryParams {
  const query: QueryParams = {}
  if (params.zoneId !== undefined) query.zoneId = params.zoneId
  if (params.subnetId !== undefined) query.subnetId = params.subnetId
  if (params.status !== undefined) query.status = params.status
  if (params.searchField !== undefined && params.keyword !== undefined) {
    query.searchField = params.searchField
    query.keyword = params.keyword
  }
  return query
}

/** IP-ADDRESS-API-UI-DIFF-005·006: 목록 — 서버 필터·검색 파라미터(값 있는 키만) */
export function fetchIps(params: IpListParams, signal?: AbortSignal) {
  return apiClient.get<IpRowResponse[]>(BASE, { params: toQueryParams(params), signal })
}

/** IP-ADDRESS-API-UI-DIFF-015: 상세 단건(get_5) */
export function fetchIp(ipId: string, signal?: AbortSignal) {
  return apiClient.get<IpRowResponse>(`${BASE}/${encodeURIComponent(ipId)}`, { signal })
}

export function fetchIpsBySubnet(subnetId: string, signal?: AbortSignal) {
  return apiClient.get<IpRowResponse[]>(`${BASE}/by-subnet/${encodeURIComponent(subnetId)}`, { signal })
}

/** IP-ADDRESS-API-UI-DIFF-009: 예약 생성(reserve). 응답 정수는 해석하지 않는다 */
export function reserveIp(body: ReserveIpRequest) {
  return apiClient.post<number>(BASE, { body })
}

/** IP-ADDRESS-API-UI-DIFF-011: 설명 편집(update_5) */
export function updateIp(ipId: string, body: UpdateIpRequest) {
  return apiClient.put<IpRowResponse>(`${BASE}/${encodeURIComponent(ipId)}`, { body })
}

/**
 * IP-ADDRESS-API-UI-DIFF-012: 단건 삭제(delete_5)만 존재 — 다중 삭제는 호출부가 항목별로 순차 호출한다.
 *   IP 레코드 삭제를 할당 해제·포트 삭제·`/ips/{ipId}`(releaseIp)로 대체하지 않는다.
 */
export function deleteIp(ipId: string) {
  return apiClient.delete<unknown>(`${BASE}/${encodeURIComponent(ipId)}`)
}

/**
 * IP-ADDRESS-API-UI-DIFF-016: 행위 이력(histories_2)은 **서브넷 단위**(`subnetId` required). IP 단위 파라미터·식별 필드 없음.
 *   호출부는 소속 서브넷의 이력을 표시하고 IP별 추측 필터를 만들지 않는다.
 */
export function fetchIpHistories(subnetId: string, signal?: AbortSignal) {
  return apiClient.get<HistoryResponse[]>(`${BASE}/histories`, { params: { subnetId }, signal })
}
