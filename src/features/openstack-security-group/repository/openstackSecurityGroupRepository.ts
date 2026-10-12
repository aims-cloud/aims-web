import type { OsSecurityGroup, OsSecurityGroupHistory, OsSecurityGroupRule } from '../types/openstackSecurityGroup'

/**
 * Openstack 보안 그룹 읽기 전용 데이터 경계 (specs/031 contracts/repository-contract.md C-1~C-8).
 *
 * - 동기·결정적. Promise·지연·난수·현재 시각 없음(C-1).
 * - 쓰기 메서드(보안 그룹 생성·삭제, 규칙 생성·삭제, 내보내기)는 두지 않는다(C-2). 추가하려면 spec 변경이 필요하다.
 * - 같은 인자에는 같은 참조를 반환한다(C-3 — Table pageIndex 리셋 방지).
 * - 페이지는 `const repository: OpenstackSecurityGroupRepository = fixtureOpenstackSecurityGroupRepository`
 *   한 줄로 주입한다(C-5). API 연동 시 이 줄과 호출부만 TanStack Query 훅으로 교체하며
 *   화면 모델 셀렉터·toRuleView·포맷·컴포넌트는 바꾸지 않는다.
 * - 규칙은 저장 형식으로 반환한다. Neutron 응답(`protocol`, `port_range_min/max`, `remote_ip_prefix`,
 *   `remote_group_id`)을 저장 형식으로 매핑하고 `remote_group_id`를 보안 그룹명으로 바꾸는 책임은
 *   repository 구현(또는 API mapper)에 둔다(C-7).
 * - 행위 이력은 `targetId` 필터 결과를 그대로 돌려준다(C-8). 029의 "항상 빈 배열" 자리표시가 아니다.
 */
export interface OpenstackSecurityGroupRepository {
  /** 전체 보안 그룹. 매 호출 같은 참조 */
  listSecurityGroups(): readonly OsSecurityGroup[]
  /** 미존재 ID는 throw 없이 undefined. 반환 객체는 listSecurityGroups()의 요소와 동일 참조 */
  getSecurityGroup(securityGroupId: string): OsSecurityGroup | undefined
  /** securityGroupId를 참조하는 규칙만(저장 형식). 없으면 공유 빈 배열 */
  listRules(securityGroupId: string): readonly OsSecurityGroupRule[]
  /** targetId === securityGroupId인 이력만. 없으면 공유 빈 배열 */
  listHistories(securityGroupId: string): readonly OsSecurityGroupHistory[]
}
