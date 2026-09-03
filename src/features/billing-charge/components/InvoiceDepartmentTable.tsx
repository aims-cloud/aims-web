import { formatNumber } from '../model/billingChargePresentation'
import type { InvoiceDepartmentRow } from '../types/billingCharge'

interface InvoiceDepartmentTableProps {
  rows: InvoiceDepartmentRow[]
}

const HEADERS = ['부서명', '서버(수량)', '카탈로그(원)', 'CPU(원)', 'Memory(원)', 'Disk(원)', '합계(원)']

/**
 * 부서별 요약 표 (Figma 10:111216).
 * 문서 흐름의 정적 표라 semantic table을 쓴다(012 선례 — plan Complexity Tracking, R-4).
 * Total 행은 표시 전용 합산이다(Figma에 존재 — 권위값 재계산 아님).
 */
export default function InvoiceDepartmentTable({ rows }: InvoiceDepartmentTableProps) {
  if (rows.length === 0) {
    return (
      <div className="flex h-[120px] items-center justify-center border-y border-gray-100 text-[13px] font-medium text-gray-300">
        부서별 요약 내역이 없습니다.
      </div>
    )
  }

  const total = rows.reduce(
    (acc, row) => ({
      serverCount: acc.serverCount + row.serverCount,
      catalogAmount: acc.catalogAmount + row.catalogAmount,
      cpuAmount: acc.cpuAmount + row.cpuAmount,
      memoryAmount: acc.memoryAmount + row.memoryAmount,
      diskAmount: acc.diskAmount + row.diskAmount,
      totalAmount: acc.totalAmount + row.totalAmount,
    }),
    { serverCount: 0, catalogAmount: 0, cpuAmount: 0, memoryAmount: 0, diskAmount: 0, totalAmount: 0 },
  )

  return (
    <table className="w-full table-fixed border-collapse text-[13px]">
      <thead>
        <tr className="border-b border-gray-50 bg-gray-10">
          {HEADERS.map((header) => (
            <th key={header} scope="col" className="h-[42px] px-4 text-left font-semibold text-gray-900">
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.departmentName} className="border-b border-gray-25">
            <td className="h-[42px] px-4 font-medium text-gray-600">{row.departmentName}</td>
            <td className="h-[42px] px-4 font-medium text-gray-600">{formatNumber(row.serverCount)}</td>
            <td className="h-[42px] px-4 font-medium text-gray-600">{formatNumber(row.catalogAmount)}</td>
            <td className="h-[42px] px-4 font-medium text-gray-600">{formatNumber(row.cpuAmount)}</td>
            <td className="h-[42px] px-4 font-medium text-gray-600">{formatNumber(row.memoryAmount)}</td>
            <td className="h-[42px] px-4 font-medium text-gray-600">{formatNumber(row.diskAmount)}</td>
            <td className="h-[42px] px-4 font-medium text-gray-600">{formatNumber(row.totalAmount)}</td>
          </tr>
        ))}
        <tr className="border-b border-gray-100">
          <td className="h-[42px] px-4 font-semibold text-gray-900">Total</td>
          <td className="h-[42px] px-4 font-semibold text-gray-900">{formatNumber(total.serverCount)}</td>
          <td className="h-[42px] px-4 font-semibold text-gray-900">{formatNumber(total.catalogAmount)}</td>
          <td className="h-[42px] px-4 font-semibold text-gray-900">{formatNumber(total.cpuAmount)}</td>
          <td className="h-[42px] px-4 font-semibold text-gray-900">{formatNumber(total.memoryAmount)}</td>
          <td className="h-[42px] px-4 font-semibold text-gray-900">{formatNumber(total.diskAmount)}</td>
          <td className="h-[42px] px-4 font-semibold text-gray-900">{formatNumber(total.totalAmount)}</td>
        </tr>
      </tbody>
    </table>
  )
}
