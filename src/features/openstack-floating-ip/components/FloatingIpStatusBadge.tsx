import { Badge } from '@innogrid/ui'
import { statusBadgeColor } from '../model/openstackFloatingIpPresentation'
import type { OsFloatingIpStatus } from '../types/openstackFloatingIp'

/**
 * 유동 IP 상태 Badge (Figma 611:24532 상태 컬럼 "Down" 회색, specs/032 plan D-8, clarify FIP-DIFF-004).
 * 목록 셀과 상세 항목(하단 탭·상세 카드)이 같은 컴포넌트를 써서 라벨·색이 어긋나지 않는다(FR-018·031).
 */
export default function FloatingIpStatusBadge({ status }: { status: OsFloatingIpStatus }) {
  return <Badge color={statusBadgeColor(status)}>{status}</Badge>
}
