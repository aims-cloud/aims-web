import { Link } from 'react-router-dom'
import openstackIcon from '../../../shared/assets/openstack.png'
import type { KeyValueItem } from '../../../shared/components/KeyValueTable'
import IpStatusBadge from '../components/IpStatusBadge'
import type { IpAddressViewModel } from '../types/ipAddress'

/** "이름 (id)" 병기 표기 — 할당 자원·포트 그룹 (ID) 필드(Figma 1:53717). */
function withId(name: string | null, id: string | null): string {
  if (name === null) return '-'
  return id === null ? name : `${name} (${id})`
}

/**
 * 상세 14필드 항목 (Figma 1:53717 — 하단 패널 상세 탭과 상세 화면 카드가 공유).
 * 구역·서브넷 값은 각 상세 화면으로의 링크, 상태는 칩, 할당 자원은 아이콘+링크 스타일.
 */
export function buildIpDetailItems(ipAddress: IpAddressViewModel): KeyValueItem[] {
  return [
    { label: 'IP 주소', value: ipAddress.ip },
    {
      label: '네트워크 구역',
      value: (
        <Link to={`/network/zone/${ipAddress.zoneId}`} className="truncate text-status-positive">
          {ipAddress.zoneName}
        </Link>
      ),
    },
    {
      label: '서브넷 (CIDR)',
      value: (
        <Link
          to={`/network/subnet/${ipAddress.subnetId}`}
          className="truncate text-status-positive"
        >
          {ipAddress.subnetCidr}
        </Link>
      ),
    },
    { label: '상태', value: <IpStatusBadge status={ipAddress.status} /> },
    // SUBNET-API-UI-DIFF-015: 서버 resourceType 원문 텍스트
    { label: '자원 종류', value: ipAddress.resourceKind ?? '-' },
    {
      label: '할당 자원 (ID)',
      // 링크 스타일 표시만 — 대상 자원 화면이 없어 클릭 이동은 없다(승계 결정).
      value:
        ipAddress.resourceName !== null ? (
          <span className="flex min-w-0 items-center gap-1.5">
            {ipAddress.resourceType === 'openstack' && (
              <img src={openstackIcon} alt="OpenStack" className="size-4 shrink-0" />
            )}
            <span className="truncate text-status-positive">
              {withId(ipAddress.resourceName, ipAddress.resourceId)}
            </span>
          </span>
        ) : (
          '-'
        ),
    },
    // IP-ADDRESS-API-UI-DIFF-004: portGroupId 계약 없음 → 이름만. IP-ADDRESS-API-UI-DIFF-022: 할당 자원 링크는 이동 없음
    { label: '연결된 포트 그룹 (ID)', value: withId(ipAddress.portGroup, ipAddress.portGroupId) },
    { label: 'MAC 주소', value: ipAddress.macAddress ?? '-' },
    { label: '별칭', value: ipAddress.alias ?? '-' },
    { label: '설명', value: ipAddress.description ?? '-' },
    { label: '생성자', value: ipAddress.creator },
    { label: '생성 일시', value: ipAddress.createdAt },
    { label: '수정자', value: ipAddress.updater },
    { label: '수정 일시', value: ipAddress.updatedAt },
  ]
}
