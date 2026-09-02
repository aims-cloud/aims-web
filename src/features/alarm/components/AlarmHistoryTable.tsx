import { useMemo } from 'react'
import { Button, Table, useTablePagination, useTableSort, type ColDef, type TableRow } from '@innogrid/ui'
import type {
  AlarmChannel,
  AlarmHistoryItemViewModel,
  TransmissionEntryViewModel,
} from '../types/alarm'
import AlarmLevelBadge from './AlarmLevelBadge'
import TransmissionSubTable from './TransmissionSubTable'

/** 링크 시각만 재현 — 목적지 미정의로 이동하지 않는다(008 FR-026 선례). */
function LinkText({ children }: { children: string }) {
  return <span className="truncate text-[13px] font-medium text-status-positive">{children}</span>
}

interface AlarmHistoryTableProps {
  items: AlarmHistoryItemViewModel[]
  /** 필터·검색 적용 여부 — 빈 상태 문구 분기(TBL-FEEDBACK-SWITCH) */
  filterActive: boolean
  onOpenAck: (item: AlarmHistoryItemViewModel) => void
  onOpenAckHistory: (item: AlarmHistoryItemViewModel) => void
  onOpenMessage: (
    item: AlarmHistoryItemViewModel,
    entry: TransmissionEntryViewModel,
    channel: AlarmChannel,
  ) => void
}

/**
 * 알람 발생 이력 테이블 (Figma 10:22537 — 헤더 10:23964, 행 10:23978, 확장 10:24004).
 * 확장 행은 Table 내장 기능(TBL-INTERACTION-EXPAND: useExpand·getRowCanExpand·
 * renderSubComponent)을 사용하고, 트리거는 Figma대로 "알림 전송 이력" 셀의
 * 숫자 링크 버튼이 담당한다(row.toggleExpanded — 전용 화살표 컬럼 없음).
 */
export default function AlarmHistoryTable({
  items,
  filterActive,
  onOpenAck,
  onOpenAckHistory,
  onOpenMessage,
}: AlarmHistoryTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const columns = useMemo<ColDef<AlarmHistoryItemViewModel>[]>(
    () => [
      { id: 'occurredAt', header: '발생 일시', accessorKey: 'occurredAtText', size: 180 },
      {
        id: 'level',
        header: '알람 레벨',
        accessorKey: 'level',
        size: 130,
        cell: ({ row }: { row: TableRow<AlarmHistoryItemViewModel> }) => <AlarmLevelBadge level={row.original.level} />,
        meta: { enableTooltip: false },
      },
      { id: 'resourceType', header: '대상 자원 유형', accessorKey: 'resourceType' },
      {
        id: 'resourceName',
        header: '대상 자원',
        accessorKey: 'resourceName',
        cell: ({ row }: { row: TableRow<AlarmHistoryItemViewModel> }) => <LinkText>{row.original.resourceName}</LinkText>,
      },
      { id: 'criterion', header: '기준', accessorKey: 'criterion' },
      { id: 'observedValue', header: '관측값', accessorKey: 'observedValue', size: 120 },
      { id: 'role', header: '역할', accessorKey: 'role' },
      { id: 'deployZone', header: '배포영역', accessorKey: 'deployZone' },
      {
        id: 'policyName',
        header: '정책명',
        accessorKey: 'policyName',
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
            className="text-[13px] font-medium text-status-positive"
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

  return (
    <Table
      columns={columns}
      data={items}
      totalCount={items.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      useExpand
      getRowCanExpand={(row) => row.original.transmissions.length > 0}
      renderSubComponent={(row) => (
        <TransmissionSubTable
          entries={row.original.transmissions}
          onOpenMessage={(entry, channel) => onOpenMessage(row.original, entry, channel)}
        />
      )}
      emptyMessage={filterActive ? '검색 결과가 없습니다.' : '발생한 알람이 없습니다.'}
    />
  )
}
