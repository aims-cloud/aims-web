import { useState } from 'react'
import GraphRangePopup from '../../features/resource-optimization/components/GraphRangePopup'
import OptimizationEmptyState from '../../features/resource-optimization/components/OptimizationEmptyState'
import OptimizationHeader from '../../features/resource-optimization/components/OptimizationHeader'
import ResourceClassificationTree from '../../features/resource-optimization/components/ResourceClassificationTree'
import ResourceForecastCard from '../../features/resource-optimization/components/ResourceForecastCard'
import { fixtureResourceOptimizationRepository } from '../../features/resource-optimization/repository/fixtureResourceOptimizationRepository'
import type { ResourceOptimizationRepository } from '../../features/resource-optimization/repository/resourceOptimizationRepository'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-023, ui-contract). */
const optimizationRepository: ResourceOptimizationRepository = fixtureResourceOptimizationRepository

/**
 * 지능형 예측 진단 > 자원 최적화 진단 (Figma 13:121602, specs/018-resource-optimization).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - 단일 페이지 — 자원 선택은 URL 변경 없이 내부 상태로만 관리한다(FR-002).
 * - 그래프 범위는 3개 metric 차트에 공통 적용되고 자원을 바꿔도 유지된다.
 *   페이지 재진입 시 fixture 기본 범위로 복원된다(FR-021 — 영속화 없음).
 */
export default function ResourceOptimizationPage() {
  const tree = optimizationRepository.getResourceTree()
  const [selectedResourceId, setSelectedResourceId] = useState(() =>
    optimizationRepository.getDefaultResourceId(),
  )
  const diagnosis = optimizationRepository.getDiagnosis(selectedResourceId)
  const [graphRange, setGraphRange] = useState<[number, number]>(
    () => diagnosis?.range.defaultRange ?? [0, 0],
  )
  const [isRangeOpen, setIsRangeOpen] = useState(false)

  return (
    <div className="flex h-full gap-4 overflow-hidden px-6 pb-6">
      <div className="shrink-0">
        <ResourceClassificationTree
          nodes={tree}
          selectedId={selectedResourceId}
          onSelect={setSelectedResourceId}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto rounded-md border border-gray-75 bg-white">
        {diagnosis === null ? (
          <OptimizationEmptyState message="선택한 자원의 진단 결과가 없습니다." />
        ) : (
          <>
            <OptimizationHeader
              resourceName={diagnosis.resourceName}
              analyzedAt={diagnosis.analyzedAt}
              forecastPeriodText={diagnosis.forecastPeriodText}
              onClickSettings={() => setIsRangeOpen((open) => !open)}
              rangePopup={
                isRangeOpen && (
                  <GraphRangePopup
                    range={diagnosis.range}
                    value={graphRange}
                    onChange={setGraphRange}
                    onClose={() => setIsRangeOpen(false)}
                  />
                )
              }
            />
            <div className="flex flex-col gap-4 p-6">
              {diagnosis.metrics.map((metric) => (
                <ResourceForecastCard
                  key={metric.metricType}
                  metric={metric}
                  graphRange={graphRange}
                  rangeDates={diagnosis.range.dates}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
