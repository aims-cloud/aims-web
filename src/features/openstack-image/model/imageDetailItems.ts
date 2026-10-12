import { createElement, type ReactNode } from 'react'
import type { KeyValueItem } from '../../../shared/components/KeyValueTable'
import type { OsImage, OsImageStatus } from '../types/openstackImage'
import { formatSize, visibilityLabel, yesNo } from './openstackImagePresentation.ts'

/**
 * 하단 상세 탭·상세 정보 카드 공용 항목 빌더 (Figma 611:20295 / 611:20811, specs/030 data-model.md §2).
 * KeyValueTable이 2개씩 한 행에 놓으므로 좌·우 교대 순서로 8개(4행). 짝수라 fullWidthLastRow 불필요.
 * 목록 셀과 같은 포맷 함수를 써서 값·표기가 어긋나지 않는다(FR-031·032).
 * 상태 Badge는 model 계층이 .tsx·@innogrid/ui를 import하면 node 테스트 러너가 로드할 수 없으므로
 * 렌더 함수로 주입받는다 — 페이지는 components/ImageStatusBadge의 `renderImageStatus`를 넘겨 목록 셀과 같은 컴포넌트를 쓴다.
 * Figma 우열 2번째 라벨 "상세"는 상태 Badge를 담고 있어 "상태"로 보정하고(DIFF-001),
 * 보호됨 값 "공용"은 가시성 오기이므로 boolean을 예/아니오로 표시한다(DIFF-002). ID "-"는 자리표시자(DIFF-003).
 */
export const IMAGE_DETAIL_LABELS = [
  '배포영역',
  'ID',
  '가상서버 이미지명',
  '상태',
  '가시성',
  '보호됨',
  '디스크 포맷',
  '크기',
] as const

export type RenderImageStatus = (status: OsImageStatus) => ReactNode

export function buildImageDetailItems(image: OsImage, renderStatus: RenderImageStatus): KeyValueItem[] {
  return [
    { label: IMAGE_DETAIL_LABELS[0], value: image.deploymentZone },
    { label: IMAGE_DETAIL_LABELS[1], value: image.id },
    {
      label: IMAGE_DETAIL_LABELS[2],
      // 긴 이름은 KeyValueTable 값 셀이 truncate하므로 title로 전체 이름을 노출한다(R-10)
      value: createElement('span', { title: image.name, className: 'block truncate' }, image.name),
    },
    { label: IMAGE_DETAIL_LABELS[3], value: renderStatus(image.status) },
    { label: IMAGE_DETAIL_LABELS[4], value: visibilityLabel(image.visibility) },
    { label: IMAGE_DETAIL_LABELS[5], value: yesNo(image.isProtected) },
    { label: IMAGE_DETAIL_LABELS[6], value: image.diskFormat },
    { label: IMAGE_DETAIL_LABELS[7], value: formatSize(image.sizeMb) },
  ]
}
