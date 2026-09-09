import { useMemo } from 'react'
import {
  Table,
  useTablePagination,
  useTableSort,
  type ColDef,
  type RowSelection,
} from '@innogrid/ui'
import type { NetworkZoneViewModel } from '../types/networkZone'

interface NetworkZoneTableProps {
  /** 검색 조건이 적용된 목록 — 필터링은 페이지가 수행한다(아래 주석 참조). */
  zones: NetworkZoneViewModel[]
  /** 확정된 검색어. 데이터 없음과 검색 결과 없음 문구 구분에만 쓴다(FR-007). */
  searchKeyword: string
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
  /** NETWORK-ZONE-API-UI-DIFF-016: 서버 조회 로딩·오류를 Table 내장 표현으로 구분한다 */
  isLoading?: boolean
  isError?: boolean
  errorMessage?: string
}

/**
 * 네트워크 구역 목록 테이블 (Figma 1:40479 — 헤더 1:40481, 행 1:40488).
 * 정렬·클라이언트 페이지네이션·빈 상태·단일 선택 하이라이트는
 * innogrid-ui Table 내장 기능을 사용한다(research.md R-3).
 */
export default function NetworkZoneTable({
  zones,
  searchKeyword,
  rowSelection,
  setRowSelection,
  isLoading = false,
  isError = false,
  errorMessage,
}: NetworkZoneTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const columns = useMemo<ColDef<NetworkZoneViewModel>[]>(
    () => [
      { id: 'name', header: '이름', accessorKey: 'name' },
      {
        id: 'description',
        header: '설명',
        // 값 없음은 "-"로 표시한다(FR-004). 선례: TopologyTable.
        accessorFn: (row: NetworkZoneViewModel) => row.description ?? '-',
      },
      { id: 'createdAt', header: '생성 일시', accessorKey: 'createdAt' },
      { id: 'updatedAt', header: '수정 일시', accessorKey: 'updatedAt' },
    ],
    [],
  )

  // 검색 대상 컬럼 한정 필터(FR-008)는 페이지가 matchesZoneSearch로 사전 수행한다.
  // Table의 globalFilterFn은 함수 교체(검색 컬럼 변경)를 재계산 의존성으로 삼지
  // 않아 컬럼 전환이 반영되지 않는 것을 실행 검증에서 확인했다(research.md R-11b 대안).
  // globalFilter를 쓰지 않으므로 검색 결과 없음 문구는 emptyMessage로 직접 분기한다.
  // 마지막 페이지의 마지막 행이 삭제되면 pageIndex가 범위를 벗어나므로 파생값으로 보정한다(api-query-contract §6).
  const lastPageIndex = Math.max(0, Math.ceil(zones.length / pagination.pageSize) - 1)
  const clampedPagination =
    pagination.pageIndex > lastPageIndex ? { ...pagination, pageIndex: lastPageIndex } : pagination

  return (
    <Table
      columns={columns}
      data={zones}
      totalCount={zones.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={clampedPagination}
      setPagination={setPagination}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      // NETWORK-ZONE-API-UI-DIFF-014: 정렬·페이지·검색은 클라이언트(서버 파라미터 없음)
      emptyMessage={searchKeyword === '' ? '등록된 네트워크 구역이 없습니다.' : '검색 결과가 없습니다.'}
    />
  )
}
