import type { ReportChartGroup } from '../types/report'
import ReportChartCard from './ReportChartCard'
import ReportEmptyState from './ReportEmptyState'

interface ReportResourceChartsSectionProps {
  groups: ReportChartGroup[]
}

/**
 * 05. 개별 리소스 사용 현황 (Figma 10:105351) — 대상별 카드 + 2열 차트 그리드.
 * includeCharts=false면 groups가 비어 섹션 빈 상태를 렌더한다(FR-009).
 */
export default function ReportResourceChartsSection({ groups }: ReportResourceChartsSectionProps) {
  return (
    <section className="flex flex-col gap-6">
      <h3 className="text-xl font-semibold text-gray-900">05. 개별 리소스 사용 현황</h3>
      {groups.length === 0 ? (
        <div className="py-8">
          <ReportEmptyState message="차트 데이터가 없습니다." />
        </div>
      ) : (
        groups.map((group) => (
          <div
            key={group.targetName}
            className="overflow-hidden rounded-md border border-gray-75 bg-white"
          >
            <div className="flex h-11 items-center border-b border-gray-50 bg-gray-10 px-4">
              <p className="text-sm font-semibold text-gray-900">{group.targetName}</p>
            </div>
            <div className="grid grid-cols-2 gap-3.5 p-6">
              {group.charts.map((chart) => (
                <ReportChartCard key={chart.id} chart={chart} />
              ))}
            </div>
          </div>
        ))
      )}
    </section>
  )
}
