import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTableSelection, type RowSelection } from '@innogrid/ui'
import VirtualServerGroupBottomPanel from '../features/virtual-server-group/components/VirtualServerGroupBottomPanel'
import VirtualServerGroupDeleteDialog from '../features/virtual-server-group/components/VirtualServerGroupDeleteDialog'
import VirtualServerGroupFormModal from '../features/virtual-server-group/components/VirtualServerGroupFormModal'
import VirtualServerGroupTable from '../features/virtual-server-group/components/VirtualServerGroupTable'
import VirtualServerGroupToolbar from '../features/virtual-server-group/components/VirtualServerGroupToolbar'
import { draftFromGroup, emptyGroupDraft } from '../features/virtual-server-group/model/virtualServerGroupForm'
import { matchesGroupSearch } from '../features/virtual-server-group/model/virtualServerGroupSearch'
import {
  selectConnectionText,
  selectDeploymentZones,
  selectMembers,
} from '../features/virtual-server-group/model/virtualServerGroupSelectors'
import { fixtureVirtualServerGroupRepository } from '../features/virtual-server-group/repository/fixtureVirtualServerGroupRepository'
import type { VirtualServerGroupRepository } from '../features/virtual-server-group/repository/virtualServerGroupRepository'
import type { GroupInput, VirtualServerGroup } from '../features/virtual-server-group/types/virtualServerGroup'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(contracts §4). */
const virtualServerGroupRepository: VirtualServerGroupRepository = fixtureVirtualServerGroupRepository

const BASE_PATH = '/topology/virtual-server-group'

type FormModalState = { mode: 'create' } | { mode: 'edit'; target: VirtualServerGroup }

/**
 * 토폴로지 > 가상서버 그룹 목록 (Figma 1:33413, specs/022 US1·US2).
 * 저장 데이터는 repository 스냅샷을 useSyncExternalStore로 구독하고,
 * 화면 상태(검색·선택·페이지·모달)는 로컬 useState로 둔다(research R-5).
 */
export default function VirtualServerGroupPage() {
  const navigate = useNavigate()
  const snapshot = useSyncExternalStore(
    virtualServerGroupRepository.subscribe,
    virtualServerGroupRepository.getSnapshot,
  )
  const { rowSelection, setRowSelection } = useTableSelection()
  const [searchKeyword, setSearchKeyword] = useState('')
  const [pageResetKey, setPageResetKey] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const [formModal, setFormModal] = useState<FormModalState | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<VirtualServerGroup | null>(null)

  // 참조 고정 — 매 렌더 새 배열이면 tanstack Table이 pageIndex를 리셋한다(013 선례).
  const filtered = useMemo(
    () => snapshot.groups.filter((group) => matchesGroupSearch(group, searchKeyword)),
    [snapshot.groups, searchKeyword],
  )
  const searchApplied = searchKeyword.trim() !== ''

  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  const selectedGroup = filtered.find((group) => group.id === selectedId) ?? null

  // 선택 Row가 검색·삭제로 사라지면 선택 상태도 정리한다.
  useEffect(() => {
    if (selectedId !== null && selectedGroup === null) {
      setRowSelection({})
    }
  }, [selectedId, selectedGroup, setRowSelection])

  // 같은 Row 재클릭은 선택 유지 — 함수 updater가 만든 빈 선택만 무시한다(014·015 검증).
  const setRowSelectionKeepingCurrent: typeof setRowSelection = (updater) => {
    setRowSelection((prev: RowSelection) => {
      if (typeof updater !== 'function') return updater
      const next = updater(prev)
      return Object.values(next).some(Boolean) ? next : prev
    })
  }

  const selectedMembers = useMemo(
    () => (selectedGroup === null ? [] : selectMembers(snapshot, selectedGroup.id)),
    [snapshot, selectedGroup],
  )
  const connectionTextOf = useCallback(
    (virtualServerId: string) =>
      selectedGroup === null ? '-' : selectConnectionText(snapshot, selectedGroup.id, virtualServerId),
    [snapshot, selectedGroup],
  )
  const onViewMap = useCallback(
    (groupId: string) => navigate(`${BASE_PATH}/${groupId}/network-map`),
    [navigate],
  )

  const handleSearch = (keyword: string) => {
    setSearchKeyword(keyword)
    setRowSelection({})
    setPageResetKey((key) => key + 1)
  }

  /** 새로고침 — 화면 상태만 초기화. repository(fixture)는 건드리지 않는다(FR-006). */
  const handleRefresh = () => {
    setSearchKeyword('')
    setRowSelection({})
    setPageResetKey((key) => key + 1)
    setRefreshKey((key) => key + 1)
  }

  const handleSubmitForm = (input: GroupInput) => {
    if (formModal === null) return
    if (formModal.mode === 'create') {
      const created = virtualServerGroupRepository.createGroup(input)
      setSearchKeyword('')
      setRowSelection({ [created.id]: true })
    } else {
      virtualServerGroupRepository.updateGroup(formModal.target.id, input)
    }
    setFormModal(null)
  }

  const handleConfirmDelete = (group: VirtualServerGroup) => {
    virtualServerGroupRepository.removeGroup(group.id)
    setRowSelection({})
    setDeleteTarget(null)
  }

  const editZoneLocked =
    formModal?.mode === 'edit' && selectMembers(snapshot, formModal.target.id).length > 0

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <VirtualServerGroupToolbar
        key={`toolbar-${refreshKey}`}
        hasSelection={selectedGroup !== null}
        onCreate={() => setFormModal({ mode: 'create' })}
        onEdit={() => {
          if (selectedGroup !== null) setFormModal({ mode: 'edit', target: selectedGroup })
        }}
        onDelete={() => setDeleteTarget(selectedGroup)}
        onSearch={handleSearch}
        onRefresh={handleRefresh}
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
          members={selectedMembers}
          connectionTextOf={connectionTextOf}
          onClickDetail={(group) => navigate(`${BASE_PATH}/${group.id}`)}
        />
      )}
      {formModal !== null && (
        <VirtualServerGroupFormModal
          mode={formModal.mode}
          initial={formModal.mode === 'edit' ? draftFromGroup(formModal.target) : emptyGroupDraft()}
          deploymentZones={selectDeploymentZones(snapshot)}
          zoneLocked={editZoneLocked}
          onClose={() => setFormModal(null)}
          onSubmit={handleSubmitForm}
        />
      )}
      <VirtualServerGroupDeleteDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
