import type {
  ComparisonDirection,
  MonthlyBillingSummary,
  UsageAnalysisKind,
  UsageAnalysisPoint,
} from '../types/usageAmount'

/**
 * 이용 금액 현황 표시 규칙 (specs/016 contracts C-7).
 * 계산은 number, 표시만 문자열 — 원화 문자열 기준 정렬·계산 금지.
 * 모든 금액은 fixture 권위값 그대로 포맷만 한다(FR-012).
 */

/** 천 단위 콤마 + '원' suffix. 값 없음·비정상 값은 "-"(FR-002). */
export function formatKrwUnit(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '-'
  return `${value.toLocaleString('ko-KR')}원`
}

/** 천 단위 콤마(단위 없음 — 차트 축·툴팁 수치). undefined는 빈 문자열. */
export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return ''
  return value.toLocaleString('ko-KR')
}

/** 'YYYY-MM' → '2026. 03' (요약 카드 제목 — Figma 표기). */
export function toCardMonthText(month: string): string {
  return month.replace('-', '. ')
}

/** 'YYYY-MM' → 'YY.MM' (차트 x축 라벨 — Figma 10:114109). */
export function toMonthAxisLabel(month: string): string {
  return month.slice(2).replace('-', '.')
}

/** 월별 카드 위치별 제목 접두 — monthlySummaries 배열 순서 기준(data-model). */
export const MONTHLY_CARD_TITLES = ['당월', '전월', '전전월', '3개월 전'] as const

/** 청구 금액 라벨 — billingState에 따라 예상/확정 전환(R-1c-3). */
export function billedAmountLabel(state: MonthlyBillingSummary['billingState']): string {
  return state === 'confirmed' ? '확정 청구 금액 (VAT 포함)' : '청구 예상 금액 (VAT 포함)'
}

/**
 * 증감 표기 — 글리프+색을 함께 제공하고 호출부가 "전월 대비" 텍스트를 병행한다
 * (색상 단독 금지 — FR-013). unchanged는 표기 없음.
 */
export function comparisonGlyph(
  direction: ComparisonDirection,
): { glyph: string; colorClass: string } | null {
  if (direction === 'increase') return { glyph: '▲', colorClass: 'text-red-500' }
  if (direction === 'decrease') return { glyph: '▼', colorClass: 'text-blue-500' }
  return null
}

/** 분석 탭 순서·라벨 (FR-014). */
export const ANALYSIS_KIND_ORDER: UsageAnalysisKind[] = [
  'detail',
  'resource',
  'virtual-server',
  'daily',
  'department',
  'purpose',
]

export const ANALYSIS_TAB_LABELS: Record<UsageAnalysisKind, string> = {
  detail: '상세',
  resource: '자원별',
  'virtual-server': '가상서버별',
  daily: '일별',
  department: '부서별',
  purpose: '용도별',
}

/** 탭별 차트 시리즈명(툴팁 label — FR-015 의미). */
export function analysisSeriesName(kind: UsageAnalysisKind): string {
  return kind === 'detail' ? '청구 금액' : '이용 금액'
}

export interface AnalysisChartRow {
  category: string
  amount: number
  /** VerticalBarChartData가 요구하는 인덱스 시그니처(설치본 타입 제약) */
  [key: string]: string | number
}

/**
 * 탭별 차트 행 변환 adapter — fixture 원본 불변 파생(사용자 지시 8).
 * 상세 탭의 월 카테고리만 'YY.MM' 축 라벨로 변환하고 나머지는 그대로 표시한다.
 */
export function analysisChartRows(
  kind: UsageAnalysisKind,
  points: UsageAnalysisPoint[],
): AnalysisChartRow[] {
  return points.map((point) => ({
    category: kind === 'detail' ? toMonthAxisLabel(point.category) : point.category,
    amount: point.amount,
  }))
}
