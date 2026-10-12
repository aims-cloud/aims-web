import { Badge } from '@innogrid/ui'
import { statusBadgeColor } from '../model/openstackImagePresentation'
import type { OsImageStatus } from '../types/openstackImage'

/**
 * 이미지 상태 Badge (Figma 611:18317 상태 컬럼 "Active" 초록, specs/030 plan D-8·D-9).
 * 목록 셀과 상세 항목(하단 탭·상세 카드)이 같은 컴포넌트를 써서 라벨·색이 어긋나지 않는다(FR-031).
 */
export default function ImageStatusBadge({ status }: { status: OsImageStatus }) {
  return <Badge color={statusBadgeColor(status)}>{status}</Badge>
}

