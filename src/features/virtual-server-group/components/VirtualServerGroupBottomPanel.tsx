import { useMemo } from 'react'
import { Badge, Button, Table, Tabs, type ColDef, type TableRow } from '@innogrid/ui'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import {
  connectionsText,
  enabledBadgeColor,
  enabledLabel,
  statusBadgeColor,
  textOrDash,
  statusLabel,
} from '../model/virtualServerGroupPresentation'
import type { GroupMember, VirtualServerGroup } from '../types/virtualServerGroup'

interface MemberReadonlyTableProps {
  members: GroupMember[]
  isLoading: boolean
  isError: boolean
  errorMessage?: string
}

/** 하단 패널 가상서버 탭 — 체크박스 없는 읽기 전용 5컬럼(VSG-API-UI-DIFF-005: 생성 일시 없음) */
function MemberReadonlyTable({ members, isLoading, isError, errorMessage }: MemberReadonlyTableProps) {
  const columns = useMemo<ColDef<GroupMember>[]>(
    () => [
      { id: 'host', header: 'Host', accessorFn: (row: GroupMember) => (row.host === '' ? '-' : row.host) },
      { id: 'name', header: '가상서버명', accessorKey: 'name' },
      { id: 'ip', header: 'IP', accessorFn: (row: GroupMember) => (row.ip === '' ? '-' : row.ip) },
      { id: 'connection', header: '연결 (IP:PORT)', enableSorting: false, accessorFn: connectionsText },
      {
        id: 'status',
        header: '상태',
        accessorFn: (row: GroupMember) => statusLabel(row.status),
        cell: ({ row }: { row: TableRow<GroupMember> }) => (
          <Badge color={statusBadgeColor(row.original.status)}>{statusLabel(row.original.status)}</Badge>
        ),
      },
    ],
    [],
  )

  return (
    <div className="grid h-[260px]">
      <Table
        columns={columns}
        data={members}
        totalCount={members.length}
        getRowId={(row) => row.memberId}
        usePagination={false}
        isLoading={isLoading}
        isError={isError}
        errorMessage={errorMessage}
        emptyMessage="소속된 가상서버가 없습니다."
      />
    </div>
  )
}

interface VirtualServerGroupBottomPanelProps {
  group: VirtualServerGroup
  /** GET /servers query 결과 — 페이지가 내린다(컴포넌트는 훅을 호출하지 않음) */
  members: GroupMember[]
  membersLoading: boolean
  membersError: boolean
  membersErrorMessage?: string
  onClickDetail: (group: VirtualServerGroup) => void
}

/**
 * Row 선택 시 하단 패널 (Figma 1:41376 — 탭 상세·가상서버·행위 이력 + 우측 상세 보기).
 * Tabs에는 우측 슬롯이 없어 버튼을 절대 배치로 얹는다(014 선례). 선택 그룹 변경 시 페이지가 key={group.id}로 재마운트.
 * VSG-API-UI-DIFF-012: 행위 이력은 API(/histories)가 있어도 탭 디자인 미확정 → EmptyTabContent 유지(요청 없음).
 */
export default function VirtualServerGroupBottomPanel({
  group,
  members,
  membersLoading,
  membersError,
  membersErrorMessage,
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
    { label: '생성자', value: textOrDash(group.createdBy) },
    { label: '생성 일시', value: textOrDash(group.createdAt) },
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
            <MemberReadonlyTable
              members={members}
              isLoading={membersLoading}
              isError={membersError}
              errorMessage={membersErrorMessage}
            />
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
