/**
 * 네트워크 구역 화면 표시용 ViewModel (specs/005-network-zone/data-model.md).
 * Phase 2: contracts/api-contract.md의 DTO(ZoneResponse)를 api/networkZoneMapper.ts가 변환한 출력이다(FR-026 개정).
 */
export interface NetworkZoneViewModel {
  id: string
  name: string
  description: string | null
  creator: string
  updater: string
  /** YYYY-MM-DD HH:mm:ss */
  createdAt: string
  /** YYYY-MM-DD HH:mm:ss */
  updatedAt: string
}

/** NETWORK-ZONE-API-UI-DIFF-009: 상세 네트워크 인터페이스 탭 임시 표 행(실측 키 기반) */
export interface ZoneInterfaceViewModel {
  id: string
  deploymentZone: string
  networkName: string
  openstackNetworkId: string
  datacenter: string | null
}

/** NETWORK-ZONE-API-UI-DIFF-004: 상세 행위 이력 탭 임시 표 행(HistoryRow). action·result·target은 서버 원문 */
export interface ZoneHistoryViewModel {
  id: string
  performedBy: string
  clientIp: string
  target: string
  action: string
  result: string
  detail: string
  /** YYYY-MM-DD HH:mm:ss, 없음 '' */
  startedAt: string
  completedAt: string
}

/** 생성·편집 모달 입력값 → ZoneRequest{name(trim), description} (DIFF-002). */
export interface NetworkZoneFormValue {
  name: string
  description: string
}

/** 목록 검색 대상 컬럼. null이면 텍스트 컬럼(이름·설명) 전체를 검색한다(FR-008). */
export type ZoneSearchColumn = 'name' | 'description' | null
