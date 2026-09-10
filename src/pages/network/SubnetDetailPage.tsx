import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button, Tabs } from '@innogrid/ui'
import { useNetworkZonesQuery } from '../../features/network-zone/hooks/useNetworkZoneQueries'
import { SUBNET_ID_PATTERN, classifySubnetError, subnetErrorMessage } from '../../features/subnet/api/subnetQueries'
import IpUsageIndicator from '../../features/subnet/components/IpUsageIndicator'
import SubnetDeleteDialog from '../../features/subnet/components/SubnetDeleteDialog'
import SubnetFormModal from '../../features/subnet/components/SubnetFormModal'
import { useDeleteSubnet, useUpdateSubnet } from '../../features/subnet/hooks/useSubnetMutations'
import { useSubnetHistoriesQuery, useSubnetQuery } from '../../features/subnet/hooks/useSubnetQueries'
import type { SubnetViewModel } from '../../features/subnet/types/subnet'
import ContentCard from '../../shared/components/ContentCard'
import HistoryTable from '../../shared/components/HistoryTable'
import KeyValueTable from '../../shared/components/KeyValueTable'
import SubnetIpAddressPanelTab from './SubnetIpAddressPanelTab'

const TAB_IP = 0
const TAB_HISTORY = 1

/** SUBNET-API-UI-DIFF-017: 상세 행위 이력 탭 — 탭 활성 시 조회, 공용 HistoryTable */
function HistoryTabContent({ subnetId, active }: { subnetId: string; active: boolean }) {
  const query = useSubnetHistoriesQuery(subnetId, active)
  return (
    <div className="grid h-[400px] pt-2">
      <HistoryTable
        histories={query.isError ? [] : (query.data ?? [])}
        isLoading={query.isPending}
        isError={query.isError}
        errorMessage={query.isError ? subnetErrorMessage(query.error, '행위 이력을 불러오지 못했습니다.') : undefined}
      />
    </div>
  )
}

function NotFoundMessage({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-start gap-3 px-6 pb-6">
      <p className="text-[13px] text-gray-600">{text}</p>
      <Link to="/network/subnet" className="text-[13px] text-status-positive underline">
        서브넷 목록으로 이동
      </Link>
    </div>
  )
}

/**
 * 서브넷 상세 (Figma 1:48604, specs/006-subnet US5·US6, Phase 2 API 연동).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - SUBNET-API-UI-DIFF-002: 직접 URL·새로고침 진입 지원(FR-031). 숫자가 아닌 subnetId는 서버가 403 빈 body를 주어
 *   권한 오류와 구분되지 않으므로 요청 없이 미존재 안내.
 * - SUBNET-API-UI-DIFF-020: 로딩 / 미존재(404) / 권한(403) / 그 외 오류(재시도) / 성공 5상태 분기.
 * - SUBNET-API-UI-DIFF-010·011: 편집(구역·CIDR 잠금, 최신 조회값 프리필)·삭제(성공 시 목록 이동) 연동. 결과는 025 공통 토스트.
 */
export default function SubnetDetailPage() {
  const { subnetId = '' } = useParams()
  const navigate = useNavigate()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<SubnetViewModel | null>(null)
  const [activeTab, setActiveTab] = useState(TAB_IP)

  const subnetQuery = useSubnetQuery(subnetId)
  const zonesQuery = useNetworkZonesQuery()
  const updateSubnet = useUpdateSubnet(subnetId)
  const deleteSubnet = useDeleteSubnet()

  if (!SUBNET_ID_PATTERN.test(subnetId)) {
    return <NotFoundMessage text="존재하지 않는 서브넷입니다." />
  }

  if (subnetQuery.isPending) {
    return <p className="px-6 pb-6 text-[13px] text-gray-300">서브넷 정보를 불러오는 중입니다.</p>
  }

  if (subnetQuery.isError) {
    const kind = classifySubnetError(subnetQuery.error)
    if (kind === 'not-found' || kind === 'forbidden') {
      return <NotFoundMessage text={subnetErrorMessage(subnetQuery.error)} />
    }
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p role="alert" className="text-[13px] text-red-500">
          {subnetErrorMessage(subnetQuery.error)}
        </p>
        <Button color="secondary" onClick={() => void subnetQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    )
  }

  const subnet = subnetQuery.data
  // SUBNET-API-UI-DIFF-005: 구역 옵션은 005 훅으로 페이지가 주입(수정 모달은 잠금 상태라 현재 구역 표시용)
  const zoneOptions = (zonesQuery.data ?? []).map((zone) => ({ value: zone.id, label: zone.name }))

  const detailItems = [
    { label: '서브넷 (CIDR)', value: subnet.cidr },
    { label: '네트워크 구역', value: subnet.zoneName || '-' },
    { label: 'IP 주소 범위', value: subnet.ipRange || '-' },
    {
      label: 'IP 주소 이용',
      value: <IpUsageIndicator used={subnet.ipUsed} total={subnet.ipTotal} usagePercent={subnet.usagePercent} />,
    },
    { label: '기본 게이트웨이', value: subnet.gateway ?? '-' },
    { label: '설명', value: subnet.description ?? '-' },
    { label: '생성자', value: subnet.creator || '-' },
    { label: '생성 일시', value: subnet.createdAt || '-' },
    { label: '수정자', value: subnet.updater || '-' },
    { label: '수정 일시', value: subnet.updatedAt || '-' },
  ]

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <div className="flex items-center gap-1.5">
        <Button color="secondary" onClick={() => setIsEditOpen(true)}>
          편집
        </Button>
        <Button color="secondary" onClick={() => setDeleteTarget(subnet)}>
          삭제
        </Button>
      </div>
      <ContentCard title="상세 정보">
        <KeyValueTable items={detailItems} />
      </ContentCard>
      <div className="flex flex-col pt-2">
        {/* 탭 활성 상태를 페이지가 소유해 하위 자원은 탭이 열릴 때만 조회한다(IP 탭은 동기화 부작용 — DIFF-014) */}
        <Tabs
          value={String(activeTab)}
          onValueChange={(index) => setActiveTab(index)}
          labels={['IP 주소', '행위 이력']}
          components={[
            <SubnetIpAddressPanelTab key="ip" subnetId={subnet.id} active={activeTab === TAB_IP} height={400} />,
            <HistoryTabContent key="history" subnetId={subnet.id} active={activeTab === TAB_HISTORY} />,
          ]}
        />
      </div>
      {isEditOpen && (
        <SubnetFormModal
          mode="edit"
          zoneOptions={zoneOptions}
          zonesLoading={zonesQuery.isPending}
          zonesError={zonesQuery.isError}
          initialValue={{
            zoneId: subnet.zoneId,
            cidr: subnet.cidr,
            gateway: subnet.gateway ?? '',
            description: subnet.description ?? '',
          }}
          isSubmitting={updateSubnet.isPending}
          onSubmit={(value) => updateSubnet.mutate(value, { onSuccess: () => setIsEditOpen(false) })}
          onClose={() => setIsEditOpen(false)}
        />
      )}
      <SubnetDeleteDialog
        target={deleteTarget}
        isPending={deleteSubnet.isPending}
        onConfirm={(target) =>
          deleteSubnet.mutate(target, {
            onSuccess: () => {
              setDeleteTarget(null)
              navigate('/network/subnet')
            },
          })
        }
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
