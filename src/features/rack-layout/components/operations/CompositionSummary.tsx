import { Badge } from '@innogrid/ui'
import { DEVICE_COLOR_CLASSES, colorKeyForAssetType } from '../../model/rackPresentation'
import { UNTYPED_LABEL } from '../../model/rackOperationsSummary'
import type { RackCompositionSummary } from '../../types/rackOperations'
import OpsSectionFrame from './OpsSectionFrame'

/**
 * 구성 섹션 (specs/019 FR-054). 유형은 assetType 원문 기준 건수이며 2D 색 매핑 스와치를 병기한다(색만으로 의미 전달 금지).
 */
export default function CompositionSummary({ composition }: { composition: RackCompositionSummary }) {
  return (
    <OpsSectionFrame
      id="ops-composition"
      title="장비 구성"
      status="success"
      summary={<span>장비 {composition.deviceCount}대</span>}
    >
      {composition.byType.length === 0 ? (
        <p className="text-[12px] text-gray-400">실장 장비가 없습니다.</p>
      ) : (
        <ul aria-label="장비 유형 분포" className="flex flex-col gap-1">
          {composition.byType.map((entry) => (
            <li key={entry.type} className="flex items-center justify-between gap-2 text-[12px] text-gray-700">
              <span className="flex min-w-0 items-center gap-1.5">
                <span aria-hidden className={`inline-block size-2.5 shrink-0 rounded-sm ${DEVICE_COLOR_CLASSES[entry.type === UNTYPED_LABEL ? 'gray' : colorKeyForAssetType(entry.type)]}`} />
                <span className="truncate">{entry.label}</span>
              </span>
              <span className="shrink-0 font-medium">{entry.count}대</span>
            </li>
          ))}
        </ul>
      )}
      {composition.excludedUnitCount > 0 && (
        <p role="status" className="text-[12px] text-amber-700">
          <Badge color="warning">제외 슬롯 {composition.excludedUnitCount}</Badge>
          <span className="ml-1.5">범위·중첩 검증에서 제외된 슬롯이 있습니다.</span>
        </p>
      )}
    </OpsSectionFrame>
  )
}
