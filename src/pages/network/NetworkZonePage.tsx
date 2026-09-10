import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTableSelection } from '@innogrid/ui'
import { zoneErrorMessage } from '../../features/network-zone/api/networkZoneQueries'
import NetworkZoneBottomPanel from '../../features/network-zone/components/NetworkZoneBottomPanel'
import NetworkZoneDeleteDialog from '../../features/network-zone/components/NetworkZoneDeleteDialog'
import NetworkZoneFormModal from '../../features/network-zone/components/NetworkZoneFormModal'
import NetworkZoneTable from '../../features/network-zone/components/NetworkZoneTable'
import NetworkZoneToolbar from '../../features/network-zone/components/NetworkZoneToolbar'
import { useCreateZone, useDeleteZone, useUpdateZone } from '../../features/network-zone/hooks/useNetworkZoneMutations'
import { useNetworkZonesQuery } from '../../features/network-zone/hooks/useNetworkZoneQueries'
import { matchesZoneSearch } from '../../features/network-zone/model/zoneSearch'
import type { NetworkZoneFormValue, NetworkZoneViewModel, ZoneSearchColumn } from '../../features/network-zone/types/networkZone'

type FormModalState =
  | { mode: 'create' }
  | { mode: 'edit'; target: NetworkZoneViewModel }

/** 편집 모달 — 대상 id에 묶인 useUpdateZone을 쓰기 위해 분리. PUT 전체 교체라 목록 항목(최신 조회값)으로 프리필한다 */
function EditZoneModal({ target, onClose }: { target: NetworkZoneViewModel; onClose: () => void }) {
  const updateZone = useUpdateZone(target.id)
  return (
    <NetworkZoneFormModal
      mode="edit"
      initialValue={{ name: target.name, description: target.description ?? '' }}
      isSubmitting={updateZone.isPending}
      onSubmit={(value) => updateZone.mutate(value, { onSuccess: onClose })}
      onClose={onClose}
    />
  )
}

/**
 * 네트워크 > 네트워크 구역 목록 (Figma 1:40444, specs/005-network-zone Phase 2).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 MainContent 슬롯에 렌더한다.
 * - NETWORK-ZONE-API-UI-DIFF-001: fixture ↔ GET /network/zones → useNetworkZonesQuery. fixture는 참조하지 않으며
 *   오류 시 fixture로 대체하지 않는다(FR-026·027).
 * - NETWORK-ZONE-API-UI-DIFF-002: 생성·편집·삭제는 mutation 훅으로 연동. 성공 콜백에서만 닫기·선택 정리, 실패 시 모달·입력 유지,
 *   결과는 025 공통 토스트(DIFF-018).
 */
export default function NetworkZonePage() {
  const navigate = useNavigate()
  const { rowSelection, setRowSelection } = useTableSelection()
  const [searchColumn, setSearchColumn] = useState<ZoneSearchColumn>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [formModal, setFormModal] = useState<FormModalState | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<NetworkZoneViewModel | null>(null)
  // 새로고침 시 툴바를 재마운트해 입력 중이던 검색어·드롭다운을 초기화한다(FR-009).
  const [toolbarKey, setToolbarKey] = useState(0)

  const zonesQuery = useNetworkZonesQuery()
  const createZone = useCreateZone()
  const deleteZone = useDeleteZone()
  // NETWORK-ZONE-API-UI-DIFF-019: refetch 실패 시 TanStack이 이전 data를 유지 ↔ FR-027 오류 위장 금지 → 빈 배열 + isError로 오류 상태만 표시
  const zones = zonesQuery.isError ? [] : (zonesQuery.data ?? [])

  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  // 재조회·오류로 선택 행이 데이터에 없으면 선택 없음으로 파생된다(패널 닫힘, 편집/삭제 비활성).
  const selectedZone = zones.find((zone) => zone.id === selectedId) ?? null

  // 검색 필터는 Table 밖에서 수행한다 — Table의 globalFilterFn은 검색 컬럼
  // 변경(함수 교체)을 재계산하지 않는다(research.md R-11b 대안, 실행 검증으로 확인).
  // NETWORK-ZONE-API-UI-DIFF-014: 서버 검색·정렬·페이지 파라미터 없음 → 전체 배열을 클라이언트가 필터, 전체 건수 = 결과 길이(FR-030).
  const filteredZones = zones.filter((zone) => matchesZoneSearch(zone, searchKeyword, searchColumn))

  // 검색 조건 변경으로 선택 행이 결과에서 사라지면 선택을 해제한다(US3-6).
  const clearSelectionIfFilteredOut = (keyword: string, column: ZoneSearchColumn) => {
    if (selectedZone !== null && !matchesZoneSearch(selectedZone, keyword, column)) {
      setRowSelection({})
    }
  }

  const handleSearch = (keyword: string) => {
    setSearchKeyword(keyword)
    clearSelectionIfFilteredOut(keyword, searchColumn)
  }

  const handleChangeSearchColumn = (column: ZoneSearchColumn) => {
    setSearchColumn(column)
    clearSelectionIfFilteredOut(searchKeyword, column)
  }

  const handleSubmitCreate = (value: NetworkZoneFormValue) => {
    createZone.mutate(value, {
      onSuccess: (created) => {
        setSearchKeyword('')
        setSearchColumn(null)
        setToolbarKey((key) => key + 1)
        setRowSelection({ [created.id]: true })
        setFormModal(null)
      },
    })
  }

  const handleConfirmDelete = (target: NetworkZoneViewModel) => {
    deleteZone.mutate(target.id, {
      onSuccess: () => {
        // 삭제된 행은 목록 재조회 결과에 없으므로 selectedZone이 null로 파생되고 패널이 닫힌다.
        setRowSelection({})
        setDeleteTarget(null)
      },
    })
  }

  // NETWORK-ZONE-API-UI-DIFF-015: FR-009 "초기 데이터 기준" ↔ 서버 조회 → 검색·선택 초기화 + 재조회(refetch)
  const handleRefresh = () => {
    setSearchKeyword('')
    setSearchColumn(null)
    setRowSelection({})
    setToolbarKey((key) => key + 1)
    void zonesQuery.refetch()
  }

  return (
    <div className="flex h-full flex-col gap-4 px-6 pb-6">
      <NetworkZoneToolbar
        key={toolbarKey}
        selectedZone={selectedZone}
        onClickCreate={() => setFormModal({ mode: 'create' })}
        onClickEdit={() => {
          if (selectedZone !== null) setFormModal({ mode: 'edit', target: selectedZone })
        }}
        onClickDelete={() => setDeleteTarget(selectedZone)}
        onChangeSearchColumn={handleChangeSearchColumn}
        onSearch={handleSearch}
        onClickRefresh={handleRefresh}
        isRefreshing={zonesQuery.isFetching}
      />
      <div className="grid min-h-0 flex-1">
        {/* NETWORK-ZONE-API-UI-DIFF-016: 로딩·오류를 Table 내장 표현으로 구분하고 빈 목록으로 위장하지 않는다 */}
        <NetworkZoneTable
          zones={filteredZones}
          searchKeyword={searchKeyword}
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
          isLoading={zonesQuery.isPending}
          isError={zonesQuery.isError}
          errorMessage={zonesQuery.isError ? zoneErrorMessage(zonesQuery.error) : undefined}
        />
      </div>
      {selectedZone !== null && (
        <NetworkZoneBottomPanel
          zone={selectedZone}
          onClickDetail={(zone) => navigate(`/network/zone/${zone.id}`)}
        />
      )}
      {formModal?.mode === 'create' && (
        <NetworkZoneFormModal
          mode="create"
          isSubmitting={createZone.isPending}
          onSubmit={handleSubmitCreate}
          onClose={() => setFormModal(null)}
        />
      )}
      {formModal?.mode === 'edit' && (
        <EditZoneModal target={formModal.target} onClose={() => setFormModal(null)} />
      )}
      <NetworkZoneDeleteDialog
        target={deleteTarget}
        isPending={deleteZone.isPending}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
