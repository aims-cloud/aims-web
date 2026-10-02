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
import {
  DISABLED_TITLE_UNDEFINED,
  EMPTY_LIST_MESSAGE,
  EMPTY_SEARCH_MESSAGE,
  powerStateBadgeColor,
  serverStatusBadgeColor,
  textOrDash,
  yesNo,
} from '../model/openstackServerPresentation'
import type { OsServer } from '../types/openstackServer'

interface OpenstackServerTableProps {
  /** 검색이 적용된 목록 — 필터링은 페이지가 useMemo로 사전 수행한다(plan D-4) */
  servers: readonly OsServer[]
  searchApplied: boolean
  /** 증가 시 1페이지로 이동 */
  pageResetKey: number
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
}

/**
 * 가상서버 목록 테이블 (Figma 606:179133 — 12컬럼, 헤더 정렬 아이콘, 선택 행 하이라이트,
 * specs/028 contracts/ui-contract.md §2.2).
 * 단일 선택은 rowSelection만 넘기고 useMultiSelect를 지정하지 않는다(022 선례).
 * 초기 정렬 없음·10건·1페이지(clarify Q2). 모니터링 상세보기 컬럼은 정렬 없음·비활성 버튼(FR-015·018).
 */
export default function OpenstackServerTable({
  servers,
  searchApplied,
  pageResetKey,
  rowSelection,
  setRowSelection,
}: OpenstackServerTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo<ColDef<OsServer>[]>(
    () => [
      { id: 'deploymentZone', header: '배포영역', accessorKey: 'deploymentZone' },
      { id: 'name', header: '가상서버명', accessorKey: 'name' },
      { id: 'alias', header: '별칭', accessorFn: (row: OsServer) => textOrDash(row.alias) },
      { id: 'ipAddress', header: 'IP주소', accessorKey: 'ipAddress' },
      {
        id: 'status',
        header: '상태',
        accessorKey: 'status',
        meta: { enableTooltip: false },
        cell: ({ row }: { row: TableRow<OsServer> }) => (
          <Badge color={serverStatusBadgeColor(row.original.status)}>{row.original.status}</Badge>
        ),
      },
      {
        id: 'powerState',
        header: '전원 상태',
        accessorKey: 'powerState',
        meta: { enableTooltip: false },
        cell: ({ row }: { row: TableRow<OsServer> }) => (
          <Badge color={powerStateBadgeColor(row.original.powerState)}>{row.original.powerState}</Badge>
        ),
      },
      {
        id: 'locked',
        header: '잠금',
        accessorFn: (row: OsServer) => (row.locked ? 1 : 0),
        cell: ({ row }: { row: TableRow<OsServer> }) => yesNo(row.original.locked),
      },
      { id: 'imageName', header: '이미지명', accessorKey: 'imageName' },
      { id: 'flavorName', header: '사양', accessorKey: 'flavorName' },
      { id: 'availabilityZone', header: '가용 구역', accessorKey: 'availabilityZone' },
      // 12컬럼 균등 폭에서 생성 일시가 말줄임될 수 있다 — Table 기본 셀 툴팁이 전체 값을 보여준다(ColDef size는 설치본 Table이 반영하지 않음을 실측)
      { id: 'createdAt', header: '생성 일시', accessorKey: 'createdAt' },
      {
        id: 'monitoring',
        header: '모니터링 상세보기',
        enableSorting: false,
        meta: { enableTooltip: false },
        cell: () => (
          // Table 내장 skip 속성 — 셀 내부 클릭은 Row 선택을 발생시키지 않는다
          <div data-skip-row-click="">
            <Button size="small" color="tertiary" disabled title={DISABLED_TITLE_UNDEFINED}>
              상세보기
            </Button>
          </div>
        ),
      },
    ],
    [],
  )

  return (
    <Table
      columns={columns}
      data={servers as OsServer[]}
      totalCount={servers.length}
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
