import { Button, Tabs } from '@innogrid/ui'
import type { BillingCharge } from '../types/billingCharge'
import BillingAdjustmentPanel from './BillingAdjustmentPanel'
import BillingChargeSummary from './BillingChargeSummary'

interface BillingChargeBottomPanelProps {
  /** 목록에서 선택된 청구. 선택이 없으면 패널 자체가 렌더되지 않는다(FR-010). */
  charge: BillingCharge
  onClickDetail: (charge: BillingCharge) => void
}

/**
 * Row 선택 시 나타나는 하단 패널 (Figma 10:108733 — 탭 상세/금액 보정 + 우측 상세 보기).
 * 기본 탭은 첫 탭(상세)이며, 부모가 key={charge.id}로 재마운트해 Row 변경 시
 * 상세 탭 복귀·보정 상태 초기화가 함께 일어난다(FR-010, Clarifications).
 * Tabs에는 탭바 우측 슬롯이 없어 절대 배치로 얹는다(005 선례).
 */
export default function BillingChargeBottomPanel({ charge, onClickDetail }: BillingChargeBottomPanelProps) {
  return (
    <div className="relative">
      <Tabs
        labels={['상세', '금액 보정']}
        components={[
          <div key="summary" className="pt-4">
            <BillingChargeSummary charge={charge} />
          </div>,
          <div key="adjustments" className="pt-4">
            <BillingAdjustmentPanel charge={charge} />
          </div>,
        ]}
      />
      <div className="absolute right-0 top-0">
        <Button color="tertiary" onClick={() => onClickDetail(charge)}>
          상세 보기
        </Button>
      </div>
    </div>
  )
}
