import { createElement } from 'react'
import type { KeyValueItem } from '../../../shared/components/KeyValueTable'
import type { OsSecurityGroup } from '../types/openstackSecurityGroup'
import { textOrDash } from './openstackSecurityGroupPresentation.ts'

/**
 * 하단 상세 탭·상세 정보 카드 공용 항목 빌더 (Figma 611:21873 / 611:23962, specs/031 data-model.md §2).
 * KeyValueTable이 2개씩 한 행에 놓으므로 좌·우 순서로 4개(2행). 짝수라 fullWidthLastRow 불필요.
 * 목록 셀과 같은 `textOrDash`를 써서 값·표기가 어긋나지 않는다(FR-031·032).
 * model 계층은 `.tsx`를 import하면 node 테스트 러너가 로드할 수 없으므로 span은 createElement로 만든다(030 선례).
 * Figma ID "-"는 자리표시자(SG-DIFF-001).
 */
export const SECURITY_GROUP_DETAIL_LABELS = ['배포영역', 'ID', '보안 그룹명', '설명'] as const

function truncated(text: string) {
  // 긴 값은 KeyValueTable 값 셀이 truncate하므로 title로 전체를 노출한다(R-09)
  return createElement('span', { title: text, className: 'block truncate' }, text)
}

export function buildSecurityGroupDetailItems(group: OsSecurityGroup): KeyValueItem[] {
  return [
    { label: SECURITY_GROUP_DETAIL_LABELS[0], value: group.deploymentZone },
    { label: SECURITY_GROUP_DETAIL_LABELS[1], value: group.id },
    { label: SECURITY_GROUP_DETAIL_LABELS[2], value: truncated(group.name) },
    { label: SECURITY_GROUP_DETAIL_LABELS[3], value: truncated(textOrDash(group.description)) },
  ]
}
