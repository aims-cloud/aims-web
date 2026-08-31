import { useEffect, useRef } from 'react'
import * as echarts from 'echarts/core'
import { ScatterChart as EchartsScatterChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

/**
 * 분포 산점도의 echarts 직접 래퍼.
 *
 * innogrid-ui MCP 문서에 산점도 컴포넌트가 없어 직접 구현한다
 * (clarify 2026-08-31 결정, research D-1). 축 제목·테두리·범례는
 * DistributionChartCard가 Figma(1:18012) 구조 그대로 그리므로
 * 차트 자체는 포인트와 툴팁만 담당한다.
 */
echarts.use([EchartsScatterChart, GridComponent, TooltipComponent, CanvasRenderer])

export interface ScatterSeriesData<TPayload> {
  name: string
  color: string
  points: { x: number; y: number; payload: TPayload }[]
}

interface ScatterChartProps<TPayload> {
  series: ScatterSeriesData<TPayload>[]
  /** hover 툴팁 내용(HTML). Figma 1:18053·1:18070의 카드형 툴팁을 만든다. */
  tooltipFormatter: (payload: TPayload) => string
}

interface ScatterPointParams<TPayload> {
  data: { payload: TPayload }
}

const isPointParams = <TPayload,>(params: unknown): params is ScatterPointParams<TPayload> =>
  typeof params === 'object' && params !== null && 'data' in params

export default function ScatterChart<TPayload>({
  series,
  tooltipFormatter,
}: ScatterChartProps<TPayload>) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (container === null) return

    const chart = echarts.init(container)
    chartRef.current = chart

    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(container)

    return () => {
      observer.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  useEffect(() => {
    const chart = chartRef.current
    if (chart === null) return

    chart.setOption(
      {
        grid: { top: 8, right: 8, bottom: 8, left: 8 },
        xAxis: {
          type: 'value',
          min: 0,
          max: 100,
          // Figma 1:18012는 눈금 없이 축 제목만 보여준다. 축선은 카드의 border가 담당.
          axisLabel: { show: false },
          axisTick: { show: false },
          axisLine: { show: false },
          splitLine: { show: false },
        },
        yAxis: {
          type: 'value',
          min: 0,
          max: 100,
          axisLabel: { show: false },
          axisTick: { show: false },
          axisLine: { show: false },
          splitLine: { show: false },
        },
        tooltip: {
          trigger: 'item',
          backgroundColor: '#ffffff',
          borderColor: '#cfcfcf',
          padding: 0,
          formatter: (params: unknown) =>
            isPointParams<TPayload>(params) ? tooltipFormatter(params.data.payload) : '',
        },
        series: series.map((entry) => ({
          type: 'scatter',
          name: entry.name,
          symbolSize: 10,
          itemStyle: { color: entry.color },
          data: entry.points.map((point) => ({ value: [point.x, point.y], payload: point.payload })),
        })),
      },
      { notMerge: true },
    )
  }, [series, tooltipFormatter])

  return <div ref={containerRef} className="size-full" />
}
