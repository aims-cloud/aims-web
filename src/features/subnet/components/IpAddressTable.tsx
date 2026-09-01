import { useMemo } from 'react'
import {
  Badge,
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
import openstackIcon from '../assets/openstack.png'
import type { IpAddressViewModel } from '../types/subnet'

/** 상태 값 → 표시 라벨 (Figma에 확인된 상태는 "할당됨"뿐 — spec Assumptions). */
const STATUS_LABELS: Record<IpAddressViewModel['status'], string> = {
  allocated: '할당됨',
}

interface IpAddressTableProps {
  /** 검색이 적용된 목록 — 필터링은 상세 페이지가 수행한다(research R-04). */
  ipAddresses: IpAddressViewModel[]
  /** 검색 조건 존재 여부. 데이터 없음과 결과 없음 문구 구분에만 쓴다. */
  searchApplied: boolean
  /** 다중 선택 상태(FR-025 — useMultiSelect). */
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
}

/**
 * 서브넷 상세의 IP 주소 테이블 (Figma 1:52989 헤더·1:52998 행).
 * 다중 선택은 MCP 문서의 다중 선택 예제 구성을 그대로 따른다
 * (useMultiSelect + select 컬럼 HeaderCheckbox/CellCheckbox).
 * 상태는 Badge 칩, 자원 종류는 커밋된 OpenStack 아이콘(R-08),
 * 할당된 자원은 링크 스타일 텍스트로 표시하되 이동은 없다(clarification Q3).
 */
export default function IpAddressTable({
  ipAddresses,
  searchApplied,
  rowSelection,
  setRowSelection,
}: IpAddressTableProps) {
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
        accessorFn: (row: IpAddressViewModel) => STATUS_LABELS[row.status],
        // 상태 칩 — 'important'가 Figma 칩_상태값의 초록(#DDFAD6/#31AB17)과 일치한다
        // (설치본 main.css 대조로 판정, research R-10a).
        cell: ({ row }: { row: TableRow<IpAddressViewModel> }) => {
          // row.original을 명시 타입으로 받는다 — 설치본이 @tanstack/react-table
          // 타입 의존을 선언하지 않아 original이 any로 평가된다(인덱싱 시 TS7053).
          const ipAddress: IpAddressViewModel = row.original
          return <Badge color="important">{STATUS_LABELS[ipAddress.status]}</Badge>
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
        accessorFn: (row: IpAddressViewModel) => row.resourceType ?? '-',
        cell: ({ row }: { row: TableRow<IpAddressViewModel> }) =>
          row.original.resourceType === 'openstack' ? (
            <span className="flex items-center gap-1.5">
              <img src={openstackIcon} alt="OpenStack" className="size-4" />
              openstack
            </span>
          ) : (
            '-'
          ),
      },
      {
        id: 'resourceName',
        header: '할당된 자원',
        accessorFn: (row: IpAddressViewModel) => row.resourceName ?? '-',
        // 링크 스타일 표시만 — 대상 자원 화면이 없어 클릭 이동은 없다(Q3, FR-024).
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
      emptyMessage={searchApplied ? '검색 결과가 없습니다.' : '등록된 IP 주소가 없습니다.'}
    />
  )
}
