import type { IntegratedReport } from '../types/report'
import { formatPeriod } from '../model/reportPresentation'

interface ReportHeaderProps {
  report: IntegratedReport
}

/**
 * 보고서 문서 헤더 (Figma 10:105173) — 제목 36px SemiBold 파랑 + 메타 3칸
 * (조회기간/작성자/생성일자, border gray-50 rounded-6).
 */
export default function ReportHeader({ report }: ReportHeaderProps) {
  const metaItems = [
    { label: '조회기간', value: formatPeriod(report) },
    { label: '작성자', value: report.author },
    { label: '생성일자', value: report.createdAtFullText },
  ]

  return (
    <div className="flex flex-col gap-10">
      <h2 className="text-4xl font-semibold leading-[1.4] text-blue-500">{report.title}</h2>
      <div className="flex gap-2.5">
        {metaItems.map((item) => (
          <div
            key={item.label}
            className="flex min-w-0 flex-1 flex-col justify-center gap-1 rounded-md border border-gray-50 px-6 py-5 text-sm font-semibold"
          >
            <p className="text-gray-300">{item.label}</p>
            <p className="truncate text-gray-600">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
