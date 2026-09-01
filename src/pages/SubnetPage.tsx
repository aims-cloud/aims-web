import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTableSelection } from '@innogrid/ui'
import { NETWORK_ZONE_FIXTURES } from '../features/network-zone/model/fixtures'
import SubnetBottomPanel from '../features/subnet/components/SubnetBottomPanel'
import SubnetDeleteDialog from '../features/subnet/components/SubnetDeleteDialog'
import SubnetFormModal from '../features/subnet/components/SubnetFormModal'
import SubnetTable from '../features/subnet/components/SubnetTable'
import SubnetToolbar from '../features/subnet/components/SubnetToolbar'
import { SUBNET_FIXTURES } from '../features/subnet/model/fixtures'
import { matchesSubnetSearch } from '../features/subnet/model/subnetSearch'
import type { SubnetSearchColumn, SubnetViewModel } from '../features/subnet/types/subnet'

type FormModalState =
  | { mode: 'create' }
  | { mode: 'edit'; target: SubnetViewModel }

/** 구역 필터와 검색의 AND 조건(FR-010) — 선택 해제 판단과 목록 필터가 공유한다. */
function matchesFilters(
  subnet: SubnetViewModel,
  zoneFilter: string | null,
  keyword: string,
  column: SubnetSearchColumn,
): boolean {
  if (zoneFilter !== null && subnet.zoneId !== zoneFilter) return false
  return matchesSubnetSearch(subnet, keyword, column)
}

/**
 * 네트워크 > 서브넷 목록 (Figma 1:45440, specs/006-subnet).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - 데이터는 mock fixture 고정 — 생성·수정·삭제 확정은 UI 흐름까지만이다(FR-019).
 * - 구역 옵션은 이 페이지가 구역 fixture로 생성해 주입한다(research R-02 —
 *   features/subnet은 features/network-zone을 import하지 않는다).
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

  const zoneOptions = NETWORK_ZONE_FIXTURES.map((zone) => ({ value: zone.id, label: zone.name }))

  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  const selectedSubnet = SUBNET_FIXTURES.find((subnet) => subnet.id === selectedId) ?? null

  const filteredSubnets = SUBNET_FIXTURES.filter((subnet) =>
    matchesFilters(subnet, zoneFilter, searchKeyword, searchColumn),
  )

  // 필터·검색 변경으로 선택 행이 결과에서 사라지면 선택을 해제한다(US3-5).
  const clearSelectionIfFilteredOut = (
    nextZoneFilter: string | null,
    keyword: string,
    column: SubnetSearchColumn,
  ) => {
    if (selectedSubnet !== null && !matchesFilters(selectedSubnet, nextZoneFilter, keyword, column)) {
      setRowSelection({})
    }
  }

  const handleChangeZoneFilter = (nextZoneFilter: string | null) => {
    setZoneFilter(nextZoneFilter)
    clearSelectionIfFilteredOut(nextZoneFilter, searchKeyword, searchColumn)
  }

  const handleSearch = (keyword: string) => {
    setSearchKeyword(keyword)
    clearSelectionIfFilteredOut(zoneFilter, keyword, searchColumn)
  }

  const handleChangeSearchColumn = (column: SubnetSearchColumn) => {
    setSearchColumn(column)
    clearSelectionIfFilteredOut(zoneFilter, searchKeyword, column)
  }

  const handleRefresh = () => {
    setZoneFilter(null)
    setSearchKeyword('')
    setSearchColumn(null)
    setRowSelection({})
    setToolbarKey((key) => key + 1)
  }

  return (
    <div className="flex h-full flex-col gap-4 px-6 pb-6">
      <SubnetToolbar
        key={toolbarKey}
        selectedSubnet={selectedSubnet}
        zoneOptions={zoneOptions}
        onChangeZoneFilter={handleChangeZoneFilter}
        onChangeSearchColumn={handleChangeSearchColumn}
        onSearch={handleSearch}
        onClickCreate={() => setFormModal({ mode: 'create' })}
        onClickEdit={() => {
          if (selectedSubnet !== null) setFormModal({ mode: 'edit', target: selectedSubnet })
        }}
        onClickDelete={() => setDeleteTarget(selectedSubnet)}
        onClickRefresh={handleRefresh}
      />
      <div className="grid min-h-0 flex-1">
        <SubnetTable
          subnets={filteredSubnets}
          searchApplied={zoneFilter !== null || searchKeyword !== ''}
          showZoneColumn
          onClickZone={(zoneId) => navigate(`/network/zone/${zoneId}`)}
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
        />
      </div>
      {selectedSubnet !== null && (
        <SubnetBottomPanel
          subnet={selectedSubnet}
          onClickDetail={(subnet) => navigate(`/network/subnet/${subnet.id}`)}
        />
      )}
      {formModal !== null && (
        <SubnetFormModal
          mode={formModal.mode}
          zoneOptions={zoneOptions}
          initialValue={
            formModal.mode === 'edit'
              ? {
                  zoneId: formModal.target.zoneId,
                  cidr: formModal.target.cidr,
                  gateway: formModal.target.gateway ?? '',
                  description: formModal.target.description ?? '',
                }
              : undefined
          }
          onClose={() => setFormModal(null)}
        />
      )}
      <SubnetDeleteDialog target={deleteTarget} onClose={() => setDeleteTarget(null)} />
    </div>
  )
}
