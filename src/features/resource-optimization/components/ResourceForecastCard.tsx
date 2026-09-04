import { TooltipIcon } from '@innogrid/ui'
import { formatUsageRate } from '../model/optimizationPresentation'
import type { ResourceMetricDiagnosis } from '../types/resourceOptimization'
import ResourceForecastChart from './ResourceForecastChart'
import ScaleUpForecastTooltip from './ScaleUpForecastTooltip'

interface ResourceForecastCardProps {
  metric: ResourceMetricDiagnosis
  graphRange: [number, number]
  rangeDates: string[]
}

/**
 * metric 진단 카드 — CPU·메모리·디스크 공간 3장이 공유한다(FR-010, Figma 13:121602).
 * 좌측 값(증설 시점 display value·사용률)은 fixture 권위값 그대로(FR-011 —
 * '365+일'을 숫자로 자르지 않는다).
 */
export default function ResourceForecastCard({
  metric,
  graphRange,
  rangeDates,
}: ResourceForecastCardProps) {
  return (
    <div className="flex flex-col rounded-md border border-gray-75 bg-white">
      <div className="border-b border-gray-50 px-4 py-3">
        <p className="text-[13px] font-semibold text-gray-900">{metric.title}</p>
      </div>
      <div className="flex">
        <div className="flex w-[196px] shrink-0 flex-col border-r border-gray-50 p-4">
          <div className="flex items-center gap-1">
            <p className="text-[13px] font-medium text-gray-600">인프라 증설 시점 예측</p>
            {/* rich content 툴팁 — hover와 키보드 focus 모두 지원(Radix, FR-017) */}
            <TooltipIcon
              content={<ScaleUpForecastTooltip metric={metric} />}
              aria-label="증설 예측 시점 안내"
            />
          </div>
          <p className="pt-3 text-[28px] font-bold text-brand">{metric.scaleUp.displayValue}</p>
          <div className="mt-auto flex items-center justify-between border-t border-gray-50 pt-3">
            <span className="text-[13px] font-medium text-gray-600">사용률</span>
            <span className="text-[13px] font-bold text-gray-900">
              {formatUsageRate(metric.usageRate)}
            </span>
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
          <div className="flex items-center gap-1">
            <p className="text-[13px] font-medium text-gray-600">인프라 자원 사용률 예측 그래프</p>
            <TooltipIcon
              content="과거 값이 존재하지 않을 경우 X로 표시됩니다."
              aria-label="그래프 안내"
            />
          </div>
          <ResourceForecastChart metric={metric} graphRange={graphRange} rangeDates={rangeDates} />
        </div>
      </div>
    </div>
  )
}
