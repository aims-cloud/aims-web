import type { BillingAdjustment } from '../types/billingCharge'

/**
 * 금액 보정 fixture (specs/015 US8~US12).
 * - 증액/감액·첨부 유/무·사유 검색 케이스 포함. 보정 0건 청구는 charges 쪽에서 빈 배열.
 * - fixture 첨부는 메타데이터만(localFile null·downloadUrl 없음 — FR-034).
 */
export const INITIAL_BILLING_ADJUSTMENTS: BillingAdjustment[] = [
  {
    id: 'billing-adjustment-001',
    chargeId: 'billing-charge-001',
    direction: 'increase',
    amount: 2_000,
    reason: '사유가 들어갑니다.',
    attachment: {
      name: '보정_증빙_2026-02.pdf',
      size: 245_760,
      mimeType: 'application/pdf',
      localFile: null,
    },
    createdAt: '2026-02-28 10:12:00',
    updatedAt: '2026-02-28 10:12:00',
  },
  {
    id: 'billing-adjustment-002',
    chargeId: 'billing-charge-001',
    direction: 'decrease',
    amount: 150_000,
    reason: '장애 보상 감액',
    attachment: null,
    createdAt: '2026-02-27 18:40:31',
    updatedAt: '2026-02-27 18:40:31',
  },
  {
    id: 'billing-adjustment-003',
    chargeId: 'billing-charge-002',
    direction: 'increase',
    amount: 30_000,
    reason: 'GPU 추가 사용분 정산',
    attachment: null,
    createdAt: '2026-02-25 09:05:12',
    updatedAt: '2026-02-25 09:05:12',
  },
  {
    id: 'billing-adjustment-004',
    chargeId: 'billing-charge-007',
    direction: 'decrease',
    amount: 500_000,
    reason: 'SLA 위반 크레딧',
    attachment: {
      name: 'sla_credit_2026-01.xlsx',
      size: 51_200,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      localFile: null,
    },
    createdAt: '2026-01-31 15:22:47',
    updatedAt: '2026-01-31 15:22:47',
  },
]
