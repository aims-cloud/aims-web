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
import type { AlarmPolicyViewModel } from '../types/alarm'
import AlarmLevelBadge from './AlarmLevelBadge'

interface AlarmPolicyTableProps {
  /** 필터·검색이 적용된 목록 — 필터링은 패널이 수행한다(R-11b 선례). */
  policies: AlarmPolicyViewModel[]
  filterActive: boolean
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
}

/**
 * 알람 정책 목록 테이블 (Figma 10:31004 — 헤더 10:32638, 행 10:32649).
 * 체크박스 다중 선택(useMultiSelect + Header/CellCheckbox — 007 IpAddressTable 선례).
 */
export default function AlarmPolicyTable({
  policies,
  filterActive,
  rowSelection,
  setRowSelection,
}: AlarmPolicyTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const columns = useMemo<ColDef<AlarmPolicyViewModel>[]>(
    () => [
      {
        id: 'select',
        size: 45,
        // 파라미터 타입 명시 — 설치본이 tanstack 타입 의존을 선언하지 않아 추론 불가(007 기록).
        header: ({ table }: HeaderCheckboxProps<AlarmPolicyViewModel>) => <HeaderCheckbox table={table} />,
        cell: ({ row }: { row: TableRow<AlarmPolicyViewModel> }) => <CellCheckbox row={row} />,
        meta: { enableTooltip: false },
      },
      { id: 'name', header: '정책명', accessorKey: 'name' },
      { id: 'role', header: '역할', accessorKey: 'role' },
      { id: 'deployZone', header: '배포영역', accessorKey: 'deployZone' },
      { id: 'resourceType', header: '대상 자원 유형', accessorKey: 'resourceType' },
      { id: 'criterion', header: '기준', accessorKey: 'criterion' },
      {
        id: 'level',
        header: '알람 레벨',
        accessorKey: 'level',
        cell: ({ row }: { row: TableRow<AlarmPolicyViewModel> }) => (
          <AlarmLevelBadge level={row.original.level} />
        ),
        meta: { enableTooltip: false },
      },
      { id: 'creator', header: '생성자', accessorKey: 'creator' },
      { id: 'createdAt', header: '생성 일시', accessorKey: 'createdAtText' },
    ],
    [],
  )

  return (
    <Table
      useMultiSelect
      columns={columns}
      data={policies}
      totalCount={policies.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      emptyMessage={filterActive ? '검색 결과가 없습니다.' : '등록된 알람 정책이 없습니다.'}
    />
  )
}
