import { RESOURCE_PRICE_ITEMS } from '../mocks/priceItems'
import { formatKrw, getResourcePrice } from '../model/pricePolicyPresentation'
import type { PricePolicy } from '../types/pricePolicy'

interface ResourcePriceTableProps {
  policy: PricePolicy
}

/**
 * 자원 가격 조회 표 (Figma 10:106820 — 자원 구분·단위·1시간당 가격).
 * 3행 고정 정적 표라 innogrid Table(가상 스크롤·고정 높이·페이지네이션)이 부적합해
 * semantic table로 구현한다(specs/014 research R-4, plan Complexity Tracking).
 * 행은 고정 항목(FR-024) 기준으로 렌더하고 가격 행이 없으면 "-"를 표시한다(FR-002).
 */
export default function ResourcePriceTable({ policy }: ResourcePriceTableProps) {
  return (
    <table className="w-full border-y border-gray-100 text-[13px]">
      <thead>
        <tr className="border-b border-gray-100">
          <th scope="col" className="h-[42px] w-1/3 px-3.5 text-left font-semibold text-gray-900">
            자원 구분
          </th>
          <th scope="col" className="h-[42px] w-1/3 border-l border-gray-50 px-3.5 text-left font-semibold text-gray-900">
            단위
          </th>
          <th scope="col" className="h-[42px] px-3.5 text-left font-semibold text-gray-900 border-l border-gray-50">
            1시간당 가격 (원, VAT 별도)
          </th>
        </tr>
      </thead>
      <tbody>
        {RESOURCE_PRICE_ITEMS.map((item) => (
          <tr key={item.resourceType} className="border-b border-gray-25">
            <td className="h-[42px] px-3.5 font-medium text-gray-600">{item.displayName}</td>
            <td className="h-[42px] border-l border-gray-25 px-3.5 font-medium text-gray-600">{item.unit}</td>
            <td className="h-[42px] border-l border-gray-25 px-3.5 font-medium text-gray-600">
              {formatKrw(getResourcePrice(policy, item.resourceType))}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
