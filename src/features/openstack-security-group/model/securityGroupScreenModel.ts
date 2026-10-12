import type { KeyValueItem } from '../../../shared/components/KeyValueTable'
import type { OpenstackSecurityGroupRepository } from '../repository/openstackSecurityGroupRepository'
import type { OsSecurityGroup, OsSecurityGroupHistory, OsSecurityGroupRuleView } from '../types/openstackSecurityGroup'
import { buildSecurityGroupDetailItems } from './securityGroupDetailItems.ts'
import { toRuleView } from './securityGroupRuleView.ts'

/**
 * 목록·하단 패널·상세 페이지가 공유하는 하나의 보안 그룹 화면 모델 (specs/031 research R-14, data-model §7, plan D-9).
 * 하단 패널과 상세 페이지는 이 모델만 받는다 — 규칙·이력을 셀렉터가 ID로 조회해 묶으므로
 * (a) 다른 보안 그룹을 선택했는데 이전 그룹의 규칙이 남거나 (b) 목록과 다른 값이 섞이는 오류를 이 한 곳에서 막는다(FR-071).
 * 미존재 ID는 null — 상세 페이지의 "존재하지 않는 보안 그룹" 분기(FR-062).
 */
export interface OsSecurityGroupScreenModel {
  /** listSecurityGroups()의 요소와 동일 참조 */
  group: OsSecurityGroup
  detailItems: KeyValueItem[]
  /** toRuleView(rule, group) — 표시 문자열 포함 */
  rules: readonly OsSecurityGroupRuleView[]
  /** targetId === group.id */
  histories: readonly OsSecurityGroupHistory[]
}

export function selectSecurityGroupScreenModel(
  repository: OpenstackSecurityGroupRepository,
  securityGroupId: string,
): OsSecurityGroupScreenModel | null {
  const group = repository.getSecurityGroup(securityGroupId)
  if (group === undefined) return null
  return {
    group,
    detailItems: buildSecurityGroupDetailItems(group),
    rules: repository.listRules(group.id).map((rule) => toRuleView(rule, group)),
    histories: repository.listHistories(group.id),
  }
}
