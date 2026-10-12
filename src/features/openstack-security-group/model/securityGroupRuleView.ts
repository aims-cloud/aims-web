import type { OsSecurityGroup, OsSecurityGroupRule, OsSecurityGroupRuleView } from '../types/openstackSecurityGroup'
import { formatIpProtocol, formatPortRange, textOrDash } from './openstackSecurityGroupPresentation.ts'

/**
 * 규칙 저장 형식 → 표시 행 변환 (specs/031 research R-08, data-model §1.3, FR-042 — clarify 확정).
 * Table data·정렬·검색이 모두 이 표시 문자열을 쓰므로 "전체"·"-"도 검색된다.
 * 배포영역은 규칙 자체 필드가 아니라 소속 보안 그룹의 값이다(FR-041).
 */
export function toRuleView(rule: OsSecurityGroupRule, group: OsSecurityGroup): OsSecurityGroupRuleView {
  return {
    id: rule.id,
    deploymentZone: group.deploymentZone,
    direction: rule.direction,
    etherType: rule.etherType,
    ipProtocol: formatIpProtocol(rule.ipProtocol),
    portRange: formatPortRange(rule.portRangeMin, rule.portRangeMax),
    remoteIpPrefix: textOrDash(rule.remoteIpPrefix),
    remoteSecurityGroup: textOrDash(rule.remoteSecurityGroupName),
  }
}

/** 규칙 탭 검색 대상 — 표시 문자열 6컬럼, 배포영역 제외(R-04, FR-043). */
export function ruleSearchFields(view: OsSecurityGroupRuleView): readonly string[] {
  return [view.direction, view.etherType, view.ipProtocol, view.portRange, view.remoteIpPrefix, view.remoteSecurityGroup]
}
