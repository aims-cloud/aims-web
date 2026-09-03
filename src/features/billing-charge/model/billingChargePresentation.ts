import type { BillingAdjustment, BillingCharge, BillingStatus } from '../types/billingCharge'

/**
 * 청구 금액 표시 규칙 (specs/015 contracts C-9).
 * 계산은 number, 표시만 문자열 — 원화 문자열을 기준으로 정렬·계산하지 않는다.
 */

/** 천 단위 콤마 + '원' suffix (Figma 셀 표기 — R-1a). 값 없음·비정상 값은 "-"(FR-002). */
export function formatKrwUnit(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '-'
  return `${value.toLocaleString('ko-KR')}원`
}

/** 천 단위 콤마(단위 없음 — 청구서 표 숫자 셀). */
export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '-'
  return value.toLocaleString('ko-KR')
}

/** 빈 문자열·누락 텍스트를 "-"로 표시한다(FR-002). */
export function textOrDash(value: string | null | undefined): string {
  return value !== null && value !== undefined && value.trim() !== '' ? value : '-'
}

/** 방향을 포함한 부호 있는 금액 — 표시·정렬용 파생(FR-026). */
export function signedAmount(adjustment: Pick<BillingAdjustment, 'direction' | 'amount'>): number {
  return adjustment.direction === 'decrease' ? -adjustment.amount : adjustment.amount
}

/** 화면의 "보정 금액" — 보정 목록 합계만 파생한다(Clarifications — 권위값 재계산 금지). */
export function sumSignedAmounts(adjustments: BillingAdjustment[]): number {
  return adjustments.reduce((total, adjustment) => total + signedAmount(adjustment), 0)
}

export const BILLING_STATUS_LABELS: Record<BillingStatus, string> = {
  unconfirmed: '미확정',
  confirmed: '확정',
}

/** 'YYYY-MM' 정렬용 timestamp — 표시 문자열 정렬 금지(FR-003). */
export function toMonthTimestamp(billingMonth: string): number {
  const [year, month] = billingMonth.split('-').map(Number)
  if (!Number.isInteger(year) || !Number.isInteger(month)) return Number.NEGATIVE_INFINITY
  return new Date(year, month - 1, 1).getTime()
}

/** Date → 'YYYY-MM' (월 필터 비교용). */
export function toMonthText(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

/** 'YYYY-MM' → '2026년 2월' (청구서 제목 — R-1b). */
export function toMonthTitle(billingMonth: string): string {
  const [year, month] = billingMonth.split('-').map(Number)
  return `${year}년 ${month}월`
}

/** 'YYYY-MM' → 'YY.MM' (차트 가로축 라벨 — Figma 10:111216). */
export function toMonthAxisLabel(billingMonth: string): string {
  return billingMonth.slice(2).replace('-', '.')
}

/** 청구 요약(하단 상세 탭·상세 페이지 공용) 표시 항목 파생. */
export function chargeSummaryItems(charge: BillingCharge) {
  return [
    { label: '배포영역', value: textOrDash(charge.deploymentZone) },
    { label: '청구 년월', value: textOrDash(charge.billingMonth) },
    { label: '이용 금액', value: formatKrwUnit(charge.usageAmount) },
    { label: '보정 금액', value: formatKrwUnit(sumSignedAmounts(charge.adjustments)) },
    { label: '부가세', value: formatKrwUnit(charge.vatAmount) },
    { label: '실 청구 금액', value: formatKrwUnit(charge.finalAmount) },
    { label: '상태', value: BILLING_STATUS_LABELS[charge.status] },
  ]
}
