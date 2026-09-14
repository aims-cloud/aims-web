import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button, Tabs } from '@innogrid/ui'
import { IP_ID_PATTERN, classifyIpError, ipErrorMessage } from '../../features/ip-address/api/ipAddressQueries'
import IpAddressDeleteDialog from '../../features/ip-address/components/IpAddressDeleteDialog'
import IpAddressFormModal from '../../features/ip-address/components/IpAddressFormModal'
import { type FilterOption } from '../../features/ip-address/components/IpAddressToolbar'
import { useDeleteIps, useUpdateIp } from '../../features/ip-address/hooks/useIpAddressMutations'
import { useIpQuery } from '../../features/ip-address/hooks/useIpAddressQueries'
import { buildIpDetailItems } from '../../features/ip-address/model/ipDetailItems'
import type { IpAddressViewModel } from '../../features/ip-address/types/ipAddress'
import { useNetworkZonesQuery } from '../../features/network-zone/hooks/useNetworkZoneQueries'
import ContentCard from '../../shared/components/ContentCard'
import KeyValueTable from '../../shared/components/KeyValueTable'
import IpAddressHistoryTab from './IpAddressHistoryTab'

function NotFoundMessage({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-start gap-3 px-6 pb-6">
      <p className="text-[13px] text-gray-600">{text}</p>
      <Link to="/network/ip-address" className="text-[13px] text-status-positive underline">
        IP 주소 목록으로 이동
      </Link>
    </div>
  )
}

/** ip를 4옥텟으로 분해한다 — edit 프리필용. */
function toOctets(ip: string): [string, string, string, string] {
  const parts = ip.split('.')
  return [parts[0] ?? '', parts[1] ?? '', parts[2] ?? '', parts[3] ?? '']
}

/**
 * IP 주소 상세 (Figma 3:57597, specs/007-ip-address US5·US6, Phase 2 API 연동).
 *
 * - IP-ADDRESS-API-UI-DIFF-002·015: `GET /network/ip-addresses/{ipId}`(useIpQuery, 목록 캐시 initialData). 직접 URL·새로고침 진입 지원(FR-029).
 *   숫자가 아닌 ipId는 서버가 403 빈 body를 주어 권한 오류와 구분되지 않으므로 요청 없이 미존재 안내.
 * - IP-ADDRESS-API-UI-DIFF-018: 로딩 / 미존재(404) / 권한(403) / 그 외 오류(재시도) / 성공 5상태 분기.
 * - IP-ADDRESS-API-UI-DIFF-016: 행위 이력 탭은 소속 서브넷 단위 이력(IpAddressHistoryTab).
 * - IP-ADDRESS-API-UI-DIFF-011·012: 편집(설명만, 잠금 프리필)·삭제(성공 시 목록 이동) 연동. 결과는 025 공통 토스트.
 */
export default function IpAddressDetailPage() {
  const { ipId = '' } = useParams()
  const navigate = useNavigate()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<IpAddressViewModel | null>(null)

  const ipQuery = useIpQuery(ipId)
  const zonesQuery = useNetworkZonesQuery()
  const updateIp = useUpdateIp(ipId)
  const deleteIps = useDeleteIps()

  if (!IP_ID_PATTERN.test(ipId)) {
    return <NotFoundMessage text="존재하지 않는 IP 주소입니다." />
  }

  if (ipQuery.isPending) {
    return <p className="px-6 pb-6 text-[13px] text-gray-300">IP 주소 정보를 불러오는 중입니다.</p>
  }

  if (ipQuery.isError) {
    const kind = classifyIpError(ipQuery.error)
    if (kind === 'not-found' || kind === 'forbidden') {
      return <NotFoundMessage text={ipErrorMessage(ipQuery.error)} />
    }
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p role="alert" className="text-[13px] text-red-500">
          {ipErrorMessage(ipQuery.error)}
        </p>
        <Button color="secondary" onClick={() => void ipQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    )
  }

  const ipAddress = ipQuery.data
  // IP-ADDRESS-API-UI-DIFF-008: 구역 옵션은 005 훅으로 주입(편집 모달은 잠금 상태라 현재 구역 표시용)
  const zoneOptions: FilterOption[] = (zonesQuery.data ?? []).map((zone) => ({ value: zone.id, label: zone.name }))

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
          components={[<IpAddressHistoryTab key="history" subnetId={ipAddress.subnetId} active height={400} />]}
        />
      </div>
      {isEditOpen && (
        <IpAddressFormModal
          mode="edit"
          zoneOptions={zoneOptions}
          subnetOptions={[{ value: ipAddress.subnetId, label: ipAddress.subnetCidr }]}
          onChangeZone={() => undefined}
          initialValue={{
            method: 'single',
            zoneId: ipAddress.zoneId,
            subnetId: ipAddress.subnetId,
            octets: toOctets(ipAddress.ip),
            endOctets: ['', '', '', ''],
            description: ipAddress.description ?? '',
          }}
          isSubmitting={updateIp.isPending}
          onSubmit={(value) => updateIp.mutate(value.description, { onSuccess: () => setIsEditOpen(false) })}
          onClose={() => setIsEditOpen(false)}
        />
      )}
      <IpAddressDeleteDialog
        targets={deleteTarget === null ? null : [deleteTarget]}
        isPending={deleteIps.isPending}
        onConfirm={(targets) =>
          deleteIps.mutate(targets, {
            onSuccess: (result) => {
              if (result.failed.length === 0) {
                setDeleteTarget(null)
                navigate('/network/ip-address')
              }
            },
          })
        }
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
