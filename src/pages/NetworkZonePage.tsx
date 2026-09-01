import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTableSelection } from '@innogrid/ui'
import NetworkZoneBottomPanel from '../features/network-zone/components/NetworkZoneBottomPanel'
import NetworkZoneDeleteDialog from '../features/network-zone/components/NetworkZoneDeleteDialog'
import NetworkZoneFormModal from '../features/network-zone/components/NetworkZoneFormModal'
import NetworkZoneTable from '../features/network-zone/components/NetworkZoneTable'
import NetworkZoneToolbar from '../features/network-zone/components/NetworkZoneToolbar'
import { NETWORK_ZONE_FIXTURES } from '../features/network-zone/model/fixtures'
import { matchesZoneSearch } from '../features/network-zone/model/zoneSearch'
import type { NetworkZoneViewModel, ZoneSearchColumn } from '../features/network-zone/types/networkZone'

type FormModalState =
  | { mode: 'create' }
  | { mode: 'edit'; target: NetworkZoneViewModel }

/**
 * 네트워크 > 네트워크 구역 목록 (Figma 1:40444, specs/005-network-zone).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 MainContent 슬롯에 렌더한다.
 * - 데이터는 mock fixture 고정이다 — 생성·편집·삭제 확정은 UI 흐름까지만
 *   구현하고 목록을 변경하지 않는다(FR-018, clarification Q1).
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

  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  const selectedZone = NETWORK_ZONE_FIXTURES.find((zone) => zone.id === selectedId) ?? null

  // 검색 필터는 Table 밖에서 수행한다 — Table의 globalFilterFn은 검색 컬럼
  // 변경(함수 교체)을 재계산하지 않는다(research.md R-11b 대안, 실행 검증으로 확인).
  const filteredZones = NETWORK_ZONE_FIXTURES.filter((zone) =>
    matchesZoneSearch(zone, searchKeyword, searchColumn),
  )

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

  const handleRefresh = () => {
    setSearchKeyword('')
    setSearchColumn(null)
    setRowSelection({})
    setToolbarKey((key) => key + 1)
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
      />
      <div className="grid min-h-0 flex-1">
        <NetworkZoneTable
          zones={filteredZones}
          searchKeyword={searchKeyword}
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
        />
      </div>
      {selectedZone !== null && (
        <NetworkZoneBottomPanel
          zone={selectedZone}
          onClickDetail={(zone) => navigate(`/network/zone/${zone.id}`)}
        />
      )}
      {formModal !== null && (
        <NetworkZoneFormModal
          mode={formModal.mode}
          initialValue={
            formModal.mode === 'edit'
              ? {
                  name: formModal.target.name,
                  description: formModal.target.description ?? '',
                }
              : undefined
          }
          onClose={() => setFormModal(null)}
        />
      )}
      <NetworkZoneDeleteDialog target={deleteTarget} onClose={() => setDeleteTarget(null)} />
    </div>
  )
}
