import { formatNumber } from '../model/billingChargePresentation'
import type { InvoiceDetailRow } from '../types/billingCharge'

interface InvoiceDetailTableProps {
  rows: InvoiceDetailRow[]
}

const GROUP_TH = 'h-[36px] border border-gray-50 bg-gray-10 px-2 text-center font-semibold text-gray-900'
const CELL_TD = 'h-[42px] border border-gray-25 px-2 text-center font-medium text-gray-600'

/**
 * 서버별 상세 내역 표 (Figma 10:111216 — 3단 복합 헤더).
 * rowspan/colspan이 필요해 innogrid Table(평면 ColDef)로 표현 불가 —
 * semantic table로 구현한다(R-4, plan Complexity Tracking).
 */
export default function InvoiceDetailTable({ rows }: InvoiceDetailTableProps) {
  if (rows.length === 0) {
    return (
      <div className="flex h-[120px] items-center justify-center border-y border-gray-100 text-[13px] font-medium text-gray-300">
        상세 내역이 없습니다.
      </div>
    )
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[1100px] border-collapse text-[12px]">
        <thead>
          <tr>
            <th scope="col" rowSpan={3} className={GROUP_TH}>
              부서명
            </th>
            <th scope="col" rowSpan={3} className={GROUP_TH}>
              서버명
            </th>
            <th scope="colgroup" colSpan={10} className={GROUP_TH}>
              카탈로그
            </th>
            <th scope="colgroup" colSpan={5} className={GROUP_TH}>
              비용
            </th>
          </tr>
          <tr>
            <th scope="colgroup" colSpan={2} className={GROUP_TH}>
              카탈로그
            </th>
            <th scope="colgroup" colSpan={2} className={GROUP_TH}>
              CPU
            </th>
            <th scope="colgroup" colSpan={2} className={GROUP_TH}>
              Memory
            </th>
            <th scope="col" rowSpan={2} className={GROUP_TH}>
              기간
              <br />
              (시간)
            </th>
            <th scope="colgroup" colSpan={2} className={GROUP_TH}>
              Disk
            </th>
            <th scope="col" rowSpan={2} className={GROUP_TH}>
              기간
              <br />
              (시간)
            </th>
            <th scope="col" rowSpan={2} className={GROUP_TH}>
              카탈로그
            </th>
            <th scope="col" rowSpan={2} className={GROUP_TH}>
              CPU
            </th>
            <th scope="col" rowSpan={2} className={GROUP_TH}>
              Memory
            </th>
            <th scope="col" rowSpan={2} className={GROUP_TH}>
              Disk
            </th>
            <th scope="col" rowSpan={2} className={GROUP_TH}>
              합계
            </th>
          </tr>
          <tr>
            <th scope="col" className={GROUP_TH}>
              이름
            </th>
            <th scope="col" className={GROUP_TH}>
              단가
            </th>
            <th scope="col" className={GROUP_TH}>
              vCore
            </th>
            <th scope="col" className={GROUP_TH}>
              단가
            </th>
            <th scope="col" className={GROUP_TH}>
              GB
            </th>
            <th scope="col" className={GROUP_TH}>
              단가
            </th>
            <th scope="col" className={GROUP_TH}>
              GB
            </th>
            <th scope="col" className={GROUP_TH}>
              단가
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${row.serverName}-${index}`}>
              <td className={CELL_TD}>{row.departmentName}</td>
              <td className={`${CELL_TD} break-all text-left`}>{row.serverName}</td>
              <td className={CELL_TD}>{row.catalogName ?? '-'}</td>
              <td className={CELL_TD}>{formatNumber(row.catalogUnitPrice)}</td>
              <td className={CELL_TD}>{formatNumber(row.cpuVcore)}</td>
              <td className={CELL_TD}>{formatNumber(row.cpuUnitPrice)}</td>
              <td className={CELL_TD}>{formatNumber(row.memoryGb)}</td>
              <td className={CELL_TD}>{formatNumber(row.memoryUnitPrice)}</td>
              <td className={CELL_TD}>{formatNumber(row.computePeriodHours)}</td>
              <td className={CELL_TD}>{formatNumber(row.diskGb)}</td>
              <td className={CELL_TD}>{formatNumber(row.diskUnitPrice)}</td>
              <td className={CELL_TD}>{formatNumber(row.diskPeriodHours)}</td>
              <td className={CELL_TD}>{formatNumber(row.catalogCost)}</td>
              <td className={CELL_TD}>{formatNumber(row.cpuCost)}</td>
              <td className={CELL_TD}>{formatNumber(row.memoryCost)}</td>
              <td className={CELL_TD}>{formatNumber(row.diskCost)}</td>
              <td className={CELL_TD}>{formatNumber(row.totalCost)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
