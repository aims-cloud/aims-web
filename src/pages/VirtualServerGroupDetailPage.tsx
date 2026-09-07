import { useCallback, useMemo, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge, Button, Tabs, useTableSelection } from '@innogrid/ui'
import GroupMemberTable from '../features/virtual-server-group/components/GroupMemberTable'
import GroupMemberToolbar from '../features/virtual-server-group/components/GroupMemberToolbar'
import MemberDetachDialog from '../features/virtual-server-group/components/MemberDetachDialog'
import VirtualServerGroupDeleteDialog from '../features/virtual-server-group/components/VirtualServerGroupDeleteDialog'
import VirtualServerGroupFormModal from '../features/virtual-server-group/components/VirtualServerGroupFormModal'
import VirtualServerPickerModal from '../features/virtual-server-group/components/VirtualServerPickerModal'
import { draftFromGroup } from '../features/virtual-server-group/model/virtualServerGroupForm'
import {
  enabledBadgeColor,
  enabledLabel,
  textOrDash,
} from '../features/virtual-server-group/model/virtualServerGroupPresentation'
import { matchesVirtualServerSearch } from '../features/virtual-server-group/model/virtualServerGroupSearch'
import {
  countEdgesTouching,
  selectCandidates,
  selectConnectionText,
  selectDeploymentZones,
  selectGroup,
  selectMembers,
} from '../features/virtual-server-group/model/virtualServerGroupSelectors'
import { fixtureVirtualServerGroupRepository } from '../features/virtual-server-group/repository/fixtureVirtualServerGroupRepository'
import type { VirtualServerGroupRepository } from '../features/virtual-server-group/repository/virtualServerGroupRepository'
import type {
  GroupInput,
  VirtualServer,
  VirtualServerGroup,
} from '../features/virtual-server-group/types/virtualServerGroup'
import ContentCard from '../shared/components/ContentCard'
import EmptyTabContent from '../shared/components/EmptyTabContent'
import KeyValueTable from '../shared/components/KeyValueTable'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(contracts §4). */
const virtualServerGroupRepository: VirtualServerGroupRepository = fixtureVirtualServerGroupRepository

const BASE_PATH = '/topology/virtual-server-group'

/**
 * 가상서버 그룹 상세 (Figma 1:51354, specs/022 US3).
 * 직접 URL 진입을 지원하며 미존재·삭제된 groupId는 안내와 목록 링크를 표시한다(ui-contract §1).
 */
export default function VirtualServerGroupDetailPage() {
  const { groupId = '' } = useParams()
  const navigate = useNavigate()
  const snapshot = useSyncExternalStore(
    virtualServerGroupRepository.subscribe,
    virtualServerGroupRepository.getSnapshot,
  )
  const group = selectGroup(snapshot, groupId)

  const [isEditOpen, setIsEditOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<VirtualServerGroup | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [detachTargets, setDetachTargets] = useState<VirtualServer[] | null>(null)
  const [memberSearch, setMemberSearch] = useState('')
  const [pageResetKey, setPageResetKey] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const { rowSelection: memberSelection, setRowSelection: setMemberSelection } = useTableSelection()

  const members = useMemo(() => selectMembers(snapshot, groupId), [snapshot, groupId])
  const filteredMembers = useMemo(
    () => members.filter((server) => matchesVirtualServerSearch(server, memberSearch)),
    [members, memberSearch],
  )
  const connectionTextOf = useCallback(
    (virtualServerId: string) => selectConnectionText(snapshot, groupId, virtualServerId),
    [snapshot, groupId],
  )
  const checkedMembers = useMemo(
    () => members.filter((server) => memberSelection[server.id] === true),
    [members, memberSelection],
  )

  if (group === undefined) {
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p className="text-[13px] text-gray-600">존재하지 않는 가상서버 그룹입니다.</p>
        <Link to={BASE_PATH} className="text-[13px] text-status-positive underline">
          목록으로 이동
        </Link>
      </div>
    )
  }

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

  const handleSubmitEdit = (input: GroupInput) => {
    virtualServerGroupRepository.updateGroup(group.id, input)
    setIsEditOpen(false)
  }

  const handleConfirmDelete = (target: VirtualServerGroup) => {
    virtualServerGroupRepository.removeGroup(target.id)
    setDeleteTarget(null)
    navigate(BASE_PATH)
  }

  const handleConfirmAdd = (ids: string[]) => {
    virtualServerGroupRepository.addMembers(group.id, ids)
    setPickerOpen(false)
  }

  const handleConfirmDetach = (targets: VirtualServer[]) => {
    virtualServerGroupRepository.removeMembers(
      group.id,
      targets.map((server) => server.id),
    )
    setMemberSelection({})
    setDetachTargets(null)
  }

  const handleMemberSearch = (keyword: string) => {
    setMemberSearch(keyword)
    setPageResetKey((key) => key + 1)
  }

  /** 검색·체크·페이지만 초기화 — repository는 변하지 않는다 */
  const handleMemberRefresh = () => {
    setMemberSearch('')
    setMemberSelection({})
    setPageResetKey((key) => key + 1)
    setRefreshKey((key) => key + 1)
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <div className="flex items-center gap-1.5">
        <Button color="secondary" onClick={() => setIsEditOpen(true)}>
          편집
        </Button>
        <Button color="secondary" onClick={() => setDeleteTarget(group)}>
          삭제
        </Button>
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
                onAdd={() => setPickerOpen(true)}
                onDetach={() => setDetachTargets(checkedMembers)}
                onSearch={handleMemberSearch}
                onRefresh={handleMemberRefresh}
              />
              {/* 세로 스크롤 페이지 — 가상 스크롤 Table에 확정 높이를 준다(005 선례) */}
              <div className="grid h-[520px]">
                <GroupMemberTable
                  key={`table-${refreshKey}`}
                  members={filteredMembers}
                  connectionTextOf={connectionTextOf}
                  rowSelection={memberSelection}
                  setRowSelection={setMemberSelection}
                  pageResetKey={pageResetKey}
                  searchApplied={memberSearch.trim() !== ''}
                />
              </div>
            </div>,
            <EmptyTabContent key="history" />,
          ]}
        />
      </div>
      {isEditOpen && (
        <VirtualServerGroupFormModal
          mode="edit"
          initial={draftFromGroup(group)}
          deploymentZones={selectDeploymentZones(snapshot)}
          zoneLocked={members.length > 0}
          onClose={() => setIsEditOpen(false)}
          onSubmit={handleSubmitEdit}
        />
      )}
      <VirtualServerGroupDeleteDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
      {pickerOpen && (
        <VirtualServerPickerModal
          candidates={selectCandidates(snapshot, group.id)}
          onConfirm={handleConfirmAdd}
          onClose={() => setPickerOpen(false)}
        />
      )}
      <MemberDetachDialog
        targets={detachTargets}
        edgeCount={
          detachTargets === null
            ? 0
            : countEdgesTouching(
                snapshot,
                group.id,
                detachTargets.map((server) => server.id),
              )
        }
        onConfirm={handleConfirmDetach}
        onClose={() => setDetachTargets(null)}
      />
    </div>
  )
}
