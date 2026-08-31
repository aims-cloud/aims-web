import ScatterChart, { type ScatterSeriesData } from './ScatterChart'

/**
 * 분포 차트 카드 골격 (Figma 1:18012 "자원 탐색기_모니터링_그래프_카드").
 * 디자인 시스템에 카드 컴포넌트가 없어 직접 구현한다(research R-005).
 * 축 제목과 축선(테두리), 하단 범례는 Figma 구조를 그대로 따른다.
 */
interface DistributionChartCardProps<TPayload> {
  title: string
  xLabel: string
  yLabel: string
  legend: { label: string; color: string }[]
  series: ScatterSeriesData<TPayload>[]
  tooltipFormatter: (payload: TPayload) => string
}

export default function DistributionChartCard<TPayload>({
  title,
  xLabel,
  yLabel,
  legend,
  series,
  tooltipFormatter,
}: DistributionChartCardProps<TPayload>) {
  return (
    <div className="flex h-[360px] flex-col rounded-md border border-gray-75 bg-white">
      <div className="flex h-[52px] shrink-0 items-center px-4">
        <p className="text-[14px] font-semibold text-gray-900">{title}</p>
      </div>
      <div className="flex min-h-0 flex-1 flex-col px-5 pt-5">
        <div className="flex min-h-0 flex-1">
          <div className="flex items-center border-r border-gray-75 pr-2.5">
            <span className="rotate-180 text-[12px] font-medium text-gray-300 [writing-mode:vertical-rl]">
              {yLabel}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <ScatterChart series={series} tooltipFormatter={tooltipFormatter} />
          </div>
        </div>
        <div className="flex shrink-0">
          {/* 좌측 y축 열 폭만큼 비워 x축 선이 차트 영역에만 걸치게 한다 */}
          <div className="w-6" />
          <div className="flex flex-1 justify-center border-t border-gray-75 py-2.5">
            <span className="text-[12px] font-medium text-gray-300">{xLabel}</span>
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2.5 px-5 pb-5 pt-2.5">
        {legend.map((item) => (
          <span key={item.label} className="flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-[12px] font-medium text-gray-300">{item.label}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
