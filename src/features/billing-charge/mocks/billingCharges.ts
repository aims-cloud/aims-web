import type { BillingCharge } from '../types/billingCharge'
import { INITIAL_BILLING_ADJUSTMENTS } from './billingAdjustments'

/**
 * 청구 금액 fixture (specs/015 — 결정적 값, 난수 금지).
 * - 13건: 기본 페이지 크기 10을 넘겨 클라이언트 페이지네이션을 확인한다(FR-004).
 * - 월 2종(2026-02/2026-01)·배포영역 다양 — 월 필터·배포영역 검색 AND 검증(US2).
 * - 이용 금액 900 vs 1,000 케이스로 숫자 정렬을 검증한다(SC-003).
 * - 미확정/확정 혼재(US7), vatAmount null 레거시 1건("-" 표시 — FR-002).
 * - usageAmount·vatAmount·finalAmount는 권위값 — 어디서도 재계산하지 않는다(R-6).
 */

function adjustmentsFor(chargeId: string) {
  return INITIAL_BILLING_ADJUSTMENTS.filter((adjustment) => adjustment.chargeId === chargeId)
}

export const INITIAL_BILLING_CHARGES: BillingCharge[] = [
  {
    id: 'billing-charge-001',
    deploymentZone: 'Openstack_LB',
    billingMonth: '2026-02',
    usageAmount: 2_651_400_000,
    vatAmount: 265_140_000,
    finalAmount: 2_916_540_000,
    status: 'unconfirmed',
    adjustments: adjustmentsFor('billing-charge-001'),
  },
  {
    id: 'billing-charge-002',
    deploymentZone: 'Openstack_GPU',
    billingMonth: '2026-02',
    usageAmount: 12_040_000,
    vatAmount: 1_204_000,
    finalAmount: 13_244_000,
    status: 'unconfirmed',
    adjustments: adjustmentsFor('billing-charge-002'),
  },
  {
    id: 'billing-charge-003',
    deploymentZone: 'VMware_Zone01',
    billingMonth: '2026-02',
    usageAmount: 384_000_000,
    vatAmount: 38_400_000,
    finalAmount: 422_400_000,
    status: 'confirmed',
    adjustments: adjustmentsFor('billing-charge-003'),
  },
  {
    id: 'billing-charge-004',
    deploymentZone: 'PKS_Cluster01',
    billingMonth: '2026-02',
    usageAmount: 1_000,
    vatAmount: 100,
    finalAmount: 1_100,
    status: 'unconfirmed',
    adjustments: [],
  },
  {
    id: 'billing-charge-005',
    deploymentZone: 'PKS_Cluster02',
    billingMonth: '2026-02',
    usageAmount: 900,
    vatAmount: 90,
    finalAmount: 990,
    status: 'unconfirmed',
    adjustments: [],
  },
  {
    // 레거시 이관 청구 — 부가세 권위값 부재("-" 표시, FR-002)
    id: 'billing-charge-006',
    deploymentZone: 'Legacy_Zone',
    billingMonth: '2026-01',
    usageAmount: 52_000_000,
    vatAmount: null,
    finalAmount: 52_000_000,
    status: 'confirmed',
    adjustments: [],
  },
  {
    id: 'billing-charge-007',
    deploymentZone: 'Openstack_LB',
    billingMonth: '2026-01',
    usageAmount: 2_412_800_000,
    vatAmount: 241_280_000,
    finalAmount: 2_654_080_000,
    status: 'confirmed',
    adjustments: adjustmentsFor('billing-charge-007'),
  },
  {
    id: 'billing-charge-008',
    deploymentZone: 'Openstack_GPU',
    billingMonth: '2026-01',
    usageAmount: 11_520_000,
    vatAmount: 1_152_000,
    finalAmount: 12_672_000,
    status: 'confirmed',
    adjustments: [],
  },
  {
    id: 'billing-charge-009',
    deploymentZone: 'VMware_Zone01',
    billingMonth: '2026-01',
    usageAmount: 377_600_000,
    vatAmount: 37_760_000,
    finalAmount: 415_360_000,
    status: 'confirmed',
    adjustments: [],
  },
  {
    id: 'billing-charge-010',
    deploymentZone: 'BareMetal_Zone',
    billingMonth: '2026-02',
    usageAmount: 96_000_000,
    vatAmount: 9_600_000,
    finalAmount: 105_600_000,
    status: 'unconfirmed',
    adjustments: [],
  },
  {
    id: 'billing-charge-011',
    deploymentZone: 'DR_Zone',
    billingMonth: '2026-02',
    usageAmount: 48_000_000,
    vatAmount: 4_800_000,
    finalAmount: 52_800_000,
    status: 'unconfirmed',
    adjustments: [],
  },
  {
    id: 'billing-charge-012',
    deploymentZone: 'Sandbox_Zone',
    billingMonth: '2026-02',
    usageAmount: 0,
    vatAmount: 0,
    finalAmount: 0,
    status: 'unconfirmed',
    adjustments: [],
  },
  {
    id: 'billing-charge-013',
    deploymentZone: 'openstack_dev',
    billingMonth: '2026-01',
    usageAmount: 7_300_000,
    vatAmount: 730_000,
    finalAmount: 8_030_000,
    status: 'unconfirmed',
    adjustments: [],
  },
]
