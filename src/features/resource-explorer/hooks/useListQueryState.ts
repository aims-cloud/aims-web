import { useCallback, useState, type Dispatch, type SetStateAction } from 'react'
import type { PaginationState, Sorting } from '@innogrid/ui'
import type { ListQuery } from '../api/resourceExplorerApi'

/**
 * 서버 목록 조회 조건 상태 (RESOURCE-EXPLORER-API-UI-DIFF-012·023).
 * innogrid Table의 sorting/pagination 제어 props를 서버 `ListQuery`(page 0-based·sort `{field},{dir}`)로 변환한다.
 * 컬럼 id → 서버 필드 매핑(`SORT_FIELDS`)에 없는 컬럼은 정렬을 보내지 않는다. 필터 변경 시 첫 페이지로.
 */
export function useListQueryState(sortFields: Record<string, string>, pageSize = 10) {
  const [list, setList] = useState<ListQuery>({ pageIndex: 0, pageSize, sort: null })
  const [sorting, setSortingState] = useState<Sorting>([])

  const setSorting: Dispatch<SetStateAction<Sorting>> = useCallback(
    (updater) => {
      setSortingState((prev: Sorting) => {
        const next = typeof updater === 'function' ? updater(prev) : updater
        const first = next[0]
        const field = first === undefined ? undefined : sortFields[first.id]
        setList((current) => ({
          ...current,
          pageIndex: 0,
          sort: field === undefined ? null : `${field},${first.desc ? 'desc' : 'asc'}`,
        }))
        return field === undefined ? [] : [first]
      })
    },
    [sortFields],
  )

  const pagination: PaginationState = { pageIndex: list.pageIndex, pageSize: list.pageSize }
  const setPagination: Dispatch<SetStateAction<PaginationState>> = useCallback((updater) => {
    setList((current) => {
      const prev = { pageIndex: current.pageIndex, pageSize: current.pageSize }
      const next = typeof updater === 'function' ? updater(prev) : updater
      return { ...current, pageIndex: next.pageIndex, pageSize: next.pageSize }
    })
  }, [])

  const applyFilter = useCallback((patch: Pick<Partial<ListQuery>, 'status' | 'searchField' | 'keyword'>) => {
    setList((current) => ({ ...current, ...patch, pageIndex: 0 }))
  }, [])

  return { list, sorting, setSorting, pagination, setPagination, applyFilter }
}
