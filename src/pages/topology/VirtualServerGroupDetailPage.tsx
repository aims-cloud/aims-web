import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge, Button, Loading, Tabs, useTableSelection } from '@innogrid/ui'
import { GROUP_ID_PATTERN, classifyVsgError, vsgErrorMessage } from '../../features/virtual-server-group/api/vsgQueries'
import GroupMemberTable from '../../features/virtual-server-group/components/GroupMemberTable'
import GroupMemberToolbar from '../../features/virtual-server-group/components/GroupMemberToolbar'
import MemberDetachDialog from '../../features/virtual-server-group/components/MemberDetachDialog'
import VirtualServerGroupDeleteDialog from '../../features/virtual-server-group/components/VirtualServerGroupDeleteDialog'
import VirtualServerGroupFormModal from '../../features/virtual-server-group/components/VirtualServerGroupFormModal'
import VirtualServerPickerModal from '../../features/virtual-server-group/components/VirtualServerPickerModal'
import {
  useAddMembers,
  useDeleteGroup,
  useRemoveMembers,
  useUpdateGroup,
  type RemoveMembersResult,
} from '../../features/virtual-server-group/hooks/useVsgMutations'
import {
  useCandidatesQuery,
  useDeployZonesQuery,
  useGroupMembersQuery,
  useGroupQuery,
  useNetworkMapQuery,
} from '../../features/virtual-server-group/hooks/useVsgQueries'
import { draftFromGroup } from '../../features/virtual-server-group/model/virtualServerGroupForm'
import {
  enabledBadgeColor,
  enabledLabel,
  textOrDash,
} from '../../features/virtual-server-group/model/virtualServerGroupPresentation'
import { matchesVirtualServerSearch } from '../../features/virtual-server-group/model/virtualServerGroupSearch'
import { countEdgesTouching } from '../../features/virtual-server-group/model/virtualServerGroupSelectors'
import type {
  GroupInput,
  GroupMember,
  VirtualServerGroup,
} from '../../features/virtual-server-group/types/virtualServerGroup'
import ContentCard from '../../shared/components/ContentCard'
import EmptyTabContent from '../../shared/components/EmptyTabContent'
import KeyValueTable from '../../shared/components/KeyValueTable'

const BASE_PATH = '/topology/virtual-server-group'
const EMPTY_MEMBERS: GroupMember[] = []

interface NotFoundProps {
  message: string
}

function GroupUnavailable({ message }: NotFoundProps) {
  return (
    <div className="flex flex-col items-start gap-3 px-6 pb-6">
      <p className="text-[13px] text-gray-600">{message}</p>
      <Link to={BASE_PATH} className="text-[13px] text-status-positive underline">
        목록으로 이동
      </Link>
    </div>
  )
}

/**
 * 가상서버 그룹 상세 (Figma 1:51354, specs/022 US3, Phase 2 API 연동).
 * URL 직접 진입 지원 — VSG-API-UI-DIFF-022: 숫자 아닌 id·404는 "찾을 수 없음", 403은 권한 안내, 그 외 오류 + 다시 시도.
 * VSG-API-UI-DIFF-015: 데이터는 query, 화면 상태는 로컬. 컴포넌트는 훅을 호출하지 않고 props로 받는다.
 */
export default function VirtualServerGroupDetailPage() {
  const { groupId = '' } = useParams()
  const navigate = useNavigate()
  const validId = GROUP_ID_PATTERN.test(groupId)

  const groupQuery = useGroupQuery(groupId)
  const membersQuery = useGroupMembersQuery(groupId)
  const networkMapQuery = useNetworkMapQuery(groupId)

  const [isEditOpen, setIsEditOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<VirtualServerGroup | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [detachTargets, setDetachTargets] = useState<GroupMember[] | null>(null)
  const [detachResult, setDetachResult] = useState<RemoveMembersResult | null>(null)
  const [memberSearch, setMemberSearch] = useState('')
  const [pageResetKey, setPageResetKey] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const { rowSelection: memberSelection, setRowSelection: setMemberSelection } = useTableSelection()

  const candidatesQuery = useCandidatesQuery(groupId, pickerOpen)
  const zonesQuery = useDeployZonesQuery(isEditOpen)
  const updateGroup = useUpdateGroup(groupId)
  const deleteGroup = useDeleteGroup()
  const addMembers = useAddMembers(groupId)
  const removeMembers = useRemoveMembers(groupId)

  const members = membersQuery.data ?? EMPTY_MEMBERS
  const filteredMembers = useMemo(
    () => members.filter((server) => matchesVirtualServerSearch(server, memberSearch)),
    [members, memberSearch],
  )
  const checkedMembers = useMemo(
    () => members.filter((server) => memberSelection[server.memberId] === true),
    [members, memberSelection],
  )

  if (!validId) return <GroupUnavailable message="존재하지 않는 가상서버 그룹입니다." />
  if (groupQuery.isPending) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loading size="large" />
      </div>
    )
  }
  if (groupQuery.isError) {
    const kind = classifyVsgError(groupQuery.error)
    if (kind === 'not-found') return <GroupUnavailable message="존재하지 않는 가상서버 그룹입니다." />
    if (kind === 'forbidden') return <GroupUnavailable message="이 가상서버 그룹을 조회할 권한이 없습니다." />
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p role="alert" className="text-[13px] text-red-500">
          {vsgErrorMessage(groupQuery.error)}
        </p>
        <Button color="secondary" onClick={() => void groupQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    )
  }
  const group = groupQuery.data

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

  const handleSubmitEdit = (input: GroupInput) => {
    updateGroup.mutate(input, { onSuccess: () => setIsEditOpen(false) })
  }

  const handleConfirmDelete = (target: VirtualServerGroup) => {
    deleteGroup.mutate(target.id, {
      onSuccess: () => {
        setDeleteTarget(null)
        navigate(BASE_PATH)
      },
    })
  }

  const handleConfirmAdd = (serverIds: string[]) => {
    addMembers.mutate(serverIds, { onSuccess: () => setPickerOpen(false) })
  }

  /** VSG-API-UI-DIFF-025: 순차 해제, 첫 실패 중단. 결과는 다이얼로그가 표시하고 성공분은 invalidate로 반영 */
  const handleConfirmDetach = (targets: GroupMember[]) => {
    removeMembers.mutate(
      targets.map((server) => server.memberId),
      {
        onSuccess: (result) => {
          setMemberSelection({})
          if (result.failed === null) {
            setDetachTargets(null)
            setDetachResult(null)
          } else {
            setDetachResult(result)
          }
        },
      },
    )
  }

  const closeDetach = () => {
    setDetachTargets(null)
    setDetachResult(null)
  }

  const handleMemberSearch = (keyword: string) => {
    setMemberSearch(keyword)
    setPageResetKey((key) => key + 1)
  }

  /** 검색·체크·페이지 초기화 + servers 재조회 */
  const handleMemberRefresh = () => {
    setMemberSearch('')
    setMemberSelection({})
    setPageResetKey((key) => key + 1)
    setRefreshKey((key) => key + 1)
    void membersQuery.refetch()
  }

  // VSG-API-UI-DIFF-010: 해제 다이얼로그 간선 개수는 network-map 캐시 기준, 캐시 없으면 미표시
  const detachEdgeCount =
    detachTargets === null || networkMapQuery.data === undefined
      ? null
      : countEdgesTouching(
          networkMapQuery.data.edges,
          detachTargets.map((server) => server.serverId),
        )

  // VSG-API-UI-DIFF-020·028: 배포영역 변경은 memberCount===0일 때만. 부재 시 잠금(추측 금지)
  const zoneLocked = group.memberCount === undefined || group.memberCount > 0
  const zoneLockedReason =
    group.memberCount === undefined
      ? '소속 가상서버 수를 확인할 수 없어 배포영역을 변경할 수 없습니다.'
      : '소속 가상서버가 있어 배포영역을 변경할 수 없습니다.'

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <div className="flex items-center gap-1.5">
        <Button
          color="secondary"
          onClick={() => {
            updateGroup.reset()
            setIsEditOpen(true)
          }}
        >
          편집
        </Button>
        <Button
          color="secondary"
          onClick={() => {
            deleteGroup.reset()
            setDeleteTarget(group)
          }}
        >
          삭제
        </Button>
        {/* VSG-API-UI-DIFF-027: 액션 드롭다운은 디자인·API 대응 없음 → 비활성 유지 */}
        <Button color="secondary" variant="iconNext" disabled title="메뉴 항목 확인 필요">
          액션
        </Button>
      </div>
      <ContentCard title="상세 정보">
        <KeyValueTable items={detailItems} />
      </ContentCard>
      <div className="flex flex-col pt-2">
        <Tabs
          labels={['가상서버', '행위 이력']}
          components={[
            <div key="members" className="flex flex-col gap-4 pt-2">
              <GroupMemberToolbar
                key={`toolbar-${refreshKey}`}
                checkedCount={checkedMembers.length}
                onAdd={() => {
                  addMembers.reset()
                  setPickerOpen(true)
                }}
                onDetach={() => {
                  removeMembers.reset()
                  setDetachResult(null)
                  setDetachTargets(checkedMembers)
                }}
                onSearch={handleMemberSearch}
                onRefresh={handleMemberRefresh}
                isRefreshing={membersQuery.isFetching}
              />
              {/* 세로 스크롤 페이지 — 가상 스크롤 Table에 확정 높이를 준다(005 선례) */}
              <div className="grid h-[520px]">
                <GroupMemberTable
                  key={`table-${refreshKey}`}
                  members={filteredMembers}
                  rowSelection={memberSelection}
                  setRowSelection={setMemberSelection}
                  pageResetKey={pageResetKey}
                  searchApplied={memberSearch.trim() !== ''}
                  isLoading={membersQuery.isPending}
                  isError={membersQuery.isError}
                  errorMessage={membersQuery.isError ? vsgErrorMessage(membersQuery.error) : undefined}
                />
              </div>
            </div>,
            // VSG-API-UI-DIFF-012: /histories API 존재하나 탭 디자인 미확정 → empty 유지, 요청 없음
            <EmptyTabContent key="history" />,
          ]}
        />
      </div>
      {isEditOpen && (
        <VirtualServerGroupFormModal
          mode="edit"
          initial={draftFromGroup(group)}
          deploymentZones={zonesQuery.data ?? []}
          zonesLoading={zonesQuery.isPending}
          zonesError={zonesQuery.isError}
          zoneLocked={zoneLocked}
          zoneLockedReason={zoneLockedReason}
          isSubmitting={updateGroup.isPending}
          onClose={() => setIsEditOpen(false)}
          onSubmit={handleSubmitEdit}
        />
      )}
      <VirtualServerGroupDeleteDialog
        target={deleteTarget}
        isPending={deleteGroup.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
      {pickerOpen && (
        <VirtualServerPickerModal
          candidates={candidatesQuery.data ?? []}
          isLoading={candidatesQuery.isPending || candidatesQuery.isFetching}
          isError={candidatesQuery.isError}
          errorMessage={candidatesQuery.isError ? vsgErrorMessage(candidatesQuery.error) : undefined}
          onRefresh={() => void candidatesQuery.refetch()}
          isSubmitting={addMembers.isPending}
          onConfirm={handleConfirmAdd}
          onClose={() => setPickerOpen(false)}
        />
      )}
      <MemberDetachDialog
        targets={detachTargets}
        edgeCount={detachEdgeCount}
        isPending={removeMembers.isPending}
        result={detachResult}
        onConfirm={handleConfirmDetach}
        onClose={closeDetach}
      />
    </div>
  )
}
