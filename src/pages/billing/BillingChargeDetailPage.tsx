import { useState, useSyncExternalStore } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, Tabs } from '@innogrid/ui'
import BillingAdjustmentPanel from '../../features/billing-charge/components/BillingAdjustmentPanel'
import BillingChargeSummary from '../../features/billing-charge/components/BillingChargeSummary'
import BillingConfirmDialog from '../../features/billing-charge/components/BillingConfirmDialog'
import { fixtureBillingChargeRepository } from '../../features/billing-charge/repository/fixtureBillingChargeRepository'
import type { BillingChargeRepository } from '../../features/billing-charge/repository/billingChargeRepository'
import type { BillingCharge } from '../../features/billing-charge/types/billingCharge'
import ContentCard from '../../shared/components/ContentCard'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-037, contracts C-1). */
const billingChargeRepository: BillingChargeRepository = fixtureBillingChargeRepository

/**
 * 청구 금액 상세 (Figma 26:79216, specs/015 US6·US7).
 *
 * - breadcrumb·타이틀은 라우트 handle로 AppLayout이 렌더한다.
 * - repository 구독으로 같은 세션의 보정·확정 변경이 즉시 반영된다.
 * - 확정 버튼은 미확정 상태에서만 표시한다(FR-024 — Figma 샘플의 확정+버튼 조합은
 *   더미로 판정, research R-1e-2).
 * - 기본 정보 아래 금액 보정 관리 영역은 Figma 기준으로 포함한다(FR-022 보강).
 */
export default function BillingChargeDetailPage() {
  const { chargeId } = useParams()
  const charges = useSyncExternalStore(
    billingChargeRepository.subscribe,
    billingChargeRepository.listCharges,
  )
  const [confirmTarget, setConfirmTarget] = useState<BillingCharge | null>(null)

  const charge = charges.find((item) => item.id === chargeId) ?? null

  if (charge === null) {
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p className="text-[13px] text-gray-600">존재하지 않는 청구 금액입니다.</p>
        <Link to="/billing/charge" className="text-[13px] text-status-positive underline">
          청구 금액 목록으로 이동
        </Link>
      </div>
    )
  }

  const handleConfirmCharge = (target: BillingCharge) => {
    billingChargeRepository.confirmCharge(target.id)
    setConfirmTarget(null)
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      {charge.status === 'unconfirmed' && (
        <div>
          <Button color="primary" onClick={() => setConfirmTarget(charge)}>
            청구 금액 확정
          </Button>
        </div>
      )}
      <ContentCard title="상세 정보">
        <BillingChargeSummary charge={charge} />
      </ContentCard>
      <div className="flex flex-col pt-2">
        <Tabs
          labels={['금액 보정']}
          components={[
            <div key="adjustments" className="pt-4">
              {/* key={id}: URL 이동으로 대상이 바뀌면 보정 상태 초기화 */}
              <BillingAdjustmentPanel key={charge.id} charge={charge} />
            </div>,
          ]}
        />
      </div>
      <BillingConfirmDialog
        target={confirmTarget}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleConfirmCharge}
      />
    </div>
  )
}
