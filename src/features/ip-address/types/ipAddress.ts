/**
 * IP 주소 화면 표시용 ViewModel (specs/007-ip-address/data-model.md §Phase 2).
 * IP-ADDRESS-API-UI-DIFF-001: Phase 2부터 서버 `IpRow`(GET /network/ip-addresses*)를 `api/ipAddressMapper.ts`가 변환한 출력이다.
 *   fixture는 제거되었고 오류 시 fixture 대체는 없다.
 * IP 형식·충돌·할당 정책은 정의하지 않는다(IP 주소 제약 — 서버 판정, DIFF-014).
 */
export interface IpAddressViewModel {
  /** 서버 정수 id를 문자열화 — 선택·라우트·query key는 이 값(IP 문자열 아님, DIFF-002·019) */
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
  /** IP-ADDRESS-API-UI-DIFF-004: 계약에 portGroupId 없음 → 항상 null, 이름만 표시 */
  portGroupId: string | null
  description: string | null
  /** IP-ADDRESS-API-UI-DIFF-003: createdBy 원문(동기화 행은 'openstack-sync') */
  creator: string
  updater: string
  /** YYYY-MM-DD HH:mm:ss — 목록에는 createdAt만 표시한다(Figma) */
  createdAt: string
  updatedAt: string
}

/**
 * IP에 대한 작업 기록(Figma 8컬럼).
 * IP-ADDRESS-API-UI-DIFF-016: 서버 계약은 서브넷 단위 `HistoryRow`(GET /network/ip-addresses/histories?subnetId=)이며
 *   IP 식별 필드가 없다. `ipAddressId`는 채울 수 없어 ''이고 표시·필터에 쓰지 않는다. `description`은 대응 필드가 없어 null.
 */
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

export type IpOctets = [string, string, string, string]

/**
 * 생성·편집 모달 입력값.
 * IP-ADDRESS-API-UI-DIFF-010: 범위 예약(`reserve` "단일 또는 범위(ipStart~ipEnd)")을 위해 `endOctets` 추가 — single 모드에서는 비표시·값 유지.
 * IP-ADDRESS-API-UI-DIFF-011: 편집은 설명만 서버가 받으므로 `method`·`zoneId`·`subnetId`·`octets`는 프리필 후 잠금.
 */
export interface IpAddressFormValue {
  /** 라디오 — 기본 'single' */
  method: 'single' | 'range'
  /** 종속 선택용 — 요청에는 포함되지 않는다(ReserveIpRequest에 zoneId 없음, DIFF-009) */
  zoneId: string | null
  /** 구역 종속 — 구역 변경 시 초기화 */
  subnetId: string | null
  /** 4옥텟 분할 입력(clarification Q2) — 단일 주소 또는 범위 시작 */
  octets: IpOctets
  /** 범위 끝 주소 */
  endOctets: IpOctets
  description: string
}

/** 목록 검색 대상 컬럼. 기본 선택은 'ip'(Figma 기본 표시값). IP-ADDRESS-API-UI-DIFF-006: 서버 searchField(IP|RESOURCE|DESCRIPTION)에 맞춰 'resource' 추가. null이면 텍스트 컬럼 전체(006 IP 탭 클라이언트 검색용). */
export type IpSearchColumn = 'ip' | 'resource' | 'description' | null

/** 행위 이력 검색 대상 컬럼(텍스트 대표 2종). */
export type ActivityLogSearchColumn = 'user' | 'content' | null

/**
 * IP-ADDRESS-API-UI-DIFF-005·006: 목록 조회 서버 파라미터 = query key. 값이 없는 키는 넣지 않는다.
 * 정렬·페이지는 서버 계약이 없어 포함하지 않는다(DIFF-007, research R-15).
 */
export interface IpListParams {
  zoneId?: string
  subnetId?: string
  status?: 'ALLOCATED' | 'RESERVED'
  searchField?: 'IP' | 'RESOURCE' | 'DESCRIPTION'
  keyword?: string
}

/** IP-ADDRESS-API-UI-DIFF-009·010: 단일/범위 예약 요청 모델 분리(mapper 입력) */
export type ReserveIpInput = { subnetId: string; description: string } & (
  | { kind: 'single'; ipStart: string }
  | { kind: 'range'; ipStart: string; ipEnd: string }
)

/** IP-ADDRESS-API-UI-DIFF-012: 다중 삭제(항목별 순차 DELETE) 집계 결과 */
export interface DeleteIpsResult {
  succeeded: IpAddressViewModel[]
  failed: { target: IpAddressViewModel; error: unknown }[]
}
