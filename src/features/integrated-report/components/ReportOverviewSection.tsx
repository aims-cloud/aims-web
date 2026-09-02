import type { ReportUsageRow } from '../types/report'
import ReportEmptyState from './ReportEmptyState'

interface ReportOverviewSectionProps {
  /** 섹션 제목 — "01. 개요" / "03. 자원 현황" 공용 */
  title: string
  rows: ReportUsageRow[]
  emptyMessage: string
}

/**
 * 4열 사용량 표 섹션 (Figma 10:105185 — 구분/전체/사용량/사용률, 셀 42px 균등 폭).
 * 문서 흐름의 정적 표라 semantic table을 쓴다(plan Complexity Tracking, research R-6).
 */
export default function ReportOverviewSection({ title, rows, emptyMessage }: ReportOverviewSectionProps) {
  return (
    <section className="flex flex-col gap-6">
      <h3 className="text-xl font-semibold text-gray-900">{title}</h3>
      {rows.length === 0 ? (
        <div className="py-8">
          <ReportEmptyState message={emptyMessage} />
        </div>
      ) : (
        <table className="w-full table-fixed border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-gray-50 bg-gray-10">
              <th className="h-[42px] px-4 text-left font-semibold text-gray-900">구분</th>
              <th className="h-[42px] px-4 text-left font-semibold text-gray-900">전체</th>
              <th className="h-[42px] px-4 text-left font-semibold text-gray-900">사용량</th>
              <th className="h-[42px] px-4 text-left font-semibold text-gray-900">사용률</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-gray-50">
                <td className="h-[42px] px-4 font-medium text-gray-600">{row.label}</td>
                <td className="h-[42px] px-4 font-medium text-gray-600">{row.total}</td>
                <td className="h-[42px] px-4 font-medium text-gray-600">{row.used}</td>
                <td className="h-[42px] px-4 font-medium text-gray-600">{row.usageRate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
