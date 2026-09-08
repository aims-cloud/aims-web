import { useMemo } from 'react'
import { Button, Table, type ColDef, type PaginationState, type Sorting, type TableRow } from '@innogrid/ui'
import type { AppliedHistoryQuery } from '../model/alarmQuery'
import type { AlarmChannel, AlarmHistoryItemViewModel } from '../types/alarm'
import AlarmLevelBadge from './AlarmLevelBadge'
import TransmissionSubTable from './TransmissionSubTable'

/** 링크 시각만 재현 — 목적지 미정의로 이동하지 않는다(008 FR-026 선례). */
function LinkText({ children }: { children: string }) {
  return <span className="truncate text-[13px] font-medium text-status-positive">{children}</span>
}

interface AlarmHistoryTableProps {
  /** 현재 페이지 항목 — 서버가 필터·정렬·페이징한 결과 */
  items: AlarmHistoryItemViewModel[]
  /** 서버 totalElements */
  totalCount: number
  /** 0-based pageIndex (applied.page - 1) */
  pagination: PaginationState
  onPaginationChange: (pagination: PaginationState) => void
  sort: AppliedHistoryQuery['sort']
  onSortChange: (sort: AppliedHistoryQuery['sort']) => void
  isLoading: boolean
  isError: boolean
  errorMessage: string
  onOpenAck: (item: AlarmHistoryItemViewModel) => void
  onOpenAckHistory: (item: AlarmHistoryItemViewModel) => void
  onOpenMessage: (alarmId: string, deliveryId: string, channel: AlarmChannel) => void
}

/**
 * 알람 발생 이력 테이블 (Figma 10:22537 — 헤더 10:23964, 행 10:23978, 확장 10:24004).
 * 확장 행은 Table 내장 기능(useExpand·getRowCanExpand·renderSubComponent)을 쓰고,
 * 트리거는 Figma대로 "알림 전송 이력" 셀의 숫자 링크 버튼이 담당한다.
 *
 * ALARM-API-UI-DIFF-001 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 클라이언트 페이징·전 컬럼(발생 일시~정책명) 정렬 (Phase 1)
 * Swagger: getHistories 서버 페이징(page 1-based·totalElements)·sort '{필드},{asc|desc}' 기본 occurredAt,desc, 허용 필드 미기재
 * 처리: useClientPagination 제거, pagination/sorting controlled(pageIndex+1 → page), totalCount=totalElements.
 *       정렬은 발생 일시(occurredAt)만 활성, 나머지 컬럼 enableSorting:false
 * 제한: 허용 필드 실측(403 해소) 후 정렬 컬럼 확장. 현재 페이지 데이터만 보유하며 클라이언트 재정렬·재필터 없음
 */
export default function AlarmHistoryTable({
  items,
  totalCount,
  pagination,
  onPaginationChange,
  sort,
  onSortChange,
  isLoading,
  isError,
  errorMessage,
  onOpenAck,
  onOpenAckHistory,
  onOpenMessage,
}: AlarmHistoryTableProps) {
  const columns = useMemo<ColDef<AlarmHistoryItemViewModel>[]>(
    () => [
      { id: 'occurredAt', header: '발생 일시', accessorKey: 'occurredAtText', size: 180, enableSorting: true },
      {
        id: 'level',
        header: '알람 레벨',
        accessorKey: 'level',
        size: 130,
        enableSorting: false,
        cell: ({ row }: { row: TableRow<AlarmHistoryItemViewModel> }) => <AlarmLevelBadge level={row.original.level} />,
        meta: { enableTooltip: false },
      },
      { id: 'resourceType', header: '대상 자원 유형', accessorKey: 'resourceType', enableSorting: false },
      {
        id: 'resourceName',
        header: '대상 자원',
        accessorKey: 'resourceName',
        enableSorting: false,
        cell: ({ row }: { row: TableRow<AlarmHistoryItemViewModel> }) => <LinkText>{row.original.resourceName}</LinkText>,
      },
      { id: 'criterion', header: '기준', accessorKey: 'criterion', enableSorting: false },
      { id: 'observedValue', header: '관측값', accessorKey: 'observedValue', size: 120, enableSorting: false },
      { id: 'role', header: '역할', accessorKey: 'role', enableSorting: false },
      { id: 'deployZone', header: '배포영역', accessorKey: 'deployZone', enableSorting: false },
      {
        id: 'policyName',
        header: '정책명',
        accessorKey: 'policyName',
        enableSorting: false,
        cell: ({ row }: { row: TableRow<AlarmHistoryItemViewModel> }) => <LinkText>{row.original.policyName}</LinkText>,
      },
      {
        id: 'transmissions',
        header: '알림 전송 이력',
        size: 120,
        enableSorting: false,
        meta: { enableTooltip: false },
        cell: ({ row }: { row: TableRow<AlarmHistoryItemViewModel> }) => (
          <button
            type="button"
            className="text-[13px] font-medium text-status-positive disabled:text-gray-300"
            disabled={row.original.transmissionCount === 0}
            onClick={() => row.toggleExpanded()}
          >
            {row.original.transmissionCount}
          </button>
        ),
      },
      {
        id: 'ack',
        header: '알람 확인',
        size: 104,
        enableSorting: false,
        meta: { enableTooltip: false },
        cell: ({ row }: { row: TableRow<AlarmHistoryItemViewModel> }) =>
          row.original.ack.status === 'unacked' ? (
            <Button color="secondary" size="small" onClick={() => onOpenAck(row.original)}>
              미확인
            </Button>
          ) : (
            <Button color="tertiary" size="small" onClick={() => onOpenAckHistory(row.original)}>
              확인
            </Button>
          ),
      },
    ],
    [onOpenAck, onOpenAckHistory],
  )

  const sorting: Sorting = sort === null ? [] : [{ id: sort.column, desc: sort.direction === 'desc' }]
  const handleSortingChange: React.Dispatch<React.SetStateAction<Sorting>> = (updater) => {
    const next = typeof updater === 'function' ? updater(sorting) : updater
    const first = next.find((item: Sorting[number]) => item.id === 'occurredAt')
    onSortChange(first === undefined ? null : { column: 'occurredAt', direction: first.desc ? 'desc' : 'asc' })
  }
  const handlePaginationChange: React.Dispatch<React.SetStateAction<PaginationState>> = (updater) => {
    onPaginationChange(typeof updater === 'function' ? updater(pagination) : updater)
  }

  return (
    <Table
      columns={columns}
      data={items}
      totalCount={totalCount}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={handleSortingChange}
      pagination={pagination}
      setPagination={handlePaginationChange}
      useExpand
      getRowCanExpand={(row) => row.original.transmissionCount > 0}
      renderSubComponent={(row) => (
        <TransmissionSubTable
          alarmId={row.original.id}
          onOpenMessage={(deliveryId, channel) => onOpenMessage(row.original.id, deliveryId, channel)}
        />
      )}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      emptyMessage="검색 결과가 없습니다."
    />
  )
}
