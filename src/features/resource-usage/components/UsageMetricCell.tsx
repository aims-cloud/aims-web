import { Progress } from '@innogrid/ui'
import { metricPercent, type UsageMetric } from '../types/resourceUsage'
import { formatUsageText } from '../model/resourceUsagePresentation'

interface UsageMetricCellProps {
  metric: UsageMetric | null
}

/**
 * 사용률 셀 (Figma 16:189445) — `used / total`(gray-300) + `pct%`(gray-600) 위 행,
 * 아래 innogrid Progress 4px 막대(#0066ff = blue-500 토큰). 값 없음은 "-",
 * total 0은 metricPercent가 0%로 안전 처리(FR-007). 숫자 병기로 색상 단독 전달 금지.
 */
export default function UsageMetricCell({ metric }: UsageMetricCellProps) {
  if (metric === null) {
    return <span className="text-[13px] font-medium text-gray-600">-</span>
  }
  const percent = metricPercent(metric)
  return (
    <div className="flex w-full flex-col gap-1.5 pb-1">
      <div className="flex items-center justify-between gap-2">
        <span className="whitespace-nowrap text-[13px] font-medium text-gray-300">
          {formatUsageText(metric)}
        </span>
        <span className="text-[13px] font-medium text-gray-600">{percent}%</span>
      </div>
      <Progress value={percent} color="#0066ff" customSize={{ width: '100%', height: 4 }} />
    </div>
  )
}
