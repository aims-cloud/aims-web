/**
 * 이용 금액 현황 도메인 타입 (specs/016-usage-amount-status data-model.md).
 * 모든 금액은 정수 number(원)이며 렌더링할 때만 원화 포맷을 적용한다.
 *
 * 권위값 원칙: 이용·보정·청구(예상/확정)·증감액·증감 방향·누적은 전부 fixture가
 * 제공한 권위값이다. UI가 VAT·청구 금액·증감·집계를 재계산하지 않는다(FR-012/024).
 * 파생은 표시 포맷과 기간 필터뿐이다.
 */

export interface UsageAmountSummary {
  id: string
  /** 상세 라우트 식별자 — 표시 이름이 아닌 안정 fixture ID(Clarifications) */
  scopeId: string
  /** 배포영역 이름(검색 대상). 링크 텍스트는 `${deploymentZone} (${resourceTypeLabel})` */
  deploymentZone: string
  /** 타입 값(정렬 대상) */
  resourceType: string
  /** 타입 셀 표시 텍스트(예: 'VM Ware') */
  resourceTypeLabel: string
  /** 당월 이용 금액(원) — 권위값. null은 "-" 표시(FR-002) */
  currentMonthUsageAmount: number | null
  /** 전월 청구 금액(원) — 권위값 */
  previousMonthChargeAmount: number | null
  /** 전전월 청구 금액(원) — 권위값 */
  twoMonthsAgoChargeAmount: number | null
}

/** 전월 대비 증감 방향 — fixture 명시값(현재/이전 값으로 재계산 금지, Clarifications). */
export type ComparisonDirection = 'increase' | 'decrease' | 'unchanged'

/** 월별 요약 카드(권위값) — 필드 부재는 "-" 표시(FR-010). */
export interface MonthlyBillingSummary {
  /** YYYY-MM — 카드 제목 `당월 (2026. 03)` 표기는 presentation 파생 */
  month: string
  /** 이용 금액(VAT 포함, 원) */
  usageAmount: number | null
  /** 보정 금액(VAT 포함, 원) */
  adjustmentAmount: number | null
  /** 청구 금액(VAT 포함, 원) */
  billedAmount: number | null
  /** 라벨 '청구 예상 금액'/'확정 청구 금액' 전환 기준(R-1c-3) */
  billingState: 'expected' | 'confirmed'
  /** null이면 증감 라인 미표시(Figma 3개월 전 카드 케이스) */
  comparisonDirection: ComparisonDirection | null
  /** 전월 대비 증감액(절댓값 표기, 원) */
  comparisonAmount: number | null
}

/** 누적 요약 카드(권위값). */
export interface CumulativeBillingSummary {
  year: number
  usageAmount: number | null
  adjustmentAmount: number | null
  billedAmount: number | null
}

export type UsageAnalysisKind =
  | 'detail'
  | 'resource'
  | 'virtual-server'
  | 'daily'
  | 'department'
  | 'purpose'

/** 분석 차트 포인트 — 금액은 권위값. */
export interface UsageAnalysisPoint {
  /** 차트 x축 기준값(월 'YYYY-MM' / 일 'YYYY-MM-DD' / 분류 이름) */
  category: string
  /** 금액(원) */
  amount: number
  /**
   * 기간 필터 대상 월(YYYY-MM). null이면 기간 필터 비적용(항상 표시) —
   * 분류형 시리즈는 기간별 분해가 권위값으로 제공되지 않아 null(data-model R-5).
   */
  month: string | null
}

export interface UsageAmountDetail {
  scopeId: string
  deploymentZone: string
  resourceTypeLabel: string
  /** 당월·전월·전전월·3개월 전 순 4건 — 기준월은 fixture 권위값(시스템 시계 미사용) */
  monthlySummaries: MonthlyBillingSummary[]
  cumulativeSummary: CumulativeBillingSummary
  /** 탭 6종 시리즈 — 빈 배열 허용(빈 상태 검증) */
  analysesByKind: Record<UsageAnalysisKind, UsageAnalysisPoint[]>
}
