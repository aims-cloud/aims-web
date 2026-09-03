import { CATALOG_ITEMS } from '../mocks/priceItems'
import type { PricePolicyDraft } from '../types/pricePolicy'
import PriceInput from './PriceInput'

interface CatalogPriceEditorProps {
  values: PricePolicyDraft['catalogPrices']
  onChangePrice: (catalogId: string, value: number) => void
}

/**
 * 카탈로그 가격 편집 표 (Figma 10:108456 — 이름 flex + 가격 220px 고정 3행).
 * semantic table 채택 근거는 ResourcePriceEditor와 동일(R-4). 입력 셀은 PriceInput 유지.
 */
export default function CatalogPriceEditor({ values, onChangePrice }: CatalogPriceEditorProps) {
  return (
    <table className="w-full border-y border-gray-100 text-[13px]">
      <thead>
        <tr className="border-b border-gray-100">
          <th scope="col" className="h-[42px] px-3.5 text-left font-semibold text-gray-900">
            카탈로그 이름
          </th>
          <th scope="col" className="h-[42px] w-[220px] border-l border-gray-50 px-3.5 text-left font-semibold text-gray-900">
            1시간당 가격 (원, VAT 별도)
          </th>
        </tr>
      </thead>
      <tbody>
        {CATALOG_ITEMS.map((item) => {
          const price = values.find((value) => value.catalogId === item.catalogId)
          return (
            <tr key={item.catalogId} className="border-b border-gray-25">
              <td className="h-[42px] px-3.5 font-medium text-gray-600">{item.catalogName}</td>
              <td className="h-[42px] border-l border-gray-25 px-3">
                <PriceInput
                  id={`catalog-price-${item.catalogId}`}
                  label={item.catalogName}
                  value={price?.hourlyPrice ?? 0}
                  onChange={(next) => onChangePrice(item.catalogId, next)}
                />
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
