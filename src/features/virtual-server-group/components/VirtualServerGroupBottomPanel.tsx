import { useMemo } from 'react'
import { Badge, Button, Table, Tabs, type ColDef, type TableRow } from '@innogrid/ui'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import {
  enabledBadgeColor,
  enabledLabel,
  statusBadgeColor,
  textOrDash,
  statusLabel,
} from '../model/virtualServerGroupPresentation'
import type { VirtualServer, VirtualServerGroup } from '../types/virtualServerGroup'

interface MemberReadonlyTableProps {
  members: VirtualServer[]
  connectionTextOf: (virtualServerId: string) => string
}

/** 하단 패널 가상서버 탭 — 체크박스 없는 읽기 전용 6컬럼(ui-contract §2) */
function MemberReadonlyTable({ members, connectionTextOf }: MemberReadonlyTableProps) {
  const columns = useMemo<ColDef<VirtualServer>[]>(
    () => [
      { id: 'host', header: 'Host', accessorKey: 'host' },
      { id: 'name', header: '가상서버명', accessorKey: 'name' },
      { id: 'ip', header: 'IP', accessorFn: (row: VirtualServer) => row.ipAddresses.join(', ') },
      {
        id: 'connection',
        header: '연결 (IP:PORT)',
        enableSorting: false,
        accessorFn: (row: VirtualServer) => connectionTextOf(row.id),
      },
      {
        id: 'status',
        header: '상태',
        accessorFn: (row: VirtualServer) => statusLabel(row.status),
        cell: ({ row }: { row: TableRow<VirtualServer> }) => (
          <Badge color={statusBadgeColor(row.original.status)}>
            {statusLabel(row.original.status)}
          </Badge>
        ),
      },
      { id: 'createdAt', header: '생성 일시', accessorKey: 'createdAt' },
    ],
    [connectionTextOf],
  )

  return (
    <div className="grid h-[260px]">
      <Table
        columns={columns}
        data={members}
        totalCount={members.length}
        getRowId={(row) => row.id}
        usePagination={false}
        emptyMessage="소속된 가상서버가 없습니다."
      />
    </div>
  )
}

interface VirtualServerGroupBottomPanelProps {
  group: VirtualServerGroup
  members: VirtualServer[]
  connectionTextOf: (virtualServerId: string) => string
  onClickDetail: (group: VirtualServerGroup) => void
}

/**
 * Row 선택 시 하단 패널 (Figma 1:41376 — 탭 상세·가상서버·행위 이력 + 우측 상세 보기).
 * Tabs에는 우측 슬롯이 없어 버튼을 절대 배치로 얹는다(014 선례).
 * 설치본 Tabs는 외부 value 변경으로 내부 활성 인덱스를 갱신하지 않으므로
 * 선택 그룹이 바뀔 때 탭을 '상세'로 되돌리려면 페이지가 key={group.id}로 재마운트한다.
 * 행위 이력은 컬럼·데이터 미확정 → EmptyTabContent(spec Clarification Q3).
 */
export default function VirtualServerGroupBottomPanel({
  group,
  members,
  connectionTextOf,
  onClickDetail,
}: VirtualServerGroupBottomPanelProps) {
  const detailItems = [
    { label: '배포영역', value: group.deploymentZone },
    { label: '가상서버 그룹명', value: group.name },
    { label: '설명', value: textOrDash(group.description) },
    {
      label: '사용 여부',
      value: <Badge color={enabledBadgeColor(group.enabled)}>{enabledLabel(group.enabled)}</Badge>,
    },
    { label: '생성자', value: group.createdBy },
    { label: '생성 일시', value: group.createdAt },
  ]

  return (
    <div className="relative">
      <Tabs
        labels={['상세', '가상서버', '행위 이력']}
        components={[
          <div key="detail" className="pt-2">
            <KeyValueTable items={detailItems} />
          </div>,
          <div key="members" className="pt-2">
            <MemberReadonlyTable members={members} connectionTextOf={connectionTextOf} />
          </div>,
          <EmptyTabContent key="history" />,
        ]}
      />
      <div className="absolute right-0 top-0">
        <Button color="tertiary" onClick={() => onClickDetail(group)}>
          상세 보기
        </Button>
      </div>
    </div>
  )
}
