import { CATALOG_ITEMS } from '../mocks/priceItems'
import { formatKrw, getCatalogPrice } from '../model/pricePolicyPresentation'
import type { PricePolicy } from '../types/pricePolicy'

interface CatalogPriceTableProps {
  policy: PricePolicy
}

/**
 * 카탈로그 가격 조회 표 (Figma 10:108201 — 카탈로그 이름·1시간당 가격).
 * 3행 고정 정적 표 — semantic table 채택 근거는 ResourcePriceTable과 동일(R-4).
 */
export default function CatalogPriceTable({ policy }: CatalogPriceTableProps) {
  return (
    <table className="w-full border-y border-gray-100 text-[13px]">
      <thead>
        <tr className="border-b border-gray-100">
          <th scope="col" className="h-[42px] w-1/2 px-3.5 text-left font-semibold text-gray-900">
            카탈로그 이름
          </th>
          <th scope="col" className="h-[42px] border-l border-gray-50 px-3.5 text-left font-semibold text-gray-900">
            1시간당 가격 (원, VAT 별도)
          </th>
        </tr>
      </thead>
      <tbody>
        {CATALOG_ITEMS.map((item) => (
          <tr key={item.catalogId} className="border-b border-gray-25">
            <td className="h-[42px] px-3.5 font-medium text-gray-600">{item.catalogName}</td>
            <td className="h-[42px] border-l border-gray-25 px-3.5 font-medium text-gray-600">
              {formatKrw(getCatalogPrice(policy, item.catalogId))}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
