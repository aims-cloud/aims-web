import {
  EMPTY_HISTORIES,
  EMPTY_RULES,
  SECURITY_GROUP_FIXTURES,
  SECURITY_GROUP_HISTORY_FIXTURES,
  SECURITY_GROUP_RULE_FIXTURES,
} from '../mocks/openstackSecurityGroupFixtures.ts'
import type { OsSecurityGroup, OsSecurityGroupHistory, OsSecurityGroupRule } from '../types/openstackSecurityGroup'
import type { OpenstackSecurityGroupRepository } from './openstackSecurityGroupRepository'

/**
 * 메모리 fixture 구현 (specs/031 contracts/repository-contract.md C-3·C-4).
 * - 세 Map은 모듈 로드 시 1회 만든다. 같은 인자 → 같은 참조(Table pageIndex 리셋 방지).
 * - 미존재 ID는 throw 없이 undefined / 공유 빈 배열.
 * - API 연동 시 이 객체를 Query 기반 구현으로 바꾸고, Neutron 응답 → 저장 형식 매핑(`remote_group_id` → 보안 그룹명 포함)을
 *   그 구현에 둔다(C-7). 화면 모델·컴포넌트는 변경하지 않는다(C-5).
 */
const GROUP_BY_ID = new Map<string, OsSecurityGroup>(SECURITY_GROUP_FIXTURES.map((group) => [group.id, group]))

function groupBy<T>(rows: readonly T[], keyOf: (row: T) => string): Map<string, readonly T[]> {
  const map = new Map<string, T[]>()
  for (const row of rows) {
    const key = keyOf(row)
    const bucket = map.get(key)
    if (bucket) bucket.push(row)
    else map.set(key, [row])
  }
  return map
}

const RULES_BY_GROUP: Map<string, readonly OsSecurityGroupRule[]> = groupBy(
  SECURITY_GROUP_RULE_FIXTURES,
  (rule) => rule.securityGroupId,
)
const HISTORIES_BY_TARGET: Map<string, readonly OsSecurityGroupHistory[]> = groupBy(
  SECURITY_GROUP_HISTORY_FIXTURES,
  (history) => history.targetId,
)

export const fixtureOpenstackSecurityGroupRepository: OpenstackSecurityGroupRepository = {
  listSecurityGroups: () => SECURITY_GROUP_FIXTURES,
  getSecurityGroup: (securityGroupId) => GROUP_BY_ID.get(securityGroupId),
  listRules: (securityGroupId) => RULES_BY_GROUP.get(securityGroupId) ?? EMPTY_RULES,
  listHistories: (securityGroupId) => HISTORIES_BY_TARGET.get(securityGroupId) ?? EMPTY_HISTORIES,
}
