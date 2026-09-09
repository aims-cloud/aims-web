/**
 * IP 주소 화면 표시용 ViewModel (specs/007-ip-address/data-model.md).
 * 실제 API 계약이 아니다 — 백엔드 연동 시 서버 스키마 기준 타입과 매퍼를 별도 도입한다(FR-024).
 * IP 형식·충돌·할당 정책은 정의하지 않는다(IP 주소 제약).
 */
export interface IpAddressViewModel {
  id: string
  /** 소속 서브넷 참조 — 링크 경로·필터 키 */
  subnetId: string
  /** 서브넷 CIDR 비정규화(research R-02) — feature 간 의존 없이 표시 자립 */
  subnetCidr: string
  /** 소속 네트워크 구역 참조 */
  zoneId: string
  /** 구역 이름 비정규화 */
  zoneName: string
  ip: string
  /** Figma 확정 '할당됨' + 생성 안내문 근거 '예약됨'. SUBNET-API-UI-DIFF-015: 서버 enum 미기재 → 그 외 값은 'unknown'(원문은 statusRaw) */
  status: 'allocated' | 'reserved' | 'unknown'
  /** 서버 status 원문(ALLOCATED·RESERVED·그 외) */
  statusRaw: string
  macAddress: string | null
  /** 플랫폼 아이콘 매핑 키 */
  resourceType: 'openstack' | null
  /** SUBNET-API-UI-DIFF-015: 서버 resourceType 원문(INSTANCE, network:router_interface …) — 자원 종류 텍스트 */
  resourceKind: string | null
  resourceName: string | null
  /** 상세 "할당 자원 (ID)"의 "이름 (id)" 병기용 */
  resourceId: string | null
  alias: string | null
  portGroup: string | null
  /** "연결된 포트 그룹 (ID)" 병기용 */
  portGroupId: string | null
  description: string | null
  creator: string
  updater: string
  /** YYYY-MM-DD HH:mm:ss — 목록에는 createdAt만 표시한다(Figma) */
  createdAt: string
  updatedAt: string
}

/** IP에 대한 작업 기록. IP 1 : 이력 N. */
export interface ActivityLogViewModel {
  id: string
  ipAddressId: string
  user: string
  accessIp: string | null
  action: string
  content: string | null
  /** 일반 텍스트로 표시한다 — 칩 아님(Figma) */
  result: string | null
  description: string | null
  startedAt: string
  finishedAt: string
}

/** 생성·수정 모달 입력값. 확정해도 목록 데이터에는 반영되지 않는다(FR-019). */
export interface IpAddressFormValue {
  /** 라디오 — 전환만 동작(clarification Q3), 기본 'single' */
  method: 'single' | 'range'
  zoneId: string | null
  /** 구역 종속 — 구역 변경 시 초기화 */
  subnetId: string | null
  /** 4옥텟 분할 입력(clarification Q2) */
  octets: [string, string, string, string]
  description: string
}

/** 목록 검색 대상 컬럼. 기본 선택은 'ip'(Figma 기본 표시값). null이면 텍스트 컬럼 전체. */
export type IpSearchColumn = 'ip' | 'description' | null

/** 행위 이력 검색 대상 컬럼(텍스트 대표 2종). */
export type ActivityLogSearchColumn = 'user' | 'content' | null
