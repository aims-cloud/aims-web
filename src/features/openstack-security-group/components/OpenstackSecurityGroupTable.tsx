import { useEffect, useMemo } from 'react'
import {
  Table,
  useTablePagination,
  useTableSort,
  type ColDef,
  type PaginationState,
  type RowSelection,
  type TableRow,
} from '@innogrid/ui'
import { SECURITY_GROUP_COLUMN_LABELS } from '../model/detailTabs'
import { EMPTY_LIST_MESSAGE, EMPTY_SEARCH_MESSAGE, textOrDash } from '../model/openstackSecurityGroupPresentation'
import type { OsSecurityGroup } from '../types/openstackSecurityGroup'
import TruncatedText from './TruncatedText'

interface OpenstackSecurityGroupTableProps {
  /** 검색이 적용된 목록 — 필터링은 페이지가 useMemo로 사전 수행한다 */
  groups: readonly OsSecurityGroup[]
  searchApplied: boolean
  /** 증가 시 1페이지로 이동 */
  pageResetKey: number
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
}

const [ZONE, NAME, DESCRIPTION] = SECURITY_GROUP_COLUMN_LABELS

/**
 * 보안 그룹 목록 테이블 (Figma 611:20882 — 3컬럼 균등 폭, 모든 헤더 정렬 아이콘, 선택 행 하이라이트,
 * specs/031 contracts/ui-contract.md §2.2). 상태 컬럼·Badge 없음(D-15).
 * 설명은 `textOrDash` 결과를 정렬 accessor로 써서 "-"도 문자열 정렬에 포함된다(FR-013).
 * 단일 선택은 useMultiSelect 미지정(029·030 선례). 초기 정렬 없음·10건·1페이지. ColDef.size 미지정.
 */
export default function OpenstackSecurityGroupTable({
  groups,
  searchApplied,
  pageResetKey,
  rowSelection,
  setRowSelection,
}: OpenstackSecurityGroupTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo<ColDef<OsSecurityGroup>[]>(
    () => [
      { id: 'deploymentZone', header: ZONE, accessorKey: 'deploymentZone' },
      {
        id: 'name',
        header: NAME,
        accessorKey: 'name',
        cell: ({ row }: { row: TableRow<OsSecurityGroup> }) => <TruncatedText text={row.original.name} />,
      },
      {
        id: 'description',
        header: DESCRIPTION,
        accessorFn: (row: OsSecurityGroup) => textOrDash(row.description),
        cell: ({ row }: { row: TableRow<OsSecurityGroup> }) => <TruncatedText text={textOrDash(row.original.description)} />,
      },
    ],
    [],
  )

  return (
    <Table
      columns={columns}
      data={groups as OsSecurityGroup[]}
      totalCount={groups.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      emptyMessage={searchApplied ? EMPTY_SEARCH_MESSAGE : EMPTY_LIST_MESSAGE}
    />
  )
}
