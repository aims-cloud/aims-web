import { CHART_COLORS, VerticalBarChart } from '@innogrid/ui/charts'
import { formatNumber, type AnalysisChartRow } from '../model/usageAmountPresentation'

interface UsageAmountBarChartProps {
  rows: AnalysisChartRow[]
  /** 툴팁·범례용 시리즈명 — 상세 '청구 금액', 그 외 '이용 금액'(FR-015). */
  seriesName: string
}

/**
 * 분석 막대 차트 (Figma 10:114109 — 파란 단일 시리즈, 범례 없음).
 * innogrid VerticalBarChart(@innogrid/ui/charts — repo 첫 사용, research R-2) 사용,
 * 직접 SVG·canvas·CSS 막대 금지(FR-020). valueConfig 키는 label(LineChart의 name과
 * 다름 — R-2), 기본 툴팁이 '기준값 + label + valueFormatter 값'을 표시해 Figma
 * 툴팁 형태를 충족한다. 고정 높이 래퍼는 SeriesChart 선례.
 */
export default function UsageAmountBarChart({ rows, seriesName }: UsageAmountBarChartProps) {
  return (
    <div
      className="h-[380px]"
      role="img"
      aria-label={`${seriesName} 막대 차트 — ${rows.length}개 항목`}
    >
      <VerticalBarChart
        data={rows}
        categoryKey="category"
        valueKeys={['amount'] as const}
        valueConfig={{ amount: { label: seriesName, color: CHART_COLORS.light[0] } }}
        valueFormatter={(value) => `${formatNumber(value)}원`}
        barWidth="40%"
        showLegend={false}
      />
    </div>
  )
}
