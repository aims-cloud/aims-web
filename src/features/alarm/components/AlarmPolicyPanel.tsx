import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useTableSelection } from '@innogrid/ui'
import { findOptionByValue } from '../api/alarmMapper'
import {
  alarmErrorMessage,
  alarmKeys,
  toOptionSelectState,
  useAlarmPolicies,
  useAreaOptions,
  useDeletePolicies,
  useDuplicatePolicy,
  useRoleOptions,
} from '../api/alarmQueries'
import { useSyncFilterWithOptions } from './useSyncFilterWithOptions'
import { initialPolicyQuery, withPolicyFilter, withPolicyPage, type AlarmScope, type AppliedPolicyQuery } from '../model/alarmQuery'
import type { AlarmPolicyListItemViewModel } from '../types/alarm'
import AlarmPolicyTable from './AlarmPolicyTable'
import AlarmPolicyToolbar from './AlarmPolicyToolbar'
import PolicyBottomPanel from './PolicyBottomPanel'
import PolicyDeleteDialog from './PolicyDeleteDialog'

interface AlarmPolicyPanelProps {
  onNavigateCreate: () => void
  onNavigateEdit: (policyId: string) => void
  /** 복제 API 로 생성된 새 정책의 편집 마법사로 이동(from=duplicate) */
  onNavigateDuplicated: (newPolicyId: string) => void
  onNavigateDetail: (policyId: string) => void
  /** RESOURCE-EXPLORER-API-UI-DIFF-017: 자원 탐색기 스코프 — 해당 자원이 대상에 포함된 정책만 조회, 역할·배포영역 Select 숨김 */
  scope?: AlarmScope
}

/**
 * 알람 정책 탭 패널 (Figma 10:31004 — 툴바+다중 선택 테이블+하단 패널).
 * 적용 조회 조건(applied)이 query key 이며, 툴바 입력은 툴바 지역 상태다.
 *
 * ALARM-API-UI-DIFF-026 (specs/010-alarm-management/api-ui-differences.md) — 복제 진입
 * 화면: 복제 = 값 채운 마법사 → 사용자가 확인 후 생성(Phase 1)
 * Swagger: POST /policies/{id}/duplicate 가 즉시 새 정책 생성(body 없음)
 * 처리: 복제 클릭 → duplicate mutation → 새 정책 편집 마법사로 이동(clarify 2026-09-08). 요청에 원본 ID·생성자 등 읽기 전용 값 없음
 * 제한: 마법사 취소 시 새 정책 삭제는 AlarmPolicyWizardPage 가 처리
 */
export default function AlarmPolicyPanel({ onNavigateCreate, onNavigateEdit, onNavigateDuplicated, onNavigateDetail, scope }: AlarmPolicyPanelProps) {
  const { rowSelection, setRowSelection } = useTableSelection()
  const [applied, setApplied] = useState<AppliedPolicyQuery>(() => initialPolicyQuery(scope ?? null))
  const [deleteTarget, setDeleteTarget] = useState<AlarmPolicyListItemViewModel | null>(null)
  const [toolbarKey, setToolbarKey] = useState(0)

  const policies = useAlarmPolicies(applied)
  const deletePolicies = useDeletePolicies()
  const duplicate = useDuplicatePolicy()
  const queryClient = useQueryClient()

  // 역할·배포영역 필터 — 옵션 조회는 이력 패널과 같은 훅(캐시 공유), 선택 상태는 이 패널의 applied(DIFF-043·044·048)
  const showScopeFilters = scope === undefined
  const roleOptions = useRoleOptions(showScopeFilters)
  const areaOptions = useAreaOptions(applied.roleName, showScopeFilters)

  const selectedIds = Object.keys(rowSelection).filter((id) => rowSelection[id])
  const selectedPolicy =
    selectedIds.length === 1 ? (policies.data?.items.find((policy) => policy.id === selectedIds[0]) ?? null) : null

  const applyFilter = (patch: Parameters<typeof withPolicyFilter>[1]) => {
    setApplied((prev) => withPolicyFilter(prev, patch))
    setRowSelection({})
  }
  useSyncFilterWithOptions(roleOptions, applied.roleName, () => applyFilter({ roleName: null }))
  useSyncFilterWithOptions(areaOptions, applied.areaId, () => applyFilter({ areaId: null }))

  const handleRefresh = () => {
    setApplied(initialPolicyQuery(scope ?? null))
    setRowSelection({})
    setToolbarKey((key) => key + 1)
    void queryClient.invalidateQueries({ queryKey: alarmKeys.options })
  }

  const handleClone = () => {
    if (selectedPolicy === null || duplicate.isPending) return
    duplicate.mutate(selectedPolicy.id, { onSuccess: (created) => onNavigateDuplicated(created.id) })
  }

  const handleDelete = () => {
    if (deleteTarget === null || deletePolicies.isPending) return
    deletePolicies.mutate([deleteTarget.id], {
      onSuccess: () => {
        setDeleteTarget(null)
        setRowSelection({})
      },
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <AlarmPolicyToolbar
        key={toolbarKey}
        hideScopeFilters={!showScopeFilters}
        roleFilter={{
          options: roleOptions.data ?? [],
          state: toOptionSelectState(roleOptions, 'filter'),
          value: findOptionByValue(roleOptions.data ?? [], applied.roleName),
          onChange: (next) => applyFilter({ roleName: next?.value ?? null }),
        }}
        areaFilter={{
          options: areaOptions.data ?? [],
          state: toOptionSelectState(areaOptions, 'filter'),
          value: findOptionByValue(areaOptions.data ?? [], applied.areaId),
          onChange: (next) => applyFilter({ areaId: next?.value ?? null }),
        }}
        hasSingleSelection={selectedPolicy !== null}
        isCloning={duplicate.isPending}
        onClickCreate={onNavigateCreate}
        onClickEdit={() => {
          if (selectedPolicy !== null) onNavigateEdit(selectedPolicy.id)
        }}
        onClickClone={handleClone}
        onClickDelete={() => {
          deletePolicies.reset()
          setDeleteTarget(selectedPolicy)
        }}
        onSearch={(keyword) => applyFilter({ keyword })}
        onClickRefresh={handleRefresh}
      />
      <div className="grid h-[520px]">
        <AlarmPolicyTable
          items={policies.data?.items ?? []}
          totalCount={policies.data?.totalElements ?? 0}
          pagination={{ pageIndex: applied.page - 1, pageSize: applied.size }}
          onPaginationChange={(pagination) => {
            setApplied((prev) => withPolicyPage(prev, pagination.pageIndex + 1))
            setRowSelection({})
          }}
          sort={applied.sort}
          onSortChange={(sort) => applyFilter({ sort })}
          isLoading={policies.isPending}
          isError={policies.isError}
          errorMessage={alarmErrorMessage(policies.error)}
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
        />
      </div>
      {selectedPolicy !== null && <PolicyBottomPanel policyId={selectedPolicy.id} onClickDetail={onNavigateDetail} />}
      <PolicyDeleteDialog
        target={deleteTarget}
        isPending={deletePolicies.isPending}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
