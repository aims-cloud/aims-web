import type { ReportKeyValue } from '../types/report'
import ReportEmptyState from './ReportEmptyState'

interface ReportServerInfoSectionProps {
  rows: ReportKeyValue[]
}

/**
 * 02. 서버정보 (Figma 10:105214). Figma에는 빈 상태만 정의되어 있고 초기 fixture는
 * 전부 빈 배열이다(research R-7) — 데이터가 생기면 label/value 표로 렌더하는 seam만 유지.
 */
export default function ReportServerInfoSection({ rows }: ReportServerInfoSectionProps) {
  return (
    <section className="flex flex-col gap-6">
      <h3 className="text-xl font-semibold text-gray-900">02. 서버정보</h3>
      {rows.length === 0 ? (
        <div className="py-8">
          <ReportEmptyState message="서버 정보가 없습니다." />
        </div>
      ) : (
        <table className="w-full table-fixed border-collapse text-[13px]">
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-gray-50">
                <td className="h-[42px] bg-gray-10 px-4 font-semibold text-gray-900">{row.label}</td>
                <td className="h-[42px] px-4 font-medium text-gray-600">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
