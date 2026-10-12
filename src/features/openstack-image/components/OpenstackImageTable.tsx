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
import {
  EMPTY_LIST_MESSAGE,
  EMPTY_SEARCH_MESSAGE,
  formatSize,
  visibilityLabel,
  yesNo,
} from '../model/openstackImagePresentation'
import type { OsImage } from '../types/openstackImage'
import ImageStatusBadge from './ImageStatusBadge'

interface OpenstackImageTableProps {
  /** 검색이 적용된 목록 — 필터링은 페이지가 useMemo로 사전 수행한다 */
  images: readonly OsImage[]
  searchApplied: boolean
  /** 증가 시 1페이지로 이동 */
  pageResetKey: number
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
}

/**
 * 이미지 목록 테이블 (Figma 611:18339 — 7컬럼 균등 폭, 모든 헤더 정렬 아이콘, 상태 Badge, 선택 행 하이라이트,
 * specs/030 contracts/ui-contract.md §2.2).
 * 정렬 accessor는 원시 값(크기 MB 숫자, 보호됨 1/0), 셀만 포맷한다(D-8). 단일 선택은 useMultiSelect 미지정(029 선례).
 * 긴 이미지명은 truncate + title로 전체 이름을 노출한다(R-10). 초기 정렬 없음·10건·1페이지. ColDef.size 미지정.
 */
export default function OpenstackImageTable({
  images,
  searchApplied,
  pageResetKey,
  rowSelection,
  setRowSelection,
}: OpenstackImageTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo<ColDef<OsImage>[]>(
    () => [
      { id: 'deploymentZone', header: '배포영역', accessorKey: 'deploymentZone' },
      {
        id: 'name',
        header: '가상서버 이미지명',
        accessorKey: 'name',
        cell: ({ row }: { row: TableRow<OsImage> }) => (
          <span title={row.original.name} className="block truncate">
            {row.original.name}
          </span>
        ),
      },
      {
        id: 'status',
        header: '상태',
        accessorKey: 'status',
        cell: ({ row }: { row: TableRow<OsImage> }) => <ImageStatusBadge status={row.original.status} />,
      },
      { id: 'diskFormat', header: '디스크 포맷', accessorKey: 'diskFormat' },
      {
        id: 'sizeMb',
        header: '크기',
        accessorKey: 'sizeMb',
        cell: ({ row }: { row: TableRow<OsImage> }) => formatSize(row.original.sizeMb),
      },
      {
        id: 'visibility',
        header: '가시성',
        accessorKey: 'visibility',
        cell: ({ row }: { row: TableRow<OsImage> }) => visibilityLabel(row.original.visibility),
      },
      {
        id: 'isProtected',
        header: '보호됨',
        accessorFn: (row: OsImage) => (row.isProtected ? 1 : 0),
        cell: ({ row }: { row: TableRow<OsImage> }) => yesNo(row.original.isProtected),
      },
    ],
    [],
  )

  return (
    <Table
      columns={columns}
      data={images as OsImage[]}
      totalCount={images.length}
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
