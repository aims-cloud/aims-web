import { apiClient } from '../../../shared/api'

/**
 * 서브넷 API (태그 `서브넷/IP주소`). 서브넷 도메인은 features/subnet이 소유한다(005 R-01·R-15).
 *
 * NETWORK-ZONE-API-UI-DIFF-005: 005 FR-022 서브넷 탭 ↔ 2026-09-09 오후 Swagger 갱신본에서 전용 `/network/zones/{id}/subnets`는
 *   제거되고 `GET /network/subnets?zoneId=`(list_4, "zoneId로 구역별 필터 가능", 실측 200)만 남음 → 이 endpoint를 사용한다.
 * NETWORK-ZONE-API-UI-DIFF-021: 오전 조사 시 파라미터 `networkId` → 갱신본 `zoneId`(integer). 서버는 알 수 없는 파라미터를 무시하고
 *   전체를 돌려주므로 응답 zoneId 교차 필터(mapper)를 유지한다.
 * 서브넷 생성·편집·삭제(POST/PUT/DELETE /network/subnets)는 갱신본에 있으나 006 Phase 2 범위(DIFF-010).
 */
const BASE = '/api/v1/network/subnets'

/** GET /network/subnets 항목 (2026-09-09 실측, 전 필드 optional) */
export interface SubnetResponse {
  id?: number
  zoneId?: number
  zoneName?: string
  cidr?: string
  ipRangeFirst?: string
  ipRangeLast?: string
  totalHosts?: number
  usedCount?: number
  usagePercent?: number
  gateway?: string | null
  description?: string | null
  createdBy?: string
  updatedBy?: string
  createdAt?: string
  updatedAt?: string
}

export interface SubnetListParams {
  /** 네트워크 구역 id(문자열화된 정수). 생략 시 전체 */
  zoneId?: string
}

export function fetchSubnets({ zoneId }: SubnetListParams, signal?: AbortSignal) {
  return apiClient.get<SubnetResponse[]>(BASE, { params: zoneId === undefined ? {} : { zoneId }, signal })
}
