import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTableSelection } from '@innogrid/ui'
import IpAddressBottomPanel from '../../features/ip-address/components/IpAddressBottomPanel'
import IpAddressDeleteDialog from '../../features/ip-address/components/IpAddressDeleteDialog'
import IpAddressFormModal from '../../features/ip-address/components/IpAddressFormModal'
import IpAddressTable from '../../features/ip-address/components/IpAddressTable'
import IpAddressToolbar, {
  type FilterOption,
} from '../../features/ip-address/components/IpAddressToolbar'
import { IP_ADDRESS_FIXTURES } from '../../features/ip-address/model/fixtures'
import { matchesIpAddressSearch } from '../../features/ip-address/model/ipSearch'
import type { IpAddressViewModel, IpSearchColumn } from '../../features/ip-address/types/ipAddress'
import { NETWORK_ZONE_FIXTURES } from '../../features/network-zone/model/fixtures'
import { SUBNET_FIXTURES } from '../../features/subnet/model/fixtures'

type FormModalState =
  | { mode: 'create' }
  | { mode: 'edit'; target: IpAddressViewModel }

/** 구역·서브넷·상태 필터와 검색의 AND 조건(FR-011) — 목록 필터와 해제 판단이 공유. */
function matchesFilters(
  ipAddress: IpAddressViewModel,
  zoneFilter: string | null,
  subnetFilter: string | null,
  statusFilter: IpAddressViewModel['status'] | null,
  keyword: string,
  column: IpSearchColumn,
): boolean {
  if (zoneFilter !== null && ipAddress.zoneId !== zoneFilter) return false
  if (subnetFilter !== null && ipAddress.subnetId !== subnetFilter) return false
  if (statusFilter !== null && ipAddress.status !== statusFilter) return false
  return matchesIpAddressSearch(ipAddress, keyword, column)
}

/** ip를 4옥텟으로 분해한다 — edit 프리필용(data-model.md). */
function toOctets(ip: string): [string, string, string, string] {
  const parts = ip.split('.')
  return [parts[0] ?? '', parts[1] ?? '', parts[2] ?? '', parts[3] ?? '']
}

/**
 * 네트워크 > IP 주소 목록 (Figma 1:53572, specs/007-ip-address).
 *
 * - 데이터는 fixture 고정 — 생성·편집·삭제 확정은 UI 흐름까지만이다(FR-019).
 * - 다중 선택(체크박스 — 편집/삭제 기준)과 작업 대상 행(행 클릭 — 하단 패널)을
 *   함께 쓴다(FR-012~013).
 * - 구역·서브넷 옵션은 이 페이지가 fixture로 생성해 주입한다(research R-02 —
 *   features/ip-address는 다른 feature를 import하지 않는다).
 */
export default function IpAddressPage() {
  const navigate = useNavigate()
  const { rowSelection, setRowSelection } = useTableSelection()
  const [activeRowId, setActiveRowId] = useState<string | null>(null)
  const [zoneFilter, setZoneFilter] = useState<string | null>(null)
  const [subnetFilter, setSubnetFilter] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<IpAddressViewModel['status'] | null>(null)
  const [searchColumn, setSearchColumn] = useState<IpSearchColumn>('ip')
  const [searchKeyword, setSearchKeyword] = useState('')
  const [formModal, setFormModal] = useState<FormModalState | null>(null)
  const [deleteTargets, setDeleteTargets] = useState<IpAddressViewModel[] | null>(null)
  // 새로고침 시 툴바를 재마운트해 입력 중이던 값들을 초기화한다(FR-011).
  const [toolbarKey, setToolbarKey] = useState(0)

  const zoneOptions: FilterOption[] = NETWORK_ZONE_FIXTURES.map((zone) => ({
    value: zone.id,
    label: zone.name,
  }))
  const getSubnetOptions = (zoneId: string): FilterOption[] =>
    SUBNET_FIXTURES.filter((subnet) => subnet.zoneId === zoneId).map((subnet) => ({
      value: subnet.id,
      label: subnet.cidr,
    }))

  const selectedIps = IP_ADDRESS_FIXTURES.filter((ipAddress) => rowSelection[ipAddress.id])
  const activeIp = IP_ADDRESS_FIXTURES.find((ipAddress) => ipAddress.id === activeRowId) ?? null

  const filteredIps = IP_ADDRESS_FIXTURES.filter((ipAddress) =>
    matchesFilters(ipAddress, zoneFilter, subnetFilter, statusFilter, searchKeyword, searchColumn),
  )

  // 필터·검색 변경으로 작업 대상 행이 결과에서 사라지면 하이라이트·패널을 해제한다.
  // 체크박스 다중 선택은 id 기반으로 유지한다(FR-014, Edge).
  const clearActiveIfFilteredOut = (
    nextZone: string | null,
    nextSubnet: string | null,
    nextStatus: IpAddressViewModel['status'] | null,
    keyword: string,
    column: IpSearchColumn,
  ) => {
    if (
      activeIp !== null &&
      !matchesFilters(activeIp, nextZone, nextSubnet, nextStatus, keyword, column)
    ) {
      setActiveRowId(null)
    }
  }

  const handleChangeZoneFilter = (nextZone: string | null) => {
    setZoneFilter(nextZone)
    // 구역 변경·해제 시 종속 서브넷 필터는 초기화된다(FR-008).
    setSubnetFilter(null)
    clearActiveIfFilteredOut(nextZone, null, statusFilter, searchKeyword, searchColumn)
  }

  const handleChangeSubnetFilter = (nextSubnet: string | null) => {
    setSubnetFilter(nextSubnet)
    clearActiveIfFilteredOut(zoneFilter, nextSubnet, statusFilter, searchKeyword, searchColumn)
  }

  const handleChangeStatusFilter = (nextStatus: IpAddressViewModel['status'] | null) => {
    setStatusFilter(nextStatus)
    clearActiveIfFilteredOut(zoneFilter, subnetFilter, nextStatus, searchKeyword, searchColumn)
  }

  const handleChangeSearchColumn = (column: IpSearchColumn) => {
    setSearchColumn(column)
    clearActiveIfFilteredOut(zoneFilter, subnetFilter, statusFilter, searchKeyword, column)
  }

  const handleSearch = (keyword: string) => {
    setSearchKeyword(keyword)
    clearActiveIfFilteredOut(zoneFilter, subnetFilter, statusFilter, keyword, searchColumn)
  }

  const handleRefresh = () => {
    setZoneFilter(null)
    setSubnetFilter(null)
    setStatusFilter(null)
    setSearchColumn('ip')
    setSearchKeyword('')
    setRowSelection({})
    setActiveRowId(null)
    setToolbarKey((key) => key + 1)
  }

  const searchApplied =
    zoneFilter !== null || subnetFilter !== null || statusFilter !== null || searchKeyword !== ''

  return (
    <div className="flex h-full flex-col gap-4 px-6 pb-6">
      <IpAddressToolbar
        key={toolbarKey}
        selectedCount={selectedIps.length}
        zoneOptions={zoneOptions}
        subnetOptions={zoneFilter === null ? null : getSubnetOptions(zoneFilter)}
        subnetFilter={subnetFilter}
        onChangeZoneFilter={handleChangeZoneFilter}
        onChangeSubnetFilter={handleChangeSubnetFilter}
        onChangeStatusFilter={handleChangeStatusFilter}
        onChangeSearchColumn={handleChangeSearchColumn}
        onSearch={handleSearch}
        onClickCreate={() => setFormModal({ mode: 'create' })}
        onClickEdit={() => {
          if (selectedIps.length === 1) setFormModal({ mode: 'edit', target: selectedIps[0] })
        }}
        onClickDelete={() => {
          if (selectedIps.length > 0) setDeleteTargets(selectedIps)
        }}
        onClickRefresh={handleRefresh}
      />
      <div className="grid min-h-0 flex-1">
        <IpAddressTable
          ipAddresses={filteredIps}
          searchApplied={searchApplied}
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
          activeRowId={activeRowId ?? undefined}
          onClickRow={setActiveRowId}
          onClickZone={(zoneId) => navigate(`/network/zone/${zoneId}`)}
          onClickSubnet={(subnetId) => navigate(`/network/subnet/${subnetId}`)}
        />
      </div>
      {activeIp !== null && (
        <IpAddressBottomPanel
          ipAddress={activeIp}
          onClickDetail={(ipAddress) => navigate(`/network/ip-address/${ipAddress.id}`)}
        />
      )}
      {formModal !== null && (
        <IpAddressFormModal
          mode={formModal.mode}
          zoneOptions={zoneOptions}
          getSubnetOptions={getSubnetOptions}
          initialValue={
            formModal.mode === 'edit'
              ? {
                  method: 'single',
                  zoneId: formModal.target.zoneId,
                  subnetId: formModal.target.subnetId,
                  octets: toOctets(formModal.target.ip),
                  description: formModal.target.description ?? '',
                }
              : undefined
          }
          onClose={() => setFormModal(null)}
        />
      )}
      <IpAddressDeleteDialog targets={deleteTargets} onClose={() => setDeleteTargets(null)} />
    </div>
  )
}
