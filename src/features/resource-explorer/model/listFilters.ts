import type {
  AlarmHistorySearchColumn,
  AlarmHistoryViewModel,
  AlarmPolicySearchColumn,
  AlarmPolicyViewModel,
  NodeSearchColumn,
  NodeSummaryViewModel,
} from '../types/explorer'

/**
 * 목록 검색 술어 — 페이지(부모)가 데이터를 사전 필터링한다(research R-04).
 * react-refresh only-export-components 제약으로 컴포넌트 파일 밖에 둔다.
 */

const includes = (value: string, keyword: string) =>
  value.toLowerCase().includes(keyword.toLowerCase())

/** 노드 목록 컬럼 한정 검색 — column null이면 텍스트 컬럼 전체(이름·IP) */
export function matchesNodeSearch(
  node: NodeSummaryViewModel,
  keyword: string,
  column: NodeSearchColumn,
): boolean {
  if (keyword === '') return true
  if (column === 'name') return includes(node.name, keyword)
  if (column === 'ip') return includes(node.ip, keyword)
  return includes(node.name, keyword) || includes(node.ip, keyword)
}

/** 알람 발생 이력 검색 — column null이면 대상 자원·정책명 전체 */
export function matchesAlarmHistorySearch(
  item: AlarmHistoryViewModel,
  keyword: string,
  column: AlarmHistorySearchColumn,
): boolean {
  if (keyword === '') return true
  if (column === 'nodeName') return includes(item.nodeName, keyword)
  if (column === 'policyName') return includes(item.policyName, keyword)
  return includes(item.nodeName, keyword) || includes(item.policyName, keyword)
}

/** 알람 정책 검색 — column null이면 정책명·생성자 전체 */
export function matchesAlarmPolicySearch(
  policy: AlarmPolicyViewModel,
  keyword: string,
  column: AlarmPolicySearchColumn,
): boolean {
  if (keyword === '') return true
  if (column === 'name') return includes(policy.name, keyword)
  if (column === 'creator') return includes(policy.creator, keyword)
  return includes(policy.name, keyword) || includes(policy.creator, keyword)
}
