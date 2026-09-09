import { apiClient } from '../../../shared/api'

/**
 * IP 주소 API (태그 `네트워크 > IP 주소`). IP 도메인은 features/ip-address(007)가 소유하며, 006 Phase 2는 조회 계층만 만든다.
 *
 * SUBNET-API-UI-DIFF-014: 서브넷 상세·하단 패널 IP 탭 ↔ `GET /network/ip-addresses/by-subnet/{subnetId}`(listBySubnet,
 *   "서브넷의 IP 목록 (하위 탭)", "해당 서브넷만 동기화 후 반환") → 이 endpoint만 사용. `list_5?subnetId=`는 같은 결과지만
 *   전체 동기화 부작용 가능성이 있어 미사용. 조회가 OpenStack 동기화를 수행하므로 호출부는 자동 재조회를 두지 않는다.
 * SUBNET-API-UI-DIFF-021: `/ips/*`(IP 관리 모듈, `IpAllocation.status AVAILABLE`)는 다른 자원 — 사용 금지.
 * 예약 생성(reserve)·설명 편집·삭제 endpoint는 007 Phase 2 범위(SUBNET-API-UI-DIFF-016).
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

export function fetchIpsBySubnet(subnetId: string, signal?: AbortSignal) {
  return apiClient.get<IpRowResponse[]>(`${BASE}/by-subnet/${encodeURIComponent(subnetId)}`, { signal })
}
