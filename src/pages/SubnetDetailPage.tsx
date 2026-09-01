import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, Tabs, useTableSelection } from '@innogrid/ui'
import SubnetIpAddressTable from '../features/ip-address/components/SubnetIpAddressTable'
import SubnetIpAddressToolbar from '../features/ip-address/components/SubnetIpAddressToolbar'
import { IP_ADDRESS_FIXTURES } from '../features/ip-address/model/fixtures'
import { matchesIpAddressSearch } from '../features/ip-address/model/ipSearch'
import type { IpSearchColumn } from '../features/ip-address/types/ipAddress'
import { NETWORK_ZONE_FIXTURES } from '../features/network-zone/model/fixtures'
import IpUsageIndicator from '../features/subnet/components/IpUsageIndicator'
import SubnetDeleteDialog from '../features/subnet/components/SubnetDeleteDialog'
import SubnetFormModal from '../features/subnet/components/SubnetFormModal'
import { SUBNET_FIXTURES } from '../features/subnet/model/fixtures'
import type { SubnetViewModel } from '../features/subnet/types/subnet'
import ContentCard from '../shared/components/ContentCard'
import EmptyTabContent from '../shared/components/EmptyTabContent'
import KeyValueTable from '../shared/components/KeyValueTable'

interface IpAddressTabContentProps {
  subnetId: string
}

/** IP 주소 탭 — IP 도메인은 features/ip-address가 소유한다(007 이관, research R-01). */
function IpAddressTabContent({ subnetId }: IpAddressTabContentProps) {
  const { rowSelection, setRowSelection } = useTableSelection()
  const [searchColumn, setSearchColumn] = useState<IpSearchColumn>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [toolbarKey, setToolbarKey] = useState(0)

  const ipAddresses = IP_ADDRESS_FIXTURES.filter(
    (ipAddress) =>
      ipAddress.subnetId === subnetId &&
      matchesIpAddressSearch(ipAddress, searchKeyword, searchColumn),
  )

  const selectedCount = Object.values(rowSelection).filter(Boolean).length

  return (
    <div className="flex flex-col gap-4 pt-2">
      <SubnetIpAddressToolbar
        key={toolbarKey}
        selectedCount={selectedCount}
        onChangeSearchColumn={setSearchColumn}
        onSearch={setSearchKeyword}
        onClickRefresh={() => {
          setSearchKeyword('')
          setSearchColumn(null)
          setRowSelection({})
          setToolbarKey((key) => key + 1)
        }}
      />
      {/* 상세는 세로 스크롤 페이지라 flex 잔여 높이가 없다 — 가상 스크롤
          Table이 요구하는 확정 높이를 고정값으로 준다(005 검증 제약). */}
      <div className="grid h-[400px]">
        <SubnetIpAddressTable
          ipAddresses={ipAddresses}
          searchApplied={searchKeyword !== ''}
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
        />
      </div>
    </div>
  )
}

/**
 * 서브넷 상세 (Figma 1:48604, specs/006-subnet US5·US6).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - 수정·삭제 확정은 UI 흐름까지만이다(FR-019).
 * - 직접 URL·새로고침 진입을 지원하며, 존재하지 않는 subnetId는
 *   미존재 안내와 목록 링크를 표시한다(FR-026).
 */
export default function SubnetDetailPage() {
  const { subnetId } = useParams()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<SubnetViewModel | null>(null)

  const subnet = SUBNET_FIXTURES.find((item) => item.id === subnetId)

  if (subnet === undefined) {
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p className="text-[13px] text-gray-600">존재하지 않는 서브넷입니다.</p>
        <Link to="/network/subnet" className="text-[13px] text-status-positive underline">
          서브넷 목록으로 이동
        </Link>
      </div>
    )
  }

  const zoneOptions = NETWORK_ZONE_FIXTURES.map((zone) => ({ value: zone.id, label: zone.name }))

  const detailItems = [
    { label: '서브넷 (CIDR)', value: subnet.cidr },
    { label: '네트워크 구역', value: subnet.zoneName },
    { label: 'IP 주소 범위', value: subnet.ipRange },
    {
      label: 'IP 주소 이용',
      value: <IpUsageIndicator used={subnet.ipUsed} total={subnet.ipTotal} />,
    },
    { label: '기본 게이트웨이', value: subnet.gateway ?? '-' },
    { label: '설명', value: subnet.description ?? '-' },
    { label: '생성자', value: subnet.creator },
    { label: '생성 일시', value: subnet.createdAt },
    { label: '수정자', value: subnet.updater },
    { label: '수정 일시', value: subnet.updatedAt },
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
        <Tabs
          labels={['IP 주소', '행위 이력']}
          components={[
            <IpAddressTabContent key="ip" subnetId={subnet.id} />,
            <EmptyTabContent key="history" />,
          ]}
        />
      </div>
      {isEditOpen && (
        <SubnetFormModal
          mode="edit"
          zoneOptions={zoneOptions}
          initialValue={{
            zoneId: subnet.zoneId,
            cidr: subnet.cidr,
            gateway: subnet.gateway ?? '',
            description: subnet.description ?? '',
          }}
          onClose={() => setIsEditOpen(false)}
        />
      )}
      <SubnetDeleteDialog target={deleteTarget} onClose={() => setDeleteTarget(null)} />
    </div>
  )
}
