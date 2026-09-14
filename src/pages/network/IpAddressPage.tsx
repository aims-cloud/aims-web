import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTableSelection } from '@innogrid/ui'
import { useQueryClient } from '@tanstack/react-query'
import { ipErrorMessage, ipKeys } from '../../features/ip-address/api/ipAddressQueries'
import IpAddressBottomPanel from '../../features/ip-address/components/IpAddressBottomPanel'
import IpAddressDeleteDialog from '../../features/ip-address/components/IpAddressDeleteDialog'
import IpAddressFormModal from '../../features/ip-address/components/IpAddressFormModal'
import IpAddressTable from '../../features/ip-address/components/IpAddressTable'
import IpAddressToolbar, { type FilterOption } from '../../features/ip-address/components/IpAddressToolbar'
import { useDeleteIps, useReserveIp, useUpdateIp } from '../../features/ip-address/hooks/useIpAddressMutations'
import { useIpsQuery } from '../../features/ip-address/hooks/useIpAddressQueries'
import type {
  IpAddressFormValue,
  IpAddressViewModel,
  IpListParams,
  IpSearchColumn,
  ReserveIpInput,
} from '../../features/ip-address/types/ipAddress'
import { useNetworkZonesQuery } from '../../features/network-zone/hooks/useNetworkZoneQueries'
import { useSubnetsQuery } from '../../features/subnet/hooks/useSubnetQueries'
import IpAddressHistoryTab from './IpAddressHistoryTab'

type FormModalState = { mode: 'create' } | { mode: 'edit'; target: IpAddressViewModel }

type StatusFilter = Exclude<IpAddressViewModel['status'], 'unknown'> | null

const STATUS_PARAM: Record<Exclude<IpAddressViewModel['status'], 'unknown'>, IpListParams['status']> = {
  allocated: 'ALLOCATED',
  reserved: 'RESERVED',
}

const SEARCH_FIELD_PARAM: Record<Exclude<IpSearchColumn, null>, IpListParams['searchField']> = {
  ip: 'IP',
  resource: 'RESOURCE',
  description: 'DESCRIPTION',
}

/** IP-ADDRESS-API-UI-DIFF-005·006: 서버가 받는 조건만 담는다(값 없는 키 미포함). 정렬·페이지는 클라이언트(DIFF-007) */
function buildListParams(
  zoneFilter: string | null,
  subnetFilter: string | null,
  statusFilter: StatusFilter,
  searchColumn: Exclude<IpSearchColumn, null>,
  searchKeyword: string,
): IpListParams {
  const params: IpListParams = {}
  if (zoneFilter !== null) params.zoneId = zoneFilter
  if (subnetFilter !== null) params.subnetId = subnetFilter
  if (statusFilter !== null) params.status = STATUS_PARAM[statusFilter]
  const keyword = searchKeyword.trim()
  if (keyword !== '') {
    params.searchField = SEARCH_FIELD_PARAM[searchColumn]
    params.keyword = keyword
  }
  return params
}

/** 서버가 알 수 없는 파라미터를 무시해 전체를 줄 수 있어 응답을 요청 조건으로 교차 필터한다(005 DIFF-021 선례) */
function matchesParams(ip: IpAddressViewModel, params: IpListParams): boolean {
  if (params.zoneId !== undefined && ip.zoneId !== params.zoneId) return false
  if (params.subnetId !== undefined && ip.subnetId !== params.subnetId) return false
  if (params.status !== undefined && ip.statusRaw.toUpperCase() !== params.status) return false
  return true
}

/** ip를 4옥텟으로 분해한다 — edit 프리필용(data-model.md). */
function toOctets(ip: string): [string, string, string, string] {
  const parts = ip.split('.')
  return [parts[0] ?? '', parts[1] ?? '', parts[2] ?? '', parts[3] ?? '']
}

function toSubnetOptions(subnets: { id: string; cidr: string }[] | undefined): FilterOption[] {
  return (subnets ?? []).map((subnet) => ({ value: subnet.id, label: subnet.cidr }))
}

/** 편집 모달 — 대상 id에 묶인 useUpdateIp. 프리필은 목록의 최신 항목(IP-ADDRESS-API-UI-DIFF-011) */
function EditIpModal({
  target,
  zoneOptions,
  onClose,
}: {
  target: IpAddressViewModel
  zoneOptions: FilterOption[]
  onClose: () => void
}) {
  const updateIp = useUpdateIp(target.id)
  return (
    <IpAddressFormModal
      mode="edit"
      zoneOptions={zoneOptions}
      subnetOptions={[{ value: target.subnetId, label: target.subnetCidr }]}
      onChangeZone={() => undefined}
      initialValue={{
        method: 'single',
        zoneId: target.zoneId,
        subnetId: target.subnetId,
        octets: toOctets(target.ip),
        endOctets: ['', '', '', ''],
        description: target.description ?? '',
      }}
      isSubmitting={updateIp.isPending}
      onSubmit={(value) => updateIp.mutate(value.description, { onSuccess: onClose })}
      onClose={onClose}
    />
  )
}

/** 생성 모달 — 모달 안 구역 선택에 따라 서브넷 옵션을 구역별 query로 조회해 주입(IP-ADDRESS-API-UI-DIFF-008) */
function CreateIpModal({
  zoneOptions,
  zonesLoading,
  zonesError,
  isSubmitting,
  onSubmit,
  onClose,
}: {
  zoneOptions: FilterOption[]
  zonesLoading: boolean
  zonesError: boolean
  isSubmitting: boolean
  onSubmit: (value: IpAddressFormValue) => void
  onClose: () => void
}) {
  const [modalZoneId, setModalZoneId] = useState<string | null>(null)
  // 구역별 key라 이전 구역의 늦은 응답이 현재 옵션을 덮어쓰지 않는다(research R-15)
  const subnetsQuery = useSubnetsQuery(modalZoneId, modalZoneId !== null)
  return (
    <IpAddressFormModal
      mode="create"
      zoneOptions={zoneOptions}
      zonesLoading={zonesLoading}
      zonesError={zonesError}
      subnetOptions={modalZoneId === null ? null : toSubnetOptions(subnetsQuery.data)}
      subnetsLoading={modalZoneId !== null && subnetsQuery.isPending}
      subnetsError={modalZoneId !== null && subnetsQuery.isError}
      onChangeZone={setModalZoneId}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      onClose={onClose}
    />
  )
}

/**
 * 네트워크 > IP 주소 목록 (Figma 1:53572, specs/007-ip-address Phase 2).
 *
 * - IP-ADDRESS-API-UI-DIFF-001: fixture ↔ `GET /network/ip-addresses` → useIpsQuery. fixture 참조·fallback 없음.
 * - IP-ADDRESS-API-UI-DIFF-005·006·007: 구역·서브넷·상태 필터와 검색은 서버 파라미터(query key 분리, 자동 재조회 없음).
 *   정렬·페이지·전체 건수는 클라이언트(전체 배열). 새로고침 = 필터·검색·선택·작업 대상 초기화 + 재조회.
 * - IP-ADDRESS-API-UI-DIFF-008: 구역 옵션(005 useNetworkZonesQuery)·서브넷 옵션(006 useSubnetsQuery)은 이 페이지가 주입한다
 *   (R-02 — features/ip-address는 다른 feature를 import하지 않음). 두 계약 모두 페이지 없는 전체 목록.
 * - IP-ADDRESS-API-UI-DIFF-019: 체크 선택(편집·삭제 대상, 서버 id 기반)과 작업 대상 행(하단 패널)은 독립. 헤더 전체 선택 = 현재 페이지,
 *   페이지 이동 시 유지, 필터·검색 조건 변경 시 초기화(Clarify Q2=A·Q3=B). 작업 대상은 응답에 없으면 해제.
 * - IP-ADDRESS-API-UI-DIFF-017: 하단 패널 행위 이력 탭은 IpAddressHistoryTab을 slot으로 주입한다.
 */
export default function IpAddressPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { rowSelection, setRowSelection } = useTableSelection()
  const [activeRowId, setActiveRowId] = useState<string | null>(null)
  const [zoneFilter, setZoneFilter] = useState<string | null>(null)
  const [subnetFilter, setSubnetFilter] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(null)
  const [searchColumn, setSearchColumn] = useState<Exclude<IpSearchColumn, null>>('ip')
  const [searchKeyword, setSearchKeyword] = useState('')
  const [formModal, setFormModal] = useState<FormModalState | null>(null)
  const [deleteTargets, setDeleteTargets] = useState<IpAddressViewModel[] | null>(null)
  // 새로고침 시 툴바를 재마운트해 입력 중이던 값들을 초기화한다(FR-011).
  const [toolbarKey, setToolbarKey] = useState(0)

  const zonesQuery = useNetworkZonesQuery()
  const zoneOptions: FilterOption[] = (zonesQuery.data ?? []).map((zone) => ({ value: zone.id, label: zone.name }))
  const subnetsQuery = useSubnetsQuery(zoneFilter, zoneFilter !== null)

  const listParams = buildListParams(zoneFilter, subnetFilter, statusFilter, searchColumn, searchKeyword)
  const ipsQuery = useIpsQuery(listParams)
  const reserveIp = useReserveIp()
  const deleteIps = useDeleteIps()

  // 재조회 실패 시 이전 행을 정상처럼 두지 않고 오류 상태만 표시한다(DIFF-018, 005 DIFF-019 동일)
  const ipAddresses = (ipsQuery.isError ? [] : (ipsQuery.data ?? [])).filter((ip) => matchesParams(ip, listParams))

  const selectedIps = ipAddresses.filter((ip) => rowSelection[ip.id])
  const activeIp = ipAddresses.find((ip) => ip.id === activeRowId) ?? null

  // 작업 대상 행이 재조회 결과에 없으면 하이라이트·패널이 해제된다 — 결과에서 파생(응답 도착 후 판정, 서버 필터라 사전 판정 불가).
  // 같은 행이 이후 결과에 다시 포함되면 작업 대상이 복원된다(체크 선택과 독립).
  const effectiveActiveRowId = activeIp?.id

  // 필터·검색 조건 변경 = 다른 query → 체크 선택 초기화(Clarify Q3=B). 페이지 이동은 Table 내부라 유지된다
  const resetSelection = () => setRowSelection({})

  const handleChangeZoneFilter = (nextZone: string | null) => {
    setZoneFilter(nextZone)
    // 구역 변경·해제 시 종속 서브넷 필터는 초기화된다(FR-008).
    setSubnetFilter(null)
    resetSelection()
  }

  const handleChangeSubnetFilter = (nextSubnet: string | null) => {
    setSubnetFilter(nextSubnet)
    resetSelection()
  }

  const handleChangeStatusFilter = (nextStatus: StatusFilter) => {
    setStatusFilter(nextStatus)
    resetSelection()
  }

  const handleChangeSearchColumn = (column: Exclude<IpSearchColumn, null>) => {
    setSearchColumn(column)
    if (searchKeyword.trim() !== '') resetSelection()
  }

  const handleSearch = (keyword: string) => {
    setSearchKeyword(keyword)
    resetSelection()
  }

  // IP-ADDRESS-API-UI-DIFF-007: 새로고침 = 전부 초기화 + 전체 목록 재조회. 조건이 걸려 있던 상태에서는 현재 query가 아닌
  // 전체 목록(list({}))이 다시 활성화되므로 그 캐시를 제거해 마운트 시 새로 요청하게 한다(staleTime ∞라 invalidate만으로는 재요청 없음)
  const handleRefresh = () => {
    if (Object.keys(listParams).length === 0) void ipsQuery.refetch()
    else queryClient.removeQueries({ queryKey: ipKeys.list({}), exact: true })
    setZoneFilter(null)
    setSubnetFilter(null)
    setStatusFilter(null)
    setSearchColumn('ip')
    setSearchKeyword('')
    setRowSelection({})
    setActiveRowId(null)
    setToolbarKey((key) => key + 1)
  }

  // IP-ADDRESS-API-UI-DIFF-009·010: 단일/범위 payload 분리. 구역은 요청에 포함되지 않는다
  const handleSubmitCreate = (value: IpAddressFormValue) => {
    if (value.subnetId === null) return
    const base = { subnetId: value.subnetId, description: value.description }
    const input: ReserveIpInput =
      value.method === 'range'
        ? { ...base, kind: 'range', ipStart: value.octets.join('.'), ipEnd: value.endOctets.join('.') }
        : { ...base, kind: 'single', ipStart: value.octets.join('.') }
    reserveIp.mutate(input, { onSuccess: () => setFormModal(null) })
  }

  // IP-ADDRESS-API-UI-DIFF-012: 성공 건은 선택·잔여 대상에서 제거(재삭제 방지), 실패 건만 다이얼로그에 남긴다
  const handleConfirmDelete = (targets: IpAddressViewModel[]) => {
    deleteIps.mutate(targets, {
      onSuccess: (result) => {
        const succeededIds = new Set(result.succeeded.map((ip) => ip.id))
        setRowSelection(
          Object.fromEntries(Object.entries(rowSelection).filter(([id, selected]) => selected && !succeededIds.has(id))),
        )
        if (activeRowId !== null && succeededIds.has(activeRowId)) setActiveRowId(null)
        setDeleteTargets(result.failed.length === 0 ? null : result.failed.map((f) => f.target))
      },
    })
  }

  const searchApplied =
    zoneFilter !== null || subnetFilter !== null || statusFilter !== null || searchKeyword.trim() !== ''

  return (
    <div className="flex h-full flex-col gap-4 px-6 pb-6">
      <IpAddressToolbar
        key={toolbarKey}
        selectedCount={selectedIps.length}
        zoneOptions={zoneOptions}
        zonesLoading={zonesQuery.isPending}
        zonesError={zonesQuery.isError}
        subnetOptions={zoneFilter === null ? null : toSubnetOptions(subnetsQuery.data)}
        subnetsLoading={zoneFilter !== null && subnetsQuery.isPending}
        subnetsError={zoneFilter !== null && subnetsQuery.isError}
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
        isRefreshing={ipsQuery.isFetching}
      />
      <div className="grid min-h-0 flex-1">
        {/* IP-ADDRESS-API-UI-DIFF-018: 로딩·오류를 Table 내장 표현으로 구분하고 빈 목록으로 위장하지 않는다 */}
        <IpAddressTable
          ipAddresses={ipAddresses}
          searchApplied={searchApplied}
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
          activeRowId={effectiveActiveRowId}
          onClickRow={setActiveRowId}
          onClickZone={(zoneId) => navigate(`/network/zone/${zoneId}`)}
          onClickSubnet={(subnetId) => navigate(`/network/subnet/${subnetId}`)}
          isLoading={ipsQuery.isPending}
          isError={ipsQuery.isError}
          errorMessage={ipsQuery.isError ? ipErrorMessage(ipsQuery.error) : undefined}
        />
      </div>
      {activeIp !== null && (
        <IpAddressBottomPanel
          ipAddress={activeIp}
          onClickDetail={(ipAddress) => navigate(`/network/ip-address/${ipAddress.id}`)}
          renderHistoryTab={(ipAddress, active) => (
            <IpAddressHistoryTab key={ipAddress.id} subnetId={ipAddress.subnetId} active={active} height={260} />
          )}
        />
      )}
      {formModal?.mode === 'create' && (
        <CreateIpModal
          zoneOptions={zoneOptions}
          zonesLoading={zonesQuery.isPending}
          zonesError={zonesQuery.isError}
          isSubmitting={reserveIp.isPending}
          onSubmit={handleSubmitCreate}
          onClose={() => setFormModal(null)}
        />
      )}
      {formModal?.mode === 'edit' && (
        <EditIpModal target={formModal.target} zoneOptions={zoneOptions} onClose={() => setFormModal(null)} />
      )}
      <IpAddressDeleteDialog
        targets={deleteTargets}
        isPending={deleteIps.isPending}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTargets(null)}
      />
    </div>
  )
}
