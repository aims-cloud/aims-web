import type {
  MonthlyBillingSummary,
  UsageAmountDetail,
  UsageAnalysisPoint,
} from '../types/usageAmount'
import { USAGE_AMOUNT_SUMMARIES } from './usageAmounts'

/**
 * 이용 금액 현황 상세 fixture (specs/016 US4~US6 — 결정적 값, 난수 금지).
 * 기준월은 fixture 권위값 '2026-03'(Figma 당월 (2026. 03) — 시스템 시계 미사용).
 * 요약·증감·청구 상태 전부 권위값이며 어떤 값도 UI에서 재계산하지 않는다.
 * usage-scope-010(Sandbox)은 빈 케이스 — 일부 탭 빈 배열·증감 null·값 null(FR-010/021 검증).
 */

/** 기준월 포함 직전 12개월 라벨(YYYY-MM) — 결정적. */
function lastTwelveMonths(endMonth: string): string[] {
  const [year, month] = endMonth.split('-').map(Number)
  const months: string[] = []
  for (let i = 11; i >= 0; i -= 1) {
    const date = new Date(year, month - 1 - i, 1)
    months.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`)
  }
  return months
}

/** 월별 청구 추이(상세 탭) — base 주변 고정 비율 진동(결정적). */
function detailSeries(endMonth: string, base: number): UsageAnalysisPoint[] {
  const ratios = [0.82, 0.86, 0.9, 0.62, 0.93, 0.97, 0.64, 1.0, 0.55, 1.02, 0.99, 1.0]
  return lastTwelveMonths(endMonth).map((month, index) => ({
    category: month,
    amount: Math.max(Math.round(base * ratios[index]), 0),
    month,
  }))
}

/** 일별 이용 금액(기준월 1~14일) — 결정적. */
function dailySeries(baseMonth: string, base: number): UsageAnalysisPoint[] {
  const ratios = [0.8, 0.9, 1.0, 0.7, 0.95, 1.05, 0.85, 0.6, 1.1, 0.9, 0.75, 1.0, 0.88, 0.92]
  return ratios.map((ratio, index) => ({
    category: `${baseMonth}-${String(index + 1).padStart(2, '0')}`,
    amount: Math.max(Math.round(base * ratio), 0),
    month: baseMonth,
  }))
}

/** 분류형 시리즈 — 기간별 분해 권위값이 없어 month null(항상 표시, data-model R-5). */
function categorySeries(entries: [string, number][]): UsageAnalysisPoint[] {
  return entries.map(([category, amount]) => ({ category, amount, month: null }))
}

/** 월별 요약 4장(당월·전월·전전월·3개월 전) — 전부 권위값. */
function monthlySummariesFor(base: number): MonthlyBillingSummary[] {
  return [
    {
      month: '2026-03',
      usageAmount: base,
      adjustmentAmount: Math.round(base * 0.001),
      billedAmount: Math.round(base * 1.1),
      billingState: 'expected',
      comparisonDirection: 'increase',
      comparisonAmount: Math.round(base * 0.04),
    },
    {
      month: '2026-02',
      usageAmount: Math.round(base * 0.96),
      adjustmentAmount: 0,
      billedAmount: Math.round(base * 1.06),
      billingState: 'confirmed',
      comparisonDirection: 'decrease',
      comparisonAmount: Math.round(base * 0.02),
    },
    {
      month: '2026-01',
      usageAmount: Math.round(base * 0.98),
      adjustmentAmount: Math.round(base * 0.002),
      billedAmount: Math.round(base * 1.08),
      billingState: 'confirmed',
      comparisonDirection: 'increase',
      comparisonAmount: Math.round(base * 0.01),
    },
    {
      // Figma 3개월 전 카드 — 증감 표기 없음 케이스(null)
      month: '2025-12',
      usageAmount: Math.round(base * 0.97),
      adjustmentAmount: null,
      billedAmount: Math.round(base * 1.07),
      billingState: 'confirmed',
      comparisonDirection: null,
      comparisonAmount: null,
    },
  ]
}

function richDetail(
  scopeId: string,
  deploymentZone: string,
  resourceTypeLabel: string,
  base: number,
): UsageAmountDetail {
  return {
    scopeId,
    deploymentZone,
    resourceTypeLabel,
    monthlySummaries: monthlySummariesFor(base),
    cumulativeSummary: {
      year: 2026,
      usageAmount: Math.round(base * 2.94),
      adjustmentAmount: Math.round(base * 0.003),
      billedAmount: Math.round(base * 3.24),
    },
    analysesByKind: {
      detail: detailSeries('2026-03', Math.round(base * 1.1)),
      resource: categorySeries([
        ['CPU', Math.round(base * 0.4)],
        ['Memory', Math.round(base * 0.25)],
        ['Disk', Math.round(base * 0.3)],
        ['GPU', Math.round(base * 0.05)],
      ]),
      'virtual-server': categorySeries([
        ['web-server-01', Math.round(base * 0.35)],
        ['db-server-01', Math.round(base * 0.3)],
        ['build-agent-01', Math.round(base * 0.2)],
        ['monitoring-01', Math.round(base * 0.15)],
      ]),
      daily: dailySeries('2026-03', Math.round(base / 30)),
      department: categorySeries([
        ['플랫폼개발부', Math.round(base * 0.5)],
        ['AI연구소', Math.round(base * 0.3)],
        ['미지정', Math.round(base * 0.2)],
      ]),
      purpose: categorySeries([
        ['운영', Math.round(base * 0.6)],
        ['개발', Math.round(base * 0.25)],
        ['테스트', Math.round(base * 0.15)],
      ]),
    },
  }
}

/** 빈 케이스 — 일부 탭 빈 배열·값 null·증감 null(빈 상태·"-" 검증). */
function emptyDetail(scopeId: string, deploymentZone: string, resourceTypeLabel: string): UsageAmountDetail {
  return {
    scopeId,
    deploymentZone,
    resourceTypeLabel,
    monthlySummaries: [
      {
        month: '2026-03',
        usageAmount: 0,
        adjustmentAmount: null,
        billedAmount: null,
        billingState: 'expected',
        comparisonDirection: null,
        comparisonAmount: null,
      },
      {
        month: '2026-02',
        usageAmount: null,
        adjustmentAmount: null,
        billedAmount: null,
        billingState: 'confirmed',
        comparisonDirection: null,
        comparisonAmount: null,
      },
      {
        month: '2026-01',
        usageAmount: null,
        adjustmentAmount: null,
        billedAmount: null,
        billingState: 'confirmed',
        comparisonDirection: null,
        comparisonAmount: null,
      },
      {
        month: '2025-12',
        usageAmount: null,
        adjustmentAmount: null,
        billedAmount: null,
        billingState: 'confirmed',
        comparisonDirection: null,
        comparisonAmount: null,
      },
    ],
    cumulativeSummary: { year: 2026, usageAmount: 0, adjustmentAmount: null, billedAmount: 0 },
    analysesByKind: {
      detail: [],
      resource: [],
      'virtual-server': [],
      daily: [],
      department: [],
      purpose: [],
    },
  }
}

export const USAGE_AMOUNT_DETAILS: UsageAmountDetail[] = USAGE_AMOUNT_SUMMARIES.map((summary) =>
  summary.scopeId === 'usage-scope-010'
    ? emptyDetail(summary.scopeId, summary.deploymentZone, summary.resourceTypeLabel)
    : richDetail(
        summary.scopeId,
        summary.deploymentZone,
        summary.resourceTypeLabel,
        summary.currentMonthUsageAmount ?? 52_000_000,
      ),
)
