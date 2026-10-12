import type { KeyValueItem } from '../../../shared/components/KeyValueTable'
import type { OsFlavor } from '../types/openstackFlavor'
import { formatMemory, gb, yesNo } from './openstackFlavorPresentation.ts'

/**
 * 하단 상세 탭·상세 정보 카드 공용 항목 빌더 (Figma 609:12426 / 609:14879, specs/029 data-model.md §2).
 * KeyValueTable이 2개씩 한 행에 놓으므로 좌·우 교대 순서로 10개(5행). 짝수라 fullWidthLastRow 불필요.
 * 목록 셀과 같은 포맷 함수를 써서 값·표기가 어긋나지 않는다(FR-031·032).
 * Figma의 ID "-"·"4 MB"는 자리표시자이므로 fixture 값을 그대로 쓴다(spec DIFF-002·003).
 */
export function buildFlavorDetailItems(flavor: OsFlavor): KeyValueItem[] {
  return [
    { label: '배포영역', value: flavor.deploymentZone },
    { label: 'ID', value: flavor.id },
    { label: '사양명', value: flavor.name },
    { label: 'vCores', value: String(flavor.vcpus) },
    { label: 'Memory', value: formatMemory(flavor.memoryMb) },
    { label: '디스크 총계', value: gb(flavor.rootDiskGb) },
    { label: 'Ephemeral 디스크', value: gb(flavor.ephemeralDiskGb) },
    { label: 'Swap 디스크', value: gb(flavor.swapDiskGb) },
    { label: 'RX/TX 요인', value: String(flavor.rxTxFactor) },
    { label: '공용', value: yesNo(flavor.isPublic) },
  ]
}
