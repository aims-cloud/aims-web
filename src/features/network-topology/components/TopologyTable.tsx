import { useMemo } from 'react'
import { Button, Table, useTablePagination, useTableSort, type ColDef, type TableRow } from '@innogrid/ui'
import type { TopologyView } from '../types/topology'

interface TopologyTableProps {
  topologies: TopologyView[]
  /** 툴바 검색창에서 확정된 검색어. Table의 클라이언트 필터로 전달된다(FR-006). */
  globalFilter: string
  onSelectTopology: (topology: TopologyView) => void
}

/**
 * 토폴로지 목록 테이블 (Figma 1:35961·1:36052).
 * 정렬·페이지네이션·빈 상태는 innogrid-ui Table 내장 기능을 사용한다
 * (research.md D-3.3 — TBL-FEEDBACK-SWITCH 우선순위 그대로).
 */
export default function TopologyTable({
  topologies,
  globalFilter,
  onSelectTopology,
}: TopologyTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const columns = useMemo<ColDef<TopologyView>[]>(
    () => [
      {
        id: 'name',
        header: '토폴로지명',
        accessorKey: 'name',
        // 파라미터 타입 명시: @innogrid/ui가 @tanstack/react-table 타입 의존을
        // 선언하지 않아 ColDef의 콜백 시그니처가 추론되지 않는다(설치본 결함).
        cell: ({ row }: { row: TableRow<TopologyView> }) => (
          // 링크 스타일 텍스트 셀 — innogrid-ui에는 텍스트 링크형 버튼 컴포넌트가
          // 없어(박스형 Button뿐) 셀 렌더러에서 직접 구현한다(FR-011 진입점).
          <button
            type="button"
            className="cursor-pointer truncate text-status-positive"
            onClick={() => onSelectTopology(row.original)}
          >
            {row.original.name}
          </button>
        ),
      },
      {
        id: 'backgroundFileName',
        header: '배경화면',
        accessorFn: (row: TopologyView) => row.backgroundFileName ?? '-',
      },
      {
        id: 'description',
        header: '설명',
        accessorFn: (row: TopologyView) => row.description ?? '-',
      },
      {
        id: 'createdAt',
        header: '생성 일시',
        accessorKey: 'createdAt',
      },
      {
        id: 'actions',
        header: '요소 추가',
        enableSorting: false,
        // 후속 화면이 Figma에 정의되지 않아 표시 전용이다(FR-020).
        cell: () => (
          <Button color="tertiary" size="small">
            추가
          </Button>
        ),
      },
    ],
    [onSelectTopology],
  )

  return (
    <Table
      columns={columns}
      data={topologies}
      totalCount={topologies.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      globalFilter={globalFilter}
      emptyMessage="등록된 토폴로지가 없습니다."
      emptySearchMessage="검색 결과가 없습니다."
    />
  )
}
