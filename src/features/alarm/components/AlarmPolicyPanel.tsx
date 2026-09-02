import { useState } from 'react'
import { useTableSelection } from '@innogrid/ui'
import type { AlarmPolicyViewModel, PolicySearchColumn } from '../types/alarm'
import { ALARM_HISTORY, ALARM_POLICIES } from '../model/fixtures'
import { matchesPolicyFilter } from '../model/listFilters'
import AlarmPolicyTable from './AlarmPolicyTable'
import AlarmPolicyToolbar from './AlarmPolicyToolbar'
import PolicyBottomPanel from './PolicyBottomPanel'
import PolicyDeleteDialog from './PolicyDeleteDialog'

interface AlarmPolicyPanelProps {
  onNavigateCreate: () => void
  onNavigateEdit: (policyId: string) => void
  onNavigateClone: (policyId: string) => void
  onNavigateDetail: (policyId: string) => void
}

/**
 * 알람 정책 탭 패널 (Figma 10:31004 — 툴바+다중 선택 테이블+하단 패널).
 * 005 NetworkZonePage 패턴(페이지 수준 사전 필터·toolbarKey 재마운트·하단 패널)을 따른다.
 * 생성·편집·복제·삭제는 순수 UI 데모 — 목록 데이터 불변(FR-016, R-06).
 */
export default function AlarmPolicyPanel({
  onNavigateCreate,
  onNavigateEdit,
  onNavigateClone,
  onNavigateDetail,
}: AlarmPolicyPanelProps) {
  const { rowSelection, setRowSelection } = useTableSelection()
  const [role, setRole] = useState<string | null>(null)
  const [zone, setZone] = useState<string | null>(null)
  const [searchColumn, setSearchColumn] = useState<PolicySearchColumn>(null)
  const [keyword, setKeyword] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<AlarmPolicyViewModel | null>(null)
  const [toolbarKey, setToolbarKey] = useState(0)

  const selectedIds = Object.keys(rowSelection).filter((id) => rowSelection[id])
  const selectedPolicy =
    selectedIds.length === 1 ? (ALARM_POLICIES.find((policy) => policy.id === selectedIds[0]) ?? null) : null

  const filter = { role, deployZone: zone, searchColumn, keyword }
  const filtered = ALARM_POLICIES.filter((policy) => matchesPolicyFilter(policy, filter))
  const filterActive = role !== null || zone !== null || keyword.trim() !== ''

  const handleRefresh = () => {
    setRole(null)
    setZone(null)
    setSearchColumn(null)
    setKeyword('')
    setRowSelection({})
    setToolbarKey((key) => key + 1)
  }

  return (
    <div className="flex flex-col gap-4">
      <AlarmPolicyToolbar
        key={toolbarKey}
        hasSingleSelection={selectedPolicy !== null}
        onClickCreate={onNavigateCreate}
        onClickEdit={() => {
          if (selectedPolicy !== null) onNavigateEdit(selectedPolicy.id)
        }}
        onClickClone={() => {
          if (selectedPolicy !== null) onNavigateClone(selectedPolicy.id)
        }}
        onClickDelete={() => setDeleteTarget(selectedPolicy)}
        onChangeRole={setRole}
        onChangeZone={setZone}
        onChangeSearchColumn={setSearchColumn}
        onSearch={setKeyword}
        onClickRefresh={handleRefresh}
      />
      <div className="grid h-[520px]">
        <AlarmPolicyTable
          policies={filtered}
          filterActive={filterActive}
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
        />
      </div>
      {selectedPolicy !== null && (
        <PolicyBottomPanel
          policy={selectedPolicy}
          histories={ALARM_HISTORY.filter((item) => item.policyName === selectedPolicy.name)}
          onClickDetail={(policy) => onNavigateDetail(policy.id)}
        />
      )}
      <PolicyDeleteDialog
        target={deleteTarget}
        onConfirm={() => {
          setDeleteTarget(null)
          setRowSelection({})
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
