import type { BillingCharge, Invoice, InvoiceDepartmentRow, InvoiceDetailRow } from '../types/billingCharge'
import { INITIAL_BILLING_CHARGES } from './billingCharges'

/**
 * 청구서 fixture (specs/015 US5 — Figma 10:111216).
 * summary는 권위값(charge의 이용 금액·부가세·실 청구 금액과 동일한 값을 저장 — 재계산 아님, R-6).
 * 상세가 정의된 청구는 아래 DETAIL 매핑, 나머지는 빈 내역 청구서(섹션별 빈 상태 검증 — FR-020).
 */

/** 최근 1년 12개월 라벨 — endMonth('YYYY-MM') 포함 역순 생성(결정적). */
function lastTwelveMonths(endMonth: string): string[] {
  const [year, month] = endMonth.split('-').map(Number)
  const months: string[] = []
  for (let i = 11; i >= 0; i -= 1) {
    const date = new Date(year, month - 1 - i, 1)
    months.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`)
  }
  return months
}

/** 결정적 추이 — base 금액 주변을 고정 비율로 진동(난수 금지). */
function historyFor(endMonth: string, base: number): Invoice['history'] {
  const ratios = [0.82, 0.85, 0.9, 0.88, 0.93, 0.97, 0.95, 1.0, 0.98, 1.02, 0.99, 1.0]
  return lastTwelveMonths(endMonth).map((month, index) => ({
    month,
    amount: Math.round((base * ratios[index]) / 1000) * 1000,
  }))
}

const DEPARTMENT_ROWS: Record<string, InvoiceDepartmentRow[]> = {
  'billing-charge-001': [
    {
      departmentName: '미지정',
      serverCount: 25,
      catalogAmount: 0,
      cpuAmount: 4_449_600_000,
      memoryAmount: 2_669_600_000,
      diskAmount: 52_251_100_000,
      totalAmount: 59_370_300_000,
    },
    {
      departmentName: '플랫폼개발부',
      serverCount: 2,
      catalogAmount: 0,
      cpuAmount: 59_200_000,
      memoryAmount: 11_920_000,
      diskAmount: 74_500_000,
      totalAmount: 145_620_000,
    },
  ],
  'billing-charge-002': [
    {
      departmentName: 'AI연구소',
      serverCount: 4,
      catalogAmount: 0,
      cpuAmount: 5_600_000,
      memoryAmount: 2_240_000,
      diskAmount: 4_200_000,
      totalAmount: 12_040_000,
    },
  ],
}

function detailRow(departmentName: string, serverName: string): InvoiceDetailRow {
  return {
    departmentName,
    serverName,
    catalogName: null,
    catalogUnitPrice: 0,
    cpuVcore: 116,
    cpuUnitPrice: 50_000,
    memoryGb: 1_392,
    memoryUnitPrice: 10_000,
    computePeriodHours: 683,
    diskGb: 2_900,
    diskUnitPrice: 10_000,
    diskPeriodHours: 683,
    catalogCost: 0,
    cpuCost: 3_961_400_000,
    memoryCost: 9_507_360_000,
    diskCost: 19_807_000_000,
    totalCost: 33_275_760_000,
  }
}

const DETAIL_ROWS: Record<string, InvoiceDetailRow[]> = {
  'billing-charge-001': [
    detailRow('미지정', '이미지_새볼륨_O_루트_70GB_임시_50GB_Test'),
    detailRow('미지정', '웹서버_프론트_01'),
    detailRow('플랫폼개발부', '빌드_에이전트_02'),
  ],
  'billing-charge-002': [detailRow('AI연구소', 'GPU_학습_노드_01')],
}

export const INITIAL_INVOICES: Invoice[] = INITIAL_BILLING_CHARGES.map((charge: BillingCharge) => ({
  chargeId: charge.id,
  billingMonth: charge.billingMonth,
  deploymentZone: charge.deploymentZone,
  summary: {
    usageAmount: charge.usageAmount,
    vatAmount: charge.vatAmount ?? 0,
    totalAmount: charge.finalAmount,
  },
  departmentRows: DEPARTMENT_ROWS[charge.id] ?? [],
  detailRows: DETAIL_ROWS[charge.id] ?? [],
  // Sandbox_Zone(012)은 추이까지 비워 섹션별 빈 상태를 검증한다(FR-020)
  history: charge.id === 'billing-charge-012' ? [] : historyFor(charge.billingMonth, charge.finalAmount),
}))
