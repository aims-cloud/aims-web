import { useMemo, useState } from 'react'
import { matchesByFields, normalizeKeyword } from '../../model/openstackFloatingIpSearch'

/**
 * 하단 탭 표의 로컬 상태 — 검색어·pageResetKey·refreshKey (specs/032 ui-contract §4, plan D-3).
 * 탭 새로고침은 이 탭만 초기화하고 목록 선택은 건드리지 않는다(R-05). 목록 상태와 완전히 분리된다.
 * `pick`은 검색 대상 문자열 묶음을 돌려준다 — 이력 탭은 사용자 1컬럼(R-04). 031과 같은 서명을 유지한다.
 * 필터 결과는 useMemo로 참조를 고정한다(Table pageIndex 리셋 방지, 013 선례).
 * 유동 IP 전환 시에는 부모가 key={floatingIpId}로 재마운트해 이 상태가 초기화된다(R-01).
 */
export function useTabTableState<T>(rows: readonly T[], pick: (row: T) => readonly string[]) {
  const [keyword, setKeyword] = useState('')
  const [pageResetKey, setPageResetKey] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)

  const filtered = useMemo(() => rows.filter((row) => matchesByFields(keyword, pick(row))), [rows, keyword, pick])
  const searchApplied = normalizeKeyword(keyword) !== ''

  const onSearch = (next: string) => {
    setKeyword(next)
    setPageResetKey((k) => k + 1)
  }
  const onRefresh = () => {
    setKeyword('')
    setPageResetKey((k) => k + 1)
    setRefreshKey((k) => k + 1)
  }

  return { filtered, searchApplied, pageResetKey, refreshKey, onSearch, onRefresh }
}
