import type {
  ActivityLogSearchColumn,
  ActivityLogViewModel,
  IpAddressViewModel,
  IpSearchColumn,
} from '../types/ipAddress'

/** 검색 대상 컬럼이 미선택(null)일 때 검색하는 텍스트 컬럼. */
export const IP_TEXT_SEARCH_COLUMNS = ['ip', 'description'] as const

/** IP 주소 검색 술어 — 필터링은 페이지가 사전 수행한다(research R-04). */
export function matchesIpAddressSearch(
  ipAddress: IpAddressViewModel,
  keyword: string,
  column: IpSearchColumn,
): boolean {
  if (keyword === '') return true
  const targets = column === null ? IP_TEXT_SEARCH_COLUMNS : [column]
  return targets.some((key) =>
    (ipAddress[key] ?? '').toLowerCase().includes(keyword.toLowerCase()),
  )
}

/** 행위 이력 검색 대상 컬럼(미선택 시). */
export const ACTIVITY_LOG_TEXT_SEARCH_COLUMNS = ['user', 'content'] as const

/** 행위 이력 검색 술어 — 상세 화면 행위 이력 탭에서 사용. */
export function matchesActivityLogSearch(
  log: ActivityLogViewModel,
  keyword: string,
  column: ActivityLogSearchColumn,
): boolean {
  if (keyword === '') return true
  const targets = column === null ? ACTIVITY_LOG_TEXT_SEARCH_COLUMNS : [column]
  return targets.some((key) =>
    (log[key] ?? '').toLowerCase().includes(keyword.toLowerCase()),
  )
}
