/**
 * 청구 금액 도메인 타입 (specs/015-billing-charge data-model.md).
 * 모든 금액은 정수 number(원, KRW)이며 표시할 때만 원화 포맷을 적용한다.
 *
 * 권위값 경계(R-6): usageAmount·vatAmount·finalAmount·Invoice.summary는 fixture가
 * 제공한 권위값으로, 보정 CRUD·확정 어떤 경로에서도 재계산·수정하지 않는다.
 * 화면의 "보정 금액"만 보정 목록 합계에서 파생한다(Clarifications 2026-09-03).
 */

export type BillingStatus = 'unconfirmed' | 'confirmed'

export type AdjustmentDirection = 'increase' | 'decrease'

/** 첨부 파일 메타데이터 — 실제 파일 본문·원격 URL은 범위 외(FR-034). */
export interface BillingAttachment {
  name: string
  size: number
  mimeType: string
  /** 세션에서 새로 선택한 실제 File. fixture 첨부는 null(메타만). */
  localFile: File | null
}

export interface BillingAdjustment {
  id: string
  chargeId: string
  /** 증액/감액 — 부호 있는 금액은 signedAmount()로 파생한다(FR-026). */
  direction: AdjustmentDirection
  /** 절댓값 — 0보다 큰 정수(원). 0원 보정 불허(Clarifications). */
  amount: number
  reason: string
  attachment: BillingAttachment | null
  /** YYYY-MM-DD HH:mm:ss */
  createdAt: string
  updatedAt: string
}

export interface BillingCharge {
  id: string
  deploymentZone: string
  /** YYYY-MM — 월 필터·날짜값 정렬 대상 */
  billingMonth: string
  /** 이용 금액(원) — 권위값 */
  usageAmount: number
  /** 부가세(원) — 권위값. 레거시 데이터는 값이 없을 수 있어 "-"로 표시한다(FR-002). */
  vatAmount: number | null
  /** 실 청구 금액(원) — 권위값. 보정 CRUD로 변하지 않는다. */
  finalAmount: number
  status: BillingStatus
  /** 보정 목록(세션 CRUD 대상) — 화면의 보정 금액은 이 합계 파생 */
  adjustments: BillingAdjustment[]
}

/** 청구서 부서별 요약 행(읽기 전용) — 금액은 원 단위 정수. */
export interface InvoiceDepartmentRow {
  departmentName: string
  serverCount: number
  catalogAmount: number
  cpuAmount: number
  memoryAmount: number
  diskAmount: number
  totalAmount: number
}

/** 청구서 서버별 상세 내역 행(읽기 전용) — Figma 10:111216 복합 헤더 구성. */
export interface InvoiceDetailRow {
  departmentName: string
  serverName: string
  catalogName: string | null
  catalogUnitPrice: number
  cpuVcore: number
  cpuUnitPrice: number
  memoryGb: number
  memoryUnitPrice: number
  /** 카탈로그·CPU·Memory 구간의 기간(시간) */
  computePeriodHours: number
  diskGb: number
  diskUnitPrice: number
  /** Disk 구간의 기간(시간) */
  diskPeriodHours: number
  catalogCost: number
  cpuCost: number
  memoryCost: number
  diskCost: number
  totalCost: number
}

export interface Invoice {
  chargeId: string
  billingMonth: string
  deploymentZone: string
  /**
   * 권위값 — 청구서의 보정 금액 카드는 여기 저장하지 않고 항상
   * sumSignedAmounts(charge.adjustments) 파생으로 표시한다(FR-016, analyze 2026-09-03).
   */
  summary: {
    usageAmount: number
    vatAmount: number
    totalAmount: number
  }
  departmentRows: InvoiceDepartmentRow[]
  detailRows: InvoiceDetailRow[]
  /** 최근 1년 월별 청구 추이(차트 전용) */
  history: { month: string; amount: number }[]
}

/**
 * 금액 보정 Modal 편집 상태. 음수를 직접 입력하지 않고 방향과 절댓값을 분리한다(FR-029).
 * amount는 NumberField가 보고하는 number 그대로 — 빈 입력은 0(014 확정), 검증이 차단.
 * attachment: 새 File(세션 선택) 또는 기존 BillingAttachment(edit 유지) 또는 null.
 */
export interface BillingAdjustmentDraft {
  direction: AdjustmentDirection
  amount: number
  reason: string
  attachment: File | BillingAttachment | null
}
