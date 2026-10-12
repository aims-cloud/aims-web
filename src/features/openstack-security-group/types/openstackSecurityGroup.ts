/**
 * Openstack 네트워크 > 보안 그룹 도메인 타입 (specs/031-openstack-security-group/data-model.md §1).
 * 접두어 `OsSecurityGroup*`으로 028 `OsServer*`·029 `OsFlavor*`·030 `OsImage*`·CMP 타입과 구분한다.
 * 다른 feature를 import하지 않는다(FR-004, repository-contract C-6).
 * 규칙은 저장 형식(null 허용)으로 두고 표시 변환은 model/securityGroupRuleView.ts가 담당한다(R-08).
 */

export interface OsSecurityGroup {
  /** 결정적 UUID(`-8002-`) — 상세 경로 파라미터 그대로 사용(R-13) */
  id: string
  deploymentZone: string
  /** 검색 대상(R-03) */
  name: string
  /** null → "-" */
  description: string | null
}

export type OsRuleDirection = 'ingress' | 'egress'
export type OsRuleEtherType = 'IPv4' | 'IPv6'
export type OsRuleIpProtocol = 'tcp' | 'udp' | 'icmp'

/** 보안 그룹 규칙 — 저장 형식 (data-model §1.2). API 연동 시 Neutron 응답을 이 형식으로 매핑한다(C-7). */
export interface OsSecurityGroupRule {
  /** 결정적 UUID(`-8012-`) */
  id: string
  /** OsSecurityGroup.id 참조(무결성 테스트 대상) */
  securityGroupId: string
  direction: OsRuleDirection
  etherType: OsRuleEtherType
  /** null = 미지정 → "전체" */
  ipProtocol: OsRuleIpProtocol | null
  /** min·max는 둘 다 null("전체")이거나 둘 다 숫자 */
  portRangeMin: number | null
  portRangeMax: number | null
  /** remoteSecurityGroupName과 상호 배타 */
  remoteIpPrefix: string | null
  remoteSecurityGroupName: string | null
}

/** 규칙 표시 행 — Table data·정렬·검색이 이 타입을 쓴다(R-08, FR-042). 모두 표시 문자열. */
export interface OsSecurityGroupRuleView {
  id: string
  /** 소속 보안 그룹의 배포영역(규칙 자체 필드 없음) */
  deploymentZone: string
  direction: string
  etherType: string
  /** "전체" | "TCP" | "UDP" | "ICMP" */
  ipProtocol: string
  /** "전체" | "22" | "80 - 443" */
  portRange: string
  /** "-" 가능 */
  remoteIpPrefix: string
  /** "-" 가능 */
  remoteSecurityGroup: string
}

export type OsHistoryResult = '성공' | '실패' | '진행 중'

/** 행위 이력 — 보안 그룹 ID를 targetId로 갖는 샘플 행(R-07, SG-DIFF-008). */
export interface OsSecurityGroupHistory {
  /** 결정적 UUID(`-8022-`) */
  id: string
  /** OsSecurityGroup.id 참조 */
  targetId: string
  /** `fixture-user-NN` */
  user: string
  /** RFC 5737 문서용 대역 */
  clientIp: string
  operation: string
  content: string
  result: OsHistoryResult
  description: string | null
  /** `YYYY-MM-DD HH:mm:ss` 고정 문자열 */
  createdAt: string
  completedAt: string | null
}

export type OsSecurityGroupDetailTabId = 'detail' | 'rules' | 'history'
