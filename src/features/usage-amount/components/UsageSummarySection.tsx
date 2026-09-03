import ContentCard from '../../../shared/components/ContentCard'
import { MONTHLY_CARD_TITLES } from '../model/usageAmountPresentation'
import type { UsageAmountDetail } from '../types/usageAmount'
import CumulativeSummaryCard from './CumulativeSummaryCard'
import MonthlySummaryCard from './MonthlySummaryCard'

interface UsageSummarySectionProps {
  detail: UsageAmountDetail
}

/**
 * 상세 요약 섹션 (Figma 10:114109) — 대상 카드 헤더 `{배포영역} ({타입})` 안에
 * 월별 카드 4장 + 누적 카드 1장 가로 배치(FR-008/009). 카드는 표시 전용.
 */
export default function UsageSummarySection({ detail }: UsageSummarySectionProps) {
  return (
    <ContentCard title={`${detail.deploymentZone} (${detail.resourceTypeLabel})`}>
      <div className="flex gap-3">
        {detail.monthlySummaries.map((summary, index) => (
          <MonthlySummaryCard
            key={summary.month}
            title={MONTHLY_CARD_TITLES[index] ?? MONTHLY_CARD_TITLES[MONTHLY_CARD_TITLES.length - 1]}
            summary={summary}
            variant={index === 0 ? 'current' : 'past'}
          />
        ))}
        <CumulativeSummaryCard summary={detail.cumulativeSummary} />
      </div>
    </ContentCard>
  )
}
