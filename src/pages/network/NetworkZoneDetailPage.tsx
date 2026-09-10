import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button, Tabs } from '@innogrid/ui'
import { ZONE_ID_PATTERN, classifyZoneError, zoneErrorMessage } from '../../features/network-zone/api/networkZoneQueries'
import NetworkZoneDeleteDialog from '../../features/network-zone/components/NetworkZoneDeleteDialog'
import NetworkZoneFormModal from '../../features/network-zone/components/NetworkZoneFormModal'
import ZoneInterfaceTable from '../../features/network-zone/components/ZoneInterfaceTable'
import { useDeleteZone, useUpdateZone } from '../../features/network-zone/hooks/useNetworkZoneMutations'
import { useNetworkZoneQuery, useZoneHistoriesQuery, useZoneInterfacesQuery } from '../../features/network-zone/hooks/useNetworkZoneQueries'
import type { NetworkZoneViewModel } from '../../features/network-zone/types/networkZone'
import { subnetErrorMessage } from '../../features/subnet/api/subnetQueries'
import SubnetTable from '../../features/subnet/components/SubnetTable'
import SubnetTabToolbar from '../../features/subnet/components/SubnetTabToolbar'
import { useZoneSubnetsQuery } from '../../features/subnet/hooks/useSubnetQueries'
import { matchesSubnetSearch } from '../../features/subnet/model/subnetSearch'
import type { SubnetSearchColumn } from '../../features/subnet/types/subnet'
import ContentCard from '../../shared/components/ContentCard'
import HistoryTable from '../../shared/components/HistoryTable'
import KeyValueTable from '../../shared/components/KeyValueTable'

const TAB_SUBNET = 0
const TAB_INTERFACE = 1
const TAB_HISTORY = 2

interface SubnetTabContentProps {
  zoneId: string
  active: boolean
}

/**
 * 서브넷 탭 — 서브넷 도메인은 features/subnet이 소유한다(005 R-01·R-15).
 * NETWORK-ZONE-API-UI-DIFF-005: 전용 endpoint 403 → useZoneSubnetsQuery(listSubnets?networkId=) 대체.
 * NETWORK-ZONE-API-UI-DIFF-010: 서브넷 생성·편집·삭제·내보내기 API 없음 → 툴바 버튼 비활성 유지.
 */
function SubnetTabContent({ zoneId, active }: SubnetTabContentProps) {
  const [searchColumn, setSearchColumn] = useState<SubnetSearchColumn>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [toolbarKey, setToolbarKey] = useState(0)
  const subnetsQuery = useZoneSubnetsQuery(zoneId, active)

  // NETWORK-ZONE-API-UI-DIFF-019: 재조회 실패 시 이전 행을 숨기고 오류 상태만 표시
  const subnets = (subnetsQuery.isError ? [] : (subnetsQuery.data ?? [])).filter((subnet) =>
    matchesSubnetSearch(subnet, searchKeyword, searchColumn),
  )

  return (
    <div className="flex flex-col gap-4 pt-2">
      <SubnetTabToolbar
        key={toolbarKey}
        onChangeSearchColumn={setSearchColumn}
        onSearch={setSearchKeyword}
        isRefreshing={subnetsQuery.isFetching}
        onClickRefresh={() => {
          setSearchKeyword('')
          setSearchColumn(null)
          setToolbarKey((key) => key + 1)
          void subnetsQuery.refetch()
        }}
      />
      {/* 상세는 세로 스크롤 페이지라 flex 잔여 높이가 없다 — 가상 스크롤
          Table이 요구하는 확정 높이를 고정값으로 준다(Figma 1:48060 ≈ 344px + 여유). */}
      <div className="grid h-[400px]">
        <SubnetTable
          subnets={subnets}
          searchApplied={searchKeyword !== ''}
          isLoading={subnetsQuery.isPending}
          isError={subnetsQuery.isError}
          errorMessage={subnetsQuery.isError ? subnetErrorMessage(subnetsQuery.error) : undefined}
        />
      </div>
    </div>
  )
}

interface InterfaceTabContentProps {
  zoneId: string
  active: boolean
}

function InterfaceTabContent({ zoneId, active }: InterfaceTabContentProps) {
  const query = useZoneInterfacesQuery(zoneId, active)
  return (
    <div className="grid h-[400px] pt-2">
      <ZoneInterfaceTable
        interfaces={query.isError ? [] : (query.data ?? [])}
        isLoading={query.isPending}
        isError={query.isError}
        errorMessage={query.isError ? zoneErrorMessage(query.error, '네트워크 인터페이스를 불러오지 못했습니다.') : undefined}
      />
    </div>
  )
}

/** NETWORK-ZONE-API-UI-DIFF-004: 행위 이력 임시 표(사용자 지시) — 탭 활성 시 조회 */
function HistoryTabContent({ zoneId, active }: InterfaceTabContentProps) {
  const query = useZoneHistoriesQuery(zoneId, active)
  return (
    <div className="grid h-[400px] pt-2">
      <HistoryTable
        histories={query.isError ? [] : (query.data ?? [])}
        isLoading={query.isPending}
        isError={query.isError}
        errorMessage={query.isError ? zoneErrorMessage(query.error, '행위 이력을 불러오지 못했습니다.') : undefined}
      />
    </div>
  )
}

function NotFoundMessage({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-start gap-3 px-6 pb-6">
      <p className="text-[13px] text-gray-600">{text}</p>
      <Link to="/network/zone" className="text-[13px] text-status-positive underline">
        네트워크 구역 목록으로 이동
      </Link>
    </div>
  )
}

/**
 * 네트워크 구역 상세 (Figma 1:43528, specs/005-network-zone US5·US6, Phase 2 API 연동).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - 직접 URL·새로고침 진입을 지원한다(FR-028). NETWORK-ZONE-API-UI-DIFF-011: 숫자가 아닌 zoneId는
 *   서버가 403 빈 body를 주어 권한 오류와 구분되지 않으므로 요청 없이 미존재 안내를 표시한다.
 * - NETWORK-ZONE-API-UI-DIFF-016: 로딩 / 미존재(404) / 권한(403) / 그 외 오류(재시도) / 성공 5상태 분기.
 * - NETWORK-ZONE-API-UI-DIFF-002: 편집(PUT, 최신 조회값 프리필)·삭제(DELETE, 성공 시 목록 이동) 연동. 결과는 025 공통 토스트.
 */
export default function NetworkZoneDetailPage() {
  const { zoneId = '' } = useParams()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<NetworkZoneViewModel | null>(null)
  const [activeTab, setActiveTab] = useState(TAB_SUBNET)
  const navigate = useNavigate()

  const zoneQuery = useNetworkZoneQuery(zoneId)
  const updateZone = useUpdateZone(zoneId)
  const deleteZone = useDeleteZone()

  if (!ZONE_ID_PATTERN.test(zoneId)) {
    return <NotFoundMessage text="존재하지 않는 네트워크 구역입니다." />
  }

  if (zoneQuery.isPending) {
    return <p className="px-6 pb-6 text-[13px] text-gray-300">네트워크 구역 정보를 불러오는 중입니다.</p>
  }

  if (zoneQuery.isError) {
    const kind = classifyZoneError(zoneQuery.error)
    if (kind === 'not-found' || kind === 'forbidden') {
      return <NotFoundMessage text={zoneErrorMessage(zoneQuery.error)} />
    }
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p role="alert" className="text-[13px] text-red-500">
          {zoneErrorMessage(zoneQuery.error)}
        </p>
        <Button color="secondary" onClick={() => void zoneQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    )
  }

  const zone = zoneQuery.data

  // FR-029: 생성자·수정자·일시는 서버 응답(createdBy·updatedBy·createdAt·updatedAt)을 그대로 표시한다.
  const detailItems = [
    { label: '이름', value: zone.name },
    { label: '설명', value: zone.description ?? '-' },
    { label: '생성자', value: zone.creator || '-' },
    { label: '생성 일시', value: zone.createdAt || '-' },
    { label: '수정자', value: zone.updater || '-' },
    { label: '수정 일시', value: zone.updatedAt || '-' },
  ]

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <div className="flex items-center gap-1.5">
        <Button color="secondary" onClick={() => setIsEditOpen(true)}>
          편집
        </Button>
        <Button color="secondary" onClick={() => setDeleteTarget(zone)}>
          삭제
        </Button>
      </div>
      <ContentCard title="상세 정보">
        <KeyValueTable items={detailItems} />
      </ContentCard>
      <div className="flex flex-col pt-2">
        {/* 탭 활성 상태를 페이지가 소유해 하위 자원은 탭이 열릴 때만 조회한다(api-query-contract §3) */}
        <Tabs
          value={String(activeTab)}
          onValueChange={(index) => setActiveTab(index)}
          labels={['서브넷', '네트워크 인터페이스', '행위 이력']}
          components={[
            <SubnetTabContent key="subnet" zoneId={zone.id} active={activeTab === TAB_SUBNET} />,
            <InterfaceTabContent key="interface" zoneId={zone.id} active={activeTab === TAB_INTERFACE} />,
            <HistoryTabContent key="history" zoneId={zone.id} active={activeTab === TAB_HISTORY} />,
          ]}
        />
      </div>
      {isEditOpen && (
        <NetworkZoneFormModal
          mode="edit"
          initialValue={{ name: zone.name, description: zone.description ?? '' }}
          isSubmitting={updateZone.isPending}
          onSubmit={(value) => updateZone.mutate(value, { onSuccess: () => setIsEditOpen(false) })}
          onClose={() => setIsEditOpen(false)}
        />
      )}
      <NetworkZoneDeleteDialog
        target={deleteTarget}
        isPending={deleteZone.isPending}
        onConfirm={(target) =>
          deleteZone.mutate(target.id, {
            onSuccess: () => {
              setDeleteTarget(null)
              navigate('/network/zone')
            },
          })
        }
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
