import { RESOURCE_PRICE_ITEMS } from '../mocks/priceItems'
import type { PricePolicyDraft, ResourceType } from '../types/pricePolicy'
import PriceInput from './PriceInput'

interface ResourcePriceEditorProps {
  values: PricePolicyDraft['resourcePrices']
  onChangePrice: (resourceType: ResourceType, value: number) => void
}

/**
 * 자원 가격 편집 표 (Figma 10:108438 — 자원 구분·단위·가격 입력 3행).
 * 셀이 입력(NumberField)인 3행 고정 폼 그리드라 innogrid Table이 부적합해
 * semantic table로 구현한다(specs/014 research R-4). 입력 셀은 PriceInput 유지.
 */
export default function ResourcePriceEditor({ values, onChangePrice }: ResourcePriceEditorProps) {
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
          <th scope="col" className="h-[42px] border-l border-gray-50 px-3.5 text-left font-semibold text-gray-900">
            1시간당 가격 (원, VAT 별도)
          </th>
        </tr>
      </thead>
      <tbody>
        {RESOURCE_PRICE_ITEMS.map((item) => {
          const price = values.find((value) => value.resourceType === item.resourceType)
          return (
            <tr key={item.resourceType} className="border-b border-gray-25">
              <td className="h-[42px] px-3.5 font-medium text-gray-600">{item.displayName}</td>
              <td className="h-[42px] border-l border-gray-25 px-3.5 font-medium text-gray-600">{item.unit}</td>
              <td className="h-[42px] border-l border-gray-25 px-3">
                <PriceInput
                  id={`resource-price-${item.resourceType}`}
                  label={item.displayName}
                  value={price?.hourlyPrice ?? 0}
                  onChange={(next) => onChangePrice(item.resourceType, next)}
                />
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
