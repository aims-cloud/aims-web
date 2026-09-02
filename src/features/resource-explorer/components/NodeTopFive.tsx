import { useState } from 'react'
import { Select } from '@innogrid/ui'
import type { NodeSummaryViewModel, TopMetricKey } from '../types/explorer'
import NodeStatusBadge from './NodeStatusBadge'
import PillTabs from './PillTabs'
import SectionCard from './SectionCard'

const METRIC_TABS: { label: string; value: TopMetricKey }[] = [
  { label: 'CPU utilization', value: 'cpu' },
  { label: 'Memory utilization', value: 'memory' },
  { label: 'File system utilization', value: 'fileSystem' },
]

/** 선택 지표의 수집 값 — null이면 미수집(Top 5 제외, spec Q4) */
function metricPercent(node: NodeSummaryViewModel, metric: TopMetricKey): number | null {
  if (metric === 'cpu') return node.cpuPercent
  if (metric === 'memory') return node.memory?.percent ?? null
  return node.fileSystem?.percent ?? null
}

/** 보조 지표 문구 — 선택 지표를 제외한 나머지 2종 (Figma 10:44189) */
function subMetricText(node: NodeSummaryViewModel, metric: TopMetricKey): string {
  const parts: string[] = []
  if (metric !== 'cpu') parts.push(`CPU: ${node.cpuPercent ?? '-'}%`)
  if (metric !== 'memory') parts.push(`Memory: ${node.memory?.percent ?? '-'}%`)
  if (metric !== 'fileSystem') parts.push(`File system: ${node.fileSystem?.percent ?? '-'}%`)
  return parts.join(' | ')
}

interface NodeTopFiveProps {
  nodes: NodeSummaryViewModel[]
  /** 섹션 제목 — 가상머신 그룹은 "가상머신 Top 5"(009 Clarifications Q2) */
  title?: string
}

/**
 * 노드 Top 5 (Figma 10:44176~44189).
 * 선택 지표 기준 non-null 상위 5를 표시하고, 부족분은 "미수집" 행으로
 * 채운다(FR-011, 10:44565). 우측 드롭다운은 옵션 미정의 — 표시만(Assumptions).
 */
export default function NodeTopFive({ nodes, title = '노드 Top 5' }: NodeTopFiveProps) {
  const [metric, setMetric] = useState<TopMetricKey>('cpu')

  const ranked = nodes
    .map((node) => ({ node, percent: metricPercent(node, metric) }))
    .filter((entry): entry is { node: NodeSummaryViewModel; percent: number } => entry.percent !== null)
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 5)
  const missingCount = 5 - ranked.length

  return (
    <SectionCard title={title}>
      <div className="flex items-center justify-between px-5 pb-4 pt-5">
        <PillTabs
          options={METRIC_TABS}
          value={metric}
          onChange={(next) => {
            if (next === 'cpu' || next === 'memory' || next === 'fileSystem') setMetric(next)
          }}
        />
        <Select options={[]} value={null} onChange={() => {}} placeholder="선택해주세요." customSize={{ width: 180 }} />
      </div>
      <div className="flex flex-col px-5 pb-5">
        {ranked.map(({ node, percent }) => (
          <div
            key={node.id}
            className="flex items-center justify-between border-b border-gray-25 py-4"
          >
            <div className="flex items-center gap-2.5">
              <span className="text-[14px] font-semibold text-gray-900">{node.name}</span>
              <NodeStatusBadge status={node.status} />
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="text-[20px] font-bold text-gray-900">{percent} %</span>
              <span className="text-[13px] font-medium text-gray-300">
                {subMetricText(node, metric)}
              </span>
            </div>
          </div>
        ))}
        {Array.from({ length: missingCount }, (_, index) => (
          <div
            key={`missing-${index}`}
            className="flex items-center border-b border-gray-25 py-6"
          >
            <span className="text-[13px] font-medium text-gray-200">미수집</span>
          </div>
        ))}
      </div>
    </SectionCard>
  )
}
