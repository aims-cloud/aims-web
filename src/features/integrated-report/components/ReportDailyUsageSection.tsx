import type { ReportDailyUsageGroup, ReportDailyUsageRow } from '../types/report'
import ReportEmptyState from './ReportEmptyState'

interface ReportDailyUsageSectionProps {
  groups: ReportDailyUsageGroup[]
}

const COLUMNS: { key: keyof ReportDailyUsageRow; header: string }[] = [
  { key: 'label', header: '구분' },
  { key: 'cpuAvg', header: 'CPU 평균' },
  { key: 'cpuMax', header: 'CPU 최대' },
  { key: 'memAvg', header: '메모리 평균' },
  { key: 'memMax', header: '메모리 최대' },
  { key: 'diskAvg', header: '디스크 평균' },
  { key: 'diskMax', header: '디스크 최대' },
]

/**
 * 04. 일별 사용 현황 (Figma 10:105247) — 대상별 카드(헤더 44px=대상명) + 7열 표 +
 * '평균' 요약 행(파란 하이라이트). 문서 미리보기의 정적 표라 semantic table(R-6),
 * 정렬 기능·아이콘은 두지 않는다.
 */
export default function ReportDailyUsageSection({ groups }: ReportDailyUsageSectionProps) {
  return (
    <section className="flex flex-col gap-6">
      <h3 className="text-xl font-semibold text-gray-900">04. 일별 사용 현황</h3>
      {groups.length === 0 ? (
        <div className="py-8">
          <ReportEmptyState message="일별 사용 현황 데이터가 없습니다." />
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
            <div className="p-6">
              <table className="w-full table-fixed border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-gray-50 bg-gray-10">
                    {COLUMNS.map((column) => (
                      <th key={column.key} className="h-[42px] px-3 text-left font-semibold text-gray-900">
                        {column.header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {group.rows.map((row) => (
                    <tr key={row.label} className="border-b border-gray-50">
                      {COLUMNS.map((column) => (
                        <td key={column.key} className="h-[42px] px-3 font-medium text-gray-600">
                          {row[column.key]}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {/* 평균 요약 행 — Figma 파란 하이라이트 */}
                  <tr className="border-b border-gray-50 bg-blue-10">
                    {COLUMNS.map((column) => (
                      <td key={column.key} className="h-[42px] px-3 font-semibold text-brand">
                        {group.average[column.key]}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </section>
  )
}
