/**
 * 서브넷 화면 표시용 ViewModel (specs/006-subnet/data-model.md).
 * 실제 API 계약이 아니다 — 백엔드 연동 시 서버 스키마 기준 타입과 매퍼를 별도 도입한다(FR-028).
 * CIDR·IP의 형식·중복·범위 검증 정책은 정의하지 않는다(서브넷 제약).
 */
export interface SubnetViewModel {
  id: string
  /** 소속 네트워크 구역 참조 — 링크 경로·필터 키 */
  zoneId: string
  /** 구역 이름 비정규화(research R-02) — feature 간 의존 없이 표시 자립 */
  zoneName: string
  cidr: string
  /** 예: "192.168.110.1 ~ 192.168.110.254" */
  ipRange: string
  ipUsed: number
  ipTotal: number
  /** NETWORK-ZONE-API-UI-DIFF-006: 서버가 계산한 이용률(소수). 있으면 표시 백분율 = floor(usagePercent), 없으면 used/total 버림 */
  usagePercent?: number
  gateway: string | null
  description: string | null
  creator: string
  updater: string
  /** YYYY-MM-DD HH:mm:ss */
  createdAt: string
  /** YYYY-MM-DD HH:mm:ss */
  updatedAt: string
}

/** 생성·수정 모달 입력값. 확정해도 목록 데이터에는 반영되지 않는다(FR-019). */
export interface SubnetFormValue {
  zoneId: string | null
  cidr: string
  gateway: string
  description: string
}

/** 서브넷 검색 대상 컬럼. null이면 텍스트 컬럼(CIDR·설명) 전체를 검색한다. */
export type SubnetSearchColumn = 'cidr' | 'description' | null
