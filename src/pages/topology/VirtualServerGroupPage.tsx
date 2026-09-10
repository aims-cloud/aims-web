import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTableSelection, type RowSelection } from '@innogrid/ui'
import { vsgErrorMessage } from '../../features/virtual-server-group/api/vsgQueries'
import VirtualServerGroupBottomPanel from '../../features/virtual-server-group/components/VirtualServerGroupBottomPanel'
import VirtualServerGroupDeleteDialog from '../../features/virtual-server-group/components/VirtualServerGroupDeleteDialog'
import VirtualServerGroupFormModal from '../../features/virtual-server-group/components/VirtualServerGroupFormModal'
import VirtualServerGroupTable from '../../features/virtual-server-group/components/VirtualServerGroupTable'
import VirtualServerGroupToolbar from '../../features/virtual-server-group/components/VirtualServerGroupToolbar'
import {
  useCreateGroup,
  useDeleteGroup,
  useUpdateGroup,
} from '../../features/virtual-server-group/hooks/useVsgMutations'
import {
  useDeployZonesQuery,
  useGroupMembersQuery,
  useGroupsQuery,
} from '../../features/virtual-server-group/hooks/useVsgQueries'
import { draftFromGroup, emptyGroupDraft } from '../../features/virtual-server-group/model/virtualServerGroupForm'
import { matchesGroupSearch } from '../../features/virtual-server-group/model/virtualServerGroupSearch'
import type { GroupInput, VirtualServerGroup } from '../../features/virtual-server-group/types/virtualServerGroup'

const BASE_PATH = '/topology/virtual-server-group'
const EMPTY_GROUPS: VirtualServerGroup[] = []

type FormModalState = { mode: 'create' } | { mode: 'edit'; target: VirtualServerGroup }

/**
 * 토폴로지 > 가상서버 그룹 목록 (Figma 1:33413, specs/022 US1·US2, Phase 2 API 연동).
 * VSG-API-UI-DIFF-015: repository/useSyncExternalStore 대신 TanStack Query. 화면 상태(검색·선택·페이지·모달)는 로컬.
 * VSG-API-UI-DIFF-002: listGroups는 파라미터가 없어 검색·정렬·페이지네이션을 클라이언트에서 전체 목록 대상으로 수행한다.
 */
export default function VirtualServerGroupPage() {
  const navigate = useNavigate()
  const groupsQuery = useGroupsQuery()
  const groups = groupsQuery.data ?? EMPTY_GROUPS

  const { rowSelection, setRowSelection } = useTableSelection()
  const [searchKeyword, setSearchKeyword] = useState('')
  const [pageResetKey, setPageResetKey] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const [formModal, setFormModal] = useState<FormModalState | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<VirtualServerGroup | null>(null)

  // 참조 고정 — 매 렌더 새 배열이면 tanstack Table이 pageIndex를 리셋한다(013 선례).
  const filtered = useMemo(
    () => groups.filter((group) => matchesGroupSearch(group, searchKeyword)),
    [groups, searchKeyword],
  )
  const searchApplied = searchKeyword.trim() !== ''

  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  const selectedGroup = filtered.find((group) => group.id === selectedId) ?? null

  // 선택 Row가 검색·삭제·재조회로 사라지면 선택 상태도 정리한다.
  useEffect(() => {
    if (selectedId !== null && selectedGroup === null && !groupsQuery.isPending) {
      setRowSelection({})
    }
  }, [selectedId, selectedGroup, groupsQuery.isPending, setRowSelection])

  // 같은 Row 재클릭은 선택 유지 — 함수 updater가 만든 빈 선택만 무시한다(014·015 검증).
  const setRowSelectionKeepingCurrent: typeof setRowSelection = (updater) => {
    setRowSelection((prev: RowSelection) => {
      if (typeof updater !== 'function') return updater
      const next = updater(prev)
      return Object.values(next).some(Boolean) ? next : prev
    })
  }

  // 하단 패널 가상서버 탭 — 선택 그룹의 servers query(컴포넌트는 훅을 호출하지 않고 props로 받는다)
  const membersQuery = useGroupMembersQuery(selectedGroup?.id ?? '', selectedGroup !== null)
  const zonesQuery = useDeployZonesQuery(formModal !== null)

  const createGroup = useCreateGroup()
  const updateGroup = useUpdateGroup(formModal?.mode === 'edit' ? formModal.target.id : '')
  const deleteGroup = useDeleteGroup()

  const onViewMap = useCallback((groupId: string) => navigate(`${BASE_PATH}/${groupId}/network-map`), [navigate])

  const handleSearch = (keyword: string) => {
    setSearchKeyword(keyword)
    setRowSelection({})
    setPageResetKey((key) => key + 1)
  }

  /** VSG-API-UI-DIFF-021: 새로고침 = list refetch + 화면 상태 초기화(FR-006 개정) */
  const handleRefresh = () => {
    setSearchKeyword('')
    setRowSelection({})
    setPageResetKey((key) => key + 1)
    setRefreshKey((key) => key + 1)
    void groupsQuery.refetch()
  }

  const openForm = (next: FormModalState) => {
    createGroup.reset()
    updateGroup.reset()
    setFormModal(next)
  }

  const handleSubmitForm = (input: GroupInput) => {
    if (formModal === null) return
    if (formModal.mode === 'create') {
      createGroup.mutate(input, {
        onSuccess: (created) => {
          setSearchKeyword('')
          setRowSelection({ [created.id]: true })
          setFormModal(null)
        },
      })
    } else {
      updateGroup.mutate(input, { onSuccess: () => setFormModal(null) })
    }
  }

  const handleConfirmDelete = (group: VirtualServerGroup) => {
    deleteGroup.mutate(group.id, {
      onSuccess: () => {
        setRowSelection({})
        setDeleteTarget(null)
      },
    })
  }

  const formPending = createGroup.isPending || updateGroup.isPending
  // VSG-API-UI-DIFF-020: memberCount>0이면 변경 불가, memberCount 부재 시에도 추측 없이 잠근다
  const editTarget = formModal?.mode === 'edit' ? formModal.target : null
  const editZoneLocked = editTarget !== null && (editTarget.memberCount === undefined || editTarget.memberCount > 0)
  const editZoneLockedReason =
    editTarget?.memberCount === undefined
      ? '소속 가상서버 수를 확인할 수 없어 배포영역을 변경할 수 없습니다.'
      : '소속 가상서버가 있어 배포영역을 변경할 수 없습니다.'

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <VirtualServerGroupToolbar
        key={`toolbar-${refreshKey}`}
        hasSelection={selectedGroup !== null}
        onCreate={() => openForm({ mode: 'create' })}
        onEdit={() => {
          if (selectedGroup !== null) openForm({ mode: 'edit', target: selectedGroup })
        }}
        onDelete={() => {
          deleteGroup.reset()
          setDeleteTarget(selectedGroup)
        }}
        onSearch={handleSearch}
        onRefresh={handleRefresh}
        isRefreshing={groupsQuery.isFetching}
      />
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다 — 행 42px×10+헤더+페이징 */}
      <div className="grid h-[520px] shrink-0">
        <VirtualServerGroupTable
          key={`table-${refreshKey}`}
          groups={filtered}
          searchApplied={searchApplied}
          pageResetKey={pageResetKey}
          rowSelection={rowSelection}
          setRowSelection={setRowSelectionKeepingCurrent}
          onViewMap={onViewMap}
          isLoading={groupsQuery.isPending}
          isError={groupsQuery.isError}
          errorMessage={groupsQuery.isError ? vsgErrorMessage(groupsQuery.error) : undefined}
        />
      </div>
      {selectedGroup === null ? (
        <div className="flex min-h-[120px] items-center justify-center text-[13px] text-gray-300">
          그룹을 선택하면 상세 정보가 표시됩니다.
        </div>
      ) : (
        <VirtualServerGroupBottomPanel
          key={selectedGroup.id}
          group={selectedGroup}
          members={membersQuery.data ?? []}
          membersLoading={membersQuery.isPending}
          membersError={membersQuery.isError}
          membersErrorMessage={membersQuery.isError ? vsgErrorMessage(membersQuery.error) : undefined}
          onClickDetail={(group) => navigate(`${BASE_PATH}/${group.id}`)}
        />
      )}
      {formModal !== null && (
        <VirtualServerGroupFormModal
          mode={formModal.mode}
          initial={formModal.mode === 'edit' ? draftFromGroup(formModal.target) : emptyGroupDraft()}
          deploymentZones={zonesQuery.data ?? []}
          zonesLoading={zonesQuery.isPending}
          zonesError={zonesQuery.isError}
          zoneLocked={editZoneLocked}
          zoneLockedReason={editZoneLockedReason}
          isSubmitting={formPending}
          onClose={() => setFormModal(null)}
          onSubmit={handleSubmitForm}
        />
      )}
      <VirtualServerGroupDeleteDialog
        target={deleteTarget}
        isPending={deleteGroup.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
