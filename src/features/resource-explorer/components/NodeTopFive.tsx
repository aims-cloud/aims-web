import { Select, Skeleton } from '@innogrid/ui'
import type { WidgetStatus } from '../../../shared/model/widgetStatus'
import { EMPTY_VALUE, formatPercent } from '../model/explorerFormat'
import { INTERVAL_OPTIONS, type IntervalPreset } from '../model/period'
import type { NodeSummaryViewModel, TopMetricKey } from '../types/explorer'
import NodeStatusBadge from './NodeStatusBadge'
import PillTabs from './PillTabs'
import SectionCard from './SectionCard'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

const METRIC_TABS: { label: string; value: TopMetricKey }[] = [
  { label: 'CPU utilization', value: 'cpu' },
  { label: 'Memory utilization', value: 'memory' },
  { label: 'File system utilization', value: 'fileSystem' },
]

const TOP_SLOT_COUNT = 5

/** 보조 지표 문구 — 선택 지표를 제외한 나머지 2종 (Figma 10:44189). null → '-' */
function subMetricText(node: NodeSummaryViewModel, metric: TopMetricKey): string {
  const parts: string[] = []
  if (metric !== 'cpu') parts.push(`CPU: ${node.cpuPercent ?? EMPTY_VALUE}%`)
  if (metric !== 'memory') parts.push(`Memory: ${node.memoryPercent ?? EMPTY_VALUE}%`)
  if (metric !== 'fileSystem') parts.push(`File system: ${node.fileSystemPercent ?? EMPTY_VALUE}%`)
  return parts.join(' | ')
}

interface NodeTopFiveProps {
  items: NodeSummaryViewModel[] | undefined
  status: WidgetStatus
  metric: TopMetricKey
  onChangeMetric: (metric: TopMetricKey) => void
  interval: IntervalPreset
  onChangeInterval: (interval: IntervalPreset) => void
  /** 섹션 제목 — 가상머신 그룹은 "가상머신 Top 5"(009 Clarifications Q2) */
  title?: string
}

/**
 * 노드 Top 5 (Figma 10:44176~44189).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-011: 우측 드롭다운(표시만) → 기간 `interval` 6종(기능화). 지표 탭 전환 시 `metric`을 바꿔 **재조회**
 *   (순위가 요청 metric 기준이라 상위 5행 재정렬로 다른 지표 Top-5를 만들 수 없음). 서버가 미수집 대상을 제외하므로
 *   5건 미만은 **"-" 빈 행**("미수집" 아님). 행 값 = 응답 `value`(요청 metric 기준).
 */
export default function NodeTopFive({
  items,
  status,
  metric,
  onChangeMetric,
  interval,
  onChangeInterval,
  title = '노드 Top 5',
}: NodeTopFiveProps) {
  const intervalOption = INTERVAL_OPTIONS.find((option) => option.value === interval) ?? null
  const rows = items ?? []
  const emptySlotCount = Math.max(0, TOP_SLOT_COUNT - rows.length)

  return (
    <SectionCard title={title} headerRight={<StaleBadge status={status} />}>
      <div className="flex items-center justify-between px-5 pb-4 pt-5">
        <PillTabs
          options={METRIC_TABS}
          value={metric}
          onChange={(next) => {
            if (next === 'cpu' || next === 'memory' || next === 'fileSystem') onChangeMetric(next)
          }}
        />
        <Select
          options={INTERVAL_OPTIONS}
          value={intervalOption}
          onChange={(next) => {
            if (next !== null) onChangeInterval(next.value)
          }}
          placeholder="기간"
          customSize={{ width: 180 }}
        />
      </div>
      <div className="flex flex-col px-5 pb-5">
        {status.isPending ? (
          Array.from({ length: TOP_SLOT_COUNT }, (_, index) => (
            <div key={`skeleton-${index}`} className="border-b border-gray-25 py-4">
              <Skeleton height={44} borderRadius={4} />
            </div>
          ))
        ) : items === undefined ? (
          <WidgetError status={status} fill />
        ) : (
          <>
            {rows.map((node) => (
              <div key={node.id} className="flex items-center justify-between border-b border-gray-25 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="text-[14px] font-semibold text-gray-900">{node.name ?? EMPTY_VALUE}</span>
                  <NodeStatusBadge status={node.status} raw={node.statusRaw} />
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="text-[20px] font-bold text-gray-900">{formatPercent(node.value)}</span>
                  <span className="text-[13px] font-medium text-gray-300">{subMetricText(node, metric)}</span>
                </div>
              </div>
            ))}
            {Array.from({ length: emptySlotCount }, (_, index) => (
              <div key={`empty-${index}`} className="flex items-center justify-center border-b border-gray-25 py-6">
                <span className="text-[13px] font-medium text-gray-200">{EMPTY_VALUE}</span>
              </div>
            ))}
          </>
        )}
      </div>
    </SectionCard>
  )
}
