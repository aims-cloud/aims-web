import type { EChartsCoreOption } from 'echarts/core'
import type { ForecastPoint, ScaleUpPrediction } from '../types/resourceOptimization'

/**
 * BaseChart(raw echarts option) 빌더 — 3개 metric 카드와 증설 툴팁 미니 차트가
 * 공유한다(specs/018 research R-3a). LineChart는 점선·신뢰구간·기준선을 표현할 수
 * 없어(설치 d.ts 확정) BaseChart를 쓴다. 직접 SVG path 없음(FR-015).
 */

/** 시각 토큰 — src/index.css의 brand/status 토큰과 동일 값(임의 hex 지양). */
const COLOR_ACTUAL = '#525252'
const COLOR_FORECAST = '#268eff'
const COLOR_BAND = 'rgba(38, 142, 255, 0.14)'
const COLOR_ANALYSIS = '#b8b8b8'
const COLOR_THRESHOLD = '#dc4646'
const COLOR_TREND = '#31ab17'
const COLOR_AXIS_LABEL = '#8b8b8b'
const COLOR_SPLIT_LINE = '#e8e8e8'

const ACTUAL_SERIES = '실제 사용률'
const FORECAST_SERIES = '예측 사용률'

interface ForecastChartInput {
  /** graphRange가 이미 적용된 표시용 점들(sliceForecastPoints 결과) */
  points: ForecastPoint[]
  /** 표시 점 기준 분석 시점 index(실제 구간 마지막) */
  analysisIndex: number
  threshold: number
}

/**
 * 사용률 예측 차트 option (FR-012~015, ui-contract §6).
 * null은 그대로 전달한다 — echarts line은 null에서 선을 끊는다(0 변환 금지, FR-014).
 */
export function buildForecastChartOption({
  points,
  analysisIndex,
  threshold,
}: ForecastChartInput): EChartsCoreOption {
  const categories = points.map((point) => point.category)
  const analysisCategory = points[analysisIndex]?.category
  const lowerData = points.map((point) => point.lowerBound)
  // band는 lower 위에 (upper - lower)만 쌓아 하한~상한 사이만 채운다(stack 트릭)
  const bandDeltaData = points.map((point) =>
    point.lowerBound === null || point.upperBound === null
      ? null
      : Math.round((point.upperBound - point.lowerBound) * 100) / 100,
  )

  return {
    animation: false,
    grid: { left: 40, right: 16, top: 12, bottom: 28 },
    tooltip: {
      trigger: 'axis',
      formatter: (params: unknown) => {
        const items = params as { seriesName: string; name: string; value: number | null }[]
        const header = items[0]?.name ?? ''
        const lines = items
          .filter((item) => item.seriesName === ACTUAL_SERIES || item.seriesName === FORECAST_SERIES)
          // 과거 값이 존재하지 않을 경우 X로 표시한다(FR-018)
          .map((item) => `${item.seriesName}: ${item.value ?? 'X'}`)
        return [header, ...lines].join('<br/>')
      },
    },
    xAxis: {
      type: 'category',
      data: categories,
      boundaryGap: false,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: COLOR_SPLIT_LINE } },
      axisLabel: { color: COLOR_AXIS_LABEL, fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: 100,
      interval: 25,
      axisLabel: { color: COLOR_AXIS_LABEL, fontSize: 11 },
      splitLine: { lineStyle: { type: 'dashed', color: COLOR_SPLIT_LINE } },
    },
    series: [
      {
        name: 'band-lower',
        type: 'line',
        data: lowerData,
        stack: 'confidence-band',
        lineStyle: { opacity: 0 },
        symbol: 'none',
        silent: true,
        emphasis: { disabled: true },
      },
      {
        name: 'band-delta',
        type: 'line',
        data: bandDeltaData,
        stack: 'confidence-band',
        lineStyle: { opacity: 0 },
        areaStyle: { color: COLOR_BAND },
        symbol: 'none',
        silent: true,
        emphasis: { disabled: true },
      },
      {
        name: ACTUAL_SERIES,
        type: 'line',
        data: points.map((point) => point.actual),
        // null 결측은 선이 끊긴다 — connectNulls를 켜지 않는다(FR-014)
        connectNulls: false,
        symbol: 'none',
        lineStyle: { color: COLOR_ACTUAL, width: 1.5 },
        itemStyle: { color: COLOR_ACTUAL },
      },
      {
        name: FORECAST_SERIES,
        type: 'line',
        data: points.map((point) => point.forecast),
        connectNulls: false,
        symbol: 'none',
        lineStyle: { color: COLOR_FORECAST, width: 1.5, type: 'dashed' },
        itemStyle: { color: COLOR_FORECAST },
        markLine: {
          silent: true,
          symbol: 'none',
          label: { show: false },
          data: [
            // 분석 시점 — 회색 수직 점선(FR-013)
            ...(analysisCategory === undefined
              ? []
              : [{ xAxis: analysisCategory, lineStyle: { color: COLOR_ANALYSIS, type: 'dashed' as const } }]),
            // 증설 기준 — 빨간 수평선(FR-013)
            { yAxis: threshold, lineStyle: { color: COLOR_THRESHOLD, type: 'solid' as const } },
          ],
        },
      },
    ],
  }
}

/**
 * 증설 예측 시점 툴팁의 미니 추세 차트 option (Figma 13:121849, FR-016).
 * 추세선(초록)·증설 임계선(빨강 90)·예상 교차 지점(회색 수직 점선)·
 * 분석일(회색)/예측일(초록) 라벨. 직접 SVG 금지 — BaseChart 사용.
 */
export function buildTrendChartOption(
  scaleUp: ScaleUpPrediction,
  threshold: number,
): EChartsCoreOption {
  const maxValue = Math.max(threshold, scaleUp.trendEndValue) + 12
  return {
    animation: false,
    grid: { left: 10, right: 34, top: 18, bottom: 22 },
    xAxis: {
      type: 'category',
      data: [scaleUp.trendStartLabel, scaleUp.trendEndLabel],
      boundaryGap: false,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: COLOR_SPLIT_LINE } },
      axisLabel: {
        fontSize: 10,
        // 분석일은 회색, 예측일은 초록(Figma 13:121849)
        color: (_value: string, index: number) => (index === 1 ? COLOR_TREND : COLOR_AXIS_LABEL),
      },
    },
    yAxis: { type: 'value', min: 0, max: maxValue, show: false },
    series: [
      {
        name: '추세선',
        type: 'line',
        data: [scaleUp.trendStartValue, scaleUp.trendEndValue],
        symbol: 'none',
        lineStyle: { color: COLOR_TREND, width: 1.5 },
        itemStyle: { color: COLOR_TREND },
        endLabel: { show: true, formatter: '추세선', color: COLOR_TREND, fontSize: 10, offset: [-4, -10] },
        markLine: {
          silent: true,
          symbol: 'none',
          data: [
            {
              yAxis: threshold,
              lineStyle: { color: COLOR_THRESHOLD, type: 'solid' as const },
              label: { show: true, formatter: `${threshold}`, position: 'end' as const, color: COLOR_THRESHOLD, fontSize: 10 },
            },
            // 예상 교차 지점(예측일 위치) — 회색 수직 점선
            {
              xAxis: scaleUp.trendEndLabel,
              lineStyle: { color: COLOR_ANALYSIS, type: 'dashed' as const },
              label: { show: false },
            },
          ],
        },
      },
    ],
  }
}
