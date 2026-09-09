import { apiClient } from '../../../shared/api'
import type { HistoryResponse } from '../../../shared/api/historyMapper'

/**
 * 서브넷 API (태그 `네트워크 > 서브넷`, specs/006-subnet/contracts/api-contract.md). 서브넷 도메인은 features/subnet이 소유한다(005 R-01·R-15).
 *
 * SUBNET-API-UI-DIFF-001: Phase 1 fixture ↔ list_4/get_4/create_4/update_4/delete_4/histories_1 → 실서버 조회·변경. fixture fallback 없음.
 * SUBNET-API-UI-DIFF-021: `/ips/subnets`(IP 관리·mdcId)·`/network/vpcs/{vpcName}/subnets`(Tumblebug VPC)·토폴로지 `SubnetDetail`은 다른 자원 — 사용 금지.
 * NETWORK-ZONE-API-UI-DIFF-005·021: 구역별 조회는 `GET /network/subnets?zoneId=`(전용 endpoint는 갱신본에서 제거). 서버가 알 수 없는
 *   파라미터를 무시하고 전체를 줄 수 있어 mapper의 zoneId 교차 필터를 유지한다.
 */
const BASE = '/api/v1/network/subnets'

/** SubnetSummary — 목록 항목 = 상세 = 생성/편집 응답 (전 필드 optional, required·nullable 미기재) */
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

/**
 * SubnetRequest — 생성·편집 공용. required·형식·prefix·중복 정책 미기재(SUBNET-API-UI-DIFF-009·013).
 * SUBNET-API-UI-DIFF-010: 편집(PUT)은 description "게이트웨이/설명 수정 (CIDR·구역은 불변)" — 폼이 구역·CIDR을 잠그고 현재값을 그대로 보낸다.
 */
export interface SubnetRequest {
  zoneId: number
  cidr: string
  gateway: string
  description: string
}

export interface SubnetListParams {
  /** 네트워크 구역 id(문자열화된 정수). 생략 시 전체 */
  zoneId?: string
}

export function fetchSubnets({ zoneId }: SubnetListParams, signal?: AbortSignal) {
  return apiClient.get<SubnetResponse[]>(BASE, { params: zoneId === undefined ? {} : { zoneId }, signal })
}

export function fetchSubnet(subnetId: string, signal?: AbortSignal) {
  return apiClient.get<SubnetResponse>(`${BASE}/${encodeURIComponent(subnetId)}`, { signal })
}

export function createSubnet(body: SubnetRequest) {
  return apiClient.post<SubnetResponse>(BASE, { body })
}

export function updateSubnet(subnetId: string, body: SubnetRequest) {
  return apiClient.put<SubnetResponse>(`${BASE}/${encodeURIComponent(subnetId)}`, { body })
}

/** SUBNET-API-UI-DIFF-011: 서브넷만 삭제. 할당·예약 IP 해제·삭제를 프런트가 임의 실행하지 않는다(거부 시 서버 message 안내) */
export function deleteSubnet(subnetId: string) {
  return apiClient.delete<unknown>(`${BASE}/${encodeURIComponent(subnetId)}`)
}

/** SUBNET-API-UI-DIFF-017: 서브넷 행위 이력(histories_1) — 공용 HistoryRow */
export function fetchSubnetHistories(subnetId: string, signal?: AbortSignal) {
  return apiClient.get<HistoryResponse[]>(`${BASE}/${encodeURIComponent(subnetId)}/histories`, { signal })
}
