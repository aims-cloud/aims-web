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

// NETWORK-ZONE-API-UI-DIFF-004: 행위 이력 행 타입은 공용 `shared/api/historyMapper.ts HistoryViewModel`로 승격(006 SUBNET-API-UI-DIFF-017)

/** 생성·편집 모달 입력값 → ZoneRequest{name(trim), description} (DIFF-002). */
export interface NetworkZoneFormValue {
  name: string
  description: string
}

/** 목록 검색 대상 컬럼. null이면 텍스트 컬럼(이름·설명) 전체를 검색한다(FR-008). */
export type ZoneSearchColumn = 'name' | 'description' | null
