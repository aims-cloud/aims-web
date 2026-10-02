import { useMemo, useState } from 'react'
import { matchesByField, normalizeKeyword } from '../../model/openstackServerSearch'

/**
 * 상세 탭 표의 로컬 상태 — 검색어·pageResetKey·refreshKey (specs/028 ui-contract §3.1, FR-045).
 * 탭 새로고침은 이 탭만 초기화하고 목록 선택은 건드리지 않는다.
 * 필터 결과는 useMemo로 참조를 고정한다(Table pageIndex 리셋 방지, 013 선례).
 */
export function useTabTableState<T>(rows: readonly T[], pick: (row: T) => string) {
  const [keyword, setKeyword] = useState('')
  const [pageResetKey, setPageResetKey] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)

  const filtered = useMemo(() => rows.filter((row) => matchesByField(row, keyword, pick)), [rows, keyword, pick])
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
