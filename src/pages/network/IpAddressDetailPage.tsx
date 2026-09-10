import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, Tabs } from '@innogrid/ui'
import ActivityLogTable from '../../features/ip-address/components/ActivityLogTable'
import ActivityLogToolbar from '../../features/ip-address/components/ActivityLogToolbar'
import IpAddressDeleteDialog from '../../features/ip-address/components/IpAddressDeleteDialog'
import IpAddressFormModal from '../../features/ip-address/components/IpAddressFormModal'
import { type FilterOption } from '../../features/ip-address/components/IpAddressToolbar'
import { ACTIVITY_LOG_FIXTURES, IP_ADDRESS_FIXTURES } from '../../features/ip-address/model/fixtures'
import { buildIpDetailItems } from '../../features/ip-address/model/ipDetailItems'
import { matchesActivityLogSearch } from '../../features/ip-address/model/ipSearch'
import type {
  ActivityLogSearchColumn,
  IpAddressViewModel,
} from '../../features/ip-address/types/ipAddress'
import { NETWORK_ZONE_FIXTURES } from '../../features/network-zone/model/fixtures'
import { SUBNET_FIXTURES } from '../../features/subnet/model/fixtures'
import ContentCard from '../../shared/components/ContentCard'
import KeyValueTable from '../../shared/components/KeyValueTable'

interface ActivityLogTabContentProps {
  ipAddressId: string
}

/** 행위 이력 탭 — 검색 상태와 테이블을 묶는다(FR-021). */
function ActivityLogTabContent({ ipAddressId }: ActivityLogTabContentProps) {
  const [searchColumn, setSearchColumn] = useState<ActivityLogSearchColumn>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [toolbarKey, setToolbarKey] = useState(0)

  const logs = ACTIVITY_LOG_FIXTURES.filter(
    (log) =>
      log.ipAddressId === ipAddressId && matchesActivityLogSearch(log, searchKeyword, searchColumn),
  )

  return (
    <div className="flex flex-col gap-4 pt-2">
      <ActivityLogToolbar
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
          Table이 요구하는 확정 높이를 고정값으로 준다(005 검증 제약). */}
      <div className="grid h-[400px]">
        <ActivityLogTable logs={logs} searchApplied={searchKeyword !== ''} />
      </div>
    </div>
  )
}

/**
 * IP 주소 상세 (Figma 3:57597, specs/007-ip-address US5·US6).
 *
 * - 편집·삭제 확정은 UI 흐름까지만이다(FR-019).
 * - 직접 URL·새로고침 진입을 지원하며, 존재하지 않는 ipId는
 *   미존재 안내와 목록 링크를 표시한다(FR-022).
 */
export default function IpAddressDetailPage() {
  const { ipId } = useParams()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<IpAddressViewModel | null>(null)

  const ipAddress = IP_ADDRESS_FIXTURES.find((item) => item.id === ipId)

  if (ipAddress === undefined) {
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p className="text-[13px] text-gray-600">존재하지 않는 IP 주소입니다.</p>
        <Link to="/network/ip-address" className="text-[13px] text-status-positive underline">
          IP 주소 목록으로 이동
        </Link>
      </div>
    )
  }

  const zoneOptions: FilterOption[] = NETWORK_ZONE_FIXTURES.map((zone) => ({
    value: zone.id,
    label: zone.name,
  }))
  const getSubnetOptions = (zoneId: string): FilterOption[] =>
    SUBNET_FIXTURES.filter((subnet) => subnet.zoneId === zoneId).map((subnet) => ({
      value: subnet.id,
      label: subnet.cidr,
    }))

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <div className="flex items-center gap-1.5">
        <Button color="secondary" onClick={() => setIsEditOpen(true)}>
          편집
        </Button>
        <Button color="secondary" onClick={() => setDeleteTarget(ipAddress)}>
          삭제
        </Button>
      </div>
      <ContentCard title="상세 정보">
        <KeyValueTable items={buildIpDetailItems(ipAddress)} />
      </ContentCard>
      <div className="flex flex-col pt-2">
        <Tabs
          labels={['행위 이력']}
          components={[<ActivityLogTabContent key="history" ipAddressId={ipAddress.id} />]}
        />
      </div>
      {isEditOpen && (
        <IpAddressFormModal
          mode="edit"
          zoneOptions={zoneOptions}
          getSubnetOptions={getSubnetOptions}
          initialValue={{
            method: 'single',
            zoneId: ipAddress.zoneId,
            subnetId: ipAddress.subnetId,
            octets: [
              ipAddress.ip.split('.')[0] ?? '',
              ipAddress.ip.split('.')[1] ?? '',
              ipAddress.ip.split('.')[2] ?? '',
              ipAddress.ip.split('.')[3] ?? '',
            ],
            description: ipAddress.description ?? '',
          }}
          onClose={() => setIsEditOpen(false)}
        />
      )}
      <IpAddressDeleteDialog
        targets={deleteTarget === null ? null : [deleteTarget]}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
