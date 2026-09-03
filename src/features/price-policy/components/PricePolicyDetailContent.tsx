import KeyValueTable from '../../../shared/components/KeyValueTable'
import { textOrDash } from '../model/pricePolicyPresentation'
import type { PricePolicy } from '../types/pricePolicy'
import CatalogPriceTable from './CatalogPriceTable'
import ResourcePriceTable from './ResourcePriceTable'

interface PricePolicyDetailContentProps {
  policy: PricePolicy
}

/**
 * 기본 정보 + 자원 가격 + 카탈로그 가격 (Figma 10:104978·10:107057 — 두 화면 구성이
 * 동일해 하단 패널과 상세 페이지가 공용한다, specs/014 research R-1c).
 */
export default function PricePolicyDetailContent({ policy }: PricePolicyDetailContentProps) {
  const basicItems = [
    { label: '이름', value: textOrDash(policy.name) },
    { label: '적용일', value: textOrDash(policy.effectiveDate) },
    { label: '생성자', value: textOrDash(policy.creator) },
    { label: '생성 일시', value: textOrDash(policy.createdAt) },
  ]

  return (
    <div className="flex flex-col gap-5">
      <KeyValueTable items={basicItems} />
      <ResourcePriceTable policy={policy} />
      <CatalogPriceTable policy={policy} />
    </div>
  )
}
