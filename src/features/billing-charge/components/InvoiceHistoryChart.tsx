import { CHART_COLORS, LineChart } from '@innogrid/ui/charts'
import { formatNumber, toMonthAxisLabel } from '../model/billingChargePresentation'
import type { Invoice } from '../types/billingCharge'

interface InvoiceHistoryChartProps {
  history: Invoice['history']
}

/**
 * 최근 1년간 청구 금액 차트 (Figma 10:111216 — 단일 계열 라인).
 * innogrid LineChart(@innogrid/ui/charts — R-2 서브패스) 사용, 직접 SVG 금지.
 * 고정 높이 박스 래핑은 012 ReportChartCard 선례.
 */
export default function InvoiceHistoryChart({ history }: InvoiceHistoryChartProps) {
  if (history.length === 0) {
    return (
      <div className="flex h-[120px] items-center justify-center border-y border-gray-100 text-[13px] font-medium text-gray-300">
        최근 1년간 청구 금액 데이터가 없습니다.
      </div>
    )
  }

  return (
    <div className="h-[320px] rounded border border-gray-50 p-4">
      <LineChart
        data={history}
        categoryKey="month"
        valueKeys={['amount']}
        valueConfig={{
          amount: { name: '청구 금액', color: CHART_COLORS.light[0], showSymbol: false },
        }}
        categoryFormatter={(value) => toMonthAxisLabel(String(value))}
        valueFormatter={(value) => formatNumber(value)}
        showLegend={false}
      />
    </div>
  )
}
