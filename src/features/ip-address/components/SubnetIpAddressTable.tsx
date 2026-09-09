import { useMemo } from 'react'
import {
  CellCheckbox,
  HeaderCheckbox,
  Table,
  useTablePagination,
  useTableSort,
  type ColDef,
  type HeaderCheckboxProps,
  type RowSelection,
  type TableRow,
} from '@innogrid/ui'
import openstackIcon from '../../../shared/assets/openstack.png'
import type { IpAddressViewModel } from '../types/ipAddress'
import IpStatusBadge from './IpStatusBadge'

interface SubnetIpAddressTableProps {
  /** 검색이 적용된 목록 — 필터링은 서브넷 상세 페이지가 수행한다(research R-04). */
  ipAddresses: IpAddressViewModel[]
  /** 검색 조건 존재 여부. 데이터 없음과 결과 없음 문구 구분에만 쓴다. */
  searchApplied: boolean
  /** 다중 선택 상태(useMultiSelect). */
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
  /** 서버 조회 상태(006 Phase 2). 007 화면은 기본값 */
  isLoading?: boolean
  isError?: boolean
  errorMessage?: string
}

/**
 * 서브넷 상세의 IP 주소 탭 테이블 (Figma 1:52989 헤더·1:52998 행 — 006에서 이관·개명).
 * IP 주소 목록 페이지의 테이블과는 컬럼 구성·표현이 달라 별도로 유지한다(007 R-01).
 */
export default function SubnetIpAddressTable({
  ipAddresses,
  searchApplied,
  rowSelection,
  setRowSelection,
  isLoading = false,
  isError = false,
  errorMessage,
}: SubnetIpAddressTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const columns = useMemo<ColDef<IpAddressViewModel>[]>(
    () => [
      {
        id: 'select',
        size: 45,
        // 파라미터 타입 명시: @innogrid/ui가 @tanstack/react-table 타입 의존을
        // 선언하지 않아 콜백 시그니처가 추론되지 않는다(설치본 결함).
        header: ({ table }: HeaderCheckboxProps<IpAddressViewModel>) => (
          <HeaderCheckbox table={table} />
        ),
        cell: ({ row }: { row: TableRow<IpAddressViewModel> }) => <CellCheckbox row={row} />,
        meta: { enableTooltip: false },
      },
      { id: 'ip', header: 'IP 주소', accessorKey: 'ip' },
      {
        id: 'status',
        header: '상태',
        accessorFn: (row: IpAddressViewModel) => row.status,
        cell: ({ row }: { row: TableRow<IpAddressViewModel> }) => {
          const ipAddress: IpAddressViewModel = row.original
          return <IpStatusBadge status={ipAddress.status} statusRaw={ipAddress.statusRaw} />
        },
        meta: { enableTooltip: false },
      },
      {
        id: 'macAddress',
        header: 'MAC 주소',
        accessorFn: (row: IpAddressViewModel) => row.macAddress ?? '-',
      },
      {
        id: 'resourceType',
        header: '자원 종류',
        accessorFn: (row: IpAddressViewModel) => row.resourceKind ?? '-',
        // SUBNET-API-UI-DIFF-015: 아이콘은 플랫폼(openstack), 텍스트는 서버 자원 종류 원문(INSTANCE 등)
        cell: ({ row }: { row: TableRow<IpAddressViewModel> }) =>
          row.original.resourceType === 'openstack' ? (
            <span className="flex items-center gap-1.5">
              <img src={openstackIcon} alt="OpenStack" className="size-4" />
              {row.original.resourceKind ?? 'openstack'}
            </span>
          ) : (
            '-'
          ),
      },
      {
        id: 'resourceName',
        header: '할당된 자원',
        accessorFn: (row: IpAddressViewModel) => row.resourceName ?? '-',
        // 링크 스타일 표시만 — 대상 자원 화면이 없어 클릭 이동은 없다(승계 결정).
        cell: ({ row }: { row: TableRow<IpAddressViewModel> }) =>
          row.original.resourceName !== null ? (
            <span className="truncate text-status-positive">{row.original.resourceName}</span>
          ) : (
            '-'
          ),
      },
      {
        id: 'alias',
        header: '별칭',
        accessorFn: (row: IpAddressViewModel) => row.alias ?? '-',
      },
      {
        id: 'portGroup',
        header: '연결된 포트 그룹',
        accessorFn: (row: IpAddressViewModel) => row.portGroup ?? '-',
      },
      {
        id: 'description',
        header: '설명',
        accessorFn: (row: IpAddressViewModel) => row.description ?? '-',
      },
      { id: 'createdAt', header: '생성 일시', accessorKey: 'createdAt' },
      { id: 'updatedAt', header: '수정 일시', accessorKey: 'updatedAt' },
    ],
    [],
  )

  return (
    <Table
      useMultiSelect
      columns={columns}
      data={ipAddresses}
      totalCount={ipAddresses.length}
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
      emptyMessage={searchApplied ? '검색 결과가 없습니다.' : '등록된 IP 주소가 없습니다.'}
    />
  )
}
