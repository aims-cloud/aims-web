import { useMemo, useState } from 'react'
import { Tabs, type DateValue } from '@innogrid/ui'
import { filterPointsByRange, isInvalidRange } from '../model/usageAmountPeriod'
import {
  ANALYSIS_KIND_ORDER,
  ANALYSIS_TAB_LABELS,
  analysisChartRows,
  analysisSeriesName,
} from '../model/usageAmountPresentation'
import type { UsageAmountDetail } from '../types/usageAmount'
import UsageAmountBarChart from './UsageAmountBarChart'
import UsageAmountEmptyState from './UsageAmountEmptyState'
import UsageAnalysisToolbar from './UsageAnalysisToolbar'

interface UsageAnalysisPanelProps {
  detail: UsageAmountDetail
}

/**
 * 상세 분석 패널 (Figma 10:114109 — 탭 6종 + 월 범위 필터 + 막대 차트).
 * 기본 탭은 상세이며, 탭 전환 시 기간 필터를 유지한다(Edge Case — key 재마운트
 * 대신 kind 상태만 교체, plan 상태 설계). Figma에 없는 추가 표·필터·Drill-down은
 * 만들지 않는다(FR-016). 새로고침은 기간·활성 탭을 초기값으로 복원한다(FR-022).
 */
export default function UsageAnalysisPanel({ detail }: UsageAnalysisPanelProps) {
  const [kindIndex, setKindIndex] = useState(0)
  const [range, setRange] = useState<[DateValue, DateValue]>([null, null])

  const kind = ANALYSIS_KIND_ORDER[kindIndex] ?? 'detail'
  const invalidRange = isInvalidRange(range[0], range[1])
  const points = detail.analysesByKind[kind]

  // 기간 필터는 fixture 원본을 변경하지 않는 파생이다(FR-019, 013 useMemo 교훈).
  const rows = useMemo(() => {
    if (invalidRange) return []
    return analysisChartRows(kind, filterPointsByRange(points, range[0], range[1]))
  }, [kind, points, range, invalidRange])

  const handleRefresh = () => {
    setKindIndex(0)
    setRange([null, null])
  }

  const content = (
    <div className="flex flex-col gap-4 pt-4">
      <UsageAnalysisToolbar
        range={range}
        invalidRange={invalidRange}
        onChangeRange={setRange}
        onClickRefresh={handleRefresh}
      />
      {invalidRange ? (
        // 잘못된 기간으로 차트를 그리지 않는다(SC-005)
        <UsageAmountEmptyState message="기간이 올바르지 않아 차트를 표시할 수 없습니다." />
      ) : rows.length === 0 ? (
        <UsageAmountEmptyState message="선택한 기간에 표시할 데이터가 없습니다." />
      ) : (
        <UsageAmountBarChart rows={rows} seriesName={analysisSeriesName(kind)} />
      )}
    </div>
  )

  return (
    <Tabs
      labels={ANALYSIS_KIND_ORDER.map((value) => ANALYSIS_TAB_LABELS[value])}
      value={String(kindIndex)}
      onValueChange={(index: number) => setKindIndex(index)}
      // 활성 탭만 마운트되므로 공용 콘텐츠를 각 탭에 재사용한다 — 기간·탭 상태는
      // 패널이 소유해 탭 전환에도 기간이 유지된다(Edge Case).
      components={ANALYSIS_KIND_ORDER.map((value) => (
        <div key={value}>{content}</div>
      ))}
    />
  )
}
