import { CHART_COLORS, LineChart } from '@innogrid/ui/charts'
import type { PanelScope, PcieReplayViewModel } from '../types/explorer'
import PanelMatrix from './PanelMatrix'
import PanelSection from './PanelSection'
import SidePanel from './SidePanel'

interface PcieReplayPanelProps {
  scope: PanelScope
  data: PcieReplayViewModel
  onClose: () => void
}

/**
 * PCIe Replay Counter 사이드패널 (Figma 10:82148, FR-015).
 * instance 스코프면 해당 GPU 데이터만 필터한다(레이아웃 동일 — spec Clarifications).
 */
export default function PcieReplayPanel({ scope, data, onClose }: PcieReplayPanelProps) {
  const perGpu = scope.type === 'instance' ? data.perGpu.filter((entry) => entry.gpuId === scope.gpuId) : data.perGpu
  const trendSeries =
    scope.type === 'instance' ? data.trendSeries.filter((entry) => entry.gpuId === scope.gpuId) : data.trendSeries

  const colors = CHART_COLORS.light
  const chartData = (trendSeries[0]?.points ?? []).map((point, index) => {
    const row: Record<string, string | number> = { time: point.time }
    for (const series of trendSeries) {
      row[series.gpuLabel] = series.points[index]?.value ?? 0
    }
    return row
  })
  const valueConfig = Object.fromEntries(
    trendSeries.map((series, index) => [
      series.gpuLabel,
      { name: series.gpuLabel, color: colors[index % colors.length], showSymbol: false },
    ]),
  )

  return (
    <SidePanel title="PCIe Replay Counter" onClose={onClose}>
      <PanelSection title="GPU별 현황">
        <PanelMatrix
          rowHeader="항목"
          rowLabels={['누적값', '최근 1시간', '최근 24시간']}
          columns={perGpu.map((entry) => ({
            label: entry.gpuLabel,
            cells: [entry.cumulative, entry.lastHourDelta, entry.lastDayDelta],
          }))}
        />
      </PanelSection>
      <PanelSection title="증가 추이 (최근 24시간)">
        <div className="flex flex-col gap-1 rounded-md border border-gray-75 p-4">
          <div className="h-[220px]">
            <LineChart<Record<string, string | number>>
              data={chartData}
              categoryKey="time"
              valueKeys={trendSeries.map((series) => series.gpuLabel)}
              valueConfig={valueConfig}
            />
          </div>
          <p className="text-right text-[12px] font-medium text-gray-300">단위: 회/h</p>
        </div>
      </PanelSection>
    </SidePanel>
  )
}
