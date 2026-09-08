import { useMemo } from 'react'
import {
  CellCheckbox,
  HeaderCheckbox,
  Table,
  type ColDef,
  type HeaderCheckboxProps,
  type PaginationState,
  type RowSelection,
  type Sorting,
  type TableRow,
} from '@innogrid/ui'
import type { AppliedPolicyQuery } from '../model/alarmQuery'
import type { AlarmPolicyListItemViewModel } from '../types/alarm'
import AlarmLevelBadge from './AlarmLevelBadge'

interface AlarmPolicyTableProps {
  items: AlarmPolicyListItemViewModel[]
  totalCount: number
  pagination: PaginationState
  onPaginationChange: (pagination: PaginationState) => void
  sort: AppliedPolicyQuery['sort']
  onSortChange: (sort: AppliedPolicyQuery['sort']) => void
  isLoading: boolean
  isError: boolean
  errorMessage: string
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
}

/**
 * 알람 정책 목록 테이블 (Figma 10:31004 — 헤더 10:32638, 행 10:32649). 체크박스 다중 선택.
 *
 * ALARM-API-UI-DIFF-013 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 8컬럼(정책명·역할·배포영역·유형·기준·레벨·알림 방식·생성자…)·클라이언트 페이징·전 컬럼 정렬
 * Swagger: getPolicies 항목에 channels(알림 방식)·updatedAt·description 없음. 서버 페이징, sort 기본 createdAt,desc(허용 필드 미기재)
 * 처리: 알림 방식 컬럼을 목록에서 제외(하단 패널 상세 KV 에서 표시, "-" 로 채우지 않음). 서버 페이징 controlled, 정렬은 생성 일시만
 * 제한: 목록 API 가 channels 를 추가하면 컬럼 복원. 정렬 허용 필드 실측 후 확장
 */
export default function AlarmPolicyTable({
  items,
  totalCount,
  pagination,
  onPaginationChange,
  sort,
  onSortChange,
  isLoading,
  isError,
  errorMessage,
  rowSelection,
  setRowSelection,
}: AlarmPolicyTableProps) {
  const columns = useMemo<ColDef<AlarmPolicyListItemViewModel>[]>(
    () => [
      {
        id: 'select',
        size: 45,
        enableSorting: false,
        // 파라미터 타입 명시 — 설치본이 tanstack 타입 의존을 선언하지 않아 추론 불가(007 기록).
        header: ({ table }: HeaderCheckboxProps<AlarmPolicyListItemViewModel>) => <HeaderCheckbox table={table} />,
        cell: ({ row }: { row: TableRow<AlarmPolicyListItemViewModel> }) => <CellCheckbox row={row} />,
        meta: { enableTooltip: false },
      },
      { id: 'name', header: '정책명', accessorKey: 'name', enableSorting: false },
      { id: 'role', header: '역할', accessorKey: 'role', enableSorting: false },
      { id: 'deployZone', header: '배포영역', accessorKey: 'deployZone', enableSorting: false },
      { id: 'resourceType', header: '대상 자원 유형', accessorKey: 'resourceType', enableSorting: false },
      { id: 'criterion', header: '기준', accessorKey: 'criterion', enableSorting: false },
      {
        id: 'level',
        header: '알람 레벨',
        accessorKey: 'level',
        enableSorting: false,
        cell: ({ row }: { row: TableRow<AlarmPolicyListItemViewModel> }) => <AlarmLevelBadge level={row.original.level} />,
        meta: { enableTooltip: false },
      },
      { id: 'creator', header: '생성자', accessorKey: 'creator', enableSorting: false },
      { id: 'createdAt', header: '생성 일시', accessorKey: 'createdAtText', enableSorting: true },
    ],
    [],
  )

  const sorting: Sorting = sort === null ? [] : [{ id: sort.column, desc: sort.direction === 'desc' }]
  const handleSortingChange: React.Dispatch<React.SetStateAction<Sorting>> = (updater) => {
    const next = typeof updater === 'function' ? updater(sorting) : updater
    const first = next.find((item: Sorting[number]) => item.id === 'createdAt')
    onSortChange(first === undefined ? null : { column: 'createdAt', direction: first.desc ? 'desc' : 'asc' })
  }
  const handlePaginationChange: React.Dispatch<React.SetStateAction<PaginationState>> = (updater) => {
    onPaginationChange(typeof updater === 'function' ? updater(pagination) : updater)
  }

  return (
    <Table
      useMultiSelect
      columns={columns}
      data={items}
      totalCount={totalCount}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={handleSortingChange}
      pagination={pagination}
      setPagination={handlePaginationChange}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      emptyMessage="검색 결과가 없습니다."
    />
  )
}
