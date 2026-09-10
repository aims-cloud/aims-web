import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTableSelection } from '@innogrid/ui'
import { useNetworkZonesQuery } from '../../features/network-zone/hooks/useNetworkZoneQueries'
import { subnetErrorMessage } from '../../features/subnet/api/subnetQueries'
import SubnetBottomPanel from '../../features/subnet/components/SubnetBottomPanel'
import SubnetDeleteDialog from '../../features/subnet/components/SubnetDeleteDialog'
import SubnetFormModal from '../../features/subnet/components/SubnetFormModal'
import SubnetTable from '../../features/subnet/components/SubnetTable'
import SubnetToolbar from '../../features/subnet/components/SubnetToolbar'
import { useCreateSubnet, useDeleteSubnet, useUpdateSubnet } from '../../features/subnet/hooks/useSubnetMutations'
import { useSubnetsQuery } from '../../features/subnet/hooks/useSubnetQueries'
import { matchesSubnetSearch } from '../../features/subnet/model/subnetSearch'
import type { SubnetFormValue, SubnetSearchColumn, SubnetViewModel } from '../../features/subnet/types/subnet'
import SubnetIpAddressPanelTab from './SubnetIpAddressPanelTab'

type FormModalState =
  | { mode: 'create' }
  | { mode: 'edit'; target: SubnetViewModel }

interface ZoneOption {
  value: string
  label: string
}

/** 편집 모달 — 대상 id에 묶인 useUpdateSubnet. 프리필은 목록의 최신 항목(SUBNET-API-UI-DIFF-010) */
function EditSubnetModal({
  target,
  zoneOptions,
  zonesLoading,
  zonesError,
  onClose,
}: {
  target: SubnetViewModel
  zoneOptions: ZoneOption[]
  zonesLoading: boolean
  zonesError: boolean
  onClose: () => void
}) {
  const updateSubnet = useUpdateSubnet(target.id)
  return (
    <SubnetFormModal
      mode="edit"
      zoneOptions={zoneOptions}
      zonesLoading={zonesLoading}
      zonesError={zonesError}
      initialValue={{
        zoneId: target.zoneId,
        cidr: target.cidr,
        gateway: target.gateway ?? '',
        description: target.description ?? '',
      }}
      isSubmitting={updateSubnet.isPending}
      onSubmit={(value) => updateSubnet.mutate(value, { onSuccess: onClose })}
      onClose={onClose}
    />
  )
}

/**
 * 네트워크 > 서브넷 목록 (Figma 1:45440, specs/006-subnet Phase 2).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - SUBNET-API-UI-DIFF-001: fixture ↔ `GET /network/subnets` → useSubnetsQuery. fixture 참조 없음, 오류 시 fixture 대체 없음.
 * - SUBNET-API-UI-DIFF-004: 구역 필터는 서버 zoneId 파라미터(query key 분리). 검색·정렬·페이지는 클라이언트(전체 배열, DIFF-006).
 * - SUBNET-API-UI-DIFF-005: 구역 옵션은 이 페이지가 005 useNetworkZonesQuery로 만들어 주입한다(R-02 — features/subnet은
 *   features/network-zone을 import하지 않음). 페이지 없는 전체 목록.
 * - SUBNET-API-UI-DIFF-018: 하단 패널 IP 탭은 007 훅·컴포넌트를 이 페이지가 slot으로 주입한다.
 */
export default function SubnetPage() {
  const navigate = useNavigate()
  const { rowSelection, setRowSelection } = useTableSelection()
  const [zoneFilter, setZoneFilter] = useState<string | null>(null)
  const [searchColumn, setSearchColumn] = useState<SubnetSearchColumn>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [formModal, setFormModal] = useState<FormModalState | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SubnetViewModel | null>(null)
  // 새로고침 시 툴바를 재마운트해 입력 중이던 검색어·드롭다운을 초기화한다(FR-011).
  const [toolbarKey, setToolbarKey] = useState(0)

  const zonesQuery = useNetworkZonesQuery()
  const zoneOptions: ZoneOption[] = (zonesQuery.data ?? []).map((zone) => ({ value: zone.id, label: zone.name }))

  const subnetsQuery = useSubnetsQuery(zoneFilter)
  const createSubnet = useCreateSubnet()
  const deleteSubnet = useDeleteSubnet()

  // 재조회 실패 시 이전 행을 정상처럼 두지 않고 오류 상태만 표시한다(FR-030, 005 DIFF-019 동일)
  const subnets = subnetsQuery.isError ? [] : (subnetsQuery.data ?? [])

  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  // 재조회·구역 변경으로 선택 행이 데이터에 없으면 선택 없음으로 파생된다(패널 닫힘, 편집/삭제 비활성)
  const selectedSubnet = subnets.find((subnet) => subnet.id === selectedId) ?? null

  // 검색은 Table 밖에서 수행한다(005 R-11b). 전체 건수 = 필터 결과 길이(FR-030)
  const filteredSubnets = subnets.filter((subnet) => matchesSubnetSearch(subnet, searchKeyword, searchColumn))

  const clearSelectionIfFilteredOut = (keyword: string, column: SubnetSearchColumn) => {
    if (selectedSubnet !== null && !matchesSubnetSearch(selectedSubnet, keyword, column)) {
      setRowSelection({})
    }
  }

  const handleChangeZoneFilter = (nextZoneFilter: string | null) => {
    setZoneFilter(nextZoneFilter)
    // 구역이 바뀌면 다른 query 데이터가 오므로 선택은 초기화한다(다른 구역 행으로 이월 방지)
    if (nextZoneFilter !== zoneFilter) setRowSelection({})
  }

  const handleSearch = (keyword: string) => {
    setSearchKeyword(keyword)
    clearSelectionIfFilteredOut(keyword, searchColumn)
  }

  const handleChangeSearchColumn = (column: SubnetSearchColumn) => {
    setSearchColumn(column)
    clearSelectionIfFilteredOut(searchKeyword, column)
  }

  // SUBNET-API-UI-DIFF-007: FR-011 "초기화·전체 복귀" ↔ 서버 조회 → 필터·검색·선택 초기화 + 전체 목록 재조회
  const handleRefresh = () => {
    setZoneFilter(null)
    setSearchKeyword('')
    setSearchColumn(null)
    setRowSelection({})
    setToolbarKey((key) => key + 1)
    void subnetsQuery.refetch()
  }

  const handleSubmitCreate = (value: SubnetFormValue) => {
    createSubnet.mutate(value, {
      onSuccess: (created) => {
        setSearchKeyword('')
        setSearchColumn(null)
        setToolbarKey((key) => key + 1)
        setRowSelection({ [created.id]: true })
        setFormModal(null)
      },
    })
  }

  const handleConfirmDelete = (target: SubnetViewModel) => {
    deleteSubnet.mutate(target, {
      onSuccess: () => {
        // 삭제된 행은 재조회 결과에 없으므로 selectedSubnet이 null로 파생되고 패널이 닫힌다. 마지막 페이지 보정은 SubnetTable
        setRowSelection({})
        setDeleteTarget(null)
      },
    })
  }

  return (
    <div className="flex h-full flex-col gap-4 px-6 pb-6">
      <SubnetToolbar
        key={toolbarKey}
        selectedSubnet={selectedSubnet}
        zoneOptions={zoneOptions}
        zonesLoading={zonesQuery.isPending}
        zonesError={zonesQuery.isError}
        onChangeZoneFilter={handleChangeZoneFilter}
        onChangeSearchColumn={handleChangeSearchColumn}
        onSearch={handleSearch}
        onClickCreate={() => setFormModal({ mode: 'create' })}
        onClickEdit={() => {
          if (selectedSubnet !== null) setFormModal({ mode: 'edit', target: selectedSubnet })
        }}
        onClickDelete={() => setDeleteTarget(selectedSubnet)}
        onClickRefresh={handleRefresh}
        isRefreshing={subnetsQuery.isFetching}
      />
      <div className="grid min-h-0 flex-1">
        {/* SUBNET-API-UI-DIFF-020: 로딩·오류를 Table 내장 표현으로 구분하고 빈 목록으로 위장하지 않는다 */}
        <SubnetTable
          subnets={filteredSubnets}
          searchApplied={zoneFilter !== null || searchKeyword !== ''}
          showZoneColumn
          onClickZone={(zoneId) => navigate(`/network/zone/${zoneId}`)}
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
          isLoading={subnetsQuery.isPending}
          isError={subnetsQuery.isError}
          errorMessage={subnetsQuery.isError ? subnetErrorMessage(subnetsQuery.error) : undefined}
        />
      </div>
      {selectedSubnet !== null && (
        <SubnetBottomPanel
          subnet={selectedSubnet}
          onClickDetail={(subnet) => navigate(`/network/subnet/${subnet.id}`)}
          renderIpTab={(subnet, active) => (
            <SubnetIpAddressPanelTab key={subnet.id} subnetId={subnet.id} active={active} height={260} />
          )}
        />
      )}
      {formModal?.mode === 'create' && (
        <SubnetFormModal
          mode="create"
          zoneOptions={zoneOptions}
          zonesLoading={zonesQuery.isPending}
          zonesError={zonesQuery.isError}
          isSubmitting={createSubnet.isPending}
          onSubmit={handleSubmitCreate}
          onClose={() => setFormModal(null)}
        />
      )}
      {formModal?.mode === 'edit' && (
        <EditSubnetModal
          target={formModal.target}
          zoneOptions={zoneOptions}
          zonesLoading={zonesQuery.isPending}
          zonesError={zonesQuery.isError}
          onClose={() => setFormModal(null)}
        />
      )}
      <SubnetDeleteDialog
        target={deleteTarget}
        isPending={deleteSubnet.isPending}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
