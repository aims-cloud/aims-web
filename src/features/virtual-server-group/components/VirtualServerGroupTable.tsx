import { useEffect, useMemo } from 'react'
import {
  Badge,
  Button,
  Table,
  useTablePagination,
  useTableSort,
  type ColDef,
  type PaginationState,
  type RowSelection,
  type TableRow,
} from '@innogrid/ui'
import { enabledBadgeColor, enabledLabel, textOrDash } from '../model/virtualServerGroupPresentation'
import type { VirtualServerGroup } from '../types/virtualServerGroup'

interface VirtualServerGroupTableProps {
  /** 검색이 적용된 목록 — 필터링은 페이지가 useMemo로 사전 수행한다 */
  groups: VirtualServerGroup[]
  searchApplied: boolean
  /** 증가 시 1페이지로 이동 */
  pageResetKey: number
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
  /** "네트워크 맵 > 보기" — 행 선택과 분리된다(FR-013) */
  onViewMap: (groupId: string) => void
  isLoading: boolean
  isError: boolean
  errorMessage?: string
}

/**
 * 가상서버 그룹 목록 테이블 (Figma 1:33413 — 7컬럼, 헤더 정렬 아이콘, 선택 행 하이라이트).
 * 단일 선택은 rowSelection만 넘기고 useMultiSelect를 지정하지 않는다(014 선례).
 * 네트워크 맵 컬럼은 정렬 의미가 없어 enableSorting=false(FR-012).
 */
export default function VirtualServerGroupTable({
  groups,
  searchApplied,
  pageResetKey,
  rowSelection,
  setRowSelection,
  onViewMap,
  isLoading,
  isError,
  errorMessage,
}: VirtualServerGroupTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo<ColDef<VirtualServerGroup>[]>(
    () => [
      { id: 'deploymentZone', header: '배포영역', accessorKey: 'deploymentZone' },
      { id: 'name', header: '가상서버 그룹명', accessorKey: 'name' },
      {
        id: 'description',
        header: '설명',
        accessorFn: (row: VirtualServerGroup) => textOrDash(row.description),
      },
      {
        id: 'enabled',
        header: '사용 여부',
        accessorFn: (row: VirtualServerGroup) => (row.enabled ? 1 : 0),
        cell: ({ row }: { row: TableRow<VirtualServerGroup> }) => (
          <Badge color={enabledBadgeColor(row.original.enabled)}>
            {enabledLabel(row.original.enabled)}
          </Badge>
        ),
      },
      {
        id: 'networkMap',
        header: '네트워크 맵',
        enableSorting: false,
        cell: ({ row }: { row: TableRow<VirtualServerGroup> }) => (
          // Table 내장 skip 속성 — 내부 클릭은 Row 선택을 발생시키지 않는다(FR-013)
          <div data-skip-row-click="">
            <Button size="small" color="tertiary" onClick={() => onViewMap(row.original.id)}>
              보기
            </Button>
          </div>
        ),
      },
      { id: 'createdBy', header: '생성자', accessorFn: (row: VirtualServerGroup) => textOrDash(row.createdBy) },
      { id: 'createdAt', header: '생성 일시', accessorFn: (row: VirtualServerGroup) => textOrDash(row.createdAt) },
    ],
    [onViewMap],
  )

  return (
    <Table
      columns={columns}
      data={groups}
      totalCount={groups.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      emptyMessage={searchApplied ? '검색 결과가 없습니다.' : '등록된 가상서버 그룹이 없습니다.'}
    />
  )
}
