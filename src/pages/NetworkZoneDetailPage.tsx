import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, Tabs } from '@innogrid/ui'
import NetworkZoneDeleteDialog from '../features/network-zone/components/NetworkZoneDeleteDialog'
import NetworkZoneFormModal from '../features/network-zone/components/NetworkZoneFormModal'
import { NETWORK_ZONE_FIXTURES } from '../features/network-zone/model/fixtures'
import type { NetworkZoneViewModel } from '../features/network-zone/types/networkZone'
import SubnetTable from '../features/subnet/components/SubnetTable'
import SubnetTabToolbar from '../features/subnet/components/SubnetTabToolbar'
import { SUBNET_FIXTURES } from '../features/subnet/model/fixtures'
import { matchesSubnetSearch } from '../features/subnet/model/subnetSearch'
import type { SubnetSearchColumn } from '../features/subnet/types/subnet'
import ContentCard from '../shared/components/ContentCard'
import EmptyTabContent from '../shared/components/EmptyTabContent'
import KeyValueTable from '../shared/components/KeyValueTable'

interface SubnetTabContentProps {
  zoneId: string
}

/** 서브넷 탭 — 서브넷 도메인은 features/subnet이 소유한다(006 이관, research R-01). */
function SubnetTabContent({ zoneId }: SubnetTabContentProps) {
  const [searchColumn, setSearchColumn] = useState<SubnetSearchColumn>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [toolbarKey, setToolbarKey] = useState(0)

  const subnets = SUBNET_FIXTURES.filter(
    (subnet) =>
      subnet.zoneId === zoneId && matchesSubnetSearch(subnet, searchKeyword, searchColumn),
  )

  return (
    <div className="flex flex-col gap-4 pt-2">
      <SubnetTabToolbar
        key={toolbarKey}
        onChangeSearchColumn={setSearchColumn}
        onSearch={setSearchKeyword}
        onClickRefresh={() => {
          setSearchKeyword('')
          setSearchColumn(null)
          setToolbarKey((key) => key + 1)
        }}
      />
      {/* 상세는 세로 스크롤 페이지라 flex 잔여 높이가 없다 — 가상 스크롤
          Table이 요구하는 확정 높이를 고정값으로 준다(Figma 1:48060 ≈ 344px + 여유). */}
      <div className="grid h-[400px]">
        <SubnetTable subnets={subnets} searchApplied={searchKeyword !== ''} />
      </div>
    </div>
  )
}

/**
 * 네트워크 구역 상세 (Figma 1:43528, specs/005-network-zone US5·US6).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - 편집·삭제 확정은 UI 흐름까지만 구현한다(FR-018).
 * - 직접 URL·새로고침 진입을 지원하며, 존재하지 않는 zoneId는
 *   미존재 안내와 목록 링크를 표시한다(contracts/ui-contract.md).
 */
export default function NetworkZoneDetailPage() {
  const { zoneId } = useParams()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<NetworkZoneViewModel | null>(null)

  const zone = NETWORK_ZONE_FIXTURES.find((item) => item.id === zoneId)

  if (zone === undefined) {
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p className="text-[13px] text-gray-600">존재하지 않는 네트워크 구역입니다.</p>
        <Link to="/network/zone" className="text-[13px] text-status-positive underline">
          네트워크 구역 목록으로 이동
        </Link>
      </div>
    )
  }

  const detailItems = [
    { label: '이름', value: zone.name },
    { label: '설명', value: zone.description ?? '-' },
    { label: '생성자', value: zone.creator },
    { label: '생성 일시', value: zone.createdAt },
    { label: '수정자', value: zone.updater },
    { label: '수정 일시', value: zone.updatedAt },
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
        <Tabs
          labels={['서브넷', '네트워크 인터페이스', '행위 이력']}
          components={[
            <SubnetTabContent key="subnet" zoneId={zone.id} />,
            <EmptyTabContent key="interface" />,
            <EmptyTabContent key="history" />,
          ]}
        />
      </div>
      {isEditOpen && (
        <NetworkZoneFormModal
          mode="edit"
          initialValue={{ name: zone.name, description: zone.description ?? '' }}
          onClose={() => setIsEditOpen(false)}
        />
      )}
      <NetworkZoneDeleteDialog target={deleteTarget} onClose={() => setDeleteTarget(null)} />
    </div>
  )
}
