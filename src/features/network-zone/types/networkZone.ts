/**
 * 네트워크 구역 화면 표시용 ViewModel (specs/005-network-zone/data-model.md).
 * 실제 API 계약이 아니다 — 백엔드 연동 시 서버 스키마 기준 타입과 매퍼를 별도 도입한다(FR-026).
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

/** 생성·편집 모달 입력값. 확정해도 목록 데이터에는 반영되지 않는다(FR-018). */
export interface NetworkZoneFormValue {
  name: string
  description: string
}

/** 목록 검색 대상 컬럼. null이면 텍스트 컬럼(이름·설명) 전체를 검색한다(FR-008). */
export type ZoneSearchColumn = 'name' | 'description' | null
